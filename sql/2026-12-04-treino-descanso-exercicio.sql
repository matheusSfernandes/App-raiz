-- Descanso por exercicio (aplicado em 2026-12-04 pelo conector do Supabase)
-- Cada exercicio do treino guarda o proprio tempo de descanso entre series.
-- Vazio = padrao (60 s ou o tempo escolhido antes no aparelho). So acrescimo.
alter table public.workout_plan_exercises
  add column if not exists rest_seconds integer null
  check (rest_seconds is null or (rest_seconds between 10 and 600));
comment on column public.workout_plan_exercises.rest_seconds is
  'Descanso entre series deste exercicio, em segundos. Vazio = padrao (60 s ou o escolhido no aparelho).';
