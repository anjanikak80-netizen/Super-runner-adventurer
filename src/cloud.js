// ============================================================
// Online arcade leaderboard (Supabase Edge Function "leaderboard").
// All database access happens on the server, so no keys live in this client.
// Every call fails soft: the game keeps working offline with local scores.
// ============================================================
import { getArcadeTitle } from './data.js';

const LEADERBOARD_URL = 'https://bphcqkyaiagcacuxtsho.supabase.co/functions/v1/leaderboard';
const TIMEOUT_MS = 6000;

function dateLabel(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
}

// Returns an array of score records, [] when the board is empty, or null on failure.
export async function fetchLeaderboard(limit = 10, timeoutMs = TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${LEADERBOARD_URL}?limit=${encodeURIComponent(limit)}`, {
      signal: ctrl.signal,
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !Array.isArray(data.scores)) return null;
    return data.scores.map((row) => {
      const score = Number(row.score) || 0;
      return {
        id: `online-${row.id}`,
        name: String(row.name || 'Petualang').slice(0, 16),
        charId: row.char_id,
        score,
        title: getArcadeTitle(score),
        date: dateLabel(row.created_at),
        online: true
      };
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Sends one arcade score to the online board. Returns true when saved.
export async function submitArcadeScore(rec, timeoutMs = TIMEOUT_MS) {
  if (!rec || !(Number(rec.score) > 0)) return false;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const body = {
      name: String(rec.name || 'Petualang'),
      charId: rec.charId,
      score: rec.score,
      coins: rec.coins || 0,
      kills: rec.kills || 0,
      treasure: rec.treasure || 0,
      time: rec.time || 0,
      bonus: rec.bonus || 0,
      title: typeof rec.title === 'string' ? rec.title : (rec.title?.name || '')
    };
    const res = await fetch(LEADERBOARD_URL, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
