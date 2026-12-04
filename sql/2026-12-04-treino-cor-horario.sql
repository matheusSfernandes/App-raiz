-- Raiz: cor e horário de cada treino, lembrete de treino (Etapa 9, parte 5)
-- Pode rodar de novo sem problema: nada é apagado.

-- Cor do treino (chave da paleta do app: musgo, terracota, mostarda, petroleo, ameixa, pedra)
alter table public.workout_plans add column if not exists color text;
-- Horário do treino ('HH:MM'): o lembrete chega nesse horário nos dias em que o treino está programado
alter table public.workout_plans add column if not exists start_time text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'workout_plans_color_check') then
    alter table public.workout_plans add constraint workout_plans_color_check
      check (color is null or color in ('musgo', 'terracota', 'mostarda', 'petroleo', 'ameixa', 'pedra'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'workout_plans_start_time_check') then
    alter table public.workout_plans add constraint workout_plans_start_time_check
      check (start_time is null or start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
  end if;
end $$;

-- Lembrete de treino ligado por padrão (Perfil > Lembretes no celular)
alter table public.profiles add column if not exists notify_workouts boolean not null default true;
