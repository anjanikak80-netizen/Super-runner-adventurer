// ============================================================
// Supabase client: pendaftaran pemain (nama + asal sekolah),
// arena tim, dan chatroom realtime. Tanpa login Google/email.
// Semua fungsi gagal dengan aman: game tetap jalan saat offline.
// ============================================================
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

export const SUPABASE_URL = 'https://bphcqkyaiagcacuxtsho.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJwaGNxa3lhaWFnY2FjdXh0c2hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyNTAxMTEsImV4cCI6MjExMzgyNjExMX0.q2rZEIC9ubF9CgIJdgyTrIcPa0ywDNRkrOusk2glCTU';

// Tanpa Supabase Auth: klien hanya membaca/menulis tabel dengan izin anon.
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
});

const CONNECT_ERROR = 'Tidak bisa terhubung ke server. Periksa koneksi internet lalu coba lagi.';

export function cleanName(v) {
  return String(v || '').replace(/\s+/g, ' ').trim().slice(0, 30);
}
export function cleanSchool(v) {
  return String(v || '').replace(/\s+/g, ' ').trim().slice(0, 60);
}

function escapeLike(s) {
  return String(s).replace(/[\\%_]/g, (m) => '\\' + m);
}

function toAccount(row) {
  return row ? { id: row.id, name: row.name, school: row.school } : null;
}

// ---------- Pendaftaran pemain ----------
// Daftar baru, atau masuk kembali bila nama + asal sekolah sama sudah terdaftar.
export async function registerPlayer(rawName, rawSchool) {
  const name = cleanName(rawName);
  const school = cleanSchool(rawSchool);
  if (name.length < 2) return { ok: false, message: 'Nama minimal 2 huruf.' };
  if (school.length < 2) return { ok: false, message: 'Asal sekolah minimal 2 huruf.' };
  try {
    const find = async () => {
      const { data, error } = await supabase
        .from('players')
        .select('id, name, school')
        .ilike('name', escapeLike(name))
        .ilike('school', escapeLike(school))
        .limit(1);
      if (error) return { error };
      return { row: data && data[0] ? data[0] : null };
    };
    const first = await find();
    if (first.error) return { ok: false, message: CONNECT_ERROR };
    if (first.row) return { ok: true, player: toAccount(first.row), existing: true };

    const { data, error } = await supabase
      .from('players')
      .insert({ name, school })
      .select('id, name, school')
      .single();
    if (!error && data) return { ok: true, player: toAccount(data), existing: false };

    // Mungkin baru saja didaftarkan dari perangkat lain dengan nama + sekolah sama.
    const again = await find();
    if (again.row) return { ok: true, player: toAccount(again.row), existing: true };
    return { ok: false, message: 'Pendaftaran gagal. Coba lagi beberapa saat lagi.' };
  } catch {
    return { ok: false, message: CONNECT_ERROR };
  }
}

// ---------- Chatroom (tabel chat_messages + realtime) ----------
export async function fetchChatMessages(limit = 60) {
  try {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('id, user_id, user_name, school, avatar_url, text, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) return null;
    return (data || []).reverse();
  } catch {
    return null;
  }
}

export async function sendChatMessage(account, text) {
  const clean = String(text || '').trim().slice(0, 240);
  if (!clean || !account || !account.id) return false;
  const row = {
    user_id: account.id,
    user_name: account.name,
    school: account.school || null,
    avatar_url: null,
    text: clean
  };
  try {
    const { error } = await supabase.from('chat_messages').insert(row);
    return !error;
  } catch {
    return false;
  }
}

export function subscribeChatMessages(cb) {
  try {
    const channel = supabase
      .channel('public:chat_messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
        try { cb(payload.new); } catch { /* ignore */ }
      })
      .subscribe();
    return channel;
  } catch {
    return null;
  }
}

export function unsubscribeChat(channel) {
  try { if (channel) supabase.removeChannel(channel); } catch { /* ignore */ }
}

