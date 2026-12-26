// ============================================================
// Characters - 5 hand-drawn vector heroes with 9 animation states
// States: idle, run, jump, fall, slide, attack, ability, hurt, win, downed
// ============================================================
import { CHARACTERS } from './data.js';
import { fillRR, circle, ellipse, poly, line, star, glow, hexA, OUT, TAU } from './artcore.js';

const CHAR_SCALE = { max: 0.88, luna: 0.86, rocky: 0.93, zippy: 0.82, nova: 0.88 };

function animFor(state, t, charId) {
  const cyc = t * 11.5;
  const p = { bob: 0, lean: 0, legF: 0.08, legB: -0.08, armF: 0.2, armB: -0.2, headTilt: 0, eyes: 'open', mouth: 'smile' };
  switch (state) {
    case 'run':
      p.bob = -Math.abs(Math.sin(cyc)) * 4;
      p.lean = 0.11;
      p.legF = Math.sin(cyc) * 0.9;
      p.legB = -Math.sin(cyc) * 0.9;
      p.armF = -Math.sin(cyc) * 0.9;
      p.armB = Math.sin(cyc) * 0.9;
      p.mouth = 'openSmile';
      p.headTilt = Math.sin(cyc) * 0.025;
      break;
    case 'jump':
      p.legF = 0.68; p.legB = -0.38; p.armF = 2.25; p.armB = -1.65; p.eyes = 'wide'; p.mouth = 'openSmile'; p.lean = 0.05; p.bob = -1;
      break;
    case 'fall':
      p.legF = 0.38; p.legB = -0.5; p.armF = 1.55; p.armB = -1.35; p.eyes = 'wide'; p.mouth = 'o'; p.bob = -2; p.lean = -0.04;
      break;
    case 'attack':
      p.bob = -2; p.lean = 0.2; p.legF = 0.62; p.legB = -0.5; p.armF = 1.68 + Math.sin(t * 24) * 0.1; p.armB = -0.85; p.eyes = 'determined'; p.mouth = 'shout'; p.headTilt = 0.06;
      break;
    case 'ability':
      p.bob = -Math.abs(Math.sin(t * 9)) * 3; p.lean = -0.03; p.legF = 0.26; p.legB = -0.26; p.armF = 2.3; p.armB = 2.05; p.eyes = 'sparkle'; p.mouth = 'openSmile';
      break;
    case 'hurt':
      p.lean = -0.24 + Math.sin(t * 32) * 0.06; p.bob = 2; p.legF = -0.25; p.legB = 0.32; p.armF = 1.1; p.armB = -1.35; p.eyes = 'hurt'; p.mouth = 'o'; p.headTilt = -0.12;
      break;
    case 'win': {
      const w = Math.abs(Math.sin(t * 7));
      p.bob = -w * 12; p.legF = 0.28 + w * 0.3; p.legB = -0.3 - w * 0.22; p.armF = 2.75 - w * 0.2; p.armB = -2.6 + w * 0.25; p.eyes = 'happy'; p.mouth = 'openSmile'; p.headTilt = Math.sin(t * 7) * 0.08; p.lean = Math.sin(t * 7) * 0.04;
      break;
    }
    case 'idle':
    default:
      p.bob = Math.sin(t * 2.4 + (charId === 'zippy' ? 1 : 0)) * 1.6;
      p.armF = 0.2 + Math.sin(t * 2.4) * 0.05;
      p.armB = -0.2 - Math.sin(t * 2.4) * 0.05;
      p.headTilt = Math.sin(t * 1.2) * 0.025;
      p.eyes = (t % 3.4) < 0.13 ? 'closed' : 'open';
      break;
  }
  return p;
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = OUT; ctx.lineWidth = w + 6.5;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function armEnd(px, py, len, angle) {
  return [px + Math.sin(angle) * len, py + Math.cos(angle) * len];
}

function drawLeg(ctx, px, py, angle, pants, boot, len = 30, w = 12) {
  const ex = px + Math.sin(angle) * len;
  const ey = py + Math.cos(angle) * len;
  limb(ctx, px, py, ex, ey, w, pants);
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(-angle * 0.32);
  fillRR(ctx, -8, -6, 20, 13, 5, boot, OUT, 2.8);
  fillRR(ctx, -8, 3, 20, 4.5, 2.2, '#3a2530', null);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.ellipse(-2, -2.5, 5, 2, -0.2, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawArm(ctx, px, py, angle, len, w, sleeve, handColor, glove = null) {
  const [ex, ey] = armEnd(px, py, len, angle);
  const mx = px + Math.sin(angle) * len * 0.62;
  const my = py + Math.cos(angle) * len * 0.62;
  limb(ctx, px, py, mx, my, w, sleeve);
  limb(ctx, mx, my, ex, ey, w * 0.86, glove || handColor);
  circle(ctx, ex, ey, w * 0.54, glove || handColor, OUT, 2.6);
  if (glove) circle(ctx, ex - 1, ey - 1, w * 0.18, 'rgba(255,255,255,0.35)');
  return [ex, ey];
}

function drawShadow(ctx, ox = 0) {
  ellipse(ctx, ox, 1, 25, 7, 'rgba(20,12,40,0.28)');
}

function drawEyes(ctx, style, spread = 8.5, y = 2, lashes = false) {
  const eye = (x, side) => {
    if (style === 'happy') {
      ctx.beginPath(); ctx.moveTo(x - 6, y + 2); ctx.quadraticCurveTo(x, y - 7, x + 6, y + 2);
      ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke();
      return;
    }
    if (style === 'closed') {
      ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.quadraticCurveTo(x, y + 5, x + 6, y);
      ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
      return;
    }
    if (style === 'hurt') {
      ctx.beginPath();
      if (side < 0) { ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 4, y); ctx.lineTo(x + 5, y + 5); }
      else { ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 4, y); ctx.lineTo(x - 5, y + 5); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      return;
    }
    const wide = style === 'wide';
    const rx = wide ? 6.6 : 5.9, ry = wide ? 8.6 : 7.7;
    ellipse(ctx, x, y, rx, ry, '#ffffff', OUT, 2.4);
    if (style === 'sparkle') {
      star(ctx, x + 1.3, y + 0.8, 4.6, 2, '#ffcf4d', null);
      circle(ctx, x + 0.1, y - 0.4, 1.4, '#ffffff');
    } else {
      circle(ctx, x + 1.5, y + 1.2, wide ? 3.2 : 3.9, '#33224f');
      circle(ctx, x + 0.2, y - 0.7, 1.5, '#ffffff');
      circle(ctx, x + 2.9, y + 2.6, 0.8, 'rgba(255,255,255,0.75)');
    }
    if (lashes) {
      line(ctx, x - (side < 0 ? 5 : 4), y - 7, x - (side < 0 ? 9 : 8), y - 10, OUT, 2.4);
      line(ctx, x + (side < 0 ? 6 : 7), y - 7, x + (side < 0 ? 10 : 11), y - 9.5, OUT, 2.2);
    }
    if (style === 'determined') {
      ctx.beginPath();
      ctx.moveTo(x - (side < 0 ? 8 : 7), y - (side < 0 ? 11 : 8));
      ctx.lineTo(x + (side < 0 ? 5 : 8), y - 7);
      ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke();
    }
  };
  eye(-spread, -1);
  eye(spread, 1);
}

function drawMouth(ctx, style, y = 15) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  switch (style) {
    case 'openSmile':
      ctx.beginPath(); ctx.moveTo(-7, y - 2); ctx.quadraticCurveTo(0, y + 1, 7, y - 2); ctx.quadraticCurveTo(5, y + 9, 0, y + 9); ctx.quadraticCurveTo(-5, y + 9, -7, y - 2); ctx.closePath();
      ctx.fillStyle = '#5b2338'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, y + 5.5, 3.8, 2.5, 0, 0, TAU); ctx.fillStyle = '#ff8fa3'; ctx.fill();
      break;
    case 'shout':
      ellipse(ctx, 1, y + 3, 7, 8.5, '#5b2338', OUT, 2.6);
      ellipse(ctx, 1, y + 8, 4.4, 3, '#ff8fa3');
      break;
    case 'o':
      ellipse(ctx, 0, y + 3, 4.3, 5, '#5b2338', OUT, 2.4);
      break;
    case 'sad':
      ctx.beginPath(); ctx.arc(0, y + 9, 7, Math.PI * 1.15, Math.PI * 1.85); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.stroke();
      break;
    case 'grin':
      ctx.beginPath(); ctx.moveTo(-8, y - 2); ctx.quadraticCurveTo(0, y + 8, 8, y - 2); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
      break;
    case 'smile':
    default:
      ctx.beginPath(); ctx.arc(0, y - 3, 6.2, 0.18 * Math.PI, 0.82 * Math.PI); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.stroke();
      break;
  }
}

