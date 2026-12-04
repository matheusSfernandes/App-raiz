-- Etapa 9, Treino: faixa de repetições nos modelos (ex: "10 a 12")
-- Aplicado pelo conector do Supabase em 2026-12-03 (migração treino_target_reps_max)
alter table public.workout_plan_exercises add column if not exists target_reps_max int check (target_reps_max is null or target_reps_max between 1 and 1000);
comment on column public.workout_plan_exercises.target_reps_max is 'Fim da faixa de repetições (ex: 12 em "10 a 12"); nulo quando é um número só';