// ---------- Arena Tim ----------
const ARENA_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ARENA_COLUMNS = 'id, code, name, status, captain_id, captain_name, captain_school, challenge_seed, created_at';

function makeArenaCode(len = 6) {
  let out = '';
  try {
    const buf = new Uint32Array(len);
    crypto.getRandomValues(buf);
    for (let i = 0; i < len; i++) out += ARENA_CODE_CHARS[buf[i] % ARENA_CODE_CHARS.length];
  } catch {
    for (let i = 0; i < len; i++) out += ARENA_CODE_CHARS[Math.floor(Math.random() * ARENA_CODE_CHARS.length)];
  }
  return out;
}

function cleanArena(row) {
  if (!row) return null;
  return {
    id: row.id, code: row.code, name: row.name, status: row.status,
    captainId: row.captain_id, captainName: row.captain_name, captainSchool: row.captain_school,
    challengeSeed: Number(row.challenge_seed) || 7772026, createdAt: row.created_at
  };
}

function cleanMember(row) {
  return {
    id: row.id, arenaId: row.arena_id, playerId: row.player_id,
    name: row.name, school: row.school, charId: row.char_id || 'max', joinedAt: row.joined_at
  };
}

async function fetchMembersFor(arenaIds) {
  if (!arenaIds.length) return [];
  const { data, error } = await supabase
    .from('team_arena_members')
    .select('id, arena_id, player_id, name, school, char_id, joined_at')
    .in('arena_id', arenaIds)
    .order('joined_at', { ascending: true });
  if (error) return null;
  return (data || []).map(cleanMember);
}

export async function createTeamArena(account, rawTitle) {
  if (!account || !account.id) return { ok: false, message: 'Daftar dulu sebelum membuat arena.' };
  const name = String(rawTitle || '').replace(/\s+/g, ' ').trim().slice(0, 30) || `Tim ${account.name}`;
  try {
    let lastError = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = makeArenaCode(6);
      const { data, error } = await supabase
        .from('team_arenas')
        .insert({ name, code, captain_id: account.id, captain_name: account.name, captain_school: account.school, status: 'open' })
        .select(ARENA_COLUMNS)
        .single();
      if (!error && data) {
        const arena = cleanArena(data);
        const joined = await joinTeamArena(arena, account);
        if (!joined.ok) return { ok: false, message: joined.message || 'Arena dibuat, tetapi gagal memasukkan kapten.' };
        return { ok: true, arena: { ...arena, members: [{ playerId: account.id, name: account.name, school: account.school }] } };
      }
      lastError = error;
      // 23505 pada kode = kode bentrok, coba kode lain. Selain itu berhenti.
      if (!error || error.code !== '23505') break;
    }
    const msg = lastError && lastError.code === '23503'
      ? 'Akun tidak ditemukan di server. Keluar lalu daftar ulang.'
      : 'Gagal membuat arena. Coba lagi beberapa saat lagi.';
    return { ok: false, message: msg };
  } catch {
    return { ok: false, message: CONNECT_ERROR };
  }
}

export async function fetchArenaByCode(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  if (code.length < 4) return null;
  try {
    const { data, error } = await supabase.from('team_arenas').select(ARENA_COLUMNS).eq('code', code).limit(1);
    if (error || !data || !data[0]) return null;
    const arena = cleanArena(data[0]);
    const members = (await fetchMembersFor([arena.id])) || [];
    return { arena, members };
  } catch {
    return null;
  }
}

export async function fetchArenaById(arenaId) {
  if (!arenaId) return null;
  try {
    const { data, error } = await supabase.from('team_arenas').select(ARENA_COLUMNS).eq('id', arenaId).limit(1);
    if (error || !data || !data[0]) return null;
    const arena = cleanArena(data[0]);
    const members = (await fetchMembersFor([arena.id])) || [];
    return { arena, members };
  } catch {
    return null;
  }
}

