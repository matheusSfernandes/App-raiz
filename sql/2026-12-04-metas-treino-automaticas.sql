-- Metas de treino automaticas (aplicado em 2026-12-04 pelo conector do Supabase). So acrescimo.
-- metric vazio = meta por etapas (como antes).
-- treinos: metric_target treinos feitos desde a criacao da meta.
-- semanas: metric_target semanas (segunda a domingo, desde a semana da criacao) com pelo menos metric_per_week treinos.
-- carga:   metric_target kg no exercicio metric_exercise (maior carga ja registrada).
alter table public.goals
  add column if not exists metric text null check (metric is null or metric in ('treinos','semanas','carga')),
  add column if not exists metric_target numeric null check (metric_target is null or (metric_target > 0 and metric_target <= 10000)),
  add column if not exists metric_per_week integer null check (metric_per_week is null or metric_per_week between 1 and 7),
  add column if not exists metric_exercise text null check (metric_exercise is null or char_length(metric_exercise) <= 120);
comment on column public.goals.metric is 'Meta de treino automatica: treinos (N treinos), semanas (N semanas com metric_per_week treinos) ou carga (metric_target kg em metric_exercise). Vazio = meta por etapas.';
