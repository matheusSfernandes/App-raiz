import { PlusIcon } from './ui/Icons';
import { useEffect, useState, useCallback } from 'react';
import { useAppData } from '../context/AppDataContext';
import { DraftNote, useFormError } from './ui/FormHelp';
import { useDraft } from '../lib/draft';
import { sb } from '../lib/supabaseClient';
import { createLoader, useReloadOnSync } from '../lib/copy';
import { must, DELETE_FAILED } from '../lib/must';
import { todayKey } from '../lib/helpers';
import { quitStats, QUIT_LIMITS } from '../lib/quit';

const PAGE = 5;

function QuitForm({ onCancel, onSaved }) {
  const { user, showToast } = useAppData();
  const [name, setName] = useState('');
  const [mode, setMode] = useState('stop');
  const [limit, setLimit] = useState('3');
  const [saving, setSaving] = useState(false);

  const [tried, setTried] = useState(false);
  const err = useFormError(tried && !name.trim() ? 'Dê um nome para o que você quer largar.' : '', 'name');
  const draft = useDraft(`${user.id}:largar`, { name: [name, setName], mode: [mode, setMode], limit: [limit, setLimit] }, { needs: ['name'] });

  async function save() {
    const n = name.trim();
    if (!n) { setTried(true); err.focus('name'); return; }
    const lim = mode === 'reduce' ? Math.max(0, parseInt(limit, 10) || 0) : null;
    setSaving(true);
    const { error } = await sb.from('quit_habits').insert({ user_id: user.id, name: n, mode, daily_limit: lim, started_on: todayKey() });
    setSaving(false);
    if (error) { showToast('Não consegui salvar. Tente de novo.', undefined, { urgent: true }); return; }
    draft.clear();
    onSaved();
  }

  return (
    <div className="quit-form">
      <DraftNote draft={draft} />
      <label className="field">
        <span>Hábito a largar</span>
        <input type="text" maxLength={QUIT_LIMITS.name} placeholder="Ex.: refrigerante" {...err.at('name')} value={name} onChange={e => setName(e.target.value)} />
      </label>
      <div className="quit-modes" role="radiogroup" aria-label="Tipo">
        <button type="button" role="radio" aria-checked={mode === 'stop'} className={mode === 'stop' ? 'on' : ''} onClick={() => setMode('stop')}>Parar de vez</button>
        <button type="button" role="radio" aria-checked={mode === 'reduce'} className={mode === 'reduce' ? 'on' : ''} onClick={() => setMode('reduce')}>Reduzir</button>
      </div>
      {mode === 'reduce' && (
        <label className="quit-limit">Limite por dia
          <input type="number" min="0" max="99" inputMode="numeric" value={limit} onChange={e => setLimit(e.target.value)} />
        </label>
      )}
      <div className="quit-note">Serve para costumes do dia a dia. Dependência de álcool, drogas ou jogo precisa de acompanhamento profissional, e o app não substitui isso.</div>
      {err.hint}
      <div className="btn-row">
        <button type="button" className="btn ghost" onClick={() => { draft.clear(); onCancel(); }}>Cancelar</button>
        <button type="button" className="btn" disabled={saving} onClick={save}>Começar</button>
      </div>
    </div>
  );
}