function drawFaceBase(ctx, skin, opts = {}) {
  ellipse(ctx, 0, 0, 23, 22, skin, OUT, 3.2);
  // ears
  circle(ctx, -22, 3, 6, skin, OUT, 2.8);
  circle(ctx, 22, 3, 6, skin, OUT, 2.8);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.ellipse(-8, -12, 11, 5.5, -0.3, 0, TAU); ctx.fill();
  if (!opts.noBlush) {
    ellipse(ctx, -13, 10, 5.5, 3.4, 'rgba(255,125,140,0.42)');
    ellipse(ctx, 13, 10, 5.5, 3.4, 'rgba(255,125,140,0.42)');
  }
}

// ---------- MAX THE EXPLORER ----------
function drawMax(ctx, p, t, opts) {
  const c = CHARACTERS[0].colors;
  drawShadow(ctx);
  // backpack
  fillRR(ctx, -31, -74, 23, 36, 9, '#8a5631', OUT, 3);
  fillRR(ctx, -27, -58, 15, 14, 5, '#b97945', OUT, 2.2);
  fillRR(ctx, -24, -78, 10, 8, 4, '#ffcb47', OUT, 2.2);
  // back arm
  const [bx, by] = (() => { const sb = armEnd(-17, -67, 22, p.armB); drawArm(ctx, -17, -67, p.armB, 22, 10, '#fff1d0', c.skin); return sb; })();
  // legs
  drawLeg(ctx, -8, -38, p.legB, '#6d5a3a', '#8a5631');
  drawLeg(ctx, 8, -38, p.legF, '#86714a', '#a86a3c');
  // torso: shirt + vest
  fillRR(ctx, -18, -74, 36, 38, 13, '#fff1d0', OUT, 3.2);
  fillRR(ctx, -18, -73, 12, 32, 8, '#3f7f4f', OUT, 2.8);
  fillRR(ctx, 7, -73, 12, 32, 8, '#3f7f4f', OUT, 2.8);
  fillRR(ctx, -10, -62, 8, 9, 3, '#5aa268', OUT, 1.8);
  fillRR(ctx, 3, -62, 8, 9, 3, '#5aa268', OUT, 1.8);
  // belt
  fillRR(ctx, -19, -44, 38, 9, 3.5, '#6d4426', OUT, 2.4);
  fillRR(ctx, -5, -45.5, 11, 11, 3, '#ffcb47', '#6b4418', 2.2);
  // scarf
  const wv = Math.sin(t * 7) * 6;
  ctx.beginPath();
  ctx.moveTo(-6, -77); ctx.quadraticCurveTo(-30, -82 + wv, -50, -66 + wv * 1.4);
  ctx.quadraticCurveTo(-38, -62 + wv, -30, -55 + wv * 0.6); ctx.quadraticCurveTo(-18, -64, -4, -68); ctx.closePath();
  ctx.fillStyle = '#ff7a3d'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, -78); ctx.quadraticCurveTo(-24, -92 + wv * 0.6, -44, -80 + wv);
  ctx.quadraticCurveTo(-30, -76 + wv, -20, -68); ctx.quadraticCurveTo(-12, -70, -4, -70); ctx.closePath();
  ctx.fillStyle = '#ff9a55'; ctx.fill(); ctx.stroke();
  fillRR(ctx, -12, -82, 27, 12, 6, '#ff8a3d', OUT, 2.8);
  // front arm
  drawArm(ctx, 17, -67, p.armF, 22, 10, '#fff1d0', c.skin);
  // head
  ctx.save();
  ctx.translate(2, -94); ctx.rotate(p.headTilt);
  // hair behind
  circle(ctx, -17, 3, 9, '#6b4226', OUT, 2.8);
  circle(ctx, 18, 2, 8, '#6b4226', OUT, 2.8);
  drawFaceBase(ctx, c.skin);
  drawEyes(ctx, p.eyes);
  drawMouth(ctx, p.mouth);
  // fedora
  ctx.save();
  ctx.rotate(-0.08);
  ellipse(ctx, 0, -12, 35, 9.5, '#8a5631', OUT, 3.2);
  ctx.beginPath();
  ctx.moveTo(-20, -13); ctx.quadraticCurveTo(-22, -38, -4, -38); ctx.quadraticCurveTo(4, -36, 6, -30); ctx.quadraticCurveTo(12, -34, 18, -26); ctx.quadraticCurveTo(22, -20, 20, -13); ctx.closePath();
  ctx.fillStyle = '#a8683c'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
  fillRR(ctx, -21, -20, 42, 9, 4, '#ffcb47', OUT, 2.4);
  fillRR(ctx, -8, -22, 11, 13, 2.5, '#ffe27a', '#6b4418', 2);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.ellipse(-9, -30, 7, 3.4, -0.2, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.restore();
  return { handF: armEnd(17, -67, 22, p.armF), handB: [bx, by] };
}

