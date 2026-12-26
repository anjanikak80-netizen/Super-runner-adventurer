// ============================================================
// Scenery - layered parallax backgrounds and animated weather
// ============================================================
import { VIEW_W, VIEW_H, WORLDS } from './data.js';
import { rr, fillRR, circle, ellipse, poly, line, star, glow, hexA, OUT, seededRand, TAU, text } from './artcore.js';

const PALS = Object.fromEntries(WORLDS.map((w) => [w.theme, w.palette]));

function tile(i, n, spacing, camX, parallax, offset = 0) {
  const total = n * spacing;
  return (((i * spacing + offset - camX * parallax) % total) + total) % total - spacing;
}

function skyGradient(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  stops.forEach(([p, c]) => g.addColorStop(p, c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function sunBurst(ctx, x, y, r, color, t) {
  glow(ctx, x, y, r * 3.4, color, 0.35);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 0.05);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(TAU / 12);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 5.6, -r * 0.24);
    ctx.lineTo(r * 5.6, r * 0.24);
    ctx.closePath();
    ctx.fillStyle = hexA(color, 0.07);
    ctx.fill();
  }
  ctx.restore();
  circle(ctx, x, y, r, color, null);
  circle(ctx, x, y, r * 0.86, 'rgba(255,255,255,0.22)');
}

function cloud(ctx, x, y, s, color, alpha = 0.85) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 28 * s, Math.PI, 0);
  ctx.arc(x + 34 * s, y - 12 * s, 36 * s, Math.PI, 0);
  ctx.arc(x + 76 * s, y, 26 * s, Math.PI, 0);
  ctx.rect(x - 28 * s, y, 132 * s, 26 * s);
  ctx.fill();
  ctx.restore();
}

function silhouetteTree(ctx, x, baseY, s, color, trunk) {
  fillRR(ctx, x - 14 * s, baseY - 220 * s, 28 * s, 230 * s, 10 * s, trunk);
  circle(ctx, x, baseY - 250 * s, 74 * s, color);
  circle(ctx, x - 62 * s, baseY - 210 * s, 52 * s, color);
  circle(ctx, x + 60 * s, baseY - 214 * s, 56 * s, color);
  circle(ctx, x - 22 * s, baseY - 306 * s, 50 * s, color);
  circle(ctx, x + 30 * s, baseY - 292 * s, 44 * s, color);
}

function pine(ctx, x, baseY, s, color, snow) {
  fillRR(ctx, x - 6 * s, baseY - 28 * s, 12 * s, 32 * s, 4, '#4a3a4f');
  for (let i = 0; i < 3; i++) {
    const w = (46 - i * 9) * s, yy = baseY - 30 * s - i * 44 * s;
    poly(ctx, [[x - w, yy], [x, yy - 68 * s], [x + w, yy]], color);
    if (snow) poly(ctx, [[x - w * 0.42, yy - 28 * s], [x, yy - 68 * s], [x + w * 0.42, yy - 28 * s], [x + 8 * s, yy - 38 * s], [x - 6 * s, yy - 32 * s]], '#f4fcff');
  }
}

function drawJungle(ctx, camX, t, p) {
  skyGradient(ctx, [[0, '#4fd0ff'], [0.5, '#a8f0ea'], [1, '#ecffd2']]);
  sunBurst(ctx, 1040, 118, 54, '#fff6b8', t);
  // clouds
  for (let i = 0; i < 5; i++) {
    const x = tile(i, 5, 340, camX, 0.08, 80) + Math.sin(t * 0.2 + i) * 8;
    cloud(ctx, x, 95 + (i % 2) * 46, 0.9 + (i % 3) * 0.18, '#ffffff', 0.75);
  }
  // far hills and trees
  for (let i = 0; i < 7; i++) {
    const x = tile(i, 7, 260, camX, 0.1, 120);
    ellipse(ctx, x, 610, 220, 150, hexA(p.far, 0.8));
  }
  for (let i = 0; i < 8; i++) {
    const x = tile(i, 8, 250, camX, 0.16, 30);
    silhouetteTree(ctx, x, 640, 0.62 + (i % 3) * 0.08, hexA(p.far, 0.92), '#42865f');
  }
  // waterfalls in the distance
  for (let i = 0; i < 3; i++) {
    const x = tile(i, 3, 620, camX, 0.2, 480);
    fillRR(ctx, x - 46, 300, 92, 360, 30, '#6c9a80');
    fillRR(ctx, x - 34, 310, 68, 350, 24, '#c8f6ff');
    for (let k = 0; k < 5; k++) {
      const yy = 320 + ((t * 200 + k * 72) % 340);
      line(ctx, x - 22 + k * 11, yy, x - 22 + k * 11, yy + 34, 'rgba(255,255,255,0.75)', 5);
    }
    ellipse(ctx, x, 662, 62, 16, 'rgba(230,252,255,0.75)');
  }
  // mid canopy trees
  for (let i = 0; i < 7; i++) {
    const x = tile(i, 7, 360, camX, 0.32, 40);
    const s = 0.95 + (i % 3) * 0.2;
    // trunk
    ctx.beginPath();
    ctx.moveTo(x - 34 * s, 700); ctx.quadraticCurveTo(x - 22 * s, 500, x - 14 * s, 300 * s);
    ctx.lineTo(x + 16 * s, 300 * s); ctx.quadraticCurveTo(x + 28 * s, 500, x + 40 * s, 700); ctx.closePath();
    ctx.fillStyle = i % 2 ? '#5d7d4d' : '#4f6f45'; ctx.fill();
    line(ctx, x - 8 * s, 560, x - 14 * s, 380 * s, 'rgba(255,255,255,0.1)', 7 * s);
    // branch
    ctx.strokeStyle = '#4f6f45'; ctx.lineWidth = 16 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, 430); ctx.quadraticCurveTo(x + 60 * s, 400, x + 95 * s, 340); ctx.stroke();
    // canopy
    const cc = ['#2c9863', '#37a86b', '#238257'];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU;
      circle(ctx, x + Math.cos(a) * 92 * s + (k === 0 ? 0 : 0), 246 + Math.sin(a) * 54 * s, (60 + (k % 3) * 8) * s, cc[k % 3]);
    }
    circle(ctx, x - 30 * s, 222, 62 * s, '#48ba78');
    circle(ctx, x + 44 * s, 208, 52 * s, '#56c983');
    // vines
    for (let k = 0; k < 3; k++) {
      const vx = x - 70 + k * 68 + (i % 3) * 9;
      ctx.beginPath(); ctx.moveTo(vx, 290); ctx.quadraticCurveTo(vx + Math.sin(t * 1.3 + k + i) * 18, 360, vx - 8, 410 + k * 14);
      ctx.strokeStyle = '#2a7f58'; ctx.lineWidth = 4.5; ctx.stroke();
    }
  }
  // near dark foliage corners
  for (let i = 0; i < 6; i++) {
    const x = tile(i, 6, 420, camX, 0.58, 100);
    ctx.fillStyle = i % 2 ? '#164b3c' : '#1b5744';
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.ellipse(x + k * 26, -8 + (k % 2) * 20, 48, 34, 0.6 + k * 0.3, 0, TAU);
      ctx.fill();
    }
  }
  // soft god rays
  const g = ctx.createLinearGradient(860, 0, 560, 700);
  g.addColorStop(0, 'rgba(255,250,190,0.2)'); g.addColorStop(1, 'rgba(255,250,190,0)');
  ctx.fillStyle = g;
  poly(ctx, [[980, 0], [1160, 0], [700, 720], [420, 720]], g);
}