export async function fetchOpenArenas(limit = 12) {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from('team_arenas')
      .select(ARENA_COLUMNS)
      .eq('status', 'open')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) return null;
    const arenas = (data || []).map(cleanArena);
    const members = await fetchMembersFor(arenas.map((a) => a.id));
    if (members === null) return null;
    return arenas.map((a) => ({ ...a, members: members.filter((m) => m.arenaId === a.id) }));
  } catch {
    return null;
  }
}

export async function joinTeamArena(arena, account) {
  if (!arena || !account || !account.id) return { ok: false, message: 'Daftar dulu sebelum bergabung ke arena.' };
  const already = arena.members && arena.members.some((m) => m.playerId === account.id);
  if (already) return { ok: true };
  try {
    const { error } = await supabase.from('team_arena_members').insert({
      arena_id: arena.id, player_id: account.id, name: account.name, school: account.school
    });
    if (!error) return { ok: true };
    if (error.code === '23505' || error.status === 409) return { ok: true };
    // Mungkin sudah terdaftar sebagai anggota (balapan dengan permintaan lain).
    try {
      const { data: existing } = await supabase
        .from('team_arena_members')
        .select('id')
        .eq('arena_id', arena.id)
        .eq('player_id', account.id)
        .limit(1);
      if (existing && existing.length) return { ok: true };
    } catch { /* ignore */ }
    if (error.code === '23503') return { ok: false, message: 'Akun tidak ditemukan di server. Keluar lalu daftar ulang.' };
    return { ok: false, message: 'Gagal bergabung ke arena. Coba lagi beberapa saat lagi.' };
  } catch {
    return { ok: false, message: CONNECT_ERROR };
  }
}

export async function closeTeamArena(arenaId) {
  if (!arenaId) return false;
  try {
    const { error } = await supabase.from('team_arenas').update({ status: 'closed' }).eq('id', arenaId);
    return !error;
  } catch {
    return false;
  }
}

export async function submitArenaScore(arenaId, account, rec) {
  if (!arenaId || !account || !account.id || !rec) return false;
  const score = Math.max(0, Math.min(10000000, Math.round(Number(rec.score) || 0)));
  if (score <= 0) return true;
  try {
    const { error } = await supabase.from('team_arena_scores').insert({
      arena_id: arenaId,
      player_id: account.id,
      name: account.name,
      score,
      coins: Math.max(0, Math.round(Number(rec.stats && rec.stats.coins) || 0)),
      kills: Math.max(0, Math.round(Number(rec.stats && rec.stats.kills) || 0))
    });
    return !error;
  } catch {
    return false;
  }
}

// Skor terbaik tiap pemain (satu baris per pemain), urut dari tertinggi.
export async function fetchArenaScores(arenaId) {
  if (!arenaId) return [];
  try {
    const { data, error } = await supabase
      .from('team_arena_scores')
      .select('player_id, name, score, coins, kills, played_at')
      .eq('arena_id', arenaId)
      .order('score', { ascending: false })
      .limit(200);
    if (error) return null;
    const best = new Map();
    for (const r of data || []) {
      const cur = best.get(r.player_id);
      if (!cur || r.score > cur.score) best.set(r.player_id, r);
    }
    return Array.from(best.values());
  } catch {
    return null;
  }
}

// Perubahan arena (anggota baru, skor baru, arena ditutup) dikirim realtime.
export function subscribeArenaChanges(cb) {
  try {
    let timer = 0;
    const fire = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { try { cb(); } catch { /* ignore */ } }, 350);
    };
    return supabase
      .channel('public:team_arena_live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_arenas' }, fire)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_arena_members' }, fire)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_arena_scores' }, fire)
      .subscribe();
  } catch {
    return null;
  }
}

export function unsubscribeChannel(channel) {
  try { if (channel) supabase.removeChannel(channel); } catch { /* ignore */ }
}
