// ============================================================
// Characters - 5 hand-drawn vector heroes with 9 animation states
// States: idle, run, jump, fall, slide, attack, ability, hurt, win, downed
// ============================================================
import { CHARACTERS, OUTFIT_CLOTHES, OUTFIT_HAIR, OUTFIT_SHOES, OUTFIT_ACCESSORIES, DEFAULT_OUTFIT } from './data.js';
import { fillRR, circle, ellipse, poly, line, star, glow, hexA, OUT, TAU } from './artcore.js';

const CHAR_SCALE = { max: 0.88, luna: 0.86, rocky: 0.93, zippy: 0.82, nova: 0.88 };

// ---------- Outfit state (dipakai semua render karakter) ----------
let ACTIVE_OUTFIT = { ...DEFAULT_OUTFIT };
export function setCharacterOutfit(outfit) {
  ACTIVE_OUTFIT = normalizeOutfit({ ...ACTIVE_OUTFIT, ...(outfit && typeof outfit === 'object' ? outfit : {}) });
}
function normalizeOutfit(o) {
  const x = (o && typeof o === 'object') ? o : {};
  return {
    clothes: OUTFIT_CLOTHES.some((c) => c.id === x.clothes) ? x.clothes : DEFAULT_OUTFIT.clothes,
    hair: OUTFIT_HAIR.some((c) => c.id === x.hair) ? x.hair : DEFAULT_OUTFIT.hair,
    shoes: OUTFIT_SHOES.some((c) => c.id === x.shoes) ? x.shoes : DEFAULT_OUTFIT.shoes,
    accessory: OUTFIT_ACCESSORIES.some((c) => c.id === x.accessory) ? x.accessory : DEFAULT_OUTFIT.accessory
  };
}
function outfitColors(outfit) {
  const clothes = OUTFIT_CLOTHES.find((c) => c.id === outfit.clothes) || null;
  const hair = OUTFIT_HAIR.find((c) => c.id === outfit.hair) || null;
  const shoes = OUTFIT_SHOES.find((c) => c.id === outfit.shoes) || null;
  return {
    main: clothes && clothes.main, main2: clothes && clothes.main2, shirt: clothes && clothes.shirt,
    pants: clothes && clothes.pants, pants2: clothes && clothes.pants2,
    boots: (shoes && shoes.boots) || (clothes && clothes.boots), boots2: (shoes && shoes.boots2) || (clothes && clothes.boots2),
    accent: clothes && clothes.accent, accent2: clothes && clothes.accent2,
    hair: hair && hair.hair, hair2: hair && hair.hair2
  };
}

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
  const oc = outfitColors(opts.outfit || DEFAULT_OUTFIT);
  const shirt = oc.shirt || '#fff1d0';
  const vest = oc.main || '#3f7f4f';
  const vestHi = oc.main2 || '#5aa268';
  const pantsA = oc.pants || '#6d5a3a';
  const pantsB = oc.pants2 || '#86714a';
  const bootA = oc.boots || '#8a5631';
  const bootB = oc.boots2 || '#a86a3c';
  const scarfA = oc.accent || '#ff7a3d';
  const scarfB = oc.accent2 || '#ff9a55';
  const scarfC = oc.accent || '#ff8a3d';
  const hair = oc.hair || '#6b4226';
  drawShadow(ctx);
  // backpack
  fillRR(ctx, -31, -74, 23, 36, 9, '#8a5631', OUT, 3);
  fillRR(ctx, -27, -58, 15, 14, 5, '#b97945', OUT, 2.2);
  fillRR(ctx, -24, -78, 10, 8, 4, '#ffcb47', OUT, 2.2);
  // back arm
  const [bx, by] = (() => { const sb = armEnd(-17, -67, 22, p.armB); drawArm(ctx, -17, -67, p.armB, 22, 10, shirt, c.skin); return sb; })();
  // legs
  drawLeg(ctx, -8, -38, p.legB, pantsA, bootA);
  drawLeg(ctx, 8, -38, p.legF, pantsB, bootB);
  // torso: shirt + vest
  fillRR(ctx, -18, -74, 36, 38, 13, shirt, OUT, 3.2);
  fillRR(ctx, -18, -73, 12, 32, 8, vest, OUT, 2.8);
  fillRR(ctx, 7, -73, 12, 32, 8, vest, OUT, 2.8);
  fillRR(ctx, -10, -62, 8, 9, 3, vestHi, OUT, 1.8);
  fillRR(ctx, 3, -62, 8, 9, 3, vestHi, OUT, 1.8);
  // belt
  fillRR(ctx, -19, -44, 38, 9, 3.5, '#6d4426', OUT, 2.4);
  fillRR(ctx, -5, -45.5, 11, 11, 3, '#ffcb47', '#6b4418', 2.2);
  // scarf
  const wv = Math.sin(t * 7) * 6;
  ctx.beginPath();
  ctx.moveTo(-6, -77); ctx.quadraticCurveTo(-30, -82 + wv, -50, -66 + wv * 1.4);
  ctx.quadraticCurveTo(-38, -62 + wv, -30, -55 + wv * 0.6); ctx.quadraticCurveTo(-18, -64, -4, -68); ctx.closePath();
  ctx.fillStyle = scarfA; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, -78); ctx.quadraticCurveTo(-24, -92 + wv * 0.6, -44, -80 + wv);
  ctx.quadraticCurveTo(-30, -76 + wv, -20, -68); ctx.quadraticCurveTo(-12, -70, -4, -70); ctx.closePath();
  ctx.fillStyle = scarfB; ctx.fill(); ctx.stroke();
  fillRR(ctx, -12, -82, 27, 12, 6, scarfC, OUT, 2.8);
  // front arm
  drawArm(ctx, 17, -67, p.armF, 22, 10, shirt, c.skin);
  // head
  ctx.save();
  ctx.translate(2, -94); ctx.rotate(p.headTilt);
  // hair behind
  circle(ctx, -17, 3, 9, hair, OUT, 2.8);
  circle(ctx, 18, 2, 8, hair, OUT, 2.8);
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
  const oc = outfitColors(opts.outfit || DEFAULT_OUTFIT);
  const main = oc.main || '#8c6bff';
  const main2 = oc.main2 || '#5b3bc4';
  const shirt = oc.shirt || '#f3ebff';
  const pantsA = oc.pants || '#4b3a8f';
  const pantsB = oc.pants2 || '#5b47a8';
  const bootA = oc.boots || '#6a4fc4';
  const bootB = oc.boots2 || '#8368e0';
  const trim = oc.accent || '#ffd166';
  const hatBrim = oc.main2 || '#5b3bc4';
  const hatTop = oc.main2 || '#a58bff';
  const hatBottom = oc.main2 || '#6c49e0';
  const hairA = oc.hair || '#c7b2ff';
  const hairB = oc.hair2 || '#d7c7ff';
  drawShadow(ctx);
  // long back hair
  const sway = Math.sin(t * 3 + 1) * 8 + (p.lean < 0 ? 6 : 0);
  ctx.beginPath();
  ctx.moveTo(-16, -98); ctx.quadraticCurveTo(-38, -78, -34 + sway, -32);
  ctx.quadraticCurveTo(-20 + sway, -26, -8, -40); ctx.lineTo(-4, -84); ctx.closePath();
  ctx.fillStyle = hairA; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
  line(ctx, -25, -78, -24 + sway * 0.6, -38, 'rgba(255,255,255,0.35)', 3);
  // back arm
  drawArm(ctx, -16, -66, p.armB, 21, 9.5, main, c.skin);
  // legs
  drawLeg(ctx, -8, -36, p.legB, pantsA, bootA);
  drawLeg(ctx, 8, -36, p.legF, pantsB, bootB);
  // skirt
  ctx.beginPath();
  ctx.moveTo(-17, -52); ctx.quadraticCurveTo(-30, -36, -25, -27); ctx.quadraticCurveTo(0, -20, 25, -27); ctx.quadraticCurveTo(30, -36, 17, -52); ctx.closePath();
  const sg = ctx.createLinearGradient(0, -52, 0, -22);
  sg.addColorStop(0, main); sg.addColorStop(1, main2);
  ctx.fillStyle = sg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
  // gold trim on skirt
  ctx.beginPath(); ctx.moveTo(-25, -28); ctx.quadraticCurveTo(0, -21, 25, -28); ctx.strokeStyle = trim; ctx.lineWidth = 4; ctx.stroke();
  // torso
  fillRR(ctx, -16, -73, 32, 26, 11, main, OUT, 3.2);
  fillRR(ctx, -17, -75, 34, 10, 5, shirt, OUT, 2.6);
  fillRR(ctx, -4, -75, 8, 10, 3, trim, OUT, 2);
  star(ctx, 0, -58, 9, 3.8, '#ffe27a', '#6b4418', 1.8);
  fillRR(ctx, -17, -46, 34, 7, 3, trim, OUT, 2.2);
  // front arm + star wand
  const [hx, hy] = armEnd(16, -66, 21, p.armF);
  drawArm(ctx, 16, -66, p.armF, 21, 9.5, main, c.skin);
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
  circle(ctx, -16, -4, 10, hairB, OUT, 2.8);
  ctx.beginPath(); ctx.moveTo(-22, -4); ctx.quadraticCurveTo(-16, -26, 2, -24); ctx.quadraticCurveTo(20, -25, 24, -4); ctx.quadraticCurveTo(12, -13, 4, -15); ctx.quadraticCurveTo(-8, -12, -22, -4); ctx.closePath();
  ctx.fillStyle = hairB; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
  drawEyes(ctx, p.eyes, 8.5, 2, true);
  drawMouth(ctx, p.mouth);
  // earrings
  star(ctx, -21, 10, 4, 1.8, '#ffe27a', OUT, 1.6);
  // witch hat
  ctx.save();
  ctx.rotate(0.08);
  ellipse(ctx, 0, -15, 38, 11, hatBrim, OUT, 3.4);
  ctx.beginPath();
  ctx.moveTo(-22, -17); ctx.quadraticCurveTo(-12, -44, 2, -60); ctx.quadraticCurveTo(22, -46, 20, -17); ctx.closePath();
  const hg = ctx.createLinearGradient(0, -60, 0, -15);
  hg.addColorStop(0, hatTop); hg.addColorStop(1, hatBottom);
  ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.stroke();
  // hat tip curl
  ctx.beginPath(); ctx.moveTo(2, -58); ctx.quadraticCurveTo(24, -66, 30, -50); ctx.quadraticCurveTo(22, -58, 12, -56); ctx.closePath();
  ctx.fillStyle = hatTop; ctx.fill(); ctx.stroke();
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
  const oc = outfitColors(opts.outfit || DEFAULT_OUTFIT);
  const overalls = oc.main || '#3d69bb';
  const overallsDark = oc.main2 || '#2f55a0';
  const shirt = oc.shirt || '#ffefcf';
  const pantsA = oc.pants || '#3c5fa8';
  const pantsB = oc.pants2 || '#4670c2';
  const bootA = oc.boots || '#7a4a2a';
  const bootB = oc.boots2 || '#8a5631';
  const band = oc.accent || '#ef4b5b';
  const band2 = oc.accent2 || '#ff6f7a';
  const hair = oc.hair || '#f08a3c';
  const hairHi = oc.hair2 || '#ffb45e';
  const brow = oc.hair || '#8a4d1d';
  const mustache = oc.hair ? (oc.hair2 || oc.hair) : '#ff9b4a';
  drawShadow(ctx);
  // back arm (big)
  drawArm(ctx, -24, -67, p.armB, 24, 15, c.skin, c.skin);
  // legs (sturdy)
  drawLeg(ctx, -11, -37, p.legB, pantsA, bootA, 29, 14);
  drawLeg(ctx, 11, -37, p.legF, pantsB, bootB, 29, 14);
  // torso overalls
  fillRR(ctx, -23, -75, 46, 40, 14, overalls, OUT, 3.4);
  fillRR(ctx, -14, -75, 28, 14, 5, shirt, OUT, 2.6);
  // straps
  fillRR(ctx, -19, -75, 8, 22, 3, overallsDark, OUT, 2);
  fillRR(ctx, 11, -75, 8, 22, 3, overallsDark, OUT, 2);
  circle(ctx, -15, -56, 4, '#ffcb47', OUT, 1.8); circle(ctx, 15, -56, 4, '#ffcb47', OUT, 1.8);
  fillRR(ctx, -23, -45, 46, 10, 4, '#6d4426', OUT, 2.6);
  fillRR(ctx, -7, -46.5, 14, 13, 4, '#ffcb47', '#6b4418', 2.4);
  // chest pocket
  fillRR(ctx, -9, -37, 18, 11, 4, overallsDark, OUT, 2.2);
  // front arm
  drawArm(ctx, 24, -67, p.armF, 24, 15, c.skin, c.skin);
  // head
  ctx.save();
  ctx.translate(0, -97); ctx.rotate(p.headTilt);
  // back hair tuft
  circle(ctx, -18, -2, 8, hair, OUT, 2.8);
  drawFaceBase(ctx, c.skin, { noBlush: true });
  // beard
  ctx.beginPath();
  ctx.moveTo(-21, 9); ctx.quadraticCurveTo(-24, 34, 0, 35); ctx.quadraticCurveTo(24, 34, 21, 9);
  ctx.quadraticCurveTo(14, 20, 8, 12); ctx.quadraticCurveTo(0, 22, -8, 12); ctx.quadraticCurveTo(-14, 20, -21, 9); ctx.closePath();
  ctx.fillStyle = hair; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
  // beard highlights
  line(ctx, -10, 24, -6, 30, hairHi, 2.6); line(ctx, 8, 25, 5, 31, hairHi, 2.6);
  // red headband
  ctx.beginPath(); ctx.moveTo(-23, -11); ctx.quadraticCurveTo(0, -18, 23, -11); ctx.lineTo(22, -3); ctx.quadraticCurveTo(0, -10, -22, -3); ctx.closePath();
  ctx.fillStyle = band; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
  const wv = Math.sin(t * 6) * 5;
  poly(ctx, [[-22, -9], [-42, -18 + wv], [-36, -4 + wv * 0.5]], band, OUT, 2.6);
  poly(ctx, [[-22, -6], [-40, -2 + wv * 0.3], [-34, 6 + wv * 0.4]], band2, OUT, 2.6);
  // tiny top hair
  ctx.beginPath(); ctx.moveTo(-7, -18); ctx.quadraticCurveTo(-2, -31, 3, -20); ctx.quadraticCurveTo(8, -29, 11, -17); ctx.closePath();
  ctx.fillStyle = hair; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.6; ctx.stroke();
  // eyes + bushy brows
  drawEyes(ctx, p.eyes, 9, 0, false);
  ctx.strokeStyle = brow; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-15, -8); ctx.lineTo(-4, -5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(15, -8); ctx.lineTo(4, -5); ctx.stroke();
  // nose
  ellipse(ctx, 1, 6, 6.5, 5.2, '#f5a97f', OUT, 2.4);
  // mustache
  ctx.beginPath(); ctx.moveTo(0, 11); ctx.quadraticCurveTo(-12, 9, -17, 17); ctx.quadraticCurveTo(-8, 21, 0, 14); ctx.quadraticCurveTo(8, 21, 17, 17); ctx.quadraticCurveTo(12, 9, 0, 11); ctx.closePath();
  ctx.fillStyle = mustache; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.6; ctx.stroke();
  if (p.mouth === 'shout' || p.mouth === 'openSmile' || p.mouth === 'o') drawMouth(ctx, p.mouth, 20);
  ctx.restore();
}

