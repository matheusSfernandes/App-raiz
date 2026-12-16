import DateInput from '../ui/DateInput';
import { PanelTabs } from '../TabBar';
import { useState, useMemo, useRef } from 'react';
import { useAppData } from '../../context/AppDataContext';
import { SAVE_FAILED, ACTION_FAILED } from '../../lib/must';
import { todayKey, formatKeyBR } from '../../lib/helpers';
import {
  brl, brlShort, moneyFit, catsFor, catOf, NO_CAT, currentMonth, shiftMonth, monthLabel, monthShort,
  monthTotals, monthSpending, spendingByCategory, billsForMonth, isInvoicePay,
} from '../../lib/finance';
import { invoicesOf, projection, splitInstallments, shiftDateKey, CARD_LIMITS } from '../../lib/cards';
import { InlineIcon, CardIcon, PlusIcon, TrashIcon, PencilIcon } from '../ui/Icons';
import { DraftNote, useFormError } from '../ui/FormHelp';
import { useDraft } from '../../lib/draft';
import { LIMITS, toNum, moneyProblem } from '../../lib/validate';

// Valor que se ajusta ao espaço (M3)
function Money({ v, className = '', compactFrom, noCents }) {
  const m = moneyFit(v, { compactFrom, noCents });
  return <div className={`${className} ${m.cls}`} title={m.full}>{m.text}</div>;
}

// ---------- Formulários ----------

