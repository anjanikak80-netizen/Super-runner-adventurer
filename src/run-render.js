// ============================================================
// GameRun rendering - world layers, platforms, props, boss FX, overlays
// ============================================================
import {
  VIEW_W, VIEW_H, GROUND_Y, getItemInfo, ANIMALS
} from './data.js';
import {
  rr, fillRR, circle, ellipse, poly, line, star, glow, text, hexA, OUT, TAU, clamp,
  drawItem, drawChest, drawSwitch, drawTablet, drawDoor, drawPortal, drawCheckpoint,
  drawBoulder, drawHazard, drawCage, drawAnimal
} from './artcore.js';
import { drawBackground, drawWeather, drawForeground } from './scenery.js';
import { drawBoss } from './creatures.js';

const PORTAL_ACCENT = ['#7df3ff', '#ffe27a', '#bfeaff', '#ff9b54', '#7df3ff', '#c59bff', '#ffe27a'];
const GAP_COLS = {
  jungle: ['#9ff3ff', '#2a9fd0', '#0b4b7a', '#e9fdff'],
  desert: ['#e0ad62', '#a8743e', '#5e3a1f', '#ffe6b0'],
  ice: ['#d7f5ff', '#5fb2e8', '#24578f', '#ffffff'],
  dragon: ['#ffe066', '#ff6b2e', '#7a1c16', '#ffd166'],
  sea: ['#155b92', '#0b3b6d', '#031c3c', '#9fe8ff'],
  castle: ['#4a3278', '#1c1242', '#08051a', '#c59bff'],
  temple: ['#ffd27a', '#c74d68', '#3c1b3f', '#ffe27a']
};
const TOP_DECOR = ['#ffe27a', '#7df3ff', '#a8ff9b', '#ff8ad8'];

