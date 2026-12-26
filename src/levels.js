// ============================================================
// Level generator - builds deterministic, curated adventure levels
// Each world has 2 adventure levels + 1 boss arena (21 total).
// ============================================================
import {
  VIEW_W, VIEW_H, GROUND_Y, WORLDS, PUZZLE_SYMBOLS, ANIMALS, getItemInfo, ARCADE_CONFIG
} from './data.js';
import { seededRand } from './artcore.js';

const FLOOR_H = VIEW_H - GROUND_Y; // 130

function buildCoins(level, rnd) {
  const addLine = (x0, count, y = GROUND_Y - 52, step = 42) => {
    for (let i = 0; i < count; i++) level.coins.push({ x: x0 + i * step, y, phase: (i * 0.7) % 6, taken: false });
  };
  const addArc = (gx, gw, high = false) => {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n;
      const x = gx + gw * k;
      const y = high ? GROUND_Y - 142 - Math.sin(k * Math.PI) * 34 : GROUND_Y - 82 - Math.sin(k * Math.PI) * 58;
      level.coins.push({ x, y, phase: i * 0.9, taken: false });
    }
  };
  return { addLine, addArc };
}

export function generateLevel(levelDef, opts = {}) {
  const worldIndex = levelDef.worldIndex ?? 0;
  const world = levelDef.world || WORLDS[worldIndex] || WORLDS[0];
  const theme = world.theme;
  const arcade = !!opts.arcade || levelDef.gate === 'arcade';
  const isBoss = levelDef.gate === 'boss' && !arcade;
  const seed = (opts.seed ?? ((worldIndex + 1) * 7919 + (levelDef.levelIndex ?? 0) * 104729 + 31)) >>> 0;
  const rnd = seededRand(seed);
  const difficulty = arcade ? 'normal' : (levelDef.difficulty || 'normal');

  const level = {
    id: arcade ? 'arcade' : levelDef.id,
    meta: levelDef,
    world,
    worldIndex,
    levelIndex: levelDef.levelIndex || 0,
    theme,
    arcade,
    isBoss,
    difficulty,
    seed,
    width: 4600,
    start: { x: 130, y: GROUND_Y },
    platforms: [],
    gaps: [],
    coins: [],
    gems: [],
    chests: [],
    powerups: [],
    enemies: [],
    hazards: [],
    boulders: [],
    checkpoints: [],
    switches: [],
    tablet: null,
    door: null,
    keyPickup: null,
    hidden: null,
    hiddenInfo: getItemInfo(levelDef.hidden || 'map'),
    animal: null,
    portal: null,
    puzzle: null,
    currents: [],
    arena: null,
    sideKills: levelDef.sideKills ?? 5,
    rescueRequired: false
  };

  // ---------- BOSS ARENA LAYOUT ----------
  if (isBoss) {
    const arenaX = 1880;
    const arenaW = 1220;
    const arenaEnd = arenaX + arenaW;
    level.width = arenaEnd + 40;
    level.platforms.push({ x: 0, y: GROUND_Y, w: 760, h: FLOOR_H, type: 'ground', island: 0 });
    level.gaps.push({ x: 760, w: 160 });
    level.platforms.push({ x: 920, y: GROUND_Y, w: 760, h: FLOOR_H, type: 'ground', island: 1 });
    // floating pre-arena platform
    level.platforms.push({ x: 1230, y: GROUND_Y - 112, w: 150, h: 16, type: 'platform' });
    level.gaps.push({ x: 1680, w: 200 });
    level.platforms.push({ x: 1778, y: GROUND_Y - 62, w: 84, h: 16, type: 'platform', stepping: true });
    level.platforms.push({ x: arenaX, y: GROUND_Y, w: arenaW, h: FLOOR_H, type: 'arena', island: 2 });

    const { addLine, addArc } = buildCoins(level, rnd);
    addLine(240, 6);
    addArc(760, 160);
    addLine(1010, 5);
    addArc(1680, 200, true);
    addLine(arenaX + 80, 4);
    // gems: 1 pre-arena high, 2 on secret platforms
    level.gems.push({ x: 1305, y: GROUND_Y - 168, taken: false, phase: 0.4 });
    // secret tower inside arena (left side)
    const p1 = { x: arenaX + 140, y: 478, w: 132, h: 16, type: 'platform' };
    const p2 = { x: arenaX + 290, y: 384, w: 132, h: 16, type: 'platform' };
    const p3 = { x: arenaX + 440, y: 290, w: 146, h: 16, type: 'platform' };
    level.platforms.push(p1, p2, p3);
    level.coins.push({ x: p1.x + 66, y: p1.y - 44, phase: 0.2, taken: false }, { x: p1.x + 104, y: p1.y - 44, phase: 1.2, taken: false });
    level.coins.push({ x: p2.x + 66, y: p2.y - 44, phase: 2.1, taken: false }, { x: p3.x + 44, y: p3.y - 44, phase: 3.1, taken: false }, { x: p3.x + 102, y: p3.y - 44, phase: 4.1, taken: false });
    level.gems.push({ x: p1.x + 66, y: p1.y - 46, taken: false, phase: 1.6 });
    level.gems.push({ x: p2.x + 66, y: p2.y - 46, taken: false, phase: 2.8 });
    level.hidden = { x: p3.x + 72, y: p3.y - 58, itemId: levelDef.hidden || 'map', taken: false, phase: 0.4 };
    level.checkpoints.push({ x: arenaX + 42, y: GROUND_Y, active: false, id: 0 });
    level.portal = { x: arenaEnd - 112, y: GROUND_Y, active: false };
    level.arena = { x1: arenaX, x2: arenaEnd, triggerX: arenaX + 360, bossX: arenaX + 860, active: false, started: false, cleared: false, locked: false };
    level.puzzle = { type: 'boss', solved: true };
    level.meta.hidden = levelDef.hidden;
    return level;
  }

  // ---------- ADVENTURE & ARCADE LAYOUT ----------
  const targetLen = arcade ? Math.round(4540 * 1.18) : Math.round((levelDef.length || 4800) * 1.18);
  let midCount = arcade ? 2 : (targetLen >= 4850 ? 3 : 2);
  const startW = arcade ? 740 : 780;
  const puzzleW = arcade ? 1000 : 1040;
  const finalW = arcade ? 740 : 720;
  const gapAt = (i) => (arcade ? [160, 170, 170, 160][i] ?? 160 : 160 + (i % 2) * 10 + (worldIndex >= 3 ? 10 : 0));
  const gapSum = (n) => { let s = 0; for (let i = 0; i < n; i++) s += gapAt(i); return s; };
  const islandsCount = 1 + midCount + 1 + 1;
  const gapsN = islandsCount - 1;
  let midW = Math.floor((targetLen - startW - puzzleW - finalW - gapSum(gapsN)) / midCount);
  midW = Math.max(arcade ? 600 : 620, Math.min(820, midW));

  const islands = [];
  let cursor = 0;
  const pushIsland = (w, kind) => {
    const isl = { x: cursor, w, kind, index: islands.length };
    islands.push(isl);
    level.platforms.push({ x: cursor, y: GROUND_Y, w, h: FLOOR_H, type: 'ground', island: isl.index });
    cursor += w;
    return isl;
  };
  pushIsland(startW, 'start');
  for (let i = 0; i < midCount; i++) {
    const g = gapAt(level.gaps.length);
    level.gaps.push({ x: cursor, w: g });
    if (g >= 170) level.platforms.push({ x: cursor + g / 2 - 40, y: GROUND_Y - 62, w: 80, h: 16, type: 'platform', stepping: true, gapIndex: level.gaps.length - 1 });
    cursor += g;
    pushIsland(midW, 'mid');
  }
  {
    const g = gapAt(level.gaps.length);
    level.gaps.push({ x: cursor, w: g });
    if (g >= 170) level.platforms.push({ x: cursor + g / 2 - 40, y: GROUND_Y - 62, w: 80, h: 16, type: 'platform', stepping: true, gapIndex: level.gaps.length - 1 });
    cursor += g;
    pushIsland(puzzleW, 'puzzle');
  }
  {
    const g = gapAt(level.gaps.length);
    level.gaps.push({ x: cursor, w: g });
    if (g >= 170) level.platforms.push({ x: cursor + g / 2 - 40, y: GROUND_Y - 62, w: 80, h: 16, type: 'platform', stepping: true, gapIndex: level.gaps.length - 1 });
    cursor += g;
    pushIsland(finalW, 'final');
  }
  level.width = cursor + 60;
  const startIsland = islands[0];
  const midIslands = islands.filter((i) => i.kind === 'mid');
  const puzzleIsland = islands.find((i) => i.kind === 'puzzle');
  const finalIsland = islands.find((i) => i.kind === 'final');

  const { addLine, addArc } = buildCoins(level, rnd);
  // start coins
  addLine(240, arcade ? 6 : 5, GROUND_Y - 52, 44);
  // gap coin arcs
  level.gaps.forEach((g, i) => addArc(g.x, g.w, i % 2 === 1));
  // island coin trails
  for (const isl of midIslands) {
    addLine(isl.x + 150, arcade ? 4 : 3, GROUND_Y - 52, 42);
    addLine(isl.x + isl.w - 250, arcade ? 4 : 3, GROUND_Y - 52, 42);
  }
  addLine(finalIsland.x + 90, 3, GROUND_Y - 52, 40);

  // secret tower on the second mid island
  const secretBase = midIslands[Math.min(1, midIslands.length - 1)];
  const p1 = { x: secretBase.x + secretBase.w - 160, y: 480, w: 132, h: 16, type: 'platform' };
  const p2 = { x: p1.x - 150, y: 386, w: 132, h: 16, type: 'platform' };
  const p3 = { x: p2.x - 150, y: 292, w: 134, h: 16, type: 'platform' };
  const p4 = { x: p3.x - 150, y: 200, w: 158, h: 16, type: 'platform' };
  if (p4.x < secretBase.x + 16) {
    // clamp if island is narrow
    const dx = secretBase.x + 16 - p4.x;
    for (const p of [p1, p2, p3, p4]) p.x += dx;
  }
  level.platforms.push(p1, p2, p3, p4);
  addLine(p4.x + 56, 2, p4.y - 44, 44);
  addLine(p2.x + 56, 2, p2.y - 44, 44);
  level.gems.push({ x: p1.x + 66, y: p1.y - 46, taken: false, phase: 0.7 });
  level.chests.push({ x: p3.x + 67, y: p3.y, size: 66, open: 0, opened: false, secret: true, openTimer: 0, loot: arcade ? 8 : 7, bonusItem: true });
  level.hidden = { x: p4.x + 79, y: p4.y - 58, itemId: levelDef.hidden || 'map', taken: false, phase: 0.3 };

  // gems on main path
  const firstMid = midIslands[0];
  level.gems.push({ x: firstMid.x + firstMid.w * 0.5, y: GROUND_Y - 148, taken: false, phase: 1.3 });
  level.gems.push({ x: finalIsland.x + finalIsland.w * 0.33, y: GROUND_Y - 142, taken: false, phase: 2.2 });

  // bonus coin bursts on secret platforms
  level.coins.push({ x: p3.x + 36, y: p3.y - 48, phase: 0.5, taken: false }, { x: p3.x + 96, y: p3.y - 48, phase: 1.5, taken: false });

  // ---------- PUZZLE GATE ----------
  const px = puzzleIsland.x;
  const gateType = arcade ? 'arcade' : (levelDef.gate || 'sequence');
  const syms = [...PUZZLE_SYMBOLS].sort(() => rnd() - 0.5);
  const symColors = ['#ffd166', '#7df3ff', '#ff9ad8', '#a8ff9b'];
  let puzzleType = 'sequence';
  let tabletOrder = [];
  let switchDefs = [];
  if (gateType === 'sequence') {
    puzzleType = 'sequence';
    tabletOrder = [syms[0], syms[1], syms[2]];
    switchDefs = [
      { id: 's0', symbol: syms[0], orderIndex: 0 },
      { id: 's1', symbol: syms[1], orderIndex: 1 },
      { id: 's2', symbol: syms[2], orderIndex: 2 }
    ].sort(() => rnd() - 0.5);
    const xs = [px + 150, px + 300, px + 450];
    switchDefs.forEach((s, i) => { s.x = xs[i]; s.y = GROUND_Y; s.kind = 'seq'; s.on = false; s.color = symColors[i]; });
    level.tablet = { x: px + 300, y: GROUND_Y - 188, order: tabletOrder, mode: 'sequence' };
  } else {
    puzzleType = gateType === 'keyswitches' ? 'keyswitches' : 'arcade';
    tabletOrder = [syms[0], syms[1]];
    switchDefs = [
      { id: 's0', symbol: syms[0], orderIndex: 0, x: px + (puzzleType === 'arcade' ? 180 : 170), y: GROUND_Y, kind: 'dual', on: false, color: '#ffd166' },
      { id: 's1', symbol: syms[1], orderIndex: 1, x: px + (puzzleType === 'arcade' ? 390 : 390), y: GROUND_Y, kind: 'dual', on: false, color: '#7df3ff' }
    ];
    level.tablet = { x: px + 285, y: GROUND_Y - 188, order: tabletOrder, mode: puzzleType === 'arcade' ? 'dual' : 'keyswitches' };
  }
  level.switches = switchDefs;
  const doorX = px + (arcade ? 620 : 650);
  level.door = {
    x: doorX, y: GROUND_Y, w: 46, h: 200, open: false, keyRequired: puzzleType === 'keyswitches', showKey: puzzleType === 'keyswitches', icons: puzzleType === 'sequence' ? null : [tabletOrder[0]],
    t: 0
  };
  level.puzzle = {
    type: puzzleType,
    solved: false,
    sequence: tabletOrder,
    progress: 0,
    failTimer: 0,
    keyRequired: puzzleType === 'keyswitches',
    keyFound: false
  };

  // main chest + powerup after the door
  level.chests.unshift({ x: px + 770, y: GROUND_Y, size: 72, open: 0, opened: false, secret: false, openTimer: 0, loot: arcade ? 9 : 8, bonusItem: false });
  level.checkpoints.push({ x: px + 980, y: GROUND_Y, active: false, id: 0 });
  level.checkpoints.push({ x: finalIsland.x + 54, y: GROUND_Y, active: false, id: 1 });

  // ---------- KEY (for keyswitches levels) ----------
  if (puzzleType === 'keyswitches') {
    const keyIsl = midIslands[0];
    level.keyPickup = { x: keyIsl.x + keyIsl.w * 0.56, y: GROUND_Y - 48, itemId: 'key', taken: false, phase: 0 };
  }

  // ---------- RESCUE ANIMAL ----------
  if (!arcade || true) {
    const animalIsl = midIslands[midIslands.length - 1];
    const animalDef = ANIMALS[worldIndex % ANIMALS.length];
    level.animal = {
      x: animalIsl.x + 78, y: GROUND_Y, worldIdx: worldIndex, freed: false, happyTimer: 0,
      id: animalDef.id, name: animalDef.name
    };
    level.rescueRequired = true;
  }

  // ---------- POWERUPS ----------
  const pups = levelDef.powerups || [];
  if (pups[0]) {
    const isl = midIslands[0];
    level.powerups.push({ x: isl.x + isl.w * 0.38, y: GROUND_Y - 50, itemId: pups[0], taken: false, phase: 0.4 });
  }
  if (pups[1]) {
    level.powerups.push({ x: p2.x + 66, y: p2.y - 42, itemId: pups[1], taken: false, phase: 1.4 });
  }
  if (pups[2]) {
    level.powerups.push({ x: px + 870, y: GROUND_Y - 50, itemId: pups[2], taken: false, phase: 2.4 });
  }

  // ---------- BOULDERS ----------
  const boulderCount = difficulty === 'easy' ? 1 : 2;
  for (let i = 0; i < boulderCount; i++) {
    const isl = midIslands[Math.min(i, midIslands.length - 1)];
    level.boulders.push({ x: isl.x + isl.w * 0.82, y: GROUND_Y - 27, w: 48, h: 50, broken: false, hit: 0, theme });
  }

  // ---------- HAZARDS ----------
  const hazardSlots = [];
  for (const isl of midIslands) hazardSlots.push({ isl, frac: 0.64, late: false });
  hazardSlots.push({ isl: finalIsland, frac: 0.18, late: true });
  const hazardCount = difficulty === 'easy' ? 1 : difficulty === 'normal' ? 2 : 3;
  for (let i = 0; i < hazardCount && i < hazardSlots.length; i++) {
    const slot = hazardSlots[hazardSlots.length - 1 - i];
    const w = 76;
    const isl = slot.isl;
    const hx = isl.x + isl.w * slot.frac - w / 2;
    // avoid animal / key / chests / powerups / boulder
    let ok = true;
    if (level.animal && Math.abs((hx + w / 2) - level.animal.x) < 90) ok = false;
    if (level.keyPickup && Math.abs((hx + w / 2) - level.keyPickup.x) < 75) ok = false;
    for (const b of level.boulders) if (Math.abs((hx + w / 2) - b.x) < 85) ok = false;
    for (const p of level.powerups) if (Math.abs((hx + w / 2) - p.x) < 65 && Math.abs(p.y - GROUND_Y) < 100) ok = false;
    if (ok) {
      const kind = (theme === 'ice') ? 'spike' : 'spike';
      level.hazards.push({ x: hx, y: GROUND_Y - 26, w, h: 26, type: kind, damage: 1, theme });
      // move coins above hazard so players can grab them by jumping
      for (const c of level.coins) {
        if (c.x > hx - 10 && c.x < hx + w + 10 && c.y > GROUND_Y - 110) c.y = GROUND_Y - 128;
      }
    }
  }
  // quicksand for the desert
  if (theme === 'desert') {
    const qsIsl = midIslands[0];
    const qx = qsIsl.x + qsIsl.w * 0.24;
    if (!level.animal || Math.abs(qx - level.animal.x) > 130) {
      level.hazards.push({ x: qx, y: GROUND_Y - 20, w: 112, h: 20, type: 'quicksand', damage: 0, theme, slow: 0.42 });
    }
  }
  // underwater currents
  if (theme === 'sea') {
    const cIsl = midIslands[midIslands.length - 1];
    level.currents.push({ x: cIsl.x + cIsl.w * 0.35, y: GROUND_Y - 230, w: 240, h: 230, dir: 1, strength: 330 });
    if (difficulty === 'hard') level.currents.push({ x: px + 60, y: GROUND_Y - 250, w: 230, h: 250, dir: -1, strength: 300 });
  }

  // ---------- ENEMIES ----------
  const anchors = [];
  for (const isl of midIslands) {
    for (const f of [0.22, 0.34, 0.46, 0.58, 0.70, 0.76]) anchors.push({ x: isl.x + isl.w * f, isl });
  }
  // final island gets 1-2 anchors
  anchors.push({ x: finalIsland.x + finalIsland.w * 0.42, isl: finalIsland });
  if (arcade) anchors.push({ x: finalIsland.x + finalIsland.w * 0.25, isl: finalIsland });
  const blocked = (x) => {
    if (level.animal && Math.abs(x - level.animal.x) < 62) return true;
    if (level.keyPickup && Math.abs(x - level.keyPickup.x) < 58) return true;
    if (level.door && Math.abs(x - level.door.x) < 70) return true;
    if (level.portal && Math.abs(x - level.portal.x) < 95) return true;
    if (level.hidden && Math.abs(x - level.hidden.x) < 50) return true;
    for (const h of level.hazards) if (x > h.x - 28 && x < h.x + h.w + 28) return true;
    for (const p of level.powerups) if (Math.abs(x - p.x) < 48 && Math.abs(p.y - GROUND_Y) < 100) return true;
    for (const b of level.boulders) if (Math.abs(x - b.x) < 52) return true;
    for (const c of level.chests) if (Math.abs(x - c.x) < 60) return true;
    return false;
  };
  let available = anchors.filter((a) => !blocked(a.x));
  available.sort(() => rnd() - 0.5);
  const enemySpecs = [];
  for (const spec of (levelDef.enemies || [])) {
    for (let i = 0; i < spec.count; i++) enemySpecs.push(spec.type);
  }
  const eliteCount = arcade ? 1 : difficulty === 'easy' ? 0 : difficulty === 'normal' ? 1 : 2;
  enemySpecs.forEach((type, i) => {
    let anchor = available.shift();
    if (!anchor) {
      const base = anchors[Math.floor(rnd() * anchors.length)];
      anchor = { x: base.x + (rnd() - 0.5) * 50, isl: base.isl };
    }
    level.enemies.push({
      type, x: anchor.x, y: GROUND_Y, spawnX: anchor.x, spawnY: GROUND_Y, elite: i < eliteCount, defeated: false, id: `e${i}`
    });
  });

  // portal at the end
  level.portal = { x: finalIsland.x + finalIsland.w * 0.62, y: GROUND_Y, active: true };
  return level;
}

export function makeArcadeLevelDef() {
  return {
    id: 'arcade', name: 'Jungle Rush', en: 'Jungle Rush', difficulty: 'normal', length: ARCADE_CONFIG.length,
    gate: 'arcade', parTime: ARCADE_CONFIG.timeLimit, goal: 'Selesaikan tantangan hutan sebelum waktu habis!',
    enemies: ARCADE_CONFIG.enemies, sideKills: ARCADE_CONFIG.sideKills, hidden: ARCADE_CONFIG.hidden,
    powerups: ARCADE_CONFIG.powerups, worldIndex: 0, levelIndex: 0, world: WORLDS[0], index: -1, isBoss: false
  };
}

export function getLevelDefById(id) {
  // helper used for quick debug/testing
  const w = id.match(/^w(\d)l(\d)$/);
  if (!w) return null;
  const wi = Number(w[1]) - 1, li = Number(w[2]) - 1;
  const lv = WORLDS[wi]?.levels[li];
  if (!lv) return null;
  return { ...lv, worldIndex: wi, levelIndex: li, index: wi * 3 + li, world: WORLDS[wi], isBoss: lv.gate === 'boss', id };
}
