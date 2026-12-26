// Supabase Edge Function: leaderboard (papan skor Arcade Challenge)
// GET  ?limit=10  -> { scores: [...] }
// POST { name, charId, score, coins, kills, treasure, time, bonus, title }
const ALLOWED_CHARS = new Set(['max', 'luna', 'rocky', 'zippy', 'nova']);
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
};
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } });
}
function toInt(v, min, max) {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  const r = Math.round(n);
  if (r < min || r > max) return null;
  return r;
}
function cleanText(v, max) {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const base = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!base || !key) return json({ error: 'server_not_configured' }, 500);
  const rest = base + '/rest/v1/arcade_scores';
  const headers = { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' };

  try {
    if (req.method === 'GET') {
      const url = new URL(req.url);
      const raw = Number(url.searchParams.get('limit') || 10);
      const limit = Math.min(Math.max(Number.isFinite(raw) ? Math.round(raw) : 10, 1), 50);
      const q = rest + '?select=id,name,char_id,score,coins,kills,treasure,time,bonus,title,created_at&order=score.desc,created_at.asc&limit=' + limit;
      const r = await fetch(q, { headers });
      if (!r.ok) return json({ error: 'query_failed' }, 502);
      return json({ scores: await r.json() }, 200);
    }
    if (req.method === 'POST') {
      let body;
      try { body = await req.json(); } catch { return json({ error: 'invalid_json' }, 400); }
      if (!body || typeof body !== 'object') return json({ error: 'invalid_body' }, 400);
      const name = cleanText(body.name, 16);
      const charId = ALLOWED_CHARS.has(body.charId) ? body.charId : null;
      const score = toInt(body.score, 1, 10000000);
      const coins = toInt(body.coins ?? 0, 0, 1000000);
      const kills = toInt(body.kills ?? 0, 0, 1000000);
      const treasure = toInt(body.treasure ?? 0, 0, 1000000);
      const bonus = toInt(body.bonus ?? 0, 0, 10000000);
      const time = Number(body.time ?? 0);
      const title = cleanText(typeof body.title === 'string' ? body.title : (body.title && body.title.name), 40) || 'Treasure Hunter';
      if (name.length < 1 || !charId || score === null || coins === null || kills === null || treasure === null || bonus === null || !Number.isFinite(time) || time < 0 || time > 100000) {
        return json({ error: 'invalid_fields' }, 400);
      }
      const row = { name, char_id: charId, score, coins, kills, treasure, time: Math.round(time * 100) / 100, bonus, title };
      const r = await fetch(rest, { method: 'POST', headers: { ...headers, Prefer: 'return=representation' }, body: JSON.stringify(row) });
      if (!r.ok) return json({ error: 'insert_failed' }, 502);
      const saved = await r.json();
      return json({ ok: true, score: Array.isArray(saved) ? saved[0] : saved }, 201);
    }
    return json({ error: 'method_not_allowed' }, 405);
  } catch {
    return json({ error: 'server_error' }, 500);
  }
});
