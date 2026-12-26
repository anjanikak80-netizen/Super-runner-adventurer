// ============================================================
// Art core - shared vector drawing helpers, items, props, animals
// Every visual in the game is drawn with Canvas 2D paths (no images).
// ============================================================
import { getItemInfo, RELICS, ANIMALS } from './data.js';

export const TAU = Math.PI * 2;
export const OUT = '#2b1a45';

export const COLORS = {
  ink: '#2b1a45', cream: '#fff6dc', gold: '#ffcb47', goldDark: '#e59a1f', goldLight: '#fff2a8',
  coral: '#ff6b5e', red: '#ef4b5b', green: '#52d17c', greenDark: '#1d8a5a', blue: '#4da8ff',
  cyan: '#64e6f5', purple: '#8c6bff', purpleDark: '#4c2c8f', pink: '#ff8bd0', white: '#ffffff',
  wood: '#a8653b', woodDark: '#6b3e24', stone: '#8d94b5', stoneDark: '#565c80'
};

// ---------- Basic shape helpers ----------
export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function fillShape(ctx, fill, stroke = null, lw = 3) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
}

export function fillRR(ctx, x, y, w, h, r, fill, stroke = null, lw = 3) {
  rr(ctx, x, y, w, h, r);
  fillShape(ctx, fill, stroke, lw);
}

export function circle(ctx, x, y, r, fill, stroke = null, lw = 3) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, TAU);
  fillShape(ctx, fill, stroke, lw);
}

export function ellipse(ctx, x, y, rx, ry, fill, stroke = null, lw = 3, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
  fillShape(ctx, fill, stroke, lw);
}

export function poly(ctx, pts, fill, stroke = null, lw = 3) {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
  fillShape(ctx, fill, stroke, lw);
}

export function line(ctx, x1, y1, x2, y2, color, lw = 3, cap = 'round') {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = cap;
  ctx.stroke();
}

export function starPath(ctx, x, y, outer, inner, points = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rot + (i * Math.PI) / points;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function star(ctx, x, y, outer, inner, fill, stroke = null, lw = 2, points = 5, rot = -Math.PI / 2) {
  starPath(ctx, x, y, outer, inner, points, rot);
  fillShape(ctx, fill, stroke, lw);
}

export function glow(ctx, x, y, r, color, alpha = 0.45) {
  if (r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hexA(color, alpha));
  g.addColorStop(0.45, hexA(color, alpha * 0.45));
  g.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

export function hexA(hex, alpha) {
  if (!hex) return `rgba(255,255,255,${alpha})`;
  if (hex.startsWith('rgb')) return hex;
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

export function lerp(a, b, t) { return a + (b - a) * t; }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function text(ctx, str, x, y, size, fill = COLORS.white, opts = {}) {
  ctx.save();
  ctx.font = `${opts.weight || 700} ${size}px ${opts.font || 'Fredoka, "Trebuchet MS", sans-serif'}`;
  ctx.textAlign = opts.align || 'center';
  ctx.textBaseline = opts.baseline || 'middle';
  if (opts.stroke) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = opts.stroke;
    ctx.lineWidth = opts.strokeW || Math.max(2, size * 0.16);
    ctx.strokeText(str, x, y);
  }
  if (opts.shadow) {
    ctx.fillStyle = opts.shadow;
    ctx.fillText(str, x + (opts.sx || 0), y + (opts.sy || 3));
  }
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// ---------- Puzzle symbols ----------
export function drawSymbol(ctx, symbol, x, y, r, color = '#fff6dc', opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (opts.glow) { glow(ctx, 0, 0, r * 1.9, color, 0.4); ctx.fillStyle = color; ctx.strokeStyle = color; }
  switch (symbol) {
    case 'moon': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0.35 * Math.PI, 1.65 * Math.PI, false);
      ctx.quadraticCurveTo(-r * 0.1, 0, Math.cos(0.35 * Math.PI) * r * 0.82, Math.sin(0.35 * Math.PI) * r * 0.82);
      ctx.fill();
      star(ctx, r * 0.42, -r * 0.3, r * 0.2, r * 0.08, color);
      break;
    }
    case 'star':
      star(ctx, 0, 0, r * 0.95, r * 0.42, color);
      break;
    case 'sun':
      circle(ctx, 0, 0, r * 0.48, color);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68);
        ctx.lineTo(Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.0);
        ctx.stroke();
      }
      break;
    case 'leaf': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, r * 0.5);
      ctx.quadraticCurveTo(-r * 0.5, -r * 0.95, r * 0.8, -r * 0.65);
      ctx.quadraticCurveTo(r * 0.45, r * 0.7, -r * 0.8, r * 0.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,20,60,0.55)';
      ctx.lineWidth = Math.max(1.5, r * 0.1);
      ctx.beginPath(); ctx.moveTo(-r * 0.62, r * 0.38); ctx.lineTo(r * 0.45, -r * 0.38); ctx.stroke();
      break;
    }
    case 'eye': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, 0);
      ctx.quadraticCurveTo(0, -r * 0.9, r * 0.95, 0);
      ctx.quadraticCurveTo(0, r * 0.9, -r * 0.95, 0);
      ctx.fill();
      circle(ctx, 0, 0, r * 0.38, '#2b1a45');
      circle(ctx, r * 0.14, -r * 0.14, r * 0.13, '#ffffff');
      break;
    }
    case 'wave':
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        const yo = k === 0 ? -r * 0.28 : r * 0.36;
        ctx.moveTo(-r * 0.95, yo);
        for (let i = 0; i <= 12; i++) {
          const px = -r * 0.95 + (i / 12) * r * 1.9;
          const py = yo + Math.sin(i * 1.25) * r * 0.28;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      break;
    default:
      circle(ctx, 0, 0, r * 0.6, color);
  }
  ctx.restore();
}

// ---------- Item icons ----------
const RELIC_GEMS = ['#7dff9b', '#ffd166', '#9be7ff', '#ff925e', '#ff8ad8', '#c29bff', '#ffe97a'];

export function drawItem(ctx, id, x, y, size = 32, t = 0, opts = {}) {
  const info = getItemInfo(id);
  const bob = opts.bob === false ? 0 : Math.sin(t * 3.2 + (opts.phase || 0)) * size * 0.12;
  ctx.save();
  ctx.translate(x, y + bob);
  if (opts.rot) ctx.rotate(opts.rot);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const s = size / 32;
  if (opts.scale !== undefined) ctx.scale(s * opts.scale, s * opts.scale); else ctx.scale(s, s);
  if (opts.glow === true) glow(ctx, 0, 0, 34, info.relic ? '#ffd166' : itemGlowColor(info.icon), 0.4);
  switch (info.icon) {
    case 'coin': drawCoin(ctx, t, opts.phase || 0, opts.spin === false); break;
    case 'gem': drawGem(ctx, t); break;
    case 'key': drawKey(ctx, t); break;
    case 'map': drawMapIcon(ctx); break;
    case 'potion': drawPotion(ctx, t); break;
    case 'shield': drawShieldIcon(ctx, t); break;
    case 'boots': drawBootsIcon(ctx, t); break;
    case 'jump': drawJumpIcon(ctx, t); break;
    case 'heart': drawHeartIcon(ctx, t); break;
    case 'compass': drawCompassIcon(ctx, t); break;
    case 'hammer': drawHammerIcon(ctx, t); break;
    case 'mystery': drawMysteryIcon(ctx, t); break;
    case 'relic': drawRelicIcon(ctx, id, t); break;
    default: drawCoin(ctx, t, 0, opts.spin === false);
  }
  ctx.restore();
}