function QuitCard({ habit, events, reload }) {
  const { user, showToast } = useAppData();
  const s = quitStats(habit, events);
  const [slipOpen, setSlipOpen] = useState(false);
  const [note, setNote] = useState('');
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);

  async function run(fn, msg) {
    setBusy(true);
    try { await fn(); await reload(); } catch { showToast(msg || 'Não consegui salvar. Tente de novo.', undefined, { urgent: true }); }
    setBusy(false);
  }

  const registerSlip = () => run(async () => {
    const today = todayKey();
    await must(sb.from('quit_habits').update({ best_days: Math.max(habit.best_days || 0, s.current) }).eq('id', habit.id));
    const { error } = await sb.from('quit_events').insert({ user_id: user.id, quit_id: habit.id, date_key: today, kind: 'slip', trigger_note: note.trim() || null });
    if (error) throw error;
    setSlipOpen(false); setNote('');
    showToast('Registrado. Recomeçar também é avançar.');
  });
  const addUse = () => run(async () => {
    const { error } = await sb.from('quit_events').insert({ user_id: user.id, quit_id: habit.id, date_key: todayKey(), kind: 'use' });
    if (error) throw error;
  });
  const undoUse = () => run(async () => {
    const mine = events.filter(e => e.quit_id === habit.id && e.kind === 'use' && e.date_key === todayKey())
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))[0];
    if (mine) await must(sb.from('quit_events').delete().eq('id', mine.id));
  });
  const remove = () => run(async () => { await must(sb.from('quit_habits').delete().eq('id', habit.id)); }, DELETE_FAILED);

  const reduce = s.mode === 'reduce';
  const over = reduce && s.usesToday > s.limit;

  return (
    <div className="quit-card">
      <div className="quit-top">
        <div className="quit-name">{habit.name}<span className="quit-tag">{reduce ? `limite ${s.limit} por dia` : 'parar de vez'}</span></div>
      </div>
      <div className="quit-main">
        <div className="quit-big">{s.current}</div>
        <div className="quit-big-l">{reduce ? (s.current === 1 ? 'dia dentro do limite' : 'dias dentro do limite') : (s.current === 1 ? 'dia sem' : 'dias sem')}
          {!reduce && <small>{s.sinceLabel}</small>}</div>
      </div>
      <div className="quit-chips">
        <span className="chip">Maior marca: {s.best} {s.best === 1 ? 'dia' : 'dias'}</span>
        <span className="chip">{reduce ? 'Dias acima do limite no mês' : 'Deslizes no mês'}: {s.monthSlips}</span>
        {reduce && <span className={`chip ${over ? 'quit-over' : ''}`}>Hoje: {s.usesToday} de {s.limit}</span>}
      </div>

      {reduce ? (
        <div className="btn-row">
          <button type="button" className="btn ghost" disabled={busy || !s.usesToday} onClick={undoUse}>Desfazer</button>
          <button type="button" className="btn" disabled={busy} onClick={addUse}>+1 hoje</button>
        </div>
      ) : slipOpen ? (
        <div className="quit-slip">
          <div className="quit-slip-msg">Tudo bem, acontece. A contagem recomeça hoje e a sua maior marca fica guardada.</div>
          <label className="field">
            <span>O que aconteceu? (opcional)</span>
            <input type="text" maxLength={QUIT_LIMITS.note} value={note} onChange={e => setNote(e.target.value)} />
          </label>
          <div className="btn-row">
            <button type="button" className="btn ghost" onClick={() => setSlipOpen(false)}>Cancelar</button>
            <button type="button" className="btn" disabled={busy} onClick={registerSlip}>Registrar e recomeçar</button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn ghost quit-slip-btn" onClick={() => setSlipOpen(true)}>Tive um deslize</button>
      )}

      <div className="quit-remove">
        {removing ? (
          <>Remover "{habit.name}" e o histórico? <button type="button" className="link-btn" onClick={remove}>Sim</button><button type="button" className="link-btn neutral" onClick={() => setRemoving(false)}>Não</button></>
        ) : <button type="button" className="link-btn" onClick={() => setRemoving(true)}>Remover</button>}
      </div>
    </div>
  );
}

// Seção "Para largar" da página de Hábitos
export default function QuitSection() {
  const { user } = useAppData();
  const [habits, setHabits] = useState(null);
  const [events, setEvents] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const [run] = useState(createLoader);
  const reload = useCallback(copy => run(db => Promise.all([
    db.from('quit_habits').select('*').eq('user_id', user.id).order('created_at'),
    db.from('quit_events').select('*').eq('user_id', user.id),
  ]), ([h, e]) => {
    setHabits(h.data || []);
    setEvents(e.data || []);
  }, { copy: copy === true }), [user, run]);
  useEffect(() => { reload(true); }, [reload]);
  useReloadOnSync(reload);

  if (!habits) return null;
  return (
    <div className="quit-section">
      <div className="create-heading">
        <div className="section-title">Para largar <span className="count">{habits.length}</span></div>
        {!formOpen && <button type="button" className="btn add-toggle ghost" onClick={() => setFormOpen(true)}><PlusIcon />Algo para largar</button>}
      </div>
      {formOpen && <QuitForm onCancel={() => setFormOpen(false)} onSaved={() => { setFormOpen(false); reload(); }} />}
      {habits.length === 0 && !formOpen && <div className="empty">Escolha o que quer reduzir ou deixar de fazer e acompanhe os dias de progresso.</div>}
      {habits.slice(0, shown).map(h => <QuitCard key={h.id} habit={h} events={events} reload={reload} />)}
      {habits.length > shown && <button className="btn ghost" style={{ marginTop: 8 }} onClick={() => setShown(n => n + PAGE)}>Ver mais ({habits.length - shown})</button>}
    </div>
  );
}