// ---------- LUNA THE MAGICIAN ----------
function drawLuna(ctx, p, t, opts) {
  const c = CHARACTERS[1].colors;
  drawShadow(ctx);
  // long back hair
  const sway = Math.sin(t * 3 + 1) * 8 + (p.lean < 0 ? 6 : 0);
  ctx.beginPath();
  ctx.moveTo(-16, -98); ctx.quadraticCurveTo(-38, -78, -34 + sway, -32);
  ctx.quadraticCurveTo(-20 + sway, -26, -8, -40); ctx.lineTo(-4, -84); ctx.closePath();
  ctx.fillStyle = '#c7b2ff'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
  line(ctx, -25, -78, -24 + sway * 0.6, -38, 'rgba(255,255,255,0.35)', 3);
  // back arm
  drawArm(ctx, -16, -66, p.armB, 21, 9.5, c.main, c.skin);
  // legs
  drawLeg(ctx, -8, -36, p.legB, '#4b3a8f', '#6a4fc4');
  drawLeg(ctx, 8, -36, p.legF, '#5b47a8', '#8368e0');
  // skirt
  ctx.beginPath();
  ctx.moveTo(-17, -52); ctx.quadraticCurveTo(-30, -36, -25, -27); ctx.quadraticCurveTo(0, -20, 25, -27); ctx.quadraticCurveTo(30, -36, 17, -52); ctx.closePath();
  const sg = ctx.createLinearGradient(0, -52, 0, -22);
  sg.addColorStop(0, '#8c6bff'); sg.addColorStop(1, '#5b3bc4');
  ctx.fillStyle = sg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
  // gold trim on skirt
  ctx.beginPath(); ctx.moveTo(-25, -28); ctx.quadraticCurveTo(0, -21, 25, -28); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.stroke();
  // torso
  fillRR(ctx, -16, -73, 32, 26, 11, '#8c6bff', OUT, 3.2);
  fillRR(ctx, -17, -75, 34, 10, 5, '#f3ebff', OUT, 2.6);
  fillRR(ctx, -4, -75, 8, 10, 3, '#ffd166', OUT, 2);
  star(ctx, 0, -58, 9, 3.8, '#ffe27a', '#6b4418', 1.8);
  fillRR(ctx, -17, -46, 34, 7, 3, '#ffd166', OUT, 2.2);
  // front arm + star wand
  const [hx, hy] = armEnd(16, -66, 21, p.armF);
  drawArm(ctx, 16, -66, p.armF, 21, 9.5, c.main, c.skin);
  const dirX = Math.sin(p.armF), dirY = Math.cos(p.armF);
  const tx = hx + dirX * 26, ty = hy + dirY * 26;
  line(ctx, hx, hy, tx, ty, OUT, 7.5);
  line(ctx, hx, hy, tx, ty, '#ffd166', 3.6);
  const wGlow = (opts.ability || p.eyes === 'sparkle' || p.eyes === 'happy') ? 1 : 0.45;
  glow(ctx, tx, ty, 34 * wGlow + 12, c.accent, 0.5 * wGlow);
  star(ctx, tx, ty, 12, 5.2, '#b9f8ff', OUT, 2.6);
  star(ctx, tx, ty, 6.5, 2.6, '#ffffff');
  // head
  ctx.save();
  ctx.translate(2, -93); ctx.rotate(p.headTilt);
  drawFaceBase(ctx, c.skin);
  // bangs
  circle(ctx, -16, -4, 10, '#d7c7ff', OUT, 2.8);
  ctx.beginPath(); ctx.moveTo(-22, -4); ctx.quadraticCurveTo(-16, -26, 2, -24); ctx.quadraticCurveTo(20, -25, 24, -4); ctx.quadraticCurveTo(12, -13, 4, -15); ctx.quadraticCurveTo(-8, -12, -22, -4); ctx.closePath();
  ctx.fillStyle = '#d7c7ff'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
  drawEyes(ctx, p.eyes, 8.5, 2, true);
  drawMouth(ctx, p.mouth);
  // earrings
  star(ctx, -21, 10, 4, 1.8, '#ffe27a', OUT, 1.6);
  // witch hat
  ctx.save();
  ctx.rotate(0.08);
  ellipse(ctx, 0, -15, 38, 11, '#5b3bc4', OUT, 3.4);
  ctx.beginPath();
  ctx.moveTo(-22, -17); ctx.quadraticCurveTo(-12, -44, 2, -60); ctx.quadraticCurveTo(22, -46, 20, -17); ctx.closePath();
  const hg = ctx.createLinearGradient(0, -60, 0, -15);
  hg.addColorStop(0, '#a58bff'); hg.addColorStop(1, '#6c49e0');
  ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.stroke();
  // hat tip curl
  ctx.beginPath(); ctx.moveTo(2, -58); ctx.quadraticCurveTo(24, -66, 30, -50); ctx.quadraticCurveTo(22, -58, 12, -56); ctx.closePath();
  ctx.fillStyle = '#a58bff'; ctx.fill(); ctx.stroke();
  fillRR(ctx, -20, -26, 40, 10, 4, '#ffcb47', OUT, 2.6);
  star(ctx, 0, -22, 6.5, 2.7, '#fff6c8', OUT, 1.8);
  // little moon charm at tip
  drawMoonCharm(ctx, 31, -47, 6);
  ctx.restore();
  ctx.restore();
}

