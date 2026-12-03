-- Etapa 8 (método Fluxo), passo 1: lista de horizonte para tarefas sem data
-- entrada = caixa de entrada (padrão), semana = esta semana, mes = este mês, nao_urgente = não urgente
-- Só tem sentido quando date_key é nulo; tarefas com data ignoram a coluna.
alter table public.tasks add column if not exists horizon text not null default 'entrada';
alter table public.tasks drop constraint if exists tasks_horizon_check;
alter table public.tasks add constraint tasks_horizon_check
  check (horizon in ('entrada', 'semana', 'mes', 'nao_urgente'));
