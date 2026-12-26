// ============================================================
// PETUALANGAN ANJANI DAN NABIL: HARTA KARUN YANG HILANG - main app bootstrap
// ============================================================
import {
  VIEW_W, VIEW_H, GROUND_Y, WORLDS, LEVELS, ARCADE_CONFIG, getCharacter, getArcadeTitle, getItemInfo, WEAPONS, getWeapon, DEFAULT_OUTFIT
} from './data.js';
import {
  loadProfile, saveProfile, resetProfile, xpLevel, isLevelUnlocked, isCharacterUnlocked,
  abilityMastered, syncDerivedStats, checkAchievements, ensureCollectionIds, addCollection
} from './save.js';
import { SoundManager } from './audio.js';
import { Input } from './input.js';
import { TouchControls } from './touch.js';
import { submitArcadeScore } from './cloud.js';
import { registerPlayer, joinTeamArena, fetchArenaByCode, fetchArenaById, createTeamArena, closeTeamArena, submitArenaScore } from './auth.js';
import { makeRoomCode, openRoom, closeRoom, send, onMessage } from './remote.js';
import { UI, firstAdventureLevel, suggestedWorld } from './ui.js';
import { esc, fmtNum, getNextLevelAfter } from './ui-helpers.js';
import { GameRun } from './run.js';
import { drawBackground, drawWeather, drawForeground } from './scenery.js';
import { drawCharacter, setCharacterOutfit } from './characters.js';
import { drawItem, drawChest, drawPortal, rr, glow } from './artcore.js';

// ---------- boot data ----------
const profile = ensureCollectionIds(loadProfile());
setCharacterOutfit(profile.outfit);
const audio = new SoundManager(profile.settings);
const input = new Input();
input.attach();

const app = {
  profile, audio, input,
  screen: 'splash', paused: false,
  account: null, authNotice: '', pendingArenaCode: '',
  arena: { current: null, members: [], scores: [], notice: '', busy: false },
  playMode: 'solo', charMode: 'solo', charSlot: 0,
  chars: {
    p1: isCharacterUnlocked(profile, profile.selectedP1) ? profile.selectedP1 : 'max',
    p2: 'luna'
  },
  worldIdx: suggestedWorld(profile), levelIdx: 0, currentLevelDef: null,
  run: null, setup: null, lastResult: null,
  arcade: { players: [], index: 0, results: [], sessionId: 0, finalized: false },
  arcadeDraft: null,
  remote: { role: null, roomCode: null, channel: null, slot: null, connected: false, remoteSlots: new Set() },
  settingsReturn: 'menu', returnTo: 'menu', tutorialReturn: 'menu',
  attractTheme: 'jungle',
  actions: {}
};
app.chars.p2 = isCharacterUnlocked(profile, profile.selectedP2) ? profile.selectedP2 : 'luna';
if (!app.chars.p1) app.chars.p1 = 'max';

const canvas = document.getElementById('game');
const dpr = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = VIEW_W * dpr;
canvas.height = VIEW_H * dpr;
const ctx = canvas.getContext('2d');
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
const stage = document.getElementById('stage');
const ui = new UI(app);
app.ui = ui;
const actions = app.actions;
const touch = new TouchControls(app, input);
app.touch = touch;

const PORTAL_ACCENT = ['#7df3ff', '#ffe27a', '#bfeaff', '#ff9b54', '#7df3ff', '#c59bff', '#ffe27a'];
let clock = 0;

function syncInput() {
  input.active = app.screen === 'game' && !app.paused && !!app.run;
  touch.sync();
}
function save() { try { saveProfile(app.profile); } catch { /* ignore */ } }
function click(name = 'click') { try { audio.unlock(); audio.sfx(name); } catch { /* ignore */ } }
function todayLabel() {
  try { return new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch { return ''; }
}
function cleanArenaUrl() {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('arena')) return;
    url.searchParams.delete('arena');
    window.history.replaceState({}, document.title, url.pathname + (url.search || ''));
  } catch { /* ignore */ }
}