function drawDesert(ctx, camX, t, p) {
  skyGradient(ctx, [[0, '#ff9c5a'], [0.42, '#ffcd85'], [1, '#fff1c9']]);
  sunBurst(ctx, 960, 170, 74, '#fff4c2', t);
  for (let i = 0; i < 4; i++) cloud(ctx, tile(i, 4, 420, camX, 0.06, 100), 100 + (i % 2) * 40, 0.75, '#ffe9c8', 0.5);
  // far pyramids
  for (let i = 0; i < 5; i++) {
    const x = tile(i, 5, 520, camX, 0.12, 120);
    const s = i % 2 === 0 ? 1 : 0.72;
    const base = 640, h = 300 * s, w = 270 * s;
    poly(ctx, [[x - w, base], [x, base - h], [x + w, base]], '#d9955a');
    poly(ctx, [[x, base - h], [x + w, base], [x + w * 0.25, base]], '#c47f47');
    // cap + bands
    poly(ctx, [[x - w * 0.19, base - h * 0.82], [x, base - h], [x + w * 0.19, base - h * 0.82]], '#ffd88f');
    for (let k = 1; k < 4; k++) line(ctx, x - w * (0.2 + k * 0.2), base - h * (1 - k * 0.22) + 4, x + w * (0.2 + k * 0.2), base - h * (1 - k * 0.22) + 4, 'rgba(120,70,40,0.18)', 2.4);
  }
  // dunes far
  for (let i = 0; i < 6; i++) {
    const x = tile(i, 6, 380, camX, 0.2, 50);
    ellipse(ctx, x, 660, 280, 120, p.far);
  }
  // mid dunes + ruins
  for (let i = 0; i < 6; i++) {
    const x = tile(i, 6, 460, camX, 0.34, 200);
    ellipse(ctx, x, 700, 330, 150, p.mid);
  }
  for (let i = 0; i < 5; i++) {
    const x = tile(i, 5, 520, camX, 0.4, 60);
    if (i % 2 === 0) {
      // ruined column
      fillRR(ctx, x - 24, 420, 48, 230, 6, '#c78a4e');
      fillRR(ctx, x - 34, 404, 68, 22, 7, '#e3b26c');
      poly(ctx, [[x - 34, 404], [x - 22, 380], [x + 28, 386], [x + 34, 404]], '#e3b26c');
      line(ctx, x - 12, 450, x - 12, 630, 'rgba(255,255,255,0.14)', 6);
      for (let k = 0; k < 3; k++) line(ctx, x - 24, 470 + k * 42, x + 24, 470 + k * 42, 'rgba(120,76,40,0.35)', 3);
    } else {
      // cactus silhouette
      fillRR(ctx, x - 12, 500, 24, 140, 12, '#b5793f');
      fillRR(ctx, x - 46, 530, 22, 56, 11, '#b5793f'); fillRR(ctx, x - 46, 530, 54, 18, 9, '#b5793f');
      fillRR(ctx, x + 24, 512, 22, 64, 11, '#b5793f'); fillRR(ctx, x + 6, 512, 40, 18, 9, '#b5793f');
    }
  }
  // blowing sand ribbons
  for (let i = 0; i < 4; i++) {
    const yy = 360 + i * 54;
    ctx.beginPath();
    for (let k = 0; k <= 10; k++) {
      const xx = ((k / 10) * (VIEW_W + 300) - ((t * (60 + i * 20) + i * 260) % (VIEW_W + 300))) + 0;
      const px = xx, py = yy + Math.sin(k * 1.3 + t * 1.4 + i) * 12;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(255,236,190,0.32)'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
  }
}

function drawIce(ctx, camX, t, p) {
  skyGradient(ctx, [[0, '#5fb9f2'], [0.5, '#b9e6ff'], [1, '#f2fcff']]);
  sunBurst(ctx, 990, 130, 52, '#ffffff', t);
  for (let i = 0; i < 5; i++) cloud(ctx, tile(i, 5, 380, camX, 0.07, 60), 110 + (i % 3) * 44, 0.9, '#ffffff', 0.7);
  // far peaks
  for (let i = 0; i < 6; i++) {
    const x = tile(i, 6, 360, camX, 0.12, 120);
    const h = (i % 3 === 0 ? 330 : 250), w = 200 + (i % 2) * 40;
    poly(ctx, [[x - w, 650], [x - 26, 650 - h], [x + 14, 650 - h * 0.86], [x + w, 650]], i % 2 ? '#a8d4ef' : '#92c4e6');
    poly(ctx, [[x - 26, 650 - h], [x + 14, 650 - h * 0.86], [x + 62, 650 - h * 0.62], [x + 14, 650 - h * 0.7], [x - 12, 650 - h * 0.56], [x - 44, 650 - h * 0.66]], '#ffffff');
    poly(ctx, [[x + 14, 650 - h * 0.86], [x + w, 650], [x + 40, 650]], 'rgba(70,130,190,0.16)');
  }
  // mid snow hills
  for (let i = 0; i < 6; i++) {
    const x = tile(i, 6, 420, camX, 0.26, 80);
    ellipse(ctx, x, 670, 300, 130, i % 2 ? '#c4e5fb' : '#aed9f4');
    ellipse(ctx, x - 30, 640, 180, 60, 'rgba(255,255,255,0.55)');
  }
  // frozen lake glints
  for (let i = 0; i < 4; i++) {
    const x = tile(i, 4, 560, camX, 0.3, 380);
    ellipse(ctx, x, 656, 160, 20, 'rgba(220,248,255,0.75)');
    for (let k = 0; k < 3; k++) line(ctx, x - 80 + k * 60, 654, x - 30 + k * 60, 654, 'rgba(255,255,255,0.85)', 3);
  }
  // near icy pines
  for (let i = 0; i < 8; i++) {
    const x = tile(i, 8, 300, camX, 0.46, 100);
    pine(ctx, x, 690, 0.95 + (i % 3) * 0.16, i % 2 ? '#4b7b9f' : '#3e6d92', true);
  }
  // crystals
  for (let i = 0; i < 5; i++) {
    const x = tile(i, 5, 460, camX, 0.52, 250);
    for (let k = 0; k < 3; k++) {
      poly(ctx, [[x - 18 + k * 16, 690], [x - 8 + k * 16, 610 - k * 22], [x + 8 + k * 16, 690]], hexA('#dff8ff', 0.85), 'rgba(80,150,200,0.5)', 2);
    }
  }
  // mist overlay
  const g = ctx.createLinearGradient(0, 520, 0, 720);
  g.addColorStop(0, 'rgba(240,252,255,0)'); g.addColorStop(1, 'rgba(240,252,255,0.4)');
  ctx.fillStyle = g; ctx.fillRect(0, 500, VIEW_W, 220);
}

function drawDragon(ctx, camX, t, p) {
  skyGradient(ctx, [[0, '#1c1238'], [0.45, '#5a2645'], [0.8, '#d9582f'], [1, '#ffad55']]);
  // stars
  const rand = seededRand(4242);
  for (let i = 0; i < 46; i++) {
    const x = (rand() * VIEW_W - camX * 0.02 + VIEW_W * 4) % VIEW_W;
    const y = rand() * 250;
    const a = 0.25 + 0.5 * Math.abs(Math.sin(t * 1.4 + i));
    circle(ctx, x, y, 1 + (i % 3) * 0.6, `rgba(255,238,210,${a})`);
  }
  glow(ctx, 980, 560, 520, '#ff7a3d', 0.3);
  // far volcano
  for (let i = 0; i < 4; i++) {
    const x = tile(i, 4, 620, camX, 0.1, 80);
    poly(ctx, [[x - 340, 680], [x - 90, 300], [x - 40, 302], [x + 70, 390], [x + 340, 680]], i % 2 ? '#4d2138' : '#3e1b33');
    // crater glow
    ellipse(ctx, x - 64, 318, 42, 15, '#ff8b3d');
    glow(ctx, x - 64, 312, 100, '#ff9b4a', 0.55);
    // lava streaks
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(x - 70 + k * 18, 330);
      ctx.quadraticCurveTo(x - 110 + k * 50 + Math.sin(t + k) * 10, 440, x - 150 + k * 90, 620);
      ctx.strokeStyle = k === 1 ? '#ffb347' : '#ff6f3d'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
    }
    // smoke
    for (let k = 0; k < 4; k++) {
      const sy = 280 - ((t * 22 + k * 40) % 160);
      circle(ctx, x - 64 + Math.sin(t * 0.7 + k * 1.7) * 26, sy, 26 + k * 8, hexA('#2a1730', 0.42 - k * 0.07));
    }
  }
  // mid rocks
  for (let i = 0; i < 6; i++) {
    const x = tile(i, 6, 420, camX, 0.24, 120);
    poly(ctx, [[x - 240, 690], [x - 110, 500], [x - 30, 550], [x + 70, 470], [x + 250, 690]], p.mid);
    line(ctx, x - 110, 502, x - 40, 680, 'rgba(255,140,70,0.35)', 4);
    line(ctx, x + 70, 472, x + 110, 650, 'rgba(255,140,70,0.28)', 4);
  }
  // lava glow horizon between layers
  const hg = ctx.createLinearGradient(0, 560, 0, 720);
  hg.addColorStop(0, 'rgba(255,120,50,0)'); hg.addColorStop(1, 'rgba(255,130,50,0.36)');
  ctx.fillStyle = hg; ctx.fillRect(0, 560, VIEW_W, 160);
  // near jagged rocks + dead trees
  for (let i = 0; i < 6; i++) {
    const x = tile(i, 6, 380, camX, 0.46, 200);
    poly(ctx, [[x - 90, 720], [x - 40, 610], [x + 10, 650], [x + 60, 580], [x + 110, 720]], '#2c1328');
    if (i % 2 === 0) {
      line(ctx, x + 40, 600, x + 60, 520, '#2c1328', 12);
      line(ctx, x + 60, 545, x + 26, 500, '#2c1328', 8);
      line(ctx, x + 56, 536, x + 92, 496, '#2c1328', 8);
    }
  }
  // drifting sparks
  for (let i = 0; i < 10; i++) {
    const yy = 640 - ((t * (30 + i * 7) + i * 70) % 520);
    const xx = ((i * 173 + Math.sin(t + i) * 40) % VIEW_W);
    circle(ctx, xx, yy, 2 + (i % 2), hexA('#ffd166', 0.8));
  }
}

