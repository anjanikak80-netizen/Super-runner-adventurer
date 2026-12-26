// ============================================================
// UI helpers shared by the menu and in-game screen modules
// ============================================================
import { LEVELS, PUZZLE_SYMBOLS } from './data.js';
import { isLevelUnlocked } from './save.js';
import { drawItem } from './artcore.js';
import { drawCharacterCard } from './characters.js';
import { drawBossCard } from './creatures.js';

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

export function fmtNum(n) {
  return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function clamp01(v) { return Math.max(0, Math.min(1, v)); }

export const PUZZLE_NAMES = {
  moon: 'Bulan', star: 'Bintang', sun: 'Matahari', leaf: 'Daun', eye: 'Mata', wave: 'Ombak'
};
export function symbolNames(ids) {
  return (ids || []).map((id) => PUZZLE_NAMES[id] || PUZZLE_SYMBOLS[id] || id);
}

export function paintIcon(canvas, iconId) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  drawItem(ctx, iconId, 0, 0, Math.min(w, h) * 0.82, 0, { bob: false, spin: false, phase: 0 });
  ctx.restore();
}

export function paintIcons(root = document) {
  root.querySelectorAll('canvas[data-icon]').forEach((c) => paintIcon(c, c.dataset.icon));
  root.querySelectorAll('canvas[data-char]').forEach((c) => {
    drawCharacterCard(c, c.dataset.char, 0, { grey: c.dataset.grey === '1' });
  });
  root.querySelectorAll('canvas[data-boss]').forEach((c) => drawBossCard(c, c.dataset.boss, 0));
}

export function iconTag(icon, size = 22, cls = '') {
  return `<canvas class="icon-canvas ${cls}" data-icon="${esc(icon)}" width="${Math.round(size * 2)}" height="${Math.round(size * 2)}" style="width:${size}px;height:${size}px"></canvas>`;
}

export function getNextLevelAfter(summary, profile) {
  if (!summary) return null;
  const cur = LEVELS.find((l) => l.id === summary.levelId);
  if (!cur) return null;
  const next = LEVELS[cur.index + 1];
  if (next && isLevelUnlocked(profile, next)) return next;
  return null;
}

export function medalOf(rec) {
  if (!rec || !rec.cleared) return null;
  return rec.bestMedal || 'bronze';
}
export const MEDAL_EMOJI = { legendary: '👑', gold: '🥇', silver: '🥈', bronze: '🥉' };

export function missionPreview(levelDef, hiddenName) {
  const world = levelDef.world;
  const wi = levelDef.worldIndex;
  const boss = levelDef.gate === 'boss';
  const list = [];
  if (boss) {
    list.push({ main: true, title: `Kalahkan ${world.boss.name}`, desc: world.boss.desc, target: 1, reward: { xp: 50, coins: 25 } });
    list.push({ main: true, title: 'Buka peti harta karun besar', desc: 'Sentuh peti emas raksasa yang muncul setelah bos dikalahkan.', target: 1, reward: { xp: 50, coins: 25 } });
    list.push({ main: true, title: 'Capai portal keluar', desc: 'Portal keluar terbuka setelah peti besar dibuka.', target: 1, reward: { xp: 50, coins: 25 } });
  } else if (levelDef.gate === 'keyswitches') {
    list.push({ main: true, title: 'Temukan Kunci Kuno & aktifkan 2 sakelar', desc: 'Ambil Kunci Kuno, lalu aktifkan kedua sakelar simbol sebelum melewati gerbang ganda.', target: 1, reward: { xp: 50, coins: 25 } });
    list.push({ main: true, title: 'Capai portal keluar', desc: 'Sentuh portal cahaya di ujung level untuk menyelesaikan petualangan.', target: 1, reward: { xp: 50, coins: 25 } });
  } else {
    list.push({ main: true, title: 'Selesaikan teka-teki gerbang', desc: 'Amati papan petunjuk, lalu aktifkan sakelar simbol sesuai urutan dengan menyentuhnya.', target: 1, reward: { xp: 50, coins: 25 } });
    list.push({ main: true, title: 'Capai portal keluar', desc: 'Sentuh portal cahaya di ujung level untuk menyelesaikan petualangan.', target: 1, reward: { xp: 50, coins: 25 } });
  }
  list.push({ main: false, title: 'Kolektor Koin', desc: 'Kumpulkan 10 koin emas di level ini.', target: 10, reward: { xp: 25, coins: 15 } });
  list.push({ main: false, title: 'Pemburu Permata', desc: 'Kumpulkan 3 permata (Diamond) yang tersebar di level.', target: 3, reward: { xp: 30, coins: 20 } });
  if ((levelDef.sideKills || 0) > 0) list.push({ main: false, title: 'Penakluk Monster', desc: `Kalahkan ${levelDef.sideKills} monster di level ini.`, target: levelDef.sideKills, reward: { xp: 35, coins: 20 } });
  list.push({ main: false, title: 'Pembuka Peti', desc: boss ? 'Buka peti harta karun besar.' : 'Buka 2 peti harta karun, termasuk peti rahasia di jalur tersembunyi.', target: boss ? 1 : 2, reward: { xp: 30, coins: 20 } });
  list.push({ main: false, title: 'Harta Tersembunyi', desc: `Temukan item tersembunyi: ${hiddenName}.`, target: 1, reward: { xp: 50, coins: 30 } });
  if (!boss) list.push({ main: false, title: 'Sahabat Terjebak', desc: 'Bebaskan hewan lucu dari kandangnya.', target: 1, reward: { xp: 40, coins: 25 } });
  list.push({ main: false, title: 'Tanpa Kehilangan Nyawa', desc: 'Selesaikan level tanpa kehilangan satu pun nyawa.', target: 1, reward: { xp: 50, coins: 40 } });
  return list;
}

export function hudPuzzleText(h) {
  const pz = h.puzzle;
  if (!pz) return '';
  if (h.isBoss || pz.type === 'boss') {
    if (!h.boss) return '';
    if (h.boss.cleared) return '<b>Bos dikalahkan!</b> Buka peti besar lalu sentuh portal.';
    if (h.boss.state === 'vulnerable') return '<b>SERANG SEKARANG!</b> Bos sedang lengah!';
    if (h.boss.active) return `Bos <b>${esc(h.boss.name)}</b> • Fase ${h.boss.phase}/3 • Hindari serangan, lalu serang saat lengah!`;
    return `Masuki arena untuk melawan <b>${esc(h.boss.name)}</b>.`;
  }
  if (pz.type === 'arcade') {
    if (pz.solved) return '<b>Gerbang terbuka!</b> Capai portal sebelum waktu habis.';
    return `Aktifkan <b>${pz.total} sakelar</b> simbol (${pz.onCount}/${pz.total}) untuk membuka gerbang.`;
  }
  if (pz.solved) return '<b>Teka-teki selesai!</b> Gerbang terbuka, lanjut ke portal.';
  if (pz.type === 'keyswitches') {
    return `Cari <b>Kunci Kuno</b> (${pz.keyFound ? 'ditemukan ✓' : 'belum ditemukan'}) lalu aktifkan <b>${pz.total} sakelar</b> (${pz.onCount}/${pz.total}).`;
  }
  const names = symbolNames(pz.sequence);
  const next = names[pz.progress] || '';
  return `Sentuh sakelar simbol sesuai urutan: <b>${names.join(' → ')}</b> (${pz.progress}/${pz.sequence.length})${next ? ` • Berikutnya: <b>${next}</b>` : ''}.`;
}