// ---------- attract scene behind menus ----------
function renderAttract(t) {
  const theme = app.attractTheme || 'jungle';
  const wi = Math.max(0, WORLDS.findIndex((w) => w.theme === theme));
  const world = WORLDS[wi >= 0 ? wi : 0];
  const pal = world.palette;
  const cam = (t * 20) % 2000;
  const gy = GROUND_Y;
  drawBackground(ctx, theme, cam, t, 0);
  drawWeather(ctx, theme, t, 0);
  // ground strip
  const g = ctx.createLinearGradient(0, gy + 10, 0, VIEW_H);
  g.addColorStop(0, pal.groundDark); g.addColorStop(0.32, pal.ground); g.addColorStop(1, '#17122e');
  ctx.fillStyle = g; ctx.fillRect(0, gy + 10, VIEW_W, VIEW_H - gy - 10);
  rr(ctx, -12, gy - 4, VIEW_W + 24, 24, 10);
  const tg = ctx.createLinearGradient(0, gy - 4, 0, gy + 22);
  tg.addColorStop(0, pal.top); tg.addColorStop(0.55, pal.top); tg.addColorStop(1, pal.ground);
  ctx.fillStyle = tg; ctx.fill();
  ctx.strokeStyle = 'rgba(22,14,44,0.62)'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
  rr(ctx, 14, gy + 3, 620, 5, 3); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(0, gy + 26, VIEW_W, 3);
  // portal + chest + floating treasures
  drawPortal(ctx, 1206, gy, t, true, PORTAL_ACCENT[wi >= 0 ? wi : 0]);
  drawChest(ctx, 944, gy - 26, 34, false, t, { bob: true });
  for (let i = 0; i < 5; i++) {
    const cx = 836 + i * 23 + Math.sin(t * 0.8 + i) * 4;
    const cy = 502 - Math.sin((i / 4) * Math.PI) * 62 + Math.sin(t * 2 + i) * 4;
    drawItem(ctx, 'coin', cx, cy, 26, t, { spin: true, phase: i * 0.6 });
  }
  drawItem(ctx, 'gem', 890, 380 + Math.sin(t * 1.6) * 7, 32, t, { glow: true, phase: 0.4 });
  // heroes
  const p1 = getCharacter(app.chars.p1), p2 = getCharacter(app.chars.p2);
  glow(ctx, 1068, gy - 46, 140, '#fff2c0', 0.13);
  drawCharacter(ctx, p2.id === p1.id ? 'luna' : p2.id, 1120, gy, 'idle', t * 0.9 + 1.3, { facing: -1, scale: 1.04 });
  drawCharacter(ctx, p1.id, 1032, gy, (Math.floor(t * 0.35) % 3 === 0) ? 'win' : 'idle', t, { facing: -1, scale: 1.2 });
  drawForeground(ctx, theme, cam, t, 0);
}

// ---------- saving adventure results ----------
function applyCompleteResult(s) {
  const pr = app.profile;
  const beforeLv = xpLevel(pr.xp).level;
  const beforeBosses = pr.stats.bossesDefeated || 0;
  const beforeCores = pr.starCores || 0;
  const beforeWorlds = pr.worldsUnlocked || 1;
  const extras = [];
  const tot = s.totals;
  const rw = s.rewards || { coins: 0, gems: 0, xp: 0 };

  pr.coins = (pr.coins || 0) + tot.coins + (rw.coins || 0);
  pr.gems = (pr.gems || 0) + (rw.gems || 0);
  pr.xp = (pr.xp || 0) + (rw.xp || 0);

  for (const [id, count] of Object.entries(s.collectedItems || {})) {
    if (count > 0) addCollection(pr, id, count);
  }
  ensureCollectionIds(pr);

  // level record
  const rec = pr.levels[s.levelId] || { cleared: false, bestScore: 0, bestTime: 0, bestMedal: null, clears: 0 };
  const order = { bronze: 1, silver: 2, gold: 3, legendary: 4 };
  rec.cleared = true;
  rec.clears = (rec.clears || 0) + 1;
  rec.bestScore = Math.max(rec.bestScore || 0, s.score || 0);
  if (!rec.bestTime || (s.time > 0 && s.time < rec.bestTime)) rec.bestTime = s.time;
  if (!rec.bestMedal || (order[s.medal.id] || 0) > (order[rec.bestMedal] || 0)) rec.bestMedal = s.medal.id;
  pr.levels[s.levelId] = rec;

  // boss star cores (first defeat only)
  let firstBoss = false;
  if (s.isBoss && s.bossCleared && s.bossId && !pr.bosses[s.bossId]) {
    pr.bosses[s.bossId] = true;
    pr.starCores = Math.min(7, (pr.starCores || 0) + 1);
    firstBoss = true;
  }

  // lifetime stats
  const st = pr.stats;
  st.levelsCleared = (st.levelsCleared || 0) + 1;
  st.chests = (st.chests || 0) + (tot.chests || 0);
  st.coinsEarned = (st.coinsEarned || 0) + tot.coins + (rw.coins || 0);
  st.gemsEarned = (st.gemsEarned || 0) + (rw.gems || 0);
  st.kills = (st.kills || 0) + (tot.kills || 0);
  if (s.noLifeLost) st.noDamageClears = (st.noDamageClears || 0) + 1;
  if (s.coop) {
    st.coopClears = (st.coopClears || 0) + 1;
    if (s.medal.id === 'legendary') st.coopLegendary = (st.coopLegendary || 0) + 1;
  }

  syncDerivedStats(pr);
  const newly = checkAchievements(pr);
  s.achievements = newly.map((a) => ({ id: a.id, name: a.name, icon: a.icon }));

  // unlock / level-up feedback
  if (firstBoss && pr.starCores > beforeCores) {
    if (pr.starCores >= 3 && beforeCores < 3) extras.push('✨ <b>Ability Master terbuka!</b> Kemampuan khusus semua karakter menjadi lebih kuat!');
  }
  if (pr.stats.bossesDefeated >= 4 && beforeBosses < 4) extras.push('🌟 <b>Nova the Star Mage terbuka!</b> Pilih dia di menu CHARACTER.');
  if (pr.worldsUnlocked > beforeWorlds && s.unlockedWorld == null) extras.push(`🗺️ Dunia ${pr.worldsUnlocked} terbuka!`);
  if (pr.worldsUnlocked > beforeWorlds) app.worldIdx = Math.max(app.worldIdx, pr.worldsUnlocked - 1);
  const afterLv = xpLevel(pr.xp).level;
  if (afterLv > beforeLv) extras.push(`⬆️ Naik ke <b>Level Petualang ${afterLv}</b>!`);
  s.extras = extras;
  save();
}

