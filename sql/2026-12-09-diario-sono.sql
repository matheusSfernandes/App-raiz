-- Diário: horário de dormir e de acordar (ideia 3 da análise do Evolua Já). Aplicado em 09/12/2026.
-- O registro vale para o dia em que a pessoa acordou.
alter table public.journal_entries
  add column if not exists sleep_bed text,
  add column if not exists sleep_wake text;
