-- plore live demo, part 2: the photo referee (Wizard-of-Oz: Claude or the presenter reviews each photo live).
-- Run after live-demo.sql. Safe to re-run.
-- Phones post photos as 'pending'; they count for XP only after the referee approves them.

alter table public.demo_completions
  add column if not exists ai_status text,
  add column if not exists ai_reason text;
alter table public.demo_completions drop constraint if exists demo_completions_ai_status_check;
alter table public.demo_completions
  add constraint demo_completions_ai_status_check check (ai_status in ('pending', 'approved', 'unchecked'));

-- Every new post starts in the referee queue, whatever the phone sent.
create or replace function public.demo_completion_pending() returns trigger
language plpgsql as $$
begin
  new.ai_status := 'pending';
  new.ai_reason := null;
  return new;
end $$;

drop trigger if exists demo_completions_pending on public.demo_completions;
create trigger demo_completions_pending before insert on public.demo_completions
  for each row execute function public.demo_completion_pending();

-- Every verdict, pass or fail. Good evidence for the evaluation write-up.
create table if not exists public.demo_attempts (
  id uuid primary key default gen_random_uuid(),
  session_code text not null references public.demo_sessions (code) on delete cascade,
  team int not null,
  quest_id text not null,
  player_id uuid references public.demo_players (id) on delete set null,
  approved boolean not null,
  reason text,
  created_at timestamptz not null default now()
);
create index if not exists demo_attempts_session on public.demo_attempts (session_code);

-- Class demo: open access, same as the other demo tables.
grant select, insert, update, delete on
  public.demo_completions, public.demo_photos, public.demo_attempts
  to anon, authenticated;
alter table public.demo_attempts enable row level security;
drop policy if exists "demo read" on public.demo_attempts;
drop policy if exists "demo open access" on public.demo_attempts;
create policy "demo open access" on public.demo_attempts for all to anon, authenticated using (true) with check (true);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'demo_attempts'
  ) then
    alter publication supabase_realtime add table public.demo_attempts;
  end if;
end $$;

-- Rejected photos are kept on their verdict for the recap's blooper reel.
alter table public.demo_attempts add column if not exists photo text;