function TxForm({ tx, defaultDate, onCancel }) {
  const { addTx, addTxs, updateTx, cards, user, showToast } = useAppData();
  const [desc, setDesc] = useState(tx?.description || '');
  const [amount, setAmount] = useState(tx ? String(tx.amount) : '');
  const [type, setType] = useState(tx?.type || 'out');
  const [category, setCategory] = useState(tx?.category || '');
  const [date, setDate] = useState(tx?.date_key || defaultDate || todayKey());
  const [cardId, setCardId] = useState(tx?.card_id || '');
  const [inst, setInst] = useState('1');
  const myCards = cards.filter(c => c.active || c.id === tx?.card_id);
  const n = tx ? 1 : Math.max(1, parseInt(inst, 10) || 1);

  const [saving, setSaving] = useState(false);
  const lock = useRef(false); // trava imediata: cliques no mesmo instante não passam
  const [tried, setTried] = useState(false);
  const amt = toNum(amount);
  const over = amt > LIMITS.money ? moneyProblem(amount) : '';
  const [missing, missingField] = !desc.trim() ? ['Escreva uma descrição, ex: Mercado.', 'desc']
    : moneyProblem(amount) ? [moneyProblem(amount), 'amount']
    : n > CARD_LIMITS.maxInstallments ? [`No máximo ${CARD_LIMITS.maxInstallments} parcelas.`, 'inst']
    : ['', ''];
  const badField = over ? 'amount' : missingField;
  const err = useFormError(over || (tried ? missing : ''), badField);
  const draft = useDraft(`${user.id}:movimentacao:${tx?.id || 'nova'}`, {
    desc: [desc, setDesc], amount: [amount, setAmount], type: [type, setType], category: [category, setCategory],
    date: [date, setDate], cardId: [cardId, setCardId], inst: [inst, setInst],
  }, { needs: tx ? undefined : ['desc', 'amount'], stamp: tx ? JSON.stringify([tx.description, tx.amount, tx.type, tx.category, tx.date_key, tx.card_id]) : '' });
  const cardField = type === 'out' && cardId ? cardId : null;

  async function handleSave() {
    if (lock.current) return;
    if (over || missing) { setTried(true); err.focus(badField); return; }
    lock.current = true;
    setSaving(true);
    const total = Math.round(amt * 100) / 100;
    const fields = { description: desc.trim(), amount: total, type, category: category || null, date_key: date || todayKey(), card_id: cardField };
    try {
      if (tx) await updateTx(tx.id, fields);
      else if (type === 'out' && n > 1) {
        const group = crypto.randomUUID();
        const start = date || todayKey();
        await addTxs(splitInstallments(total, n).map((a, i) => ({
          ...fields, description: `${desc.trim()} (${i + 1}/${n})`, amount: a, date_key: shiftDateKey(start, i),
          inst_group: group, inst_no: i + 1, inst_total: n,
        })));
      } else await addTx(fields);
    } catch { showToast(SAVE_FAILED, undefined, { urgent: true }); return; } finally { lock.current = false; setSaving(false); }
    draft.clear();
    onCancel();
  }

  return (
    <div className="add-form open">
      <DraftNote draft={draft} />
      <label className="field">
        <span>Descrição</span>
        <input type="text" {...err.at('desc')} value={desc} onChange={e => setDesc(e.target.value)} />
      </label>
      <div className="two">
        <label className="field">
          <span>Valor (R$)</span>
          <input type="number" inputMode="decimal" step="0.01" min="0" max={LIMITS.money} {...err.at('amount')} value={amount} onChange={e => setAmount(e.target.value)} />
        </label>
        <label className="field">
          <span>Tipo</span>
          <select value={type} onChange={e => { setType(e.target.value); setCategory(''); }}>
            <option value="out">Saída</option>
            <option value="in">Entrada</option>
          </select>
        </label>
      </div>
      <div className="two">
        <label className="field">
          <span>Categoria</span>
          <select value={category} onChange={e => setCategory(e.target.value)} aria-label="Categoria">
            <option value="">Categoria…</option>
            {catsFor(type).map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Data</span>
          <DateInput value={date} onChange={e => setDate(e.target.value)} aria-label="Data" />
        </label>
      </div>
      {type === 'out' && (
        <div className="two">
          <label className="field">
            <span>Pago com</span>
            <select value={cardId} onChange={e => setCardId(e.target.value)} aria-label="Pago com">
              <option value="">Pago na conta (Pix, débito, dinheiro)</option>
              {myCards.map(c => <option key={c.id} value={c.id}>Cartão {c.name}</option>)}
            </select>
          </label>
          {!tx && <label className="field">
            <span>Parcelas</span>
            <input type="number" inputMode="numeric" min="1" max={CARD_LIMITS.maxInstallments} step="1" {...err.at('inst')} value={inst} onChange={e => setInst(e.target.value)} aria-label="Número de parcelas" />
          </label>}
        </div>
      )}
      {!tx && type === 'out' && n > 1 && amt > 0 && (
        <div className="form-note">{n}x de {brl(splitInstallments(amt, n)[0])}. O valor acima é o total; as parcelas aparecem como previstas nos meses seguintes{cardId ? ', cada uma na fatura do mês' : ''}.</div>
      )}
      {err.hint}
      <div className="btn-row">
        <button className="btn ghost" onClick={() => { draft.clear(); onCancel(); }}>Cancelar</button>
        <button className="btn" onClick={handleSave} disabled={saving}>{saving ? 'Salvando…' : tx ? 'Salvar alterações' : 'Salvar'}</button>
      </div>
    </div>
  );
}

function BillForm({ bill, onCancel }) {
  const { saveFixedBill, user, showToast } = useAppData();
  const [desc, setDesc] = useState(bill?.description || '');
  const [amount, setAmount] = useState(bill ? String(bill.amount) : '');
  const [type, setType] = useState(bill?.type || 'out');
  const [category, setCategory] = useState(bill?.category || '');
  const [day, setDay] = useState(bill ? String(bill.day_of_month) : '');

  const [saving, setSaving] = useState(false);
  const lock = useRef(false); // trava imediata: cliques no mesmo instante não passam
  const [tried, setTried] = useState(false);
  const amt = toNum(amount);
  const d = parseInt(day, 10);
  const over = amt > LIMITS.money ? moneyProblem(amount) : '';
  const [missing, missingField] = !desc.trim() ? ['Dê um nome à conta, ex: Aluguel.', 'desc']
    : moneyProblem(amount) ? [moneyProblem(amount), 'amount']
    : !(d >= 1 && d <= 31) ? ['Informe o dia do mês, de 1 a 31.', 'day']
    : ['', ''];
  const badField = over ? 'amount' : missingField;
  const err = useFormError(over || (tried ? missing : ''), badField);
  const draft = useDraft(`${user.id}:conta-fixa:${bill?.id || 'nova'}`, {
    desc: [desc, setDesc], amount: [amount, setAmount], type: [type, setType], category: [category, setCategory], day: [day, setDay],
  }, { needs: bill ? undefined : ['desc', 'amount', 'day'], stamp: bill ? JSON.stringify([bill.description, bill.amount, bill.type, bill.category, bill.day_of_month]) : '' });

  async function handleSave() {
    if (lock.current) return;
    if (over || missing) { setTried(true); err.focus(badField); return; }
    lock.current = true;
    setSaving(true);
    try {
      await saveFixedBill(bill?.id, { description: desc.trim(), amount: Math.round(amt * 100) / 100, type, category: category || null, day_of_month: d });
    } catch { showToast(SAVE_FAILED, undefined, { urgent: true }); return; } finally { lock.current = false; setSaving(false); }
    draft.clear();
    onCancel();
  }

  return (
    <div className="add-form open">
      <DraftNote draft={draft} />
      <label className="field">
        <span>Nome</span>
        <input type="text" placeholder="Ex.: Aluguel, Internet, Salário" {...err.at('desc')} value={desc} onChange={e => setDesc(e.target.value)} />
      </label>
      <div className="two">
        <label className="field">
          <span>Valor (R$)</span>
          <input type="number" inputMode="decimal" step="0.01" min="0" max={LIMITS.money} {...err.at('amount')} value={amount} onChange={e => setAmount(e.target.value)} />
        </label>
        <label className="field">
          <span>Dia do mês</span>
          <input type="number" inputMode="numeric" min="1" max="31" {...err.at('day')} value={day} onChange={e => setDay(e.target.value)} />
        </label>
      </div>
      <div className="two">
        <label className="field">
          <span>Tipo</span>
          <select value={type} onChange={e => { setType(e.target.value); setCategory(''); }}>
            <option value="out">Conta a pagar</option>
            <option value="in">Receita fixa</option>
          </select>
        </label>
        <label className="field">
          <span>Categoria</span>
          <select value={category} onChange={e => setCategory(e.target.value)} aria-label="Categoria">
            <option value="">Categoria…</option>
            {catsFor(type).map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      </div>
      {err.hint}
      <div className="btn-row">
        <button className="btn ghost" onClick={() => { draft.clear(); onCancel(); }}>Cancelar</button>
        <button className="btn" onClick={handleSave} disabled={saving}>{saving ? 'Salvando…' : bill ? 'Salvar alterações' : 'Salvar conta'}</button>
      </div>
    </div>
  );
}

// ---------- Resumo ----------

function MonthStats({ month }) {
  const { transactions } = useAppData();
  const cur = monthTotals(transactions, month);
  const prev = monthTotals(transactions, shiftMonth(month, -1));
  let delta = null;
  if (prev.out > 0) {
    const pct = Math.round(((cur.out - prev.out) / prev.out) * 100);
    delta = { pct, up: pct > 0 };
  }
  return (
    <div className="fin-stats">
      <div className="fin-stat"><div className="l">Entradas</div><Money v={cur.inc} className="v in" compactFrom={1e5} /></div>
      <div className="fin-stat">
        <div className="l">Saídas</div><Money v={cur.out} className="v" compactFrom={1e5} />
        <div className="fin-scope">Sem compras no cartão</div>
        {delta && <div className={`fin-delta ${delta.up ? 'up' : 'down'}`}>{delta.pct > 0 ? '+' : ''}{delta.pct}% vs {monthShort(shiftMonth(month, -1))}</div>}
      </div>
      <div className="fin-stat"><div className="l">Saldo do mês</div><Money v={cur.net} className={`v ${cur.net < 0 ? 'neg' : ''}`} compactFrom={1e5} /></div>
    </div>
  );
}

function BudgetCard({ month }) {
  const { profile, transactions } = useAppData();
  const limit = Number(profile.budget_limit);
  if (!limit) return null;
  const spent = monthSpending(transactions, month);
  const pct = Math.min(100, Math.round((spent / limit) * 100));
  let barColor = 'var(--accent)', statusMsg = '';
  if (pct >= 100) { barColor = 'var(--danger)'; statusMsg = 'Passou do orçamento do mês.'; }
  else if (pct >= 80) { barColor = 'var(--warn)'; statusMsg = 'Perto do limite mensal.'; }
  return (
    <div className="budget-card">
      <div className="budget-top">
        <div className="budget-label">Orçamento do mês · {pct}%</div>
        <div className="budget-values">{brl(spent)} <span>/ {brl(limit)}</span></div>
      </div>
      <div className="budget-bar-track"><div className="budget-bar-fill" style={{ width: `${pct}%`, background: barColor }} /></div>
      {statusMsg && <div className="budget-alert">{statusMsg}</div>}
    </div>
  );
}

function CategoryChart({ month, onPick }) {
  const { transactions } = useAppData();
  const rows = spendingByCategory(transactions, month);
  if (!rows.length) return <div className="empty">Nenhum gasto por categoria neste mês.</div>;
  return (
    <div className="fin-card">
      {rows.map(r => (
        <button key={r.name} className="cat-row" onClick={() => onPick(r.name)} title={`${r.name}: ${brl(r.value)} (${Math.round(r.pct * 100)}% dos gastos). Selecione para ver as movimentações.`}>
          <div className="cat-top">
            <span className={`cat-name ${r.name === NO_CAT ? 'muted' : ''}`}>{r.name}</span>
            <span className="cat-val">{brl(r.value)} <span>{Math.round(r.pct * 100)}%</span></span>
          </div>
          <div className="cat-track"><div className="cat-fill" style={{ width: `${r.pct * 100}%` }} /></div>
        </button>
      ))}
    </div>
  );
}

// Saldo de cada um dos últimos 6 meses (até o mês escolhido): barra acima da linha = sobrou, abaixo = faltou
function MonthsChart({ month, onPick }) {
  const { transactions } = useAppData();
  const [hover, setHover] = useState(null);
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5));
  const data = months.map(m => ({ m, ...monthTotals(transactions, m) }));
  const posMax = Math.max(0, ...data.map(d => d.net));
  const negMax = Math.max(0, ...data.map(d => -d.net));
  const total = posMax + negMax || 1;
  const PLOT = 120; // px
  const posH = (PLOT * posMax) / total, negH = PLOT - posH;
  const shown = data.find(d => d.m === (hover || month));

  return (
    <div className="fin-card">
      <div className="mchart-info">
        <strong>{monthLabel(shown.m)}</strong>
        <span>Entradas {brl(shown.inc)} · Saídas {brl(shown.out)} · Saldo <b className={shown.net < 0 ? 'neg' : ''}>{brl(shown.net)}</b></span>
      </div>
      <div className="mchart" role="group" aria-label="Saldo dos últimos 6 meses" onMouseLeave={() => setHover(null)}>
        {data.map(d => {
          const sel = d.m === month;
          const h = d.net >= 0 ? (posMax ? (d.net / posMax) * posH : 0) : (negMax ? (-d.net / negMax) * negH : 0);
          const bar = h > 0 && <div className={`mchart-bar ${d.net < 0 ? 'neg' : ''} ${sel ? 'sel' : ''}`} style={{ height: Math.max(2, h) }}>
            {sel && <span className={`mchart-val ${d.net < 0 ? 'below' : ''}`}>{brlShort(d.net)}</span>}
          </div>;
          return (
            <button type="button" key={d.m} className="mchart-col" aria-pressed={sel} onMouseEnter={() => setHover(d.m)} onFocus={() => setHover(d.m)} onClick={() => onPick(d.m)}>
              <div aria-hidden="true" className="mchart-pos" style={{ height: posH }}>{d.net >= 0 && bar}</div>
              <div aria-hidden="true" className="mchart-neg" style={{ height: negH }}>{d.net < 0 && bar}</div>
              <div className={`mchart-lbl ${sel ? 'sel' : ''}`}>{monthShort(d.m)}</div>
              <span className="sr-only"> de {d.m.slice(0, 4)}, saldo {brl(d.net)}</span>
            </button>
          );
        })}
      </div>
      <details className="mchart-table">
        <summary>Ver em tabela</summary>
        <div className="table-scroll"><table>
          <thead><tr><th>Mês</th><th>Entradas</th><th>Saídas</th><th>Saldo</th></tr></thead>
          <tbody>{[...data].reverse().map(d => (
            <tr key={d.m}><td>{monthShort(d.m)}/{d.m.slice(2, 4)}</td><td>{brl(d.inc)}</td><td>{brl(d.out)}</td><td className={d.net < 0 ? 'neg' : ''}>{brl(d.net)}</td></tr>
          ))}</tbody>
        </table></div>
      </details>
    </div>
  );
}

