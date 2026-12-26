-- Chatroom real-time antar pemain.
create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid,
  user_name text not null check (char_length(user_name) between 1 and 40),
  avatar_url text,
  text text not null check (char_length(text) between 1 and 240)
);

alter table public.chat_messages enable row level security;

grant select on public.chat_messages to anon, authenticated;
grant insert on public.chat_messages to authenticated;

-- Semua orang (termasuk anon) bisa membaca pesan.
drop policy if exists "chat_read_all" on public.chat_messages;
create policy "chat_read_all" on public.chat_messages
  for select using (true);

-- Hanya pengguna terautentikasi yang bisa mengirim pesan, dan nama harus sesuai profilnya.
drop policy if exists "chat_insert_auth" on public.chat_messages;
create policy "chat_insert_auth" on public.chat_messages
  for insert to authenticated
  with check (auth.uid() = user_id);

-- Aktifkan realtime untuk tabel ini (jalankan di dashboard: Database -> Replication -> chat_messages).
-- Atau via SQL:
alter publication supabase_realtime add table public.chat_messages;

notify pgrst, 'reload schema';