function drawSea(ctx, camX, t, p) {
  skyGradient(ctx, [[0, '#0c3d85'], [0.42, '#167bb2'], [0.8, '#27a5c4'], [1, '#64d5d8']]);
  // light rays from surface
  for (let i = 0; i < 6; i++) {
    const x = tile(i, 6, 300, camX, 0.05, 80) + Math.sin(t * 0.3 + i) * 30;
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 80, 0); ctx.lineTo(x + 260, 700); ctx.lineTo(x + 60, 700); ctx.closePath();
    const g = ctx.createLinearGradient(x, 0, x + 100, 660);
    g.addColorStop(0, 'rgba(200,250,255,0.2)'); g.addColorStop(1, 'rgba(200,250,255,0)');
    ctx.fillStyle = g; ctx.fill();
  }
  // surface shimmer
  ctx.beginPath();
  for (let x = 0; x <= VIEW_W; x += 24) ctx.lineTo(x, 34 + Math.sin(x * 0.02 + t * 1.7) * 8);
  ctx.strokeStyle = 'rgba(220,252,255,0.35)'; ctx.lineWidth = 8; ctx.stroke();
  // far sunken castle
  for (let i = 0; i < 3; i++) {
    const x = tile(i, 3, 640, camX, 0.1, 240);
    for (let k = 0; k < 5; k++) {
      const sx = x + (k - 2) * 78, sh = 130 + (k === 0 || k === 4 ? 90 : k === 2 ? 160 : 40);
      fillRR(ctx, sx - 26, 680 - sh, 52, sh, 14, '#1b6696');
      poly(ctx, [[sx - 30, 680 - sh], [sx, 680 - sh - 62], [sx + 30, 680 - sh]], '#2479a8');
      poly(ctx, [[sx - 18, 680 - sh], [sx, 680 - sh - 38], [sx + 18, 680 - sh]], '#1b6696');
    }
    ellipse(ctx, x, 676, 260, 55, '#1a5f8d');
    glow(ctx, x, 560, 200, '#7ff3ff', 0.14);
  }
  // far fish schools
  for (let k = 0; k < 8; k++) {
    const fx = ((k * 190 + t * 26 + Math.sin(k * 2) * 30) % (VIEW_W + 100)) - 50;
    const fy = 170 + (k % 4) * 46 + Math.sin(t * 1.5 + k) * 8;
    poly(ctx, [[fx, fy], [fx - 14, fy - 7], [fx - 14, fy + 7]], hexA('#0e4a7a', 0.55));
  }
  // mid coral and kelp
  for (let i = 0; i < 7; i++) {
    const x = tile(i, 7, 300, camX, 0.3, 140);
    // coral shapes
    fillRR(ctx, x - 12, 560, 24, 160, 12, i % 2 ? '#1c6d8a' : '#185d7c');
    circle(ctx, x - 28, 570, 26, i % 2 ? '#247e98' : '#1e6f8c');
    circle(ctx, x + 26, 566, 30, i % 2 ? '#1f738f' : '#257c96');
    circle(ctx, x, 540, 34, i % 3 ? '#2b8ba3' : '#236f8d');
    // kelp
    for (let k = 0; k < 3; k++) {
      const kx = x + 70 + k * 32;
      ctx.beginPath(); ctx.moveTo(kx, 700);
      ctx.bezierCurveTo(kx - 30 + Math.sin(t * 1.2 + k + i) * 24, 620, kx + 30, 560, kx - 8 + Math.sin(t * 1.5 + k) * 26, 480 - k * 20);
      ctx.strokeStyle = i % 2 ? '#1a6f7a' : '#155f70'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  // near dark coral corners
  for (let i = 0; i < 5; i++) {
    const x = tile(i, 5, 420, camX, 0.55, 60);
    circle(ctx, x - 40, 730, 90, '#0e365c');
    circle(ctx, x + 50, 742, 74, '#0e365c');
    ctx.beginPath(); ctx.ellipse(x, 730, 60, 80, 0, Math.PI, 0); ctx.fillStyle = '#0b2d51'; ctx.fill();
  }
  // caustic dots
  for (let i = 0; i < 14; i++) {
    const x = (i * 139 + Math.sin(t * 0.7 + i) * 30 + VIEW_W * 3) % VIEW_W;
    const y = (i * 83 + Math.cos(t * 0.5 + i * 2) * 24) % 520;
    circle(ctx, x, y, 2 + (i % 3), 'rgba(200,250,255,0.16)');
  }
}

function drawCastle(ctx, camX, t, p) {
  skyGradient(ctx, [[0, '#0d0b2b'], [0.5, '#2a1b5a'], [0.85, '#623b8f'], [1, '#9a66b5']]);
  const rand = seededRand(909);
  for (let i = 0; i < 70; i++) {
    const x = (rand() * VIEW_W - camX * 0.02 + VIEW_W * 5) % VIEW_W;
    const y = rand() * 420;
    const a = 0.25 + 0.6 * Math.abs(Math.sin(t * 1.2 + i * 2.3));
    if (i % 6 === 0) { star(ctx, x, y, 4 + (i % 3) * 1.4, 1.6, `rgba(255,246,200,${a})`); }
    else circle(ctx, x, y, 1 + (i % 3) * 0.5, `rgba(235,230,255,${a})`);
  }
  // moon
  glow(ctx, 1015, 140, 260, '#f4e9ff', 0.38);
  circle(ctx, 1015, 140, 72, '#fff4d3');
  circle(ctx, 985, 120, 16, 'rgba(210,195,165,0.55)');
  circle(ctx, 1040, 158, 22, 'rgba(210,195,165,0.45)');
  circle(ctx, 1025, 105, 10, 'rgba(210,195,165,0.5)');
  // bat silhouettes
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 330 + t * 34) % (VIEW_W + 100)) - 50;
    const by = 190 + (i % 2) * 60 + Math.sin(t * 3 + i) * 16;
    poly(ctx, [[bx, by], [bx - 16, by - 9], [bx - 6, by + 2], [bx, by + 5], [bx + 6, by + 2], [bx + 16, by - 9]], 'rgba(25,18,55,0.75)');
  }
  // far castle silhouette
  for (let i = 0; i < 3; i++) {
    const x = tile(i, 3, 760, camX, 0.12, 360);
    const base = 650;
    fillRR(ctx, x - 170, base - 210, 340, 220, 8, '#261d54');
    for (let k = 0; k < 5; k++) {
      const tx = x - 190 + k * 95;
      const th = k % 2 === 0 ? 300 : 220;
      fillRR(ctx, tx - 30, base - th, 60, th, 6, '#2a205c');
      poly(ctx, [[tx - 42, base - th], [tx, base - th - 80], [tx + 42, base - th]], '#38276f');
      // glowing window
      const wy = base - th + 60;
      glow(ctx, tx, wy + 14, 34, '#ffd166', 0.35);
      rr(ctx, tx - 8, wy, 16, 28, 8); ctx.fillStyle = '#ffd166'; ctx.fill();
      line(ctx, tx, wy, tx, wy + 22, '#7a4a2a', 2);
    }
  }
  // mid wall & graveyard hills
  for (let i = 0; i < 5; i++) {
    const x = tile(i, 5, 420, camX, 0.26, 120);
    ellipse(ctx, x, 700, 300, 120, '#1d1542');
  }
  for (let i = 0; i < 6; i++) {
    const x = tile(i, 6, 360, camX, 0.38, 100);
    // dead tree
    line(ctx, x, 680, x, 500, '#1b1438', 20);
    line(ctx, x, 560, x - 54, 500, '#1b1438', 12);
    line(ctx, x, 540, x + 50, 470, '#1b1438', 12);
    line(ctx, x + 25, 500, x + 70, 480, '#1b1438', 7);
    line(ctx, x - 26, 530, x - 64, 520, '#1b1438', 7);
    // tombstone
    if (i % 2 === 0) {
      rr(ctx, x + 74, 630, 42, 60, 18); ctx.fillStyle = '#443a78'; ctx.fill();
      text(ctx, 'RIP', x + 95, 660, 13, '#c7b8ef', { weight: 800 });
    }
  }
  // near arches / pillars
  for (let i = 0; i < 4; i++) {
    const x = tile(i, 4, 520, camX, 0.54, 180);
    fillRR(ctx, x - 34, 280, 68, 450, 14, '#181038');
    fillRR(ctx, x - 48, 264, 96, 28, 10, '#2a1f58');
    // hanging banner
    poly(ctx, [[x - 24, 300], [x + 24, 300], [x + 24, 410], [x, 434], [x - 24, 410]], '#4a2a78');
    star(ctx, x, 350, 15, 6.5, '#8070c0');
  }
  // fog
  const fg = ctx.createLinearGradient(0, 470, 0, 720);
  fg.addColorStop(0, 'rgba(130,100,200,0)'); fg.addColorStop(1, 'rgba(130,100,200,0.34)');
  ctx.fillStyle = fg; ctx.fillRect(0, 460, VIEW_W, 260);
}

