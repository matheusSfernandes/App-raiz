-- Raiz: treino no calendário (horário e duração por dia da semana)
-- Aplicado em 2026-12-07 pelo conector do Supabase. Pode rodar de novo: nada é apagado.

-- Horário ('HH:MM') do treino naquele dia. Vazio = usa o horário do treino (workout_plans.start_time).
alter table public.workout_schedule add column if not exists start_time text;
-- Duração em minutos (bloco no Seu dia e na Semana). Vazio = 60 minutos.
alter table public.workout_schedule add column if not exists duration_min smallint;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'workout_schedule_start_time_check') then
    alter table public.workout_schedule add constraint workout_schedule_start_time_check
      check (start_time is null or start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'workout_schedule_duration_check') then
    alter table public.workout_schedule add constraint workout_schedule_duration_check
      check (duration_min is null or duration_min between 10 and 300);
  end if;
end $$;