// ---------- arcade session handling ----------
function finalizeArcadeSession() {
  const ar = app.arcade;
  if (ar.finalized) return;
  ar.finalized = true;
  const pr = app.profile;
  const results = ar.results.filter(Boolean).slice();
  const topScore = results.reduce((m, r) => Math.max(m, r.score || 0), 0);
  const date = todayLabel();
  results.forEach((r) => {
    const bonus = (r.breakdown.finish || 0) + (r.breakdown.time || 0);
    pr.arcadeScores.push({
      name: r.name, charId: r.charId, charName: r.charName, score: r.score,
      coins: r.stats.coins, kills: r.stats.kills, treasure: r.stats.treasure, time: r.stats.time,
      bonus,
      title: { ...r.title }, date, sessionId: ar.sessionId
    });
    // Kirim ke papan skor online (Supabase). Gagal/offline tidak mengganggu permainan.
    submitArcadeScore({
      name: r.name, charId: r.charId, score: r.score, coins: r.stats.coins,
      kills: r.stats.kills, treasure: r.stats.treasure, time: r.stats.time,
      bonus, title: r.title && r.title.name
    });
  });
  pr.arcadeScores.sort((a, b) => b.score - a.score);
  if (pr.arcadeScores.length > 40) pr.arcadeScores.length = 40;
  if (results.length && topScore > 0) pr.stats.arcadeWins = (pr.stats.arcadeWins || 0) + 1;
  syncDerivedStats(pr);
  const newly = checkAchievements(pr);
  save();
  ar.results = results;
  ar.newAchievements = newly.map((a) => ({ name: a.name }));
  app.run = null;
  app.paused = false;
  ui.hideHud();
  click('unlock');
  ui.show('arcadeFinal', { results, newly: ar.newAchievements });
  syncInput();
}

function onArcadeRunEnd(res) {
  const ar = app.arcade;
  ar.results[ar.index] = res;
  app.lastResult = res;
  ui.hideHud();
  if (!res.completed) click('defeat_jingle');
  app.run = null; app.paused = false;
  ui.show('arcadeResult', { summary: res, index: ar.index });
  syncInput();
}

async function onArenaRunEnd(res) {
  const cur = app.arena.current;
  app.run = null; app.paused = false; app.setup = null;
  ui.hideHud();
  click(res && res.completed ? 'unlock' : 'defeat_jingle');
  let saved = false;
  if (cur && cur.arena && app.account) saved = await submitArenaScore(cur.arena.id, app.account, res);
  app.arena.notice = saved
    ? `Skor ${fmtNum((res && res.score) || 0)} tersimpan di Arena Tim!`
    : 'Skor belum bisa dikirim ke arena. Periksa internet lalu coba lagi.';
  try { ui.show('arena'); } catch { actions.enterMenu(); }
  syncInput();
}

function onRunEnd(res) {
  if (res && res.type === 'arcade' && app.setup && app.setup.kind === 'arena') { onArenaRunEnd(res); return; }
  if (res && res.type === 'arcade') { onArcadeRunEnd(res); return; }
  app.lastResult = res;
  if (res.type === 'complete') {
    applyCompleteResult(res);
    ui.hideHud();
    click('unlock');
    app.run = null; app.paused = false;
    ui.show('result', { summary: res });
  } else {
    ui.hideHud();
    app.run = null; app.paused = false;
    ui.show('gameover', { summary: res });
  }
  syncInput();
}

// ---------- starting runs ----------
function startRun(setup) {
  const mode = setup.mode === 'team' ? 'coop' : setup.mode === 'arcade' ? 'arcade' : 'solo';
  let run;
  try {
    run = new GameRun({
      levelDef: setup.levelDef || null, profile: app.profile, mode,
      characters: setup.characters, names: setup.names || [],
      input, audio, callbacks: { onEnd: (res) => onRunEnd(res) },
      seed: setup.seed
    });
  } catch (err) {
    console.error('[SRA] gagal memulai level:', err);
    app.screen = 'error';
    ui.root.innerHTML = `<div class="screen modal-screen"><div class="modal narrow pop"><div class="modal-title">⚠️ Gagal Memulai Level</div><div class="modal-sub">${esc(err && err.message ? err.message : String(err))}</div><div class="modal-foot"><button class="btn btn-primary" id="errBack">← Menu Utama</button></div></div></div>`;
    const b = ui.root.querySelector('#errBack');
    if (b) b.onclick = () => actions.enterMenu();
    syncInput();
    return;
  }
  app.run = run;
  app.setup = setup;
  app.paused = false;
  app.lastResult = null;
  app.levelIdx = run.levelIndex;
  app.worldIdx = run.worldIndex;
  app.attractTheme = run.theme;
  app.screen = 'game';
  input.clear();
  ui.hide();
  ui.setupHud(run);
  syncInput();
}