// ---------- Contas fixas ----------

const STATUS_LABEL = { paid: 'Paga', late: 'Atrasada', pending: 'Pendente' };

function BillRow({ bill, month, onEdit }) {
  const { payFixedBill, deleteTx, deleteFixedBill } = useAppData();
  const [busy, setBusy] = useState(false);
  const isIn = bill.type === 'in';
  const label = bill.status === 'paid' ? (isIn ? 'Recebida' : 'Paga') : isIn ? 'A receber' : STATUS_LABEL[bill.status];
  const statusCls = isIn && bill.status === 'late' ? 'pending' : bill.status;

  async function toggle() {
    setBusy(true);
    if (bill.paidTx) await deleteTx(bill.paidTx.id, ACTION_FAILED);
    else await payFixedBill(bill, month === currentMonth() ? todayKey() : bill.due);
    setBusy(false);
  }

  return (
    <div className={`bill-row ${bill.status}`}>
      <button className={`check ${bill.status === 'paid' ? 'checked' : ''}`} disabled={busy} onClick={toggle} aria-label={bill.status === 'paid' ? 'Desmarcar' : (isIn ? 'Marcar como recebida' : 'Marcar como paga')}>
        {bill.status === 'paid' && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12l5 5L20 7" /></svg>}
      </button>
      <div className="bill-main">
        <div className="tx-desc">{bill.description}</div>
        <div className="tx-date">Dia {bill.day_of_month}{bill.category ? ` · ${bill.category}` : ''} · <span className={`bill-status ${statusCls}`}>{label}</span></div>
      </div>
      <div className={`tx-amt ${bill.type}`}>{isIn ? '+' : '−'} {brl(bill.amount)}</div>
      {onEdit && <>
        <button className="del-btn" aria-label="Editar" onClick={() => onEdit(bill)}><PencilIcon /></button>
        <button className="del-btn" aria-label="Apagar" onClick={() => { if (confirm(`Apagar a conta fixa "${bill.description}"? As movimentações já registradas continuam.`)) deleteFixedBill(bill.id); }}><TrashIcon /></button>
      </>}
    </div>
  );
}

function BillsSummary({ month, onOpen }) {
  const { fixedBills, transactions } = useAppData();
  const list = billsForMonth(fixedBills, transactions, month).filter(b => b.type === 'out');
  if (!list.length) return null;
  const paid = list.filter(b => b.status === 'paid').length;
  const open = list.filter(b => b.status !== 'paid');
  const due = open.reduce((s, b) => s + Number(b.amount), 0);
  return (
    <>
      <div className="section-title">Contas do mês <button className="link-btn" onClick={onOpen}>Ver todas</button></div>
      <div className="fin-card">
        <div className="bills-head">{paid} de {list.length} pagas{due > 0 && <> · <strong>{brl(due)}</strong> em aberto</>}</div>
        {open.slice(0, 4).map(b => <BillRow key={b.id} bill={b} month={month} />)}
        {!open.length && <div className="bills-done">Tudo pago neste mês.</div>}
      </div>
    </>
  );
}

function BillsTab({ month }) {
  const { fixedBills, transactions } = useAppData();
  const [editing, setEditing] = useState(null); // null | 'new' | bill
  const list = billsForMonth(fixedBills, transactions, month);
  const outs = list.filter(b => b.type === 'out'), ins = list.filter(b => b.type === 'in');
  const totalOut = outs.reduce((s, b) => s + Number(b.amount), 0);
  const totalIn = ins.reduce((s, b) => s + Number(b.amount), 0);
  const future = fixedBills.filter(b => b.active && b.start_month > month);

  return (
    <>
      <p className="fin-hint">Cadastre o que se repete todo mês. Ao marcar como paga, a conta vira uma movimentação do mês.</p>
      {editing ? <BillForm bill={editing === 'new' ? null : editing} onCancel={() => setEditing(null)} />
        : <button type="button" className="btn add-toggle" onClick={() => setEditing('new')}><PlusIcon />Nova conta fixa</button>}
      {list.length === 0 && !editing && <div className="empty" style={{ marginTop: 12 }}>Nenhuma conta fixa neste mês.</div>}
      {outs.length > 0 && <>
        <div className="section-title">A pagar <span className="section-sub">{brl(totalOut)}/mês</span></div>
        <div className="fin-card">{outs.map(b => <BillRow key={b.id} bill={b} month={month} onEdit={setEditing} />)}</div>
      </>}
      {ins.length > 0 && <>
        <div className="section-title">A receber <span className="section-sub">{brl(totalIn)}/mês</span></div>
        <div className="fin-card">{ins.map(b => <BillRow key={b.id} bill={b} month={month} onEdit={setEditing} />)}</div>
      </>}
      {future.length > 0 && <p className="fin-hint" style={{ marginTop: 10 }}>{future.length} conta(s) começam em meses seguintes.</p>}
    </>
  );
}

// ---------- Movimentações ----------

const TX_PAGE = 15;

function TxList({ month, catFilter, setCatFilter }) {
  const { transactions, deleteTx, cards } = useAppData();
  const [editing, setEditing] = useState(null);
  const [shown, setShown] = useState(TX_PAGE);
  const today = todayKey();
  const cardName = id => cards.find(c => c.id === id)?.name;
  const list = transactions.filter(t => t.date_key.slice(0, 7) === month && (!catFilter || catOf(t) === catFilter));
  return (
    <>
      {catFilter && (
        <div className="filter-pill">Categoria: <strong>{catFilter}</strong><button onClick={() => setCatFilter(null)} aria-label="Limpar filtro">×</button></div>
      )}
      {list.length === 0 ? (
        <div className="empty">Nenhuma movimentação {catFilter ? 'nesta categoria' : 'neste mês'}.</div>
      ) : (
        <div className="tx-list">{list.slice(0, shown).map(t => editing === t.id ? (
          <div key={t.id} style={{ padding: '10px 0' }}><TxForm tx={t} onCancel={() => setEditing(null)} /></div>
        ) : (
          <div className="tx-row" key={t.id}>
            <div style={{ minWidth: 0 }}>
              <div className="tx-desc">{t.description}</div>
              <div className="tx-date">
                {formatKeyBR(t.date_key)} · <span className={t.category ? '' : 'muted'}>{catOf(t)}</span>{t.fixed_id ? ' · conta fixa' : ''}
                {t.card_id && <span className="tx-chip card">Cartão {cardName(t.card_id) || ''}</span>}
                {isInvoicePay(t) && <span className="tx-chip pay">Pagamento de fatura</span>}
                {t.inst_total > 1 && <span className="tx-chip">{t.inst_no}/{t.inst_total}</span>}
                {t.date_key > today && !t.card_id && <span className="tx-chip future">Prevista</span>}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div className={`tx-amt ${t.type}`}>{t.type === 'in' ? '+' : '−'} {brl(t.amount)}</div>
              {!isInvoicePay(t) && <button className="del-btn" aria-label="Editar" onClick={() => setEditing(t.id)}><PencilIcon /></button>}
              <button className="del-btn" aria-label="Apagar" onClick={() => { if (confirm(isInvoicePay(t) ? 'Desfazer o pagamento dessa fatura? O valor volta para o saldo.' : t.inst_total > 1 ? 'Apagar só esta parcela?' : 'Apagar essa movimentação financeira?')) deleteTx(t.id); }}><TrashIcon /></button>
            </div>
          </div>
        ))}</div>
      )}
      {list.length > shown && <button type="button" className="btn ghost" style={{ marginTop: 10 }} onClick={() => setShown(n => n + TX_PAGE)}>Ver mais ({list.length - shown})</button>}
    </>
  );
}

// ---------- Cartões ----------

const INV_LABEL = { open: 'Aberta', closed: 'Fechada', late: 'Vencida', paid: 'Paga' };
const PAGE_INV = 3;

function CardForm({ card, onCancel }) {
  const { saveCard, user, showToast } = useAppData();
  const [name, setName] = useState(card?.name || '');
  const [closing, setClosing] = useState(card ? String(card.closing_day) : '');
  const [due, setDue] = useState(card ? String(card.due_day) : '');
  const [saving, setSaving] = useState(false);
  const [tried, setTried] = useState(false);
  const c = parseInt(closing, 10), d = parseInt(due, 10);
  const [missing, badField] = !name.trim() ? ['Dê um nome ao cartão, ex: Nubank.', 'name']
    : !(c >= 1 && c <= 31) ? ['Informe o dia do fechamento, de 1 a 31.', 'closing']
    : !(d >= 1 && d <= 31) ? ['Informe o dia do vencimento, de 1 a 31.', 'due'] : ['', ''];
  const err = useFormError(tried ? missing : '', badField);
  const draft = useDraft(`${user.id}:cartao:${card?.id || 'novo'}`, { name: [name, setName], closing: [closing, setClosing], due: [due, setDue] },
    { needs: card ? undefined : ['name', 'closing', 'due'], stamp: card ? JSON.stringify([card.name, card.closing_day, card.due_day]) : '' });
  async function save() {
    if (missing) { setTried(true); err.focus(badField); return; }
    setSaving(true);
    try { await saveCard(card?.id, { name: name.trim(), closing_day: c, due_day: d }); } catch { showToast(SAVE_FAILED, undefined, { urgent: true }); return; } finally { setSaving(false); }
    draft.clear();
    onCancel();
  }
  return (
    <div className="add-form open">
      <DraftNote draft={draft} />
      <label className="field">
        <span>Nome do cartão</span>
        <input type="text" maxLength={CARD_LIMITS.name} placeholder="Ex.: Nubank" {...err.at('name')} value={name} onChange={e => setName(e.target.value)} />
      </label>
      <div className="two">
        <label className="field">
          <span>Dia de fechamento</span>
          <input type="number" inputMode="numeric" min="1" max="31" {...err.at('closing')} value={closing} onChange={e => setClosing(e.target.value)} aria-label="Dia do fechamento" />
        </label>
        <label className="field">
          <span>Dia de vencimento</span>
          <input type="number" inputMode="numeric" min="1" max="31" {...err.at('due')} value={due} onChange={e => setDue(e.target.value)} aria-label="Dia do vencimento" />
        </label>
      </div>
      <div className="form-note">Compras feitas depois do dia de fechamento entram na fatura do mês seguinte.</div>
      {err.hint}
      <div className="btn-row">
        <button className="btn ghost" onClick={() => { draft.clear(); onCancel(); }}>Cancelar</button>
        <button className="btn" onClick={save} disabled={saving}>{saving ? 'Salvando…' : card ? 'Salvar alterações' : 'Salvar cartão'}</button>
      </div>
    </div>
  );
}

function InvoiceRow({ card, invoice }) {
  const { payInvoice, deleteTx, showToast } = useAppData();
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(6);
  const i = invoice;
  const canPay = i.status === 'closed' || i.status === 'late';
  async function pay() {
    if (!confirm(`Pagar a fatura de ${brl(i.total)} do cartão ${card.name}? O valor sai do saldo hoje.`)) return;
    setBusy(true);
    if (await payInvoice(card, i.inv, Math.round(i.total * 100) / 100, todayKey()) !== null) showToast('Fatura marcada como paga.');
    setBusy(false);
  }
  async function undo() {
    if (!confirm('Desfazer o pagamento dessa fatura? O valor volta para o saldo.')) return;
    setBusy(true);
    await deleteTx(i.paidTx.id, ACTION_FAILED);
    setBusy(false);
  }
  return (
    <div className={`inv-row ${i.status}`}>
      <div className="inv-top">
        <div>
          <div className="inv-title">Fatura de {monthLabel(i.inv)} <span className={`bill-status ${i.status === 'paid' ? 'paid' : i.status === 'late' ? 'late' : 'pending'}`}>{INV_LABEL[i.status]}</span></div>
          <div className="tx-date">
            {i.status === 'paid' ? `Paga em ${formatKeyBR(i.paidTx.date_key)}`
              : i.status === 'open' ? `Fecha em ${formatKeyBR(i.closes)} · vence em ${formatKeyBR(i.due)}`
              : `Vence em ${formatKeyBR(i.due)}`}
          </div>
        </div>
        <div className="inv-total">{brl(i.total)}</div>
      </div>
      <details className="inv-items">
        <summary>{i.items.length} {i.items.length === 1 ? 'compra' : 'compras'}</summary>
        {i.items.slice(0, shown).map(t => (
          <div className="inv-item" key={t.id}><span>{formatKeyBR(t.date_key)} · {t.description}</span><span>{brl(t.amount)}</span></div>
        ))}
        {i.items.length > shown && <button type="button" className="link-btn" onClick={() => setShown(n => n + 6)}>Ver mais ({i.items.length - shown})</button>}
      </details>
      {canPay && <button type="button" className="btn ghost" disabled={busy} onClick={pay}>Pagar fatura</button>}
      {i.status === 'paid' && <button type="button" className="btn ghost" disabled={busy} onClick={undo}>Desfazer pagamento</button>}
    </div>
  );
}

function CardBlock({ card, onEdit }) {
  const { transactions, removeCard, showToast } = useAppData();
  const [paidShown, setPaidShown] = useState(0);
  const all = invoicesOf(card, transactions);
  const pending = all.filter(i => i.status !== 'paid');
  const paid = all.filter(i => i.status === 'paid').reverse();
  const owed = pending.reduce((s, i) => s + i.total, 0);
  async function remove() {
    const used = transactions.some(t => t.card_id === card.id || t.pays_card === card.id);
    if (!confirm(used ? `O cartão ${card.name} tem compras. Ele será arquivado (some da lista e das opções), e as faturas continuam no histórico.` : `Apagar o cartão ${card.name}?`)) return;
    const r = await removeCard(card);
    if (r === null) return;
    showToast(r === 'archived' ? 'Cartão arquivado.' : 'Cartão apagado.');
  }
  return (
    <div className="card-block">
      <div className="card-head">
        <div style={{ minWidth: 0 }}>
          <div className="card-name"><InlineIcon><CardIcon /></InlineIcon> {card.name}</div>
          <div className="tx-date">Fecha dia {card.closing_day} · vence dia {card.due_day}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button className="del-btn" aria-label="Editar cartão" onClick={() => onEdit(card)}><PencilIcon /></button>
          <button className="del-btn" aria-label="Remover cartão" onClick={remove}><TrashIcon /></button>
        </div>
      </div>
      <div className="card-owed">A pagar nas faturas: <strong>{brl(owed)}</strong></div>
      {pending.length === 0 && <div className="bills-done">Nenhuma fatura em aberto.</div>}
      {pending.map(i => <InvoiceRow key={i.inv} card={card} invoice={i} />)}
      {paid.length > 0 && (
        <>
          <div className="card-sub">Faturas pagas</div>
          {paid.slice(0, paidShown || PAGE_INV).map(i => <InvoiceRow key={i.inv} card={card} invoice={i} />)}
          {paid.length > (paidShown || PAGE_INV) && <button type="button" className="btn ghost" onClick={() => setPaidShown((paidShown || PAGE_INV) + PAGE_INV)}>Ver mais ({paid.length - (paidShown || PAGE_INV)})</button>}
        </>
      )}
    </div>
  );
}

function CardsTab() {
  const { cards } = useAppData();
  const [editing, setEditing] = useState(null); // null | 'new' | card
  const active = cards.filter(c => c.active);
  return (
    <>
      {editing
        ? <CardForm key={editing === 'new' ? 'new' : editing.id} card={editing === 'new' ? null : editing} onCancel={() => setEditing(null)} />
        : <button type="button" className="btn add-toggle" onClick={() => setEditing('new')}><PlusIcon />Novo cartão</button>}
      {active.length === 0 && !editing && <div className="empty">Nenhum cartão ativo.</div>}
      {active.map(c => <CardBlock key={c.id} card={c} onEdit={setEditing} />)}
    </>
  );
}

// ---------- Tela ----------

export default function FinancasView({ startNew = false }) {
  const { transactions, fixedBills, cards } = useAppData();
  const [month, setMonth] = useState(currentMonth());
  const [tab, setTab] = useState('resumo');
  const [formOpen, setFormOpen] = useState(startNew);
  const [catFilter, setCatFilter] = useState(null);
  const proj = useMemo(() => projection({ transactions, bills: fixedBills, cards: cards.filter(c => c.active) }), [transactions, fixedBills, cards]);
  const balance = proj.balance;
  const isCurrent = month === currentMonth();
  const defaultDate = isCurrent ? todayKey() : `${month}-01`;

  function goMonth(m) { setMonth(m); setCatFilter(null); }

  return (
    <div className="view active">
      <div className="balance-summary">
        <div className="balance-hero"><div className="l">Saldo atual</div><Money v={balance} className={`v ${balance < 0 ? 'neg' : ''}`} /></div>
        <div className="fin-proj">
          <div className="fin-proj-top"><span>Projetado até o fim do mês</span><b className={proj.projected < 0 ? 'neg' : ''}>{brl(proj.projected)}</b></div>
          <div className="fin-proj-sub">A pagar {brl(proj.toPay)}{proj.invoices > 0 && <> (faturas {brl(proj.invoices)})</>} · A receber {brl(proj.toReceive)}</div>
        </div>
      </div>
      <div className="day-nav" style={{ marginTop: 16 }}>
        <button className="cal-arrow" onClick={() => goMonth(shiftMonth(month, -1))} aria-label="Mês anterior">‹</button>
        <div className="day-nav-label">{monthLabel(month)}{!isCurrent && <button className="day-nav-today" onClick={() => goMonth(currentMonth())}>Mês atual</button>}</div>
        <button className="cal-arrow" onClick={() => goMonth(shiftMonth(month, 1))} aria-label="Próximo mês">›</button>
      </div>

      <PanelTabs label="Finanças" value={tab} onChange={setTab}
        action={(tab === 'resumo' || tab === 'movs') && !formOpen && (
          <button type="button" className="btn add-toggle" onClick={() => setFormOpen(true)}><PlusIcon />Novo registro</button>
        )}
        options={[['resumo', 'Resumo'], ['movs', 'Movimentações'], ['fixas', 'Contas fixas'], ['cartoes', 'Cartões']]}>
      {(tab === 'resumo' || tab === 'movs') && formOpen && (
        <TxForm key={month} defaultDate={defaultDate} onCancel={() => setFormOpen(false)} />
      )}

      {tab === 'resumo' && <>
        <MonthStats month={month} />
        <BudgetCard month={month} />
        <BillsSummary month={month} onOpen={() => setTab('fixas')} />
        <div className="finance-charts">
          <div className="spending-categories">
            <div className="section-title">Gastos por categoria</div>
            <div className="fin-scope">Inclui compras no cartão</div>
            <CategoryChart month={month} onPick={c => { setCatFilter(c); setTab('movs'); }} />
          </div>
          <div className="spending-months">
            <div className="section-title">Últimos 6 meses</div>
            <MonthsChart month={month} onPick={goMonth} />
          </div>
        </div>
      </>}
      {tab === 'movs' && <><div style={{ height: 12 }} /><TxList month={month} catFilter={catFilter} setCatFilter={setCatFilter} /></>}
      {tab === 'fixas' && <BillsTab month={month} />}
      {tab === 'cartoes' && <CardsTab />}
      </PanelTabs>
    </div>
  );
}