function drawTemple(ctx, camX, t, p) {
  skyGradient(ctx, [[0, '#22134e'], [0.45, '#7a3a7e'], [0.78, '#e9854f'], [1, '#ffd17d']]);
  sunBurst(ctx, 945, 190, 88, '#fff0a2', t);
  // stars top
  const rand = seededRand(1771);
  for (let i = 0; i < 34; i++) {
    const x = rand() * VIEW_W, y = rand() * 220;
    circle(ctx, x, y, 1 + (i % 2), `rgba(255,245,210,${0.3 + 0.45 * Math.abs(Math.sin(t + i))})`);
  }
  // far temple towers
  for (let i = 0; i < 4; i++) {
    const x = tile(i, 4, 560, camX, 0.1, 180);
    poly(ctx, [[x - 170, 680], [x - 80, 470], [x - 50, 400], [x + 50, 400], [x + 80, 470], [x + 170, 680]], '#5f3f78');
    fillRR(ctx, x - 60, 340, 120, 64, 8, '#6c4788');
    poly(ctx, [[x - 74, 340], [x, 290], [x + 74, 340]], '#ffd166');
    glow(ctx, x, 300, 80, '#ffd166', 0.35);
  }
  // distant mountains
  for (let i = 0; i < 6; i++) {
    const x = tile(i, 6, 380, camX, 0.16, 80);
    poly(ctx, [[x - 220, 680], [x - 60, 510], [x + 10, 560], [x + 90, 480], [x + 240, 680]], '#6b4277');
  }
  // stepped pyramid mid
  for (let i = 0; i < 3; i++) {
    const x = tile(i, 3, 700, camX, 0.26, 420);
    const base = 690;
    for (let s = 0; s < 5; s++) {
      const w = 280 - s * 44, h = 54, yy = base - (s + 1) * h;
      fillRR(ctx, x - w, yy, w * 2, h + 2, 3, s % 2 ? '#6d4a76' : '#5c3d68');
      line(ctx, x - w + 10, yy + 6, x + w - 10, yy + 6, 'rgba(255,209,102,0.28)', 3);
    }
    // top shrine
    fillRR(ctx, x - 56, base - 300, 112, 56, 5, '#7c5387');
    poly(ctx, [[x - 66, base - 300], [x, base - 348], [x + 66, base - 300]], '#9a6c9d');
    glow(ctx, x, base - 326, 60, '#ffd166', 0.4);
    circle(ctx, x, base - 322, 13, '#ffd166', OUT, 2.4);
    // stairs
    for (let k = 0; k < 4; k++) fillRR(ctx, x - 20 - k * 5, base - 54 * (k + 1), 40 + k * 10, 8, 2, 'rgba(255,209,102,0.4)');
  }
  // golden mist
  for (let i = 0; i < 6; i++) {
    const x = tile(i, 6, 460, camX, 0.34, 100);
    ellipse(ctx, x, 700, 320, 110, 'rgba(84,50,102,0.65)');
  }
  // near pillars with braziers
  for (let i = 0; i < 4; i++) {
    const x = tile(i, 4, 480, camX, 0.5, 220);
    fillRR(ctx, x - 30, 330, 60, 400, 10, '#3a2556');
    fillRR(ctx, x - 42, 312, 84, 28, 8, '#5a3b7a');
    fillRR(ctx, x - 42, 684, 84, 40, 8, '#5a3b7a');
    line(ctx, x - 10, 350, x - 10, 680, 'rgba(255,209,102,0.25)', 5);
    // brazier
    fillRR(ctx, x - 22, 288, 44, 20, 8, '#ffcb47', OUT, 2.6);
    const fy = 274 + Math.sin(t * 6 + i) * 4;
    glow(ctx, x, fy, 74, '#ff9b4a', 0.5 + Math.sin(t * 7 + i) * 0.1);
    poly(ctx, [[x - 15, 288], [x - 8 + Math.sin(t * 8 + i) * 4, fy - 22], [x, 288]], '#ff9b4a');
    poly(ctx, [[x + 2, 288], [x + 10 + Math.cos(t * 7 + i) * 3, fy - 16], [x + 16, 288]], '#ffd166');
    // hanging vines
    ctx.beginPath(); ctx.moveTo(x + 30, 312); ctx.quadraticCurveTo(x + 54 + Math.sin(t + i) * 8, 400, x + 38, 460);
    ctx.strokeStyle = '#3d7d61'; ctx.lineWidth = 6; ctx.stroke();
  }
  // warm foreground haze
  const fg = ctx.createLinearGradient(0, 560, 0, 720);
  fg.addColorStop(0, 'rgba(255,180,90,0)'); fg.addColorStop(1, 'rgba(255,180,90,0.24)');
  ctx.fillStyle = fg; ctx.fillRect(0, 560, VIEW_W, 160);
}

