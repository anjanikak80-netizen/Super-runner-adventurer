import { SAVE_KEY, CHARACTERS, ALL_COLLECTIBLE_IDS, ACHIEVEMENTS, RELICS, LEVELS, WORLDS, DEFAULT_OUTFIT } from './data.js';

export const DEFAULT_PROFILE = {
  version: 2,
  playerName: 'Petualang',
  account: null,         // { id, name, school } dari Supabase (pendaftaran nama + asal sekolah)
  xp: 0,
  coins: 0,
  gems: 0,
  starCores: 0,
  selectedP1: 'max',
  selectedP2: 'luna',
  ownedWeapons: [],
  equippedWeapon: null,
  outfit: { ...DEFAULT_OUTFIT },
  tutorialSeen: false,
  worldsUnlocked: 1,
  levels: {},           // levelId -> { cleared, bestScore, bestTime, bestMedal, clears }
  collection: {},       // itemId -> count
  bestiary: {},         // monsterId -> defeated count
  bosses: {},           // bossId -> defeated
  achievements: {},     // achId -> true (claimed)
  arcadeScores: [],     // [{ name, charId, score, coins, kills, treasure, time, bonus, title, date }]
  settings: { music: true, sfx: true, master: 0.65, musicVol: 0.5, sfxVol: 0.75, shake: true, tutorialHints: true, touchControls: 'auto' },
  stats: {
    levelsCleared: 0, chests: 0, coinsEarned: 0, gemsEarned: 0, kills: 0, bossesDefeated: 0,
    coopClears: 0, coopLegendary: 0, arcadeWins: 0, noDamageClears: 0, goldPlus: 0, relicsFound: 0
  }
};

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function mergeProfile(base, saved) {
  if (!saved || typeof saved !== 'object') return base;
  const out = deepClone(base);
  for (const key of Object.keys(base)) {
    if (saved[key] === undefined) continue;
    if (Array.isArray(base[key])) {
      out[key] = Array.isArray(saved[key]) ? saved[key] : base[key];
    } else if (base[key] && typeof base[key] === 'object') {
      out[key] = { ...base[key], ...(saved[key] && typeof saved[key] === 'object' ? saved[key] : {}) };
    } else {
      out[key] = saved[key];
    }
  }
  return out;
}

export function loadProfile() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return deepClone(DEFAULT_PROFILE);
    const parsed = JSON.parse(raw);
    return mergeProfile(DEFAULT_PROFILE, parsed);
  } catch {
    return deepClone(DEFAULT_PROFILE);
  }
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

export function resetProfile() {
  const fresh = deepClone(DEFAULT_PROFILE);
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  return fresh;
}

export function xpLevel(xp) {
  // Level rises every 500 XP, soft curve up to 20.
  const level = Math.min(20, 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 300)));
  const nextAt = Math.pow(level, 2) * 300;
  const prevAt = Math.pow(level - 1, 2) * 300;
  const progress = nextAt > prevAt ? Math.max(0, Math.min(1, (xp - prevAt) / (nextAt - prevAt))) : 1;
  return { level, xp, nextAt, prevAt, progress };
}

export function isLevelUnlocked(profile, level) {
  if (!level) return false;
  if (level.worldIndex >= profile.worldsUnlocked) return false;
  if (level.levelIndex === 0) return true;
  const prev = LEVELS[level.index - 1];
  return !!(profile.levels[prev.id] && profile.levels[prev.id].cleared);
}

export function isWorldCleared(profile, wi) {
  const boss = LEVELS[wi * 3 + 2];
  return !!(profile.levels[boss.id] && profile.levels[boss.id].cleared);
}

export function worldProgress(profile, wi) {
  let count = 0;
  for (let i = 0; i < 3; i++) {
    const lv = LEVELS[wi * 3 + i];
    if (profile.levels[lv.id] && profile.levels[lv.id].cleared) count++;
  }
  return count;
}

export function isCharacterUnlocked(profile, charId) {
  const c = CHARACTERS.find((ch) => ch.id === charId);
  if (!c) return false;
  if (!c.unlock) return true;
  return profile.stats.bossesDefeated >= c.unlock.bosses;
}

export function abilityMastered(profile) {
  return profile.starCores >= 3;
}

export function syncDerivedStats(profile) {
  // Keep computed stats in sync. worldsUnlocked is progressive, never decreases unexpectedly.
  let bosses = 0;
  let levelsCleared = 0;
  for (const w of WORLDS) {
    const bossLevel = LEVELS[(w.num - 1) * 3 + 2];
    if (profile.levels[bossLevel.id] && profile.levels[bossLevel.id].cleared) bosses++;
  }
  for (const l of LEVELS) {
    if (profile.levels[l.id] && profile.levels[l.id].cleared) levelsCleared++;
  }
  profile.stats.bossesDefeated = Math.max(profile.stats.bossesDefeated, bosses);
  profile.stats.levelsCleared = Math.max(profile.stats.levelsCleared, levelsCleared);
  profile.worldsUnlocked = Math.max(profile.worldsUnlocked, Math.min(WORLDS.length, bosses + 1));

  let relics = 0;
  for (const id of Object.keys(RELICS)) {
    if ((profile.collection[id] || 0) > 0) relics++;
  }
  profile.stats.relicsFound = Math.max(profile.stats.relicsFound, relics);
  return profile;
}

export function addCollection(profile, id, count = 1) {
  profile.collection[id] = (profile.collection[id] || 0) + count;
}

export function getAchProgress(profile, ach) {
  let current = profile.stats[ach.stat] || 0;
  if (ach.stat === 'worldsUnlocked') current = profile.worldsUnlocked;
  if (ach.stat === 'goldPlus') {
    current = 0;
    for (const l of LEVELS) {
      const rec = profile.levels[l.id];
      if (rec && rec.cleared && (rec.bestMedal === 'gold' || rec.bestMedal === 'legendary')) current++;
    }
  }
  if (ach.stat === 'starCores') current = profile.starCores;
  return { current: Math.min(current, ach.target), target: ach.target, done: current >= ach.target };
}

export function checkAchievements(profile) {
  const newly = [];
  for (const ach of ACHIEVEMENTS) {
    if (profile.achievements[ach.id]) continue;
    const prog = getAchProgress(profile, ach);
    if (prog.done) {
      profile.achievements[ach.id] = true;
      profile.xp += ach.reward.xp;
      profile.coins += ach.reward.coins;
      newly.push(ach);
    }
  }
  return newly;
}

export function ensureCollectionIds(profile) {
  for (const id of ALL_COLLECTIBLE_IDS) {
    if (profile.collection[id] === undefined) profile.collection[id] = 0;
  }
  return profile;
}
