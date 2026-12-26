// ============================================================
// Supabase client: Google login + realtime chatroom
// ============================================================
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

export const SUPABASE_URL = 'https://bphcqkyaiagcacuxtsho.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJwaGNxa3lhaWFnY2FjdXh0c2hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyNTAxMTEsImV4cCI6MjExMzgyNjExMX0.q2rZEIC9ubF9CgIJdgyTrIcPa0ywDNRkrOusk2glCTU';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

export async function signInWithGoogle() {
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + window.location.pathname }
  });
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
