-- Diário: 3 coisas boas do dia e plano "se X, então Y" (ideia 2 da análise do Evolua Já). Aplicado em 09/12/2026.
alter table public.journal_entries
  add column if not exists good_1 text,
  add column if not exists good_2 text,
  add column if not exists good_3 text,
  add column if not exists plan_if text,
  add column if not exists plan_then text;
