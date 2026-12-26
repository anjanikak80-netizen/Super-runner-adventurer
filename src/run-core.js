// ============================================================
// GameRun core - state, setup, missions, HUD data, results
// (physics, mechanics, boss and rendering are installed as modules)
// ============================================================
import {
  VIEW_W, VIEW_H, GROUND_Y, MONSTERS, CHARACTERS, getCharacter, REWARD_TIERS, getArcadeTitle,
  ARCADE_CONFIG, getItemInfo, ANIMALS, WEAPONS
} from './data.js';
import { generateLevel, makeArcadeLevelDef } from './levels.js';
import { seededRand } from './artcore.js';

export const PLAYER_W = 42;
export const PLAYER_H = 64;
export const SLIDE_H = 34;
export const GRAVITY = 2100;

export function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
export function pBox(p, h = PLAYER_H) {
  return { x: p.x - PLAYER_W / 2, y: p.y - h, w: PLAYER_W, h };
}
export function mBox(m) {
  return { x: m.x - m.w / 2, y: m.y - m.h, w: m.w, h: m.h };
}
export function bossBox(b) {
  return { x: b.x - 82, y: b.y - 200, w: 164, h: 200 };
}
export function moveToward(v, target, delta) {
  if (v < target) return Math.min(v + delta, target);
  return Math.max(v - delta, target);
}
export function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function bindingsFor(mode, slot) {
  if (mode === 'coop') {
    return slot === 0
      ? { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], action: ['KeyS', 'ShiftLeft'] }
      : { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], action: ['ArrowDown'] };
  }
  return { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['KeyW', 'ArrowUp'], action: ['KeyS', 'ArrowDown', 'ShiftLeft'] };
}

export class GameRun {
  constructor(opts) {
    const { levelDef, profile, mode = 'solo', characters = ['max'], names = [], input, audio, callbacks = {}, seed } = opts;
    this.mode = mode;
    this.arcade = mode === 'arcade';
    this.coop = mode === 'coop';
    this.profile = profile;
    this.input = input;
    this.audio = audio;
    this.callbacks = callbacks;
    this.levelDef = this.arcade ? makeArcadeLevelDef() : levelDef;
    this.level = generateLevel(this.levelDef, { arcade: this.arcade, seed });
    this.world = this.level.world;
    this.theme = this.level.theme;
    this.worldIndex = this.level.worldIndex;
    this.levelVariant = (this.worldIndex * 3 + (this.level.levelIndex || 0)) % 4;
    this.levelId = this.level.id;
    this.levelName = this.arcade ? 'Jungle Rush' : this.levelDef.name;
    this.levelIndex = this.level.levelIndex;
    this.isBossLevel = this.level.isBoss;
    this.mastered = (profile?.starCores || 0) >= 3;

    this.t = 0;
    this.time = 0;
    this.timeLeft = this.arcade ? ARCADE_CONFIG.timeLimit : 0;
    this.state = 'playing'; // playing | winning | gameover
    this.ended = false;
    this.result = null;
    this.winTimer = 0;
    this.gameOverTimer = 0;
    this.camX = 0;
    this.shakeT = 0;
    this.shakeMag = 0;
    this.timeScale = 1;
    this.timeScaleTimer = 0;
    this.rnd = seededRand((this.level.seed ^ 0x9e3779b9) >>> 0);
    this.sfxStamps = {};
    this.ambientT = 0;
    this.frameSolids = [];

    this.players = characters.map((cid, i) => this.createPlayer(i, cid, names[i]));
    this.monsters = [];
    this.monsterSeq = 0;
    for (const e of this.level.enemies) {
      this.monsters.push(this.spawnMonster(e.type, e.x, { elite: e.elite, id: e.id }));
    }
    this.traps = [];
    this.pProj = [];
    this.playerShots = [];
    this.eProj = [];
    this.flyCoins = [];
    this.particles = [];
    this.floatTexts = [];
    this.toasts = [];
    this.fallHazards = [];
    this.banner = null;
    this.collectedItems = {};
    this.chests = this.level.chests;
    this.boulders = this.level.boulders;
    this.pickups = this.level.powerups;
    this.checkpoints = this.level.checkpoints;
    this.chestsOpened = 0;
    this.hiddenFound = false;
    this.hiddenBy = null;
    this.animalFreed = false;
    this.animalBy = null;
    this.revealSpecial = false;
    this.extraScore = 0;
    this.arcadeFinished = false;
    this.arena = this.level.arena || null;
    this.boss = null;
    this.bigChest = null;
    this.beam = null;
    this.hazardSpawnTimer = 3.4;
    this.stormWasActive = false;
    this.darkCanvas = null;

    if (this.level.isBoss) {
      const bossDef = this.level.world.boss;
      this.boss = this.createBoss(bossDef);
    }
    this.missions = this.buildMissions();
    this.updateCamera(1, true);
    this.updateMissions();
    this.playMusic();
    this.showIntro();
  }