// ---------- actions ----------
Object.assign(actions, {
  enterMenu() {
    click('click');
    app.run = null; app.paused = false; app.setup = null;
    ui.hideHud();
    audio.unlock();
    audio.setMusic('adventure');
    app.attractTheme = 'jungle';
    const invite = app.pendingArenaCode;
    if (invite && app.account) {
      app.pendingArenaCode = '';
      actions.openTeamArena({ code: invite });
      return;
    }
    if (invite) {
      ui.show('register', { returnTo: 'arena', arenaCode: invite });
      syncInput();
      return;
    }
    ui.show('menu');
    syncInput();
  },

  openCharSelect(mode = 'solo') {
    click('click');
    app.charMode = mode;
    app.charSlot = 0;
    app.attractTheme = 'temple';
    ui.show('characters', { mode, slot: 0 });
    syncInput();
  },

  selectCharSlot(slot) {
    click('select');
    app.charSlot = slot === 1 ? 1 : 0;
    ui.show('characters', { mode: app.charMode, slot: app.charSlot });
  },

  selectChar(charId, mode, slot) {
    if (!isCharacterUnlocked(app.profile, charId)) { click('back'); return; }
    if (mode === 'team' && slot === 1) app.chars.p2 = charId;
    else app.chars.p1 = charId;
    app.profile.selectedP1 = app.chars.p1;
    app.profile.selectedP2 = app.chars.p2;
    save();
    click('select');
    ui.show('characters', { mode, slot: mode === 'team' ? slot : 0 });
  },

  finishCharSelect(mode) {
    click('power');
    app.profile.selectedP1 = app.chars.p1;
    app.profile.selectedP2 = app.chars.p2;
    save();
    if (mode === 'browse') { actions.enterMenu(); return; }
    app.playMode = mode === 'team' ? 'team' : 'solo';
    app.worldIdx = suggestedWorld(app.profile);
    actions.openWorldMap(app.worldIdx);
  },

  openWorldMap(wi) {
    app.run = null; app.paused = false; app.setup = null;
    ui.hideHud();
    const idx = Math.max(0, Math.min(6, wi ?? app.worldIdx ?? suggestedWorld(app.profile)));
    app.worldIdx = idx;
    app.attractTheme = WORLDS[idx].theme;
    audio.setMusic('adventure');
    ui.show('worldmap', { wi: idx });
    syncInput();
  },

  selectWorld(wi) {
    click('click');
    app.worldIdx = Math.max(0, Math.min(6, wi));
    app.attractTheme = WORLDS[app.worldIdx].theme;
    ui.show('worldmap', { wi: app.worldIdx });
  },

  startLevel(wi, li) {
    const world = WORLDS[wi];
    const lv = world && world.levels[li];
    if (!lv || !isLevelUnlocked(app.profile, lv)) { click('back'); return; }
    click('click');
    app.run = null; app.paused = false;
    ui.hideHud();
    app.worldIdx = wi; app.levelIdx = li; app.currentLevelDef = lv;
    app.attractTheme = lv.world ? lv.world.theme : world.theme;
    app.playMode = app.playMode === 'team' ? 'team' : 'solo';
    ui.show('briefing', { levelDef: lv });
    syncInput();
  },

  confirmLevel() {
    const def = app.currentLevelDef;
    if (!def) { actions.enterMenu(); return; }
    const team = app.playMode === 'team';
    const chars = team ? [app.chars.p1, app.chars.p2] : [app.chars.p1];
    click('power');
    startRun({
      kind: 'level', mode: team ? 'team' : 'solo', levelDef: def, characters: chars,
      names: team ? ['P1', 'P2'] : [getCharacter(chars[0]).name]
    });
  },

  replayLevel() {
    if (!app.setup) { actions.enterMenu(); return; }
    click('power');
    startRun({ ...app.setup });
  },

  restartCurrentLevel() {
    if (!app.setup) return;
    click('power');
    startRun({ ...app.setup });
  },

  afterResultNext() {
    const s = app.lastResult;
    if (!s) { actions.enterMenu(); return; }
    // pastikan level yang baru selesai tercatat cleared agar level berikutnya terbuka
    try {
      if (s.levelId && !(app.profile.levels[s.levelId] && app.profile.levels[s.levelId].cleared)) {
        app.profile.levels[s.levelId] = { cleared: true, bestScore: s.score || 0, bestTime: s.time || 0, bestMedal: s.medal && s.medal.id, clears: 1 };
        save();
      }
    } catch { /* ignore */ }
    let next = getNextLevelAfter(s, app.profile);
    if (!next) {
      // fallback: ambil level berikutnya secara berurutan jika tersedia
      const cur = LEVELS.find((l) => l.id === s.levelId);
      if (cur) {
        const cand = LEVELS[cur.index + 1];
        if (cand) {
          if (cand.worldIndex >= (app.profile.worldsUnlocked || 1)) {
            app.profile.worldsUnlocked = cand.worldIndex + 1;
            save();
          }
          if (isLevelUnlocked(app.profile, cand)) next = cand;
        }
      }
    }
    if (next) {
      app.playMode = s.coop ? 'team' : 'solo';
      app.run = null; app.paused = false; app.setup = null;
      ui.hideHud();
      app.worldIdx = next.worldIndex; app.levelIdx = next.levelIndex; app.currentLevelDef = next;
      app.attractTheme = next.world ? next.world.theme : (WORLDS[next.worldIndex] ? WORLDS[next.worldIndex].theme : app.attractTheme);
      // Langsung masuk ke gameplay level berikutnya (tanpa briefing tambahan)
      // agar tidak macet di akhir level sebelumnya.
      const team = app.playMode === 'team';
      const chars = team ? [app.chars.p1, app.chars.p2] : [app.chars.p1];
      click('power');
      startRun({
        kind: 'level', mode: team ? 'team' : 'solo', levelDef: next, characters: chars,
        names: team ? ['P1', 'P2'] : [getCharacter(chars[0]).name]
      });
      return;
    }
    actions.openWorldMap(s.worldIndex);
  },

  togglePause() {
    const run = app.run;
    if (!run || run.ended) return;
    if (app.screen === 'game' && !app.paused) {
      app.paused = true;
      click('click');
      ui.show('pause');
      syncInput();
    } else if (app.screen === 'pause' && app.paused) {
      click('back');
      app.paused = false;
      ui.hide();
      app.screen = 'game';
      input.clear();
      syncInput();
    }
  },

  quitToMap() {
    click('back');
    app.run = null; app.paused = false; app.setup = null;
    ui.hideHud();
    app.worldIdx = app.worldIdx ?? 0;
    audio.setMusic('adventure');
    ui.show('worldmap', { wi: app.worldIdx });
    syncInput();
  },

  quitToMenu() {
    app.run = null; app.paused = false; app.setup = null;
    actions.enterMenu();
  },

  openSettings(returnTo = 'menu') {
    click('click');
    app.settingsReturn = returnTo;
    ui.show('settings');
    syncInput();
  },

  updateSettings(patch) {
    Object.assign(app.profile.settings, patch);
    audio.updateSettings(app.profile.settings);
    save();
  },

  closeSettings() {
    click('back');
    save();
    if (app.settingsReturn === 'pause' && app.run && !app.run.ended) {
      app.paused = true;
      ui.show('pause');
    } else {
      actions.enterMenu();
    }
    syncInput();
  },

  resetProgress() {
    const keepAccount = app.profile.account ? { ...app.profile.account } : null;
    app.profile = resetProfile();
    ensureCollectionIds(app.profile);
    app.profile.account = keepAccount;
    app.account = keepAccount ? { ...keepAccount } : null;
    app.arena = { current: null, members: [], scores: [], notice: '', busy: false };
    app.pendingArenaCode = '';
    app.audio.updateSettings(app.profile.settings);
    app.chars = { p1: 'max', p2: 'luna' };
    app.playMode = 'solo'; app.charMode = 'solo'; app.charSlot = 0;
    app.run = null; app.setup = null; app.paused = false; app.lastResult = null;
    app.worldIdx = 0; app.levelIdx = 0; app.currentLevelDef = null;
    app.arcade = { players: [], index: 0, results: [], sessionId: 0, finalized: false };
    app.arcadeDraft = null; app.settingsReturn = 'menu'; app.returnTo = 'menu';
    save();
    click('back');
    audio.setMusic('adventure');
    app.attractTheme = 'jungle';
    ui.hideHud();
    ui.show('menu');
    syncInput();
  },

  openTutorial(returnTo = 'menu') {
    click('click');
    app.tutorialReturn = returnTo;
    ui.show('tutorial');
    syncInput();
  },

  closeTutorial() {
    click('back');
    if (!app.profile.tutorialSeen) { app.profile.tutorialSeen = true; save(); }
    if (app.tutorialReturn === 'briefing' && app.currentLevelDef) {
      ui.show('briefing', { levelDef: app.currentLevelDef });
    } else if (app.tutorialReturn === 'worldmap') {
      ui.show('worldmap', { wi: app.worldIdx });
    } else {
      actions.enterMenu();
    }
    syncInput();
  },

  openCollection() {
    click('click');
    app.returnTo = 'menu';
    app.attractTheme = 'temple';
    ui.show('collection');
    syncInput();
  },

  openShop() {
    click('click');
    app.returnTo = 'menu';
    app.attractTheme = 'temple';
    ui.show('shop');
    syncInput();
  },

  openChat() {
    click('click');
    app.returnTo = 'menu';
    app.attractTheme = 'temple';
    ui.show('chat');
    syncInput();
  },

  openOutfit() {
    click('click');
    app.returnTo = 'menu';
    app.attractTheme = 'temple';
    ui.show('outfit');
    syncInput();
  },

  setOutfit(part, id) {
    if (!['clothes', 'hair', 'shoes', 'accessory'].includes(part)) return;
    const pr = app.profile;
    if (!pr.outfit) pr.outfit = { ...DEFAULT_OUTFIT };
    pr.outfit[part] = id;
    setCharacterOutfit(pr.outfit);
    save();
    click('select');
    ui.show('outfit');
    syncInput();
  },

  resetOutfit() {
    app.profile.outfit = { ...DEFAULT_OUTFIT };
    setCharacterOutfit(app.profile.outfit);
    save();
    click('back');
    ui.show('outfit');
    syncInput();
  },

  previewOutfit(charId) {
    app.outfitPreview = charId;
    click('click');
    ui.show('outfit');
    syncInput();
  },

  openRemote() {
    click('click');
    app.run = null; app.paused = false; app.setup = null;
    ui.hideHud();
    ui.show('remote');
    syncInput();
  },

  openTeamArena(params = {}) {
    click('click');
    app.run = null; app.paused = false; app.setup = null;
    ui.hideHud();
    if (!params.keep) app.arena.current = null;
    if (!params.silent) app.arena.notice = '';
    app.attractTheme = 'jungle';
    ui.show('arena', params);
    syncInput();
  },

  startArenaCoop() {
    click('click');
    actions.openCharSelect('team');
  },

  leaveArenaView() {
    click('back');
    app.arena.current = null;
    app.arena.notice = '';
    ui.show('arena');
    syncInput();
  },

  openRegister(returnTo = 'menu', arenaCode = '') {
    click('click');
    app.authNotice = '';
    ui.show('register', { returnTo, arenaCode });
    syncInput();
  },

  async submitRegister(name, school) {
    app.authNotice = '';
    const res = await registerPlayer(name, school);
    if (!res.ok) {
      app.authNotice = res.message || 'Pendaftaran gagal. Coba lagi.';
      click('back');
      return { ok: false, message: app.authNotice };
    }
    app.account = { ...res.player };
    app.profile.account = { ...res.player };
    app.profile.playerName = res.player.name;
    save();
    click('unlock');
    const params = ui.params || {};
    const code = params.arenaCode || '';
    if (code) { await actions.joinArenaByCode(code); return { ok: true }; }
    if (params.returnTo === 'chat') ui.show('chat');
    else if (params.returnTo === 'arena') ui.show('arena');
    else actions.enterMenu();
    syncInput();
    return { ok: true };
  },

  logoutAccount() {
    click('back');
    app.account = null;
    app.profile.account = null;
    app.authNotice = '';
    app.arena.current = null;
    save();
    try { ui.show(ui.current === 'chat' ? 'chat' : 'menu'); } catch { /* ignore */ }
    syncInput();
  },

  async joinArenaByCode(code) {
    if (!app.account) { actions.openRegister('arena', code || ''); return { ok: false }; }
    click('click');
    app.arena.busy = true;
    const found = await fetchArenaByCode(code);
    app.arena.busy = false;
    if (!found) {
      app.arena.notice = `Arena dengan kode ${String(code || '').toUpperCase()} tidak ditemukan atau sudah ditutup.`;
      app.arena.current = null;
      app.pendingArenaCode = '';
      cleanArenaUrl();
      ui.show('arena');
      syncInput();
      return { ok: false };
    }
    return actions.enterArena(found);
  },

  async enterArena(found) {
    if (!found || !found.arena) {
      app.arena.notice = 'Arena tidak ditemukan.';
      app.arena.current = null;
      ui.show('arena');
      syncInput();
      return { ok: false };
    }
    app.arena.busy = true;
    let members = found.members || [];
    const mine = app.account && members.some((m) => m.playerId === app.account.id);
    if (!mine) {
      const joined = await joinTeamArena({ ...found.arena, members }, app.account);
      if (!joined.ok) {
        app.arena.busy = false;
        app.arena.notice = joined.message || 'Gagal bergabung ke arena.';
        app.arena.current = null;
        app.pendingArenaCode = '';
        cleanArenaUrl();
        ui.show('arena');
        syncInput();
        return { ok: false };
      }
    }
    app.arena.busy = false;
    app.arena.current = { arena: found.arena, members };
    app.arena.notice = '';
    app.pendingArenaCode = '';
    cleanArenaUrl();
    click('unlock');
    ui.show('arena');
    syncInput();
    return { ok: true };
  },

  async joinArena(arenaId) {
    if (!app.account) { actions.openRegister('arena'); return { ok: false }; }
    click('click');
    app.arena.busy = true;
    const found = await fetchArenaById(arenaId);
    app.arena.busy = false;
    if (!found) {
      app.arena.notice = 'Arena tidak ditemukan atau sudah ditutup.';
      ui.show('arena');
      syncInput();
      return { ok: false };
    }
    return actions.enterArena(found);
  },

  async createTeamArena(title) {
    if (!app.account) { actions.openRegister('arena'); return { ok: false }; }
    click('power');
    app.arena.busy = true;
    const res = await createTeamArena(app.account, title);
    app.arena.busy = false;
    if (!res.ok) {
      app.arena.notice = res.message || 'Gagal membuat arena.';
      ui.show('arena');
      syncInput();
      return res;
    }
    return actions.enterArena({ arena: res.arena, members: res.arena.members || [] });
  },

  async closeCurrentArena() {
    const cur = app.arena.current;
    if (!cur || !app.account || cur.arena.captainId !== app.account.id) return;
    click('back');
    await closeTeamArena(cur.arena.id);
    app.arena.current = null;
    app.arena.notice = 'Arena ditutup. Teman tidak bisa bergabung lagi ke arena ini.';
    ui.show('arena');
    syncInput();
  },

  startArenaChallenge() {
    const cur = app.arena.current;
    if (!cur || !app.account) { click('back'); return; }
    if (cur.arena.status !== 'open') { click('back'); return; }
    click('power');
    startRun({
      kind: 'arena', mode: 'arcade', levelDef: null,
      characters: [app.chars.p1], names: [app.account.name],
      seed: cur.arena.challengeSeed || ARCADE_CONFIG.seed
    });
  },

  buyWeapon(id) {
    const pr = app.profile;
    const weapon = getWeapon(id);
    if (!weapon) return;
    if (pr.coins < weapon.cost) { click('back'); return; }
    if (!pr.ownedWeapons) pr.ownedWeapons = [];
    if (pr.ownedWeapons.includes(id)) { click('back'); return; }
    pr.coins -= weapon.cost;
    pr.ownedWeapons.push(id);
    if (!pr.equippedWeapon) pr.equippedWeapon = id;
    save();
    click('unlock');
    ui.show('shop');
    syncInput();
  },

  equipWeapon(id) {
    const pr = app.profile;
    if (id === null) { pr.equippedWeapon = null; save(); click('click'); ui.show('shop'); syncInput(); return; }
    if (!pr.ownedWeapons || !pr.ownedWeapons.includes(id)) { click('back'); return; }
    pr.equippedWeapon = id;
    save();
    click('select');
    ui.show('shop');
    syncInput();
  },

  openAchievements(from = 'menu') {
    click('click');
    app.returnTo = from === 'collection' ? 'collection' : 'menu';
    ui.show('achievements');
    syncInput();
  },

  openScoreboard(from = 'menu', draft = null) {
    click('click');
    if (from === 'arcade') {
      app.returnTo = 'arcade';
      if (draft) { app.arcadeDraft = draft; ui._arcDraft = draft; }
    } else {
      app.returnTo = 'menu';
    }
    ui.show('scoreboard');
    syncInput();
  },

  closeSub() {
    click('back');
    if (app.returnTo === 'collection') {
      ui.show('collection');
    } else if (app.returnTo === 'arcade') {
      ui.show('arcadeSetup', { draft: app.arcadeDraft });
    } else {
      actions.enterMenu();
    }
    syncInput();
  },

  openArcadeSetup(draft = null) {
    click('click');
    app.run = null; app.paused = false; app.setup = null;
    ui.hideHud();
    audio.setMusic('adventure');
    app.attractTheme = 'jungle';
    if (draft) app.arcadeDraft = draft;
    ui.show('arcadeSetup', { draft: draft || app.arcadeDraft });
    syncInput();
  },

  startArcadeSession(draft) {
    click('power');
    app.arcadeDraft = draft;
    app.arcade = {
      players: draft.players.map((p) => ({ ...p })), index: 0,
      results: new Array(draft.players.length).fill(null), sessionId: Date.now(), finalized: false
    };
    app.run = null; app.paused = false; app.setup = null;
    ui.hideHud();
    audio.setMusic('adventure');
    ui.show('arcadeReady', { index: 0 });
    syncInput();
  },

  beginArcadeRun() {
    const ar = app.arcade;
    const p = ar.players[ar.index];
    if (!p) return;
    click('power');
    startRun({
      kind: 'arcade', mode: 'arcade', levelDef: null,
      characters: [p.charId], names: [p.name], seed: ARCADE_CONFIG.seed
    });
  },

  nextArcadePlayer() {
    click('click');
    const ar = app.arcade;
    if (ar.index + 1 < ar.players.length) {
      ar.index += 1;
      app.run = null; app.paused = false; app.setup = null;
      ui.hideHud();
      audio.setMusic('adventure');
      ui.show('arcadeReady', { index: ar.index });
      syncInput();
    } else {
      finalizeArcadeSession();
    }
  },

  cancelArcadeSession(toSetup = true) {
    click('back');
    const fromArena = !!(app.setup && app.setup.kind === 'arena');
    const players = app.arcade.players && app.arcade.players.length ? app.arcade.players : null;
    app.run = null; app.paused = false; app.setup = null;
    ui.hideHud();
    audio.setMusic('adventure');
    if (fromArena) {
      ui.show('arena');
      syncInput();
      return;
    }
    if (toSetup && players) {
      const draft = { count: players.length, players: players.map((p) => ({ ...p })) };
      app.arcadeDraft = draft;
      ui._arcDraft = draft;
      ui.show('arcadeSetup', { draft });
    } else {
      actions.enterMenu();
    }
    syncInput();
  }
});

