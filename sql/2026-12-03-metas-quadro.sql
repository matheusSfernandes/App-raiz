-- Etapa 8 (método Fluxo), passo 4: Metas em quadro
-- started_at marca quando a meta passou para "Em andamento".
-- Nulo = ainda não iniciada (a não ser que já tenha etapa feita). done_at continua marcando "Concluída".
alter table public.goals add column if not exists started_at timestamptz;
