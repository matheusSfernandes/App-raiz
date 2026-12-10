-- Estudos mais completos: matérias com cor e meta semanal. Aplicado em 10/12/2026.
-- study_sessions.subject_id liga a sessão à matéria; o texto em subject continua como cópia do nome.
create table if not exists public.study_subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null default '#C08A2E',
  weekly_goal_min integer check (weekly_goal_min is null or (weekly_goal_min > 0 and weekly_goal_min <= 3600)),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists study_subjects_user_idx on public.study_subjects(user_id);
alter table public.study_subjects enable row level security;
create policy study_subjects_own on public.study_subjects for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter table public.study_sessions add column if not exists subject_id uuid references public.study_subjects(id) on delete set null;

-- Anotação curta na sessão (o que viu, dúvidas), mostrada na revisão. Aplicado em 10/12/2026.
alter table public.study_sessions add column if not exists note text check (note is null or char_length(note) <= 500);