function itemGlowColor(icon) {
  return { coin: '#ffd166', gem: '#7de8ff', key: '#ffd166', map: '#ffe6ae', potion: '#ff8bd0', shield: '#7fd8ff', boots: '#ff9d6b', jump: '#8ef0a1', heart: '#ff7a8a', compass: '#ffd166', hammer: '#c7d0e8', mystery: '#c59bff', relic: '#ffd166' }[icon] || '#ffe9a8';
}

function drawCoin(ctx, t, phase = 0, noSpin = false) {
  const spin = noSpin ? 1 : 0.28 + 0.72 * Math.abs(Math.cos(t * 3.5 + phase));
  ctx.save();
  ctx.scale(spin, 1);
  const g = ctx.createLinearGradient(-14, -14, 14, 14);
  g.addColorStop(0, '#fff3a0'); g.addColorStop(0.5, '#ffcb47'); g.addColorStop(1, '#e08a1e');
  circle(ctx, 0, 0, 14, g, '#7a4614', 2.5);
  circle(ctx, 0, 0, 10, null, '#b86b1a', 2);
  star(ctx, 0, 0, 6.5, 2.9, '#fff6c8', '#c47a1f', 1.3);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-7, -7, 3.4, 1.8, -0.6, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawGem(ctx, t) {
  const g = ctx.createLinearGradient(-13, -14, 13, 14);
  g.addColorStop(0, '#d9fbff'); g.addColorStop(0.45, '#5fe0ff'); g.addColorStop(1, '#8b6bff');
  ctx.save();
  ctx.rotate(Math.sin(t * 1.5) * 0.08);
  poly(ctx, [[0, -15], [12, -5], [8, 12], [0, 15], [-8, 12], [-12, -5]], g, '#26306b', 2.6);
  poly(ctx, [[0, -15], [12, -5], [0, -1], [-12, -5]], 'rgba(255,255,255,0.42)');
  poly(ctx, [[0, -1], [12, -5], [8, 12], [0, 15]], 'rgba(80,60,200,0.22)');
  line(ctx, -12, -5, 0, -1, 'rgba(255,255,255,0.6)', 1.6);
  line(ctx, 0, -1, 0, 15, 'rgba(255,255,255,0.35)', 1.4);
  poly(ctx, [[-6, -10], [-8.5, -6], [-2, -5]], 'rgba(255,255,255,0.75)');
  ctx.restore();
  const tw = 0.5 + 0.5 * Math.sin(t * 5);
  star(ctx, 12, -13, 4 + tw * 2, 1.4, '#ffffff');
}

function drawKey(ctx, t) {
  ctx.save();
  ctx.rotate(-0.55 + Math.sin(t * 2) * 0.08);
  const g = ctx.createLinearGradient(-12, -15, 12, 15);
  g.addColorStop(0, '#fff2a0'); g.addColorStop(1, '#e59a1f');
  circle(ctx, -7, -9, 7, null, '#7a4614', 6);
  circle(ctx, -7, -9, 7, null, g, 3.2);
  fillRR(ctx, -9, -6, 6, 23, 3, g, '#7a4614', 2.2);
  fillRR(ctx, -3, 9, 11, 4.5, 2, g, '#7a4614', 2);
  fillRR(ctx, -3, 2, 8, 4.5, 2, g, '#7a4614', 2);
  circle(ctx, -7, -9, 2, '#7a4614');
  ctx.restore();
}

function drawMapIcon(ctx) {
  ctx.save();
  ctx.rotate(-0.1);
  fillRR(ctx, -14, -12, 28, 24, 4, '#f7dfae', '#7a4a2a', 2.4);
  fillRR(ctx, -14, -12, 5, 24, 2.5, '#d9b77c', '#7a4a2a', 1.8);
  fillRR(ctx, 9, -12, 5, 24, 2.5, '#d9b77c', '#7a4a2a', 1.8);
  ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(-7, 6); ctx.quadraticCurveTo(0, -5, 5, 2); ctx.strokeStyle = '#c2672d'; ctx.lineWidth = 2; ctx.stroke();
  ctx.setLineDash([]);
  line(ctx, 4, -7, 9, -2, '#e04f4f', 2.8); line(ctx, 9, -7, 4, -2, '#e04f4f', 2.8);
  ctx.restore();
}

function drawPotion(ctx, t) {
  ctx.save();
  ctx.rotate(Math.sin(t * 2.2) * 0.07);
  fillRR(ctx, -4.5, -16, 9, 8, 2, '#cfe9ff', '#27305e', 2.2);
  fillRR(ctx, -6, -18, 12, 4.5, 2.2, '#b46b3a', '#5d321c', 2);
  const g = ctx.createLinearGradient(-11, -8, 11, 14);
  g.addColorStop(0, '#ffb0e5'); g.addColorStop(1, '#a34bff');
  ctx.beginPath(); ctx.arc(0, 3, 12, 0, TAU); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#27305e'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 3, 9.2, 0, TAU); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(0, -1, 11, 4, 0, 0, TAU); ctx.fill();
  ctx.restore();
  circle(ctx, 4, 6, 2, 'rgba(255,255,255,0.65)');
  circle(ctx, -4, 0, 1.4, 'rgba(255,255,255,0.6)');
  star(ctx, 9, -11, 3.5, 1.4, '#fff7c2');
  ctx.restore();
}

function drawShieldIcon(ctx, t) {
  ctx.save();
  ctx.rotate(Math.sin(t * 2) * 0.05);
  const g = ctx.createLinearGradient(-12, -14, 12, 14);
  g.addColorStop(0, '#a8f0ff'); g.addColorStop(0.55, '#4da8ff'); g.addColorStop(1, '#5451d6');
  ctx.beginPath();
  ctx.moveTo(0, -15); ctx.quadraticCurveTo(8, -12, 13, -10); ctx.quadraticCurveTo(13, 6, 0, 15); ctx.quadraticCurveTo(-13, 6, -13, -10); ctx.quadraticCurveTo(-8, -12, 0, -15);
  ctx.closePath(); fillShape(ctx, g, '#20275c', 2.6);
  star(ctx, 0, -1, 6.5, 2.8, '#fff3a2', '#a86c1e', 1.2);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-5, -7, 2.5, 4.5, 0.35, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawBootsIcon(ctx, t) {
  ctx.save();
  ctx.translate(0, Math.sin(t * 4) * 1);
  const g = ctx.createLinearGradient(-12, -12, 10, 12);
  g.addColorStop(0, '#ffb45e'); g.addColorStop(1, '#ef4b5b');
  ctx.beginPath();
  ctx.moveTo(-10, -12); ctx.lineTo(2, -12); ctx.lineTo(2, 0); ctx.quadraticCurveTo(14, 1, 14, 9); ctx.quadraticCurveTo(14, 13, 9, 13); ctx.lineTo(-8, 13); ctx.quadraticCurveTo(-12, 13, -12, 8); ctx.closePath();
  fillShape(ctx, g, '#4d1e2a', 2.6);
  fillRR(ctx, -11, 8, 25, 5, 2.5, '#fff2c8', '#4d1e2a', 2);
  line(ctx, -6, -9, -6, 1, '#ffe7a8', 2.2);
  poly(ctx, [[-13, -3], [-19, -8], [-15, -1], [-20, 0], [-12, 4]], '#fff6dc', '#4d1e2a', 1.8);
  ctx.restore();
}

function drawJumpIcon(ctx, t) {
  ctx.save();
  ctx.translate(0, Math.sin(t * 3) * 1.2);
  const g = ctx.createLinearGradient(0, -15, 0, 15);
  g.addColorStop(0, '#b6ffb0'); g.addColorStop(1, '#1fb97b');
  ctx.beginPath();
  ctx.moveTo(0, -15); ctx.quadraticCurveTo(6, -8, 11, -2); ctx.lineTo(4, -2); ctx.lineTo(4, 10); ctx.lineTo(-4, 10); ctx.lineTo(-4, -2); ctx.lineTo(-11, -2); ctx.quadraticCurveTo(-6, -8, 0, -15); ctx.closePath();
  fillShape(ctx, g, '#14543b', 2.5);
  line(ctx, -10, 14, 10, 14, '#fff2c8', 3.5);
  star(ctx, -12, -10, 3.2, 1.3, '#fff6a8');
  ctx.restore();
}

function drawHeartIcon(ctx, t) {
  ctx.save();
  const sc = 1 + Math.sin(t * 4) * 0.04;
  ctx.scale(sc, sc);
  const g = ctx.createLinearGradient(-12, -12, 10, 12);
  g.addColorStop(0, '#ff9aa8'); g.addColorStop(0.5, '#ff556d'); g.addColorStop(1, '#d92c52');
  ctx.beginPath();
  ctx.moveTo(0, 13); ctx.bezierCurveTo(-18, 2, -15, -12, -6, -12); ctx.bezierCurveTo(-2, -12, 0, -8, 0, -6);
  ctx.bezierCurveTo(0, -8, 2, -12, 6, -12); ctx.bezierCurveTo(15, -12, 18, 2, 0, 13); ctx.closePath();
  fillShape(ctx, g, '#671d35', 2.6);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.ellipse(-6, -5, 3.2, 2.2, -0.5, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawCompassIcon(ctx, t) {
  ctx.save();
  ctx.rotate(Math.sin(t * 1.6) * 0.12);
  const g = ctx.createLinearGradient(-14, -14, 14, 14);
  g.addColorStop(0, '#fff2a0'); g.addColorStop(1, '#d88a22');
  circle(ctx, 0, 0, 15, g, '#6d4418', 2.6);
  circle(ctx, 0, 0, 10.5, '#e9fbff', '#27305e', 2);
  star(ctx, 0, -11.5, 2.8, 1.2, '#ffd166');
  poly(ctx, [[0, -8.5], [3, 0], [0, 2.6], [-3, 0]], '#ff5a5a', '#5d1f2a', 1.3);
  poly(ctx, [[0, 8.5], [3, 0], [0, -2.6], [-3, 0]], '#ffffff', '#27305e', 1.3);
  circle(ctx, 0, 0, 1.8, '#ffd166', '#6d4418', 1.2);
  ctx.restore();
}

function drawHammerIcon(ctx, t) {
  ctx.save();
  ctx.rotate(-0.6 + Math.sin(t * 2) * 0.05);
  fillRR(ctx, -2.6, -2, 5.2, 19, 2.5, '#b46b3a', '#4d2b17', 2.2);
  const g = ctx.createLinearGradient(-12, -14, 10, 0);
  g.addColorStop(0, '#eef3ff'); g.addColorStop(0.55, '#aebde0'); g.addColorStop(1, '#7b8bb8');
  fillRR(ctx, -13, -14, 26, 13, 4.5, g, '#252b57', 2.6);
  fillRR(ctx, -15, -12, 5, 9, 2, '#ffcb47', '#6d4418', 1.8);
  fillRR(ctx, 10, -12, 5, 9, 2, '#ffcb47', '#6d4418', 1.8);
  star(ctx, 0, -7.5, 4, 1.7, '#fff3a2', '#8d5c22', 1);
  ctx.restore();
}

function drawMysteryIcon(ctx, t) {
  ctx.save();
  ctx.translate(0, Math.sin(t * 3) * 1.2);
  if (t) glow(ctx, 0, 0, 25, '#c59bff', 0.35);
  fillRR(ctx, -13, -6, 26, 20, 4.5, '#7c4ee0', '#2b1957', 2.6);
  fillRR(ctx, -15, -12, 30, 10, 4, '#b388ff', '#2b1957', 2.6);
  fillRR(ctx, -3, -12, 6, 26, 1.5, '#ffd166', '#6d4418', 1.6);
  circle(ctx, 0, -1, 4.5, '#ffd166', '#6d4418', 1.8);
  star(ctx, 9, -16, 3.2, 1.3, '#ffe97a');
  text(ctx, '?', 0, 10, 10, '#fff6dc', { stroke: '#2b1957', strokeW: 2.5 });
  ctx.restore();
}

function drawRelicIcon(ctx, id, t) {
  const world = RELICS[id] ? RELICS[id].world : 0;
  const gem = RELIC_GEMS[world % RELIC_GEMS.length];
  ctx.save();
  ctx.rotate(Math.sin(t * 1.6) * 0.05);
  glow(ctx, 0, 0, 26, gem, 0.35);
  // Golden pedestal idol
  fillRR(ctx, -10, 8, 20, 7, 3, '#e59a1f', '#6d4418', 2.2);
  fillRR(ctx, -7, 2, 14, 8, 3, '#ffcb47', '#6d4418', 2.2);
  ctx.beginPath();
  ctx.moveTo(-10, 2); ctx.quadraticCurveTo(-13, -12, 0, -15); ctx.quadraticCurveTo(13, -12, 10, 2); ctx.closePath();
  fillShape(ctx, '#ffd166', '#6d4418', 2.4);
  poly(ctx, [[0, -11], [6, -4], [0, 3], [-6, -4]], gem, '#3b2a5e', 1.8);
  poly(ctx, [[0, -11], [3, -5], [0, -2], [-3, -5]], 'rgba(255,255,255,0.55)');
  for (let i = 0; i < 2; i++) {
    line(ctx, -10 + i * 20, -5, -14 + i * 28, -10, '#ffcb47', 3);
  }
  ctx.restore();
  const tw = 0.5 + 0.5 * Math.sin(t * 4.5);
  star(ctx, 11, -14, 3.5 + tw * 2, 1.4, '#fffbe0');
}

// ---------- Collectible props ----------
export function drawChest(ctx, x, y, size = 80, open = 0, t = 0, opts = {}) {
  const s = size / 80;
  const big = opts.big;
  ctx.save();
  ctx.translate(x, y + (opts.bob ? Math.sin(t * 2.2) * 3 : 0));
  ctx.scale(s, s);
  // ground shadow
  ellipse(ctx, 0, 0, 38, 9, 'rgba(25,14,45,0.3)');
  if (open > 0.05 || big) glow(ctx, 0, -46, 70 + open * 20, '#ffd166', 0.28 + open * 0.3);
  const wood = ctx.createLinearGradient(0, -50, 0, 0);
  wood.addColorStop(0, big ? '#ffcf5e' : '#b86c3f'); wood.addColorStop(1, big ? '#d98a25' : '#7a4327');
  const woodDark = big ? '#7a3f14' : '#4b2817';
  // back interior (visible when open)
  fillRR(ctx, -33, -50, 66, 18, 7, '#3c2115', woodDark, 3.2);
  if (open > 0.05) {
    const g = ctx.createLinearGradient(0, -64, 0, -30);
    g.addColorStop(0, hexA('#fff6a0', open)); g.addColorStop(1, 'rgba(255,214,90,0)');
    ctx.fillStyle = g; ctx.fillRect(-30, -72, 60, 44);
  }
  // base
  fillRR(ctx, -34, -36, 68, 36, 8, wood, woodDark, 3.2);
  // straps
  fillRR(ctx, -24, -36, 7, 36, 2, big ? '#fff1a8' : '#ffcb47', '#6d4418', 2);
  fillRR(ctx, 17, -36, 7, 36, 2, big ? '#fff1a8' : '#ffcb47', '#6d4418', 2);
  // lid group
  ctx.save();
  ctx.translate(0, -36 - open * 20);
  ctx.rotate(-open * 0.28);
  const lid = ctx.createLinearGradient(0, -28, 0, 0);
  lid.addColorStop(0, big ? '#fff1a8' : '#d1844e'); lid.addColorStop(1, big ? '#ffcb47' : '#a55a34');
  ctx.beginPath();
  ctx.moveTo(-34, -8); ctx.lineTo(-34, -10); ctx.quadraticCurveTo(-34, -28, -12, -28); ctx.lineTo(12, -28); ctx.quadraticCurveTo(34, -28, 34, -10); ctx.lineTo(34, -8); ctx.closePath();
  fillShape(ctx, lid, woodDark, 3.2);
  fillRR(ctx, -27, -27, 7, 20, 2, big ? '#fff6c8' : '#ffcb47', '#6d4418', 2);
  fillRR(ctx, 20, -27, 7, 20, 2, big ? '#fff6c8' : '#ffcb47', '#6d4418', 2);
  if (!big) {
    ctx.beginPath(); ctx.moveTo(-34, -9); ctx.quadraticCurveTo(0, -15, 34, -9); ctx.lineTo(34, -6); ctx.quadraticCurveTo(0, -12, -34, -6); ctx.closePath();
    fillShape(ctx, '#ffcb47', '#6d4418', 2);
  }
  // lock
  if (open < 0.5) {
    fillRR(ctx, -8, -12, 16, 16, 4, big ? '#fff6c8' : '#ffd166', '#6d4418', 2.4);
    circle(ctx, 0, -4, 2.6, '#6d4418');
    fillRR(ctx, -1.3, -4, 2.6, 5.5, 1.2, '#6d4418');
  }
  ctx.restore();
  // front trim
  fillRR(ctx, -36, -9, 72, 7, 3, big ? '#ffe27a' : '#ffcb47', '#6d4418', 2.2);
  if (big) {
    for (let i = 0; i < 3; i++) {
      circle(ctx, -20 + i * 20, -20, 4.2, ['#7df3ff', '#ff8bd0', '#a8ff9b'][i], '#4b2817', 1.8);
    }
    circle(ctx, 0, -31, 8, '#ff5e6c', '#5d1f2a', 2.4);
    circle(ctx, -2.4, -33.5, 2.4, 'rgba(255,255,255,0.65)');
  }
  // sparkles when opening
  if (open > 0.15) {
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + t * 1.5;
      star(ctx, Math.cos(a) * (26 + i * 5), -40 - Math.abs(Math.sin(t * 2.4 + i)) * 26, 4 + (i % 2), 1.6, '#fff6b0');
    }
  }
  ctx.restore();
}

export function drawSwitch(ctx, x, y, symbol, on, t, color = '#ffd166') {
  ctx.save();
  ctx.translate(x, y);
  ellipse(ctx, 0, 0, 32, 7, 'rgba(20,12,40,0.28)');
  // pedestal
  ctx.beginPath();
  ctx.moveTo(-28, 0); ctx.lineTo(-21, -26); ctx.lineTo(21, -26); ctx.lineTo(28, 0); ctx.closePath();
  fillShape(ctx, on ? '#5b6c9b' : '#656a8e', OUT, 3);
  fillRR(ctx, -24, -32, 48, 10, 4, on ? '#9eb8e8' : '#8a90b3', OUT, 2.6);
  // rune plate
  fillRR(ctx, -16, -21, 32, 13, 4, 'rgba(20,14,45,0.35)');
  if (on) {
    glow(ctx, 0, -56, 52, color, 0.55 + Math.sin(t * 5) * 0.12);
    ctx.beginPath(); ctx.arc(0, -58, 24, 0, TAU); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.stroke();
    circle(ctx, 0, -58, 18, 'rgba(255,255,255,0.22)', '#ffffff55', 1.5);
    drawSymbol(ctx, symbol, 0, -58, 12, '#3a225e');
    for (let i = 0; i < 3; i++) {
      const a = t * 2.4 + i * 2.1;
      star(ctx, Math.cos(a) * 32, -58 + Math.sin(a) * 20, 3.4, 1.4, '#fffbe0');
    }
  } else {
    circle(ctx, 0, -58, 23, '#474d74', OUT, 3.2);
    circle(ctx, 0, -58, 18, '#5f6591', null);
    drawSymbol(ctx, symbol, 0, -58, 12, '#c4c8e4');
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.ellipse(-7, -66, 5, 3, -0.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function drawTablet(ctx, x, y, order, t, worldIdx = 0, mode = 'sequence') {
  const colors = ['#fff6dc', '#ffe9b8', '#e9fbff', '#fff0d1', '#d8fbff', '#efe4ff', '#fff1b8'];
  const n = order.length;
  const wide = n >= 3 ? 86 : 74;
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.8) * 2);
  // chains / stand
  line(ctx, -wide * 0.68, -38, -wide * 0.68, -72, '#6b4a2b', 4);
  line(ctx, wide * 0.68, -38, wide * 0.68, -72, '#6b4a2b', 4);
  fillRR(ctx, -wide, -38, wide * 2, 66, 14, '#3d2a57', OUT, 4);
  fillRR(ctx, -wide + 6, -32, wide * 2 - 12, 54, 10, '#6a4b8a', '#9b82c1', 2.5);
  const label = mode === 'keyswitches' ? '2 SAKLAR + KUNCI' : mode === 'dual' || mode === 'arcade' ? 'AKTIFKAN KEDUA SIMBOL' : 'URUTAN SIMBOL';
  text(ctx, label, 0, -24, 10.5, '#ffe9a8', { weight: 800 });
  const spacing = n >= 3 ? 42 : 50;
  for (let i = 0; i < n; i++) {
    const sx = (i - (n - 1) / 2) * spacing;
    const pulse = 0.5 + 0.5 * Math.sin(t * 4 + i);
    circle(ctx, sx, 6, 17, 'rgba(25,14,45,0.55)', '#ffd166', 2.4);
    drawSymbol(ctx, order[i], sx, 6, 10, colors[worldIdx % colors.length], { glow: true });
    if (mode === 'sequence' && i < n - 1) {
      poly(ctx, [[sx + 21, 1], [sx + 27, 6], [sx + 21, 11]], hexA('#ffd166', 0.6 + pulse * 0.4));
    }
    if (mode !== 'sequence' && i < n - 1) {
      // plus sign between the two required symbols
      line(ctx, spacing / 2, 0, spacing / 2, 12, '#ffe9a8', 3); line(ctx, spacing / 2 - 6, 6, spacing / 2 + 6, 6, '#ffe9a8', 3);
    }
  }
  if (mode === 'keyswitches') {
    drawItem(ctx, 'key', 0, 6, 24, 0, { bob: false, spin: false, alpha: 0 });
  }
  ctx.restore();
}

export function drawDoor(ctx, cx, bottomY, w, h, opts = {}) {
  const theme = opts.theme || 'jungle';
  const open = opts.open;
  const palettes = {
    jungle: ['#6d5a44', '#9a8462', '#ffd166'], desert: ['#b58545', '#e0b568', '#fff0a2'],
    ice: ['#7aa8cf', '#bfe6ff', '#e9fbff'], dragon: ['#4a2c3c', '#7b4a4b', '#ff9b54'],
    sea: ['#266994', '#5fc2d9', '#d8fbff'], castle: ['#3a2f66', '#6d5ca3', '#d3b8ff'],
    temple: ['#7b5a3e', '#c39a62', '#ffe27a']
  };
  const pal = palettes[theme] || palettes.jungle;
  ctx.save();
  ctx.translate(cx, bottomY);
  // frame pillars
  fillRR(ctx, -w / 2 - 18, -h - 24, 28, h + 24, 8, pal[0], OUT, 4);
  fillRR(ctx, w / 2 - 10, -h - 24, 28, h + 24, 8, pal[0], OUT, 4);
  // arch top
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 24, -h + 10);
  ctx.quadraticCurveTo(-w / 2 - 24, -h - 34, 0, -h - 40);
  ctx.quadraticCurveTo(w / 2 + 24, -h - 34, w / 2 + 24, -h + 10);
  ctx.lineTo(w / 2 + 6, -h + 10); ctx.quadraticCurveTo(w / 2 + 4, -h - 14, 0, -h - 18);
  ctx.quadraticCurveTo(-w / 2 - 4, -h - 14, -w / 2 - 6, -h + 10); ctx.closePath();
  fillShape(ctx, pal[1], OUT, 4);
  // gem on arch
  const gemCol = pal[2];
  glow(ctx, 0, -h - 18, 28, gemCol, open ? 0.65 : 0.3);
  circle(ctx, 0, -h - 18, 10, open ? '#b6ffcf' : gemCol, OUT, 2.6);
  circle(ctx, -3, -21, 3, 'rgba(255,255,255,0.6)');
  // inside opening
  fillRR(ctx, -w / 2, -h, w, h, 3, open ? 'rgba(12,8,35,0.55)' : '#1f1738', OUT, 2.5);
  if (!open) {
    const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    g.addColorStop(0, pal[0]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[0]);
    fillRR(ctx, -w / 2 + 4, -h + 4, w - 8, h - 4, 2, g, OUT, 2.4);
    // planks / carvings
    for (let i = 1; i < 3; i++) {
      line(ctx, -w / 2 + 6 + ((w - 12) / 3) * i, -h + 10, -w / 2 + 6 + ((w - 12) / 3) * i, -8, 'rgba(25,14,45,0.3)', 2.4);
    }
    fillRR(ctx, -w / 2 + 8, -h * 0.72, w - 16, 12, 4, hexA(pal[2], 0.85), OUT, 2);
    fillRR(ctx, -w / 2 + 8, -h * 0.3, w - 16, 12, 4, hexA(pal[2], 0.85), OUT, 2);
    // lock
    const lc = opts.locked === false ? '#b6ffcf' : '#ffd166';
    glow(ctx, 0, -h * 0.5, 34, lc, 0.4 + Math.sin(opts.t || 0) * 0.08);
    circle(ctx, 0, -h * 0.5, 19, '#3d2a57', OUT, 3.2);
    circle(ctx, 0, -h * 0.5, 14, lc, OUT, 2.4);
    if (opts.icons && opts.icons.length) {
      // dual key + rune icons shown on lock
      drawSymbol(ctx, opts.icons[0], 0, -h * 0.5, 8, '#3d2a57');
    } else {
      circle(ctx, 0, -h * 0.5 - 2, 4, '#3d2a57');
      fillRR(ctx, -2, -h * 0.5 - 2, 4, 9, 1.6, '#3d2a57');
    }
    if (opts.showKey) {
      drawItem(ctx, 'key', 0, -h * 0.5 - 34, 26, 0, { bob: false, spin: false });
    }
    // glow slit when unlocked but not opened yet
    if (opts.locked === false) {
      for (let i = 0; i < 6; i++) {
        star(ctx, -w / 2 + 10 + Math.random() * (w - 20), -h + 20 + Math.random() * (h - 40), 3.5, 1.5, '#fff6b0');
      }
    }
  } else {
    // opened: magical light inside
    const g = ctx.createLinearGradient(0, -h, 0, 0);
    g.addColorStop(0, hexA(pal[2], 0.45)); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-w / 2 + 4, -h + 4, w - 8, h - 4);
    for (let i = 0; i < 4; i++) {
      const yy = -h + 20 + ((opts.t || 0) * 38 + i * 37) % (h - 40);
      star(ctx, -w / 4 + (i % 2) * w / 2, yy, 4, 1.7, '#fff6c8');
    }
  }
  // base blocks
  fillRR(ctx, -w / 2 - 24, -12, w + 48, 14, 5, pal[1], OUT, 3.2);
  ctx.restore();
}

export function drawPortal(ctx, x, y, t, active = true, accent = '#7df3ff') {
  ctx.save();
  ctx.translate(x, y);
  ellipse(ctx, 0, 0, 62, 12, 'rgba(20,12,40,0.3)');
  // platform
  fillRR(ctx, -58, -14, 116, 16, 7, '#6b5b8c', OUT, 3.4);
  fillRR(ctx, -48, -22, 96, 10, 5, '#9d8bc4', OUT, 2.6);
  // arch
  ctx.lineCap = 'round';
  const stone = active ? '#8b6fd6' : '#6d6a86';
  ctx.beginPath(); ctx.arc(0, -30, 54, Math.PI, 0, false); ctx.strokeStyle = OUT; ctx.lineWidth = 20; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -30, 54, Math.PI, 0, false); ctx.strokeStyle = stone; ctx.lineWidth = 13; ctx.stroke();
  // runes on arch
  for (let i = 0; i < 5; i++) {
    const a = Math.PI + (i / 4) * Math.PI;
    circle(ctx, Math.cos(a) * 54, -30 + Math.sin(a) * 54, 5, active ? '#fff2a8' : '#484562', OUT, 1.8);
  }
  // swirl
  ctx.save();
  ctx.beginPath(); ctx.arc(0, -30, 47, Math.PI, 0, false); ctx.lineTo(47, -14); ctx.lineTo(-47, -14); ctx.closePath(); ctx.clip();
  const g = ctx.createLinearGradient(0, -84, 0, -14);
  if (active) { g.addColorStop(0, '#e9fdff'); g.addColorStop(0.4, accent); g.addColorStop(1, '#6a4be0'); }
  else { g.addColorStop(0, '#44405f'); g.addColorStop(1, '#29253f'); }
  ctx.fillStyle = g; ctx.fillRect(-50, -90, 100, 80);
  if (active) {
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const rr2 = 12 + i * 9;
      ctx.ellipse(Math.sin(t * 2.6 + i * 1.3) * 8, -46 + Math.cos(t * 2 + i) * 5, rr2, rr2 * 0.62, t * 1.6 + i, 0, TAU);
      ctx.strokeStyle = `rgba(255,255,255,${0.5 - i * 0.09})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const a = t * 2 + i * 1.1;
      star(ctx, Math.cos(a) * 32, -48 + Math.sin(a * 1.3) * 24, 4.5, 1.8, '#fffbd0');
    }
  } else {
    circle(ctx, 0, -48, 14, '#57536f', OUT, 2.8);
    fillRR(ctx, -4, -48, 8, 13, 2.5, '#26223b');
    ctx.beginPath(); ctx.arc(0, -52, 8, Math.PI, 0); ctx.strokeStyle = '#26223b'; ctx.lineWidth = 4; ctx.stroke();
  }
  ctx.restore();
  if (active) {
    glow(ctx, 0, -48, 85, accent, 0.4 + Math.sin(t * 4) * 0.08);
    text(ctx, 'KELUAR', 0, -104, 15, '#fff6dc', { stroke: OUT, strokeW: 5 });
    star(ctx, -57, -26, 6 + Math.sin(t * 5) * 1.5, 2.4, '#fff6b0');
    star(ctx, 57, -26, 6 + Math.cos(t * 5) * 1.5, 2.4, '#fff6b0');
  } else {
    text(ctx, 'TERKUNCI', 0, -104, 12, '#cfc8e8', { stroke: OUT, strokeW: 4 });
  }
  ctx.restore();
}

export function drawCheckpoint(ctx, x, y, active, t) {
  ctx.save();
  ctx.translate(x, y);
  ellipse(ctx, 0, 0, 20, 5, 'rgba(20,12,40,0.25)');
  if (active) glow(ctx, 0, -60, 60, '#8ef0a1', 0.35 + Math.sin(t * 3.5) * 0.08);
  fillRR(ctx, -3.5, -98, 7, 98, 3.5, active ? '#d9f7ff' : '#9b96b5', OUT, 2.8);
  circle(ctx, 0, -100, 7, active ? '#ffd166' : '#8d88a8', OUT, 2.6);
  // flag
  const wave = Math.sin(t * 5) * (active ? 6 : 1);
  ctx.beginPath();
  ctx.moveTo(3, -90);
  ctx.quadraticCurveTo(25, -94 + wave, 48, -82 + wave * 1.4);
  ctx.quadraticCurveTo(32, -72, 44, -58 + wave);
  ctx.quadraticCurveTo(24, -62 - wave, 3, -58);
  ctx.closePath();
  fillShape(ctx, active ? '#52d17c' : '#716c8c', OUT, 2.8);
  if (active) {
    star(ctx, 22, -76, 8, 3.4, '#fff6a0', '#8b5d1f', 1.4);
    star(ctx, -24, -70 + Math.sin(t * 4) * 4, 4, 1.6, '#fff6c8');
    star(ctx, 50, -42 + Math.cos(t * 4) * 4, 3.5, 1.4, '#fff6c8');
  } else {
    circle(ctx, 22, -75, 5, '#4e4a68');
  }
  ctx.restore();
}

export function drawTrap(ctx, x, y, t, armed = true, color = '#22c7c1', big = false) {
  ctx.save();
  ctx.translate(x, y);
  if (armed) glow(ctx, 0, -16, big ? 48 : 36, color, 0.35 + Math.sin(t * 6) * 0.12);
  ellipse(ctx, 0, 0, 22, 6, 'rgba(20,12,40,0.3)');
  circle(ctx, 0, -10, 15, '#59617f', OUT, 3);
  circle(ctx, 0, -14, 12, color, OUT, 2.4);
  circle(ctx, 0, -14, 6, '#e9fbff', OUT, 2);
  star(ctx, 0, -14, 4.5, 1.8, color, null, 1);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const px = Math.cos(a) * 18, py = -10 + Math.sin(a) * 11;
    fillRR(ctx, px - 2.2, py - 4, 4.4, 8, 2, '#ffd166', OUT, 1.6);
  }
  line(ctx, 8, -24, 14, -38, '#9ea8c7', 2.4);
  circle(ctx, 14, -39, 3.4, armed ? '#ff6b5e' : '#737a93', OUT, 1.6);
  ctx.restore();
}

export function drawBoulder(ctx, x, y, w, h, t = 0, opts = {}) {
  // x,y = center
  const theme = opts.theme || 'jungle';
  const hit = opts.hit || 0;
  const colors = { jungle: ['#9ea4a8', '#6d747c', '#78c96b'], desert: ['#ddb06a', '#a4763c', '#f5d38a'], ice: ['#cfeeff', '#7db7df', '#ffffff'], dragon: ['#6e4a4e', '#3d252c', '#ff8b42'], sea: ['#5d8aa8', '#345a77', '#f19db8'], castle: ['#756a9f', '#443b6b', '#c0a4ff'], temple: ['#c09a63', '#7d5a3a', '#ffe27a'] }[theme] || ['#9ea4a8', '#6d747c', '#78c96b'];
  ctx.save();
  ctx.translate(x + (hit > 0 ? Math.sin(t * 70) * 3 : 0), y + Math.sin(t * 2 + x * 0.01) * 1.5);
  ellipse(ctx, 0, h / 2, w * 0.45, 6, 'rgba(20,12,40,0.25)');
  ctx.beginPath();
  ctx.moveTo(-w * 0.46, h * 0.2); ctx.quadraticCurveTo(-w * 0.52, -h * 0.24, -w * 0.18, -h * 0.44);
  ctx.quadraticCurveTo(w * 0.22, -h * 0.52, w * 0.42, -h * 0.18); ctx.quadraticCurveTo(w * 0.54, h * 0.16, w * 0.22, h * 0.42);
  ctx.quadraticCurveTo(-w * 0.16, h * 0.5, -w * 0.46, h * 0.2); ctx.closePath();
  const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  g.addColorStop(0, colors[0]); g.addColorStop(1, colors[1]);
  fillShape(ctx, g, OUT, 3.4);
  // cracks
  line(ctx, -w * 0.18, -h * 0.3, -w * 0.04, -h * 0.08, 'rgba(30,20,50,0.5)', 2.4);
  line(ctx, -w * 0.04, -h * 0.08, -w * 0.2, h * 0.1, 'rgba(30,20,50,0.5)', 2.2);
  line(ctx, w * 0.12, h * 0.04, w * 0.24, h * 0.24, 'rgba(30,20,50,0.45)', 2);
  // moss / gold trim
  ctx.beginPath(); ctx.ellipse(-w * 0.15, -h * 0.37, w * 0.2, h * 0.09, -0.15, 0, TAU); ctx.fillStyle = colors[2]; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath(); ctx.ellipse(-w * 0.24, -h * 0.18, w * 0.1, h * 0.05, -0.5, 0, TAU); ctx.fill();
  // little face? breakable marker: sparkle cracks
  if (hit > 0) {
    for (let i = 0; i < 3; i++) star(ctx, (i - 1) * w * 0.28, -h * 0.1 + i * 8, 5, 2, '#fff6c0');
  }
  ctx.restore();
}

export function drawHazard(ctx, x, y, w, h, kind, theme, t = 0) {
  ctx.save();
  if (kind === 'quicksand') {
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    for (let i = 0; i <= 12; i++) {
      const px = x + (i / 12) * w;
      const py = y + 8 + Math.sin(i * 1.4 + t * 3) * 4;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#e9bd6f'); g.addColorStop(1, '#a8763b');
    fillShape(ctx, g);
    for (let i = 0; i < 4; i++) {
      const bx = x + w * (0.15 + i * 0.22), by = y + 10 + Math.sin(t * 2.4 + i * 2) * 4;
      circle(ctx, bx, by, 3 + Math.sin(t * 4 + i) * 1.2, 'rgba(255,240,190,0.5)', '#b07f43', 1.4);
    }
    ctx.restore();
    return;
  }
  // spikes / thorns / icicles
  const pal = {
    jungle: ['#2c8c54', '#7bdb7a', '#ff8fb8'], desert: ['#8a5a32', '#d9a45e', '#fff0c0'],
    ice: ['#8ac8ee', '#e9fbff', '#ffffff'], dragon: ['#8a3d2c', '#ff9b54', '#ffe36e'],
    sea: ['#b3478f', '#ff9bd2', '#fff2a8'], castle: ['#4d4673', '#a497d6', '#ff8bd0'],
    temple: ['#8f5b2a', '#ffcb47', '#fff2a8']
  }[theme] || ['#2c8c54', '#7bdb7a', '#ff8fb8'];
  const n = Math.max(2, Math.floor(w / 24));
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const bx = x + i * step;
    const topY = y + (i % 2) * 3 + Math.sin(t * 2 + i) * 1;
    ctx.beginPath();
    ctx.moveTo(bx + 1, y + h);
    ctx.quadraticCurveTo(bx + step * 0.35, y + h * 0.5, bx + step * 0.5, topY);
    ctx.quadraticCurveTo(bx + step * 0.68, y + h * 0.55, bx + step - 1, y + h);
    ctx.closePath();
    const g = ctx.createLinearGradient(bx, topY, bx + step, y + h);
    g.addColorStop(0, pal[1]); g.addColorStop(1, pal[0]);
    fillShape(ctx, g, OUT, 2.4);
    if (i % 2 === 0) circle(ctx, bx + step * 0.5, topY + 5, 3, pal[2], OUT, 1.4);
  }
  ctx.restore();
}

export function drawCage(ctx, x, y, t, freed, animalId, worldIdx) {
  // x,y = bottom center
  ctx.save();
  ctx.translate(x, y);
  if (freed) {
    // broken lock + open door
    fillRR(ctx, -36, -58, 10, 58, 4, '#836a55', OUT, 3);
    fillRR(ctx, 26, -58, 10, 58, 4, '#836a55', OUT, 3);
    fillRR(ctx, -40, -66, 80, 12, 5, '#b08b6a', OUT, 3);
    ctx.save();
    ctx.translate(-36, -8); ctx.rotate(-0.5 + Math.sin(t * 2) * 0.06);
    fillRR(ctx, 0, -50, 34, 50, 4, 'rgba(160,130,100,0.6)', OUT, 2.4);
    for (let i = 1; i < 3; i++) line(ctx, i * 11, -47, i * 11, -4, '#836a55', 3);
    ctx.restore();
    circle(ctx, 40, -8, 6, '#ffd166', OUT, 2);
  } else {
    // closed cage
    fillRR(ctx, -38, -66, 76, 12, 5, '#b08b6a', OUT, 3.2);
    fillRR(ctx, -34, -58, 68, 58, 6, 'rgba(255,246,220,0.08)', '#6f5847', 3.2);
    for (let i = 0; i <= 5; i++) {
      const bx = -32 + i * 12.8;
      line(ctx, bx, -58, bx, 0, '#d9b68c', 4.2);
      line(ctx, bx, -58, bx, 0, hexA(OUT, 0.65), 1.4);
    }
    fillRR(ctx, -38, -6, 76, 8, 3, '#836a55', OUT, 2.4);
    fillRR(ctx, -8, -38, 16, 16, 4, '#ffd166', OUT, 2.4);
    circle(ctx, 0, -30, 3, OUT);
    fillRR(ctx, -1.5, -30, 3, 6, 1.2, OUT);
    // sign "TOLONG!"
    fillRR(ctx, -30, -96, 60, 22, 8, '#fff6dc', OUT, 2.4);
    poly(ctx, [[-6, -74], [6, -74], [0, -66]], '#fff6dc', OUT, 2);
    text(ctx, 'TOLONG!', 0, -85, 11, '#d94a5a', { weight: 800 });
  }
  ctx.restore();
}

// ---------- Cute rescue animals ----------
export function drawAnimal(ctx, id, x, y, t, happy = false, scale = 1) {
  ctx.save();
  ctx.translate(x, y - (happy ? Math.abs(Math.sin(t * 6)) * 10 : 0));
  ctx.scale(scale, scale);
  ellipse(ctx, 0, 0, 20, 5, 'rgba(20,12,40,0.25)');
  ctx.lineWidth = 2.8; ctx.strokeStyle = OUT; ctx.lineJoin = 'round';
  const bounce = Math.sin(t * 4 + x) * 1.5;
  switch (id) {
    case 'monkey':
      ellipse(ctx, 0, -20, 15, 16, '#b9783f', OUT);
      ellipse(ctx, 0, -15, 9, 8, '#f7d3a1');
      circle(ctx, -15, -24, 6, '#b9783f', OUT); circle(ctx, 15, -24, 6, '#b9783f', OUT);
      circle(ctx, -5, -24, 2.6, OUT); circle(ctx, 5, -24, 2.6, OUT);
      ctx.beginPath(); ctx.arc(0, -16, 5, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      fillRR(ctx, -10, -8, 7, 10, 3, '#8a5a2d', OUT); fillRR(ctx, 3, -8, 7, 10, 3, '#8a5a2d', OUT);
      break;
    case 'fennec':
      ellipse(ctx, 0, -17, 14, 12, '#f4c27a', OUT);
      poly(ctx, [[-13, -25], [-17, -42], [-4, -29]], '#f4c27a', OUT);
      poly(ctx, [[13, -25], [17, -42], [4, -29]], '#f4c27a', OUT);
      poly(ctx, [[-12, -27], [-14, -36], [-7, -29]], '#ffe3b3'); poly(ctx, [[12, -27], [14, -36], [7, -29]], '#ffe3b3');
      ellipse(ctx, 0, -14, 7, 6, '#fff1d6');
      circle(ctx, -5, -20, 2.4, OUT); circle(ctx, 5, -20, 2.4, OUT);
      circle(ctx, 0, -15, 2.4, OUT);
      ellipse(ctx, 16, -10, 6, 9, '#f4c27a', OUT, 2.8, 0.5);
      circle(ctx, 18, -10, 3, '#fff6dc');
      break;
    case 'penguin':
      ellipse(ctx, 0, -19, 15, 18, '#3a4a6b', OUT);
      ellipse(ctx, 0, -15, 9, 12, '#ffffff');
      circle(ctx, -5, -24, 2.5, OUT); circle(ctx, 5, -24, 2.5, OUT);
      poly(ctx, [[-4, -20], [4, -20], [0, -15]], '#ff9f45', OUT, 2);
      fillRR(ctx, -13, -9, 7, 9, 3, '#ff9f45', OUT, 2.2); fillRR(ctx, 6, -9, 7, 9, 3, '#ff9f45', OUT, 2.2);
      ellipse(ctx, -16, -18, 4, 9, '#3a4a6b', OUT, 2.4, 0.4); ellipse(ctx, 16, -18, 4, 9, '#3a4a6b', OUT, 2.4, -0.4);
      break;
    case 'dino':
      ellipse(ctx, 0, -20, 14, 15, '#ff8b4d', OUT);
      ellipse(ctx, 0, -15, 8, 9, '#ffe0b3');
      circle(ctx, -5, -25, 2.7, OUT); circle(ctx, 5, -25, 2.7, OUT);
      ctx.beginPath(); ctx.arc(0, -18, 4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      for (let i = 0; i < 3; i++) poly(ctx, [[-8 + i * 7, -34], [-4 + i * 7, -43], [0 + i * 7, -34]], '#ffe36e', OUT, 2);
      fillRR(ctx, -10, -8, 8, 9, 3, '#e2763b', OUT); fillRR(ctx, 2, -8, 8, 9, 3, '#e2763b', OUT);
      ellipse(ctx, 17, -14, 8, 5, '#ff8b4d', OUT, 2.5, -0.4);
      break;
    case 'turtle':
      ellipse(ctx, 0, -16, 17, 13, '#5bc98f', OUT);
      ellipse(ctx, 0, -18, 13, 9, '#2f9a6d', OUT, 2.2);
      line(ctx, -5, -23, -5, -13, '#7ee0ad', 2); line(ctx, 5, -23, 5, -13, '#7ee0ad', 2);
      circle(ctx, 17, -20, 8, '#8fe3b4', OUT);
      circle(ctx, 19, -22, 2.2, OUT); circle(ctx, 14, -22, 2.2, OUT);
      ctx.beginPath(); ctx.arc(18, -18, 3.2, 0, Math.PI); ctx.stroke();
      fillRR(ctx, -13, -7, 8, 8, 3, '#6ed6a0', OUT, 2.2); fillRR(ctx, 5, -7, 8, 8, 3, '#6ed6a0', OUT, 2.2);
      break;
    case 'cat':
      ellipse(ctx, 0, -17, 14, 13, '#3a3556', OUT);
      poly(ctx, [[-13, -25], [-10, -40], [-2, -29]], '#3a3556', OUT);
      poly(ctx, [[13, -25], [10, -40], [2, -29]], '#3a3556', OUT);
      circle(ctx, -5, -20, 3.6, '#ffe36e'); circle(ctx, 5, -20, 3.6, '#ffe36e');
      circle(ctx, -5, -20, 1.6, OUT); circle(ctx, 5, -20, 1.6, OUT);
      poly(ctx, [[-2, -15], [2, -15], [0, -12]], '#ff9fba');
      line(ctx, -7, -14, -15, -16, '#fff6dc', 1.6); line(ctx, 7, -14, 15, -16, '#fff6dc', 1.6);
      fillRR(ctx, -10, -8, 7, 9, 3, '#2d2944', OUT, 2.2); fillRR(ctx, 3, -8, 7, 9, 3, '#2d2944', OUT, 2.2);
      break;
    case 'phoenix':
    default:
      ellipse(ctx, 0, -21, 13, 15, '#ffcb47', OUT);
      ellipse(ctx, 0, -16, 7, 8, '#fff1b8');
      circle(ctx, -4, -24, 2.6, OUT); circle(ctx, 4, -24, 2.6, OUT);
      poly(ctx, [[-3, -20], [3, -20], [0, -15]], '#ff7a3d', OUT, 2);
      poly(ctx, [[-10, -32], [-4, -44], [0, -34], [5, -46], [10, -32]], '#ff8b4d', OUT, 2.4);
      ellipse(ctx, -16, -20, 6, 12, '#ff9b54', OUT, 2.4, 0.5 + Math.sin(t * 5) * 0.15);
      ellipse(ctx, 16, -20, 6, 12, '#ff9b54', OUT, 2.4, -0.5 - Math.sin(t * 5) * 0.15);
      line(ctx, -5, -8, -5, 0, '#ff9b54', 3); line(ctx, 5, -8, 5, 0, '#ff9b54', 3);
      break;
  }
  if (happy) {
    const tt = 0.5 + 0.5 * Math.sin(t * 6);
    star(ctx, -18, -44, 4 + tt * 2, 1.6, '#fff6a0'); star(ctx, 18, -46, 4 + (1 - tt) * 2, 1.6, '#fff6a0');
  }
  ctx.restore();
}

export function getAnimal(worldIdx) {
  return ANIMALS[worldIdx % ANIMALS.length];
}