// ---------- global keyboard shortcuts (menus, pause, confirm) ----------
window.addEventListener('keydown', (e) => {
  const el = e.target || document.activeElement;
  const tag = el && el.tagName;
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el && el.isContentEditable);
  const onButton = tag === 'BUTTON';
  const code = e.code;
  if (typing) return;

  if (code === 'Escape') {
    if (app.screen === 'game' || app.screen === 'pause') { e.preventDefault(); actions.togglePause(); return; }
    if (app.screen === 'settings') { e.preventDefault(); actions.closeSettings(); return; }
    if (app.screen === 'tutorial') { e.preventDefault(); actions.closeTutorial(); return; }
    if (app.screen === 'briefing' && app.currentLevelDef) { e.preventDefault(); actions.openWorldMap(app.currentLevelDef.worldIndex); return; }
    if (app.screen === 'arcadeSetup') { e.preventDefault(); actions.enterMenu(); return; }
    if (['collection', 'achievements', 'scoreboard', 'outfit'].includes(app.screen)) { e.preventDefault(); actions.closeSub(); return; }
    if (app.screen === 'arcadeReady') { e.preventDefault(); actions.cancelArcadeSession(true); return; }
    return;
  }
  if (code === 'KeyP' && !e.repeat && (app.screen === 'game' || app.screen === 'pause')) {
    e.preventDefault(); actions.togglePause(); return;
  }
  if (code === 'KeyR' && !e.repeat && app.screen === 'game' && app.run && !app.paused) {
    e.preventDefault(); actions.restartCurrentLevel(); return;
  }
  if (code === 'KeyQ' && !e.repeat && app.screen === 'game' && app.run && !app.paused) {
    e.preventDefault(); app.touch.openWeaponPicker(); return;
  }
  if (code.startsWith('Digit') && !e.repeat && app.screen === 'game' && app.run && !app.paused) {
    const n = Number(code.slice(5));
    const ids = { 1: 'pistol', 2: 'bomb', 3: 'axe', 4: 'arrow', 5: 'spear', 0: null };
    if (Object.prototype.hasOwnProperty.call(ids, n)) {
      e.preventDefault();
      const w = ids[n];
      for (const p of app.run.players) { p.currentWeapon = w; p.weaponCd = 0; }
      app.run.toast(w ? `Senjata: ${w}` : 'Tanpa senjata', '#ffe27a');
      return;
    }
  }
  if (e.repeat) return;
  if ((code === 'Enter' || code === 'Space') && app.screen === 'splash') {
    e.preventDefault(); actions.enterMenu(); return;
  }
  if (code === 'Enter' && !onButton && app.screen === 'briefing') {
    e.preventDefault(); actions.confirmLevel(); return;
  }
  if (code === 'Enter' && !onButton && app.screen === 'arcadeReady') {
    e.preventDefault(); actions.beginArcadeRun(); return;
  }
  if (code === 'Space' && !onButton && app.screen === 'pause') {
    e.preventDefault(); actions.togglePause(); return;
  }
});

