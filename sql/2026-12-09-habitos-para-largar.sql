-- Hábitos para largar (ideia 4 da análise do Evolua Já). Aplicado em 09/12/2026 (migração habitos_para_largar).
-- quit_habits: o que a pessoa quer largar (parar de vez ou reduzir com limite por dia).
-- quit_events: deslizes (kind slip, parar) e usos do dia (kind use, reduzir). Dias sem = hoje menos o último deslize.
-- Mesmo padrão de segurança das outras tabelas: RLS por user_id e ON DELETE CASCADE com auth.users.
create table if not exists public.quit_habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  mode text not null default 'stop' check (mode in ('stop','reduce')),
  daily_limit integer check (daily_limit is null or daily_limit >= 0),
  started_on text not null,
  best_days integer not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.quit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quit_id uuid not null references public.quit_habits(id) on delete cascade,
  date_key text not null,
  kind text not null check (kind in ('slip','use')),
  trigger_note text,
  created_at timestamptz not null default now()
);
create index if not exists quit_events_quit_idx on public.quit_events (quit_id, date_key);
create index if not exists quit_habits_user_idx on public.quit_habits (user_id);
create index if not exists quit_events_user_idx on public.quit_events (user_id);
alter table public.quit_habits enable row level security;
alter table public.quit_events enable row level security;
create policy quit_habits_own on public.quit_habits for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy quit_events_own on public.quit_events for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
