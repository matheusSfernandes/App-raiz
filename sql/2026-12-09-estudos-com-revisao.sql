-- Estudos com revisão em 1, 7 e 30 dias (ideia 7 da análise do Evolua Já). Aplicado em 09/12/2026.
-- Cada sessão cria 3 tarefas (categoria Estudos) com notes = 'study:<id da sessão>:<1|7|30>'.
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  minutes integer not null check (minutes > 0 and minutes <= 600),
  date_key text not null,
  created_at timestamptz not null default now()
);
create index if not exists study_sessions_user_idx on public.study_sessions (user_id, date_key);
alter table public.study_sessions enable row level security;
create policy study_sessions_own on public.study_sessions for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