// ---------- ZIPPY THE INVENTOR ----------
function drawZippy(ctx, p, t, opts) {
  const c = CHARACTERS[3].colors;
  const oc = outfitColors(opts.outfit || DEFAULT_OUTFIT);
  const main = oc.main || '#22c7c1';
  const main2 = oc.main2 || '#3adbd5';
  const sleeveBack = oc.main || '#1fb7b2';
  const pantsA = oc.pants || '#1b8f9a';
  const pantsB = oc.pants2 || '#22a6ad';
  const bootA = oc.boots || '#58617d';
  const bootB = oc.boots2 || '#6d7897';
  const hair = oc.hair || '#ff9a3d';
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
  drawArm(ctx, -15, -65, p.armB, 20, 9.5, sleeveBack, c.skin);
  // legs
  drawLeg(ctx, -7, -35, p.legB, pantsA, bootA, 28, 11);
  drawLeg(ctx, 7, -35, p.legF, pantsB, bootB, 28, 11);
  // torso
  fillRR(ctx, -16, -72, 32, 38, 12, main, OUT, 3.2);
  fillRR(ctx, -16, -72, 32, 13, 8, main2, OUT, 2.6);
  line(ctx, 0, -58, 0, -40, '#0f6f7a', 2.6);
  circle(ctx, 0, -46, 2.4, '#ffd166', OUT, 1.5);
  // utility belt + pouches
  fillRR(ctx, -17, -44, 34, 9, 3.5, '#6d4426', OUT, 2.4);
  fillRR(ctx, -15, -36, 11, 14, 4, '#ffb84d', OUT, 2.2);
  fillRR(ctx, 5, -36, 12, 12, 4, '#b8803f', OUT, 2.2);
  fillRR(ctx, -3, -45, 8, 10, 2.5, '#ffd166', '#6b4418', 2);
  // front arm + gadget
  const [hx, hy] = armEnd(15, -65, 20, p.armF);
  drawArm(ctx, 15, -65, p.armF, 20, 9.5, main, c.skin, '#ffb84d');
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
    poly(ctx, [[Math.cos(a) * 16, -16 + Math.sin(a) * 10], [Math.cos(a) * 29 + 4, -30 + Math.sin(a) * 20], [Math.cos(a + 0.2) * 20, -10 + Math.sin(a + 0.2) * 10]], hair, OUT, 2.8);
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
  const oc = outfitColors(opts.outfit || DEFAULT_OUTFIT);
  const main = oc.main || '#3f35a0';
  const dressTop = oc.main || '#4a3bb5';
  const dressBottom = oc.main2 || '#2a2268';
  const pantsA = oc.pants || '#2c2a6e';
  const pantsB = oc.pants2 || '#37348a';
  const bootA = oc.boots || '#ff7ad9';
  const bootB = oc.boots2 || '#ff9ae5';
  const ribbon = oc.accent || '#ff7ad9';
  const capeA = oc.accent || '#ff7ad9';
  const capeB = oc.main2 || '#8c6bff';
  const capeC = oc.main || '#3a2a8c';
  const hairA = oc.hair || '#e8dcff';
  const hairB = oc.hair2 || '#efe5ff';
  drawShadow(ctx);
  // star cape behind
  const wave = Math.sin(t * 3.2) * 8;
  ctx.beginPath();
  ctx.moveTo(-14, -74); ctx.quadraticCurveTo(-46, -62, -46 + wave, -22);
  ctx.quadraticCurveTo(-28 + wave, -28, -20, -32); ctx.quadraticCurveTo(-10, -40, -8, -70); ctx.closePath();
  const cg = ctx.createLinearGradient(-46, -70, 0, -24);
  cg.addColorStop(0, capeA); cg.addColorStop(0.55, capeB); cg.addColorStop(1, capeC);
  ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
  star(ctx, -30 + wave * 0.5, -48, 4.5, 1.9, '#ffe66d', OUT, 1.4);
  star(ctx, -36 + wave * 0.4, -32, 3.2, 1.4, '#b9f8ff');
  // back hair
  ctx.beginPath();
  ctx.moveTo(-14, -98); ctx.quadraticCurveTo(-34, -72, -28 + wave * 0.4, -34);
  ctx.quadraticCurveTo(-12 + wave * 0.4, -40, -4, -60); ctx.lineTo(-2, -86); ctx.closePath();
  ctx.fillStyle = hairA; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.stroke();
  // back arm
  drawArm(ctx, -15, -66, p.armB, 20, 9, main, '#ffe0cc', ribbon);
  // legs
  drawLeg(ctx, -7, -36, p.legB, pantsA, bootA, 28, 10.5);
  drawLeg(ctx, 7, -36, p.legF, pantsB, bootB, 28, 10.5);
  // dress / skirt
  ctx.beginPath();
  ctx.moveTo(-16, -52); ctx.quadraticCurveTo(-31, -34, -24, -26); ctx.lineTo(-10, -20); ctx.lineTo(0, -27); ctx.lineTo(10, -20); ctx.lineTo(24, -26); ctx.quadraticCurveTo(31, -34, 16, -52); ctx.closePath();
  const dg = ctx.createLinearGradient(0, -52, 0, -20);
  dg.addColorStop(0, dressTop); dg.addColorStop(1, dressBottom);
  ctx.fillStyle = dg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-24, -27); ctx.lineTo(-10, -20); ctx.lineTo(0, -27); ctx.lineTo(10, -20); ctx.lineTo(24, -27); ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 3.4; ctx.stroke();
  // torso
  fillRR(ctx, -15, -73, 30, 26, 10, main, OUT, 3.2);
  fillRR(ctx, -16, -75, 32, 9, 4.5, ribbon, OUT, 2.4);
  star(ctx, 0, -57, 9, 3.8, '#ffe66d', '#6b4418', 1.8);
  // sash
  ctx.beginPath(); ctx.moveTo(-14, -68); ctx.lineTo(12, -46); ctx.strokeStyle = ribbon; ctx.lineWidth = 5; ctx.stroke();
  // front arm + star wand
  const [hx, hy] = armEnd(15, -66, 20, p.armF);
  drawArm(ctx, 15, -66, p.armF, 20, 9, main, '#ffe0cc', ribbon);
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
  ctx.fillStyle = hairB; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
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