const DRAWERS = { jungle: drawJungle, desert: drawDesert, ice: drawIce, dragon: drawDragon, sea: drawSea, castle: drawCastle, temple: drawTemple };

// Mood lingkungan per level: 0 = pagi cerah, 1 = senja emas, 2 = malam bintang, 3 = fajar aura.
function drawMoodOverlay(ctx, theme, t, v) {
  if (v === 1) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, 'rgba(255,138,60,0.44)');
    g.addColorStop(0.45, 'rgba(255,170,90,0.18)');
    g.addColorStop(1, 'rgba(120,40,80,0.22)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    glow(ctx, 980, 180, 360, '#ffe08a', 0.35);
    circle(ctx, 980, 180, 58, 'rgba(255,236,170,0.88)');
    for (let i = 0; i < 4; i++) {
      const bx = ((i * 310 + t * 26) % (VIEW_W + 80)) - 40;
      const by = 150 + (i % 2) * 46 + Math.sin(t * 2 + i) * 8;
      line(ctx, bx - 10, by - 4, bx, by, 'rgba(60,30,60,0.5)', 2.6);
      line(ctx, bx, by, bx + 10, by - 4, 'rgba(60,30,60,0.5)', 2.6);
    }
  } else if (v === 2) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, 'rgba(10,14,58,0.72)');
    g.addColorStop(0.55, 'rgba(24,28,92,0.42)');
    g.addColorStop(1, 'rgba(20,12,56,0.3)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const rand = seededRand(9001 + theme.length * 37);
    for (let i = 0; i < 42; i++) {
      const x = rand() * VIEW_W;
      const y = rand() * 340;
      const a = 0.35 + 0.55 * Math.abs(Math.sin(t * 1.3 + i * 1.7));
      if (i % 7 === 0) star(ctx, x, y, 4 + (i % 3) * 1.3, 1.7, `rgba(255,246,200,${a})`);
      else circle(ctx, x, y, 1 + (i % 3) * 0.5, `rgba(230,236,255,${a})`);
    }
    glow(ctx, 1040, 120, 220, '#fff4d0', 0.4);
    circle(ctx, 1040, 120, 46, '#fff4d0');
    circle(ctx, 1025, 106, 10, 'rgba(210,195,165,0.5)');
    circle(ctx, 1056, 134, 13, 'rgba(210,195,165,0.42)');
    circle(ctx, 1048, 98, 6, 'rgba(210,195,165,0.45)');
  } else if (v === 3) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, 'rgba(160,110,255,0.38)');
    g.addColorStop(0.5, 'rgba(255,150,215,0.16)');
    g.addColorStop(1, 'rgba(90,220,200,0.14)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    glow(ctx, 240, 150, 300, '#ffb3e6', 0.3);
    glow(ctx, 1040, 220, 260, '#7df3ff', 0.22);
  }
}