function drawMoonCharm(ctx, x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.4);
  ctx.beginPath(); ctx.arc(0, 0, r, 0.35 * Math.PI, 1.65 * Math.PI); ctx.quadraticCurveTo(-r * 0.1, 0, Math.cos(0.35 * Math.PI) * r, Math.sin(0.35 * Math.PI) * r); ctx.closePath();
  ctx.fillStyle = '#ffe27a'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

// ---------- ROCKY THE STRONG ----------
function drawRocky(ctx, p, t, opts) {
  const c = CHARACTERS[2].colors;
  drawShadow(ctx);
  // back arm (big)
  drawArm(ctx, -24, -67, p.armB, 24, 15, c.skin, c.skin);
  // legs (sturdy)
  drawLeg(ctx, -11, -37, p.legB, '#3c5fa8', '#7a4a2a', 29, 14);
  drawLeg(ctx, 11, -37, p.legF, '#4670c2', '#8a5631', 29, 14);
  // torso overalls
  fillRR(ctx, -23, -75, 46, 40, 14, '#3d69bb', OUT, 3.4);
  fillRR(ctx, -14, -75, 28, 14, 5, '#ffefcf', OUT, 2.6);
  // straps
  fillRR(ctx, -19, -75, 8, 22, 3, '#2f55a0', OUT, 2);
  fillRR(ctx, 11, -75, 8, 22, 3, '#2f55a0', OUT, 2);
  circle(ctx, -15, -56, 4, '#ffcb47', OUT, 1.8); circle(ctx, 15, -56, 4, '#ffcb47', OUT, 1.8);
  fillRR(ctx, -23, -45, 46, 10, 4, '#6d4426', OUT, 2.6);
  fillRR(ctx, -7, -46.5, 14, 13, 4, '#ffcb47', '#6b4418', 2.4);
  // chest pocket
  fillRR(ctx, -9, -37, 18, 11, 4, '#2f55a0', OUT, 2.2);
  // front arm
  drawArm(ctx, 24, -67, p.armF, 24, 15, c.skin, c.skin);
  // head
  ctx.save();
  ctx.translate(0, -97); ctx.rotate(p.headTilt);
  // back hair tuft
  circle(ctx, -18, -2, 8, '#f08a3c', OUT, 2.8);
  drawFaceBase(ctx, c.skin, { noBlush: true });
  // beard
  ctx.beginPath();
  ctx.moveTo(-21, 9); ctx.quadraticCurveTo(-24, 34, 0, 35); ctx.quadraticCurveTo(24, 34, 21, 9);
  ctx.quadraticCurveTo(14, 20, 8, 12); ctx.quadraticCurveTo(0, 22, -8, 12); ctx.quadraticCurveTo(-14, 20, -21, 9); ctx.closePath();
  ctx.fillStyle = '#f08a3c'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
  // beard highlights
  line(ctx, -10, 24, -6, 30, '#ffb45e', 2.6); line(ctx, 8, 25, 5, 31, '#ffb45e', 2.6);
  // red headband
  ctx.beginPath(); ctx.moveTo(-23, -11); ctx.quadraticCurveTo(0, -18, 23, -11); ctx.lineTo(22, -3); ctx.quadraticCurveTo(0, -10, -22, -3); ctx.closePath();
  ctx.fillStyle = '#ef4b5b'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
  const wv = Math.sin(t * 6) * 5;
  poly(ctx, [[-22, -9], [-42, -18 + wv], [-36, -4 + wv * 0.5]], '#ef4b5b', OUT, 2.6);
  poly(ctx, [[-22, -6], [-40, -2 + wv * 0.3], [-34, 6 + wv * 0.4]], '#ff6f7a', OUT, 2.6);
  // tiny top hair
  ctx.beginPath(); ctx.moveTo(-7, -18); ctx.quadraticCurveTo(-2, -31, 3, -20); ctx.quadraticCurveTo(8, -29, 11, -17); ctx.closePath();
  ctx.fillStyle = '#f08a3c'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.6; ctx.stroke();
  // eyes + bushy brows
  drawEyes(ctx, p.eyes, 9, 0, false);
  ctx.strokeStyle = '#8a4a1d'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-15, -8); ctx.lineTo(-4, -5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(15, -8); ctx.lineTo(4, -5); ctx.stroke();
  // nose
  ellipse(ctx, 1, 6, 6.5, 5.2, '#f5a97f', OUT, 2.4);
  // mustache
  ctx.beginPath(); ctx.moveTo(0, 11); ctx.quadraticCurveTo(-12, 9, -17, 17); ctx.quadraticCurveTo(-8, 21, 0, 14); ctx.quadraticCurveTo(8, 21, 17, 17); ctx.quadraticCurveTo(12, 9, 0, 11); ctx.closePath();
  ctx.fillStyle = '#ff9b4a'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.6; ctx.stroke();
  if (p.mouth === 'shout' || p.mouth === 'openSmile' || p.mouth === 'o') drawMouth(ctx, p.mouth, 20);
  ctx.restore();
}

