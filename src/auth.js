// ============================================================
// Supabase client: Google login + realtime chatroom
// ============================================================
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

export const SUPABASE_URL = 'https://bphcqkyaiagcacuxtsho.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJwaGNxa3lhaWFnY2FjdXh0c2hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyNTAxMTEsImV4cCI6MjExMzgyNjExMX0.q2rZEIC9ubF9CgIJdgyTrIcPa0ywDNRkrOusk2glCTU';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

export function friendlyAuthError(raw) {
  const msg = String(raw || '').toLowerCase();
  if (msg.includes('provider is not enabled') || msg.includes('unsupported provider')) {
    return 'Login Google belum aktif. Pemilik game perlu mengaktifkan provider Google di Supabase.';
  }
  if (msg.includes('redirect_uri_mismatch') || msg.includes('redirect') || msg.includes('not allowed')) {
    return 'Alamat halaman ini belum diizinkan untuk login Google. Periksa URL callback di Google Cloud Console dan daftar URL di Supabase.';
  }
  if (msg.includes('access_denied') || msg.includes('cancel')) {
    return 'Login Google dibatalkan. Coba lagi saat sudah siap.';
  }
  return 'Login Google gagal. Coba lagi beberapa saat lagi.';
}

export async function signInWithGoogle() {
  const redirectTo = window.location.origin + window.location.pathname;
  try {
    // Cek dulu apakah provider Google sudah aktif di Supabase. Tanpa cek ini,
    // pustaka Supabase langsung pindah ke halaman error mentah bila belum aktif.
    const probeUrl = `${SUPABASE_URL}/auth/v1/authorize?provider=google&skip_http_redirect=true&redirect_to=${encodeURIComponent(redirectTo)}`;
    const probe = await fetch(probeUrl, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!probe.ok) {
      let info = null;
      try { info = await probe.json(); } catch { /* ignore */ }
      return { ok: false, message: friendlyAuthError((info && (info.msg || info.error_description || info.error_code)) || ('HTTP ' + probe.status)) };
    }
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, queryParams: { prompt: 'select_account' } }
    });
    if (error) return { ok: false, message: friendlyAuthError(error.message) };
    if (!data || !data.url) return { ok: false, message: friendlyAuthError('') };
    return { ok: true };
  } catch (e) {
    return { ok: false, message: 'Tidak bisa terhubung ke layanan login. Periksa koneksi internet lalu coba lagi.' };
  }
}

// Baca pesan error dari URL setelah kembali dari halaman login Google/Supabase,
// lalu bersihkan URL supaya pesan tidak muncul lagi saat halaman dimuat ulang.
export function consumeAuthRedirectError() {
  try {
    const query = new URLSearchParams(window.location.search || '');
    const hash = new URLSearchParams(String(window.location.hash || '').replace(/^#/, ''));
    const code = hash.get('error_code') || query.get('error_code');
    const errParam = hash.get('error') || query.get('error');
    const desc = hash.get('error_description') || query.get('error_description');
    if (!code && !errParam && !desc) return '';
    ['error', 'error_code', 'error_description', 'error_uri', 'state'].forEach((k) => query.delete(k));
    const qs = query.toString();
    if (window.history && window.history.replaceState) {
      window.history.replaceState({}, document.title, window.location.pathname + (qs ? '?' + qs : ''));
    }
    return friendlyAuthError(`${code || ''} ${errParam || ''} ${desc || ''}`);
  } catch {
    return '';
  }
}

export async function signOut() {
  return supabase.auth.signOut();
}

export async function getCurrentUser() {
  try {
    const { data } = await supabase.auth.getUser();
    return data?.user || null;
  } catch {
    return null;
  }
}

export function onAuthChange(cb) {
  return supabase.auth.onAuthStateChange((_event, session) => {
    try { cb(session?.user || null); } catch { /* ignore */ }
  });
}

// ---------- Chatroom (Supabase table chat_messages + realtime) ----------
export async function fetchChatMessages(limit = 60) {
  try {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('id, user_id, user_name, avatar_url, text, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) return null;
    return (data || []).reverse();
  } catch {
    return null;
  }
}

export async function sendChatMessage(user, text) {
  const clean = String(text || '').trim().slice(0, 240);
  if (!clean) return false;
  const meta = user?.user_metadata || {};
  const row = {
    user_id: user?.id || null,
    user_name: (meta.full_name || meta.name || user?.email || 'Petualang').slice(0, 40),
    avatar_url: meta.avatar_url || meta.picture || null,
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
