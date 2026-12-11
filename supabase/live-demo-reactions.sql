-- plore live demo, part 3: emoji reactions on approved photos.
-- Run after live-demo.sql and live-demo-referee.sql. Safe to re-run.

create table if not exists public.demo_reactions (
  id uuid primary key default gen_random_uuid(),
  session_code text not null references public.demo_sessions (code) on delete cascade,
  completion_id uuid not null references public.demo_completions (id) on delete cascade,
  player_id uuid not null references public.demo_players (id) on delete cascade,
  emoji text not null check (emoji in ('🔥', '😂', '😍', '👏', '🤯')),
  created_at timestamptz not null default now(),
  -- One of each emoji per person per photo; tapping again takes it back.
  unique (completion_id, player_id, emoji)
);
create index if not exists demo_reactions_session on public.demo_reactions (session_code);

-- Class demo: open access, same as the other demo tables.
grant select, insert, update, delete on public.demo_reactions to anon, authenticated, service_role;
alter table public.demo_reactions enable row level security;
drop policy if exists "demo open access" on public.demo_reactions;
create policy "demo open access" on public.demo_reactions for all to anon, authenticated using (true) with check (true);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'demo_reactions'
  ) then
    alter publication supabase_realtime add table public.demo_reactions;
  end if;
end $$;