// ---------- ZIPPY THE INVENTOR ----------
function drawZippy(ctx, p, t, opts) {
  const c = CHARACTERS[3].colors;
  drawShadow(ctx);
  // backpack with antenna
  fillRR(ctx, -30, -72, 24, 34, 9, '#a8653b', OUT, 3);
  fillRR(ctx, -26, -62, 16, 13, 4, '#7b4727', OUT, 2.2);
  line(ctx, -20, -72, -25, -98, '#9ea8c7', 3.6);
  const blink = 0.55 + 0.45 * Math.sin(t * 5);
  glow(ctx, -25, -101, 18, '#ffe27a', 0.5 + blink * 0.3);
  circle(ctx, -25, -101, 6.5, '#ffe27a', OUT, 2.4);
  circle(ctx, -27, -103, 2, 'rgba(255,255,255,0.7)');
  // back arm
  drawArm(ctx, -15, -65, p.armB, 20, 9.5, '#1fb7b2', c.skin);
  // legs
  drawLeg(ctx, -7, -35, p.legB, '#1b8f9a', '#58617d', 28, 11);
  drawLeg(ctx, 7, -35, p.legF, '#22a6ad', '#6d7897', 28, 11);
  // torso
  fillRR(ctx, -16, -72, 32, 38, 12, '#22c7c1', OUT, 3.2);
  fillRR(ctx, -16, -72, 32, 13, 8, '#3adbd5', OUT, 2.6);
  line(ctx, 0, -58, 0, -40, '#0f6f7a', 2.6);
  circle(ctx, 0, -46, 2.4, '#ffd166', OUT, 1.5);
  // utility belt + pouches
  fillRR(ctx, -17, -44, 34, 9, 3.5, '#6d4426', OUT, 2.4);
  fillRR(ctx, -15, -36, 11, 14, 4, '#ffb84d', OUT, 2.2);
  fillRR(ctx, 5, -36, 12, 12, 4, '#b8803f', OUT, 2.2);
  fillRR(ctx, -3, -45, 8, 10, 2.5, '#ffd166', '#6b4418', 2);
  // front arm + gadget
  const [hx, hy] = armEnd(15, -65, 20, p.armF);
  drawArm(ctx, 15, -65, p.armF, 20, 9.5, '#22c7c1', c.skin, '#ffb84d');
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(Math.PI / 2 - p.armF + 0.45);
  // wrench gadget in hand
  fillRR(ctx, -2.5, -24, 5, 30, 2.5, '#b7c2de', OUT, 2.4);
  ctx.beginPath(); ctx.arc(0, -27, 8, 0.2 * Math.PI, 1.5 * Math.PI, true);
  ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.strokeStyle = '#b7c2de'; ctx.lineWidth = 4; ctx.stroke();
  star(ctx, 0, -27, 4, 1.8, '#ffe27a');
  ctx.restore();
  // head (big brainy head)
  ctx.save();
  ctx.translate(2, -92); ctx.rotate(p.headTilt);
  // spiky hair
  for (let i = 0; i < 5; i++) {
    const a = -2.5 + i * 0.42;
    poly(ctx, [[Math.cos(a) * 16, -16 + Math.sin(a) * 10], [Math.cos(a) * 29 + 4, -30 + Math.sin(a) * 20], [Math.cos(a + 0.2) * 20, -10 + Math.sin(a + 0.2) * 10]], '#ff9a3d', OUT, 2.8);
  }
  drawFaceBase(ctx, c.skin);
  // freckles
  for (let i = 0; i < 3; i++) { circle(ctx, -17 + i * 3.5, 9 + (i % 2) * 1.5, 1.2, '#d98a5a'); circle(ctx, 11 + i * 3.5, 9 + (i % 2) * 1.5, 1.2, '#d98a5a'); }
  drawMouth(ctx, p.mouth);
  drawEyes(ctx, p.eyes, 8.5, 2, false);
  // goggles: strap + rims
  ctx.beginPath(); ctx.moveTo(-23, -8); ctx.quadraticCurveTo(0, -13, 23, -8); ctx.strokeStyle = '#5d3a20'; ctx.lineWidth = 5; ctx.stroke();
  const lens = (x) => {
    circle(ctx, x, 2, 11, 'rgba(125,243,255,0.28)', '#ffb84d', 4.2);
    ctx.beginPath(); ctx.arc(x, 2, 8.5, 1.1 * Math.PI, 1.65 * Math.PI); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.stroke();
    line(ctx, x, -8, x, -3, '#6b4418', 2.4);
  };
  lens(-9.5); lens(9.5);
  line(ctx, -1, 2, 1, 2, '#6b4418', 3.6);
  ctx.restore();
}

