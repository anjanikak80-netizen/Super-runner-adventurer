-- ============================================================
-- Pendaftaran pemain (nama + asal sekolah, tanpa email) dan Arena Tim
-- ============================================================

-- 1) Pemain
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(btrim(name)) between 2 and 30),
  school text not null check (char_length(btrim(school)) between 2 and 60)
);
create unique index if not exists players_name_school_uidx
  on public.players (lower(btrim(name)), lower(btrim(school)));

alter table public.players enable row level security;
grant select, insert on table public.players to anon, authenticated;

drop policy if exists "players_read_all" on public.players;
create policy "players_read_all" on public.players
  for select to anon, authenticated using (true);

drop policy if exists "players_insert_all" on public.players;
create policy "players_insert_all" on public.players
  for insert to anon, authenticated with check (true);

-- 2) Arena tim
create table if not exists public.team_arenas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  code text not null unique check (code ~ '^[A-Z0-9]{4,10}$'),
  name text not null check (char_length(btrim(name)) between 1 and 30),
  captain_id uuid not null references public.players(id) on delete cascade,
  captain_name text not null,
  captain_school text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  challenge_seed bigint not null default 7772026
);

alter table public.team_arenas enable row level security;
grant select, insert, update on table public.team_arenas to anon, authenticated;

drop policy if exists "team_arenas_read_all" on public.team_arenas;
create policy "team_arenas_read_all" on public.team_arenas
  for select to anon, authenticated using (true);

drop policy if exists "team_arenas_insert_all" on public.team_arenas;
create policy "team_arenas_insert_all" on public.team_arenas
  for insert to anon, authenticated with check (true);

drop policy if exists "team_arenas_update_all" on public.team_arenas;
create policy "team_arenas_update_all" on public.team_arenas
  for update to anon, authenticated using (true) with check (true);

-- 3) Anggota arena
create table if not exists public.team_arena_members (
  id bigint generated always as identity primary key,
  arena_id uuid not null references public.team_arenas(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  name text not null,
  school text not null,
  char_id text not null default 'max',
  joined_at timestamptz not null default now(),
  unique (arena_id, player_id)
);

alter table public.team_arena_members enable row level security;
grant select, insert, delete on table public.team_arena_members to anon, authenticated;

drop policy if exists "team_arena_members_read_all" on public.team_arena_members;
create policy "team_arena_members_read_all" on public.team_arena_members
  for select to anon, authenticated using (true);

drop policy if exists "team_arena_members_insert_all" on public.team_arena_members;
create policy "team_arena_members_insert_all" on public.team_arena_members
  for insert to anon, authenticated with check (true);

drop policy if exists "team_arena_members_delete_all" on public.team_arena_members;
create policy "team_arena_members_delete_all" on public.team_arena_members
  for delete to anon, authenticated using (true);

-- 4) Skor tantangan tim
create table if not exists public.team_arena_scores (
  id bigint generated always as identity primary key,
  arena_id uuid not null references public.team_arenas(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  name text not null,
  score int not null default 0 check (score >= 0 and score <= 10000000),
  coins int not null default 0,
  kills int not null default 0,
  played_at timestamptz not null default now()
);

alter table public.team_arena_scores enable row level security;
grant select, insert on table public.team_arena_scores to anon, authenticated;

drop policy if exists "team_arena_scores_read_all" on public.team_arena_scores;
create policy "team_arena_scores_read_all" on public.team_arena_scores
  for select to anon, authenticated using (true);

drop policy if exists "team_arena_scores_insert_all" on public.team_arena_scores;
create policy "team_arena_scores_insert_all" on public.team_arena_scores
  for insert to anon, authenticated with check (true);

-- 5) Chatroom: pesan dari pemain terdaftar (nama + asal sekolah), tanpa login email
alter table public.chat_messages add column if not exists school text;
grant insert on table public.chat_messages to anon;

drop policy if exists "chat_insert_auth" on public.chat_messages;
drop policy if exists "chat_insert_public" on public.chat_messages;
create policy "chat_insert_public" on public.chat_messages
  for insert to anon, authenticated
  with check (
    char_length(btrim(user_name)) between 1 and 40
    and char_length(btrim(text)) between 1 and 240
  );

-- 6) Realtime untuk arena tim
do $$ begin
  alter publication supabase_realtime add table public.team_arenas;
exception when duplicate_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.team_arena_members;
exception when duplicate_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.team_arena_scores;
exception when duplicate_object then null; end $$;

notify pgrst, 'reload schema';
