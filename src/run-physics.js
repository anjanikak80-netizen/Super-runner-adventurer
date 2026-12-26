// ============================================================
// GameRun physics - update loop, player movement, monsters,
// projectiles, traps, hazards, particles and camera
// ============================================================
import { VIEW_W, VIEW_H, GROUND_Y } from './data.js';
import { PLAYER_H, SLIDE_H, PLAYER_W, pBox, mBox, moveToward, clampNum, GRAVITY as GRAVITY_CONST } from './run-core.js';

const HW = PLAYER_W / 2;

export function installPhysics(GameRun) {
  Object.assign(GameRun.prototype, {
    update(dt) {
      if (this.ended) return;
      const realDt = Math.min(dt, 0.034);
      if (this.timeScaleTimer > 0) {
        this.timeScaleTimer = Math.max(0, this.timeScaleTimer - realDt);
        if (this.timeScaleTimer <= 0) this.timeScale = 1;
      }
      dt = realDt * this.timeScale;
      this.t += dt;
      if (this.state === 'winning') {
        this.winTimer -= dt;
        for (const p of this.players) p.animT += dt * 1.4;
        this.updateParticles(dt);
        this.updateFlyCoins(dt);
        this.updateChests(dt);
        this.updateCamera(dt);
        if (this.winTimer <= 0) this.finalizeOutcome('complete');
        return;
      }
      if (this.state === 'gameover') {
        this.gameOverTimer -= dt;
        this.updateParticles(dt);
        if (this.gameOverTimer <= 0) this.finalizeOutcome('failed');
        return;
      }
      if (this.arcade) {
        this.timeLeft -= dt;
        this.time += dt;
        if (this.timeLeft <= 0) {
          this.timeLeft = 0;
          this.finalizeOutcome('failed');
          return;
        }
      } else {
        this.time += dt;
      }
      this.updatePuzzle(dt);
      this.updateWorldEvents(dt);
      this.updateBoss(dt);
      this.frameSolids = this.getSolids();
      for (const p of this.players) this.updatePlayer(p, dt);
      this.updateTraps(dt);
      this.updateMonsters(dt);
      this.updateInteractions(dt);
      this.updateEnemyProjectiles(dt);
      this.updatePlayerShots(dt);
      this.updateFlyCoins(dt);
      this.updateFallHazards(dt);
      this.updateChests(dt);
      this.updateParticles(dt);
      this.updateCamera(dt);
      this.updateMissions();
    },

    isIcy() { return this.theme === 'ice'; },

    getStorm() {
      if (this.theme !== 'desert' || (this.arena && this.arena.started)) return { active: false, dir: 1 };
      const cyc = this.time % 13;
      const dir = Math.floor(this.time / 13) % 2 === 0 ? -1 : 1;
      return { active: cyc > 9 && cyc < 12.3, dir };
    },

    groundBelow(x, minY) {
      let best = null;
      for (const pl of this.level.platforms) {
        if (x >= pl.x + 4 && x <= pl.x + pl.w - 4 && pl.y >= minY) {
          if (best === null || pl.y < best) best = pl.y;
        }
      }
      return best;
    },

    updatePlayer(p, dt) {
      // timers
      p.invuln = Math.max(0, p.invuln - dt);
      p.hurtTimer = Math.max(0, p.hurtTimer - dt);
      p.abilityCd = Math.max(0, p.abilityCd - dt);
      p.abilityAnim = Math.max(0, p.abilityAnim - dt);
      p.abilityActive = Math.max(0, p.abilityActive - dt);
      p.swimCd = Math.max(0, p.swimCd - dt);
      p.auraBossCd = Math.max(0, p.auraBossCd - dt);
      p.reviveFlash = Math.max(0, (p.reviveFlash || 0) - dt);
      p.pickupFlash = Math.max(0, p.pickupFlash - dt);
      p.keyGlow = Math.max(0, (p.keyGlow || 0) - dt);
      if (p.speedTimer > 0) p.speedTimer = Math.max(0, p.speedTimer - dt);
      if (p.jumpTimer > 0) p.jumpTimer = Math.max(0, p.jumpTimer - dt);
      if (p.hammerTimer > 0) p.hammerTimer = Math.max(0, p.hammerTimer - dt);
      if (p.growTimer > 0) p.growTimer = Math.max(0, p.growTimer - dt);
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.shootTimer > 0) p.shootTimer = Math.max(0, p.shootTimer - dt);
      if (p.shootCd > 0) p.shootCd = Math.max(0, p.shootCd - dt);
      if (p.axeTimer > 0) p.axeTimer = Math.max(0, p.axeTimer - dt);
      if (p.axeCd > 0) p.axeCd = Math.max(0, p.axeCd - dt);
      if (p.weaponCd > 0) p.weaponCd = Math.max(0, p.weaponCd - dt);
      if (p.shieldAura > 0) p.shieldAura = Math.max(0, p.shieldAura - dt);
      if (p.shieldTimer > 0) {
        p.shieldTimer -= dt;
        if (p.shieldTimer <= 0) { p.shieldTimer = 0; p.shieldCharges = 0; p.shieldAura = 0; }
      }
      if (p.compassTimer > 0 && p.compassTimer < 9000) p.compassTimer -= dt;
      if (p.mapTimer > 0 && p.mapTimer < 9000) p.mapTimer -= dt;
      if (p.out) return;
      const hNow = p.slideTimer > 0 ? SLIDE_H : PLAYER_H;

      // ----- downed state (co-op) -----
      if (p.downed) {
        p.downedTimer -= dt;
        p.animT += dt * 0.5;
        const prevY = p.y;
        p.vy = Math.min(1150, p.vy + GRAVITY_CONST * dt);
        p.y += p.vy * dt;
        let land = null;
        for (const s of this.frameSolids) {
          if (p.x + HW <= s.x + 2 || p.x - HW >= s.x + s.w - 2) continue;
          if (p.vy >= 0 && prevY <= s.y + 1.2 && p.y >= s.y) { if (!land || s.y < land.y) land = s; }
        }
        if (land) { p.y = land.y; p.vy = 0; }
        if (p.y > VIEW_H + 50) { this.loseLife(p); return; }
        if (p.downedTimer <= 0) this.loseLife(p);
        return;
      }

      // ----- timers & input -----
      p.onGroundPrev = p.onGround;
      p.coyote = p.onGround ? 0.1 : Math.max(0, p.coyote - dt);
      if (p.slideTimer > 0) {
        p.slideTimer -= dt;
        if (p.slideTimer <= 0) { p.slideTimer = 0; }
      }
      const inp = this.input || { isDown: () => false, wasPressed: () => false };
      const B = p.bindings;
      const left = inp.isDown(B.left), right = inp.isDown(B.right);
      let dir = (right ? 1 : 0) - (left ? 1 : 0);
      const jumpPressed = inp.wasPressed(B.jump);
      const jumpHeld = inp.isDown(B.jump);
      const actionPressed = inp.wasPressed(B.action);

      if (actionPressed) {
        if (p.currentWeapon && p.weaponCd <= 0) {
          switch (p.currentWeapon) {
            case 'pistol': this.fireShot(p); p.weaponCd = 0.35; break;
            case 'axe': this.swingAxe(p); p.weaponCd = 0.5; break;
            case 'bomb': this.throwBomb(p); p.weaponCd = 0.8; break;
            case 'arrow': this.fireArrow(p); p.weaponCd = 0.3; break;
            case 'spear': this.throwSpear(p); p.weaponCd = 0.6; break;
            default: break;
          }
        } else if (p.shootTimer > 0 && p.shootCd <= 0) {
          this.fireShot(p);
          p.shootCd = 0.32;
        } else if (p.axeTimer > 0 && p.axeCd <= 0) {
          this.swingAxe(p);
          p.axeCd = 0.45;
        } else if (dir !== 0 && p.onGround && p.slideTimer <= 0) {
          this.startSlide(p, dir);
        } else {
          this.useAbility(p);
        }
      }

      // ----- jump / swim -----
      if (jumpPressed) {
        if (this.theme === 'sea' && !p.onGround && p.swimCd <= 0) {
          p.vy = Math.min(p.vy, -(345 + (p.jumpTimer > 0 ? 50 : 0)));
          p.swimCd = 0.27;
          p.jumpCut = true;
          this.playSfx('jump', 'jump', 0.06);
          this.spawnParticles(p.x, p.y - 24, { count: 5, colors: ['#d8fbff', '#ffffff', '#7df3ff'], speed: 110, life: 0.5, size: 4, gravity: -120, type: 'circle' });
        } else {
          p.jumpBuffer = 0.13;
        }
      }
      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
      if (p.jumpBuffer > 0 && (p.onGround || p.coyote > 0)) {
        const boost = p.jumpTimer > 0 ? 105 : 0;
        p.vy = -(p.char.jump + boost);
        p.onGround = false;
        p.coyote = 0;
        p.jumpBuffer = 0;
        p.jumpCut = false;
        p.slideTimer = 0;
        this.playSfx('jump', 'jump', 0.05);
        this.spawnParticles(p.x, p.y - 4, { count: 5, colors: ['#fff6dc', '#e6dcc8', '#ffffff'], speed: 100, life: 0.32, size: 5, gravity: -10, angle: -Math.PI / 2, spread: 2.4 });
      }
      if (!jumpHeld && p.vy < -320 && !p.jumpCut && this.theme !== 'sea') { p.vy = -320; p.jumpCut = true; }

      // Rocky delayed smash
      if (p.smashDelay >= 0) {
        p.smashDelay -= dt;
        if (p.smashDelay <= 0 && !p.smashDone) { p.smashDone = true; p.smashDelay = -1; this.doSmash(p); }
      }

      const dashing = p.charId === 'max' && p.abilityActive > 0;
      const inWater = this.theme === 'sea' && !p.onGround;
      if (p.slideTimer > 0 && !p.onGround && !p.onGroundPrev) { p.slideTimer = 0; }

      // quicksand slow
      let slow = 1;
      for (const hz of this.level.hazards) {
        if (hz.type === 'quicksand' && p.y >= GROUND_Y - 10 && p.x + 18 > hz.x && p.x - 18 < hz.x + hz.w) { slow = hz.slow || 0.45; break; }
      }

      // ----- horizontal velocity -----
      if (dashing) {
        p.vx = p.abilityDir * 790;
        p.vy = 0;
        p.facing = p.abilityDir;
      } else if (p.slideTimer > 0) {
        p.slideDir = p.slideDir || p.facing;
        p.facing = p.slideDir;
        p.vx = p.slideDir * Math.max(p.char.speed * (p.speedTimer > 0 ? 1.35 : 1) * 1.22, 420);
      } else {
        if (dir !== 0) p.facing = dir;
        const chSpeed = p.char.speed * (p.speedTimer > 0 ? 1.35 : 1);
        const target = dir * chSpeed * slow * (inWater ? 0.86 : 1);
        const icy = this.isIcy();
        let accel = p.onGround ? (icy ? 880 : 3000) : (inWater ? 1500 : 1950);
        if (slow < 1) accel *= 0.65;
        if (dir !== 0) p.vx = moveToward(p.vx, target, accel * dt);
        else {
          const fric = p.onGround ? (icy ? 540 : 3300) : (inWater ? 620 : 900);
          p.vx = moveToward(p.vx, 0, fric * dt);
        }
      }
      // sandstorm wind
      const storm = this.getStorm();
      if (storm.active) p.vx += storm.dir * 215 * dt;
      // sea currents
      if (this.theme === 'sea') {
        for (const cur of this.level.currents) {
          if (p.x > cur.x && p.x < cur.x + cur.w && p.y > cur.y && p.y - PLAYER_H < cur.y + cur.h + 60) {
            p.vx += cur.dir * cur.strength * dt;
            p.vx = clampNum(p.vx, -480, 480);
            if (this.rnd() < 0.10) this.spawnParticles(p.x - cur.dir * 22, p.y - 32, { count: 1, colors: ['#d8fbff', '#ffffff'], speed: 50, life: 0.6, size: 3, gravity: -30, vx: cur.dir * 80 });
          }
        }
      }

      // ----- gravity -----
      if (!dashing) {
        const g = inWater ? 560 : GRAVITY_CONST;
        p.vy += g * dt;
        const maxFall = inWater ? 285 : 1150;
        if (p.vy > maxFall) p.vy = maxFall;
      }

      // ----- horizontal collision -----
      let nx = p.x + p.vx * dt;
      let hitWall = false;
      for (const s of this.frameSolids) {
        if (nx + HW > s.x && nx - HW < s.x + s.w && p.y > s.y + 1.5 && p.y - hNow < s.y + s.h - 0.5) {
          if (p.vx > 0) { nx = s.x - HW - 0.01; hitWall = true; }
          else if (p.vx < 0) { nx = s.x + s.w + HW + 0.01; hitWall = true; }
          p.vx = 0;
          if (s.boulder && p.hammerTimer > 0) this.breakBoulder(s.boulder, p);
          if (s.boulder && dashing && p.hammerTimer > 0) this.breakBoulder(s.boulder, p);
        }
      }
      if (this.arena && this.arena.started) {
        const l = this.arena.x1 + HW + 8, r = this.arena.x2 - HW - 8;
        if (nx < l) { nx = l; if (p.vx < 0) p.vx = 0; hitWall = true; }
        if (nx > r) { nx = r; if (p.vx > 0) p.vx = 0; hitWall = true; }
      }
      nx = clampNum(nx, 26, this.level.width - 26);
      if (hitWall) {
        if (dashing) { p.abilityActive = 0; this.spawnParticles(nx + p.abilityDir * -20, p.y - 34, { count: 8, colors: ['#ffd166', '#ffffff'], speed: 180, life: 0.35, size: 5, gravity: 100 }); }
        if (p.slideTimer > 0) p.slideTimer = 0;
      }
      p.x = nx;

      // ----- vertical collision -----
      const hSlideNow = p.slideTimer > 0 ? SLIDE_H : PLAYER_H;
      p.prevY = p.y;
      if (!dashing) p.y += p.vy * dt;
      let landed = null;
      let bumped = false;
      for (const s of this.frameSolids) {
        if (p.x + HW <= s.x + 2 || p.x - HW >= s.x + s.w - 2) continue;
        if (p.vy >= 0) {
          if (p.prevY <= s.y + 1.2 && p.y >= s.y) { if (!landed || s.y < landed.y) landed = s; }
        } else {
          const prevTop = p.prevY - hSlideNow, top = p.y - hSlideNow;
          if (prevTop >= s.y + s.h - 1.2 && top <= s.y + s.h) {
            p.y = s.y + s.h + hSlideNow;
            p.vy = 0;
            bumped = true;
          }
        }
      }
      if (landed) {
        const fallSpeed = p.vy;
        p.y = landed.y;
        p.vy = 0;
        p.onGround = true;
        p.standingOn = landed;
        if (!p.onGroundPrev) {
          p.jumpCut = false;
          if (fallSpeed > 380) {
            if (this.theme !== 'sea') this.playSfx('land', 'land', 0.12);
            this.spawnParticles(p.x, p.y - 2, { count: 6, colors: ['#fff6dc', '#e0d6c4', '#ffffff'], speed: 130, life: 0.3, size: 5, gravity: 40, angle: -Math.PI / 2, spread: 2.6 });
          }
          if (dashing) p.abilityActive = 0;
        }
        // toppled boulder check
        if (landed.boulder && p.vy === 0 && p.hammerTimer > 0) this.breakBoulder(landed.boulder, p);
      } else {
        p.onGround = false;
        p.standingOn = null;
      }
      if (bumped) p.jumpCut = true;

      // ----- spike hazards -----
      for (const hz of this.level.hazards) {
        if (hz.type !== 'spike') continue;
        if (p.x + 14 > hz.x + 6 && p.x - 14 < hz.x + hz.w - 6 && p.y > hz.y + 4 && p.y - hSlideNow < hz.y + hz.h - 2) {
          if (this.damagePlayer(p, 1, hz.x + hz.w / 2, 'hazard')) {
            p.vy = Math.min(p.vy, -360);
            p.onGround = false;
          }
        }
      }

      // ----- fell into a gap -----
      if (p.y > VIEW_H + 55) { this.handleFall(p); return; }

      // ----- checkpoints & safe spots -----
      if (p.onGround) {
        for (const cp of this.checkpoints) {
          if (!cp.active && Math.abs(p.x - cp.x) < 46 && Math.abs(p.y - cp.y) < 18) this.activateCheckpoint(cp, p);
        }
        let nearDanger = false;
        for (const hz of this.level.hazards) {
          if (hz.type === 'spike' && p.x + 34 > hz.x && p.x - 34 < hz.x + hz.w) { nearDanger = true; break; }
        }
        if (!nearDanger) { p.safeX = p.x; p.safeY = p.y; }
      }

      // ----- trail FX & animation timer -----
      if (Math.abs(p.vx) > 120 && p.onGround && !dashing) {
        p.trailT -= dt;
        if (p.trailT <= 0) {
          p.trailT = 0.085;
          this.spawnParticles(p.x - p.facing * 16, p.y - 4, { count: 1, colors: this.theme === 'ice' ? ['#e9fbff', '#bfeaff'] : this.theme === 'desert' ? ['#ffe3aa', '#f1c582'] : ['#fff6dc', '#e0d6c4'], speed: 40, life: 0.32, size: 4, gravity: -20, vx: -p.facing * 50 });
        }
      }
      if (dashing) {
        this.spawnParticles(p.x - p.facing * 20, p.y - 34, { count: 2, colors: ['#ffd166', '#ff8a3d', '#fff6dc'], speed: 60, life: 0.32, size: 6, gravity: 0, vx: -p.facing * 160 });
      }
      if (p.onGround && Math.abs(p.vx) > 25) p.animT += dt * (0.55 + Math.min(1.25, Math.abs(p.vx) / p.char.speed * 0.75));
      else p.animT += dt;
    },

    updateMonsters(dt) {
      for (const m of this.monsters) {
        if (m.dead) { m.deadTimer -= dt; m.animT += dt; continue; }
        m.flash = Math.max(0, m.flash - dt);
        m.animT += dt;
        if (m.hurtTimer > 0) m.hurtTimer -= dt;
        if (m.stunTimer > 0) {
          m.stunTimer -= dt;
          m.state = 'stunned';
          if (m.def.behavior === 'flyer') m.y = m.baseY + Math.sin(m.animT * 2 + m.seed) * 10;
          continue;
        }
        m.state = 'move';
        const target = this.nearestPlayer(m.x, m.y - m.h / 2);
        const dx = target ? target.x - m.x : 0;
        const dy = target ? (target.y - 30) - (m.y - m.h / 2) : 0;
        const def = m.def;
        const speed = def.speed * (m.elite ? 1.15 : 1);
        const behavior = def.behavior;
        if (behavior === 'walker' || behavior === 'charger') {
          if (behavior === 'charger') {
            m.chargeCd -= dt;
            if (m.chargeTimer > 0) {
              m.chargeTimer -= dt;
              m.state = 'attack';
              m.facing = m.dir;
              const nx = m.x + m.dir * speed * 2.5 * dt;
              if (this.hasGroundAt(nx + m.dir * 26) && Math.abs(nx - m.spawnX) < 160) m.x = nx;
              else m.chargeTimer = 0;
              if (m.chargeTimer <= 0) m.dir = target && dx !== 0 ? (dx >= 0 ? 1 : -1) : m.dir;
              continue;
            }
            if (target && Math.abs(dx) < 290 && Math.abs(dy) < 110 && m.chargeCd <= 0) {
              m.chargeTimer = 0.62;
              m.chargeCd = 2.1 + this.rnd() * 0.6;
              m.dir = dx >= 0 ? 1 : -1;
              m.state = 'attack';
              this.playSfx('trap', 'enemytele', 0.15);
              this.floatText(m.x, m.y - m.h - 12, '!', '#ffb3b3', 20);
              continue;
            }
          }
          const nx = m.x + m.dir * speed * dt;
          if (Math.abs(nx - m.spawnX) > 94 || !this.hasGroundAt(nx + m.dir * 28)) {
            m.dir *= -1;
            m.x = clampNum(m.x, m.spawnX - 94, m.spawnX + 94);
          } else {
            m.x = nx;
          }
          m.facing = m.dir;
          m.y = GROUND_Y;
          m.onGround = true;
        } else if (behavior === 'hopper') {
          m.hopTimer -= dt;
          if (m.onGround) {
            m.vy = 0; m.y = GROUND_Y;
            if (m.hopTimer <= 0) {
              m.vy = -470;
              m.onGround = false;
              if (target && Math.abs(dx) < 360) m.dir = dx >= 0 ? 1 : -1;
              m.hopTimer = 1.05 + this.rnd() * 0.5;
              this.playSfx('jump', 'mjump', 0.16);
            }
          }
          if (!m.onGround) {
            m.vy += 1800 * dt;
            m.y += m.vy * dt;
            const nx = m.x + m.dir * speed * 1.25 * dt;
            if (this.hasGroundAt(nx + m.dir * 26) && Math.abs(nx - m.spawnX) < 155) m.x = nx;
            if (m.y >= GROUND_Y) { m.y = GROUND_Y; m.vy = 0; m.onGround = true; }
          }
          m.facing = m.dir;
        } else {
          // flyers
          const bob = Math.sin(m.animT * 2.6 + m.seed) * 16;
          let tx = m.spawnX + Math.sin(m.animT * 0.9 + m.seed) * 62;
          if (target && Math.abs(dx) < 280) tx = clampNum(target.x, m.spawnX - 130, m.spawnX + 130) + Math.sin(m.animT * 2 + m.seed) * 34;
          m.x += (tx - m.x) * Math.min(1, dt * 1.8);
          m.y = m.baseY + bob;
          if (this.arena && this.arena.started) m.x = clampNum(m.x, this.arena.x1 + 50, this.arena.x2 - 50);
          m.facing = dx >= 0 ? 1 : -1;
          if (m.type === 'dragonling' && target) {
            m.shootCd -= dt;
            if (m.shootCd <= 0 && Math.abs(dx) < 430) {
              m.shootCd = 2.8 + this.rnd() * 0.8;
              const ox = m.x + m.facing * 20, oy = m.y - m.h * 0.5;
              const ang = Math.atan2((target.y - 32) - oy, target.x - ox);
              this.eProj.push({ x: ox, y: oy, vx: Math.cos(ang) * 250, vy: Math.sin(ang) * 250 - 40, gravity: 280, r: 14, damage: 1, kind: 'fire', life: 4, fromBoss: false, rot: 0 });
              m.state = 'attack';
            }
          }
        }
      }
      this.monsters = this.monsters.filter((m) => !(m.dead && m.deadTimer <= 0));
    },

    updateTraps(dt) {
      for (const tr of this.traps) {
        if (tr.gone) continue;
        tr.life -= dt;
        if (tr.exploded) continue;
        if (!tr.landed) {
          tr.vy += 1500 * dt;
          tr.x += tr.vx * dt;
          tr.y += tr.vy * dt;
          const land = this.groundBelow(tr.x, tr.y - 16);
          if (land != null && tr.y >= land) {
            tr.y = land; tr.landed = true; tr.vx = 0; tr.vy = 0;
            this.spawnParticles(tr.x, tr.y - 4, { count: 5, colors: ['#c8c3dd', '#7df3ff', '#ffffff'], speed: 90, life: 0.3, size: 4, gravity: 140 });
          }
          if (tr.y > VIEW_H + 80) { tr.gone = true; tr.exploded = true; continue; }
        } else {
          tr.armTimer -= dt;
          if (tr.armTimer <= 0) {
            let boom = !!tr.forceExplode;
            if (!boom) {
              for (const m of this.monsters) {
                if (m.dead) continue;
                if (Math.abs(m.x - tr.x) < 34 + m.w / 2 && Math.abs((m.y - m.h * 0.5) - (tr.y - 16)) < 58) { boom = true; break; }
              }
            }
            if (!boom && this.boss && this.bossActive()) {
              if (Math.abs(this.boss.x - tr.x) < 104 && tr.y > this.boss.y - 235) boom = true;
            }
            if (boom) this.explodeTrap(tr);
          }
        }
        if (tr.life <= 0 && !tr.exploded) {
          tr.exploded = true; tr.gone = true;
          this.spawnParticles(tr.x, tr.y - 14, { count: 8, colors: ['#7df3ff', '#ffffff', '#c8c3dd'], speed: 120, life: 0.4, size: 4, gravity: 120 });
        }
      }
      this.traps = this.traps.filter((tr) => !tr.gone && !(tr.exploded && tr.life <= -0.3));
    },

    updateEnemyProjectiles(dt) {
      for (const e of this.eProj) {
        if (e.gone) continue;
        e.life -= dt;
        if (e.gravity) e.vy += e.gravity * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.rot = (e.rot || 0) + dt * 4;
        // hit players
        for (const p of this.players) {
          if (p.out || p.downed) continue;
          const pb = pBox(p, p.slideTimer > 0 ? SLIDE_H : PLAYER_H);
          const nearX = clampNum(e.x, pb.x, pb.x + pb.w), nearY = clampNum(e.y, pb.y, pb.y + pb.h);
          const dd = Math.hypot(e.x - nearX, e.y - nearY);
          if (dd < e.r * 0.82) {
            this.damagePlayer(p, e.damage || 1, e.x - e.vx * 0.05, 'projectile');
            this.spawnParticles(e.x, e.y, { count: 9, colors: ['#ffb347', '#ffffff', e.kind === 'bubble' ? '#7df3ff' : '#ff7a8a'], speed: 180, life: 0.35, size: 4, gravity: 120 });
            e.gone = true;
            break;
          }
        }
        if (e.gone) continue;
        // environment collision
        if (e.gravity > 0) {
          if (e.vy > 0) {
            const land = this.groundBelow(e.x, e.y - 12);
            if (land != null && e.y >= land - e.r * 0.3) {
              this.spawnParticles(e.x, land - 4, { count: 7, colors: ['#ffe3aa', '#ffffff', e.kind === 'fire' ? '#ff8b3d' : '#ffb347'], speed: 160, life: 0.35, size: 4, gravity: 160, angle: -Math.PI / 2, spread: 2.4 });
              e.gone = true;
              continue;
            }
          }
          if (e.y > VIEW_H + 80 || e.x < -100 || e.x > this.level.width + 100) e.gone = true;
        } else {
          if (e.x < -80 || e.x > this.level.width + 80 || e.y < -120 || e.y > VIEW_H + 120) e.gone = true;
          if (this.arena && this.arena.started && (e.x < this.arena.x1 - 20 || e.x > this.arena.x2 + 20)) e.gone = true;
        }
        if (e.life <= 0) e.gone = true;
      }
      if (this.eProj.some((e) => e.gone)) this.eProj = this.eProj.filter((e) => !e.gone);
    },

    updatePlayerShots(dt) {
      if (!this.playerShots) return;
      for (const s of this.playerShots) {
        if (s.gone) continue;
        s.life -= dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += (s.gravity != null ? s.gravity : 200) * dt;
        s.rot = (s.rot || 0) + dt * 8;
        // bomb: explode on ground/enemy/timeout
        if (s.kind === 'bomb') {
          let explode = false;
          const targets = [...this.monsters, ...(this.boss ? [this.boss] : []), ...(this.bossMinions || [])];
          for (const m of targets) {
            if (!m || m.dead) continue;
            if (Math.abs(m.x - s.x) < (m.w || 40) * 0.6 + s.r && Math.abs(m.y - 20 - s.y) < (m.h || 40) * 0.6 + s.r) { explode = true; break; }
          }
          if (!explode && s.vy > 0) {
            const land = this.groundBelow(s.x, s.y - 6);
            if (land != null && s.y >= land - s.r) explode = true;
          }
          if (!explode && s.life <= 0.1) explode = true;
          if (explode) { this.explodeBomb(s); continue; }
          if (s.x < -80 || s.x > this.level.width + 80 || s.y < -120 || s.y > VIEW_H + 120) s.gone = true;
          continue;
        }
        // hit monsters/boss
        const targets = [...this.monsters, ...(this.boss ? [this.boss] : []), ...(this.bossMinions || [])];
        for (const m of targets) {
          if (!m || m.dead) continue;
          if (Math.abs(m.x - s.x) < (m.w || 40) * 0.6 + s.r && Math.abs(m.y - 20 - s.y) < (m.h || 40) * 0.6 + s.r) {
            if (m === this.boss) {
              this.damageBoss(m, s.damage || 1, 'shot', s.owner);
            } else {
              this.damageMonster(m, s.damage || 1, 'shot', s.owner);
            }
            this.spawnParticles(s.x, s.y, { count: 8, colors: ['#ffb347', '#fff6dc'], speed: 160, life: 0.3, size: 4, gravity: 100 });
            s.gone = true;
            break;
          }
        }
        if (s.gone) continue;
        if (s.x < -80 || s.x > this.level.width + 80 || s.y < -120 || s.y > VIEW_H + 120 || s.life <= 0) s.gone = true;
      }
      if (this.playerShots.some((s) => s.gone)) this.playerShots = this.playerShots.filter((s) => !s.gone);
    },

    updateFlyCoins(dt) {
      for (const c of this.flyCoins) {
        if (c.taken) continue;
        c.t += dt;
        c.life -= dt;
        const target = this.nearestPlayer(c.x, c.y);
        if (c.t > 0.22 && target) {
          const tx = target.x, ty = target.y - 34;
          const dx = tx - c.x, dy = ty - c.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 42) {
            c.taken = true;
            this.collectCoin(target, 1);
            continue;
          }
          const sp = 780;
          c.x += (dx / dist) * sp * dt;
          c.y += (dy / dist) * sp * dt;
        } else {
          c.vy += 1200 * dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          if (c.y > GROUND_Y - 10) { c.y = GROUND_Y - 10; c.vy *= -0.35; c.vx *= 0.7; }
        }
      }
      this.flyCoins = this.flyCoins.filter((c) => !c.taken && c.life > 0);
    },

    updateFallHazards(dt) {
      for (const h of this.fallHazards) {
        if (h.dead) continue;
        if (h.delay > 0) {
          h.delay -= dt;
          if (h.delay <= 0) { h.falling = true; h.y = -50; h.vy = 0; }
          continue;
        }
        if (!h.falling) continue;
        h.vy += 1550 * dt;
        h.y += h.vy * dt;
        for (const p of this.players) {
          if (p.out || p.downed) continue;
          if (Math.abs(p.x - h.x) < (h.r || 18) + 17 && p.y - PLAYER_H - 4 < h.y + (h.r || 18) && p.y > h.y - (h.r || 18)) {
            this.damagePlayer(p, h.damage || 1, h.x, 'falling');
            this.spawnParticles(h.x, h.y, { count: 12, colors: ['#ffffff', h.kind === 'ice' ? '#bfeaff' : h.kind === 'gold' ? '#ffe27a' : '#ffb347'], speed: 220, life: 0.45, size: 5, gravity: 400 });
            h.dead = true;
            break;
          }
        }
        if (!h.dead && h.y + (h.r || 18) >= h.targetY) {
          h.dead = true;
          this.spawnParticles(h.x, h.targetY - 6, { count: 14, colors: [h.kind === 'ice' ? '#dff8ff' : h.kind === 'gold' ? '#ffe27a' : '#ffb347', '#ffffff', '#c8c3dd'], speed: 190, life: 0.5, size: 5, gravity: 420, angle: -Math.PI / 2, spread: 2.6 });
          this.addShake(h.fromBoss ? 2 : 4, 0.16);
        }
      }
      this.fallHazards = this.fallHazards.filter((h) => !h.dead);
    },

    spawnWorldHazard() {
      const theme = this.theme;
      const kinds = { ice: 'ice', dragon: 'rock', temple: 'gold' };
      if (!kinds[theme]) return;
      const actives = this.players.filter((p) => !p.out && !p.downed);
      if (!actives.length) return;
      const target = actives[Math.floor(this.rnd() * actives.length)];
      let x = clampNum(target.x + (this.rnd() - 0.5) * 230, 90, this.level.width - 90);
      let landY = this.groundYAt(x, GROUND_Y + 2);
      if (landY == null && !this.arena?.started) {
        x = clampNum(target.x + (this.rnd() - 0.5) * 80, 90, this.level.width - 90);
        landY = this.groundYAt(x, GROUND_Y + 2);
      }
      if (landY == null) return;
      const worldCount = this.fallHazards.filter((h) => h.world && !h.dead).length;
      if (worldCount >= 3) return;
      this.fallHazards.push({ x, targetY: landY, delay: this.level.difficulty === 'hard' ? 0.72 : 0.88, kind: kinds[theme], damage: 1, r: 19, y: -40, vy: 0, falling: false, world: true });
      this.playSfx('tick', 'tick', 0.2);
    },

    updateWorldEvents(dt) {
      const storm = this.getStorm();
      if (storm.active && !this.stormWasActive) {
        this.stormWasActive = true;
        this.toast('Badai pasir datang! Angin mendorongmu ke samping.', '#ffe6ae');
        this.playSfx('sand', 'sand', 0.4);
      } else if (!storm.active && this.stormWasActive) {
        this.stormWasActive = false;
      }
      // falling hazards for ice / dragon / temple levels (not during boss arena)
      if (!this.arena?.started && ['ice', 'dragon', 'temple'].includes(this.theme) && this.state === 'playing') {
        this.hazardSpawnTimer -= dt;
        if (this.hazardSpawnTimer <= 0) {
          this.hazardSpawnTimer = (this.level.difficulty === 'hard' ? 2.7 : 3.4) + this.rnd() * 0.9;
          this.spawnWorldHazard();
        }
      }
      // ambient sparkle fx near the camera
      this.ambientT -= dt;
      if (this.ambientT <= 0) {
        this.ambientT = 0.22;
        const cx = this.camX + this.rnd() * VIEW_W;
        const theme = this.theme;
        if (theme === 'sea') {
          this.spawnParticles(cx, GROUND_Y - 20 - this.rnd() * 60, { count: 1, colors: ['#d8fbff', '#ffffff', '#7df3ff'], speed: 30, life: 1.5, size: 5, gravity: -150, type: 'bubble' });
        } else if (theme === 'castle' || theme === 'dragon') {
          this.spawnParticles(cx, GROUND_Y - 20 - this.rnd() * 40, { count: 1, colors: theme === 'castle' ? ['#b28cff', '#7de8ff'] : ['#ffd166', '#ff8b3d'], speed: 40, life: 1.3, size: 4, gravity: -90, type: 'circle' });
        } else if (theme === 'temple' || theme === 'jungle') {
          this.spawnParticles(cx, GROUND_Y - 60 - this.rnd() * 160, { count: 1, colors: theme === 'temple' ? ['#ffe27a', '#fff6c8'] : ['#fff28a', '#c8ffb0'], speed: 25, life: 1.4, size: 4, gravity: -20, type: 'circle' });
        }
      }
    },

    updateParticles(dt) {
      for (const q of this.particles) {
        q.life -= dt;
        q.vy += q.gravity * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.rot += q.vr * dt;
      }
      if (this.particles.length) this.particles = this.particles.filter((q) => q.life > 0);
      for (const f of this.floatTexts) { f.t += dt; f.y -= 36 * dt; }
      if (this.floatTexts.length) this.floatTexts = this.floatTexts.filter((f) => f.t < f.life);
      for (const t of this.toasts) t.t += dt;
      if (this.toasts.length) this.toasts = this.toasts.filter((t) => t.t < t.life);
      if (this.banner) { this.banner.t += dt; if (this.banner.t >= this.banner.life) this.banner = null; }
      if (this.shakeT > 0) {
        this.shakeT -= dt;
        if (this.shakeT <= 0) { this.shakeT = 0; this.shakeMag = 0; }
      }
    },

    updateCamera(dt, snap = false) {
      const actives = this.players.filter((p) => !p.out);
      let targetX = 0, minX = 0, maxX = Math.max(0, this.level.width - VIEW_W);
      if (this.arena && this.arena.started) {
        targetX = (this.arena.x1 + this.arena.x2) / 2 - VIEW_W / 2;
        minX = targetX; maxX = targetX;
      } else if (actives.length) {
        let sum = 0, wsum = 0;
        for (const p of actives) {
          const w = p.downed ? 0.35 : 1;
          sum += (p.x + (p.downed ? 0 : clampNum(p.vx * 0.12, -70, 70))) * w;
          wsum += w;
        }
        targetX = sum / wsum - VIEW_W * 0.42;
      }
      targetX = clampNum(targetX, minX, maxX);
      if (snap) this.camX = targetX;
      else this.camX += (targetX - this.camX) * Math.min(1, 1 - Math.exp(-6.5 * dt));
    }
  });
}
