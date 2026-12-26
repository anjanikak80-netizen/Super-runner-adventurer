// ============================================================
// GameRun interactions - pickups, puzzle switches, chests, portal,
// stomps, ability hits, contact damage & star projectiles
// ============================================================
import { GROUND_Y, getItemInfo } from './data.js';
import { PLAYER_H, SLIDE_H, overlap, pBox, mBox, bossBox, clampNum } from './run-core.js';

export function installInteractions(GameRun) {
  Object.assign(GameRun.prototype, {
    updateInteractions(dt) {
      for (const p of this.players) {
        if (p.out || p.downed) { p.switchOverlap = new Set(); continue; }
        this.collectForPlayer(p);
        this.abilityHits(p, dt);
        this.contactForPlayer(p);
        this.updateSwitchOverlap(p);
      }
      this.updateStarProjectiles(dt);
    },

    collectForPlayer(p) {
      const h = p.slideTimer > 0 ? SLIDE_H : PLAYER_H;
      const cx = p.x, cy = p.y - h / 2;
      const pb = pBox(p, h);
      // coins
      for (const c of this.level.coins) {
        if (c.taken) continue;
        if ((c.x - cx) ** 2 + (c.y - cy) ** 2 < 34 * 34) { c.taken = true; this.collectCoin(p, 1); }
      }
      // gems
      for (const g of this.level.gems) {
        if (g.taken) continue;
        if ((g.x - cx) ** 2 + (g.y - cy) ** 2 < 42 * 42) {
          g.taken = true;
          this.collectGem(p, 1);
        }
      }
      // hidden collectible
      const hid = this.level.hidden;
      if (hid && !hid.taken && (hid.x - cx) ** 2 + (hid.y - cy) ** 2 < 48 * 48) this.collectHidden(p);
      // key pickup
      const kp = this.level.keyPickup;
      if (kp && !kp.taken && (kp.x - cx) ** 2 + (kp.y - cy) ** 2 < 52 * 52) {
        kp.taken = true;
        this.applyPowerup(p, 'key');
        this.spawnParticles(kp.x, kp.y, { count: 16, colors: ['#ffe27a', '#fff6c8', '#ffffff'], speed: 220, life: 0.65, size: 5, gravity: 40, type: 'star' });
      }
      // placed / dropped power-ups
      for (const pk of this.pickups) {
        if (pk.taken) continue;
        const py = pk.y + Math.sin(this.t * 3.2 + (pk.phase || 0)) * 5 - 6;
        if ((pk.x - cx) ** 2 + (py - cy) ** 2 < 42 * 42) {
          pk.taken = true;
          this.spawnParticles(pk.x, pk.y - 8, { count: 14, colors: ['#fff6dc', '#ffe27a', '#7df3ff', '#ff8bd0'], speed: 210, life: 0.6, size: 5, gravity: 70, type: 'star' });
          this.applyPowerup(p, pk.itemId);
        }
      }
      if (this.pickups.some((pk) => pk.taken)) this.pickups = this.pickups.filter((pk) => !pk.taken);
      // trapped animal
      const a = this.level.animal;
      if (a && !a.freed) {
        const cage = { x: a.x - 42, y: a.y - 94, w: 84, h: 94 };
        if (overlap(pb, cage)) {
          a.freed = true;
          a.happyTimer = 0;
          this.animalFreed = true;
          this.animalBy = p.slot;
          p.stats.rescued++;
          this.playSfx('rescue');
          this.spawnParticles(a.x, a.y - 54, { count: 22, colors: ['#ff8fa3', '#ffe27a', '#8ef0a1', '#ffffff'], speed: 240, life: 0.8, size: 6, gravity: 30, type: 'star' });
          this.floatText(a.x, a.y - 110, `${a.name} bebas!`, '#8ef0a1', 18);
          this.announce(`${a.name.toUpperCase()} SELAMAT!`, 'Kandang terbuka! +100 skor harta untuk tim.', '#8ef0a1', 2.0);
          this.updateMissions();
        }
      }
      // chests
      for (const c of this.chests) {
        if (c.opened) continue;
        if (Math.abs(p.x - c.x) < 58 && p.y > c.y - 132 && p.y - h < c.y) { this.openChest(c, p); }
      }
      // boss chest
      if (this.bigChest && !this.bigChest.opened && Math.abs(p.x - this.bigChest.x) < 84 && p.y > this.bigChest.y - 160) {
        this.openBigChest(this.bigChest, p);
      }
      // hammer breaks boulders on contact
      if (p.hammerTimer > 0) {
        for (const b of this.boulders) {
          if (b.broken) continue;
          const bb = { x: b.x - b.w / 2 - 6, y: b.y - b.h / 2 - 6, w: b.w + 12, h: b.h + 12 };
          if (overlap(pb, bb)) this.breakBoulder(b, p);
        }
      }
      // portal / finish
      const portal = this.level.portal;
      if (portal && portal.active && !this.finished) {
        if (Math.abs(p.x - portal.x) < 44 && p.y > portal.y - 150) {
          this.finishLevel(p);
        }
      }
    },

    updateSwitchOverlap(p) {
      const touched = new Set();
      const pb = pBox(p, p.slideTimer > 0 ? SLIDE_H : PLAYER_H);
      for (const sw of this.level.switches) {
        const trig = { x: sw.x - 34, y: sw.y - 96, w: 68, h: 96 };
        if (overlap(pb, trig)) {
          touched.add(sw.id);
          if (!p.switchOverlap.has(sw.id)) this.triggerSwitch(sw, p);
        }
      }
      p.switchOverlap = touched;
    },

    abilityHits(p, dt) {
      // Max dash
      if (p.charId === 'max' && p.abilityActive > 0) {
        const hb = { x: p.x - 34, y: p.y - 58, w: 68, h: 58 };
        const mult = this.mastered ? 1 : 0;
        const dmg = 2 + mult + (p.hammerTimer > 0 ? 1 : 0) + (p.weaponBonus || 0);
        for (const m of this.monsters) {
          if (m.dead || p.dashHits.has(m.uid)) continue;
          if (overlap(hb, mBox(m))) {
            p.dashHits.add(m.uid);
            this.damageMonster(m, dmg, 'dash', p);
            this.spawnParticles(m.x, m.y - m.h / 2, { count: 10, colors: ['#ffd166', '#ff8a3d', '#ffffff'], speed: 240, life: 0.4, size: 5, gravity: 100, type: 'star' });
          }
        }
        if (this.boss && this.bossActive() && !p.dashHits.has('boss')) {
          if (overlap(hb, bossBox(this.boss))) {
            p.dashHits.add('boss');
            this.damageBoss(this.boss, dmg, 'dash', p);
          }
        }
        if (p.hammerTimer > 0) {
          for (const b of this.boulders) {
            if (!b.broken && overlap(hb, { x: b.x - b.w / 2, y: b.y - b.h / 2, w: b.w, h: b.h })) this.breakBoulder(b, p);
          }
        }
      }
      // Luna magic shield aura pulses
      if (p.shieldAura > 0) {
        p.auraTimer -= dt;
        if (p.auraTimer <= 0) {
          p.auraTimer = 0.55;
          const rad = this.mastered ? 128 : 108;
          const dmg = 1 + (this.mastered ? 1 : 0) + (p.hammerTimer > 0 ? 1 : 0);
          const pcx = p.x, pcy = p.y - 32;
          this.spawnParticles(p.x, p.y - 34, { count: 5, colors: ['#7df3ff', '#b9f8ff', '#c7b2ff'], speed: rad * 1.5, life: 0.32, size: 4, gravity: 0, type: 'star', alpha: 0.85 });
          for (const m of this.monsters) {
            if (m.dead) continue;
            const ddx = m.x - pcx, ddy = (m.y - m.h / 2) - pcy;
            if (ddx * ddx + ddy * ddy < (rad + m.w * 0.35) ** 2) this.damageMonster(m, dmg, 'aura', p);
          }
          if (this.boss && this.bossActive() && p.auraBossCd <= 0) {
            if (Math.abs(this.boss.x - pcx) < rad + 86) {
              p.auraBossCd = 1.2;
              this.damageBoss(this.boss, dmg, 'aura', p);
            }
          }
        }
      }
    },

    contactForPlayer(p) {
      const h = p.slideTimer > 0 ? SLIDE_H : PLAYER_H;
      const pb = pBox(p, h);
      // monsters
      for (const m of this.monsters) {
        if (m.dead) continue;
        const mb = mBox(m);
        if (!overlap(pb, mb)) continue;
        const falling = p.vy > 80;
        const stomp = falling && p.prevY <= mb.y + mb.h * 0.46 && p.y > mb.y - 4 && p.y < mb.y + mb.h * 0.62;
        if (stomp) {
          p.vy = -570;
          p.onGround = false;
          p.jumpCut = false;
          this.damageMonster(m, 2, 'stomp', p);
          this.playSfx('hit', 'stomp', 0.05);
          this.floatText(m.x, mb.y - 16, 'INJAK!', '#ffe27a', 17);
          this.spawnParticles(m.x, mb.y, { count: 6, colors: ['#ffe27a', '#ffffff'], speed: 180, life: 0.35, size: 5, gravity: 80, angle: Math.PI / 2, spread: 2.2 });
          continue;
        }
        if (m.stunTimer > 0) continue;
        this.damagePlayer(p, m.def.damage || 1, m.x, 'monster');
      }
      // boss body
      const boss = this.boss;
      if (boss && this.bossActive()) {
        const bb = bossBox(boss);
        if (overlap(pb, bb)) {
          const falling = p.vy > 80;
          const onHead = falling && p.prevY <= bb.y + 110 && p.y < bb.y + 170;
          if (onHead && boss.stompCd <= 0) {
            p.vy = -620;
            p.onGround = false;
            p.jumpCut = false;
            boss.stompCd = 0.3;
            this.damageBoss(boss, 1 + (p.hammerTimer > 0 ? 1 : 0), 'stomp', p);
            this.floatText(boss.x, bb.y - 24, 'INJAK!', '#ffe27a', 18);
            this.playSfx('hit', 'stomp', 0.06);
          } else if (boss.state !== 'vulnerable' && !onHead) {
            this.damagePlayer(p, 1, boss.x, 'boss');
          }
        }
      }
      // co-op revive nearby downed partner
      if (this.coop) {
        for (const o of this.players) {
          if (o === p || o.out || !o.downed) continue;
          if (Math.abs(o.x - p.x) < 54 && Math.abs(o.y - p.y) < 76) this.revivePartner(o, p);
        }
      }
      // world edge safety for players (arena) — if boss fight begins while partner outside, boss module teleports
    },

    updateStarProjectiles(dt) {
      for (const s of this.pProj) {
        if (s.gone) continue;
        s.life -= dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot = (s.rot || 0) + dt * 7;
        const box = { x: s.x - 13, y: s.y - 13, w: 26, h: 26 };
        for (const m of this.monsters) {
          if (m.dead || s.hits.has(m.uid)) continue;
          if (overlap(box, mBox(m))) {
            s.hits.add(m.uid);
            this.damageMonster(m, s.damage, 'star', s.owner);
            this.spawnParticles(s.x, s.y, { count: 8, colors: ['#ffe66d', '#ff8bd0', '#ffffff'], speed: 200, life: 0.4, size: 4, gravity: 60, type: 'star' });
          }
        }
        if (this.boss && this.bossActive() && !s.hits.has('boss') && overlap(box, bossBox(this.boss))) {
          s.hits.add('boss');
          this.damageBoss(this.boss, s.damage, 'star', s.owner);
          this.spawnParticles(s.x, s.y, { count: 12, colors: ['#ffe66d', '#ff8bd0', '#ffffff'], speed: 230, life: 0.45, size: 5, gravity: 60, type: 'star' });
          s.gone = true;
          continue;
        }
        if (this.boss && this.bossActive() && this.boss.state === 'vulnerable' && s.hits.has('boss') && s.type === 'star') {
          // allow multiple stars from one burst to hit only once each; no extra logic
        }
        if (s.life <= 0 || s.x < -60 || s.x > this.level.width + 60 || s.y < -80) s.gone = true;
        if (s.y > GROUND_Y - 2 && this.groundBelow(s.x, s.y - 10) != null) {
          s.gone = true;
          this.spawnParticles(s.x, GROUND_Y - 6, { count: 4, colors: ['#ffe66d', '#fff6c8'], speed: 130, life: 0.3, size: 4, gravity: 80 });
        }
      }
      if (this.pProj.some((s) => s.gone)) this.pProj = this.pProj.filter((s) => !s.gone);
    }
  });
}
