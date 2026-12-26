// ============================================================
// Creatures - 16 cute monsters + 7 large three-phase bosses
// ============================================================
import { fillRR, circle, ellipse, poly, line, star, glow, hexA, OUT, TAU } from './artcore.js';

// ---------- small helpers ----------
function mShadow(ctx, rx = 24, ry = 6) {
  ellipse(ctx, 0, 0, rx, ry, 'rgba(20,12,40,0.26)');
}

function cuteEyes(ctx, x1, x2, y, r = 4.2, style = 'open', iris = OUT) {
  for (const x of [x1, x2]) {
    if (style === 'happy') {
      ctx.beginPath(); ctx.moveTo(x - r, y + 1); ctx.quadraticCurveTo(x, y - r * 1.6, x + r, y + 1);
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.lineCap = 'round'; ctx.stroke();
    } else if (style === 'hurt') {
      ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke();
    } else {
      ellipse(ctx, x, y, r + 1.4, r + 2.2, '#ffffff', OUT, 2.2);
      circle(ctx, x + 1, y + 0.8, r * 0.72, iris);
      circle(ctx, x - 0.2, y - 0.8, r * 0.26, '#ffffff');
    }
  }
}

function flame(ctx, x, y, s, t, c1 = '#ffb347', c2 = '#ff5e3a') {
  ctx.save();
  ctx.translate(x, y);
  const w = Math.sin(t * 12) * 3 * s;
  ctx.beginPath();
  ctx.moveTo(-12 * s, 0); ctx.quadraticCurveTo(-14 * s, -18 * s, w, -34 * s);
  ctx.quadraticCurveTo(14 * s, -16 * s, 12 * s, 0); ctx.closePath();
  ctx.fillStyle = c2; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6 * s, 0); ctx.quadraticCurveTo(-7 * s, -10 * s, w * 0.6, -21 * s);
  ctx.quadraticCurveTo(8 * s, -9 * s, 6 * s, 0); ctx.closePath();
  ctx.fillStyle = c1; ctx.fill();
  ctx.restore();
}

function blobBody(ctx, w, h, c1, c2) {
  ctx.beginPath();
  ctx.moveTo(-w, 0);
  ctx.bezierCurveTo(-w * 1.05, -h * 0.7, -w * 0.55, -h, 0, -h);
  ctx.bezierCurveTo(w * 0.55, -h, w * 1.05, -h * 0.7, w, 0);
  ctx.quadraticCurveTo(w * 0.9, 5, w * 0.5, 2);
  ctx.quadraticCurveTo(w * 0.2, 6, 0, 2);
  ctx.quadraticCurveTo(-w * 0.3, 6, -w * 0.55, 2);
  ctx.quadraticCurveTo(-w * 0.9, 5, -w, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -h, 0, 4);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
}