  createPlayer(slot, charId, name) {
    const ch = getCharacter(charId);
    const startX = this.level.start.x + (this.coop ? slot * 58 : 0);
    const w = (this.profile && this.profile.equippedWeapon) ? WEAPONS.find((x) => x.id === this.profile.equippedWeapon) : null;
    const wBonus = w ? (w.bonus || 0) : 0;
    const wHp = w ? (w.maxHp || 0) : 0;
    return {
      slot, charId: ch.id, char: ch, name: name || (this.coop ? `P${slot + 1}` : ch.name),
      x: startX, y: GROUND_Y, vx: 0, vy: 0, prevY: GROUND_Y, facing: 1, onGround: false, onGroundPrev: false,
      coyote: 0, jumpBuffer: 0, jumpCut: false, jumpHeld: false, swimCd: 0,
      hp: 3 + wHp, maxHp: 3 + wHp, lives: 3, invuln: 0, hurtTimer: 0, state: 'idle', animT: slot * 0.7,
      abilityCd: 0, abilityCdMax: ch.ability.cooldown, abilityAnim: 0, abilityActive: 0, abilityDir: 1,
      slideTimer: 0, slideDir: 1, dashHits: new Set(), smashDelay: -1, smashDone: false,
      shieldTimer: 0, shieldCharges: 0, shieldAura: 0, auraTimer: 0, auraBossCd: 0,
      speedTimer: 0, jumpTimer: 0, hammerTimer: 0, compassTimer: 0, mapTimer: 0,
      growTimer: 0, lightningTimer: 0, invulnTimer: 0, shootTimer: 0, shootCd: 0, axeTimer: 0, axeCd: 0,
      currentWeapon: null, weaponCd: 0,
      downed: false, downedTimer: 0, out: false, reviveCount: 0, reviveFlash: 0,
      checkpointIndex: -1, safeX: startX, safeY: GROUND_Y, standingOn: null, touchingHazard: null,
      bindings: bindingsFor(this.mode, slot), switchOverlap: new Set(), trailT: 0, pickupFlash: 0,
      stats: { coins: 0, gems: 0, kills: 0, damageTaken: 0, falls: 0, revives: 0, keys: 0, rescued: 0, chestCoins: 0 },
      magicCoins: 0, weaponBonus: wBonus
    };
  }

  spawnMonster(type, x, opts = {}) {
    const def = MONSTERS[type] || MONSTERS.slime;
    const elite = !!opts.elite;
    const minion = !!opts.minion;
    const fly = def.behavior === 'flyer';
    const scale = elite ? 1.08 : 0.92;
    const baseY = opts.y != null ? opts.y : (fly ? GROUND_Y - 118 - this.rnd() * 70 : GROUND_Y);
    const m = {
      uid: `m${this.monsterSeq++}`,
      type, def, elite, minion,
      x, y: baseY, spawnX: x, spawnY: baseY, baseY,
      w: def.w * scale, h: def.h * scale,
      hp: elite ? Math.round(def.hp * 1.7) : def.hp, maxHp: elite ? Math.round(def.hp * 1.7) : def.hp,
      dir: this.rnd() < 0.5 ? 1 : -1, facing: 1, vx: 0, vy: 0, onGround: true,
      state: 'move', hurtTimer: 0, stunTimer: 0, flash: 0, hopTimer: 0.6 + this.rnd() * 0.8,
      chargeTimer: 0, chargeCd: 1.2 + this.rnd(), shootCd: 1.6 + this.rnd() * 1.4,
      seed: this.rnd() * 6.28, dead: false, deadTimer: 0, animT: this.rnd() * 3, toppled: false
    };
    if (fly) m.y = baseY;
    return m;
  }