const DRAWERS = { max: drawRobot, luna: drawRobot, rocky: drawRobot, zippy: drawRobot, nova: drawRobot };

// ---------- Aksesori pakaian (digambar di belakang / depan karakter) ----------
function drawAccessoryBack(ctx, outfit, t) {
  if (outfit.accessory === 'cape') {
    const wave = Math.sin(t * 3.4) * 6;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-12, -78);
    ctx.quadraticCurveTo(-40, -70, -56 - wave * 0.4, -30 + wave * 0.3);
    ctx.quadraticCurveTo(-46, -24, -36, -28 + wave * 0.5);
    ctx.quadraticCurveTo(-40, -14, -28 - wave * 0.3, -10);
    ctx.quadraticCurveTo(-14, -24, 2, -40);
    ctx.lineTo(10, -74);
    ctx.closePath();
    const g = ctx.createLinearGradient(-10, -80, -50, -10);
    g.addColorStop(0, '#ff6b7a'); g.addColorStop(0.6, '#d92d4a'); g.addColorStop(1, '#8f1f3c');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -76); ctx.quadraticCurveTo(-38, -66, -52 - wave * 0.4, -31 + wave * 0.3);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();
  } else if (outfit.accessory === 'wings') {
    const flap = Math.sin(t * 5) * 0.16;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 10, -64);
      ctx.rotate(side * (0.1 + flap));
      ctx.scale(side, 1);
      const g = ctx.createLinearGradient(0, -30, 54, 14);
      g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(150,230,255,0.85)');
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(20, -36, 56, -34);
      ctx.quadraticCurveTo(44, -14, 52, -2); ctx.quadraticCurveTo(36, 2, 34, 14);
      ctx.quadraticCurveTo(18, 8, 0, 16); ctx.closePath();
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
      line(ctx, 8, -2, 30, -22, 'rgba(90,160,220,0.55)', 2.4);
      line(ctx, 10, 4, 34, -8, 'rgba(90,160,220,0.55)', 2.4);
      star(ctx, 30, -20, 5, 2.1, 'rgba(255,240,160,0.95)');
      ctx.restore();
    }
  }
}

