// ============================================================
// GameRun boss module - three-phase boss AI, attacks and rewards
// ============================================================
import { GROUND_Y, VIEW_W, MONSTERS } from './data.js';
import { PLAYER_H, SLIDE_H, overlap, pBox, bossBox, clampNum } from './run-core.js';

const HAZARD_KIND = { jungle: 'coconut', desert: 'rock', ice: 'ice', dragon: 'fire', sea: 'bubble', castle: 'shadow', temple: 'gold' };

export function installBoss(GameRun) {
  Object.assign(GameRun.prototype, {
    bossActive() {
      const b = this.boss;
      return !!(b && this.arena && this.arena.started && !['dormant', 'transition', 'dying', 'dead'].includes(b.state));
    },

    triggerBossFight() {
      const arena = this.arena, boss = this.boss;
      if (!arena || arena.started) return;
      arena.started = true;
      arena.active = true;
      arena.locked = true;
      boss.state = 'idle';
      boss.timer = 1.5;
      boss.anim = 'idle';
      boss.invuln = 0;
      for (const p of this.players) {
        if (p.out) continue;
        if (p.x < arena.x1 + 50 || p.x > arena.x2 - 40) {
          p.x = arena.x1 + 120 + p.slot * 54;
          p.y = GROUND_Y;
          p.vx = 0; p.vy = 0;
          p.safeX = p.x; p.safeY = GROUND_Y;
        }
        if (p.checkpointIndex < 0) p.checkpointIndex = 0;
      }
      this.playMusic();
      this.playSfx('boss_roar');
      this.addShake(12, 0.6);
      this.spawnParticles(boss.x, boss.y - 110, { count: 34, colors: ['#ffe27a', '#ff8a8a', '#ffffff', this.world.palette.top], speed: 380, life: 0.9, size: 7, gravity: 100, type: 'star' });
      this.announce(`${boss.name.toUpperCase()} — ${boss.title}`, boss.def.weakness || 'Temukan kelemahannya dan serang saat dia lengah!', '#ffb0d8', 2.7);
    },

    bossIdleTime() {
      const b = this.boss;
      return [1.55, 1.12, 0.82][Math.min(2, b.phase - 1)];
    },

    chooseBossAttack(boss) {
      const options = boss.def.attacks.filter((a) => a.minPhase <= boss.phase);
      let idx = boss.attackIndex % options.length;
      let atk = options[idx];
      if (boss.lastType && atk.type === boss.lastType && options.length > 1) {
        idx = (idx + 1) % options.length;
        atk = options[idx];
      }
      boss.attackIndex = idx + 1;
      boss.lastType = atk.type;
      return atk;
    },

    startBossAttack(boss) {
      const atk = this.chooseBossAttack(boss);
      boss.currentAttack = atk;
      boss.anim = atk.anim || 'throw';
      boss.state = 'windup';
      const target = this.nearestPlayer(boss.x, boss.y - 100);
      if (target) boss.facing = target.x < boss.x ? -1 : 1;
      boss.chargeDir = boss.facing;
      const base = atk.type === 'charge' ? 0.82 : atk.type === 'slam' ? 0.86 : atk.type === 'beam' ? 0.95 : atk.type === 'rain' ? 0.72 : 0.62;
      boss.stateTimer = Math.max(0.38, base - (boss.phase - 1) * 0.1);
      if (atk.type === 'charge' || atk.type === 'slam' || atk.type === 'pull') this.playSfx('boss_roar', 'roar', 0.5);
    },

    executeBossAttack(boss) {
      const atk = boss.currentAttack;
      if (!atk) { boss.state = 'recover'; boss.stateTimer = 0.4; return; }
      boss.state = 'attack';
      switch (atk.type) {
        case 'projectile':
          this.bossShoot(boss, atk, atk.count || 2, 0.13, false);
          boss.stateTimer = 0.62;
          break;
        case 'spread':
          this.bossShoot(boss, atk, atk.count || 4, 0.22, false);
          boss.stateTimer = 0.64;
          break;
        case 'burst':
          this.bossShoot(boss, atk, atk.count || 8, 0, true);
          boss.stateTimer = 0.72;
          break;
        case 'summon':
          this.bossSummon(boss, atk);
          boss.stateTimer = 0.85;
          break;
        case 'rain':
          this.bossRain(boss, atk);
          boss.stateTimer = 0.95;
          break;
        case 'pull':
          boss.pullT = 1.6;
          boss.stateTimer = 1.6;
          this.playSfx('boss_roar', 'roar', 0.4);
          break;
        case 'slam': {
          const target = this.nearestPlayer(boss.x, boss.y - 60);
          boss.vx = clampNum(((target ? target.x : boss.x - 200) - boss.x) * 0.5, -175, 175);
          boss.vy = -760;
          boss.y -= 2;
          boss.state = 'slamAir';
          boss.onGround = false;
          break;
        }
        case 'charge': {
          const target = this.nearestPlayer(boss.x, boss.y - 100);
          boss.facing = target && target.x < boss.x ? -1 : 1;
          boss.chargeDir = boss.facing;
          boss.anim = 'charge';
          boss.stateTimer = 2.3;
          boss.state = 'charge';
          boss.trailT = 0;
          this.playSfx('dash');
          break;
        }
        case 'beam': {
          const target = this.nearestPlayer(boss.x, boss.y - 100);
          let laneY = target ? target.y - 56 : GROUND_Y - 56;
          laneY = clampNum(laneY, boss.y - 170, boss.y - 30);
          this.beam = { y: laneY, timer: 0.92, active: false, hitFx: 0, dir: boss.facing };
          boss.stateTimer = 0.92;
          this.playSfx('shield');
          break;
        }
        default:
          boss.stateTimer = 0.5;
      }
    },

    bossShoot(boss, atk, count, spreadStep, radial) {
      const target = this.nearestPlayer(boss.x, boss.y - 100);
      const ox = boss.x + boss.facing * 66;
      const oy = boss.y - 130;
      const tx = target ? target.x : boss.x + boss.facing * 320;
      const ty = target ? target.y - 32 : boss.y - 60;
      const baseAng = Math.atan2(ty - oy, tx - ox);
      const fallback = HAZARD_KIND[this.theme] || 'coconut';
      const kind = atk.hazard || fallback;
      const gravity = atk.gravity != null ? atk.gravity : 0;
      const speed = atk.speed || 360;
      for (let i = 0; i < count; i++) {
        let ang;
        if (radial) ang = 0.2 + (i / count) * Math.PI * 2;
        else {
          const total = (count - 1) * spreadStep;
          ang = baseAng - total / 2 + i * spreadStep + (this.rnd() - 0.5) * 0.06;
        }
        let vx = Math.cos(ang) * speed;
        let vy = Math.sin(ang) * speed;
        if (gravity > 0) vy -= 140;
        this.eProj.push({ x: ox, y: oy, vx, vy, gravity, r: 16, damage: atk.damage || 1, kind, life: 5.2, rot: this.rnd() * 6, fromBoss: true });
      }
      this.playSfx(atk.type === 'burst' ? 'boss_roar' : 'boss_hit', 'bshoot', 0.12);
      this.spawnParticles(ox, oy, { count: 10, colors: ['#ffb347', '#ffffff', kind === 'bubble' ? '#7df3ff' : '#ff8a5e'], speed: 180, life: 0.4, size: 5, gravity: 60, angle: baseAng, spread: 1.2 });
    },

    bossSummon(boss, atk) {
      const cap = 3;
      const alive = this.monsters.filter((m) => m.minion && !m.dead).length;
      const count = Math.min(atk.count || 2, Math.max(0, cap - alive));
      if (count <= 0) { this.toast(`${boss.name} memanggil pasukan, tetapi arena sudah penuh!`, '#ffe27a'); return; }
      const type = boss.def.summon || 'slime';
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        let x = boss.x + side * (160 + this.rnd() * 60);
        x = clampNum(x, this.arena.x1 + 64, this.arena.x2 - 64);
        const m = this.spawnMonster(type, x, { minion: true, elite: boss.phase >= 3 && i === 0 });
        this.monsters.push(m);
        this.spawnParticles(x, GROUND_Y - 24, { count: 14, colors: ['#b28cff', '#ffe27a', '#ffffff'], speed: 190, life: 0.55, size: 6, gravity: 80, type: 'star' });
      }
      this.toast(`${boss.name} memanggil ${MONSTERS[type]?.name || 'pasukan'}!`, '#ffb3b3');
      this.playSfx('trap');
    },

    bossRain(boss, atk) {
      const count = atk.count || 5;
      const arena = this.arena;
      const target = this.nearestPlayer(boss.x, boss.y - 100);
      const defaultKind = this.theme === 'dragon' ? 'fire' : this.theme === 'castle' ? 'shadow' : this.theme === 'temple' ? 'gold' : this.theme === 'sea' ? 'bubble' : this.theme === 'desert' ? 'rock' : this.theme === 'ice' ? 'ice' : 'coconut';
      for (let i = 0; i < count; i++) {
        let x;
        if (i === 0 && target) x = target.x + (this.rnd() - 0.5) * 36;
        else if (i === 1 && target) x = target.x + (this.rnd() < 0.5 ? -1 : 1) * (95 + this.rnd() * 55);
        else x = arena.x1 + 80 + this.rnd() * (arena.x2 - arena.x1 - 160);
        x = clampNum(x, arena.x1 + 50, arena.x2 - 50);
        this.fallHazards.push({ x, targetY: GROUND_Y, delay: 0.7 + i * 0.1, kind: atk.hazard || defaultKind, damage: atk.damage || 1, r: 19, y: -46, vy: 0, falling: false, fromBoss: true });
      }
      this.playSfx('tick', 'braintick', 0.1);
    },

    setBossVulnerable(boss, time) {
      boss.state = 'vulnerable';
      boss.vulnTimer = time;
      boss.stateTimer = time;
      boss.anim = 'idle';
      boss.vx = 0; boss.vy = 0;
      if (boss.y !== GROUND_Y) boss.y = GROUND_Y;
      boss.onGround = true;
      boss.invuln = 0;
      this.beam = null;
      this.toast(`${boss.name} lengah! Serang sekarang!`, '#7df3ff', 1.6);
      this.playSfx('power', 'weak', 0.25);
      this.spawnParticles(boss.x, boss.y - 150, { count: 16, colors: ['#7df3ff', '#ffe27a', '#ffffff'], speed: 230, life: 0.7, size: 6, gravity: 30, type: 'star' });
    },

    finishBossAttack(boss) {
      const atk = boss.currentAttack || {};
      this.beam = null;
      if (atk.vulnerable) this.setBossVulnerable(boss, atk.weakTime || 2.2);
      else {
        boss.state = 'recover';
        boss.stateTimer = 0.42;
        boss.anim = 'idle';
      }
    },

    onBossSlamLand(boss) {
      const atk = boss.currentAttack || {};
      boss.y = GROUND_Y;
      boss.vy = 0;
      boss.vx = 0;
      boss.onGround = true;
      this.addShake(15, 0.45);
      this.playSfx('smash');
      this.playSfx('boss_roar', 'roar', 0.4);
      this.spawnParticles(boss.x, GROUND_Y - 6, { count: 32, colors: ['#ffe3aa', '#ffffff', this.world.palette.top, '#ffb347'], speed: 430, life: 0.65, size: 7, gravity: 150, angle: -Math.PI / 2, spread: 3.1 });
      for (const dir of [-1, 1]) {
        this.eProj.push({ x: boss.x + dir * 92, y: GROUND_Y - 18, vx: dir * 430, vy: 0, gravity: 0, r: 23, damage: atk.damage || 1, kind: this.theme === 'sea' ? 'bubble' : 'shock', life: 1.8, rot: 0, fromBoss: true, groundWave: true });
      }
      for (const p of this.players) {
        if (p.out || p.downed) continue;
        if (Math.abs(p.x - boss.x) < 155 && p.y > GROUND_Y - 56) this.damagePlayer(p, atk.damage || 1, boss.x, 'boss');
      }
      if (atk.vulnerable) this.setBossVulnerable(boss, atk.weakTime || 2.2);
      else { boss.state = 'recover'; boss.stateTimer = 0.45; boss.anim = 'idle'; }
    },

    onBossWallHit(boss) {
      const atk = boss.currentAttack || {};
      boss.vx = 0;
      this.addShake(17, 0.5);
      this.playSfx('explosion', 'wall', 0.15);
      this.playSfx('boss_hit');
      this.spawnParticles(boss.x + boss.chargeDir * 44, boss.y - 100, { count: 28, colors: ['#ffe27a', '#ffffff', '#ff8a8a', '#c8c3dd'], speed: 380, life: 0.7, size: 7, gravity: 240, type: 'star' });
      this.floatText(boss.x, boss.y - 240, 'GEDUBRAK!', '#ffe27a', 24);
      if (atk.vulnerable) this.setBossVulnerable(boss, atk.weakTime || 2.4);
      else { boss.state = 'recover'; boss.stateTimer = 0.6; boss.anim = 'idle'; }
    },

    updateBoss(dt) {
      const boss = this.boss;
      if (!boss) return;
      boss.flash = Math.max(0, boss.flash - dt);
      boss.invuln = Math.max(0, boss.invuln - dt);
      boss.stompCd = Math.max(0, boss.stompCd - dt);
      const arena = this.arena;
      if (!arena.started) {
        const trig = this.players.some((p) => !p.out && !p.downed && p.x > arena.triggerX);
        if (trig) this.triggerBossFight();
        return;
      }
      if (boss.state === 'dormant' || boss.state === 'dead') return;
      if (boss.state === 'dying') {
        boss.dyingT -= dt;
        boss.explodeT -= dt;
        if (boss.explodeT <= 0) {
          boss.explodeT = 0.2;
          const ex = boss.x + (this.rnd() - 0.5) * 170;
          const ey = boss.y - 50 - this.rnd() * 150;
          this.spawnParticles(ex, ey, { count: 18, colors: ['#ffe27a', '#ff8b4d', '#ffffff', '#ff8b5e'], speed: 320, life: 0.7, size: 7, gravity: 100, type: 'star' });
          this.addShake(9, 0.2);
          this.playSfx('explosion', 'boom', 0.12);
        }
        if (boss.dyingT <= 0) this.bossDefeated();
        return;
      }
      const target = this.nearestPlayer(boss.x, boss.y - 100);
      if (target && ['idle', 'recover', 'windup', 'vulnerable', 'transition'].includes(boss.state)) {
        boss.facing = target.x < boss.x ? -1 : 1;
      }
      const atk = boss.currentAttack;
      switch (boss.state) {
        case 'idle':
          boss.anim = 'idle';
          boss.timer -= dt;
          if (boss.timer <= 0) this.startBossAttack(boss);
          break;
        case 'recover':
          boss.anim = 'idle';
          boss.timer -= dt;
          if (boss.timer <= 0) { boss.state = 'idle'; boss.timer = this.bossIdleTime(); }
          break;
        case 'transition':
          boss.stateTimer -= dt;
          if (boss.stateTimer <= 0) { boss.invuln = 0; boss.state = 'idle'; boss.timer = 0.8; boss.anim = 'idle'; }
          break;
        case 'vulnerable':
          boss.vulnTimer -= dt;
          if (boss.vulnTimer <= 0) { boss.state = 'idle'; boss.timer = 0.95; boss.anim = 'idle'; boss.invuln = 0; }
          break;
        case 'windup':
          boss.stateTimer -= dt;
          if (boss.stateTimer <= 0) this.executeBossAttack(boss);
          break;
        case 'attack': {
          if (atk && atk.type === 'beam') {
            if (this.beam) {
              this.beam.timer -= dt;
              if (this.beam.timer <= 0.58) this.beam.active = true;
              if (this.beam.active) {
                const bm = this.beam;
                const lane = bm.dir < 0
                  ? { x: arena.x1 + 10, y: bm.y - 17, w: Math.max(10, boss.x - arena.x1 - 10), h: 34 }
                  : { x: boss.x + 10, y: bm.y - 17, w: Math.max(10, arena.x2 - boss.x - 10), h: 34 };
                for (const p of this.players) {
                  if (p.out || p.downed) continue;
                  if (overlap(pBox(p, p.slideTimer > 0 ? SLIDE_H : PLAYER_H), lane)) this.damagePlayer(p, atk.damage || 1, boss.x, 'beam');
                }
                this.spawnParticles(lane.x + lane.w * 0.55, bm.y + (this.rnd() - 0.5) * 20, { count: 2, colors: ['#ffe27a', '#ffffff', '#ffd166'], speed: 80, life: 0.25, size: 5, gravity: 0 });
              }
            }
            boss.stateTimer -= dt;
            if (boss.stateTimer <= 0) this.finishBossAttack(boss);
          } else if (atk && atk.type === 'pull') {
            boss.anim = 'cast';
            boss.pullT -= dt;
            for (const p of this.players) {
              if (p.out || p.downed) continue;
              const dx = boss.x - p.x;
              if (Math.abs(dx) > 30) p.vx += Math.sign(dx) * 360 * dt;
              p.vx = clampNum(p.vx, -480, 480);
            }
            if (this.rnd() < 0.5) this.spawnParticles(boss.x + (this.rnd() - 0.5) * 150, boss.y - 40 - this.rnd() * 80, { count: 1, colors: ['#d8fbff', '#ffffff', '#b28cff'], speed: 120, life: 0.6, size: 5, gravity: -120, type: 'bubble', vx: -boss.facing * 80 });
            boss.stateTimer -= dt;
            if (boss.stateTimer <= 0) this.finishBossAttack(boss);
          } else {
            boss.stateTimer -= dt;
            if (boss.stateTimer <= 0) this.finishBossAttack(boss);
          }
          break;
        }
        case 'slamAir': {
          boss.anim = 'slam';
          boss.vy += 2300 * dt;
          boss.x = clampNum(boss.x + boss.vx * dt, arena.x1 + 112, arena.x2 - 118);
          boss.y += boss.vy * dt;
          if (boss.y >= GROUND_Y && boss.vy > 0) this.onBossSlamLand(boss);
          break;
        }
        case 'charge': {
          boss.anim = 'charge';
          const sp = (atk && atk.speed) || 500;
          boss.x += boss.chargeDir * sp * dt;
          boss.stateTimer -= dt;
          boss.trailT = (boss.trailT || 0) - dt;
          if (boss.trailT <= 0) {
            boss.trailT = 0.055;
            this.spawnParticles(boss.x + boss.chargeDir * -50, GROUND_Y - 8, { count: 3, colors: ['#ffe27a', '#ffffff', this.world.palette.top], speed: 130, life: 0.4, size: 6, gravity: 60, vx: -boss.chargeDir * 140 });
          }
          const lo = arena.x1 + 112, hi = arena.x2 - 118;
          if (boss.x <= lo || boss.x >= hi) {
            boss.x = clampNum(boss.x, lo, hi);
            this.onBossWallHit(boss);
            break;
          }
          if (boss.stateTimer <= 0) {
            if (atk && atk.vulnerable) this.setBossVulnerable(boss, 1.4);
            else { boss.state = 'recover'; boss.stateTimer = 0.4; boss.anim = 'idle'; }
          }
          break;
        }
        default:
          boss.state = 'idle';
          boss.timer = 0.6;
      }
      boss.x = clampNum(boss.x, arena.x1 + 112, arena.x2 - 118);
      if (boss.state !== 'slamAir' && boss.y !== GROUND_Y) boss.y = GROUND_Y;
    },

    enterPhase(boss, newPhase) {
      boss.phase = newPhase;
      boss.state = 'transition';
      boss.stateTimer = 1.25;
      boss.invuln = 1.3;
      boss.anim = 'roar';
      boss.vx = 0; boss.vy = 0;
      boss.y = GROUND_Y;
      this.beam = null;
      this.eProj = [];
      this.addShake(13, 0.6);
      this.playSfx('boss_roar');
      this.spawnParticles(boss.x, boss.y - 110, { count: 40, colors: newPhase === 2 ? ['#ffb347', '#ffe27a', '#ffffff'] : ['#ff5e7a', '#ff8a8a', '#ffe27a', '#ffffff'], speed: 420, life: 1.0, size: 8, gravity: 110, type: 'star' });
      this.announce(`FASE ${newPhase}!`, newPhase === 2 ? `${boss.name} semakin marah! Serangan jadi lebih cepat.` : `${boss.name} memakai serangan spesial! Manfaatkan setiap celah!`, newPhase === 2 ? '#ffb347' : '#ff8a8a', 2.2);
    },

    damageBoss(boss, dmg, source, owner) {
      if (!boss || !this.bossActive() || boss.invuln > 0) return false;
      let final = dmg;
      if (boss.state === 'vulnerable') final = Math.max(dmg + 1, Math.round(dmg * 1.5));
      final = Math.max(1, Math.round(final));
      boss.hp = Math.max(0, boss.hp - final);
      boss.flash = 0.25;
      this.addShake(5, 0.16);
      this.playSfx('boss_hit', 'bosshit', 0.055);
      this.spawnParticles(boss.x + (this.rnd() - 0.5) * 60, boss.y - 80 - this.rnd() * 90, { count: 10, colors: ['#ffe27a', '#ffffff', '#ff8a8a'], speed: 230, life: 0.45, size: 6, gravity: 160, type: 'star' });
      this.floatText(boss.x + (this.rnd() - 0.5) * 70, boss.y - 225 - this.rnd() * 18, `-${final}`, boss.state === 'vulnerable' ? '#ffe27a' : '#ffffff', boss.state === 'vulnerable' ? 25 : 20);
      if (owner) owner.stats.bossDamage = (owner.stats.bossDamage || 0) + final;
      if (boss.hp <= 0) { this.startBossDeath(boss); return true; }
      const ratio = boss.hp / boss.maxHp;
      const desired = ratio <= 0.33 ? 3 : ratio <= 0.67 ? 2 : 1;
      if (desired > boss.phase) this.enterPhase(boss, desired);
      return true;
    },

    startBossDeath(boss) {
      boss.state = 'dying';
      boss.dyingT = 2.6;
      boss.explodeT = 0;
      boss.invuln = 99;
      boss.vx = 0; boss.vy = 0; boss.y = GROUND_Y;
      this.beam = null;
      this.eProj = [];
      this.fallHazards = this.fallHazards.filter((h) => !h.fromBoss);
      this.arena.cleared = true;
      this.playSfx('boss_roar');
      this.playSfx('explosion');
      this.addShake(18, 0.8);
      this.spawnParticles(boss.x, boss.y - 110, { count: 48, colors: ['#ffe27a', '#ffffff', '#ff8b5e', '#7df3ff', '#ff8bd0'], speed: 470, life: 1.15, size: 8, gravity: 140, type: 'star' });
      for (const m of this.monsters) {
        if (!m.dead && m.minion) this.damageMonster(m, 999, 'bossdeath', null);
      }
      this.announce(`${boss.name.toUpperCase()} DIKALAHKAN!`, 'Ledakan cahaya! Peti harta karun besar akan muncul...', '#ffe27a', 2.5);
      this.updateMissions();
    },

    bossDefeated() {
      const boss = this.boss, arena = this.arena;
      boss.state = 'dead';
      boss.currentAttack = null;
      boss.anim = 'idle';
      arena.cleared = true;
      const cx = clampNum((arena.x1 + arena.x2) / 2 + 30, arena.x1 + 180, arena.x2 - 240);
      this.bigChest = { x: cx, y: GROUND_Y, size: 112, open: 0, opened: false, openTimer: 0, big: true, bob: true };
      this.playSfx('unlock');
      this.addShake(11, 0.55);
      this.spawnParticles(cx, GROUND_Y - 40, { count: 42, colors: ['#ffe27a', '#fffbe0', '#ffffff', '#7df3ff', '#ff8bd0'], speed: 380, life: 1.4, size: 7, gravity: 60, type: 'star' });
      this.announce('PETI HARTA KARUN BESAR MUNCUL!', 'Sentuh peti untuk membuka hadiah, lalu capai portal keluar!', '#ffe27a', 2.8);
      this.updateMissions();
    }
  });
}
