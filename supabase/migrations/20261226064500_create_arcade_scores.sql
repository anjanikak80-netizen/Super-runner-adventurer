-- Papan skor online Arcade Challenge. Hanya Edge Function "leaderboard" (service role)
-- yang mengakses tabel ini; anon/authenticated tidak punya akses.
create table if not exists public.arcade_scores (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 16),
  char_id text not null check (char_id in ('max','luna','rocky','zippy','nova')),
  score integer not null check (score between 1 and 10000000),
  coins integer not null default 0 check (coins between 0 and 1000000),
  kills integer not null default 0 check (kills between 0 and 1000000),
  treasure integer not null default 0 check (treasure between 0 and 1000000),
  time numeric(8,2) not null default 0 check (time between 0 and 100000),
  bonus integer not null default 0 check (bonus between 0 and 10000000),
  title text not null default 'Treasure Hunter' check (char_length(title) <= 40)
);
create index if not exists arcade_scores_rank_idx on public.arcade_scores (score desc, created_at asc);
alter table public.arcade_scores enable row level security;
revoke all on public.arcade_scores from anon, authenticated;
grant all on public.arcade_scores to service_role;
notify pgrst, 'reload schema';
