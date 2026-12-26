// ============================================================
// GameRun mechanics - abilities, power-ups, puzzles, loot, damage
// ============================================================
import { VIEW_H, GROUND_Y, getItemInfo, WEAPONS } from './data.js';
import { PLAYER_H, SLIDE_H, overlap, pBox, mBox, bossBox, clampNum } from './run-core.js';
import { saveProfile } from './save.js';

const SPLASH = ['#c8fbff', '#ffffff', '#ffe27a'];

export function installMechanics(GameRun) {
  Object.assign(GameRun.prototype, {
    // ---------- Player actions ----------
    startSlide(p, dir) {
      p.slideTimer = 0.42;
      p.slideDir = dir;
      p.facing = dir;
      p.abilityDir = dir;
      p.vy = 0;
      this.playSfx('slide', 'slide', 0.2);
      this.spawnParticles(p.x - dir * 16, p.y - 6, { count: 5, colors: ['#fff6dc', '#d8cfc0'], speed: 120, life: 0.35, size: 5, gravity: -20, vx: -dir * 140 });
    },

    useAbility(p) {
      if (p.abilityCd > 0 || p.out || p.downed) return false;
      const ch = p.char;
      const mastered = this.mastered;
      const cd = mastered ? ch.ability.cooldownPlus : ch.ability.cooldown;
      p.abilityCd = cd;
      p.abilityCdMax = cd;
      p.abilityAnim = 0.42;
      p.slideTimer = 0;
      switch (p.charId) {
        case 'max': {
          p.abilityActive = 0.34;
          p.abilityDir = p.facing;
          p.dashHits = new Set();
          p.vy = 0;
          this.playSfx('dash');
          this.addShake(5, 0.2);
          this.spawnParticles(p.x, p.y - 34, { count: 12, colors: ['#ffd166', '#ff8a3d', '#fff6dc'], speed: 280, life: 0.45, size: 6, gravity: 40, angle: p.facing > 0 ? Math.PI : 0, spread: 0.8 });
          break;
        }
        case 'luna': {
          const aura = mastered ? 6.5 : 5;
          p.shieldAura = aura;
          p.shieldTimer = Math.max(p.shieldTimer, aura);
          p.shieldCharges = Math.max(p.shieldCharges, mastered ? 3 : 2);
          p.auraTimer = 0.12;
          p.auraBossCd = 0;
          this.playSfx('shield');
          this.spawnParticles(p.x, p.y - 38, { count: 16, colors: ['#7df3ff', '#b9f8ff', '#c7b2ff'], speed: 190, life: 0.6, size: 5, gravity: -40, type: 'star' });
          break;
        }
        case 'rocky': {
          p.abilityActive = 0.35;
          p.smashDelay = 0.17;
          p.smashDone = false;
          this.playSfx('trap');
          break;
        }
        case 'zippy': {
          this.traps.push({
            x: p.x + p.facing * 44, y: p.y - 26, vx: p.facing * 430, vy: -260, w: 34, h: 30,
            landed: false, armTimer: 0.28, life: 7, radius: mastered ? 114 : 90, damage: 2 + (mastered ? 1 : 0) + (p.hammerTimer > 0 ? 1 : 0) + (p.weaponBonus || 0),
            owner: p, seed: this.rnd() * 6, exploded: false, airTime: 0
          });
          this.playSfx('trap');
          break;
        }
        case 'nova': {
          const count = mastered ? 7 : 5;
          for (let i = 0; i < count; i++) {
            const a = -Math.PI / 2 + (i / count) * Math.PI * 2;
            this.pProj.push({
              x: p.x, y: p.y - 36, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, life: 0.9, radius: 18,
              damage: 2 + (mastered ? 1 : 0) + (p.hammerTimer > 0 ? 1 : 0) + (p.weaponBonus || 0), type: 'star', owner: p, hits: new Set(), rot: a
            });
          }
          this.playSfx('star');
          this.spawnParticles(p.x, p.y - 36, { count: 14, colors: ['#ffe66d', '#ff8bd0', '#b9f8ff'], speed: 230, life: 0.55, size: 5, gravity: 0, type: 'star' });
          break;
        }
        default: break;
      }
      this.floatText(p.x, p.y - 96, ch.ability.name, ch.colors.accent || '#ffe27a', 15);
      return true;
    },

    doSmash(p) {
      const mastered = this.mastered;
      const radius = mastered ? 170 : 140;
      const dmg = 3 + (mastered ? 1 : 0) + (p.hammerTimer > 0 ? 1 : 0) + (p.weaponBonus || 0);
      this.addShake(11, 0.32);
      this.playSfx('smash');
      const ringCols = ['#ffd166', '#ff8a3d', '#fff6dc', this.world.palette.accent || '#7df3ff'];
      this.spawnParticles(p.x, p.y - 8, { count: 26, colors: ringCols, speed: 420, life: 0.55, size: 7, gravity: 90 });
      this.spawnParticles(p.x, p.y - 22, { count: 10, colors: ringCols, speed: 190, life: 0.5, size: 9, gravity: -40, type: 'star' });
      for (const m of this.monsters) {
        if (m.dead) continue;
        if (Math.abs(m.x - p.x) < radius + m.w / 2 && Math.abs((m.y - m.h / 2) - (p.y - 28)) < 160) {
          this.damageMonster(m, dmg, 'smash', p);
        }
      }
      if (this.boss && this.bossActive()) {
        if (Math.abs(this.boss.x - p.x) < radius + 84) this.damageBoss(this.boss, dmg, 'smash', p);
      }
      for (const b of this.boulders) {
        if (!b.broken && Math.abs(b.x - p.x) < radius + 22 && Math.abs(b.y - p.y) < 165) this.breakBoulder(b, p);
      }
      for (const sw of this.level.switches) {
        if (Math.abs(sw.x - p.x) < radius + 12) this.triggerSwitch(sw, p, true);
      }
    },

    explodeTrap(trap) {
      if (trap.exploded) return;
      trap.exploded = true;
      trap.life = 0.14;
      const cols = ['#7df3ff', '#ffe27a', '#ffffff', '#22c7c1'];
      this.addShake(8, 0.25);
      this.playSfx('smash');
      this.spawnParticles(trap.x, trap.y - 14, { count: 24, colors: cols, speed: 360, life: 0.5, size: 6, gravity: 160, type: 'star' });
      for (const m of this.monsters) {
        if (m.dead) continue;
        if (Math.abs(m.x - trap.x) < trap.radius + m.w / 2 && Math.abs((m.y - 24) - (trap.y - 16)) < 120) {
          this.damageMonster(m, trap.damage, 'trap', trap.owner);
        }
      }
      if (this.boss && this.bossActive() && Math.abs(this.boss.x - trap.x) < trap.radius + 90) {
        this.damageBoss(this.boss, trap.damage, 'trap', trap.owner);
      }
      for (const sw of this.level.switches) {
        if (Math.abs(sw.x - trap.x) < trap.radius) this.triggerSwitch(sw, trap.owner, true);
      }
      for (const b of this.boulders) {
        if (!b.broken && trap.owner && trap.owner.hammerTimer > 0 && Math.abs(b.x - trap.x) < trap.radius + 20) this.breakBoulder(b, trap.owner);
      }
      this.onMonsterKillFx();
    },

    onMonsterKillFx() {},

    // ---------- Power-ups & collectibles ----------
    collectCoin(p, n = 1) {
      if (!p) return;
      p.stats.coins += n;
      for (let i = 0; i < n; i++) this.creditItem('coin');
      this.floatText(p.x, p.y - 86, `+${n} Koin`, '#ffe27a', 15);
      this.spawnParticles(p.x, p.y - 58, { count: 5, colors: ['#ffe27a', '#fff6c8'], speed: 150, life: 0.4, size: 4, gravity: 140, type: 'star' });
      this.playSfx('coin', 'coin', 0.055);
    },

    collectGem(p, n = 1) {
      if (!p) return;
      p.stats.gems += n;
      for (let i = 0; i < n; i++) this.creditItem('gem');
      this.floatText(p.x, p.y - 88, `+${n} Permata`, '#8ff0ff', 18);
      this.spawnParticles(p.x, p.y - 58, { count: 16, colors: ['#d9fbff', '#5fe0ff', '#8b6bff', '#ffffff'], speed: 230, life: 0.65, size: 5, gravity: 80, type: 'star' });
      this.playSfx('gem', 'gem', 0.06);
      this.addShake(3, 0.15);
    },

    collectHidden(p) {
      const h = this.level.hidden;
      if (!h || h.taken) return;
      h.taken = true;
      this.hiddenFound = true;
      this.hiddenBy = p.slot;
      p.stats.hidden = 1;
      const info = this.level.hiddenInfo;
      this.creditItem(h.itemId);
      this.floatText(h.x, h.y - 34, info.nameId, '#ffe27a', 20);
      this.spawnParticles(h.x, h.y, { count: 30, colors: ['#ffe27a', '#fffbe0', '#7df3ff', '#ff8bd0'], speed: 300, life: 0.9, size: 6, gravity: 60, type: 'star' });
      this.playSfx('gem');
      this.playSfx('unlock');
      this.addShake(6, 0.25);
      this.announce('HARTA TERSEMBUNYI DITEMUKAN!', `${info.nameId} — ${info.name}`, '#ffe27a', 2.1);
      this.updateMissions();
    },

    applyPowerup(p, itemId, opts = {}) {
      if (!p) return;
      const info = getItemInfo(itemId);
      if (itemId === 'coin') { this.collectCoin(p, 1); return; }
      if (itemId === 'gem') { this.collectGem(p, 1); return; }
      switch (itemId) {
        case 'key':
          p.stats.keys++;
          this.creditItem('key');
          this.level.puzzle.keyFound = true;
          if (this.level.keyPickup) this.level.keyPickup.taken = true;
          if (this.level.door) this.level.door.showKey = false;
          p.keyGlow = 1.2;
          this.playSfx('key');
          this.spawnParticles(p.x, p.y - 60, { count: 20, colors: ['#ffe27a', '#fff6c8', '#ffb347'], speed: 240, life: 0.7, size: 5, gravity: 200, type: 'star' });
          this.announce('KUNCI KUNO DITEMUKAN!', 'Aktifkan kedua sakelar simbol untuk membuka gerbang ganda.', '#ffe27a', 2.2);
          if (this.level.switches.every((s) => s.on)) this.openDoor(p);
          this.updateMissions();
          return;
        case 'map':
          p.mapActive = true; p.revealActive = true; p.mapTimer = 9999;
          this.revealSpecial = true;
          this.extraScore += 150;
          this.toast('Peta Harta Karun: lokasi harta tersembunyi ditandai!', '#ffe27a');
          break;
        case 'compass':
          p.mapActive = false; p.revealActive = true; p.compassTimer = 9999;
          this.revealSpecial = true;
          this.toast('Kompas Emas: ikuti panah emas menuju harta tersembunyi!', '#ffe27a');
          break;
        case 'potion':
          p.abilityCd = 0;
          p.abilityAnim = 0.3;
          this.floatText(p.x, p.y - 92, 'Kemampuan Siap!', '#ffb3e8', 17);
          break;
        case 'shield':
          p.shieldTimer = Math.max(p.shieldTimer, 8);
          p.shieldCharges = Math.max(p.shieldCharges, 1);
          this.toast('Perisai Energi: menahan 1 serangan!', '#7df3ff');
          break;
        case 'boots':
          p.speedTimer = 8;
          this.toast('Sepatu Cepat: lari lebih cepat 8 detik!', '#ffb45e');
          break;
        case 'jump':
          p.jumpTimer = 10;
          this.toast('Lompat Super: lompatan lebih tinggi 10 detik!', '#8ef0a1');
          break;
        case 'heart':
          p.hp = Math.min(p.maxHp, p.hp + 1);
          this.floatText(p.x, p.y - 92, '+1 Hati', '#ff8fa3', 18);
          break;
        case 'hammer':
          p.hammerTimer = 10;
          this.toast('Palu Sihir: kemampuan +1 damage & menghancurkan batu!', '#c7d0e8');
          break;
        case 'grow':
          p.growTimer = Math.max(p.growTimer, 12);
          p.hp = Math.min(p.maxHp, p.hp + 2);
          this.toast('Tumbuh Besar: ukuran +50% dan +2 hati!', '#8ef0a1');
          break;
        case 'lightning':
          this.castLightning(p);
          break;
        case 'invuln':
          p.invulnTimer = Math.max(p.invulnTimer, 8);
          this.toast('Anti Serangan: kebal 8 detik!', '#7df3ff');
          break;
        case 'shoot':
          p.shootTimer = Math.max(p.shootTimer, 15);
          this.toast('Senjata Tembak: tekan aksi untuk menembak!', '#ffd166');
          break;
        case 'axe':
          p.axeTimer = Math.max(p.axeTimer, 15);
          this.toast('Kapak Besar: tekan aksi untuk menyerang musuh!', '#c7d0e8');
          break;
        case 'gift':
          this.grantWeaponGift(p);
          return;
        case 'mystery':
          this.creditItem('mystery');
          this.openMysteryChest(p);
          return;
        default: break;
      }
      if (!opts.noCredit) this.creditItem(itemId);
      this.spawnParticles(p.x, p.y - 54, { count: 15, colors: [info.relic ? '#ffe27a' : '#fffbe0', '#7df3ff', '#ff8bd0', p.char.colors.main], speed: 210, life: 0.65, size: 5, gravity: 110, type: 'star' });
      this.playSfx('power', 'power', 0.08);
      this.floatText(p.x, p.y - 104, info.nameId, '#fff6dc', 16);
      this.updateMissions();
    },

    castLightning(p) {
      const targets = [...this.monsters, ...(this.boss ? [this.boss] : []), ...(this.bossMinions || [])];
      let hit = 0;
      for (const m of targets) {
        if (!m || m.dead) continue;
        if (m.x < this.camX - 60 || m.x > this.camX + VIEW_W + 60) continue;
        const dmg = 2 + (p.hammerTimer > 0 ? 1 : 0);
        if (m === this.boss) {
          this.damageBoss(m, dmg, 'lightning', p);
        } else {
          this.damageMonster(m, dmg, 'lightning', p);
        }
        this.spawnParticles(m.x, m.y - 20, { count: 12, colors: ['#ffe27a', '#fffbe0', '#ff9b4a'], speed: 260, life: 0.5, size: 5, gravity: 120, type: 'star' });
        this.floatText(m.x, m.y - 40, `-${dmg}`, '#ffe27a', 16);
        hit++;
      }
      // lightning visual particles along screen
      for (let i = 0; i < 6; i++) {
        this.spawnParticles(this.camX + (i + 0.5) * (VIEW_W / 6), 0, { count: 8, colors: ['#ffe27a', '#ffffff'], speed: 60, life: 0.4, size: 4, gravity: 0, type: 'star' });
      }
      this.playSfx('hit');
      this.addShake(8, 0.3);
      this.toast(`Petir menyambar ${hit} musuh!`, '#ffe27a');
      this.updateMissions();
    },

    fireShot(p) {
      const dir = p.facing || 1;
      const dmg = 1 + (p.hammerTimer > 0 ? 1 : 0) + (p.weaponBonus || 0);
      this.playerShots = this.playerShots || [];
      this.playerShots.push({ x: p.x + dir * 30, y: p.y - 50, vx: dir * 620, vy: -40, r: 10, kind: 'fireball', damage: dmg, life: 2.0, rot: 0, owner: p });
      this.spawnParticles(p.x + dir * 20, p.y - 50, { count: 6, colors: ['#ffb347', '#fff6dc'], speed: 180, life: 0.35, size: 4, gravity: 20, type: 'star' });
      this.addShake(3, 0.12);
      this.playSfx('hit');
    },

    fireArrow(p) {
      const dir = p.facing || 1;
      const dmg = 2 + (p.hammerTimer > 0 ? 1 : 0) + (p.weaponBonus || 0);
      this.playerShots = this.playerShots || [];
      this.playerShots.push({ x: p.x + dir * 28, y: p.y - 46, vx: dir * 820, vy: -70, gravity: 260, r: 9, kind: 'arrow', damage: dmg, life: 1.8, rot: 0, owner: p });
      this.spawnParticles(p.x + dir * 18, p.y - 46, { count: 5, colors: ['#ffe27a', '#fff6dc'], speed: 140, life: 0.3, size: 4, gravity: 20, type: 'star' });
      this.addShake(2, 0.1);
      this.playSfx('hit');
    },

    throwSpear(p) {
      const dir = p.facing || 1;
      const dmg = 3 + (p.hammerTimer > 0 ? 1 : 0) + (p.weaponBonus || 0);
      this.playerShots = this.playerShots || [];
      this.playerShots.push({ x: p.x + dir * 34, y: p.y - 48, vx: dir * 700, vy: -120, gravity: 420, r: 11, kind: 'spear', damage: dmg, life: 2.2, rot: 0, owner: p });
      this.spawnParticles(p.x + dir * 24, p.y - 48, { count: 7, colors: ['#c7d0e8', '#ffffff', '#ffd166'], speed: 170, life: 0.35, size: 4, gravity: 30, type: 'star' });
      this.addShake(4, 0.14);
      this.playSfx('hit');
    },

    throwBomb(p) {
      const dir = p.facing || 1;
      const dmg = 3 + (p.hammerTimer > 0 ? 1 : 0) + (p.weaponBonus || 0);
      this.playerShots = this.playerShots || [];
      this.playerShots.push({ x: p.x + dir * 26, y: p.y - 54, vx: dir * 430, vy: -330, gravity: 900, r: 12, kind: 'bomb', damage: dmg, life: 3.0, rot: 0, owner: p, fuse: 1.4 });
      this.spawnParticles(p.x + dir * 16, p.y - 54, { count: 6, colors: ['#ffd166', '#ff8a3d', '#ffffff'], speed: 150, life: 0.35, size: 4, gravity: 60, type: 'star' });
      this.addShake(3, 0.12);
      this.playSfx('trap');
    },

    explodeBomb(s) {
      if (s.gone) return;
      s.gone = true;
      const radius = 118;
      const dmg = s.damage || 3;
      const cols = ['#ffd166', '#ff8a3d', '#ffffff', '#ff5e3a'];
      this.addShake(10, 0.35);
      this.timeScale = 0.35;
      this.timeScaleTimer = 0.45;
      this.playSfx('smash');
      this.spawnParticles(s.x, s.y, { count: 26, colors: cols, speed: 360, life: 0.55, size: 7, gravity: 140, type: 'star' });
      this.spawnParticles(s.x, s.y, { count: 14, colors: cols, speed: 230, life: 0.45, size: 6, gravity: 90 });
      const targets = [...this.monsters, ...(this.boss ? [this.boss] : []), ...(this.bossMinions || [])];
      for (const m of targets) {
        if (!m || m.dead) continue;
        const dx = m.x - s.x;
        const dy = (m.y - (m.h || 60) * 0.5) - s.y;
        if (Math.hypot(dx, dy) < radius + (m.w || 40) * 0.4) {
          if (m === this.boss) this.damageBoss(m, dmg, 'bomb', s.owner);
          else this.damageMonster(m, dmg, 'bomb', s.owner);
        }
      }
      for (const b of this.boulders) {
        if (!b.broken && Math.hypot(b.x - s.x, b.y - s.y) < radius + 20) this.breakBoulder(b, s.owner);
      }
      this.updateMissions();
    },

    swingAxe(p) {
      const dir = p.facing || 1;
      const dmg = 2 + (p.weaponBonus || 0);
      const cx = p.x + dir * 46;
      const cy = p.y - 40;
      const targets = [...this.monsters, ...(this.boss ? [this.boss] : []), ...(this.bossMinions || [])];
      let hit = 0;
      for (const m of targets) {
        if (!m || m.dead) continue;
        if (Math.abs(m.x - cx) < 62 && Math.abs(m.y - cy) < 70) {
          m.vx = dir * 220;
          hit++;
          if (m === this.boss) {
            this.damageBoss(m, dmg, 'axe', p);
          } else {
            this.damageMonster(m, dmg, 'axe', p);
          }
        }
      }
      this.spawnParticles(cx, cy, { count: 14, colors: ['#c7d0e8', '#ffffff', '#ffd166'], speed: 240, life: 0.4, size: 5, gravity: 80, type: 'star' });
      this.playSfx('hit');
      this.addShake(4, 0.18);
      this.toast(`Kapak Besar mengenai ${hit} musuh!`, '#c7d0e8');
      this.updateMissions();
    },

    grantWeaponGift(p) {
      const pool = ['pistol', 'bomb', 'axe', 'arrow', 'spear'];
      const candidates = pool.filter((x) => x !== p.currentWeapon);
      const arr = candidates.length ? candidates : pool;
      const w = arr[Math.floor(this.rnd() * arr.length)];
      p.currentWeapon = w;
      p.weaponCd = 0;
      this.triggerWeaponCinematic(p, w);
      this.updateMissions();
    },

    triggerWeaponCinematic(p, weaponId) {
      const names = { pistol: 'Pistol', bomb: 'Bom', axe: 'Kapak', arrow: 'Panah', spear: 'Tombak' };
      const colors = {
        pistol: ['#ffe27a', '#fff6dc', '#ff9b4a'],
        bomb: ['#ff8a3d', '#ffffff', '#ffd166'],
        axe: ['#c7d0e8', '#ffffff', '#ffd166'],
        arrow: ['#ffe27a', '#fff6dc', '#7df3ff'],
        spear: ['#cfd8e6', '#ffffff', '#a8ff9b']
      };
      const c = colors[weaponId] || ['#ffe27a', '#ffffff'];
      this.timeScale = 0.4;
      this.timeScaleTimer = 0.6;
      this.addShake(14, 0.45);
      try { this.playSfx('unlock'); } catch (e) {}
      try { this.playSfx('power'); } catch (e) {}
      this.spawnParticles(p.x, p.y - 62, { count: 46, colors: [...c, '#ffffff', '#7df3ff', '#ff8bd0'], speed: 460, life: 1.1, size: 8, gravity: 60, type: 'star' });
      this.spawnParticles(p.x, p.y - 62, { count: 22, colors: c, speed: 280, life: 0.75, size: 9, gravity: 40, type: 'circle' });
      this.announce('🎁 KADO HARTA SENJATA!', `${names[weaponId] || weaponId} diperoleh! Tekan Aksi untuk menggunakannya.`, '#ffe27a', 2.8);
      this.toast(`Senjata baru: ${names[weaponId] || weaponId}!`, '#ffe27a');
      this.floatText(p.x, p.y - 110, names[weaponId] || weaponId, '#fff6dc', 20);
    },

    openMysteryChest(p) {
      const roll = Math.floor(this.rnd() * 5);
      if (roll === 0) {
        this.collectCoin(p, 12);
        this.toast('Peti Misteri: 12 koin emas!', '#ffe27a');
      } else if (roll === 1) {
        this.collectGem(p, 2);
        this.toast('Peti Misteri: 2 permata!', '#8ff0ff');
      } else if (roll === 2) {
        const pool = ['potion', 'shield', 'boots', 'jump', 'heart', 'hammer'];
        const item = pool[Math.floor(this.rnd() * pool.length)];
        this.applyPowerup(p, item);
        this.toast(`Peti Misteri: ${getItemInfo(item).nameId}!`, '#ffe27a');
      } else if (roll === 3) {
        this.applyPowerup(p, 'gift');
      } else {
        p.abilityCd = 0;
        this.collectCoin(p, 6);
        this.toast('Peti Misteri: kemampuan diisi ulang + 6 koin!', '#c7b2ff');
      }
    },

    spawnCoinBurst(x, y, count, owner) {
      for (let i = 0; i < count; i++) {
        this.flyCoins.push({
          x: x + (this.rnd() - 0.5) * 24, y: y - 6, vx: (this.rnd() - 0.5) * 340, vy: -240 - this.rnd() * 250,
          t: 0, phase: this.rnd() * 6, life: 7, ownerSlot: owner ? owner.slot : -1
        });
      }
    },

    breakBoulder(b, p) {
      if (!b || b.broken) return;
      b.broken = true;
      b.hit = 0.3;
      const cx = b.x, cy = b.y;
      this.addShake(6, 0.22);
      this.playSfx('hit');
      this.playSfx('smash');
      this.spawnParticles(cx, cy, { count: 18, colors: ['#c8c3dd', '#8d8aa6', '#ffe27a', this.world.palette.top], speed: 260, life: 0.65, size: 7, gravity: 640 });
      this.spawnCoinBurst(cx, cy - 8, 2 + (this.rnd() < 0.5 ? 1 : 0), p);
      this.floatText(cx, cy - 44, 'Batu pecah!', '#ffe27a', 15);
    },

    // ---------- Puzzle gates ----------
    triggerSwitch(sw, p, fromSmash = false) {
      const pz = this.level.puzzle;
      if (!pz || pz.type === 'boss' || pz.solved) return;
      if (pz.failTimer > 0) return;
      if (pz.type === 'sequence') {
        if (sw.on) return;
        const expected = pz.sequence[pz.progress];
        if (sw.symbol === expected) {
          sw.on = true;
          pz.progress++;
          this.playSfx('puzzle');
          this.spawnParticles(sw.x, sw.y - 58, { count: 12, colors: [sw.color, '#fff6dc', '#ffe27a'], speed: 190, life: 0.55, size: 5, gravity: 60, type: 'star' });
          this.floatText(sw.x, sw.y - 116, `${pz.progress}/${pz.sequence.length}`, '#ffe27a', 19);
          if (pz.progress >= pz.sequence.length) this.openDoor(p);
        } else {
          pz.failTimer = 0.6;
          pz.progress = 0;
          this.playSfx('wrong');
          this.addShake(6, 0.25);
          this.spawnParticles(sw.x, sw.y - 58, { count: 12, colors: ['#ff8f8f', '#ffd0d0'], speed: 160, life: 0.45, size: 5, gravity: 220 });
          this.floatText(sw.x, sw.y - 116, 'Urutan salah!', '#ff9a9a', 17);
          this.toast('Urutan salah! Lihat papan petunjuk, lalu sentuh sakelar dari awal.', '#ffb3b3');
        }
      } else {
        if (sw.on) return;
        sw.on = true;
        this.playSfx('puzzle');
        this.spawnParticles(sw.x, sw.y - 58, { count: 12, colors: [sw.color, '#fff6dc', '#ffe27a'], speed: 190, life: 0.55, size: 5, gravity: 60, type: 'star' });
        const allOn = this.level.switches.every((s) => s.on);
        if (allOn) {
          if (pz.keyRequired && !pz.keyFound) {
            this.toast('Kedua sakelar aktif! Sekarang temukan Kunci Kuno.', '#ffe27a');
          } else {
            this.openDoor(p);
          }
        } else {
          this.floatText(sw.x, sw.y - 116, 'Sakelar aktif!', sw.color, 16);
        }
      }
      this.updateMissions();
    },

    openDoor(p) {
      const pz = this.level.puzzle;
      const door = this.level.door;
      if (!pz || pz.solved) return;
      pz.solved = true;
      pz.progress = pz.sequence.length || this.level.switches.length;
      if (door) { door.open = true; door.showKey = false; }
      this.playSfx('gate');
      this.addShake(8, 0.4);
      if (door) {
        this.spawnParticles(door.x, door.y - 100, { count: 26, colors: ['#ffe27a', '#fffbe0', door.open ? '#8ef0a1' : '#7df3ff', this.world.palette.top], speed: 280, life: 0.9, size: 6, gravity: 100, type: 'star' });
      }
      this.announce('GERBANG TERBUKA!', pz.keyRequired ? 'Kunci Kuno dan dua sakelar telah digunakan.' : 'Jalur menuju peti dan portal kini terbuka.', '#8ef0a1', 2.0);
      this.updateMissions();
    },

    resetSequence() {
      const pz = this.level.puzzle;
      if (!pz || pz.type !== 'sequence') return;
      pz.failTimer = 0;
      pz.progress = 0;
      for (const sw of this.level.switches) sw.on = false;
    },

    updatePuzzle(dt) {
      const pz = this.level.puzzle;
      if (!pz) return;
      if (pz.failTimer > 0) {
        pz.failTimer -= dt;
        if (pz.failTimer <= 0) this.resetSequence();
      }
      if (this.level.door) this.level.door.t += dt;
    },

    // ---------- Chests & boss chest ----------
    openChest(chest, p) {
      if (chest.opened) return;
      chest.opened = true;
      chest.openTimer = 0.001;
      this.chestsOpened++;
      this.playSfx('chest');
      this.addShake(4, 0.2);
      this.spawnParticles(chest.x, chest.y - 46, { count: 22, colors: ['#ffe27a', '#fff6c8', '#ffb347', '#ffffff'], speed: 260, life: 0.75, size: 6, gravity: 240, type: 'star' });
      this.spawnCoinBurst(chest.x, chest.y - 52, chest.loot || 8, p);
      this.floatText(chest.x, chest.y - 96, 'Peti terbuka!', '#ffe27a', 18);
      if (chest.secret) {
        this.collectGem(p, 1);
        const pool = ['potion', 'shield', 'boots', 'jump', 'hammer', 'heart', 'gift'];
        const bonus = pool[Math.floor(this.rnd() * pool.length)];
        this.applyPowerup(p, bonus);
        this.toast(`Peti rahasia! Bonus: ${getItemInfo(bonus).nameId} + 1 permata.`, '#ffe27a', 2.2);
      }
      // kadang-kadang peti menyimpan senjata (acak)
      if (this.rnd() < 0.35) {
        const wlist = (this.profile && this.profile.ownedWeapons) ? this.profile.ownedWeapons : null;
        if (wlist) {
          const candidates = WEAPONS.filter((w) => !wlist.includes(w.id));
          if (candidates.length) {
            const w = candidates[Math.floor(this.rnd() * candidates.length)];
            wlist.push(w.id);
            this.toast(`Senjata ditemukan: ${w.nameId}! Lihat Toko Senjata untuk memakainya.`, '#ffe27a', 2.6);
            try { saveProfile(this.profile); } catch (e) {}
          }
        }
      }
      // kadang-kadang peti memberi kado harta senjata (in-game) dengan efek sinematik
      if (this.rnd() < 0.22) {
        this.applyPowerup(p, 'gift');
      }
      this.updateMissions();
    },

    openBigChest(chest, p) {
      if (chest.opened) return;
      chest.opened = true;
      chest.openTimer = 0.001;
      this.chestsOpened++;
      if (this.arena) this.arena.chestOpened = true;
      this.level.portal.active = true;
      p.stats.coins += 25;
      for (let i = 0; i < 25; i++) this.creditItem('coin');
      p.stats.gems += 3;
      for (let i = 0; i < 3; i++) this.creditItem('gem');
      this.spawnCoinBurst(chest.x, chest.y - 70, 18, p);
      this.addShake(12, 0.45);
      this.playSfx('chest');
      this.playSfx('unlock');
      this.spawnParticles(chest.x, chest.y - 70, { count: 46, colors: ['#ffe27a', '#fffbe0', '#ff8bd0', '#7df3ff', '#a8ff9b'], speed: 420, life: 1.2, size: 7, gravity: 160, type: 'star' });
      // bos chest menjamin satu senjata
      if (this.profile && this.profile.ownedWeapons) {
        const wlist = this.profile.ownedWeapons;
        const candidates = WEAPONS.filter((w) => !wlist.includes(w.id));
        if (candidates.length) {
          const w = candidates[Math.floor(this.rnd() * candidates.length)];
          wlist.push(w.id);
          this.toast(`Senjata legendaris ditemukan: ${w.nameId}!`, '#ffe27a', 2.6);
          try { saveProfile(this.profile); } catch (e) {}
        }
      }
      // kado harta senjata dengan efek sinematik
      this.applyPowerup(p, 'gift');
      this.announce('HARTA KARUN BESAR!', '+25 Koin • +3 Permata • Senjata baru • Portal keluar aktif!', '#ffe27a', 2.6);
      this.toast('Portal keluar telah terbuka! Sentuh portal untuk menyelesaikan dunia.', '#8ef0a1', 2.6);
      this.updateMissions();
    },

    updateChests(dt) {
      for (const c of this.chests) {
        if (c.openTimer > 0) c.openTimer += dt;
        c.open = c.opened ? Math.min(1, (c.openTimer || 0) / 0.45) : 0;
      }
      if (this.bigChest) {
        if (this.bigChest.openTimer > 0) this.bigChest.openTimer += dt;
        this.bigChest.open = this.bigChest.opened ? Math.min(1, this.bigChest.openTimer / 0.55) : 0;
      }
    },

    // ---------- Damage / lives / revive ----------
    damageMonster(m, dmg, source, owner) {
      if (!m || m.dead) return;
      m.hp -= dmg;
      m.flash = 0.22;
      m.hurtTimer = 0.26;
      if (source === 'trap') m.stunTimer = Math.max(m.stunTimer, 2.3);
      else if (source === 'stomp' || source === 'smash') m.stunTimer = Math.max(m.stunTimer, 0.35);
      if (m.hp <= 0) {
        this.onMonsterDefeated(m, owner, source);
      } else {
        this.playSfx('hit', 'hit', 0.045);
        this.floatText(m.x, m.y - m.h - 12, `-${dmg}`, '#ffffff', 15);
        this.spawnParticles(m.x, m.y - m.h * 0.55, { count: 5, colors: ['#ffffff', m.def.color], speed: 170, life: 0.35, size: 4, gravity: 300 });
      }
    },

    onMonsterDefeated(m, owner, source) {
      m.dead = true;
      m.deadTimer = 0.5;
      m.hp = 0;
      const killer = owner && !owner.out ? owner : this.nearestPlayer(m.x, m.y - 20, true);
      if (killer) killer.stats.kills++;
      const coins = (m.def.coins || 1) + (m.elite ? 1 : 0);
      this.spawnCoinBurst(m.x, m.y - m.h * 0.6, coins, killer);
      if (this.rnd() < 0.10) {
        this.pickups.push({ x: m.x, y: Math.max(GROUND_Y - 40, m.y - 30), itemId: 'heart', taken: false, phase: 0, dropped: true });
      }
      if (this.rnd() < 0.06) {
        this.pickups.push({ x: m.x, y: Math.max(GROUND_Y - 40, m.y - 30), itemId: 'gift', taken: false, phase: 0, dropped: true });
      }
      this.floatText(m.x, m.y - m.h - 16, '+100', '#ffe27a', 16);
      this.playSfx('defeat', 'defeat', 0.055);
      this.spawnParticles(m.x, m.y - m.h * 0.5, { count: 16, colors: [m.def.color, '#ffe27a', '#ffffff'], speed: 260, life: 0.6, size: 6, gravity: 420, type: 'star' });
      if (owner && (owner.weaponBonus || 0) > 0) {
        this.spawnParticles(m.x, m.y - m.h * 0.5, { count: 12, colors: ['#ffe27a', '#ff8bd0', '#7df3ff', '#ffffff'], speed: 320, life: 0.75, size: 7, gravity: 260, type: 'star' });
        this.spawnParticles(m.x, m.y - m.h * 0.5, { count: 8, colors: [owner.char?.colors?.main || '#ffd166', '#ffffff'], speed: 200, life: 0.45, size: 5, gravity: 180 });
      }
      this.addShake(m.elite ? 6 : 3, 0.18);
      this.updateMissions();
    },

    damagePlayer(p, dmg, sourceX, source = 'hit') {
      if (!p || p.out || p.downed || this.state !== 'playing') return false;
      if (p.invuln > 0) return false;
      if (p.invulnTimer > 0) return false;
      if (p.abilityActive > 0 && p.charId === 'max') return false;
      if (p.slideTimer > 0) return false;
      if (p.shieldCharges > 0 && p.shieldTimer > 0) {
        p.shieldCharges--;
        p.invuln = 0.75;
        if (p.shieldCharges <= 0) { p.shieldTimer = 0; p.shieldAura = 0; }
        this.playSfx('shield');
        this.spawnParticles(p.x, p.y - 40, { count: 14, colors: ['#7df3ff', '#b9f8ff', '#ffffff'], speed: 220, life: 0.5, size: 5, gravity: 40, type: 'star' });
        this.floatText(p.x, p.y - 88, 'Ditahan!', '#7df3ff', 17);
        this.addShake(4, 0.18);
        return false;
      }
      dmg = Math.max(1, Math.round(dmg));
      p.hp -= dmg;
      p.stats.damageTaken += 1;
      p.invuln = 1.5;
      p.hurtTimer = 0.45;
      const dir = p.x >= sourceX ? 1 : -1;
      p.vx = dir * 320;
      p.vy = -380;
      p.onGround = false;
      p.slideTimer = 0;
      p.abilityActive = 0;
      p.jumpCut = true;
      this.playSfx('hurt', 'hurt', 0.09);
      this.addShake(8, 0.25);
      this.spawnParticles(p.x, p.y - 40, { count: 11, colors: ['#ff7a8a', '#ffffff', '#ffb3b3'], speed: 220, life: 0.45, size: 5, gravity: 400 });
      this.floatText(p.x, p.y - 90, `-${dmg}`, '#ff9aa8', 18);
      if (p.hp <= 0) {
        p.hp = 0;
        this.handleZeroHp(p);
      }
      this.updateMissions();
      return true;
    },

    handleZeroHp(p) {
      const partner = this.coop ? this.players.find((o) => o !== p && !o.out && !o.downed) : null;
      if (partner) {
        p.downed = true;
        p.downedTimer = 6;
        p.vx = 0;
        p.vy = 0;
        p.abilityActive = 0;
        p.slideTimer = 0;
        p.facing = partner.x < p.x ? -1 : 1;
        this.announce(`${p.name} PINGSAN!`, `${partner.name}, sentuh temanmu untuk membangkitkannya!`, '#ffb3b3', 2.2);
        this.addShake(7, 0.3);
        this.spawnParticles(p.x, p.y - 40, { count: 10, colors: ['#ffffff', '#7df3ff', '#ffb3b3'], type: 'star', speed: 190, life: 0.6, size: 5, gravity: 20 });
        return;
      }
      this.loseLife(p);
    },

    revivePartner(p, reviver) {
      if (!p.downed) return;
      p.downed = false;
      p.downedTimer = 0;
      p.hp = 2;
      p.invuln = 1.8;
      p.hurtTimer = 0;
      p.lives = Math.max(1, p.lives);
      p.reviveCount++;
      reviver.stats.revives++;
      p.reviveFlash = 0.8;
      this.playSfx('revive');
      this.floatText(p.x, p.y - 92, 'Bangkit!', '#8ef0a1', 19);
      this.spawnParticles(p.x, p.y - 44, { count: 20, colors: ['#8ef0a1', '#ffe27a', '#7df3ff', '#ffffff'], speed: 250, life: 0.75, size: 6, gravity: 40, type: 'star' });
      this.announce(`${p.name} BANGKIT!`, `Kerja sama hebat! +150 skor tim untuk ${reviver.name}`, '#8ef0a1', 1.9);
      this.addShake(4, 0.2);
      this.updateMissions();
    },

    loseLife(p) {
      if (p.out) return;
      p.lives = Math.max(0, p.lives - 1);
      p.downed = false;
      p.downedTimer = 0;
      if (p.lives > 0) {
        this.respawnPlayer(p);
      } else {
        p.out = true;
        p.hp = 0;
        p.vx = 0; p.vy = 0; p.abilityActive = 0; p.slideTimer = 0;
        this.playSfx('defeat_jingle');
        this.spawnParticles(p.x, p.y - 44, { count: 22, colors: ['#8d88a8', '#ffffff', '#ffb3b3'], speed: 260, life: 0.9, size: 6, gravity: 160 });
        this.floatText(p.x, p.y - 96, `${p.name} habis!`, '#ffb3b3', 20);
        if (this.players.every((o) => o.out)) this.goGameOver('lives');
      }
      this.updateMissions();
    },

    respawnPlayer(p) {
      const cp = this.currentCheckpoint();
      let rx = cp ? cp.x + 38 : this.level.start.x + (this.coop ? p.slot * 58 : 0);
      let ry = GROUND_Y;
      if (this.arena && this.arena.started) {
        rx = clampNum(rx, this.arena.x1 + 60, this.arena.x2 - 60);
      }
      p.x = rx; p.y = ry; p.prevY = ry;
      p.vx = 0; p.vy = 0; p.onGround = false; p.onGroundPrev = false;
      p.hp = p.maxHp;
      p.invuln = 2.4;
      p.hurtTimer = 0;
      p.downed = false;
      p.downedTimer = 0;
      p.slideTimer = 0;
      p.abilityActive = 0;
      p.smashDelay = -1;
      p.jumpBuffer = 0;
      p.safeX = rx; p.safeY = ry;
      this.playSfx('checkpoint');
      this.spawnParticles(rx, ry - 44, { count: 20, colors: ['#8ef0a1', '#ffe27a', '#7df3ff', '#ffffff'], speed: 250, life: 0.8, size: 6, gravity: 30, type: 'star' });
      this.announce(`${p.name} KEMBALI!`, `Nyawa tersisa: ${p.lives}. Hati dipulihkan penuh.`, '#8ef0a1', 1.8);
      this.updateMissions();
    },

    currentCheckpoint() {
      let best = null;
      for (const cp of this.checkpoints) {
        if (cp.active && (!best || cp.id >= best.id)) best = cp;
      }
      return best;
    },

    activateCheckpoint(cp, p) {
      if (cp.active) return;
      cp.active = true;
      for (const q of this.players) q.checkpointIndex = Math.max(q.checkpointIndex, cp.id);
      p.hp = Math.min(p.maxHp, p.hp + 1);
      if (this.coop) {
        for (const q of this.players) {
          if (q !== p && !q.out && !q.downed && Math.abs(q.x - p.x) < 180) q.hp = Math.min(q.maxHp, q.hp + 1);
        }
      }
      this.playSfx('checkpoint');
      this.spawnParticles(cp.x, cp.y - 80, { count: 20, colors: ['#8ef0a1', '#ffe27a', '#fff6dc'], speed: 240, life: 0.8, size: 5, gravity: 40, type: 'star' });
      this.floatText(cp.x, cp.y - 122, 'Checkpoint!', '#8ef0a1', 19);
      this.toast('Checkpoint aktif! Nyawa dan hati dipulihkan.', '#8ef0a1');
    },

    handleFall(p) {
      if (p.out) return;
      const fx = p.x;
      p.stats.falls++;
      this.spawnParticles(fx, VIEW_H - 30, { count: 14, colors: SPLASH, speed: 250, life: 0.6, size: 6, gravity: 500 });
      this.playSfx('hurt', 'hurt', 0.12);
      this.addShake(6, 0.22);
      if (p.downed) { this.loseLife(p); return; }
      const cp = this.currentCheckpoint();
      let rx;
      if (this.arena && this.arena.started) rx = clampNum(p.safeX, this.arena.x1 + 70, this.arena.x2 - 70);
      else rx = Math.max(p.safeX, cp ? cp.x + 38 : this.level.start.x + 72);
      // keep respawn away from holes: nudge onto ground below
      const gy = this.groundYAt(rx, GROUND_Y);
      rx = clampNum(rx, 50, this.level.width - 50);
      const ry = gy != null ? gy : GROUND_Y;
      p.x = rx; p.y = ry; p.prevY = ry;
      p.vx = 0; p.vy = 0; p.onGround = false; p.onGroundPrev = false;
      p.slideTimer = 0; p.abilityActive = 0; p.smashDelay = -1;
      p.hp = Math.max(0, p.hp - 1);
      p.stats.damageTaken++;
      p.invuln = 1.8;
      p.hurtTimer = 0.35;
      this.floatText(rx, ry - 92, '-1 Hati', '#ff9aa8', 18);
      if (p.hp <= 0) this.handleZeroHp(p);
      this.updateMissions();
    }
  });
}
