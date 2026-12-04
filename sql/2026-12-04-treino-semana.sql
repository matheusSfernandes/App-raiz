-- Raiz: semana de treino flexível (Etapa 9, parte 1)
-- Pode rodar de novo sem problema: nada é apagado.

-- Treino programado para cada dia da semana (0 = domingo ... 6 = sábado).
-- plan_id vazio = descanso. Um registro por dia por pessoa.
create table if not exists public.workout_schedule (
  user_id uuid not null references auth.users(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  plan_id uuid references public.workout_plans(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (user_id, weekday)
);

alter table public.workout_schedule enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'workout_schedule' and policyname = 'workout_schedule_own') then
    create policy workout_schedule_own on public.workout_schedule
      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
end $$;

-- Treino que estava programado no dia em que o treino foi feito.
-- Se for diferente do feito, o dia aparece como "substituído".
alter table public.workout_sessions add column if not exists scheduled_plan_id uuid references public.workout_plans(id) on delete set null;
alter table public.workout_sessions add column if not exists scheduled_plan_name text;

-- Grupo muscular do exercício personalizado (para mostrar a figura do grupo)
alter table public.workout_plan_exercises add column if not exists muscle_group text;