// ============================================================
// MONSTERS
// ============================================================
const M_DRAW = {
  slime(ctx, o) {
    const t = o.t, hop = Math.abs(Math.sin(t * 4.2)) * 7;
    const sq = 1 + Math.sin(t * 8.4) * 0.06;
    mShadow(ctx, 24 - hop * 0.4, 5);
    ctx.translate(0, -hop);
    ctx.scale(1 / sq, sq);
    blobBody(ctx, 25, 42, '#a6ff9c', '#3fcb6b');
    ellipse(ctx, -9, -29, 8, 4.5, 'rgba(255,255,255,0.5)', null, 0, -0.4);
    // sprout
    line(ctx, 2, -42, 4, -51, '#2b7a4a', 3.2);
    ellipse(ctx, 10, -51, 8, 4.5, '#7ed957', OUT, 2.2, -0.6);
    ellipse(ctx, -3, -51, 7, 4, '#a8f08a', OUT, 2.2, 0.5);
    cuteEyes(ctx, -8, 9, -22, 5, o.state === 'hurt' ? 'hurt' : o.state === 'attack' ? 'happy' : 'open');
    ctx.beginPath(); ctx.arc(1, -13, 5, 0.12 * Math.PI, 0.88 * Math.PI); ctx.strokeStyle = OUT; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke();
    ellipse(ctx, -15, -15, 4, 2.6, 'rgba(255,120,140,0.4)'); ellipse(ctx, 16, -15, 4, 2.6, 'rgba(255,120,140,0.4)');
    // bubbles inside jelly + sparkle
    circle(ctx, -9 + Math.sin(t * 2.2) * 2, -19 - ((t * 18) % 18), 2.6, 'rgba(255,255,255,0.4)');
    circle(ctx, 6 + Math.cos(t * 2) * 2, -14 - ((t * 14 + 6) % 16), 2.0, 'rgba(220,255,240,0.45)');
    star(ctx, 15, -35 + Math.sin(t * 4) * 2, 4, 1.7, 'rgba(255,250,200,0.85)');
    // drips
    circle(ctx, -19, -3 + Math.sin(t * 5) * 1.5, 3, '#58db86');
    circle(ctx, 20, -2 + Math.cos(t * 5) * 1.5, 2.4, '#58db86');
  },

  spider(ctx, o) {
    const t = o.t, cyc = t * 9;
    mShadow(ctx, 27, 6);
    ctx.translate(0, Math.abs(Math.sin(cyc)) * -2);
    // legs (4 per side)
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < 4; i++) {
      const kx = -15 - i * 5, ky = -18 - i * 2;
      const sw = Math.sin(cyc + i * 1.6) * 5;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * kx, ky);
        ctx.quadraticCurveTo(side * (Math.abs(kx) + 11), ky - 12, side * (Math.abs(kx) + 16), ky + 9 + sw);
        ctx.strokeStyle = OUT; ctx.lineWidth = 7; ctx.stroke();
        ctx.strokeStyle = '#7d55d9'; ctx.lineWidth = 3.4; ctx.stroke();
      }
    }
    // abdomen
    ellipse(ctx, 11, -22, 20, 17, '#9b6bff', OUT, 3.2);
    ellipse(ctx, 15, -27, 7, 4, 'rgba(255,255,255,0.3)', null, 0, -0.4);
    // web pattern
    line(ctx, 6, -30, 22, -14, 'rgba(60,35,120,0.5)', 2.4); line(ctx, 20, -32, 8, -13, 'rgba(60,35,120,0.5)', 2.4);
    // head
    ellipse(ctx, -11, -20, 17, 15, '#b28cff', OUT, 3.2);
    cuteEyes(ctx, -18, -5, -22, 4.6, o.state === 'hurt' ? 'hurt' : 'open');
    circle(ctx, -19, -29, 2.2, '#ffffff', OUT, 1.4); circle(ctx, -4, -29, 2.2, '#ffffff', OUT, 1.4);
    if (o.state === 'attack') {
      poly(ctx, [[-15, -14], [-11, -6], [-8, -14]], '#ffffff', OUT, 2);
      poly(ctx, [[-8, -14], [-4, -6], [0, -14]], '#ffffff', OUT, 2);
    } else {
      ctx.beginPath(); ctx.arc(-11, -14, 4.4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.stroke();
    }
    // extra tiny eyes + abdomen star marking
    circle(ctx, -23, -24, 1.8, '#ffffff', OUT, 1.2); circle(ctx, 0, -24, 1.8, '#ffffff', OUT, 1.2);
    circle(ctx, -15, -29 - Math.abs(Math.sin(cyc)) * 2, 2.2, 'rgba(255,240,160,0.85)');
    star(ctx, 13, -22, 5, 2.2, 'rgba(255,225,120,0.75)');
  },

  mushroom(ctx, o) {
    const t = o.t, cyc = t * 8;
    mShadow(ctx, 25, 6);
    ctx.translate(0, -Math.abs(Math.sin(cyc)) * 3);
    // feet
    fillRR(ctx, -16, -8, 12, 10, 5, '#e8c89a', OUT, 2.8);
    fillRR(ctx, 4, -8, 12, 10, 5, '#e8c89a', OUT, 2.8);
    // stem body
    fillRR(ctx, -15, -34, 30, 30, 12, '#f7e3bd', OUT, 3.2);
    // arms
    circle(ctx, -20, -22, 5.5, '#f7e3bd', OUT, 2.4); circle(ctx, 20, -22, 5.5, '#f7e3bd', OUT, 2.4);
    // cap
    ctx.beginPath();
    ctx.moveTo(-30, -32); ctx.quadraticCurveTo(-32, -58, 0, -58); ctx.quadraticCurveTo(32, -58, 30, -32); ctx.quadraticCurveTo(0, -26, -30, -32); ctx.closePath();
    const g = ctx.createLinearGradient(0, -58, 0, -28); g.addColorStop(0, '#ff8a80'); g.addColorStop(1, '#e64b56');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
    circle(ctx, -15, -45, 5.5, '#fff3d6', OUT, 2); circle(ctx, 12, -49, 6.5, '#fff3d6', OUT, 2); circle(ctx, 22, -38, 3.8, '#fff3d6', OUT, 1.8); circle(ctx, -3, -37, 3.5, '#fff3d6', OUT, 1.6);
    // face
    cuteEyes(ctx, -7, 8, -22, 4.2, o.state === 'hurt' ? 'hurt' : 'open');
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-13, -31); ctx.lineTo(-4, -27); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -31); ctx.lineTo(5, -27); ctx.stroke();
    if (o.state === 'attack') ellipse(ctx, 1, -14, 4.5, 5.5, '#5b2338', OUT, 2.2); else { ctx.beginPath(); ctx.arc(1, -17, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.lineWidth = 2.4; ctx.stroke(); }
    // spore puffs + cap shine
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.6 + i * 0.33) % 1;
      circle(ctx, -26 + i * 24, -62 - k * 26, 3.4 * (1 - k * 0.5), `rgba(255,236,170,${0.5 * (1 - k)})`);
    }
    ctx.beginPath(); ctx.ellipse(-11, -51, 10, 4, -0.35, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fill();
  },

  scorpion(ctx, o) {
    const t = o.t, cyc = t * 9;
    mShadow(ctx, 27, 6);
    ctx.translate(0, -Math.abs(Math.sin(cyc)) * 2);
    // legs
    for (let i = 0; i < 3; i++) {
      const lx = -10 + i * 10;
      for (const side of [-1, 1]) {
        const sw = Math.sin(cyc + i + (side < 0 ? 0 : 3.14)) * 3;
        line(ctx, lx, -13, lx + side * 12, -3 + sw, OUT, 6.5);
        line(ctx, lx, -13, lx + side * 12, -3 + sw, '#ff9f45', 3.2);
      }
    }
    // tail
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(12, -22); ctx.quadraticCurveTo(36, -34, 28, -58 + Math.sin(t * 5) * 4); ctx.quadraticCurveTo(24, -66, 18, -58 + Math.sin(t * 5 + 0.6) * 4);
    ctx.strokeStyle = OUT; ctx.lineWidth = 14; ctx.stroke(); ctx.strokeStyle = '#ffb45e'; ctx.lineWidth = 8; ctx.stroke();
    // stinger
    circle(ctx, 18, -58 + Math.sin(t * 5 + 0.6) * 4, 8, '#ff6b5e', OUT, 2.8);
    poly(ctx, [[13, -61], [6, -68], [19, -65]], '#fff3d6', OUT, 2.2);
    // body
    ellipse(ctx, 0, -22, 22, 16, '#ffa74f', OUT, 3.2);
    ellipse(ctx, -3, -27, 8, 4, 'rgba(255,255,255,0.35)', null, 0, -0.3);
    for (let i = 0; i < 3; i++) line(ctx, -12 + i * 9, -36, -9 + i * 9, -28, '#c76b22', 2.4);
    // claws
    const snap = o.state === 'attack' ? 5 : 0;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 21, -22); ctx.rotate(side * (0.1 + snap * 0.03));
      line(ctx, 0, 0, side * 10, -8, OUT, 11); line(ctx, 0, 0, side * 10, -8, '#ffa74f', 6);
      ellipse(ctx, side * 13, -13, 11, 8, '#ffbe6b', OUT, 2.8, side * 0.4);
      poly(ctx, [[side * 19, -19], [side * 11, -22 - snap], [side * 13, -12]], '#ffbe6b', OUT, 2.2);
      ctx.restore();
    }
    // eyes
    cuteEyes(ctx, -8, 5, -25, 4.4, o.state === 'hurt' ? 'hurt' : 'open');
    ctx.beginPath(); ctx.arc(-1, -17, 4.2, 0.1 * Math.PI, 0.9 * Math.PI); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.stroke();
    // glowing stinger + armor glints
    glow(ctx, 18, -58 + Math.sin(t * 5 + 0.6) * 4, 18, '#ff7a5e', 0.5);
    line(ctx, -12, -30, -4, -33, 'rgba(255,255,255,0.45)', 2.4);
    line(ctx, 2, -31, 10, -33, 'rgba(255,255,255,0.35)', 2.2);
    star(ctx, -15, -36, 3.6, 1.5, 'rgba(255,240,180,0.8)');
  },

  snake(ctx, o) {
    const t = o.t, cyc = t * 6;
    mShadow(ctx, 25, 6);
    // coiled body
    ellipse(ctx, 2, -11, 23, 12, '#9fd14e', OUT, 3.2);
    ellipse(ctx, -4, -14, 13, 7, '#c6ec77', null);
    for (let i = 0; i < 3; i++) circle(ctx, -10 + i * 10, -17 - (i % 2) * 2, 2.6, '#7db23a');
    // raised hood/neck
    ctx.beginPath();
    ctx.moveTo(-10, -12); ctx.quadraticCurveTo(-26 + Math.sin(cyc) * 3, -38, -10 + Math.sin(cyc) * 4, -56);
    ctx.quadraticCurveTo(20, -54, 22 + Math.sin(cyc) * 3, -30); ctx.quadraticCurveTo(18, -16, 12, -12); ctx.closePath();
    const g = ctx.createLinearGradient(0, -56, 0, -12); g.addColorStop(0, '#b9e65a'); g.addColorStop(1, '#6fb23a');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
    // hood pattern
    ellipse(ctx, 4, -35, 11, 14, '#e9c95b', OUT, 2.2); ellipse(ctx, 4, -35, 6.5, 8.5, '#ff8a5c');
    // head
    ctx.save(); ctx.translate(-4 + Math.sin(cyc) * 4, -52); ctx.rotate(Math.sin(cyc) * 0.08);
    ellipse(ctx, 0, 0, 17, 13, '#c6ec77', OUT, 3.2);
    cuteEyes(ctx, -7, 6, -3, 4.4, o.state === 'hurt' ? 'hurt' : 'open');
    // tongue
    const tl = 8 + Math.abs(Math.sin(t * 6)) * 8;
    ctx.beginPath(); ctx.moveTo(-1, 6); ctx.lineTo(-1, 6 + tl); ctx.lineTo(-6, 10 + tl); ctx.moveTo(-1, 6 + tl); ctx.lineTo(4, 10 + tl);
    ctx.strokeStyle = '#ff5a6e'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke();
    ellipse(ctx, -10, 4, 3, 2, 'rgba(255,120,140,0.4)');
    star(ctx, -4, -8, 4.2, 1.8, 'rgba(255,238,150,0.85)');
    line(ctx, -25, -38, -18, -42, 'rgba(255,255,255,0.35)', 2.2);
    ctx.restore();
  },

  golem(ctx, o) {
    const t = o.t, cyc = t * 3.5;
    mShadow(ctx, 30, 7);
    ctx.translate(0, Math.sin(cyc) * -2);
    // legs
    fillRR(ctx, -22, -16, 18, 18, 6, '#7f8a99', OUT, 3);
    fillRR(ctx, 4, -16, 18, 18, 6, '#97a3b3', OUT, 3);
    // arms
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 28, -50); ctx.rotate(side * Math.sin(cyc) * 0.12);
      fillRR(ctx, side < 0 ? -14 : -2, -6, 18, 38, 8, side < 0 ? '#8a96a6' : '#a6b2c2', OUT, 3.2);
      fillRR(ctx, side < 0 ? -17 : 1, 24, 24, 18, 8, side < 0 ? '#76818f' : '#929fb0', OUT, 3.2);
      ctx.restore();
    }
    // torso
    ctx.beginPath();
    ctx.moveTo(-28, -18); ctx.quadraticCurveTo(-34, -54, -20, -66); ctx.quadraticCurveTo(0, -74, 22, -66); ctx.quadraticCurveTo(35, -52, 28, -18); ctx.closePath();
    const g = ctx.createLinearGradient(0, -70, 0, -14); g.addColorStop(0, '#b3becc'); g.addColorStop(1, '#78838f');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.stroke();
    // moss and cracks
    ctx.beginPath(); ctx.ellipse(-8, -65, 18, 7, -0.1, 0, TAU); ctx.fillStyle = '#67b763'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.stroke();
    line(ctx, 8, -58, 16, -44, 'rgba(40,35,60,0.5)', 2.6); line(ctx, 16, -44, 8, -32, 'rgba(40,35,60,0.5)', 2.6);
    // face
    glow(ctx, -8, -44, 14, '#ffe27a', 0.4); glow(ctx, 8, -44, 14, '#ffe27a', 0.4);
    if (o.state === 'hurt') cuteEyes(ctx, -9, 9, -44, 4.4, 'hurt'); else { ellipse(ctx, -9, -44, 6, 5, '#ffe27a', OUT, 2.2); ellipse(ctx, 9, -44, 6, 5, '#ffe27a', OUT, 2.2); circle(ctx, -8, -43, 2.2, OUT); circle(ctx, 10, -43, 2.2, OUT); }
    fillRR(ctx, -11, -31, 22, 6, 3, '#5e6875', OUT, 2.2);
    line(ctx, -6, -28, -6, -25, '#c4cedb', 2); line(ctx, 0, -28, 0, -25, '#c4cedb', 2); line(ctx, 6, -28, 6, -25, '#c4cedb', 2);
    // glowing rune cracks + orbiting pebbles + moss flowers
    glow(ctx, 12, -46, 14, '#ffe27a', 0.45);
    line(ctx, 10, -52, 20, -64, '#ffe27a', 2.4);
    line(ctx, 20, -64, 14, -70, '#ffe27a', 2);
    for (let i = 0; i < 3; i++) {
      const a = t * 1.4 + i * (TAU / 3);
      circle(ctx, Math.cos(a) * 36, -36 + Math.sin(a) * 9, 3.4, '#9aa5b1', OUT, 1.8);
    }
    circle(ctx, -20, -62, 4, 'rgba(103,183,99,0.9)'); circle(ctx, -12, -67, 3, 'rgba(140,220,130,0.9)');
  },

  yeti(ctx, o) {
    const t = o.t, cyc = t * 4;
    const hop = Math.abs(Math.sin(cyc)) * 6;
    mShadow(ctx, 30 - hop * 0.5, 7);
    ctx.translate(0, -hop);
    // arms
    fillRR(ctx, -38, -44, 18, 36, 9, '#d7eefb', OUT, 3.2); fillRR(ctx, 20, -44, 18, 36, 9, '#eaf8ff', OUT, 3.2);
    // feet
    fillRR(ctx, -24, -13, 20, 15, 7, '#bfdff2', OUT, 3.2); fillRR(ctx, 5, -13, 20, 15, 7, '#d3edfc', OUT, 3.2);
    // fluffy body
    ctx.beginPath();
    ctx.moveTo(-26, -8); ctx.quadraticCurveTo(-38, -38, -24, -56); ctx.quadraticCurveTo(-32, -66, -16, -68);
    ctx.quadraticCurveTo(0, -78, 16, -68); ctx.quadraticCurveTo(32, -66, 24, -56); ctx.quadraticCurveTo(38, -38, 26, -8);
    ctx.quadraticCurveTo(0, 2, -26, -8); ctx.closePath();
    const g = ctx.createLinearGradient(0, -74, 0, -4); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c7e6f7');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.stroke();
    // face
    ellipse(ctx, 0, -44, 17, 15, '#7fc3ea', OUT, 2.8);
    // horns
    poly(ctx, [[-15, -56], [-22, -70], [-7, -61]], '#ffe9b8', OUT, 2.6); poly(ctx, [[15, -56], [22, -70], [7, -61]], '#ffe9b8', OUT, 2.6);
    cuteEyes(ctx, -7, 7, -47, 4.2, o.state === 'hurt' ? 'hurt' : 'open');
    ellipse(ctx, 0, -38, 5, 4, '#3f7fae', OUT, 2);
    poly(ctx, [[-9, -34], [-4, -29], [-1, -34]], '#ffffff', OUT, 1.8); poly(ctx, [[1, -34], [4, -29], [9, -34]], '#ffffff', OUT, 1.8);
    // fur tufts
    for (let i = 0; i < 4; i++) { line(ctx, -16 + i * 11, -22, -13 + i * 11, -14, 'rgba(70,120,160,0.35)', 2.4); }
    // frost breath + icy sparkles
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.7 + i * 0.33) % 1;
      circle(ctx, 16 + k * 22, -38 - k * 8 + Math.sin(t * 3 + i) * 2, 5 * (1 - k * 0.6), `rgba(220,246,255,${0.55 * (1 - k)})`);
    }
    star(ctx, -26, -60 + Math.sin(t * 3) * 2, 4, 1.7, 'rgba(220,248,255,0.9)');
    circle(ctx, -12, -36, 3, 'rgba(255,150,170,0.35)'); circle(ctx, 12, -36, 3, 'rgba(255,150,170,0.35)');
  },

  icebat(ctx, o) {
    const t = o.t, flap = Math.sin(t * 12) * 0.6;
    // no ground shadow for flyer (engine draws)
    ellipse(ctx, 0, -22, 16, 16, '#5fb7f2', OUT, 3.2);
    ellipse(ctx, 0, -17, 9, 8, '#c8f1ff', null);
    // wings
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 14, -28); ctx.rotate(side * (0.2 + flap));
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(side * 20, -16); ctx.lineTo(side * 28, -6); ctx.lineTo(side * 20, -2); ctx.lineTo(side * 24, 8); ctx.lineTo(side * 10, 4); ctx.closePath();
      ctx.fillStyle = '#3b84cc'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
    }
    // ears
    poly(ctx, [[-13, -34], [-20, -52], [-4, -38]], '#5fb7f2', OUT, 2.8); poly(ctx, [[13, -34], [20, -52], [4, -38]], '#5fb7f2', OUT, 2.8);
    poly(ctx, [[-12, -37], [-16, -46], [-7, -39]], '#ffb3d9'); poly(ctx, [[12, -37], [16, -46], [7, -39]], '#ffb3d9');
    cuteEyes(ctx, -6, 6, -25, 4.4, o.state === 'hurt' ? 'hurt' : 'open');
    ellipse(ctx, 0, -16, 4, 3, '#264a80', OUT, 1.8);
    poly(ctx, [[-6, -13], [-4, -8], [-2, -13]], '#ffffff', OUT, 1.6); poly(ctx, [[2, -13], [4, -8], [6, -13]], '#ffffff', OUT, 1.6);
    star(ctx, -20, -46 + Math.sin(t * 4) * 3, 4.5, 2, '#dff8ff'); star(ctx, 22, -40 + Math.cos(t * 4) * 3, 3.6, 1.6, '#dff8ff');
    // ice crystal crest + wing frost trail
    poly(ctx, [[-4, -38], [0, -50], [4, -38]], '#dff8ff', OUT, 1.8);
    circle(ctx, 0, -27, 2.4, 'rgba(255,255,255,0.75)');
    line(ctx, -30, -22 + Math.sin(t * 12) * 2, -40, -16 + Math.sin(t * 12) * 2, 'rgba(210,246,255,0.6)', 2.4);
  },

  lavamon(ctx, o) {
    const t = o.t, cyc = t * 6;
    mShadow(ctx, 27, 6);
    ctx.translate(0, -Math.abs(Math.sin(cyc)) * 2);
    // little feet
    fillRR(ctx, -20, -10, 15, 12, 5, '#7b3a2c', OUT, 2.8); fillRR(ctx, 5, -10, 15, 12, 5, '#8f4533', OUT, 2.8);
    // body magma blob
    ctx.beginPath();
    ctx.moveTo(-26, -8); ctx.quadraticCurveTo(-36, -34, -20, -46); ctx.quadraticCurveTo(0, -56, 22, -46); ctx.quadraticCurveTo(36, -32, 26, -8); ctx.quadraticCurveTo(0, 4, -26, -8); ctx.closePath();
    const g = ctx.createLinearGradient(0, -52, 0, -4); g.addColorStop(0, '#ffb347'); g.addColorStop(0.6, '#ff6b3d'); g.addColorStop(1, '#c73434');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.stroke();
    // rock plates
    poly(ctx, [[-24, -30], [-15, -42], [-6, -33], [-14, -24]], '#6b3a34', OUT, 2.4);
    poly(ctx, [[12, -40], [22, -34], [17, -25], [9, -30]], '#6b3a34', OUT, 2.4);
    glow(ctx, 0, -32, 30, '#ffe27a', 0.35);
    // flame tuft
    flame(ctx, 0, -48, 1.05, t);
    cuteEyes(ctx, -8, 9, -28, 5, o.state === 'hurt' ? 'hurt' : 'open');
    // mouth
    ctx.beginPath(); ctx.moveTo(-8, -17); ctx.quadraticCurveTo(0, -9, 9, -17); ctx.quadraticCurveTo(2, -14, -8, -17); ctx.closePath();
    ctx.fillStyle = '#5b1c22'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.stroke();
    poly(ctx, [[-4, -14], [-2, -9], [0, -14]], '#ffe27a'); poly(ctx, [[3, -14], [5, -9], [7, -14]], '#ffe27a');
    // glowing cracks
    line(ctx, -18, -14, -10, -19, '#ffe27a', 2.6); line(ctx, 12, -12, 19, -18, '#ffe27a', 2.6);
    // back rock spikes + rising embers
    poly(ctx, [[-14, -46], [-20, -58], [-6, -46]], '#7b3a2c', OUT, 2.2);
    poly(ctx, [[14, -44], [22, -54], [22, -40]], '#7b3a2c', OUT, 2.2);
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.8 + i * 0.33) % 1;
      circle(ctx, -12 + i * 12 + Math.sin(t * 4 + i) * 4, -54 - k * 24, 2.6 * (1 - k * 0.6), `rgba(255,200,90,${0.8 * (1 - k)})`);
    }
    glow(ctx, 0, -20, 26, '#ffb347', 0.28);
  },

  dragonling(ctx, o) {
    const t = o.t, flap = Math.sin(t * 9) * 0.55;
    // tail
    ctx.beginPath(); ctx.moveTo(16, -14); ctx.quadraticCurveTo(38, -12, 36, -30 + Math.sin(t * 4) * 4); ctx.strokeStyle = OUT; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = '#ff8b4d'; ctx.lineWidth = 6; ctx.stroke();
    poly(ctx, [[32, -34 + Math.sin(t * 4) * 4], [48, -38 + Math.sin(t * 4) * 4], [36, -24 + Math.sin(t * 4) * 4]], '#ffe36e', OUT, 2.4);
    // wings
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 13, -34); ctx.rotate(side * (0.15 + flap));
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(side * 24, -20); ctx.lineTo(side * 32, -8); ctx.lineTo(side * 22, -4); ctx.lineTo(side * 26, 8); ctx.lineTo(side * 8, 4); ctx.closePath();
      ctx.fillStyle = '#ffb85e'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
      line(ctx, 0, 0, side * 22, -12, 'rgba(140,60,30,0.4)', 2.2);
      ctx.restore();
    }
    // feet
    fillRR(ctx, -16, -8, 13, 10, 4, '#e2763b', OUT, 2.8); fillRR(ctx, 3, -8, 13, 10, 4, '#e2763b', OUT, 2.8);
    // belly/body
    ellipse(ctx, 0, -26, 21, 22, '#ff8b4d', OUT, 3.4);
    ellipse(ctx, 0, -21, 13, 14, '#ffe0b3', null);
    line(ctx, -7, -27, 7, -27, 'rgba(180,100,50,0.35)', 2); line(ctx, -8, -21, 8, -21, 'rgba(180,100,50,0.35)', 2);
    // head/snout
    ellipse(ctx, -4, -45, 19, 15, '#ff9254', OUT, 3.2);
    ellipse(ctx, -17, -41, 10, 7, '#ffb06e', OUT, 2.6);
    circle(ctx, -21, -43, 1.8, OUT); circle(ctx, -15, -43, 1.8, OUT);
    // horns
    poly(ctx, [[4, -56], [12, -72], [11, -52]], '#ffe36e', OUT, 2.6); poly(ctx, [[13, -52], [24, -62], [17, -46]], '#ffe36e', OUT, 2.4);
    cuteEyes(ctx, -8, 7, -49, 4.4, o.state === 'hurt' ? 'hurt' : 'open');
    if (o.state === 'attack') { flame(ctx, -27, -38, 0.55, t); }
    else { ctx.beginPath(); ctx.arc(-9, -38, 3.5, 0.1 * Math.PI, 0.9 * Math.PI); ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.stroke(); }
    // back spikes
    for (let i = 0; i < 3; i++) poly(ctx, [[8 + i * 5, -44 + i * 4], [15 + i * 5, -54 + i * 4], [16 + i * 5, -42 + i * 4]], '#ffe36e', OUT, 2);
    // ember sparks + sparkle
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.9 + i * 0.33) % 1;
      circle(ctx, 30 + Math.sin(t * 5 + i) * 6, -40 - k * 22, 2.4 * (1 - k * 0.5), `rgba(255,200,90,${0.8 * (1 - k)})`);
    }
    star(ctx, -14, -56 + Math.sin(t * 4) * 2, 3.6, 1.5, 'rgba(255,246,190,0.9)');
  },

  sea(ctx, o) {
    const t = o.t, sw = Math.sin(t * 5) * 4;
    // tail fin
    ctx.save(); ctx.translate(24, -24); ctx.rotate(Math.sin(t * 5) * 0.2);
    poly(ctx, [[0, 0], [22, -16], [16, 0], [22, 16]], '#ffd166', OUT, 2.8);
    ctx.restore();
    // dorsal fin
    poly(ctx, [[-2, -43], [8, -58], [16, -40]], '#ff9ad8', OUT, 2.8);
    // body
    ellipse(ctx, 0, -25, 25, 19, '#35d0ba', OUT, 3.4);
    ellipse(ctx, 3, -19, 15, 10, '#a8f0e2', null);
    // scales
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-2 + i * 9, -28, 5, 0.1 * Math.PI, 0.9 * Math.PI); ctx.strokeStyle = 'rgba(20,110,110,0.35)'; ctx.lineWidth = 2; ctx.stroke(); }
    // side fin
    ctx.save(); ctx.translate(-2, -16); ctx.rotate(0.3 + sw * 0.02);
    poly(ctx, [[0, 0], [-14, 12], [2, 12], [12, 4]], '#ffb347', OUT, 2.6); ctx.restore();
    // big lips
    ellipse(ctx, -24, -22, 8, 6, '#ff8fb8', OUT, 2.8);
    ellipse(ctx, -25, -19, 6, 3.4, '#ffb3d1', OUT, 2);
    // eyes
    cuteEyes(ctx, -10, 4, -31, 5.2, o.state === 'hurt' ? 'hurt' : 'open');
    ellipse(ctx, 9, -24, 4, 2.6, 'rgba(255,120,140,0.4)');
    // bubbles
    circle(ctx, -36, -42 - Math.sin(t * 3) * 4, 4, 'rgba(220,252,255,0.5)', '#bdf4ff', 1.8);
    circle(ctx, -44, -56 + Math.sin(t * 3 + 1) * 3, 2.6, 'rgba(220,252,255,0.5)', '#bdf4ff', 1.4);
    // fin glint + scale highlight
    line(ctx, 8, -40, 18, -44, 'rgba(255,255,255,0.5)', 2.4);
    star(ctx, -4, -40 + Math.sin(t * 3) * 1.5, 3.8, 1.6, 'rgba(255,240,170,0.85)');
    ellipse(ctx, -18, -29, 3.4, 2, 'rgba(255,150,180,0.35)');
  },

  jelly(ctx, o) {
    const t = o.t, pulse = 1 + Math.sin(t * 4) * 0.07;
    // tentacles
    for (let i = 0; i < 5; i++) {
      const bx = -16 + i * 8;
      ctx.beginPath(); ctx.moveTo(bx, -24);
      ctx.quadraticCurveTo(bx + Math.sin(t * 4 + i) * 9, -12, bx + Math.sin(t * 4 + i + 1) * 7, 0);
      ctx.strokeStyle = OUT; ctx.lineWidth = 6.5; ctx.lineCap = 'round'; ctx.stroke();
      ctx.strokeStyle = i % 2 ? '#ff9ad8' : '#ffb9e8'; ctx.lineWidth = 3.2; ctx.stroke();
    }
    // dome
    ctx.save(); ctx.translate(0, -22); ctx.scale(pulse, 2 - pulse);
    ctx.beginPath(); ctx.moveTo(-24, 4); ctx.bezierCurveTo(-26, -26, -14, -34, 0, -34); ctx.bezierCurveTo(14, -34, 26, -26, 24, 4);
    ctx.quadraticCurveTo(12, 10, 0, 4); ctx.quadraticCurveTo(-12, 10, -24, 4); ctx.closePath();
    const g = ctx.createLinearGradient(0, -34, 0, 6); g.addColorStop(0, '#ffc0ea'); g.addColorStop(1, '#e86bc0');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
    ellipse(ctx, -10, -21, 7, 4, 'rgba(255,255,255,0.45)', null, 0, -0.4);
    circle(ctx, 8, -24, 4.4, '#ff8bd0'); circle(ctx, -2, -13, 3.2, '#ff8bd0'); circle(ctx, 16, -14, 2.6, '#ffb3e4');
    cuteEyes(ctx, -8, 7, -14, 4.3, o.state === 'hurt' ? 'hurt' : 'open');
    ctx.beginPath(); ctx.arc(0, -6, 3.4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.restore();
    star(ctx, 22, -48 + Math.sin(t * 5) * 4, 5.5, 2.4, '#fff0b0', OUT, 1.6);
    star(ctx, -25, -40 + Math.cos(t * 5) * 4, 3.6, 1.6, '#fff0b0');
    // inner glow core + tentacle tips
    glow(ctx, 0, -34, 26, '#fff0b0', 0.28 + 0.08 * Math.sin(t * 4));
    circle(ctx, 0, -34, 4.5, 'rgba(255,246,190,0.85)');
    for (let i = 0; i < 3; i++) circle(ctx, -8 + i * 8 + Math.sin(t * 6 + i) * 2, -2, 2.2, 'rgba(255,230,250,0.7)');
  },

  ghost(ctx, o) {
    const t = o.t, wv = Math.sin(t * 5) * 4;
    glow(ctx, 0, -28, 44, '#bfe7ff', 0.26);
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.quadraticCurveTo(-28, -34, -18, -46); ctx.quadraticCurveTo(0, -62, 18, -46); ctx.quadraticCurveTo(28, -34, 22, -6);
    ctx.quadraticCurveTo(14, 3 + wv * 0.4, 8, -6); ctx.quadraticCurveTo(2, 2 - wv * 0.4, -4, -6); ctx.quadraticCurveTo(-12, 3 + wv * 0.4, -22, -6); ctx.closePath();
    const g = ctx.createLinearGradient(0, -60, 0, 4); g.addColorStop(0, '#f2fbff'); g.addColorStop(1, '#a8c8ff');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
    // little arms
    ellipse(ctx, -27, -26, 6, 8, '#d7edff', OUT, 2.4, 0.4); ellipse(ctx, 27, -26, 6, 8, '#d7edff', OUT, 2.4, -0.4);
    cuteEyes(ctx, -8, 8, -36, 5.2, o.state === 'hurt' ? 'hurt' : 'open');
    // cheeky tongue
    ellipse(ctx, 0, -23, 6, 5, '#4a3a6b', OUT, 2.2);
    fillRR(ctx, -3, -22, 6, 9 + Math.abs(Math.sin(t * 4)) * 3, 3, '#ff8fb8', OUT, 1.8);
    ellipse(ctx, 0, -26, 5, 2.6, '#ffffff', null);
    ellipse(ctx, -16, -30, 4, 2.6, 'rgba(255,120,140,0.35)'); ellipse(ctx, 16, -30, 4, 2.6, 'rgba(255,120,140,0.35)');
    star(ctx, -26, -52 + Math.sin(t * 4) * 3, 4, 1.8, '#fff6c8');
    // wispy aura + floating orbs + shine
    glow(ctx, 0, -40, 30, '#cfe9ff', 0.25);
    for (let i = 0; i < 3; i++) {
      const a = t * 1.6 + i * (TAU / 3);
      circle(ctx, Math.cos(a) * 30, -34 + Math.sin(a) * 12, 2.6, 'rgba(220,240,255,0.75)');
    }
    line(ctx, 8, -48, 14, -52, 'rgba(255,255,255,0.6)', 2.2);
  },

  armor(ctx, o) {
    const t = o.t, cyc = t * 5;
    mShadow(ctx, 25, 6);
    ctx.translate(0, Math.abs(Math.sin(cyc)) * -2);
    // legs
    fillRR(ctx, -16, -14, 13, 16, 5, '#5d4a9d', OUT, 3); fillRR(ctx, 3, -14, 13, 16, 5, '#6d58b3', OUT, 3);
    // cape
    poly(ctx, [[8, -52], [32, -40], [30, -10], [12, -22]], '#7a3fa8', OUT, 2.8);
    // shield (front)
    ctx.save(); ctx.translate(-23, -28); ctx.rotate(-0.1);
    poly(ctx, [[-13, -16], [11, -16], [13, 4], [0, 18], [-13, 4]], '#8a78d6', OUT, 3);
    star(ctx, 0, -1, 7.5, 3.2, '#ffd166', OUT, 1.8);
    ctx.restore();
    // torso
    fillRR(ctx, -19, -50, 38, 34, 11, '#7f6bc9', OUT, 3.2);
    fillRR(ctx, -19, -34, 38, 7, 3, '#ffd166', OUT, 2);
    ellipse(ctx, 0, -44, 8, 6, 'rgba(255,255,255,0.25)', null);
    // plume
    ctx.beginPath(); ctx.moveTo(0, -68); ctx.quadraticCurveTo(-6, -88, 18, -82 + Math.sin(t * 4) * 3); ctx.quadraticCurveTo(8, -74, 6, -66); ctx.closePath();
    ctx.fillStyle = '#ff7a8a'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.stroke();
    // helmet
    ctx.beginPath(); ctx.moveTo(-18, -56); ctx.quadraticCurveTo(-20, -80, 0, -82); ctx.quadraticCurveTo(20, -80, 18, -56); ctx.quadraticCurveTo(0, -50, -18, -56); ctx.closePath();
    fillRR; ctx.fillStyle = '#9a86e8'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
    // visor
    fillRR(ctx, -13, -72, 26, 11, 5, '#2a1b4a', OUT, 2.4);
    const glowCol = o.state === 'hurt' ? '#ff8a8a' : '#7df3ff';
    glow(ctx, -6, -66, 10, glowCol, 0.7); glow(ctx, 6, -66, 10, glowCol, 0.7);
    ellipse(ctx, -6, -66, 3.6, 3, glowCol); ellipse(ctx, 6, -66, 3.6, 3, glowCol);
    // crest
    poly(ctx, [[0, -82], [-7, -92], [0, -88], [7, -92]], '#ffd166', OUT, 2.2);
    // shoulder pauldrons + ghost light
    circle(ctx, -23, -52, 8, '#9a86e8', OUT, 2.6); circle(ctx, 23, -52, 8, '#9a86e8', OUT, 2.6);
    circle(ctx, -23, -52, 3.4, '#ffd166'); circle(ctx, 23, -52, 3.4, '#ffd166');
    glow(ctx, 0, -66, 18, glowCol, 0.35);
    star(ctx, -23, -28, 4, 1.8, 'rgba(255,240,180,0.9)');
  },

  scarab(ctx, o) {
    const t = o.t, cyc = t * 12;
    mShadow(ctx, 25, 6);
    ctx.translate(0, Math.abs(Math.sin(cyc)) * -1.5);
    // legs
    for (let i = 0; i < 3; i++) {
      const lx = -12 + i * 10;
      for (const side of [-1, 1]) {
        const sw = Math.sin(cyc + i + (side < 0 ? 0 : 3.1)) * 3;
        line(ctx, lx, -12, lx + side * 13, -1 + sw, OUT, 6); line(ctx, lx, -12, lx + side * 13, -1 + sw, '#d99a2b', 3);
      }
    }
    // wing shell
    ellipse(ctx, 2, -22, 23, 17, '#ffcb47', OUT, 3.4);
    line(ctx, 4, -38, 4, -6, '#a86b1a', 2.8);
    ellipse(ctx, 12, -27, 8, 4, 'rgba(255,255,255,0.45)', null, 0, -0.3);
    for (let i = 0; i < 3; i++) { circle(ctx, -9, -27 + i * 4, 2.2, '#a86b1a'); circle(ctx, 14, -21 + (i % 2) * 2, 2, '#a86b1a'); }
    // head
    ellipse(ctx, -17, -21, 13, 12, '#ffd970', OUT, 3.2);
    // horn
    poly(ctx, [[-23, -28], [-32, -40], [-16, -32]], '#8a5a2b', OUT, 2.6);
    cuteEyes(ctx, -21, -11, -23, 3.8, o.state === 'hurt' ? 'hurt' : 'open');
    ctx.beginPath(); ctx.arc(-16, -16, 3.4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.stroke();
    if (o.state === 'attack') { ellipse(ctx, 14, -26, 13, 20, 'rgba(255,246,220,0.55)', OUT, 2.4, 0.4); }
    // golden sun glint + gem
    glow(ctx, 11, -28, 20, '#ffe27a', 0.3 + 0.08 * Math.sin(t * 6));
    star(ctx, 11, -27, 4.6, 2, 'rgba(255,250,210,0.9)');
    circle(ctx, 2, -33, 2.4, '#b9f8ff', OUT, 1.4);
    line(ctx, -6, -18, 0, -15, 'rgba(255,255,255,0.4)', 2);
  },

  guard(ctx, o) {
    const t = o.t, cyc = t * 4;
    mShadow(ctx, 29, 7);
    ctx.translate(0, Math.abs(Math.sin(cyc)) * -1.5);
    // feet
    fillRR(ctx, -21, -14, 18, 15, 6, '#b98a45', OUT, 3); fillRR(ctx, 3, -14, 18, 15, 6, '#c99950', OUT, 3);
    // fists
    fillRR(ctx, -35, -42, 16, 26, 8, '#d9a95a', OUT, 3.2); fillRR(ctx, 19, -42, 16, 26, 8, '#e9bc6e', OUT, 3.2);
    // body
    ctx.beginPath(); ctx.moveTo(-23, -14); ctx.lineTo(-26, -52); ctx.quadraticCurveTo(0, -66, 26, -52); ctx.lineTo(23, -14); ctx.closePath();
    const g = ctx.createLinearGradient(0, -62, 0, -14); g.addColorStop(0, '#ffd97a'); g.addColorStop(1, '#c7913e');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.stroke();
    // chest emblem
    circle(ctx, 0, -34, 10, '#2f8f7a', OUT, 2.6); star(ctx, 0, -34, 6.5, 2.8, '#ffe27a');
    // headdress
    for (let i = -2; i <= 2; i++) {
      poly(ctx, [[i * 11 - 5, -64], [i * 11, -82 - (2 - Math.abs(i)) * 5 - Math.sin(cyc + i) * 2], [i * 11 + 5, -64]], i % 2 ? '#3b9b86' : '#ffd166', OUT, 2.4);
    }
    // face mask
    fillRR(ctx, -17, -64, 34, 26, 9, '#f4cf7e', OUT, 3.2);
    fillRR(ctx, -12, -58, 24, 12, 5, '#24455c', OUT, 2.4);
    glow(ctx, -6, -52, 11, '#7dffd6', 0.6); glow(ctx, 6, -52, 11, '#7dffd6', 0.6);
    if (o.state === 'hurt') cuteEyes(ctx, -6, 6, -52, 3.2, 'hurt'); else { ellipse(ctx, -6, -52, 3.8, 3, '#7dffd6'); ellipse(ctx, 6, -52, 3.8, 3, '#7dffd6'); }
    fillRR(ctx, -8, -44, 16, 4.5, 2, '#b98a45', OUT, 2);
    // arm bands
    fillRR(ctx, -35, -42, 16, 5, 2, '#3b9b86', OUT, 1.8); fillRR(ctx, 19, -42, 16, 5, 2, '#3b9b86', OUT, 1.8);
    // emerald headdress gems + golden aura
    circle(ctx, -22, -70, 3.4, '#7dffd6', OUT, 1.6); circle(ctx, 22, -70, 3.4, '#7dffd6', OUT, 1.6);
    glow(ctx, 0, -44, 46, '#ffe27a', 0.16 + 0.05 * Math.sin(t * 3));
    star(ctx, 0, -20, 4.6, 2, 'rgba(255,240,170,0.85)');
    line(ctx, -28, -34, -24, -30, 'rgba(255,255,255,0.4)', 2.2);
  }
};

const MONSTER_AURA = {
  slime: '#6ee06e', spider: '#b28cff', mushroom: '#ff8a80', scorpion: '#ffb45e', snake: '#b7e65a',
  golem: '#9ad7ff', yeti: '#cfeeff', icebat: '#7ad7ff', lavamon: '#ff8a4a', dragonling: '#ffb45e',
  sea: '#4de0d0', jelly: '#ff9ad8', ghost: '#cfe4ff', armor: '#b9a6ff', scarab: '#ffd970', guard: '#ffe27a'
};

export function drawMonster(ctx, type, x, y, opts = {}) {
  const fn = M_DRAW[type] || M_DRAW.slime;
  const state = opts.state || 'move';
  const facing = opts.facing === -1 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  glow(ctx, 0, -24, 44, MONSTER_AURA[type] || '#ffe27a', 0.16 + 0.05 * Math.sin((opts.t || 0) * 3 + x * 0.01));
  if (opts.flash > 0) glow(ctx, 0, -26, 42, '#ffffff', Math.min(0.85, opts.flash * 1.3));
  if (opts.elite) glow(ctx, 0, -24, 46, '#ffd166', 0.24);
  ctx.scale(facing * (opts.scale || 1), opts.scale || 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (state === 'hurt' || state === 'stunned') ctx.rotate(state === 'stunned' ? Math.sin(opts.t * 6) * 0.16 : Math.sin(opts.t * 40) * 0.07);
  fn(ctx, { ...opts, state });
  // elite crown
  if (opts.elite) {
    const bob = Math.sin(opts.t * 4) * 2;
    poly(ctx, [[-13, -56 + bob], [-15, -70 + bob], [-5, -62 + bob], [0, -74 + bob], [5, -62 + bob], [15, -70 + bob], [13, -56 + bob]], '#ffd166', OUT, 2.6);
    circle(ctx, 0, -62 + bob, 2.6, '#ff6b6b', OUT, 1.4);
  }
  if (state === 'stunned') {
    for (let i = 0; i < 3; i++) {
      const a = opts.t * 5 + i * 2.1;
      star(ctx, Math.cos(a) * 20, -62 + Math.sin(a) * 6, 5.5, 2.3, '#ffe27a', OUT, 1.6);
    }
  }
  ctx.restore();
}

// ============================================================
// BOSSES (facing right when facing=1; engine flips to face players)
// ============================================================
function bossShadow(ctx, rx = 95) {
  ellipse(ctx, 0, 2, rx, 16, 'rgba(15,8,35,0.32)');
}

function weakStars(ctx, t, x = 0, y = -150, r = 60) {
  for (let i = 0; i < 3; i++) {
    const a = t * 4 + i * 2.1;
    star(ctx, x + Math.cos(a) * r, y + Math.sin(a) * 18, 10, 4.2, '#fff6a0', OUT, 2);
  }
}

const B_DRAW = {
  // ---- KING KONGA (jungle) ----
  konga(ctx, o) {
    const t = o.t, bob = Math.sin(t * 2.2) * 5;
    const slam = o.anim === 'slam';
    const armLift = slam ? (o.state === 'windup' ? -1 : 0) : 0;
    const charge = o.anim === 'charge' ? 0.18 : 0;
    bossShadow(ctx, 100);
    ctx.translate(0, bob + charge * 14);
    if (charge) ctx.rotate(0.06);
    // legs
    fillRR(ctx, -62, -52, 52, 54, 22, '#6d4a2e', OUT, 5); fillRR(ctx, 8, -52, 54, 54, 22, '#7d5634', OUT, 5);
    fillRR(ctx, -68, -14, 62, 18, 9, '#4d3320', OUT, 4.5); fillRR(ctx, 6, -14, 64, 18, 9, '#5a3c26', OUT, 4.5);
    // torso
    ctx.beginPath(); ctx.moveTo(-74, -50); ctx.quadraticCurveTo(-96, -110, -70, -150); ctx.quadraticCurveTo(0, -178, 72, -150); ctx.quadraticCurveTo(98, -110, 74, -50); ctx.quadraticCurveTo(0, -34, -74, -50); ctx.closePath();
    const g = ctx.createLinearGradient(0, -170, 0, -40); g.addColorStop(0, '#8f6a45'); g.addColorStop(1, '#5f4028');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5.5; ctx.lineJoin = 'round'; ctx.stroke();
    // belly
    ellipse(ctx, 0, -88, 46, 42, '#d3a873', OUT, 4.5);
    ellipse(ctx, 0, -80, 34, 30, '#e6c18d');
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-16 + i * 16, -104, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = 'rgba(110,70,35,0.35)'; ctx.lineWidth = 3.5; ctx.stroke(); }
    // leafy shoulder pads
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) ellipse(ctx, side * (64 + k * 6), -146 + k * 8, 34, 20, k % 2 ? '#3f9c5a' : '#57bd70', OUT, 4, side * (0.3 + k * 0.35));
    }
    // arms
    const armY = armLift === -1 ? 40 : -8;
    const armRot = armLift === -1 ? -1.05 : slam ? 0.25 : Math.sin(t * 2.2) * 0.06;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 78, -126 + armY); ctx.rotate(side * (0.18 + armRot) + (side === -1 ? -0.1 : 0.1));
      ctx.beginPath(); ctx.moveTo(-24, -18); ctx.quadraticCurveTo(side * 26, 34, side * 8, 112); ctx.lineTo(side * 8 - 42, 106); ctx.quadraticCurveTo(-38, 34, -24, -18); ctx.closePath();
      const ag = ctx.createLinearGradient(0, -20, 0, 110); ag.addColorStop(0, '#8f6a45'); ag.addColorStop(1, '#5f4028');
      ctx.fillStyle = ag; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5.5; ctx.lineJoin = 'round'; ctx.stroke();
      // fist
      fillRR(ctx, side < 0 ? -46 : -8, 86, 54, 52, 22, '#d3a873', OUT, 5.2);
      line(ctx, side < 0 ? -34 : 4, 100, side < 0 ? -12 : 30, 100, 'rgba(110,70,35,0.4)', 3.5);
      // wrist vine
      fillRR(ctx, side < 0 ? -42 : -6, 80, 44, 12, 5, '#57bd70', OUT, 3.2);
      ctx.restore();
    }
    // head
    ctx.save(); ctx.translate(0, -164); ctx.rotate(o.state === 'vulnerable' ? Math.sin(t * 8) * 0.08 : 0);
    circle(ctx, -48, -8, 22, '#8f6a45', OUT, 5); circle(ctx, 48, -8, 22, '#8f6a45', OUT, 5);
    ellipse(ctx, 0, -12, 60, 54, '#7d5634', OUT, 5.5);
    ellipse(ctx, 0, -2, 40, 34, '#f0cfa3', OUT, 4.5);
    // face
    ellipse(ctx, 0, 6, 22, 13, '#ffd3a8', null);
    cuteEyes(ctx, -22, 22, -20, 10, o.state === 'vulnerable' ? 'happy' : o.eyes === 'happy' ? 'happy' : 'open');
    // nostrils
    ellipse(ctx, -8, 4, 5, 6, '#5f4028', OUT, 2.4); ellipse(ctx, 8, 4, 5, 6, '#5f4028', OUT, 2.4);
    // mouth
    ctx.beginPath(); ctx.moveTo(-26, 18); ctx.quadraticCurveTo(0, 26, 26, 18); ctx.quadraticCurveTo(16, 42, 0, 42); ctx.quadraticCurveTo(-16, 42, -26, 18); ctx.closePath();
    ctx.fillStyle = '#5b2338'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4.2; ctx.stroke();
    fillRR(ctx, -12, 20, 10, 12, 3, '#fff6dc', OUT, 2.2); fillRR(ctx, 2, 20, 10, 12, 3, '#fff6dc', OUT, 2.2);
    ellipse(ctx, 0, 36, 12, 6, '#ff8fa3');
    ellipse(ctx, -38, 6, 10, 6, 'rgba(255,120,140,0.35)'); ellipse(ctx, 38, 6, 10, 6, 'rgba(255,120,140,0.35)');
    // leafy crown with golden bananas
    poly(ctx, [[-48, -48], [-56, -92], [-26, -66], [0, -102], [26, -66], [56, -92], [48, -48]], '#ffcb47', OUT, 5);
    for (let i = -2; i <= 2; i++) ellipse(ctx, i * 20, -72 - (2 - Math.abs(i)) * 8, 13, 26, i % 2 ? '#ffd970' : '#ffe896', OUT, 3.2, i * 0.25);
    star(ctx, 0, -80, 15, 6.5, '#3f9c5a', OUT, 3);
    circle(ctx, -32, -58, 8, '#7df3ff', OUT, 3); circle(ctx, 32, -58, 8, '#ff8bd0', OUT, 3);
    ctx.restore();
    if (o.state === 'vulnerable') weakStars(ctx, t, 0, -260, 68);
  },

  // ---- SAND TITAN (desert) ----
  titan(ctx, o) {
    const t = o.t, bob = Math.sin(t * 2) * 4;
    bossShadow(ctx, 105);
    // swirling sand
    for (let i = 0; i < 4; i++) {
      const a = t * 1.6 + i * 1.5;
      ellipse(ctx, Math.cos(a) * 100, -8 - Math.abs(Math.sin(a)) * 16, 36, 9, 'rgba(255,226,160,0.45)');
    }
    ctx.translate(0, bob);
    if (o.anim === 'charge') ctx.rotate(0.08);
    // legs
    fillRR(ctx, -66, -58, 54, 60, 16, '#b98547', OUT, 5.2); fillRR(ctx, 12, -58, 54, 60, 16, '#d19a57', OUT, 5.2);
    fillRR(ctx, -72, -16, 64, 20, 9, '#8f6335', OUT, 4.5); fillRR(ctx, 8, -16, 66, 20, 9, '#a8763f', OUT, 4.5);
    // arms: huge stone clubs
    const armUp = o.anim === 'slam' && o.state === 'windup';
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 86, -136); ctx.rotate(side * (armUp ? -1.5 : 0.12) + Math.sin(t * 2 + side) * 0.05);
      fillRR(ctx, side < 0 ? -28 : -8, -6, 36, 84, 15, side < 0 ? '#b98547' : '#d5a15c', OUT, 5.2);
      fillRR(ctx, side < 0 ? -38 : -18, 62, 58, 60, 20, side < 0 ? '#a8763f' : '#c58f4d', OUT, 5.2);
      // gold bands
      fillRR(ctx, side < 0 ? -32 : -12, 20, 44, 12, 4, '#ffcb47', OUT, 3.2);
      line(ctx, side < 0 ? -28 : -8, 86, side < 0 ? -12 : 8, 86, 'rgba(90,55,25,0.45)', 3.4);
      ctx.restore();
    }
    // torso trapezoid
    ctx.beginPath(); ctx.moveTo(-78, -54); ctx.lineTo(-94, -150); ctx.lineTo(94, -150); ctx.lineTo(78, -54); ctx.quadraticCurveTo(0, -40, -78, -54); ctx.closePath();
    const g = ctx.createLinearGradient(0, -152, 0, -46); g.addColorStop(0, '#e6b56a'); g.addColorStop(1, '#a8753d');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5.5; ctx.lineJoin = 'round'; ctx.stroke();
    // pyramid carvings on chest
    for (let i = 0; i < 3; i++) line(ctx, -50 + i * 34, -128, -32 + i * 34, -74, 'rgba(110,70,30,0.35)', 4);
    line(ctx, -34, -130, -16, -74, 'rgba(110,70,30,0.35)', 4);
    // golden core
    const coreGlow = o.state === 'vulnerable' ? 1 : 0.45;
    glow(ctx, 0, -100, 56 + coreGlow * 18, '#ffe27a', 0.45 + coreGlow * 0.3);
    circle(ctx, 0, -100, 26, '#6b4418', OUT, 4.5);
    circle(ctx, 0, -100, 20, '#ffcb47', OUT, 3.5);
    poly(ctx, [[0, -116], [14, -100], [0, -84], [-14, -100]], '#b9f8ff', OUT, 3.2);
    poly(ctx, [[0, -116], [6, -100], [0, -92], [-6, -100]], 'rgba(255,255,255,0.6)');
    // head: pyramid with pharaoh headdress
    ctx.save(); ctx.translate(0, -162); ctx.rotate(o.state === 'vulnerable' ? Math.sin(t * 7) * 0.07 : 0);
    // nemes headdress
    poly(ctx, [[-54, 10], [-64, -58], [-38, -78], [38, -78], [64, -58], [54, 10], [32, 10], [32, -34], [-32, -34], [-32, 10]], '#3b7ea1', OUT, 5);
    for (let i = 0; i < 5; i++) { line(ctx, -50 + i * 25, -62, -44 + i * 22, -10, 'rgba(255,209,102,0.8)', 5); }
    // stone face
    ctx.beginPath(); ctx.moveTo(-34, -70); ctx.lineTo(0, -108); ctx.lineTo(34, -70); ctx.lineTo(28, 14); ctx.quadraticCurveTo(0, 26, -28, 14); ctx.closePath();
    const fg = ctx.createLinearGradient(0, -108, 0, 24); fg.addColorStop(0, '#f5cd86'); fg.addColorStop(1, '#c89450');
    ctx.fillStyle = fg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5.2; ctx.lineJoin = 'round'; ctx.stroke();
    // glowing eye
    fillRR(ctx, -24, -48, 48, 20, 9, '#3b2340', OUT, 4.2);
    const eyeCol = o.state === 'vulnerable' ? '#b9f8ff' : '#ffe27a';
    glow(ctx, 0, -38, 28, eyeCol, 0.7);
    ellipse(ctx, 0, -38, 13, 7, eyeCol);
    circle(ctx, 0, -38, 3.2, '#5b3a1e');
    // nose + mouth
    poly(ctx, [[0, -28], [-8, -4], [6, -4]], '#b98547', OUT, 3.2);
    fillRR(ctx, -16, 4, 32, 7, 3, '#6b4418', OUT, 3);
    // gold cobra on brow
    star(ctx, 0, -84, 14, 6, '#ffcb47', OUT, 3.4);
    circle(ctx, 0, -84, 5, '#ff6b5b', OUT, 2);
    ctx.restore();
    if (o.state === 'vulnerable') weakStars(ctx, t, 0, -270, 72);
  },

  // ---- FROST GIANT (ice) ----
  frost(ctx, o) {
    const t = o.t, bob = Math.sin(t * 2) * 4;
    bossShadow(ctx, 104);
    ctx.translate(0, bob);
    if (o.anim === 'charge') ctx.rotate(0.07);
    // back ice crystals
    for (let i = 0; i < 4; i++) {
      const cx = -70 + i * 44;
      poly(ctx, [[cx - 16, -160], [cx, -236 - (i % 2) * 26], [cx + 18, -160]], i % 2 ? '#bfeeff' : '#e6faff', OUT, 4.5);
      line(ctx, cx, -166, cx + 2, -218, 'rgba(255,255,255,0.65)', 4);
    }
    // legs
    fillRR(ctx, -68, -56, 56, 58, 20, '#5b96c7', OUT, 5.2); fillRR(ctx, 12, -56, 56, 58, 20, '#6fa9d8', OUT, 5.2);
    fillRR(ctx, -74, -16, 66, 20, 10, '#d7f2ff', OUT, 4.5); fillRR(ctx, 8, -16, 68, 20, 10, '#eaf9ff', OUT, 4.5);
    // torso fluffy
    ctx.beginPath(); ctx.moveTo(-76, -52); ctx.quadraticCurveTo(-100, -100, -82, -150); ctx.quadraticCurveTo(-98, -168, -62, -170); ctx.quadraticCurveTo(0, -190, 62, -170); ctx.quadraticCurveTo(98, -168, 82, -150); ctx.quadraticCurveTo(100, -100, 76, -52); ctx.quadraticCurveTo(0, -36, -76, -52); ctx.closePath();
    const g = ctx.createLinearGradient(0, -186, 0, -44); g.addColorStop(0, '#a9d6f2'); g.addColorStop(1, '#5b96c7');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5.5; ctx.lineJoin = 'round'; ctx.stroke();
    // belly fur
    ellipse(ctx, 0, -96, 48, 44, '#d6f0ff', OUT, 4.5);
    ellipse(ctx, 0, -90, 34, 30, '#eefaff');
    // arms
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 84, -136); ctx.rotate(side * 0.16 + Math.sin(t * 2 + side) * 0.05 + (o.anim === 'throw' && side === 1 ? -1.3 : 0));
      ctx.beginPath(); ctx.moveTo(-22, -18); ctx.quadraticCurveTo(side * 20, 38, side * 8, 104); ctx.lineTo(side * 8 - 40, 98); ctx.quadraticCurveTo(-36, 36, -22, -18); ctx.closePath();
      const ag = ctx.createLinearGradient(0, -20, 0, 104); ag.addColorStop(0, '#a9d6f2'); ag.addColorStop(1, '#5b96c7');
      ctx.fillStyle = ag; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5.5; ctx.lineJoin = 'round'; ctx.stroke();
      fillRR(ctx, side < 0 ? -44 : -8, 78, 52, 50, 20, '#c7e8fb', OUT, 5);
      // snowball in front hand
      if (side === 1 && o.anim === 'throw') {
        circle(ctx, 6, 96, 28, '#ffffff', OUT, 4.5); circle(ctx, -4, 86, 7, 'rgba(160,215,245,0.5)');
      }
      ctx.restore();
    }
    // head
    ctx.save(); ctx.translate(0, -164);
    // icicle crown
    for (let i = -2; i <= 2; i++) {
      poly(ctx, [[i * 22 - 12, -44], [i * 22, -86 - (2 - Math.abs(i)) * 12], [i * 22 + 12, -44]], i % 2 ? '#d9f5ff' : '#aee6ff', OUT, 4.5);
    }
    // horns
    poly(ctx, [[-56, -26], [-76, -58], [-44, -42]], '#e6faff', OUT, 4.5); poly(ctx, [[56, -26], [76, -58], [44, -42]], '#e6faff', OUT, 4.5);
    ellipse(ctx, 0, -18, 58, 52, '#8fc3e8', OUT, 5.5);
    ellipse(ctx, 0, -8, 42, 36, '#c7e8fb', OUT, 4.5);
    cuteEyes(ctx, -22, 22, -28, 10, o.state === 'vulnerable' ? 'happy' : 'open');
    // brows
    line(ctx, -38, -44, -12, -38, '#ffffff', 8); line(ctx, 38, -44, 12, -38, '#ffffff', 8);
    // nose
    ellipse(ctx, 0, -12, 12, 9, '#4f86b5', OUT, 4);
    // fluffy beard
    ctx.beginPath(); ctx.moveTo(-44, 8); ctx.quadraticCurveTo(-58, 48, -28, 62); ctx.quadraticCurveTo(-12, 50, 0, 66); ctx.quadraticCurveTo(12, 50, 28, 62); ctx.quadraticCurveTo(58, 48, 44, 8); ctx.quadraticCurveTo(20, 20, 0, 14); ctx.quadraticCurveTo(-20, 20, -44, 8); ctx.closePath();
    const bg = ctx.createLinearGradient(0, 4, 0, 66); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#bfe3f8');
    ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4.8; ctx.lineJoin = 'round'; ctx.stroke();
    line(ctx, -22, 32, -20, 48, '#d0ebfa', 4); line(ctx, 20, 32, 20, 48, '#d0ebfa', 4); line(ctx, 0, 34, 0, 52, '#d0ebfa', 4);
    // mustache
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(-26, 0, -38, 18); ctx.quadraticCurveTo(-18, 24, 0, 14); ctx.quadraticCurveTo(18, 24, 38, 18); ctx.quadraticCurveTo(26, 0, 0, 6); ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
    if (o.state === 'vulnerable') weakStars(ctx, t, 0, -278, 70);
  },

  // ---- FIRE DRAGON ----
  dragon(ctx, o) {
    const t = o.t, bob = Math.sin(t * 2.4) * 6;
    bossShadow(ctx, 108);
    // tail wrapping
    ctx.save(); ctx.translate(0, bob);
    if (o.anim === 'charge') ctx.rotate(0.08);
    ctx.beginPath(); ctx.moveTo(72, -36); ctx.quadraticCurveTo(132, -30, 118, -88 + Math.sin(t * 2.5) * 10); ctx.strokeStyle = OUT; ctx.lineWidth = 36; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = '#e85a34'; ctx.lineWidth = 26; ctx.stroke();
    poly(ctx, [[108, -98 + Math.sin(t * 2.5) * 10], [144, -112 + Math.sin(t * 2.5) * 10], [120, -72 + Math.sin(t * 2.5) * 10]], '#ffd166', OUT, 4.5);
    // wings behind
    const flap = Math.sin(t * 3.4) * 0.32 + (o.anim === 'charge' ? -0.5 : 0);
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 54, -146); ctx.rotate(side * (0.15 + flap));
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(side * 70, -84, side * 142, -64); ctx.lineTo(side * 112, -18); ctx.lineTo(side * 128, 28); ctx.lineTo(side * 70, 8); ctx.lineTo(side * 44, 42); ctx.closePath();
      const wg = ctx.createLinearGradient(0, -60, side * 130, 20); wg.addColorStop(0, '#ff8b4d'); wg.addColorStop(1, '#c73737');
      ctx.fillStyle = wg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5.2; ctx.lineJoin = 'round'; ctx.stroke();
      line(ctx, 10, 0, side * 100, -48, 'rgba(255,220,140,0.5)', 5);
      line(ctx, 10, 0, side * 92, -10, 'rgba(255,220,140,0.5)', 4);
      ctx.restore();
    }
    // legs
    fillRR(ctx, -66, -58, 56, 56, 20, '#e85a34', OUT, 5.2); fillRR(ctx, 12, -58, 56, 56, 20, '#ff6d40', OUT, 5.2);
    for (const side of [-1, 1]) {
      fillRR(ctx, side < 0 ? -74 : 6, -18, 64, 22, 10, '#ff8b4d', OUT, 4.8);
      for (let i = 0; i < 3; i++) poly(ctx, [[side < 0 ? -64 + i * 18 : 16 + i * 18, -2], [side < 0 ? -56 + i * 18 : 24 + i * 18, 10], [side < 0 ? -48 + i * 18 : 32 + i * 18, -2]], '#fff2c8', OUT, 2.8);
    }
    // torso
    ctx.beginPath(); ctx.moveTo(-74, -58); ctx.quadraticCurveTo(-98, -112, -72, -158); ctx.quadraticCurveTo(0, -188, 72, -158); ctx.quadraticCurveTo(98, -112, 74, -58); ctx.quadraticCurveTo(0, -40, -74, -58); ctx.closePath();
    const g = ctx.createLinearGradient(0, -180, 0, -46); g.addColorStop(0, '#ff8b4d'); g.addColorStop(1, '#d94832');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5.5; ctx.lineJoin = 'round'; ctx.stroke();
    // belly plates
    ellipse(ctx, 0, -96, 46, 48, '#ffe0b3', OUT, 4.5);
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-32 + i * 3, -126 + i * 18); ctx.quadraticCurveTo(0, -114 + i * 18, 32 - i * 3, -126 + i * 18); ctx.strokeStyle = 'rgba(160,90,45,0.4)'; ctx.lineWidth = 4; ctx.stroke(); }
    // back spikes
    for (let i = 0; i < 4; i++) poly(ctx, [[56 + (i % 2) * 8, -90 - i * 18], [88, -104 - i * 18], [66, -76 - i * 18]], '#ffd166', OUT, 4);
    // arms
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 76, -128); ctx.rotate(side * 0.2 + Math.sin(t * 2.2 + side) * 0.06);
      fillRR(ctx, side < 0 ? -24 : -4, -8, 28, 56, 13, side < 0 ? '#e85a34' : '#ff7a48', OUT, 5);
      fillRR(ctx, side < 0 ? -28 : 0, 40, 36, 22, 10, '#ffb06e', OUT, 4.2);
      for (let i = 0; i < 2; i++) poly(ctx, [[side < 0 ? -22 + i * 14 : 6 + i * 14, 58], [side < 0 ? -18 + i * 14 : 10 + i * 14, 70], [side < 0 ? -14 + i * 14 : 14 + i * 14, 58]], '#fff2c8', OUT, 2.4);
      ctx.restore();
    }
    // neck & head
    ctx.save(); ctx.translate(-10, -172); ctx.rotate(o.state === 'vulnerable' ? Math.sin(t * 7) * 0.07 : 0);
    // horns
    poly(ctx, [[-34, -30], [-56, -82], [-14, -50]], '#ffd166', OUT, 5); poly(ctx, [[30, -40], [42, -92], [52, -40]], '#ffd166', OUT, 5);
    // head main
    ellipse(ctx, 0, -18, 60, 48, '#ff7a48', OUT, 5.5);
    // snout to the left (toward players when facing=1? local +x is front; hmm boss facing flips -1 so local +x points left. Keep muzzle at +x)
    ellipse(ctx, 42, -4, 38, 28, '#ff9b5e', OUT, 5.2);
    circle(ctx, 56, -12, 5, OUT); circle(ctx, 68, -8, 5, OUT);
    // jaw
    ctx.beginPath(); ctx.moveTo(10, 12); ctx.quadraticCurveTo(44, 32, 78, 6); ctx.quadraticCurveTo(50, 44, 12, 32); ctx.closePath();
    ctx.fillStyle = '#b83434'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4.5; ctx.lineJoin = 'round'; ctx.stroke();
    for (let i = 0; i < 4; i++) poly(ctx, [[22 + i * 13, 16 + (i % 2) * 3], [27 + i * 13, 28 + (i % 2) * 3], [32 + i * 13, 16 + (i % 2) * 3]], '#fff6dc', OUT, 2.4);
    // eyes
    cuteEyes(ctx, -8, 26, -32, 11, o.state === 'vulnerable' ? 'happy' : o.state === 'windup' ? 'happy' : 'open');
    // brows
    line(ctx, -22, -48, 2, -42, '#8f2c2c', 7); line(ctx, 38, -48, 18, -42, '#8f2c2c', 7);
    // cheek frill
    poly(ctx, [[-54, -28], [-82, -44], [-64, -10], [-84, 8], [-52, 6]], '#ffd166', OUT, 4.5);
    // flame breath
    if (o.anim === 'throw' || o.anim === 'cast' || o.anim === 'charge') {
      for (let i = 0; i < 3; i++) flame(ctx, 82 + i * 18, -2 + Math.sin(t * 10 + i) * 4, 0.8 - i * 0.16, t + i * 0.2, '#fff2a0', i % 2 ? '#ff8b3d' : '#ff5e3a');
    } else {
      circle(ctx, 76, 2, 4 + Math.sin(t * 5) * 1.5, 'rgba(255,220,140,0.5)');
    }
    ctx.restore();
    ctx.restore();
    if (o.state === 'vulnerable') weakStars(ctx, t, 0, -262, 74);
  },

  // ---- SEA MONSTER ----
  seamonster(ctx, o) {
    const t = o.t, bob = Math.sin(t * 2) * 6;
    bossShadow(ctx, 110);
    ctx.translate(0, bob * 0.4);
    // tentacles rising from base
    for (let i = 0; i < 7; i++) {
      const baseX = -96 + i * 32;
      const sw = Math.sin(t * 2.2 + i * 1.1) * 18;
      ctx.beginPath(); ctx.moveTo(baseX, 0);
      ctx.bezierCurveTo(baseX - 24 + sw, -44, baseX + 30 - sw, -70, baseX + sw * 0.6, -104);
      ctx.strokeStyle = OUT; ctx.lineWidth = 30; ctx.lineCap = 'round'; ctx.stroke();
      ctx.strokeStyle = i % 2 ? '#7b57d6' : '#9b6bff'; ctx.lineWidth = 21; ctx.stroke();
      // suckers
      for (let k = 0; k < 3; k++) circle(ctx, baseX + sw * (0.2 + k * 0.15) + (k % 2 ? 8 : -6), -22 - k * 24, 4.6, '#ffb3e4', OUT, 2);
      // curl tip
      circle(ctx, baseX + sw * 0.6, -104, 11, '#ff8bd0', OUT, 4);
    }
    // body
    ctx.save(); ctx.translate(0, -24);
    // crown / shells
    for (let i = -2; i <= 2; i++) {
      poly(ctx, [[i * 36 - 14, -148], [i * 38, -206 - (2 - Math.abs(i)) * 16], [i * 36 + 14, -148]], i % 2 ? '#ffd166' : '#ff9ad8', OUT, 4.8);
    }
    ellipse(ctx, 0, -98, 102, 92, '#8c6bff', OUT, 5.5);
    ellipse(ctx, 0, -78, 74, 62, '#b59bff', null);
    ellipse(ctx, 0, -66, 54, 42, '#e8dcff', null);
    // spots
    for (let i = 0; i < 5; i++) circle(ctx, -62 + i * 31, -142 + (i % 2) * 14, 8, '#7b57d6', OUT, 3);
    // eyes: big and one winking
    ellipse(ctx, -36, -104, 26, 28, '#ffffff', OUT, 5);
    circle(ctx, -30, -100, 13, '#33224f'); circle(ctx, -34, -106, 5, '#ffffff'); circle(ctx, -24, -94, 3, 'rgba(255,255,255,0.7)');
    ctx.beginPath(); ctx.moveTo(22, -98); ctx.quadraticCurveTo(40, -118, 58, -98); ctx.strokeStyle = OUT; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
    ellipse(ctx, -54, -74, 14, 8, 'rgba(255,120,170,0.4)'); ellipse(ctx, 54, -74, 14, 8, 'rgba(255,120,170,0.4)');
    // mouth / beak
    ctx.beginPath(); ctx.moveTo(-20, -60); ctx.quadraticCurveTo(0, -36, 20, -60); ctx.quadraticCurveTo(0, -48, -20, -60); ctx.closePath();
    ctx.fillStyle = '#4a2a6b'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
    // mantle
    ctx.beginPath(); ctx.moveTo(-100, -84); ctx.quadraticCurveTo(-130, -40, -88, -6); ctx.quadraticCurveTo(-56, -26, -62, -80); ctx.closePath();
    ctx.fillStyle = '#7350cc'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.stroke();
    // bubbles
    for (let i = 0; i < 4; i++) {
      const bx = -108 + i * 66 + Math.sin(t * 2 + i) * 10, by = -190 - ((t * 40 + i * 34) % 120);
      ctx.beginPath(); ctx.arc(bx, by, 8 + (i % 2) * 4, 0, TAU); ctx.strokeStyle = 'rgba(220,252,255,0.65)'; ctx.lineWidth = 3.5; ctx.stroke();
    }
    ctx.restore();
    if (o.state === 'vulnerable') weakStars(ctx, t, 0, -252, 76);
  },

  // ---- DARK KNIGHT ----
  darkknight(ctx, o) {
    const t = o.t, bob = Math.sin(t * 2.3) * 4;
    bossShadow(ctx, 88);
    ctx.translate(0, bob);
    if (o.anim === 'charge') ctx.rotate(0.12);
    // cape
    const cw = Math.sin(t * 3) * 10;
    ctx.beginPath(); ctx.moveTo(-50, -150); ctx.quadraticCurveTo(-118, -120, -106 + cw, -20); ctx.quadraticCurveTo(-74 + cw, -32, -58, -50); ctx.quadraticCurveTo(-36, -84, -26, -140); ctx.closePath();
    const cg = ctx.createLinearGradient(-110, -150, 0, -20); cg.addColorStop(0, '#e04f8a'); cg.addColorStop(1, '#3a1c6e');
    ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5.2; ctx.lineJoin = 'round'; ctx.stroke();
    // legs
    fillRR(ctx, -54, -62, 46, 64, 18, '#3d316b', OUT, 5.2); fillRR(ctx, 8, -62, 46, 64, 18, '#4c3e84', OUT, 5.2);
    fillRR(ctx, -58, -16, 52, 20, 9, '#2a2254', OUT, 4.5); fillRR(ctx, 6, -16, 54, 20, 9, '#342a66', OUT, 4.5);
    // shield arm (back)
    ctx.save(); ctx.translate(-68, -112); ctx.rotate(-0.12 + Math.sin(t * 2) * 0.05);
    fillRR(ctx, -26, 0, 34, 58, 14, '#4c3e84', OUT, 5);
    poly(ctx, [[-66, -22], [-22, -30], [4, -12], [0, 44], [-34, 62], [-68, 40]], '#342a66', OUT, 5);
    star(ctx, -34, 16, 20, 9, '#b987ff', OUT, 3.4);
    circle(ctx, -34, 16, 6, '#7df3ff', OUT, 2.4);
    ctx.restore();
    // torso armor
    ctx.beginPath(); ctx.moveTo(-54, -58); ctx.quadraticCurveTo(-74, -108, -58, -146); ctx.quadraticCurveTo(0, -168, 58, -146); ctx.quadraticCurveTo(74, -108, 54, -58); ctx.quadraticCurveTo(0, -44, -54, -58); ctx.closePath();
    const g = ctx.createLinearGradient(0, -160, 0, -48); g.addColorStop(0, '#7560c9'); g.addColorStop(1, '#3a2c76');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5.5; ctx.lineJoin = 'round'; ctx.stroke();
    // chest emblem: crescent moon
    glow(ctx, 0, -104, 44, '#ff8bd0', 0.45);
    circle(ctx, 0, -104, 24, '#2a1b55', OUT, 4);
    ctx.beginPath(); ctx.arc(0, -104, 16, 0.35 * Math.PI, 1.65 * Math.PI); ctx.quadraticCurveTo(-2, -104, Math.cos(0.35 * Math.PI) * 16, Math.sin(0.35 * Math.PI) * 16); ctx.closePath();
    ctx.fillStyle = '#ffb3e4'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    // belt
    fillRR(ctx, -58, -64, 116, 16, 6, '#2a1b55', OUT, 4); fillRR(ctx, -12, -67, 24, 22, 6, '#ffd166', OUT, 3.4);
    // sword arm (front, local +x, points toward players)
    const swing = o.anim === 'charge' ? -0.6 : 0;
    ctx.save(); ctx.translate(66, -122); ctx.rotate(0.25 + swing + Math.sin(t * 2.2) * 0.06 - (o.state === 'windup' ? 1.3 : 0));
    fillRR(ctx, -12, -8, 34, 66, 14, '#5b4a9f', OUT, 5);
    fillRR(ctx, -16, 46, 42, 26, 11, '#7560c9', OUT, 4.5);
    // crescent blade
    ctx.save(); ctx.translate(8, 66); ctx.rotate(-0.25);
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(38, 36, 26, 108); ctx.quadraticCurveTo(12, 60, -18, 26); ctx.closePath();
    const sg = ctx.createLinearGradient(0, 0, 30, 110); sg.addColorStop(0, '#e9e2ff'); sg.addColorStop(1, '#9a86e8');
    ctx.fillStyle = sg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4.5; ctx.lineJoin = 'round'; ctx.stroke();
    line(ctx, 2, 18, 20, 86, 'rgba(255,255,255,0.6)', 4);
    fillRR(ctx, -28, -6, 42, 12, 5, '#ffd166', OUT, 3.4);
    ctx.restore();
    ctx.restore();
    // helmet
    ctx.save(); ctx.translate(0, -160); ctx.rotate(o.state === 'vulnerable' ? Math.sin(t * 8) * 0.1 : 0);
    // plume
    ctx.beginPath(); ctx.moveTo(0, -48); ctx.quadraticCurveTo(14, -100, 64, -86 + Math.sin(t * 4) * 8); ctx.quadraticCurveTo(34, -76, 26, -46); ctx.closePath();
    ctx.fillStyle = '#e04f8a'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4.5; ctx.stroke();
    // horns
    poly(ctx, [[-46, -28], [-78, -74], [-26, -44]], '#4c3e84', OUT, 5); poly(ctx, [[46, -28], [78, -74], [26, -44]], '#4c3e84', OUT, 5);
    // helm
    ctx.beginPath(); ctx.moveTo(-54, -20); ctx.quadraticCurveTo(-58, -66, 0, -68); ctx.quadraticCurveTo(58, -66, 54, -20); ctx.quadraticCurveTo(46, 18, 0, 26); ctx.quadraticCurveTo(-46, 18, -54, -20); ctx.closePath();
    const hg = ctx.createLinearGradient(0, -68, 0, 26); hg.addColorStop(0, '#8a75e0'); hg.addColorStop(1, '#3a2c76');
    ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5.5; ctx.lineJoin = 'round'; ctx.stroke();
    // visor
    fillRR(ctx, -40, -36, 80, 28, 12, '#160f32', OUT, 4.5);
    const vis = o.state === 'vulnerable' ? '#ffd166' : '#ff7ae0';
    glow(ctx, -16, -22, 26, vis, 0.75); glow(ctx, 16, -22, 26, vis, 0.75);
    if (o.state === 'vulnerable') cuteEyes(ctx, -17, 17, -22, 8, 'hurt'); else { ellipse(ctx, -17, -22, 10, 7, vis); ellipse(ctx, 17, -22, 10, 7, vis); }
    // helmet ridge & gem
    line(ctx, 0, -66, 0, -38, '#ffd166', 5);
    poly(ctx, [[0, -70], [-8, -58], [0, -50], [8, -58]], '#7df3ff', OUT, 3.2);
    // chin guard
    for (let i = -2; i <= 2; i++) line(ctx, i * 12, 8, i * 12, 20, '#2a1b55', 4);
    ctx.restore();
    if (o.state === 'vulnerable') weakStars(ctx, t, 0, -268, 66);
  },

  // ---- THE TREASURE GUARDIAN ----
  guardian(ctx, o) {
    const t = o.t, bob = Math.sin(t * 2) * 4;
    bossShadow(ctx, 108);
    // floating golden ring behind shoulders
    ctx.save(); ctx.translate(0, -176); ctx.rotate(Math.sin(t * 0.8) * 0.1);
    glow(ctx, 0, 0, 160, '#ffd166', 0.25);
    ctx.beginPath(); ctx.arc(0, 0, 122, 0, TAU); ctx.strokeStyle = OUT; ctx.lineWidth = 15; ctx.stroke();
    ctx.strokeStyle = '#ffcb47'; ctx.lineWidth = 9; ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 0.4; star(ctx, Math.cos(a) * 122, Math.sin(a) * 122, 12, 5, '#ffe27a', OUT, 3); }
    ctx.restore();
    ctx.translate(0, bob);
    if (o.anim === 'charge') ctx.rotate(0.07);
    // legs
    fillRR(ctx, -68, -62, 56, 64, 18, '#b9853f', OUT, 5.2); fillRR(ctx, 12, -62, 56, 64, 18, '#d19a50', OUT, 5.2);
    fillRR(ctx, -74, -18, 66, 22, 10, '#8f632e', OUT, 4.8); fillRR(ctx, 8, -18, 68, 22, 10, '#a8763a', OUT, 4.8);
    // arms
    const raised = o.anim === 'slam' && o.state === 'windup' || o.anim === 'cast' && o.state === 'windup';
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 88, -142); ctx.rotate(side * (raised ? -1.4 : 0.14) + Math.sin(t * 2 + side) * 0.05);
      fillRR(ctx, side < 0 ? -28 : -8, -8, 36, 82, 15, side < 0 ? '#c7913e' : '#e0aa55', OUT, 5.2);
      fillRR(ctx, side < 0 ? -38 : -18, 62, 58, 56, 20, side < 0 ? '#b9853f' : '#d6a04c', OUT, 5.2);
      fillRR(ctx, side < 0 ? -34 : -14, 14, 46, 14, 5, '#ffe27a', OUT, 3.2);
      // knuckle gems
      for (let i = 0; i < 3; i++) circle(ctx, (side < 0 ? -28 : -8) + i * 17, 88, 5, '#7dffd6', OUT, 2.2);
      ctx.restore();
    }
    // torso
    ctx.beginPath(); ctx.moveTo(-78, -60); ctx.quadraticCurveTo(-102, -110, -84, -154); ctx.quadraticCurveTo(0, -174, 84, -154); ctx.quadraticCurveTo(102, -110, 78, -60); ctx.quadraticCurveTo(0, -44, -78, -60); ctx.closePath();
    const g = ctx.createLinearGradient(0, -168, 0, -48); g.addColorStop(0, '#ffe27a'); g.addColorStop(0.55, '#e0aa55'); g.addColorStop(1, '#a8753a');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5.5; ctx.lineJoin = 'round'; ctx.stroke();
    // chest sun carving
    ctx.save(); ctx.translate(0, -106);
    glow(ctx, 0, 0, 62 + (o.state === 'vulnerable' ? 24 : 0), '#ffe27a', 0.45 + (o.state === 'vulnerable' ? 0.3 : 0));
    circle(ctx, 0, 0, 34, '#6b4418', OUT, 4.5);
    circle(ctx, 0, 0, 27, '#ffcb47', OUT, 3.8);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; poly(ctx, [[Math.cos(a - 0.18) * 26, Math.sin(a - 0.18) * 26], [Math.cos(a) * 38, Math.sin(a) * 38], [Math.cos(a + 0.18) * 26, Math.sin(a + 0.18) * 26]], '#ffcb47', OUT, 2.8); }
    poly(ctx, [[0, -20], [15, 0], [0, 20], [-15, 0]], o.state === 'vulnerable' ? '#b9f8ff' : '#7dffd6', OUT, 3.4);
    poly(ctx, [[0, -20], [6, 0], [0, 8], [-6, 0]], 'rgba(255,255,255,0.65)');
    ctx.restore();
    // belt
    fillRR(ctx, -78, -68, 156, 18, 7, '#6b4418', OUT, 4.5);
    for (let i = -2; i <= 2; i++) circle(ctx, i * 26, -59, 6, i % 2 ? '#7dffd6' : '#ff8bd0', OUT, 2.4);
    // head: golden mask
    ctx.save(); ctx.translate(0, -172); ctx.rotate(o.state === 'vulnerable' ? Math.sin(t * 7) * 0.08 : 0);
    // feather headdress
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.3;
      ctx.save(); ctx.translate(0, -34); ctx.rotate(a);
      fillRR(ctx, -9, -72 + Math.abs(i) * 8, 18, 72 - Math.abs(i) * 8, 8, i % 2 ? '#3b9b86' : '#ffd166', OUT, 4);
      line(ctx, 0, -64 + Math.abs(i) * 8, 0, -10, 'rgba(255,255,255,0.3)', 4);
      ctx.restore();
    }
    // face
    ctx.beginPath(); ctx.moveTo(-44, -34); ctx.quadraticCurveTo(-50, -66, 0, -62); ctx.quadraticCurveTo(50, -66, 44, -34); ctx.lineTo(38, 18); ctx.quadraticCurveTo(0, 36, -38, 18); ctx.closePath();
    const fg = ctx.createLinearGradient(0, -64, 0, 34); fg.addColorStop(0, '#ffe896'); fg.addColorStop(1, '#d19a50');
    ctx.fillStyle = fg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5.5; ctx.lineJoin = 'round'; ctx.stroke();
    // eye mask
    fillRR(ctx, -35, -42, 70, 30, 13, '#3b2340', OUT, 4.5);
    const eyeCol = o.state === 'vulnerable' ? '#ffe27a' : '#7dffd6';
    glow(ctx, -16, -27, 24, eyeCol, 0.75); glow(ctx, 16, -27, 24, eyeCol, 0.75);
    if (o.state === 'vulnerable') cuteEyes(ctx, -16, 16, -27, 8, 'hurt'); else if (o.eyes === 'happy') cuteEyes(ctx, -16, 16, -27, 8, 'happy'); else { ellipse(ctx, -16, -27, 10, 7, eyeCol); ellipse(ctx, 16, -27, 10, 7, eyeCol); circle(ctx, -14, -27, 3.2, '#24455c'); circle(ctx, 18, -27, 3.2, '#24455c'); }
    // nose
    poly(ctx, [[0, -8], [-9, 10], [9, 10]], '#b9853f', OUT, 3.4);
    // mouth
    fillRR(ctx, -20, 16, 40, 9, 4, '#5b3a1e', OUT, 3.2);
    for (let i = 0; i < 4; i++) fillRR(ctx, -13 + i * 8, 17, 5, 7, 2, '#ffe27a', OUT, 1.2);
    // gem on forehead
    poly(ctx, [[0, -58], [10, -45], [0, -34], [-10, -45]], '#ff8bd0', OUT, 3.2);
    ctx.restore();
    if (o.state === 'vulnerable') weakStars(ctx, t, 0, -292, 78);
  }
};