export function drawBackground(ctx, theme, camX, t, variant = 0) {
  const p = PALS[theme] || PALS.jungle;
  const v = ((Math.round(variant) % 4) + 4) % 4;
  ctx.save();
  (DRAWERS[theme] || drawJungle)(ctx, camX, t, p);
  drawMoodOverlay(ctx, theme, t, v);
  // gentle top/bottom vignette
  const vg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  vg.addColorStop(0, 'rgba(15,10,45,0.16)'); vg.addColorStop(0.22, 'rgba(15,10,45,0)'); vg.addColorStop(0.86, 'rgba(15,10,45,0)'); vg.addColorStop(1, 'rgba(15,10,45,0.28)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();
}

// ---------- Ambient weather particles (drawn in screen space) ----------
const WEATHER_POINTS = {};
function weatherPoints(theme) {
  if (WEATHER_POINTS[theme]) return WEATHER_POINTS[theme];
  const r = seededRand(theme.length * 991 + theme.charCodeAt(0) * 31);
  const arr = [];
  for (let i = 0; i < 42; i++) arr.push({ x: r(), y: r(), s: 0.5 + r() * 1.1, p: r() * 10 });
  WEATHER_POINTS[theme] = arr;
  return arr;
}

export function drawWeather(ctx, theme, t, variant = 0) {
  const pts = weatherPoints(theme);
  ctx.save();
  if (theme === 'jungle') {
    for (let i = 0; i < pts.length; i++) {
      const q = pts[i];
      if (i % 3 === 0) {
        const x = ((q.x * VIEW_W + Math.sin(t * 0.6 + q.p) * 60 + t * 14) % VIEW_W);
        const y = (q.y * VIEW_H + Math.cos(t * 0.8 + q.p) * 40) % VIEW_H;
        glow(ctx, x, y, 14, '#fff28a', 0.65);
        circle(ctx, x, y, 2.4, '#fffbd0');
      } else {
        const x = (q.x * VIEW_W + t * (22 + q.s * 18)) % (VIEW_W + 60) - 30;
        const y = (q.y * VIEW_H + t * (34 + q.s * 22)) % VIEW_H;
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2 + q.p) * 0.9 + q.p);
        ellipse(ctx, 0, 0, 7 * q.s, 3.4 * q.s, i % 2 ? 'rgba(150,222,120,0.75)' : 'rgba(255,200,90,0.7)');
        ctx.restore();
      }
    }
  } else if (theme === 'desert') {
    for (let i = 0; i < 30; i++) {
      const q = pts[i];
      const x = ((q.x * (VIEW_W + 300) + t * (260 + q.s * 200)) % (VIEW_W + 300)) - 150;
      const y = q.y * VIEW_H;
      line(ctx, x, y, x - 42 * q.s, y + Math.sin(t + i) * 4, `rgba(255,230,170,${0.12 + q.s * 0.12})`, 2 + q.s * 1.5);
    }
  } else if (theme === 'ice') {
    for (const q of pts) {
      const x = ((q.x * VIEW_W + Math.sin(t * 0.8 + q.p) * 40 + t * 18) % VIEW_W);
      const y = (q.y * VIEW_H + t * (42 + q.s * 34)) % VIEW_H;
      circle(ctx, x, y, 1.6 + q.s * 2.2, `rgba(255,255,255,${0.45 + q.s * 0.35})`);
      if (q.s > 1.25) { line(ctx, x - 5, y, x + 5, y, 'rgba(255,255,255,0.65)', 1.6); line(ctx, x, y - 5, x, y + 5, 'rgba(255,255,255,0.65)', 1.6); }
    }
  } else if (theme === 'dragon') {
    for (let i = 0; i < 34; i++) {
      const q = pts[i];
      const x = ((q.x * VIEW_W + Math.sin(t * 1.4 + q.p) * 50) % VIEW_W);
      const y = VIEW_H - ((q.y * VIEW_H + t * (50 + q.s * 40)) % VIEW_H);
      const a = 0.35 + 0.45 * Math.abs(Math.sin(t * 3 + q.p));
      circle(ctx, x, y, 1.6 + q.s * 1.4, i % 3 === 0 ? `rgba(255,226,120,${a})` : `rgba(255,130,70,${a})`);
    }
  } else if (theme === 'sea') {
    for (let i = 0; i < 30; i++) {
      const q = pts[i];
      const x = (q.x * VIEW_W + Math.sin(t * 1.1 + q.p) * 26 + t * 12) % VIEW_W;
      const y = VIEW_H - ((q.y * VIEW_H + t * (34 + q.s * 40)) % VIEW_H);
      ctx.beginPath(); ctx.arc(x, y, 2 + q.s * 5, 0, TAU);
      ctx.strokeStyle = `rgba(220,252,255,${0.28 + q.s * 0.2})`; ctx.lineWidth = 2; ctx.stroke();
      circle(ctx, x - 2, y - 2, 1.4, 'rgba(255,255,255,0.6)');
    }
  } else if (theme === 'castle') {
    for (let i = 0; i < 16; i++) {
      const q = pts[i];
      const x = (q.x * VIEW_W + Math.sin(t * 0.5 + q.p) * 90) % VIEW_W;
      const y = 300 + q.y * 360 + Math.cos(t * 0.7 + q.p) * 30;
      glow(ctx, x, y, 20 + q.s * 10, i % 2 ? '#b28cff' : '#7de8ff', 0.35);
      circle(ctx, x, y, 2.2, '#efe6ff');
    }
    for (let i = 0; i < 4; i++) {
      const x = ((t * 22 + i * 390) % (VIEW_W + 300)) - 150;
      ellipse(ctx, x, 620 + i * 18, 240, 34, 'rgba(180,150,255,0.08)');
    }
  } else if (theme === 'temple') {
    for (let i = 0; i < 34; i++) {
      const q = pts[i];
      const x = (q.x * VIEW_W + Math.sin(t * 0.7 + q.p) * 40) % VIEW_W;
      const y = (q.y * VIEW_H - t * (14 + q.s * 18) + VIEW_H * 2) % VIEW_H;
      const a = 0.3 + 0.5 * Math.abs(Math.sin(t * 2 + q.p));
      if (i % 4 === 0) star(ctx, x, y, 4 + q.s * 2, 1.6, `rgba(255,236,150,${a})`);
      else circle(ctx, x, y, 1.4 + q.s * 1.2, `rgba(255,222,140,${a})`);
    }
  }
  // Extra particles per mood: 1 = kelopak senja, 2 = kunang-kunang malam, 3 = debu kilau fajar.
  const v = ((Math.round(variant) % 4) + 4) % 4;
  if (v === 1) {
    for (let i = 0; i < 18; i++) {
      const q = pts[i];
      const x = ((q.x * (VIEW_W + 120) + t * (50 + q.s * 30)) % (VIEW_W + 120)) - 60;
      const y = ((q.y * VIEW_H + t * (38 + q.s * 22)) % VIEW_H);
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.6 + q.p) * 1.1 + q.p);
      ellipse(ctx, 0, 0, 6.5 * q.s, 3 * q.s, i % 2 ? 'rgba(255,196,110,0.62)' : 'rgba(255,236,170,0.55)');
      ctx.restore();
    }
  } else if (v === 2) {
    for (let i = 0; i < 16; i++) {
      const q = pts[i];
      const x = (q.x * VIEW_W + Math.sin(t * 0.7 + q.p) * 50) % VIEW_W;
      const y = ((q.y * VIEW_H - t * (16 + q.s * 18) + VIEW_H * 2) % VIEW_H);
      const a = 0.35 + 0.5 * Math.abs(Math.sin(t * 2.4 + q.p));
      glow(ctx, x, y, 16, i % 3 === 0 ? '#ffe27a' : '#9ff3ff', a * 0.75);
      circle(ctx, x, y, 1.8 + q.s, `rgba(255,250,200,${a})`);
    }
  } else if (v === 3) {
    for (let i = 0; i < 20; i++) {
      const q = pts[i];
      const x = ((q.x * VIEW_W + Math.sin(t * 0.9 + q.p) * 60 + t * 20) % VIEW_W);
      const y = ((q.y * VIEW_H + Math.cos(t * 1.1 + q.p) * 40) % VIEW_H);
      const tw = 0.5 + 0.5 * Math.sin(t * 4 + q.p);
      star(ctx, x, y, 3.2 + q.s * 2.2 * tw, 1.3, i % 3 === 0 ? 'rgba(255,190,235,0.75)' : (i % 3 === 1 ? 'rgba(160,240,255,0.75)' : 'rgba(255,240,170,0.75)'));
    }
  }
  ctx.restore();
}