// ---------- NOVA THE STAR MAGE (unlockable) ----------
function drawNova(ctx, p, t, opts) {
  const c = CHARACTERS[4].colors;
  drawShadow(ctx);
  // star cape behind
  const wave = Math.sin(t * 3.2) * 8;
  ctx.beginPath();
  ctx.moveTo(-14, -74); ctx.quadraticCurveTo(-46, -62, -46 + wave, -22);
  ctx.quadraticCurveTo(-28 + wave, -28, -20, -32); ctx.quadraticCurveTo(-10, -40, -8, -70); ctx.closePath();
  const cg = ctx.createLinearGradient(-46, -70, 0, -24);
  cg.addColorStop(0, '#ff7ad9'); cg.addColorStop(0.55, '#8c6bff'); cg.addColorStop(1, '#3a2a8c');
  ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
  star(ctx, -30 + wave * 0.5, -48, 4.5, 1.9, '#ffe66d', OUT, 1.4);
  star(ctx, -36 + wave * 0.4, -32, 3.2, 1.4, '#b9f8ff');
  // back hair
  ctx.beginPath();
  ctx.moveTo(-14, -98); ctx.quadraticCurveTo(-34, -72, -28 + wave * 0.4, -34);
  ctx.quadraticCurveTo(-12 + wave * 0.4, -40, -4, -60); ctx.lineTo(-2, -86); ctx.closePath();
  ctx.fillStyle = '#e8dcff'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.stroke();
  // back arm
  drawArm(ctx, -15, -66, p.armB, 20, 9, '#3b2a8c', '#ffe0cc', '#ff7ad9');
  // legs
  drawLeg(ctx, -7, -36, p.legB, '#2c2a6e', '#ff7ad9', 28, 10.5);
  drawLeg(ctx, 7, -36, p.legF, '#37348a', '#ff9ae5', 28, 10.5);
  // dress / skirt
  ctx.beginPath();
  ctx.moveTo(-16, -52); ctx.quadraticCurveTo(-31, -34, -24, -26); ctx.lineTo(-10, -20); ctx.lineTo(0, -27); ctx.lineTo(10, -20); ctx.lineTo(24, -26); ctx.quadraticCurveTo(31, -34, 16, -52); ctx.closePath();
  const dg = ctx.createLinearGradient(0, -52, 0, -20);
  dg.addColorStop(0, '#4a3bb5'); dg.addColorStop(1, '#2a2268');
  ctx.fillStyle = dg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-24, -27); ctx.lineTo(-10, -20); ctx.lineTo(0, -27); ctx.lineTo(10, -20); ctx.lineTo(24, -27); ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 3.4; ctx.stroke();
  // torso
  fillRR(ctx, -15, -73, 30, 26, 10, '#3f35a0', OUT, 3.2);
  fillRR(ctx, -16, -75, 32, 9, 4.5, '#ff7ad9', OUT, 2.4);
  star(ctx, 0, -57, 9, 3.8, '#ffe66d', '#6b4418', 1.8);
  // sash
  ctx.beginPath(); ctx.moveTo(-14, -68); ctx.lineTo(12, -46); ctx.strokeStyle = '#ff7ad9'; ctx.lineWidth = 5; ctx.stroke();
  // front arm + star wand
  const [hx, hy] = armEnd(15, -66, 20, p.armF);
  drawArm(ctx, 15, -66, p.armF, 20, 9, '#3f35a0', '#ffe0cc', '#ff7ad9');
  const dirX = Math.sin(p.armF), dirY = Math.cos(p.armF);
  const tx = hx + dirX * 25, ty = hy + dirY * 25;
  line(ctx, hx, hy, tx, ty, OUT, 7.5);
  line(ctx, hx, hy, tx, ty, '#ffe66d', 3.6);
  glow(ctx, tx, ty, 38, '#ffe66d', 0.55 + Math.sin(t * 6) * 0.12);
  star(ctx, tx, ty, 14, 6, '#ffe66d', OUT, 2.8);
  star(ctx, tx, ty, 7.5, 3.2, '#fffbe0');
  // head
  ctx.save();
  ctx.translate(2, -93); ctx.rotate(p.headTilt);
  drawFaceBase(ctx, c.skin);
  // bangs silver hair
  ctx.beginPath(); ctx.moveTo(-23, -4); ctx.quadraticCurveTo(-20, -25, 0, -24); ctx.quadraticCurveTo(20, -25, 23, -4); ctx.quadraticCurveTo(10, -15, 3, -10); ctx.quadraticCurveTo(-6, -16, -23, -4); ctx.closePath();
  ctx.fillStyle = '#efe5ff'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
  drawEyes(ctx, p.eyes, 8.5, 2, true);
  drawMouth(ctx, p.mouth);
  // star tiara
  poly(ctx, [[-15, -14], [-13, -26], [-6, -18], [0, -30], [6, -18], [13, -26], [15, -14]], '#ffe66d', OUT, 2.4);
  star(ctx, 0, -22, 4.6, 2, '#7df3ff', OUT, 1.4);
  circle(ctx, -12, 11, 3.4, '#7df3ff', OUT, 1.8); circle(ctx, 13, 11, 3.4, '#ffe66d', OUT, 1.8);
  ctx.restore();
  // orbiting stars
  const orb = opts.orb === false ? 0 : 1;
  if (orb) {
    for (let i = 0; i < 2; i++) {
      const a = t * 2.2 + i * Math.PI;
      const sx = Math.cos(a) * 42, sy = -64 + Math.sin(a) * 16;
      glow(ctx, sx, sy, 16, '#ffe66d', 0.4);
      star(ctx, sx, sy, 7, 3, '#ffe66d', OUT, 1.8);
    }
  }
}

