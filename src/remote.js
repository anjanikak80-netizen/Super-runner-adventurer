// ============================================================
// Remote Team Play - multi-device controller sync via Supabase
// Broadcast. One device hosts the game; other devices act as
// controllers that send button presses. Each controller shows
// only its own buttons.
// ============================================================
import { supabase } from './auth.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function makeRoomCode(len = 6) {
  let out = '';
  try {
    const buf = new Uint32Array(len);
    crypto.getRandomValues(buf);
    for (let i = 0; i < len; i++) out += CODE_CHARS[buf[i] % CODE_CHARS.length];
  } catch {
    for (let i = 0; i < len; i++) out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export function channelName(code) {
  return `remote_team:${String(code || '').trim().toUpperCase()}`;
}

export function openRoom(code) {
  try {
    return supabase.channel(channelName(code), { config: { broadcast: { self: false } } });
  } catch {
    return null;
  }
}

export function closeRoom(ch) {
  try { if (ch) supabase.removeChannel(ch); } catch { /* ignore */ }
}

export function send(ch, payload) {
  try {
    if (!ch) return false;
    ch.send({ type: 'broadcast', event: 'msg', payload });
    return true;
  } catch {
    return false;
  }
}

export function onMessage(ch, cb, onStatus) {
  if (!ch) return null;
  try {
    return ch.on('broadcast', { event: 'msg' }, (m) => {
      try { cb(m && m.payload); } catch { /* ignore */ }
    }).subscribe((status) => {
      try { if (onStatus) onStatus(status); } catch { /* ignore */ }
    });
  } catch {
    return null;
  }
}