// Extra foreground layer drawn after main entities for depth (leaves, bubbles, etc.).
export function drawForeground(ctx, theme, camX, t, variant = 0) {
  ctx.save();
  if (theme === 'jungle') {
    for (let i = 0; i < 4; i++) {
      const x = tile(i, 4, 520, camX, 1.25, 140);
      ctx.fillStyle = 'rgba(15,64,50,0.9)';
      ctx.beginPath(); ctx.ellipse(x, VIEW_H + 10, 130, 62, -0.4, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 90, VIEW_H + 24, 90, 48, 0.3, Math.PI, 0); ctx.fill();
    }
  } else if (theme === 'sea') {
    for (let i = 0; i < 5; i++) {
      const x = tile(i, 5, 380, camX, 1.2, 200);
      ctx.beginPath(); ctx.moveTo(x, VIEW_H + 10); ctx.quadraticCurveTo(x + 30 + Math.sin(t * 1.5 + i) * 20, VIEW_H - 60, x + 14, VIEW_H - 120);
      ctx.strokeStyle = 'rgba(10,52,86,0.8)'; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.stroke();
    }
  } else if (theme === 'castle') {
    for (let i = 0; i < 3; i++) {
      const x = tile(i, 3, 760, camX, 1.1, 260);
      ctx.fillStyle = 'rgba(10,7,28,0.72)';
      ctx.beginPath(); ctx.ellipse(x, -10, 160, 70, 0, 0, Math.PI); ctx.fill();
    }
  }
  // Foreground extras per mood.
  const v = ((Math.round(variant) % 4) + 4) % 4;
  if (v === 1) {
    for (let i = 0; i < 6; i++) {
      const x = ((i * 240 + 80 - camX * 1.15) % (VIEW_W + 240) + VIEW_W + 240) % (VIEW_W + 240) - 120;
      const y = 660 + Math.sin(t * 1.4 + i) * 6;
      glow(ctx, x, y, 34, '#ffb347', 0.35);
      circle(ctx, x, y, 5, 'rgba(255,226,150,0.85)');
    }
  } else if (v === 2) {
    const g = ctx.createLinearGradient(0, VIEW_H - 170, 0, VIEW_H);
    g.addColorStop(0, 'rgba(40,40,110,0)'); g.addColorStop(1, 'rgba(40,40,110,0.32)');
    ctx.fillStyle = g; ctx.fillRect(0, VIEW_H - 170, VIEW_W, 170);
    for (let i = 0; i < 8; i++) {
      const x = (i * 173 + Math.sin(t * 0.6 + i) * 40 + VIEW_W) % VIEW_W;
      const y = VIEW_H - 90 - (i % 4) * 36 + Math.sin(t * 2 + i) * 10;
      glow(ctx, x, y, 14 + Math.sin(t * 3 + i) * 4, '#ffe27a', 0.5);
      circle(ctx, x, y, 2.2, 'rgba(255,250,210,0.9)');
    }
  } else if (v === 3) {
    for (let i = 0; i < 9; i++) {
      const x = ((i * 157 + t * 46) % (VIEW_W + 80)) - 40;
      const y = VIEW_H - 40 - ((i * 83 + t * 22) % 150) + Math.sin(t * 1.8 + i) * 10;
      ellipse(ctx, x, y, 9, 4.5, i % 2 ? 'rgba(255,170,225,0.35)' : 'rgba(150,240,255,0.3)', null, 0, Math.sin(t + i));
    }
  }
  ctx.restore();
}