const DRAWERS = { max: drawMax, luna: drawLuna, rocky: drawRocky, zippy: drawZippy, nova: drawNova };

// ---------- Public character renderer ----------
export function drawCharacter(ctx, charId, x, y, state, t, opts = {}) {
  const id = DRAWERS[charId] ? charId : 'max';
  const facing = opts.facing === -1 ? -1 : 1;
  const baseScale = (opts.scale || 1) * (CHAR_SCALE[id] || 0.88);
  const p = animFor(state, t, id);
  ctx.save();
  ctx.translate(x + (opts.shake || 0), y);
  // aura behind hero
  if (opts.glowColor) {
    ctx.save();
    glow(ctx, 0, -48 * baseScale, (opts.glowSize || 62) * baseScale, opts.glowColor, 0.5 + Math.sin(t * 8) * 0.08);
    ctx.restore();
  }
  if (opts.flash > 0) {
    glow(ctx, 0, -45 * baseScale, 52 * baseScale, '#ffffff', Math.min(0.85, opts.flash * 1.4));
  }
  ctx.scale(facing * baseScale, baseScale);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  if (state === 'slide') {
    // slide: tilt body forward, low profile, dust puffs
    ctx.translate(10, -11);
    ctx.rotate(-0.98);
    ctx.translate(-4, 22);
    const sp = { ...p, legF: 0.55, legB: 0.2, armF: 0.9, armB: -0.6, eyes: 'determined', mouth: 'grin', lean: 0, bob: Math.sin(t * 30) * 1 };
    DRAWERS[id](ctx, sp, t, opts);
    // speed lines
    for (let i = 0; i < 3; i++) line(ctx, -58 - i * 8, -70 + i * 12, -34 - i * 8, -70 + i * 12, 'rgba(255,255,255,0.65)', 3.4);
  } else if (state === 'downed') {
    ctx.globalAlpha = 0.72 + Math.sin(t * 8) * 0.12;
    ctx.translate(0, -6);
    ctx.rotate(-1.25);
    const dp = { ...p, eyes: 'closed', mouth: 'o', armF: 1.2, armB: -1.0, legF: 0.2, legB: -0.2, bob: 0, lean: 0 };
    DRAWERS[id](ctx, dp, t, opts);
    // dizzy stars above head
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + i * 2.1;
      star(ctx, Math.cos(a) * 24 + 30, -64 + Math.sin(a) * 8, 5.5, 2.4, '#ffe27a', OUT, 1.6);
    }
  } else {
    if (state === 'hurt') ctx.translate(Math.sin(t * 50) * 2.2, 0);
    if (state === 'win') {
      // confetti stars around winner
      for (let i = 0; i < 3; i++) {
        const a = t * 3 + i * 2.1;
        star(ctx, Math.cos(a) * 48, -76 + Math.sin(a) * 22, 5.5, 2.2, ['#ffe27a', '#7df3ff', '#ff9ad8'][i]);
      }
    }
    DRAWERS[id](ctx, p, t, opts);
  }
  ctx.restore();
}

