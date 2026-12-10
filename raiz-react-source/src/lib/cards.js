// Cartão de crédito: fatura, parcelas e saldo projetado
import { dateToKey, todayKey } from './helpers';
import { shiftMonth, billsForMonth, cashBalance, isCardPurchase } from './finance';

const lastDay = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const clampKey = (ym, day) => `${ym}-${String(Math.min(day, lastDay(ym))).padStart(2, '0')}`;

export const CARD_LIMITS = { name: 30, maxInstallments: 24 };

// Mês (AAAA-MM) da fatura em que uma compra cai: depois do fechamento vai para a fatura seguinte
export function invoiceMonthOf(card, dateKey) {
  const ym = dateKey.slice(0, 7);
  return dateKey > clampKey(ym, card.closing_day) ? shiftMonth(ym, 1) : ym;
}
export const closingKey = (card, inv) => clampKey(inv, card.closing_day);
// Vencimento: se o dia de vencer é maior que o de fechar, vence no mesmo mês; senão, no seguinte
export const dueKey = (card, inv) => clampKey(card.due_day > card.closing_day ? inv : shiftMonth(inv, 1), card.due_day);

// Faturas de um cartão, da mais antiga para a mais nova.
// status: open (ainda recebe compras), closed (fechou, não venceu), late (venceu sem pagar), paid
export function invoicesOf(card, transactions, today = todayKey()) {
  const groups = {};
  transactions.forEach(t => {
    if (t.card_id !== card.id) return;
    const inv = invoiceMonthOf(card, t.date_key);
    (groups[inv] = groups[inv] || []).push(t);
  });
  const payments = transactions.filter(t => t.pays_card === card.id);
  return Object.keys(groups).sort().map(inv => {
    const items = groups[inv].sort((a, b) => b.date_key.localeCompare(a.date_key));
    const total = items.reduce((s, t) => s + Number(t.amount), 0);
    const closes = closingKey(card, inv), due = dueKey(card, inv);
    const paidTx = payments.find(p => p.pays_invoice === inv) || null;
    const status = paidTx ? 'paid' : today <= closes ? 'open' : due < today ? 'late' : 'closed';
    return { inv, items, total, closes, due, paidTx, status };
  });
}

// Divide o valor em n parcelas em centavos; a última absorve a diferença
export function splitInstallments(total, n) {
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / n);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? cents - base * (n - 1) : base) / 100);
}
export function shiftDateKey(key, months) {
  const ym = shiftMonth(key.slice(0, 7), months);
  return clampKey(ym, Number(key.slice(8, 10)));
}

// Saldo atual e projetado até o fim do mês corrente
export function projection({ transactions, bills, cards, today = todayKey() }) {
  const month = today.slice(0, 7);
  const monthEnd = `${month}-${String(lastDay(month)).padStart(2, '0')}`;
  const balance = cashBalance(transactions, today);
  let futureIn = 0, futureOut = 0, billIn = 0, billOut = 0, invoices = 0;
  transactions.forEach(t => {
    if (isCardPurchase(t) || t.date_key <= today || t.date_key > monthEnd) return;
    if (t.type === 'in') futureIn += Number(t.amount); else futureOut += Number(t.amount);
  });
  billsForMonth(bills, transactions, month).filter(b => b.status !== 'paid').forEach(b => {
    if (b.type === 'in') billIn += Number(b.amount); else billOut += Number(b.amount);
  });
  cards.forEach(c => invoicesOf(c, transactions, today).filter(i => i.status !== 'paid' && i.due <= monthEnd).forEach(i => { invoices += i.total; }));
  const toReceive = futureIn + billIn;
  const toPay = futureOut + billOut + invoices;
  return { balance, projected: balance + toReceive - toPay, toReceive, toPay, invoices };
}
