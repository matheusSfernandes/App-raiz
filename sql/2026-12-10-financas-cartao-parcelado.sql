-- Finanças com cartão, fatura, parcelado e saldo projetado (ideia 8 do Evolua Já). Aplicado em 10/12/2026.
-- credit_cards: cartões (fechamento e vencimento). transactions ganha:
--   card_id (compra no cartão: entra na fatura, não sai do saldo até pagar a fatura),
--   pays_card + pays_invoice ('AAAA-MM' do fechamento) = pagamento de fatura,
--   inst_group / inst_no / inst_total = parcelas de uma mesma compra.
-- Sem "on delete" nas chaves de transactions: a exclusão da conta apaga tudo em cascata pelo user_id.
create table if not exists public.credit_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  closing_day int not null check (closing_day between 1 and 31),
  due_day int not null check (due_day between 1 and 31),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists credit_cards_user_idx on public.credit_cards(user_id);
alter table public.credit_cards enable row level security;
create policy credit_cards_own on public.credit_cards for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

alter table public.transactions add column if not exists card_id uuid references public.credit_cards(id);
alter table public.transactions add column if not exists pays_card uuid references public.credit_cards(id);
alter table public.transactions add column if not exists pays_invoice text;
alter table public.transactions add column if not exists inst_group uuid;
alter table public.transactions add column if not exists inst_no int;
alter table public.transactions add column if not exists inst_total int;
create index if not exists transactions_card_idx on public.transactions(card_id) where card_id is not null;
create index if not exists transactions_pays_idx on public.transactions(pays_card) where pays_card is not null;