const BOSS_HEIGHTS = { konga: 235, titan: 245, frost: 250, dragon: 255, seamonster: 235, darkknight: 240, guardian: 268 };
const BOSS_WIDTHS = { konga: 190, titan: 200, frost: 195, dragon: 210, seamonster: 205, darkknight: 170, guardian: 200 };

export function drawBoss(ctx, id, x, y, opts = {}) {
  const fn = B_DRAW[id] || B_DRAW.konga;
  const facing = opts.facing === -1 ? -1 : 1;
  const t = opts.t || 0;
  const phase = opts.phase || 1;
  const H = BOSS_HEIGHTS[id] || 230;
  ctx.save();
  ctx.translate(x, y);
  // phase aura behind
  if (phase >= 2 || opts.state === 'vulnerable') {
    const aura = opts.state === 'vulnerable' ? '#7df3ff' : phase >= 3 ? '#ff5e7a' : '#ffb347';
    glow(ctx, 0, -H * 0.5, H * 0.82, aura, opts.state === 'vulnerable' ? 0.25 + Math.sin(t * 6) * 0.06 : 0.16 + (phase - 2) * 0.08);
  }
  if (opts.flash > 0) glow(ctx, 0, -H * 0.48, H * 0.62, '#ffffff', Math.min(0.85, opts.flash * 1.4));
  ctx.scale(facing, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.state === 'dead') {
    ctx.translate(Math.sin(t * 30) * 4, 0);
    ctx.rotate(Math.sin(t * 12) * 0.04);
  }
  fn(ctx, { t, state: opts.state || 'idle', anim: opts.anim || 'idle', phase, eyes: opts.eyes || 'open', ratio: opts.ratio ?? 1 });
  ctx.restore();
}

export function getBossSize(id) {
  return { w: BOSS_WIDTHS[id] || 190, h: BOSS_HEIGHTS[id] || 230 };
}

// Boss portraits for UI cards / HUD (simplified thumbnail on a small canvas)
export function drawBossCard(canvas, bossId, t = 0) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#5a2d73'); g.addColorStop(1, '#1a1238');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  glow(ctx, w * 0.5, h * 0.45, w * 0.5, '#ff8b5e', 0.32);
  const H = BOSS_HEIGHTS[bossId] || 230;
  const scale = Math.min(w / 270, h / (H + 30));
  ctx.save();
  ctx.translate(w * 0.5, h * 0.94);
  ctx.scale(scale, scale);
  ctx.translate(0, 0);
  drawBoss(ctx, bossId, 0, 0, { facing: 1, state: 'idle', t, phase: 1 });
  ctx.restore();
}