function drawAccessoryFront(ctx, outfit, t) {
  if (outfit.accessory === 'halo') {
    const bob = Math.sin(t * 2.6) * 2.5;
    glow(ctx, 0, -140 + bob, 34, '#ffe27a', 0.5);
    ctx.save();
    ctx.translate(0, -140 + bob);
    ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(0, 0, 22, 7, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 0, 22, 7, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(-4, -1.5, 12, 3.4, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  } else if (outfit.accessory === 'sparkles') {
    const cols = ['#ffe27a', '#7df3ff', '#ff9ad8'];
    for (let i = 0; i < 3; i++) {
      const a = t * 2.1 + i * (TAU / 3);
      const sx = Math.cos(a) * 44;
      const sy = -56 + Math.sin(a) * 26;
      const tw = 0.7 + 0.3 * Math.sin(t * 6 + i * 2);
      glow(ctx, sx, sy, 13, cols[i], 0.45);
      star(ctx, sx, sy, 6.2 * tw, 2.6 * tw, cols[i], OUT, 1.6);
    }
  }
}

// ---------- Public character renderer ----------
export function drawCharacter(ctx, charId, x, y, state, t, opts = {}) {
  const id = DRAWERS[charId] ? charId : 'max';
  const charObj = CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
  const outfit = normalizeOutfit(opts.outfit || ACTIVE_OUTFIT);
  const o = { ...opts, outfit, charId: id, charColors: charObj.colors };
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
    DRAWERS[id](ctx, sp, t, o);
    // speed lines
    for (let i = 0; i < 3; i++) line(ctx, -58 - i * 8, -70 + i * 12, -34 - i * 8, -70 + i * 12, 'rgba(255,255,255,0.65)', 3.4);
  } else if (state === 'downed') {
    ctx.globalAlpha = 0.72 + Math.sin(t * 8) * 0.12;
    ctx.translate(0, -6);
    ctx.rotate(-1.25);
    const dp = { ...p, eyes: 'closed', mouth: 'o', armF: 1.2, armB: -1.0, legF: 0.2, legB: -0.2, bob: 0, lean: 0 };
    DRAWERS[id](ctx, dp, t, o);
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
    drawAccessoryBack(ctx, outfit, t);
    DRAWERS[id](ctx, p, t, o);
    drawAccessoryFront(ctx, outfit, t);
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
  drawCharacter(ctx, charId, 0, 0, opts.state || 'idle', t + (opts.phase || 0), { facing: 1, scale: scale / 0.88, noScaleFix: true, outfit: opts.outfit });
  ctx.restore();
  if (opts.grey) {
    ctx.fillStyle = 'rgba(12,10,30,0.55)'; ctx.fillRect(0, 0, w, h);
  }
}

function drawRobot(ctx, p, t, opts) {
  const oc = outfitColors(opts.outfit || DEFAULT_OUTFIT);
  const cc = (opts.charColors) || { main: '#7df3ff', accent: '#ffd166' };
  const bodyMain = oc.main || cc.main || '#4da8ff';
  const bodyHi = oc.main2 || cc.accent || '#7df3ff';
  const dark = '#1f2a44';
  const metal = '#9aa7c7';
  const metalHi = '#dce3f2';
  const accent = oc.accent || cc.accent || '#ffd166';
  const bootA = oc.boots || '#2f3345';
  const bootB = oc.boots2 || '#4b5068';
  drawShadow(ctx);
  // back rocket / thruster
  fillRR(ctx, -26, -78, 16, 26, 6, dark, OUT, 2.6);
  fillRR(ctx, -24, -76, 12, 22, 5, metal, OUT, 2);
  const flame = 0.6 + 0.4 * Math.sin(t * 12);
  ctx.save();
  ctx.translate(-18, -52);
  const fg = ctx.createLinearGradient(0, 0, 0, 18);
  fg.addColorStop(0, '#fff6dc'); fg.addColorStop(0.4, '#ff9b4a'); fg.addColorStop(1, 'rgba(255,90,60,0)');
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(0, 10 + flame * 6, 6, 0); ctx.closePath();
  ctx.fillStyle = fg; ctx.fill();
  ctx.restore();
  // back arm
  const armLen = 22;
  const bx = -16 + Math.sin(p.armB) * armLen;
  const by = -64 + Math.cos(p.armB) * armLen;
  limb(ctx, -16, -64, -16 + Math.sin(p.armB)*armLen*0.6, -64 + Math.cos(p.armB)*armLen*0.6, 9, dark);
  limb(ctx, -16 + Math.sin(p.armB)*armLen*0.6, -64 + Math.cos(p.armB)*armLen*0.6, bx, by, 7.5, metal);
  circle(ctx, bx, by, 5, metalHi, OUT, 2);
  // legs
  const drawRobotLeg = (px, angle) => {
    const ex = px + Math.sin(angle) * 26;
    const ey = -38 + Math.cos(angle) * 26;
    limb(ctx, px, -38, ex, ey, 10, dark);
    circle(ctx, ex, ey, 5.5, metal, OUT, 2.2);
    const ex2 = ex + Math.sin(angle) * 0.4 * 18;
    const ey2 = ey + 18;
    limb(ctx, ex, ey, ex2, ey2, 8, metal);
    ctx.save();
    ctx.translate(ex2, ey2);
    fillRR(ctx, -9, -4, 18, 9, 4, bootA, OUT, 2.4);
    fillRR(ctx, -9, -4, 18, 4, 2, bootB, null);
    ctx.restore();
  };
  drawRobotLeg(-8, p.legB);
  drawRobotLeg(8, p.legF);
  // torso
  fillRR(ctx, -16, -58, 32, 18, 7, dark, OUT, 2.8);
  fillRR(ctx, -14, -56, 28, 14, 6, metal, OUT, 2);
  fillRR(ctx, -20, -86, 40, 32, 10, bodyMain, OUT, 3.4);
  fillRR(ctx, -14, -82, 28, 20, 7, bodyHi, OUT, 2.6);
  const pulse = 0.7 + 0.3 * Math.sin(t * 4);
  glow(ctx, 0, -72, 14, accent, 0.5 * pulse);
  circle(ctx, 0, -72, 7, accent, OUT, 2.4);
  circle(ctx, -1.5, -73.5, 2.2, 'rgba(255,255,255,0.7)');
  for (let i = 0; i < 3; i++) {
    fillRR(ctx, -18, -80 + i * 6, 4, 4, 1.5, metalHi, null);
    fillRR(ctx, 14, -80 + i * 6, 4, 4, 1.5, metalHi, null);
  }
  // front arm
  const fx = 16 + Math.sin(p.armF) * armLen;
  const fy = -64 + Math.cos(p.armF) * armLen;
  limb(ctx, 16, -64, 16 + Math.sin(p.armF)*armLen*0.6, -64 + Math.cos(p.armF)*armLen*0.6, 9, dark);
  limb(ctx, 16 + Math.sin(p.armF)*armLen*0.6, -64 + Math.cos(p.armF)*armLen*0.6, fx, fy, 7.5, metal);
  circle(ctx, fx, fy, 5, metalHi, OUT, 2);
  // head
  ctx.save();
  ctx.translate(0, -92 + (p.bob || 0) * 0.3);
  ctx.rotate((p.headTilt || 0));
  fillRR(ctx, -6, 0, 12, 8, 3, metal, OUT, 2);
  fillRR(ctx, -20, -26, 40, 28, 10, dark, OUT, 3.2);
  fillRR(ctx, -18, -24, 36, 24, 9, bodyMain, OUT, 2.6);
  const visorG = ctx.createLinearGradient(-14, -16, 14, -4);
  visorG.addColorStop(0, '#0a1430'); visorG.addColorStop(1, '#1f3a6b');
  fillRR(ctx, -15, -18, 30, 12, 5, visorG, OUT, 2);
  const eyeY = -12;
  for (const side of [-1, 1]) {
    const ex = side * 7;
    glow(ctx, ex, eyeY, 6, accent, 0.6);
    circle(ctx, ex, eyeY, 3.5, accent, null);
    circle(ctx, ex + 1, eyeY - 1, 1.2, 'rgba(255,255,255,0.85)');
  }
  line(ctx, 0, -26, 0, -36, metal, 2.6);
  circle(ctx, 0, -38, 3.5, accent, OUT, 2);
  for (let i = -2; i <= 2; i++) {
    line(ctx, i * 4 - 2, -4, i * 4 + 2, -4, metalHi, 1.8);
  }
  ctx.restore();
}