// Draw a portrait card onto a small canvas (used by UI menus).
export function drawCharacterCard(canvas, charId, t = 0, opts = {}) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const char = CHARACTERS.find((c) => c.id === charId) || CHARACTERS[0];
  ctx.clearRect(0, 0, w, h);
  // backdrop
  const g = ctx.createLinearGradient(0, 0, w, h);
  if (opts.grey) { g.addColorStop(0, '#3a3a5c'); g.addColorStop(1, '#1c1b33'); }
  else { g.addColorStop(0, hexA(char.colors.main, 0.9)); g.addColorStop(1, '#1c1647'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // sun rays
  ctx.save();
  ctx.translate(w * 0.5, h * 0.42); ctx.rotate(t * 0.12);
  for (let i = 0; i < 10; i++) {
    ctx.rotate(TAU / 10);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.9, -w * 0.08); ctx.lineTo(w * 0.9, w * 0.08); ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fill();
  }
  ctx.restore();
  // spotlight
  glow(ctx, w * 0.5, h * 0.5, w * 0.55, '#fff2b0', 0.28);
  // platform
  ellipse(ctx, w * 0.5, h * 0.88, w * 0.32, h * 0.07, 'rgba(15,10,40,0.38)');
  ellipse(ctx, w * 0.5, h * 0.875, w * 0.27, h * 0.05, 'rgba(255,255,255,0.16)');
  // stars
  for (let i = 0; i < 4; i++) {
    const a = t * 1.6 + i * 1.7;
    star(ctx, w * (0.15 + (i % 2) * 0.7) + Math.cos(a) * 8, h * (0.18 + i * 0.18) + Math.sin(a) * 8, 6, 2.5, 'rgba(255,246,180,0.8)');
  }
  // character
  const scale = Math.min(w / 130, h / 190);
  ctx.save();
  ctx.translate(w * 0.5, h * 0.89);
  drawCharacter(ctx, charId, 0, 0, opts.state || 'idle', t + (opts.phase || 0), { facing: 1, scale: scale / 0.88, noScaleFix: true });
  ctx.restore();
  if (opts.grey) {
    ctx.fillStyle = 'rgba(12,10,30,0.55)'; ctx.fillRect(0, 0, w, h);
  }
}