  createBoss(bossDef) {
    const a = this.arena;
    const maxHp = Math.round(bossDef.hp * (this.coop ? 1.45 : 1));
    return {
      id: bossDef.id, def: bossDef, name: bossDef.name, title: bossDef.title,
      x: a.bossX, y: GROUND_Y, vx: 0, vy: 0, facing: -1, homeX: a.bossX,
      hp: maxHp, maxHp, phase: 1, state: 'dormant', stateTimer: 0, timer: 1.2,
      attackIndex: 0, currentAttack: null, anim: 'idle', flash: 0, invuln: 0,
      vulnTimer: 0, stompCd: 0, hitFromPlayerT: -9, dyingT: 0, explodeT: 0, pullT: 0,
      onGround: true, pendingVulnerable: false, chargeDir: -1, seed: 0
    };
  }

  getActivePlayers() {
    let arr = this.players.filter((p) => !p.out && !p.downed);
    if (arr.length === 0) arr = this.players.filter((p) => !p.out);
    return arr;
  }

  nearestPlayer(x, y, includeDowned = false) {
    let best = null, bd = Infinity;
    for (const p of this.players) {
      if (p.out) continue;
      if (p.downed && !includeDowned) continue;
      const d = Math.abs(p.x - x) + Math.abs((p.y - 34) - y) * 0.65;
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  getTotals() {
    let coins = 0, gems = 0, kills = 0, lives = 0, revives = 0, damageTaken = 0;
    for (const p of this.players) {
      coins += p.stats.coins;
      gems += p.stats.gems;
      kills += p.stats.kills;
      lives += p.out ? 0 : p.lives;
      revives += p.stats.revives;
      damageTaken += p.stats.damageTaken;
    }
    return {
      coins, gems, kills, lives, revives, damageTaken,
      chests: this.chestsOpened,
      hidden: this.hiddenFound ? 1 : 0,
      rescue: this.animalFreed ? 1 : 0,
      bosses: this.arena && this.arena.cleared ? 1 : 0
    };
  }

  playMusic() {
    if (!this.audio) return;
    if (this.arena && this.arena.started) this.audio.setMusic('boss');
    else if (this.arcade) this.audio.setMusic('arcade');
    else this.audio.setMusic(this.theme);
  }

  showIntro() {
    if (this.arcade) {
      this.announce('JUNGLE RUSH', 'Kumpulkan harta dan capai portal sebelum waktu habis!', '#ffe27a', 2.4);
    } else if (this.isBossLevel) {
      this.announce(`DUNIA ${this.worldIndex + 1} • ${this.level.world.name.toUpperCase()}`, this.levelDef.name, '#ffb0d8', 2.2);
    } else {
      this.announce(`DUNIA ${this.worldIndex + 1} • ${this.levelDef.name.toUpperCase()}`, this.levelDef.goal, '#ffe27a', 2.5);
    }
  }

  buildMissions() {
    const def = this.levelDef;
    const level = this.level;
    const boss = level.world.boss;
    const missions = [];
    const main = (id, title, desc, target = 1) => missions.push({ id, title, desc, target, progress: 0, done: false, failed: false, isMain: true, reward: { xp: 50, coins: 25 } });
    const side = (id, title, desc, target, reward) => missions.push({ id, title, desc, target, progress: 0, done: false, failed: false, isMain: false, reward });

    if (this.isBossLevel) {
      main('boss', `Kalahkan ${boss.name}`, `${boss.desc || def.goal}`, 1);
      main('chest', 'Buka peti harta karun besar', 'Sentuh peti emas raksasa yang muncul setelah bos dikalahkan.', 1);
      main('exit', 'Capai portal keluar', 'Portal keluar terbuka setelah peti besar dibuka.', 1);
    } else {
      let gateTitle = 'Selesaikan teka-teki gerbang';
      let gateDesc = 'Amati papan petunjuk, lalu aktifkan sakelar simbol sesuai urutan dengan menyentuhnya.';
      if (level.puzzle.type === 'keyswitches') {
        gateTitle = 'Temukan Kunci Kuno & aktifkan 2 sakelar';
        gateDesc = 'Ambil Kunci Kuno, lalu aktifkan kedua sakelar simbol sebelum melewati gerbang ganda.';
      } else if (level.puzzle.type === 'arcade') {
        gateTitle = 'Aktifkan kedua sakelar gerbang';
        gateDesc = 'Sentuh kedua sakelar simbol untuk membuka gerbang menuju portal.';
      }
      main('gate', gateTitle, gateDesc, 1);
      main('exit', 'Capai portal keluar', 'Sentuh portal cahaya di ujung level untuk menyelesaikan petualangan.', 1);
    }
    side('coins', 'Kolektor Koin', `Kumpulkan ${10} koin emas di level ini.`, 10, { xp: 25, coins: 15 });
    side('gems', 'Pemburu Permata', 'Kumpulkan 3 permata (Diamond) yang tersebar di level.', 3, { xp: 30, coins: 20 });
    if (this.arcade) {
      side('gems2', 'Kilau Hutan', `Kumpulkan total ${ARCADE_CONFIG.gems || 3} permata.`, 3, { xp: 30, coins: 20 });
    }
    if (def.sideKills > 0) {
      side('monsters', 'Penakluk Monster', `Kalahkan ${def.sideKills} monster di level ini.`, def.sideKills, { xp: 35, coins: 20 });
    }
    side('chests', 'Pembuka Peti', this.isBossLevel ? 'Buka peti harta karun besar.' : 'Buka 2 peti harta karun, termasuk peti rahasia di jalur tersembunyi.', this.isBossLevel ? 1 : 2, { xp: 30, coins: 20 });
    side('hidden', 'Harta Tersembunyi', `Temukan ${level.hiddenInfo.relic ? 'relik' : 'item'} tersembunyi: ${level.hiddenInfo.nameId}.`, 1, { xp: 50, coins: 30 });
    if (level.animal) {
      side('rescue', 'Sahabat Terjebak', `Bebaskan ${ANIMALS[level.worldIndex % ANIMALS.length].name} dari kandangnya.`, 1, { xp: 40, coins: 25 });
    }
    side('noLife', 'Tanpa Kehilangan Nyawa', 'Selesaikan level tanpa kehilangan satu pun nyawa.', 1, { xp: 50, coins: 40 });
    return missions;
  }

  updateMissions() {
    if (!this.missions) return;
    const totals = this.getTotals();
    const noLifeLost = this.players.every((p) => p.lives === 3);
    for (const m of this.missions) {
      switch (m.id) {
        case 'gate': m.progress = this.level.puzzle.solved ? 1 : 0; m.done = !!this.level.puzzle.solved; break;
        case 'boss': m.progress = this.arena && this.arena.cleared ? 1 : 0; m.done = !!(this.arena && this.arena.cleared); break;
        case 'chest': m.progress = this.arena && this.arena.chestOpened ? 1 : 0; m.done = !!(this.arena && this.arena.chestOpened); break;
        case 'exit': m.progress = this.finished ? 1 : 0; m.done = !!this.finished; break;
        case 'coins': m.progress = Math.min(m.target, totals.coins); m.done = m.progress >= m.target; break;
        case 'gems': m.progress = Math.min(m.target, totals.gems); m.done = m.progress >= m.target; break;
        case 'gems2': m.progress = Math.min(m.target, totals.gems); m.done = m.progress >= m.target; break;
        case 'monsters': m.progress = Math.min(m.target, totals.kills); m.done = m.progress >= m.target; break;
        case 'chests': m.progress = Math.min(m.target, totals.chests); m.done = m.progress >= m.target; break;
        case 'hidden': m.progress = this.hiddenFound ? 1 : 0; m.done = this.hiddenFound; break;
        case 'rescue': m.progress = this.animalFreed ? 1 : 0; m.done = this.animalFreed; break;
        case 'noLife':
          m.failed = !noLifeLost;
          m.done = this.finished && noLifeLost;
          m.progress = m.done ? 1 : 0;
          break;
        default: break;
      }
    }
  }

  getStatus(p) {
    if (p.out) return 'Habis';
    if (p.downed) return 'Pingsan';
    if (this.state === 'winning') return 'Menang!';
    return 'Aktif';
  }

  getHud() {
    return {
      mode: this.mode, arcade: this.arcade, coop: this.coop,
      time: this.time, timeLeft: this.timeLeft, state: this.state,
      levelName: this.levelName, worldName: this.level.world.name, worldIndex: this.worldIndex, levelIndex: this.levelIndex,
      theme: this.theme, isBoss: this.isBossLevel, difficulty: this.level.difficulty,
      width: this.level.width, camX: this.camX,
      progress: clampNum((this.arena && this.arena.started ? this.arena.x2 - 120 : Math.max(...this.players.map((p) => p.x))) / (this.level.width - 120), 0, 1),
      totals: this.getTotals(),
      players: this.players.map((p) => {
        const powers = [];
        if (p.shieldTimer > 0) powers.push({ icon: 'shield', t: p.shieldTimer, max: 8, charges: p.shieldCharges, label: p.shieldCharges > 1 ? `Perisai x${p.shieldCharges}` : 'Perisai' });
        if (p.shieldAura > 0) powers.push({ icon: 'shield', t: p.shieldAura, max: 6.5, label: 'Aura Sihir' });
        if (p.speedTimer > 0) powers.push({ icon: 'boots', t: p.speedTimer, max: 8, label: 'Sepatu Cepat' });
        if (p.jumpTimer > 0) powers.push({ icon: 'jump', t: p.jumpTimer, max: 10, label: 'Lompat Super' });
        if (p.hammerTimer > 0) powers.push({ icon: 'hammer', t: p.hammerTimer, max: 10, label: 'Palu Sihir' });
        if (p.growTimer > 0) powers.push({ icon: 'jump', t: p.growTimer, max: 12, label: 'Tumbuh Besar' });
        if (p.invulnTimer > 0) powers.push({ icon: 'shield', t: p.invulnTimer, max: 8, label: 'Anti Serangan' });
        if (p.shootTimer > 0) powers.push({ icon: 'compass', t: p.shootTimer, max: 15, label: 'Senjata Tembak' });
        if (p.axeTimer > 0) powers.push({ icon: 'hammer', t: p.axeTimer, max: 15, label: 'Kapak Besar' });
        if (p.revealActive) powers.push({ icon: p.mapActive ? 'map' : 'compass', t: -1, max: 1, label: 'Petunjuk Harta' });
        return {
          slot: p.slot, charId: p.charId, charName: p.char.name, name: p.name,
          label: this.arcade ? p.name : `P${p.slot + 1}`,
          hp: p.hp, maxHp: p.maxHp, lives: p.lives, out: p.out, downed: p.downed, status: this.getStatus(p),
          abilityName: p.char.ability.name, abilityCd: Math.max(0, p.abilityCd), abilityCdMax: p.abilityCdMax,
          abilityReady: p.abilityCd <= 0.01 && !p.out && !p.downed,
          powers, stats: { ...p.stats },
          keyLight: p.keyGlow || 0
        };
      }),
      puzzle: {
        type: this.level.puzzle.type, solved: !!this.level.puzzle.solved, progress: this.level.puzzle.progress || 0,
        sequence: this.level.puzzle.sequence || [], keyRequired: !!this.level.puzzle.keyRequired, keyFound: !!this.level.puzzle.keyFound,
        total: this.level.switches.length,
        onCount: this.level.switches.filter((s) => s.on).length
      },
      boss: this.boss ? {
        name: this.boss.name, title: this.boss.title, phase: this.boss.phase, hp: this.boss.hp, maxHp: this.boss.maxHp,
        ratio: this.boss.hp / this.boss.maxHp, state: this.boss.state, active: this.arena.started,
        vulnerable: this.boss.state === 'vulnerable', cleared: this.arena.cleared
      } : null,
      reveal: this.revealSpecial && !this.level.hidden.taken,
      bigChestReady: !!(this.bigChest && !this.bigChest.opened),
      portalActive: !!this.level.portal.active
    };
  }

  // ---------- tiny FX & utility ----------
  playSfx(name, throttleKey = null, throttle = 0.045) {
    if (!this.audio) return;
    if (throttleKey) {
      const last = this.sfxStamps[throttleKey] || -9;
      if (this.t - last < throttle) return;
      this.sfxStamps[throttleKey] = this.t;
    }
    this.audio.sfx(name);
  }

  addShake(mag, dur = 0.25) {
    if (this.profile?.settings && this.profile.settings.shake === false) return;
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeT = Math.max(this.shakeT, dur);
  }

  toast(text, color = '#fff6dc', life = 1.9) {
    this.toasts.push({ text, color, t: 0, life });
    if (this.toasts.length > 3) this.toasts.shift();
  }

  announce(title, sub = '', color = '#ffe27a', life = 2.2) {
    this.banner = { title, sub, color, t: 0, life };
  }

  floatText(x, y, text, color = '#fff6dc', size = 18) {
    this.floatTexts.push({ x, y, text, color, size, t: 0, life: 0.95 });
    if (this.floatTexts.length > 30) this.floatTexts.shift();
  }

  spawnParticles(x, y, opts = {}) {
    const count = opts.count ?? 10;
    const colors = opts.colors || ['#ffe27a', '#ffffff'];
    const speed = opts.speed ?? 220;
    const life = opts.life ?? 0.6;
    const size = opts.size ?? 5;
    const type = opts.type || 'circle';
    const gravity = opts.gravity ?? 520;
    const angle = opts.angle ?? null;
    const spread = opts.spread ?? Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const a = angle == null ? this.rnd() * Math.PI * 2 : angle + (this.rnd() - 0.5) * spread;
      const sp = speed * (0.35 + this.rnd() * 0.85);
      const l = life * (0.6 + this.rnd() * 0.7);
      this.particles.push({
        x, y, vx: Math.cos(a) * sp + (opts.vx || 0), vy: Math.sin(a) * sp + (opts.vy || 0),
        life: l, maxLife: l, size: size * (0.6 + this.rnd() * 0.9), color: colors[Math.floor(this.rnd() * colors.length)],
        type, gravity, rot: this.rnd() * 6.28, vr: (this.rnd() - 0.5) * 10, alpha: opts.alpha ?? 1
      });
    }
    if (this.particles.length > 420) this.particles.splice(0, this.particles.length - 420);
  }

  creditItem(id) {
    this.collectedItems[id] = (this.collectedItems[id] || 0) + 1;
  }

  getSolids() {
    const solids = [];
    for (const pl of this.level.platforms) solids.push(pl);
    for (const b of this.boulders) {
      if (!b.broken) solids.push({ x: b.x - b.w / 2, y: b.y - b.h / 2, w: b.w, h: b.h, boulder: b });
    }
    const d = this.level.door;
    if (d && !d.open) solids.push({ x: d.x - d.w / 2, y: d.y - d.h, w: d.w, h: d.h, door: d });
    return solids;
  }

  groundYAt(x, maxY = Infinity) {
    let best = null;
    for (const pl of this.level.platforms) {
      if (x >= pl.x + 2 && x <= pl.x + pl.w - 2 && pl.y <= maxY) {
        if (best === null || pl.y < best) best = pl.y;
      }
    }
    return best;
  }

  hasGroundAt(x) {
    for (const pl of this.level.platforms) {
      if ((pl.type === 'ground' || pl.type === 'arena') && x > pl.x + 6 && x < pl.x + pl.w - 6) return true;
    }
    return false;
  }

  debug = {
    teleport: (x, y = GROUND_Y, slot = 0) => { const p = this.players[slot]; if (p) { p.x = x; p.y = y; p.vx = 0; p.vy = 0; } },
    solveGate: () => this.debugSolveGate(),
    hurtBoss: (n = 5) => { if (this.boss) this.damageBoss(this.boss, n, 'debug', this.players[0]); },
    win: () => { const p = this.players[0]; this.finishLevel(p); },
    skipWin: () => { if (this.state === 'winning') this.winTimer = 0.01; }
  };
}
