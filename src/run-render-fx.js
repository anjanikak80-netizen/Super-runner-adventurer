// ============================================================
// GameRun rendering FX - monsters, heroes, traps, projectiles, particles
// ============================================================
import {
  drawItem, drawTrap, circle, ellipse, poly, fillRR, rr, line, star, glow, text, hexA, OUT, TAU, clamp
} from './artcore.js';
import { drawCharacter } from './characters.js';
import { drawMonster } from './creatures.js';
import { VIEW_W, VIEW_H, GROUND_Y, getCharacter } from './data.js';
import { PLAYER_H, SLIDE_H } from './run-core.js';

const PLAYER_COL = ['#ffd166', '#7df3ff'];

export function installRenderFx(GameRun) {
  Object.assign(GameRun.prototype, {
    playerVisualState(p) {
      if (p.downed) return 'downed';
      if (this.state === 'winning') return 'win';
      if (p.hurtTimer > 0) return 'hurt';
      if (p.slideTimer > 0) return 'slide';
      if (p.abilityAnim > 0) return (p.charId === 'luna' || p.charId === 'nova') ? 'ability' : 'attack';
      if (!p.onGround) return p.vy < -30 ? 'jump' : 'fall';
      if (Math.abs(p.vx) > 25) return 'run';
      return 'idle';
    },

    drawActors(ctx, t) {
      const cam = this.camX;
      // ---------- monsters ----------
      for (const m of this.monsters) {
        if (m.x < cam - 140 || m.x > cam + VIEW_W + 140) continue;
        if (m.dead) {
          const a = clamp(m.deadTimer / 0.5, 0, 1);
          drawMonster(ctx, m.type, m.x, m.y, { facing: m.facing, state: 'stunned', t: m.animT, elite: m.elite, alpha: a, scale: 1 + (1 - a) * 0.25 });
          continue;
        }
        drawMonster(ctx, m.type, m.x, m.y, { facing: m.facing, state: m.state, t: m.animT, elite: m.elite, flash: m.flash });
        // HP bar when damaged / elite / boss minion
        if (m.hp < m.maxHp || m.elite || m.minion) {
          const bw = 38, bx = m.x - bw / 2, by = m.y - m.h * 1.08 - 18;
          fillRR(ctx, bx - 2, by - 2, bw + 4, 9, 4, 'rgba(20,12,45,0.72)');
          fillRR(ctx, bx, by, bw * clamp(m.hp / m.maxHp, 0, 1), 5, 2.5, m.hp / m.maxHp > 0.5 ? '#7dff9b' : '#ff9a7a');
        }
      }
      // ---------- traps ----------
      for (const tr of this.traps) {
        if (tr.gone) continue;
        if (tr.x < cam - 80 || tr.x > cam + VIEW_W + 80) continue;
        if (tr.exploded) continue;
        const armed = tr.landed && tr.armTimer <= 0;
        if (armed) {
          ctx.save();
          ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 6);
          ctx.beginPath(); ctx.ellipse(tr.x, tr.y - 12, tr.radius, tr.radius * 0.55, 0, 0, TAU); ctx.strokeStyle = '#7df3ff'; ctx.lineWidth = 3; ctx.setLineDash([8, 9]); ctx.stroke();
          ctx.restore();
        }
        drawTrap(ctx, tr.x, tr.y, t, armed, '#22c7c1', this.mastered);
      }
      // ---------- player shots ----------
      for (const s of (this.playerShots || [])) {
        const kind = s.kind || 'fireball';
        const col = kind === 'bomb' ? ['#ff5e3a', '#7a2a14', '#ffd166']
          : kind === 'arrow' ? ['#ffe27a', '#b8860b', '#fff6dc']
          : kind === 'spear' ? ['#cfd8e6', '#5a6a7a', '#ffffff']
          : ['#ff5e3a', '#7a2a14', '#ffb347'];
        glow(ctx, s.x, s.y, 22, col[2], 0.45);
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot || 0);
        if (kind === 'arrow') {
          // arrow shape
          ctx.beginPath(); ctx.moveTo(-s.r, 0); ctx.lineTo(s.r, 0); ctx.strokeStyle = col[0]; ctx.lineWidth = 3; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(s.r * 0.4, -s.r * 0.6); ctx.lineTo(s.r, 0); ctx.lineTo(s.r * 0.4, s.r * 0.6); ctx.strokeStyle = col[0]; ctx.lineWidth = 2.5; ctx.stroke();
        } else if (kind === 'spear') {
          ctx.beginPath(); ctx.moveTo(-s.r * 1.2, 0); ctx.lineTo(s.r * 1.2, 0); ctx.strokeStyle = col[0]; ctx.lineWidth = 4; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(s.r * 0.6, -s.r * 0.7); ctx.lineTo(s.r * 1.4, 0); ctx.lineTo(s.r * 0.6, s.r * 0.7); ctx.fillStyle = col[0]; ctx.fill();
        } else if (kind === 'bomb') {
          circle(ctx, 0, 0, s.r || 10, col[0], col[1], 2.4);
          circle(ctx, -2, -2, (s.r || 10) * 0.4, col[2]);
        } else {
          circle(ctx, 0, 0, s.r || 10, col[0], col[1], 2.4);
          circle(ctx, -2, -2, (s.r || 10) * 0.5, col[2]);
        }
        ctx.restore();
      }
      // ---------- star projectiles ----------
      for (const s of this.pProj) {
        glow(ctx, s.x, s.y, 30, '#ffe66d', 0.5);
        glow(ctx, s.x, s.y, 18, '#ff8bd0', 0.4);
        star(ctx, s.x, s.y, 13, 5.6, '#ffe66d', OUT, 2.6, 5, s.rot || 0);
        star(ctx, s.x, s.y, 7, 3, '#fffbe0', null, 0, 5, -(s.rot || 0));
      }
      // ---------- players ----------
      for (const p of this.players) {
        if (p.out) continue;
        const state = this.playerVisualState(p);
        const flicker = p.invuln > 0 && state !== 'win' && state !== 'downed' && p.invuln < 2.3;
        const alpha = flicker && Math.sin(t * 42) > 0 ? 0.55 : 1;
        if (p.shieldAura > 0) {
          const rad = this.mastered ? 128 : 108;
          ctx.save();
          glow(ctx, p.x, p.y - 34, rad, '#7df3ff', 0.10 + 0.04 * Math.sin(t * 5));
          ctx.beginPath(); ctx.ellipse(p.x, p.y - 28, rad, rad * 0.82, 0, 0, TAU);
          ctx.strokeStyle = 'rgba(125,243,255,0.42)'; ctx.lineWidth = 3; ctx.setLineDash([10, 13]); ctx.lineDashOffset = -t * 50; ctx.stroke();
          ctx.restore();
        }
        let glowColor = null;
        if (p.shieldCharges > 0 && p.shieldTimer > 0) glowColor = '#7df3ff';
        else if (p.charId === 'max' && p.abilityActive > 0) glowColor = '#ffd166';
        else if (p.charId === 'rocky' && p.smashDelay >= 0) glowColor = '#ff8a3d';
        if (p.reviveFlash > 0) glowColor = '#8ef0a1';
        drawCharacter(ctx, p.charId, p.x, p.y, state, p.animT, {
          facing: p.facing, glowColor, glowSize: 56, flash: p.hurtTimer > 0 ? 0.55 : 0, alpha,
          scale: p.growTimer > 0 ? 1.35 : 1
        });
        if (p.shieldCharges > 0 && p.shieldTimer > 0) {
          ctx.save();
          ctx.globalAlpha = 0.8;
          glow(ctx, p.x, p.y - 38, 58, '#7df3ff', 0.24);
          circle(ctx, p.x, p.y - 38, 45, 'rgba(125,243,255,0.08)', '#7df3ff', 3);
          ctx.beginPath(); ctx.arc(p.x, p.y - 38, 47, t * 2.2, t * 2.2 + 1.0); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke();
          ctx.restore();
        }
        if (p.charId === 'max' && p.abilityActive > 0) {
          for (let i = 0; i < 3; i++) {
            const yy = p.y - 22 - i * 18;
            line(ctx, p.x - p.facing * (30 + i * 12), yy, p.x - p.facing * (70 + i * 16), yy, 'rgba(255,246,200,0.6)', 3.4);
          }
        }
        if (p.charId === 'zippy' && p.abilityAnim > 0) {
          // little gadget sparkle
          star(ctx, p.x + p.facing * 22, p.y - 70, 6 + Math.sin(t * 20) * 2, 2.4, '#fff6a0');
        }
        // co-op label and status
        if (this.coop) {
          const col = PLAYER_COL[p.slot % 2];
          const ly = p.y - 118;
          const label = `P${p.slot + 1}`;
          fillRR(ctx, p.x - 18, ly - 11, 36, 22, 9, 'rgba(18,12,45,0.82)', col, 2.2);
          text(ctx, label, p.x, ly + 1, 12, col, { weight: 800 });
          if (p.downed) {
            const txt = `Pingsan ${Math.max(0, Math.ceil(p.downedTimer))}s • sentuh untuk bangkit`;
            text(ctx, txt, p.x, ly - 26, 12, '#ffd0d0', { stroke: 'rgba(20,12,45,0.9)', strokeW: 5, weight: 700 });
          }
        } else if (p.downed) {
          const txt = `Pingsan ${Math.max(0, Math.ceil(p.downedTimer))}s`;
          text(ctx, txt, p.x, p.y - 122, 15, '#ffd0d0', { stroke: 'rgba(20,12,45,0.9)', strokeW: 5 });
        }
        // ability-ready little sparkle
        if (p.abilityCd <= 0.01 && state === 'idle') {
          const tw = 0.5 + 0.5 * Math.sin(t * 5 + p.slot);
          star(ctx, p.x + 26 * (p.slot ? -1 : 1), p.y - 96 + Math.sin(t * 3) * 3, 4 + tw * 2.5, 1.6, hexA('#fff6a0', 0.65 + tw * 0.3));
        }
      }
      // ---------- enemy projectiles ----------
      for (const e of this.eProj) this.drawEProj(ctx, e, t);
      // ---------- fly coins ----------
      for (const c of this.flyCoins) {
        if (c.x < cam - 40 || c.x > cam + VIEW_W + 40) continue;
        glow(ctx, c.x, c.y, 18, '#ffd166', 0.32);
        drawItem(ctx, 'coin', c.x, c.y, 24, t, { phase: c.phase, bob: false, spin: true });
      }
      // ---------- particles ----------
      for (const q of this.particles) {
        if (q.x < cam - 70 || q.x > cam + VIEW_W + 70) continue;
        const a = clamp(q.life / q.maxLife, 0, 1) * (q.alpha ?? 1);
        ctx.save();
        ctx.globalAlpha = a;
        if (q.type === 'star') {
          star(ctx, q.x, q.y, q.size * 1.5, q.size * 0.62, q.color, null, 0, 5, q.rot);
        } else if (q.type === 'confetti') {
          ctx.translate(q.x, q.y); ctx.rotate(q.rot);
          fillRR(ctx, -q.size * 0.9, -q.size * 0.45, q.size * 1.8, q.size * 0.9, 2, q.color);
        } else if (q.type === 'bubble') {
          ctx.beginPath(); ctx.arc(q.x, q.y, q.size, 0, TAU);
          ctx.strokeStyle = q.color; ctx.lineWidth = 2.4; ctx.stroke();
          circle(ctx, q.x - q.size * 0.3, q.y - q.size * 0.3, Math.max(1, q.size * 0.22), 'rgba(255,255,255,0.7)');
        } else {
          circle(ctx, q.x, q.y, q.size * (0.5 + 0.5 * a), q.color);
        }
        ctx.restore();
      }
      // ---------- floating texts ----------
      for (const f of this.floatTexts) {
        const a = clamp((f.life - f.t) / 0.35, 0, 1);
        ctx.save(); ctx.globalAlpha = a;
        text(ctx, f.text, f.x, f.y, f.size, f.color, { stroke: 'rgba(20,12,45,0.9)', strokeW: Math.max(3, f.size * 0.22), weight: 800 });
        ctx.restore();
      }
    },

    drawEProj(ctx, e, t) {
      if (e.x < this.camX - 100 || e.x > this.camX + VIEW_W + 100) return;
      ctx.save();
      ctx.translate(e.x, e.y);
      if (e.groundWave) {
        const dir = e.vx >= 0 ? 1 : -1;
        glow(ctx, 0, 6, 46, '#ffe27a', 0.55);
        ctx.save(); ctx.scale(dir, 1);
        poly(ctx, [[-22, 16], [-14, -8], [0, -30], [18, -10], [26, 16], [10, 6], [0, 12], [-10, 4]], '#ffe27a', OUT, 3);
        poly(ctx, [[-8, 14], [-4, 0], [4, -12], [10, 2], [14, 14]], '#fffbe0');
        ctx.restore();
        // dust under wave
        ellipse(ctx, 0, 18, 26, 5, 'rgba(255,255,255,0.35)');
        ctx.restore();
        return;
      }
      const kind = e.kind || 'coconut';
      const r = e.r || 15;
      const cols = { fire: ['#ffb347', '#ff5e3a'], ice: ['#e9fbff', '#6cc8ff'], bubble: ['#d8fbff', '#48c7e8'], coconut: ['#d99a5e', '#7a4327'], rock: ['#e0b06c', '#8a5a32'], gold: ['#fff1a0', '#e0aa30'], shadow: ['#c59bff', '#5e2fa8'], shock: ['#ffe27a', '#ff9b4a'], fireball: ['#ffb347', '#ff5e3a'], ink: ['#b28cff', '#5e2fa8'] }[kind] || ['#ffb347', '#ff5e3a'];
      glow(ctx, 0, 0, r * 2.4, cols[0], 0.45);
      if (kind === 'bubble') {
        circle(ctx, 0, 0, r, 'rgba(170,240,255,0.32)', '#d8fbff', 3);
        ctx.beginPath(); ctx.arc(0, 0, r - 4, 1.15 * Math.PI, 1.65 * Math.PI); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke();
        circle(ctx, r * 0.3, r * 0.3, r * 0.16, 'rgba(255,255,255,0.55)');
      } else if (kind === 'ice') {
        ctx.rotate(e.rot || 0);
        poly(ctx, [[0, -r * 1.25], [r * 0.8, -r * 0.15], [r * 0.45, r * 1.1], [-r * 0.45, r * 1.1], [-r * 0.8, -r * 0.15]], cols[1], OUT, 3);
        poly(ctx, [[0, -r * 1.25], [r * 0.8, -r * 0.15], [0, r * 0.1], [-r * 0.8, -r * 0.15]], cols[0]);
        line(ctx, 0, -r, 0, r * 0.9, 'rgba(255,255,255,0.7)', 2.4);
      } else if (kind === 'fire' || kind === 'fireball') {
        const a = Math.atan2(e.vy, e.vx);
        ctx.save(); ctx.rotate(a);
        poly(ctx, [[-r * 0.8, 0], [-r * 2.6, -r * 0.7], [-r * 1.9, 0], [-r * 2.8, r * 0.6]], cols[1]);
        ctx.restore();
        circle(ctx, 0, 0, r, cols[1], OUT, 3);
        circle(ctx, -r * 0.12, -r * 0.15, r * 0.62, cols[0]);
        circle(ctx, -r * 0.3, -r * 0.35, r * 0.25, 'rgba(255,255,255,0.75)');
      } else if (kind === 'shadow') {
        circle(ctx, 0, 0, r, '#3b1e6e', OUT, 3);
        circle(ctx, 0, 0, r * 0.72, cols[0], OUT, 2);
        ctx.beginPath(); ctx.arc(0, 0, r * 1.25, t * 3, t * 3 + 2.2); ctx.strokeStyle = hexA(cols[0], 0.65); ctx.lineWidth = 3; ctx.stroke();
        circle(ctx, -r * 0.22, -r * 0.22, r * 0.2, '#ffffff');
      } else if (kind === 'coconut') {
        circle(ctx, 0, 0, r, cols[1], OUT, 3);
        circle(ctx, -r * 0.2, -r * 0.22, r * 0.62, cols[0]);
        line(ctx, -r * 0.35, -r * 0.1, r * 0.2, -r * 0.45, 'rgba(70,35,15,0.5)', 2.4);
        line(ctx, -r * 0.3, r * 0.2, r * 0.35, -r * 0.15, 'rgba(70,35,15,0.4)', 2.2);
        circle(ctx, -r * 0.25, -r * 0.35, r * 0.22, 'rgba(255,255,255,0.45)');
      } else if (kind === 'gold') {
        star(ctx, 0, 0, r * 1.15, r * 0.6, cols[1], OUT, 3, 6, (e.rot || 0) * 0.5);
        circle(ctx, 0, 0, r * 0.45, cols[0]);
        circle(ctx, -r * 0.15, -r * 0.15, r * 0.16, '#ffffff');
      } else if (kind === 'rock') {
        ctx.rotate((e.rot || 0) * 0.6);
        poly(ctx, [[-r, r * 0.5], [-r * 0.7, -r * 0.7], [r * 0.15, -r], [r, -r * 0.25], [r * 0.8, r * 0.75], [-r * 0.3, r]], cols[1], OUT, 3);
        poly(ctx, [[-r * 0.7, -r * 0.7], [r * 0.15, -r], [0, -r * 0.2], [-r * 0.55, -r * 0.1]], cols[0]);
        line(ctx, 0, -r * 0.2, r * 0.3, r * 0.5, 'rgba(70,40,20,0.45)', 2.4);
      } else {
        circle(ctx, 0, 0, r, cols[1], OUT, 3);
        circle(ctx, -r * 0.16, -r * 0.18, r * 0.58, cols[0]);
        circle(ctx, -r * 0.32, -r * 0.36, r * 0.2, 'rgba(255,255,255,0.75)');
      }
      ctx.restore();
    },

    drawFallingHazard(ctx, h, t) {
      ctx.save();
      ctx.translate(h.x, h.y);
      const r = h.r || 19;
      const kind = h.kind || 'rock';
      glow(ctx, 0, 0, r * 2.2, kind === 'ice' ? '#bfeaff' : kind === 'gold' ? '#ffe27a' : kind === 'fire' ? '#ff8b3d' : kind === 'shadow' ? '#b28cff' : '#ffd166', 0.4);
      if (kind === 'ice') {
        poly(ctx, [[0, -r * 1.5], [r * 0.75, r * 0.1], [r * 0.35, r * 1.25], [-r * 0.35, r * 1.25], [-r * 0.75, r * 0.1]], '#bfeaff', OUT, 3);
        poly(ctx, [[0, -r * 1.5], [r * 0.75, r * 0.1], [0, r * 0.2], [-r * 0.75, r * 0.1]], '#f2fcff');
        line(ctx, 0, -r, 0, r * 0.95, 'rgba(255,255,255,0.7)', 2.2);
      } else if (kind === 'gold') {
        star(ctx, 0, 0, r * 1.25, r * 0.7, '#ffcb47', OUT, 3.2, 6, t * 2);
        circle(ctx, 0, 0, r * 0.48, '#fff2a8', OUT, 2);
        star(ctx, 0, 0, r * 0.3, r * 0.13, '#ffffff');
      } else if (kind === 'fire') {
        circle(ctx, 0, 0, r, '#ff5e3a', OUT, 3);
        circle(ctx, -r * 0.1, -r * 0.12, r * 0.62, '#ffb347');
        poly(ctx, [[-r * 0.4, -r * 0.5], [-r * 0.5, -r * 1.7], [0, -r * 1.05], [r * 0.4, -r * 1.8], [r * 0.5, -r * 0.5]], '#ff8b3d', OUT, 2.4);
      } else if (kind === 'shadow') {
        circle(ctx, 0, 0, r, '#3b1e6e', OUT, 3);
        circle(ctx, 0, 0, r * 0.7, '#c59bff', OUT, 2.2);
        circle(ctx, -r * 0.2, -r * 0.2, r * 0.2, '#ffffff');
      } else if (kind === 'bubble') {
        circle(ctx, 0, 0, r, 'rgba(170,240,255,0.32)', '#d8fbff', 3);
        ctx.beginPath(); ctx.arc(0, 0, r - 4, 1.15 * Math.PI, 1.65 * Math.PI); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.6; ctx.stroke();
      } else if (kind === 'coconut') {
        circle(ctx, 0, 0, r, '#a8653b', OUT, 3); circle(ctx, -r * 0.2, -r * 0.22, r * 0.55, '#d99a5e'); line(ctx, -r * 0.3, -r * 0.1, r * 0.3, -r * 0.4, 'rgba(70,35,15,0.5)', 2.2);
      } else {
        ctx.rotate(t * 2);
        poly(ctx, [[-r, r * 0.45], [-r * 0.65, -r * 0.7], [r * 0.15, -r], [r, -r * 0.2], [r * 0.75, r * 0.75], [-r * 0.3, r]], '#a4743c', OUT, 3);
        poly(ctx, [[-r * 0.65, -r * 0.7], [r * 0.15, -r], [0, -r * 0.15], [-r * 0.5, -r * 0.05]], '#d6a25c');
      }
      ctx.restore();
    }
  });
}
