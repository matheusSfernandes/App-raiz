-- Raiz: histórico leve da semana programada (Etapa 9)
-- Pode rodar de novo sem problema: só cria a coluna se não existir e só preenche quem ainda está vazio.

-- Lista curta: [{ "w": "AAAA-MM-DD" (segunda-feira), "d": dias com treino }].
-- Ganha uma linha só quando o número de dias programados muda; a mudança vale para a semana atual inteira
-- e as semanas que já terminaram não mudam.
alter table public.profiles add column if not exists workout_week_log jsonb not null default '[]'::jsonb;

-- Contas que já têm semana montada: a primeira linha vale desde a semana do primeiro treino
-- (ou desde esta semana, se ainda não houver treino), com os dias programados de hoje.
update public.profiles p
set workout_week_log = jsonb_build_array(jsonb_build_object(
  'w', to_char(date_trunc('week', coalesce(
         (select min(s.date_key::date) from public.workout_sessions s where s.user_id = p.id),
         current_date)), 'YYYY-MM-DD'),
  'd', sch.days))
from (
  select user_id, count(*) filter (where plan_id is not null) as days
  from public.workout_schedule group by user_id
) sch
where sch.user_id = p.id and sch.days > 0 and p.workout_week_log = '[]'::jsonb;