// ---------- layout & main loop ----------
// Layar modal tertentu (daftar, arena tim, chat) dibuat memenuhi layar nyata
// dan tidak ikut mengecil bersama panggung game, supaya tetap terbaca di HP/tablet.
function syncUiFit() {
  const fit = !!(ui && ui.fitMode);
  document.body.classList.toggle('ui-viewport-fit', fit);
  const el = ui && ui.root;
  if (!el) return;
  if (!fit) {
    el.style.left = ''; el.style.top = ''; el.style.width = ''; el.style.height = '';
    el.style.right = ''; el.style.bottom = ''; el.style.transform = ''; el.style.transformOrigin = '';
    return;
  }
  const vw = window.innerWidth, vh = window.innerHeight;
  const s = Math.min(vw / VIEW_W, vh / VIEW_H) || 1;
  el.style.right = 'auto'; el.style.bottom = 'auto';
  el.style.left = ((VIEW_W - vw / s) / 2) + 'px';
  el.style.top = ((VIEW_H - vh / s) / 2) + 'px';
  el.style.width = vw + 'px';
  el.style.height = vh + 'px';
  el.style.transformOrigin = '0 0';
  el.style.transform = `scale(${1 / s})`;
}
app.syncUiFit = syncUiFit;

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  syncUiFit();
}
window.addEventListener('resize', resize);
resize();

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  clock += dt;
  syncInput();
  const run = app.run;
  if (run) {
    if (!run.ended) {
      if (app.screen === 'game' && !app.paused) {
        run.update(dt);
        input.endFrame();
        if (app.screen === 'game') ui.updateHud(run, dt);
      } else if (run.state === 'winning' || run.state === 'gameover') {
        // Tetap jalankan timer kemenangan/kekalahan walau layar sudah berpindah,
        // agar hasil akhir (finalizeOutcome) selalu terpanggil dan tidak macet.
        run.update(dt);
      }
    }
    if (app.run === run) run.render(ctx);
    else if (run && run.ended) renderAttract(clock);
  } else {
    renderAttract(clock);
  }
  requestAnimationFrame(loop);
}

// expose a small debug handle for automated checks
window.__SRA__ = { app, ui, actions, audio, input, touch, xpLevel, fmtNum, getItemInfo };

// Pulihkan akun pemain & kode undangan arena dari URL.
(function restoreSession() {
  const acc = app.profile.account;
  if (acc && acc.id && acc.name && acc.school) app.account = { id: acc.id, name: acc.name, school: acc.school };
  try {
    const qa = new URLSearchParams(window.location.search).get('arena');
    const code = String(qa || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    if (code.length >= 4) app.pendingArenaCode = code;
  } catch { /* ignore */ }
})();

ui.show('splash');
requestAnimationFrame(loop);