export function installRender(GameRun) {
  Object.assign(GameRun.prototype, {
    render(ctx) {
      const t = this.t, cam = this.camX;
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      drawBackground(ctx, this.theme, cam, t, this.levelVariant);
      drawWeather(ctx, this.theme, t, this.levelVariant);
      ctx.save();
      if (this.shakeT > 0 && this.shakeMag > 0) {
        const k = Math.min(1, this.shakeT * 8) * this.shakeMag * 0.55;
        ctx.translate(Math.sin(t * 97) * k, Math.cos(t * 83) * k * 0.7);
      }
      ctx.translate(-cam, 0);
      this.drawGaps(ctx, cam, t);
      this.drawPlatforms(ctx, cam, t);
      this.drawWorldProps(ctx, cam, t);
      this.drawBossWorld(ctx, cam, t);
      this.drawActors(ctx, t);
      ctx.restore();
      drawForeground(ctx, this.theme, cam, t, this.levelVariant);
      if (this.theme === 'castle') this.drawDarkness(ctx);
      this.drawOverlayHud(ctx, t);
    },

    drawGaps(ctx, cam, t) {
      const cols = GAP_COLS[this.theme] || GAP_COLS.jungle;
      for (const g of this.level.gaps) {
        if (g.x + g.w < cam - 30 || g.x > cam + VIEW_W + 30) continue;
        const top = GROUND_Y - 6;
        const grad = ctx.createLinearGradient(0, top, 0, VIEW_H);
        grad.addColorStop(0, cols[0]); grad.addColorStop(0.22, cols[1]); grad.addColorStop(1, cols[2]);
        ctx.fillStyle = grad;
        ctx.fillRect(g.x, top, g.w, VIEW_H - top);
        // wavy surface
        ctx.beginPath();
        for (let x = 0; x <= g.w + 8; x += 8) {
          const yy = GROUND_Y + 12 + Math.sin((g.x + x) * 0.055 + t * 2.2) * 5;
          if (x === 0) ctx.moveTo(g.x + x, yy); else ctx.lineTo(g.x + x, yy);
        }
        ctx.strokeStyle = cols[3]; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.stroke();
        // theme details
        if (this.theme === 'dragon' || this.theme === 'temple') {
          glow(ctx, g.x + g.w / 2, GROUND_Y + 60, g.w * 0.9, cols[0], 0.25);
          for (let k = 0; k < 3; k++) {
            const bx = g.x + g.w * (0.25 + k * 0.25) + Math.sin(t * 2 + k) * 6;
            const by = GROUND_Y + 34 + ((t * 26 + k * 30) % 60);
            circle(ctx, bx, by, 3 + (k % 2) * 2, hexA(cols[3], 0.65), null);
          }
        } else if (this.theme === 'castle') {
          for (let k = 0; k < 4; k++) {
            const sx = g.x + g.w * (0.15 + k * 0.2), sy = GROUND_Y + 30 + ((k * 37) % 80);
            star(ctx, sx, sy, 4 + Math.sin(t * 3 + k) * 1.5, 1.6, hexA(cols[3], 0.65));
          }
        } else if (this.theme === 'sea') {
          for (let k = 0; k < 3; k++) {
            const bx = g.x + g.w * (0.2 + k * 0.3), by = VIEW_H - ((t * 40 + k * 50) % 130);
            ctx.beginPath(); ctx.arc(bx, by, 5 + (k % 2) * 3, 0, TAU); ctx.strokeStyle = 'rgba(160,236,255,0.4)'; ctx.lineWidth = 2.5; ctx.stroke();
          }
        } else if (this.theme === 'jungle' || this.theme === 'ice') {
          for (let k = 0; k < 3; k++) {
            const xx = g.x + g.w * (0.2 + k * 0.28) + Math.sin(t * 2 + k) * 8;
            line(ctx, xx - 12, GROUND_Y + 34 + k * 12, xx + 12, GROUND_Y + 34 + k * 12, hexA(cols[3], 0.35), 2.6);
          }
        }
        // dark edge shading
        const eg = ctx.createLinearGradient(g.x, 0, g.x + g.w, 0);
        eg.addColorStop(0, 'rgba(10,6,28,0.32)'); eg.addColorStop(0.2, 'rgba(10,6,28,0)'); eg.addColorStop(0.8, 'rgba(10,6,28,0)'); eg.addColorStop(1, 'rgba(10,6,28,0.32)');
        ctx.fillStyle = eg; ctx.fillRect(g.x, top, g.w, VIEW_H - top);
      }
    },

    decoratePlatform(ctx, pl, p, t) {
      const start = Math.ceil(pl.x / 74) * 74 + 20;
      for (let x = start; x < pl.x + pl.w - 18; x += 74) {
        const k = Math.round(x / 74);
        const y = pl.y + 2;
        if (this.theme === 'jungle') {
          const hgt = 9 + (k % 3) * 4;
          ctx.strokeStyle = '#3c9c5e'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 3, y - hgt * 0.6, x - 6, y - hgt); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x + 2, y); ctx.quadraticCurveTo(x + 5, y - hgt * 0.7, x + 9, y - hgt + 1); ctx.stroke();
          if (k % 4 === 0) { star(ctx, x + 20, y - 8, 5.5, 2.4, k % 8 === 0 ? '#ff8fb8' : '#ffe27a', OUT, 1.4); }
        } else if (this.theme === 'desert') {
          ctx.beginPath(); ctx.arc(x, y + 4, 14, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = 'rgba(170,115,60,0.5)'; ctx.lineWidth = 3; ctx.stroke();
          if (k % 5 === 0) { circle(ctx, x + 14, y - 2, 4, '#d9a45e', OUT, 1.6); }
        } else if (this.theme === 'ice') {
          ellipse(ctx, x, y - 2, 22 + (k % 3) * 5, 7 + (k % 2) * 2, '#ffffff');
          if (k % 3 === 0) star(ctx, x + 22, y - 12, 4.5, 1.8, '#ffffff');
        } else if (this.theme === 'dragon') {
          line(ctx, x - 14, y, x - 2, y - 6, 'rgba(255,155,84,0.8)', 3); line(ctx, x - 2, y - 6, x + 10, y - 1, 'rgba(255,209,102,0.75)', 2.6);
          if (k % 4 === 0) glow(ctx, x, y - 4, 18, '#ff8b42', 0.35);
        } else if (this.theme === 'sea') {
          ellipse(ctx, x, y - 1, 12, 5, '#c8a26a', OUT, 2);
          if (k % 3 === 0) { circle(ctx, x + 18, y - 5, 6, '#ff8fb8', OUT, 2); circle(ctx, x + 28, y - 2, 4, '#7df3ff', OUT, 1.8); }
          else if (k % 3 === 1) { ctx.beginPath(); ctx.moveTo(x + 14, y); ctx.quadraticCurveTo(x + 20 + Math.sin(t * 2 + k) * 5, y - 18, x + 14 + Math.sin(t * 2 + k) * 8, y - 28); ctx.strokeStyle = '#2fbf9a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke(); }
        } else if (this.theme === 'castle') {
          ctx.strokeStyle = 'rgba(20,12,42,0.4)'; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(x - 20, y + 2); ctx.lineTo(x - 20, y + 12); ctx.lineTo(x + 22, y + 12); ctx.lineTo(x + 22, y + 2); ctx.stroke();
          if (k % 4 === 0) { glow(ctx, x, y - 8, 22, '#b28cff', 0.4); poly(ctx, [[x - 6, y], [x - 2, y - 16], [x + 2, y - 9], [x + 6, y - 20], [x + 8, y]], '#9a7ae0', OUT, 2); }
        } else if (this.theme === 'temple') {
          for (let i = 0; i < 2; i++) { poly(ctx, [[x - 8 + i * 22, y], [x - 3 + i * 22, y - 8], [x + 2 + i * 22, y], [x + 8 + i * 22, y - 8], [x + 13 + i * 22, y]], '#ffd166', null); }
          if (k % 3 === 0) { ellipse(ctx, x + 10, y - 3, 14, 5, '#4c9b6f'); circle(ctx, x + 20, y - 7, 4, '#ffe27a', OUT, 1.6); }
        }
      }
    },

    drawPlatforms(ctx, cam, t) {
      const p = this.world.palette;
      for (const pl of this.level.platforms) {
        if (pl.x + pl.w < cam - 40 || pl.x > cam + VIEW_W + 40) continue;
        ctx.save();
        if (pl.type === 'ground' || pl.type === 'arena') {
          const g = ctx.createLinearGradient(0, pl.y + 10, 0, pl.y + pl.h);
          g.addColorStop(0, p.groundDark); g.addColorStop(0.3, p.ground); g.addColorStop(1, '#17122e');
          ctx.fillStyle = g;
          ctx.fillRect(pl.x, pl.y + 10, pl.w, pl.h - 10);
          // strata / brick lines
          ctx.strokeStyle = 'rgba(18,10,38,0.26)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
          for (let row = 0; row < 3; row++) {
            const yy = pl.y + 40 + row * 34;
            ctx.beginPath(); ctx.moveTo(pl.x, yy); ctx.lineTo(pl.x + pl.w, yy); ctx.stroke();
            if (row === 1) {
              const off = pl.x - (pl.x % 90);
              for (let x = off; x < pl.x + pl.w; x += 90) {
                if (x < pl.x + 12) continue;
                ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x, yy + 34); ctx.stroke();
              }
            }
          }
          ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(pl.x, pl.y + 10, 9, pl.h - 10); ctx.fillRect(pl.x + pl.w - 9, pl.y + 10, 9, pl.h - 10);
          // top slab
          rr(ctx, pl.x - 2, pl.y - 2, pl.w + 4, 23, 9);
          const tg = ctx.createLinearGradient(0, pl.y - 2, 0, pl.y + 22);
          tg.addColorStop(0, p.top); tg.addColorStop(0.55, p.top); tg.addColorStop(1, p.ground);
          ctx.fillStyle = tg; ctx.fill();
          ctx.strokeStyle = 'rgba(22,14,44,0.62)'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
          rr(ctx, pl.x + 8, pl.y + 2, pl.w - 16, 5, 3); ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.fill();
          // dark bottom + decorative lip
          ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(pl.x + 4, pl.y + 21, pl.w - 8, 3);
          this.decoratePlatform(ctx, pl, p, t);
        } else {
          ctx.fillStyle = 'rgba(15,10,35,0.18)';
          ellipse(ctx, pl.x + pl.w / 2, pl.y + 26, pl.w * 0.42, 7, 'rgba(15,10,35,0.18)');
          rr(ctx, pl.x, pl.y, pl.w, pl.h, 8);
          const g = ctx.createLinearGradient(0, pl.y, 0, pl.y + pl.h);
          g.addColorStop(0, p.ground); g.addColorStop(1, p.groundDark);
          ctx.fillStyle = g; ctx.fill();
          ctx.strokeStyle = 'rgba(22,14,44,0.7)'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
          fillRR(ctx, pl.x + 5, pl.y + 1.5, pl.w - 10, 6, 3, p.top);
          rr(ctx, pl.x + 12, pl.y + 3, pl.w * 0.35, 3, 1.5); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
          if (this.theme === 'jungle' || this.theme === 'temple') {
            for (let k = 0; k < 2; k++) {
              const vx = pl.x + pl.w * (0.28 + k * 0.46);
              ctx.beginPath(); ctx.moveTo(vx, pl.y + 15); ctx.quadraticCurveTo(vx + Math.sin(t * 2 + k + pl.x * 0.01) * 7, pl.y + 28, vx - 2, pl.y + 38 + k * 6);
              ctx.strokeStyle = '#3d8a61'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
              ellipse(ctx, vx - 5, pl.y + 39 + k * 6, 5, 4, '#5ab77d', null, 0, 0.5);
            }
          } else if (this.theme === 'ice') {
            for (let k = 0; k < 3; k++) {
              const ix = pl.x + pl.w * (0.2 + k * 0.3);
              poly(ctx, [[ix - 6, pl.y + 16], [ix, pl.y + 28 + (k % 2) * 8], [ix + 6, pl.y + 16]], '#dff6ff', 'rgba(60,120,170,0.5)', 1.8);
            }
          } else if (this.theme === 'castle') {
            for (let k = 0; k < 2; k++) { const bx = pl.x + 14 + k * (pl.w - 36); fillRR(ctx, bx, pl.y + 16, 12, 11, 4, '#33285c', null); }
          } else if (this.theme === 'dragon') {
            line(ctx, pl.x + 12, pl.y + 12, pl.x + pl.w * 0.5, pl.y + 10, 'rgba(255,155,84,0.6)', 2.4);
          } else if (this.theme === 'sea') {
            circle(ctx, pl.x + 16, pl.y + 20, 4.5, '#ff8fb8'); circle(ctx, pl.x + pl.w - 18, pl.y + 20, 4, '#7df3ff');
          } else if (this.theme === 'desert') {
            ctx.beginPath(); ctx.arc(pl.x + pl.w * 0.5, pl.y + 13, 22, 0.1 * Math.PI, 0.9 * Math.PI); ctx.strokeStyle = 'rgba(255,220,150,0.55)'; ctx.lineWidth = 3; ctx.stroke();
          }
        }
        ctx.restore();
      }
    },

    drawWorldProps(ctx, cam, t) {
      const vis = (x, m = 150) => x > cam - m && x < cam + VIEW_W + m;
      // sea currents
      for (const cur of this.level.currents) {
        if (!vis(cur.x + cur.w / 2, 300)) continue;
        ctx.save();
        const g = ctx.createLinearGradient(cur.x, 0, cur.x + cur.w, 0);
        g.addColorStop(0, 'rgba(125,243,255,0)'); g.addColorStop(0.5, 'rgba(125,243,255,0.13)'); g.addColorStop(1, 'rgba(125,243,255,0)');
        ctx.fillStyle = g; ctx.fillRect(cur.x, cur.y, cur.w, cur.h);
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const off = (((t * 74 * cur.dir + c * 82 + r * 34) % cur.w) + cur.w) % cur.w;
            const x = cur.dir > 0 ? cur.x + off : cur.x + cur.w - off;
            const y = cur.y + 56 + r * 58;
            ctx.globalAlpha = 0.34;
            const d = cur.dir;
            line(ctx, x - 10 * d, y - 8, x + 4 * d, y, '#bff8ff', 3.4);
            line(ctx, x - 10 * d, y + 8, x + 4 * d, y, '#bff8ff', 3.4);
          }
        }
        ctx.restore();
      }
      // portal
      const portal = this.level.portal;
      if (portal && vis(portal.x)) drawPortal(ctx, portal.x, portal.y, t, portal.active, PORTAL_ACCENT[this.worldIndex] || '#7df3ff');
      // checkpoint flags
      for (const cp of this.checkpoints) if (vis(cp.x)) drawCheckpoint(ctx, cp.x, cp.y, cp.active, t);
      // door
      const door = this.level.door;
      if (door && vis(door.x)) {
        const pz = this.level.puzzle;
        drawDoor(ctx, door.x, door.y, door.w, door.h, {
          theme: this.theme, open: door.open, locked: door.keyRequired ? !pz.keyFound : true,
          showKey: door.keyRequired && !pz.keyFound, icons: door.icons, t
        });
      }
      // tablet
      if (this.level.tablet && vis(this.level.tablet.x)) {
        const tb = this.level.tablet;
        drawTablet(ctx, tb.x, tb.y, tb.order, t, this.worldIndex, tb.mode);
      }
      // rescue animal + cage
      const a = this.level.animal;
      if (a && vis(a.x)) {
        if (!a.freed) {
          drawAnimal(ctx, a.id, a.x, a.y - 14, t, false, 0.78);
          drawCage(ctx, a.x, a.y, t, false, a.id, this.worldIndex);
        } else {
          drawCage(ctx, a.x, a.y, t, true, a.id, this.worldIndex);
          drawAnimal(ctx, a.id, a.x + 10, a.y - 4, t, true, 0.92);
        }
      }
      // chests
      for (const c of this.chests) {
        if (!vis(c.x) || (!c.opened && c.secret)) continue;
        drawChest(ctx, c.x, c.y, c.size, c.open, t, { bob: false });
      }
      // big boss chest + light pillar
      if (this.bigChest && vis(this.bigChest.x, 220)) {
        const b = this.bigChest;
        if (!b.opened) {
          const lg = ctx.createLinearGradient(0, b.y - 380, 0, b.y);
          lg.addColorStop(0, 'rgba(255,236,150,0)'); lg.addColorStop(1, 'rgba(255,236,150,0.28)');
          poly(ctx, [[b.x - 38, b.y - 8], [b.x + 38, b.y - 8], [b.x + 98, b.y - 380], [b.x - 98, b.y - 380]], lg);
        }
        drawChest(ctx, b.x, b.y, b.size, b.open, t, { big: true, bob: true });
      }
      // boulders
      for (const b of this.boulders) {
        if (b.broken || !vis(b.x)) continue;
        drawBoulder(ctx, b.x, b.y, b.w, b.h, t, { theme: this.theme, hit: b.hit });
        if (b.hit > 0) b.hit = Math.max(0, b.hit - 0.02);
      }
      // hazards
      for (const hz of this.level.hazards) {
        if (!vis(hz.x + hz.w / 2)) continue;
        drawHazard(ctx, hz.x, hz.y, hz.w, hz.h, hz.type, this.theme, t);
      }
      // switches
      for (const sw of this.level.switches) if (vis(sw.x)) drawSwitch(ctx, sw.x, sw.y, sw.symbol, sw.on, t, sw.color);
      // coins
      for (const c of this.level.coins) {
        if (c.taken || !vis(c.x, 40)) continue;
        drawItem(ctx, 'coin', c.x, c.y, 28, t, { phase: c.phase, spin: true });
      }
      // gems
      for (const g of this.level.gems) {
        if (g.taken || !vis(g.x, 50)) continue;
        glow(ctx, g.x, g.y, 34, '#7de8ff', 0.22 + 0.06 * Math.sin(t * 4 + g.phase));
        drawItem(ctx, 'gem', g.x, g.y, 33, t, { phase: g.phase, glow: true });
      }
      // hidden item
      const hid = this.level.hidden;
      if (hid && !hid.taken && vis(hid.x, 60)) {
        const info = this.level.hiddenInfo;
        glow(ctx, hid.x, hid.y, 52, '#ffe27a', 0.34 + 0.1 * Math.sin(t * 4));
        ctx.save();
        ctx.beginPath(); ctx.arc(hid.x, hid.y, 34 + Math.sin(t * 3) * 3, 0, TAU);
        ctx.strokeStyle = 'rgba(255,226,122,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([7, 9]); ctx.lineDashOffset = -t * 24; ctx.stroke();
        ctx.restore();
        drawItem(ctx, hid.itemId, hid.x, hid.y, 44, t, { glow: true, phase: hid.phase });
        if (this.revealSpecial) {
          fillRR(ctx, hid.x - 44, hid.y - 76, 88, 22, 9, 'rgba(18,12,45,0.82)', '#ffe27a', 2);
          text(ctx, info.nameId, hid.x, hid.y - 65, 11, '#ffe9a8', { weight: 800 });
        }
      }
      // key pickup
      const kp = this.level.keyPickup;
      if (kp && !kp.taken && vis(kp.x, 60)) {
        glow(ctx, kp.x, kp.y, 42, '#ffe27a', 0.34 + 0.08 * Math.sin(t * 5));
        drawItem(ctx, 'key', kp.x, kp.y, 40, t, { glow: true, phase: 0.4 });
      }
      // powerups / dropped pickups
      for (const pk of this.pickups) {
        if (pk.taken || !vis(pk.x, 60)) continue;
        glow(ctx, pk.x, pk.y - 4, 36, '#fff6c8', 0.26 + 0.08 * Math.sin(t * 4 + (pk.phase || 0)));
        ctx.save();
        ctx.beginPath(); ctx.ellipse(pk.x, pk.y - 4, 22, 22, 0, 0, TAU);
        ctx.strokeStyle = 'rgba(255,246,220,0.4)'; ctx.lineWidth = 2.4; ctx.setLineDash([5, 7]); ctx.lineDashOffset = -t * 18; ctx.stroke();
        ctx.restore();
        drawItem(ctx, pk.itemId, pk.x, pk.y, 38, t, { glow: true, phase: pk.phase || 0 });
      }
      // falling hazard warnings and falling objects
      for (const h of this.fallHazards) {
        if (!vis(h.x, 80)) continue;
        if (!h.falling) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 13 + h.x * 0.05);
          ctx.save();
          ctx.globalAlpha = 0.22 + 0.2 * pulse;
          ctx.setLineDash([9, 9]);
          line(ctx, h.x, -8, h.x, h.targetY - 6, '#ff8a8a', 3.4);
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
          ellipse(ctx, h.x, h.targetY - 4, 30 + pulse * 9, 10 + pulse * 3, null, h.fromBoss ? '#ff9a9a' : '#ffd166', 4);
          ellipse(ctx, h.x, h.targetY - 4, 16 + pulse * 5, 5 + pulse * 2, hexA('#ffd166', 0.25 + 0.2 * pulse));
          fillRR(ctx, h.x - 11, h.targetY - 82, 22, 26, 7, 'rgba(20,12,45,0.86)', '#ffd166', 2.4);
          text(ctx, '!', h.x, h.targetY - 68, 19, '#ffd166', { weight: 800 });
          ctx.restore();
        } else {
          this.drawFallingHazard(ctx, h, t);
        }
      }
      // world edge signs if start (decorative arrows) — omitted for clean visuals
    },

    drawBossWorld(ctx, cam, t) {
      const boss = this.boss, a = this.arena;
      if (!boss || !a) return;
      if (a.started && boss.state === 'windup' && boss.currentAttack) {
        const atk = boss.currentAttack;
        const pulse = 0.5 + 0.5 * Math.sin(t * 14);
        if (atk.type === 'charge') {
          const dir = boss.facing;
          const endX = dir < 0 ? a.x1 + 40 : a.x2 - 40;
          ctx.save();
          ctx.globalAlpha = 0.35 + 0.4 * pulse;
          ctx.setLineDash([18, 14]); ctx.lineDashOffset = -t * 80;
          line(ctx, boss.x + dir * 70, GROUND_Y - 34, endX, GROUND_Y - 34, '#ff9a9a', 7);
          ctx.setLineDash([]);
          ctx.restore();
          fillRR(ctx, clamp(boss.x + dir * 150, cam + 70, cam + VIEW_W - 70) - 48, GROUND_Y - 150, 96, 28, 10, 'rgba(20,12,45,0.86)', '#ff9a9a', 2.6);
          text(ctx, 'AWAS!', clamp(boss.x + dir * 150, cam + 70, cam + VIEW_W - 70), GROUND_Y - 135, 16, '#ffd0d0', { weight: 800 });
        } else if (atk.type === 'slam') {
          ctx.save();
          ctx.globalAlpha = 0.4 + 0.3 * pulse;
          ellipse(ctx, boss.x, GROUND_Y - 4, 158, 28, null, '#ffd166', 5);
          ellipse(ctx, boss.x, GROUND_Y - 4, 158 * (0.35 + pulse * 0.55), 28 * (0.35 + pulse * 0.55), hexA('#ffd166', 0.18));
          ctx.restore();
        }
      }
      // beam telegraph + active beam
      if (this.beam) {
        const bm = this.beam;
        const dir = bm.dir || -1;
        const endX = dir < 0 ? a.x1 + 10 : a.x2 - 10;
        const x1 = Math.min(boss.x, endX), x2 = Math.max(boss.x, endX);
        if (!bm.active) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 16);
          ctx.save();
          ctx.globalAlpha = 0.35 + 0.45 * pulse;
          ctx.setLineDash([16, 12]); ctx.lineDashOffset = -t * 70;
          line(ctx, boss.x, bm.y, endX, bm.y, '#ffe27a', 5);
          ctx.setLineDash([]);
          ctx.globalAlpha = 0.75;
          line(ctx, boss.x, bm.y - 17, endX, bm.y - 17, 'rgba(255,226,122,0.5)', 2.4);
          line(ctx, boss.x, bm.y + 17, endX, bm.y + 17, 'rgba(255,226,122,0.5)', 2.4);
          ctx.restore();
          fillRR(ctx, clamp((x1 + x2) / 2, cam + 80, cam + VIEW_W - 80) - 48, bm.y - 68, 96, 28, 10, 'rgba(20,12,45,0.86)', '#ffe27a', 2.6);
          text(ctx, 'SINAR!', clamp((x1 + x2) / 2, cam + 80, cam + VIEW_W - 80), bm.y - 53, 16, '#fff2a8', { weight: 800 });
        } else {
          const beamH = 36;
          glow(ctx, boss.x + dir * 60, bm.y, 120, '#ffe27a', 0.55);
          const g = ctx.createLinearGradient(0, bm.y - beamH, 0, bm.y + beamH);
          g.addColorStop(0, 'rgba(255,180,60,0)'); g.addColorStop(0.28, 'rgba(255,210,90,0.85)'); g.addColorStop(0.5, '#fffbe6'); g.addColorStop(0.72, 'rgba(255,210,90,0.85)'); g.addColorStop(1, 'rgba(255,180,60,0)');
          ctx.fillStyle = g; ctx.fillRect(x1, bm.y - beamH, x2 - x1, beamH * 2);
          const core = ctx.createLinearGradient(0, bm.y - 8, 0, bm.y + 8);
          core.addColorStop(0, 'rgba(255,255,255,0)'); core.addColorStop(0.5, '#ffffff'); core.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = core; ctx.fillRect(x1, bm.y - 10, x2 - x1, 20);
          for (let k = 0; k < 5; k++) star(ctx, x1 + ((t * 900 + k * 190) % Math.max(1, x2 - x1)), bm.y + Math.sin(t * 20 + k) * 20, 7, 3, '#fffbe0');
        }
      }
      if (a.started && boss.state === 'pull') {
        ctx.save();
        for (let k = 0; k < 3; k++) {
          const rr2 = 60 + ((t * 190 + k * 70) % 220);
          ctx.globalAlpha = 0.35 * (1 - rr2 / 300);
          ctx.beginPath(); ctx.ellipse(boss.x, boss.y - 95, rr2, rr2 * 0.75, 0, 0, TAU); ctx.strokeStyle = '#b28cff'; ctx.lineWidth = 4; ctx.stroke();
        }
        ctx.restore();
        text(ctx, 'TERTARIK!', boss.x, boss.y - 262 + Math.sin(t * 8) * 4, 18, '#d8c6ff', { stroke: OUT, strokeW: 5 });
      }
      const state = boss.state === 'dying' ? 'dead' : boss.state === 'windup' ? 'windup' : boss.state === 'vulnerable' ? 'vulnerable' : (boss.state === 'attack' || boss.state === 'charge' || boss.state === 'slamAir') ? 'attack' : 'idle';
      if (boss.state !== 'dead') {
        drawBoss(ctx, boss.id, boss.x, boss.y, {
          facing: boss.facing, state, anim: boss.anim, phase: boss.phase, t, flash: boss.flash,
          alpha: boss.state === 'dying' ? 0.82 + 0.18 * Math.sin(t * 30) : 1
        });
      }
      if (boss.state === 'dormant') {
        text(ctx, 'Zzz...', boss.x - 40, boss.y - 255 + Math.sin(t * 2) * 5, 24, '#fff6dc', { stroke: OUT, strokeW: 6 });
      }
      if (a.started && boss.state === 'vulnerable') {
        const yy = boss.y - 282 + Math.sin(t * 6) * 6;
        glow(ctx, boss.x, yy, 90, '#7df3ff', 0.3);
        text(ctx, 'SERANG!', boss.x, yy, 27, '#ffe27a', { stroke: OUT, strokeW: 8, weight: 800 });
      }
    },

    drawDarkness(ctx) {
      if (typeof document === 'undefined') return;
      if (!this.darkCanvas) {
        this.darkCanvas = document.createElement('canvas');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.darkCanvas.width = VIEW_W * dpr;
        this.darkCanvas.height = VIEW_H * dpr;
        const dc0 = this.darkCanvas.getContext('2d');
        dc0.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      const dc = this.darkCanvas.getContext('2d');
      dc.globalCompositeOperation = 'source-over';
      dc.clearRect(0, 0, VIEW_W, VIEW_H);
      dc.fillStyle = 'rgba(7,5,26,0.62)';
      dc.fillRect(0, 0, VIEW_W, VIEW_H);
      dc.globalCompositeOperation = 'destination-out';
      const punch = (wx, wy, R, str = 1) => {
        const x = wx - this.camX;
        if (x < -R - 40 || x > VIEW_W + R + 40) return;
        const g = dc.createRadialGradient(x, wy, 0, x, wy, R);
        g.addColorStop(0, `rgba(0,0,0,${str})`);
        g.addColorStop(0.62, `rgba(0,0,0,${str * 0.8})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        dc.fillStyle = g;
        dc.beginPath(); dc.arc(x, wy, R, 0, TAU); dc.fill();
      };
      for (const p of this.players) {
        if (p.out) continue;
        punch(p.x, p.y - 36, p.downed ? 140 : 315, p.downed ? 0.82 : 1);
      }
      for (const sw of this.level.switches) if (sw.on) punch(sw.x, sw.y - 58, 150, 0.85);
      if (this.level.portal) punch(this.level.portal.x, this.level.portal.y - 80, 200, 0.9);
      if (this.bigChest) punch(this.bigChest.x, this.bigChest.y - 60, 210, 0.92);
      if (this.level.animal && !this.level.animal.freed) punch(this.level.animal.x, this.level.animal.y - 50, 120, 0.7);
      if (this.boss && this.arena && this.arena.started && this.boss.state !== 'dead') punch(this.boss.x, this.boss.y - 110, 190, 0.42);
      dc.globalCompositeOperation = 'source-over';
      ctx.drawImage(this.darkCanvas, 0, 0);
    },

    drawOverlayHud(ctx, t) {
      // hidden treasure compass arrow
      if (this.revealSpecial && !this.level.hidden.taken && this.state === 'playing') {
        const target = this.nearestPlayer(this.level.hidden.x, this.level.hidden.y, true);
        if (target) {
          const dx = this.level.hidden.x - target.x;
          const label = Math.abs(dx) < 50 ? 'Harta rahasia ada di dekatmu!' : `Harta rahasia: ${dx > 0 ? 'kanan' : 'kiri'} • ${Math.max(1, Math.round(Math.abs(dx) / 10))} m`;
          ctx.save();
          ctx.font = '700 15px Nunito, "Trebuchet MS", sans-serif';
          const tw = ctx.measureText(label).width;
          const w = tw + 84, x = VIEW_W / 2 - w / 2, y = 646;
          fillRR(ctx, x, y, w, 36, 18, 'rgba(18,12,45,0.88)', '#ffe27a', 2.4);
          glow(ctx, x + 26, y + 18, 22, '#ffe27a', 0.35);
          drawItem(ctx, 'compass', x + 27, y + 18, 24, t, { bob: false, spin: false });
          text(ctx, label, x + 48, y + 19, 15, '#fff2c0', { align: 'left', weight: 700 });
          // arrow
          const ax = x + w - 22, ay = y + 18;
          poly(ctx, dx >= 0 ? [[ax - 7, ay - 8], [ax + 7, ay], [ax - 7, ay + 8]] : [[ax + 7, ay - 8], [ax - 7, ay], [ax + 7, ay + 8]], '#ffe27a', OUT, 2);
          ctx.restore();
        }
      }
      // toast pills
      this.toasts.forEach((tt, i) => {
        const a = Math.min(1, tt.t / 0.16, Math.max(0, (tt.life - tt.t) / 0.3));
        if (a <= 0) return;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '700 15px Nunito, "Trebuchet MS", sans-serif';
        const tw = ctx.measureText(tt.text).width;
        const w = Math.min(VIEW_W - 40, tw + 38), x = VIEW_W / 2 - w / 2, y = 96 + i * 36;
        fillRR(ctx, x, y, w, 30, 15, 'rgba(16,11,42,0.86)', hexA(tt.color, 0.85), 2);
        text(ctx, tt.text, VIEW_W / 2, y + 16, 15, tt.color, { weight: 700 });
        ctx.restore();
      });
      // big announcement banner
      if (this.banner) {
        const b = this.banner;
        const a = Math.min(1, b.t / 0.2, Math.max(0, (b.life - b.t) / 0.35));
        if (a > 0) {
          ctx.save();
          ctx.globalAlpha = a;
          const bg = ctx.createLinearGradient(0, 0, VIEW_W, 0);
          bg.addColorStop(0, 'rgba(10,7,30,0)'); bg.addColorStop(0.2, 'rgba(10,7,30,0.72)'); bg.addColorStop(0.8, 'rgba(10,7,30,0.72)'); bg.addColorStop(1, 'rgba(10,7,30,0)');
          ctx.fillStyle = bg; ctx.fillRect(0, 398, VIEW_W, 114);
          line(ctx, 150, 402, VIEW_W - 150, 402, hexA(b.color, 0.5), 2.4);
          line(ctx, 150, 508, VIEW_W - 150, 508, hexA(b.color, 0.5), 2.4);
          const pop = 1 + Math.max(0, 0.12 - b.t) * 1.6;
          ctx.save();
          ctx.translate(VIEW_W / 2, 442); ctx.scale(pop, pop);
          text(ctx, b.title, 0, 0, 42, b.color, { stroke: OUT, strokeW: 9, weight: 800 });
          ctx.restore();
          if (b.sub) {
            let fs = 17;
            ctx.save();
            ctx.font = `700 ${fs}px Nunito, "Trebuchet MS", sans-serif`;
            while (fs > 11 && ctx.measureText(b.sub).width > 1020) {
              fs -= 0.5;
              ctx.font = `700 ${fs}px Nunito, "Trebuchet MS", sans-serif`;
            }
            ctx.restore();
            text(ctx, b.sub, VIEW_W / 2, 486, fs, '#fff6dc', { stroke: 'rgba(16,11,42,0.9)', strokeW: 5, weight: 700 });
          }
          ctx.restore();
        }
      }
    }
  });
}
