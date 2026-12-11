-- plore live demo: one classroom session, teams, quest completions and their photos.
-- Paste into the Supabase SQL editor of the plore project and run once. Safe to re-run.

create table if not exists public.demo_sessions (
  code text primary key,
  phase text not null default 'lobby' check (phase in ('lobby', 'teams', 'playing', 'ended')),
  duration_sec int not null default 900 check (duration_sec between 60 and 3600),
  started_at timestamptz,
  survey_url text,
  -- The flash quest the host dropped mid-round: { id, at }
  flash jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.demo_players (
  id uuid primary key default gen_random_uuid(),
  session_code text not null references public.demo_sessions (code) on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  team int,
  found boolean not null default false,
  joined_at timestamptz not null default now()
);

create table if not exists public.demo_teams (
  session_code text not null references public.demo_sessions (code) on delete cascade,
  idx int not null,
  name text not null check (char_length(name) between 1 and 28),
  primary key (session_code, idx)
);

create table if not exists public.demo_completions (
  id uuid primary key default gen_random_uuid(),
  session_code text not null references public.demo_sessions (code) on delete cascade,
  team int not null,
  quest_id text not null,
  player_id uuid references public.demo_players (id) on delete set null,
  caption text check (char_length(caption) <= 140),
  created_at timestamptz not null default now(),
  unique (session_code, team, quest_id)
);

-- Photos live apart from completions so the live lists stay small; clients fetch each photo once.
create table if not exists public.demo_photos (
  completion_id uuid primary key references public.demo_completions (id) on delete cascade,
  session_code text not null references public.demo_sessions (code) on delete cascade,
  data text not null check (char_length(data) < 700000)
);

create index if not exists demo_players_session on public.demo_players (session_code);
create index if not exists demo_completions_session on public.demo_completions (session_code);
create index if not exists demo_photos_session on public.demo_photos (session_code);

-- Completions only count while the round is running (20s grace for slow uploads).
create or replace function public.demo_round_open() returns trigger
language plpgsql as $$
declare
  s public.demo_sessions;
begin
  select * into s from public.demo_sessions where code = new.session_code;
  if s.phase <> 'playing' or s.started_at is null
     or now() > s.started_at + make_interval(secs => s.duration_sec + 20) then
    raise exception 'round_closed';
  end if;
  return new;
end $$;

drop trigger if exists demo_completions_open on public.demo_completions;
create trigger demo_completions_open before insert on public.demo_completions
  for each row execute function public.demo_round_open();

-- Class demo: anyone with the link can play, so the anon key gets full access to these tables only.
grant select, insert, update, delete on
  public.demo_sessions, public.demo_players, public.demo_teams, public.demo_completions, public.demo_photos
  to anon, authenticated;

alter table public.demo_sessions enable row level security;
alter table public.demo_players enable row level security;
alter table public.demo_teams enable row level security;
alter table public.demo_completions enable row level security;
alter table public.demo_photos enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['demo_sessions', 'demo_players', 'demo_teams', 'demo_completions', 'demo_photos'] loop
    execute format('drop policy if exists "demo open access" on public.%I', t);
    execute format('create policy "demo open access" on public.%I for all to anon, authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Live updates for everything except photos.
do $$
declare
  t text;
begin
  foreach t in array array['demo_sessions', 'demo_players', 'demo_teams', 'demo_completions'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
