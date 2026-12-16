import DateInput from '../ui/DateInput';
import { PanelTabs } from '../TabBar';
import { isStudyMarker, cleanNotes } from '../../lib/study';
import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import TimeInput from '../ui/TimeInput';
import { useAppData } from '../../context/AppDataContext';
import { createLoader, useReloadOnSync } from '../../lib/copy';
import { must, SAVE_FAILED, DELETE_FAILED } from '../../lib/must';
import { DraftNote, useFormError } from '../ui/FormHelp';
import { useDraft } from '../../lib/draft';
import { sb } from '../../lib/supabaseClient';
import { CATEGORIES, DAY_LETTERS, DAY_NAMES, categorizeTask, todayKey, dateToKey } from '../../lib/helpers';
import { loadRecurring, materializeRecurring, describeRecurrence } from '../../lib/recurring';
import { PlusIcon, CheckIcon, FlagIcon, PencilIcon, TrashIcon, CalendarIcon, ListIcon, MoreIcon } from '../ui/Icons';
import { burstConfetti, playSuccessSound } from '../../lib/effects';
import { timeToMin } from '../../lib/validate';
import { HORIZONS, horizonOf, horizonLabel } from '../../lib/horizons';
import SemanaPanel from './SemanaPanel';

function formatDateLabel(dateKey) {
  const d = new Date(dateKey + 'T12:00:00');
  const today = todayKey();
  if (dateKey === today) return 'Hoje';
  const label = d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function TaskForm({ editing, defaultDate, defaultHorizon, noDateMode, onCancel, onSaved }) {
  const { saveTask, user, refreshTasks, showToast } = useAppData();
  const [repeat, setRepeat] = useState('none');
  const [repeatDays, setRepeatDays] = useState(() => [new Date((editing?.date_key || defaultDate || todayKey()) + 'T12:00:00').getDay()]);
  const [title, setTitle] = useState(editing?.title || '');
  const marker = isStudyMarker(editing?.notes) ? editing.notes : null; // ligação interna com Estudos: preservada ao salvar
  const [notes, setNotes] = useState(cleanNotes(editing?.notes));
  const [hasDate, setHasDate] = useState(editing ? !!editing.date_key : !noDateMode);
  const [date, setDate] = useState(editing?.date_key || defaultDate);
  const [start, setStart] = useState(editing?.start_time || '');
  const [end, setEnd] = useState(editing?.end_time || '');
  const [category, setCategory] = useState(editing?.category || 'Geral');
  const [priority, setPriority] = useState(editing?.priority || 'none');
  const [flagged, setFlagged] = useState(editing?.flagged || false);
  const [horizon, setHorizon] = useState(editing?.horizon || defaultHorizon || 'entrada');

  const [saving, setSaving] = useState(false);
  const lock = useRef(false); // trava imediata: cliques no mesmo instante não passam
  const [tried, setTried] = useState(false);
  const sMin = timeToMin(start), eMin = timeToMin(end);
  const over = hasDate && sMin !== null && eMin !== null && eMin <= sMin ? 'O fim precisa ser depois do início.' : '';
  const [missing, missingField] = !title.trim() ? ['Dê um título à tarefa.', 'title']
    : hasDate && !date ? ['Escolha a data.', 'date']
    : !editing && hasDate && repeat === 'weekly' && !repeatDays.length ? ['Marque pelo menos um dia da semana.', 'days']
    : ['', ''];
  const badField = over ? 'end' : missingField;
  const err = useFormError(over || (tried ? missing : ''), badField);
  const draft = useDraft(`${user.id}:tarefa:${editing?.id || 'nova'}`, {
    title: [title, setTitle], notes: [notes, setNotes], hasDate: [hasDate, setHasDate], date: [date, setDate], start: [start, setStart], end: [end, setEnd],
    category: [category, setCategory], priority: [priority, setPriority], flagged: [flagged, setFlagged], horizon: [horizon, setHorizon],
    repeat: [repeat, setRepeat], repeatDays: [repeatDays, setRepeatDays],
  }, { needs: editing ? undefined : ['title', 'notes'], stamp: editing ? JSON.stringify([editing.title, editing.notes, editing.date_key, editing.start_time, editing.end_time, editing.category, editing.priority, editing.flagged, editing.horizon]) : '' });

  async function handleSave() {
    if (lock.current) return;
    if (over || missing) { setTried(true); err.focus(badField); return; }
    lock.current = true;
    setSaving(true);
    const finalDate = hasDate ? date : null;
    try {
      if (!editing && hasDate && repeat !== 'none') {
        const d = new Date(date + 'T12:00:00');
        const { data: rule } = await must(sb.from('recurring_tasks').insert({
          user_id: user.id, title: title.trim(), notes: notes.trim() || null, category, priority,
          start_time: start, end_time: end, rule: repeat,
          days_of_week: repeat === 'weekly' ? repeatDays : null,
          day_of_month: repeat === 'monthly' ? d.getDate() : null,
          start_date: date,
        }).select().single());
        if (rule) await materializeRecurring(user.id, date < todayKey() ? todayKey() : date, [rule]);
        if (rule && date <= todayKey()) await refreshTasks(); // a de hoje aparece no Início
      } else {
        await saveTask(editing?.id || null, {
          title: title.trim(),
          notes: marker || notes.trim() || null,
          date_key: finalDate,
          start_time: hasDate ? start : '',
          end_time: hasDate ? end : '',
          category,
          priority,
          flagged,
          ...(hasDate ? {} : { horizon }),
        });
      }
    } catch { showToast(SAVE_FAILED, undefined, { urgent: true }); return; } finally { lock.current = false; setSaving(false); }
    draft.clear();
    onSaved(finalDate, horizon);
  }

  return (
    <div className="add-form open">
      <DraftNote draft={draft} />
      <label className="field">
        <span>Título</span>
        <input type="text" {...err.at('title')} value={title} onChange={e => setTitle(e.target.value)} />
      </label>
      {!marker && <label className="field">
        <span>Notas (opcional)</span>
        <input type="text" value={notes} onChange={e => setNotes(e.target.value)} />
      </label>}
      <label className="flag-check">
        <input type="checkbox" checked={hasDate} onChange={e => setHasDate(e.target.checked)} />
        <span>Tem data definida</span>
      </label>
      {!hasDate && (
        <>
          <label className="field">
            <span>Lista</span>
            <select value={horizon} onChange={e => setHorizon(e.target.value)}>
              {HORIZONS.map(h => <option key={h.key} value={h.key}>{h.label}</option>)}
            </select>
          </label>
        </>
      )}
      {hasDate && (
        <>
          <div className="two"><label className="field">
            <span>Data</span>
            <DateInput {...err.at('date')} value={date} onChange={e => setDate(e.target.value)} />
          </label></div>
          <div className="form-label">Início</div>
          <TimeInput value={start} onChange={setStart} label="Início" />
          <div className="form-label">Fim (opcional)</div>
          <TimeInput value={end} onChange={setEnd} label="Fim" fieldProps={err.at('end')} />
          {!editing && (
            <label className="field">
              <span>Repetição</span>
              <select value={repeat} onChange={e => setRepeat(e.target.value)}>
                <option value="none">Não repete</option>
                <option value="daily">Repete todo dia</option>
                <option value="weekly">Repete em dias da semana</option>
                <option value="monthly">Repete todo mês (dia {Number((date || todayKey()).slice(8, 10))})</option>
              </select>
            </label>
          )}
          {!editing && repeat === 'weekly' && (
            <div className="day-picker" role="group" aria-label="Dias da semana">
              {DAY_LETTERS.map((letter, i) => (
                <button type="button" key={i} {...(i === 0 ? err.mark('days') : {})} className={`day-chip ${repeatDays.includes(i) ? 'on' : ''}`}
                  aria-label={DAY_NAMES[i]} aria-pressed={repeatDays.includes(i)} title={DAY_NAMES[i]}
                  onClick={() => setRepeatDays(p => p.includes(i) ? p.filter(x => x !== i) : [...p, i])}>{letter}</button>
              ))}
            </div>
          )}
        </>
      )}
      <label className="field">
        <span>Área</span>
        <select value={category} onChange={e => setCategory(e.target.value)}>
          {CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="field">
        <span>Prioridade</span>
        <select value={priority} onChange={e => setPriority(e.target.value)}>
          <option value="none">Sem prioridade</option>
          <option value="alta">Prioridade alta</option>
          <option value="media">Prioridade média</option>
          <option value="baixa">Prioridade baixa</option>
        </select>
      </label>
      <label className="flag-check">
        <input type="checkbox" checked={flagged} onChange={e => setFlagged(e.target.checked)} />
        <span>Fixar esta tarefa</span>
      </label>
      {err.hint}
      <div className="btn-row">
        <button className="btn ghost" onClick={() => { draft.clear(); onCancel(); }}>Cancelar</button>
        <button className="btn" onClick={handleSave} disabled={saving}>{saving ? 'Salvando…' : 'Salvar'}</button>
      </div>
    </div>
  );
}

function SubtaskPanel({ task, subs, onChanged }) {
  const { user, showToast, attempt } = useAppData();
  const [newTitle, setNewTitle] = useState('');
  const [adding, setAdding] = useState(false);
  const addLock = useRef(false);

  async function handleAdd() {
    if (!newTitle.trim() || addLock.current) return;
    addLock.current = true;
    setAdding(true);
    try {
      await must(sb.from('subtasks').insert({ user_id: user.id, task_id: task.id, title: newTitle.trim(), done: false }));
      setNewTitle('');
    } catch { showToast(SAVE_FAILED, undefined, { urgent: true }); return; } finally { addLock.current = false; setAdding(false); }
    onChanged({ subsOf: task.id });
  }
  async function toggle(s) {
    if (await attempt(() => must(sb.from('subtasks').update({ done: !s.done }).eq('id', s.id))) === null) return;
    onChanged({ sub: { ...s, done: !s.done } });
  }
  async function remove(s) {
    if (!confirm(`Apagar a subtarefa "${s.title}"?`)) return;
    const { id } = s;
    if (await attempt(() => must(sb.from('subtasks').delete().eq('id', id)), DELETE_FAILED) === null) return;
    onChanged({ sub: { id, task_id: task.id }, removed: true });
  }

  return (
    <div className="subtask-panel">
      <div className="subtask-list">
        {subs.map(s => (
          <div key={s.id} className={`subtask-row ${s.done ? 'done' : ''}`}>
            <button className={`check small ${s.done ? 'checked' : ''}`} aria-label={`Concluir subtarefa: ${s.title}`} aria-pressed={s.done} onClick={() => toggle(s)}><CheckIcon /></button>
            <span className="subtask-title">{s.title}</span>
            <button className="del-btn" aria-label="Apagar subtarefa" onClick={() => remove(s)}><TrashIcon /></button>
          </div>
        ))}
        <div className="subtask-add">
          <label className="field">
            <span>Nova subtarefa</span>
            <input type="text" value={newTitle} enterKeyHint="done"
              onChange={e => setNewTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAdd()} />
          </label>
          <button type="button" className="subtask-save-btn" onClick={handleAdd} disabled={adding}>{adding ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </div>
    </div>
  );
}

function MovePanel({ task, allowLists, onToDate, onToList, onCancel }) {
  const [date, setDate] = useState(task.date_key || todayKey());
  const tomorrow = (() => { const d = new Date(todayKey() + 'T12:00:00'); d.setDate(d.getDate() + 1); return dateToKey(d); })();
  return (
    <div className="move-panel">
      <div className="move-quick">
        {task.date_key !== todayKey() && <button className="move-chip" onClick={() => onToDate(todayKey())}>Hoje</button>}
        {task.date_key !== tomorrow && <button className="move-chip" onClick={() => onToDate(tomorrow)}>Amanhã</button>}
        {allowLists && HORIZONS.filter(h => task.date_key || h.key !== horizonOf(task)).map(h => (
          <button key={h.key} className="move-chip" onClick={() => onToList(h.key)}>{h.label}</button>
        ))}
      </div>
      <div className="reschedule-row">
        <label className="field">
          <span>Outra data</span>
          <DateInput value={date} onChange={e => setDate(e.target.value)} aria-label="Outra data" />
        </label>
        <button className="subtask-save-btn" onClick={() => onToDate(date)}>Mover</button>
        <button className="del-btn" aria-label="Cancelar" onClick={onCancel}>×</button>
      </div>
    </div>
  );
}

async function stopRecurring(ruleId) {
  await must(sb.from('recurring_tasks').update({ active: false }).eq('id', ruleId));
  await must(sb.from('tasks').delete().eq('recurring_id', ruleId).eq('done', false).gt('date_key', todayKey()));
}

function TaskRow({ task, subs, rule, showReschedule, showListTag, onEdit, onChanged }) {
  const { toggleTask, deleteTask, rescheduleTask, saveTask, showToast, attempt } = useAppData();
  const [subOpen, setSubOpen] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const subsDone = subs.filter(s => s.done).length;

  async function handleToggle(evt) {
    const rect = evt.currentTarget.getBoundingClientRect();
    const willBeDone = await toggleTask(task);
    if (willBeDone === null) return;
    if (willBeDone) { burstConfetti(rect.x, rect.y); playSuccessSound(); }
    onChanged({ id: task.id, done: willBeDone });
  }
  async function handleReschedule(id, newDate) {
    if (await rescheduleTask(id, newDate) === null) return;
    setRescheduling(false);
    onChanged({ id, date_key: newDate });
  }
  async function handleToList(key) {
    const fields = { date_key: null, start_time: '', end_time: '', horizon: key };
    try { await saveTask(task.id, fields); } catch { showToast('Não consegui salvar. Tente de novo.', undefined, { urgent: true }); return; }
    setRescheduling(false);
    onChanged({ id: task.id, ...fields });
  }
  async function handleToggleFlag() {
    try { await saveTask(task.id, { flagged: !task.flagged }); } catch { showToast('Não consegui salvar. Tente de novo.', undefined, { urgent: true }); return; }
    onChanged({ id: task.id, flagged: !task.flagged });
  }

  return (
    <>
      <div className={`row ${task.done ? 'done' : ''}`}>
        <button className={`check ${task.done ? 'checked' : ''}`} aria-label={`Concluir tarefa: ${task.title}`} aria-pressed={task.done} onClick={handleToggle}><CheckIcon /></button>
        <div className="row-body">
          <div className="title">
            {task.flagged && <span className="flag-mark"><FlagIcon /></span>}
            {task.priority && task.priority !== 'none' && <span className={`prio-dot ${task.priority}`} />}
            {task.title}
          </div>
          <div className="meta">
            {task.date_key ? `${task.start_time || 'Sem horário'}${task.end_time ? ' - ' + task.end_time : ''}` : (showListTag ? horizonLabel(horizonOf(task)) : 'Sem data')}
            {` · ${task.category || 'Geral'}`}
            {subs.length ? ` · ${subsDone}/${subs.length} subtarefas` : ''}
            {rule ? ` · ↻ ${describeRecurrence(rule)}` : ''}
            {cleanNotes(task.notes) ? ` · ${cleanNotes(task.notes)}` : ''}
          </div>
        </div>
        <button className={`edit-btn ${menuOpen ? 'active' : ''}`} aria-label="Mais ações" onClick={() => setMenuOpen(o => !o)}><MoreIcon /></button>
      </div>
      {menuOpen && (
        <div className="row-menu">
          {!task.done && (showReschedule || !rule) && <button onClick={() => { setRescheduling(o => !o); setMenuOpen(false); }}><CalendarIcon />Mover</button>}
          <button className={task.flagged ? 'on' : ''} onClick={handleToggleFlag}><FlagIcon />{task.flagged ? 'Desafixar' : 'Fixar'}</button>
          <button onClick={() => { setSubOpen(o => !o); setMenuOpen(false); }}><ListIcon />Subtarefas</button>
          <button onClick={() => { setMenuOpen(false); onEdit(task); }}><PencilIcon />Editar</button>
          {rule ? (
            <>
              <button className="danger" onClick={async () => {
                if (!confirm(`Apagar "${task.title}" só neste dia? Ela continua se repetindo nos outros.`)) return;
                const skipped = await attempt(() => must(sb.from('recurring_tasks').update({ skip_dates: [...(rule.skip_dates || []), task.date_key] }).eq('id', rule.id)), DELETE_FAILED);
                if (skipped === null || await deleteTask(task.id) === null) return;
                onChanged();
              }}><TrashIcon />Apagar só esta</button>
              {rule.active && <button className="danger" onClick={async () => {
                if (!confirm(`Parar de repetir "${task.title}"? As próximas não serão mais criadas; as já feitas continuam no histórico.`)) return;
                if (await attempt(() => stopRecurring(rule.id)) !== null) onChanged();
              }}>↻ Parar de repetir</button>}
            </>
          ) : (
            <button className="danger" onClick={async () => { if (confirm(`Apagar "${task.title}"?`)) { if (await deleteTask(task.id) !== null) onChanged({ id: task.id, removed: true }); } }}><TrashIcon />Apagar</button>
          )}
        </div>
      )}
      {rescheduling && <MovePanel task={task} allowLists={!rule} onToDate={d => handleReschedule(task.id, d)} onToList={handleToList} onCancel={() => setRescheduling(false)} />}
      {subOpen && <SubtaskPanel task={task} subs={subs} onChanged={onChanged} />}
    </>
  );
}

export default function RotinaView({ startNew = false, onNavigate }) {
  const { user, attempt } = useAppData();
  const [noDateMode, setNoDateMode] = useState(false);
  const [horizon, setHorizon] = useState('entrada');
  const [recMode, setRecMode] = useState(false);
  const [weekMode, setWeekMode] = useState(false);
  const [rules, setRules] = useState([]);
  const rulesById = useMemo(() => Object.fromEntries(rules.map(r => [r.id, r])), [rules]);
  const [viewedDate, setViewedDate] = useState(todayKey());
  const [viewedTasks, setViewedTasks] = useState([]);
  const [subtasksByTask, setSubtasksByTask] = useState({});

  const [formOpen, setFormOpen] = useState(startNew);
  const [editing, setEditing] = useState(null);

  const [run] = useState(createLoader);
  const subtasksOf = useCallback(async (list, db) => {
    if (!list.length) return {};
    const { data: subsData } = await db.from('subtasks').select('*').eq('user_id', user.id).in('task_id', list.map(t => t.id)).order('created_at');
    const grouped = {};
    (subsData || []).forEach(s => { grouped[s.task_id] = grouped[s.task_id] || []; grouped[s.task_id].push(s); });
    return grouped;
  }, [user]);

  const show = useCallback(({ rules: ruleList, list, subs }) => {
    if (ruleList) setRules(ruleList);
    setViewedTasks(list);
    setSubtasksByTask(subs);
  }, []);

  const loadDay = useCallback((dateKey, copy = false) => run(async db => {
    const ruleList = await loadRecurring(user.id, db);
    if (db === sb) await materializeRecurring(user.id, dateKey, ruleList);
    const { data: tasksData } = await db.from('tasks').select('*').eq('user_id', user.id).eq('date_key', dateKey).order('start_time');
    const list = tasksData || [];
    return { rules: ruleList, list, subs: await subtasksOf(list, db) };
  }, show, { copy }), [user, subtasksOf, run, show]);

  const loadNoDate = useCallback((copy = false) => run(async db => {
    const { data: tasksData } = await db.from('tasks').select('*').eq('user_id', user.id).is('date_key', null).order('created_at', { ascending: false });
    const list = tasksData || [];
    return { list, subs: await subtasksOf(list, db) };
  }, show, { copy }), [user, subtasksOf, run, show]);

  useEffect(() => {
    if (weekMode) return;
    if (recMode) loadRecurring(user.id).then(setRules);
    else if (noDateMode) loadNoDate(true);
    else loadDay(viewedDate, true);
  }, [weekMode, recMode, noDateMode, viewedDate, loadDay, loadNoDate, user]);

  // B6: depois de uma ação na lista, ajusta só o item mexido em vez de recarregar o dia
  async function applyChange(change) {
    // sem detalhe, ou com uma leitura ainda a caminho (que traria o estado antigo): lê de novo
    if (!change || run.busy()) { refresh(); return; }
    if (change.sub) {
      const { sub, removed } = change;
      setSubtasksByTask(m => {
        const arr = m[sub.task_id] || [];
        return { ...m, [sub.task_id]: removed ? arr.filter(x => x.id !== sub.id) : arr.map(x => (x.id === sub.id ? sub : x)) };
      });
      return;
    }
    if (change.subsOf) {
      const { data } = await sb.from('subtasks').select('*').eq('user_id', user.id).eq('task_id', change.subsOf).order('created_at');
      setSubtasksByTask(m => ({ ...m, [change.subsOf]: data || [] }));
      return;
    }
    const { id, removed, ...fields } = change;
    const leaves = removed || ('date_key' in fields && (noDateMode ? fields.date_key !== null : fields.date_key !== viewedDate));
    setViewedTasks(list => (leaves ? list.filter(t => t.id !== id) : list.map(t => (t.id === id ? { ...t, ...fields } : t))));
  }

  function refresh() {
    if (recMode) { loadRecurring(user.id).then(setRules); return; }
    if (noDateMode) loadNoDate();
    else loadDay(viewedDate);
  }
  useReloadOnSync(() => { if (!weekMode) refresh(); });

  function changeDay(deltaDays) {
    const d = new Date(viewedDate + 'T12:00:00');
    d.setDate(d.getDate() + deltaDays);
    setViewedDate(dateToKey(d));
  }
  function goToday() { setNoDateMode(false); setViewedDate(todayKey()); }

  const isToday = !noDateMode && viewedDate === todayKey();
  const listCounts = useMemo(() => {
    const c = {}; HORIZONS.forEach(h => { c[h.key] = 0; });
    if (noDateMode) viewedTasks.forEach(t => { if (!t.done) c[horizonOf(t)] = (c[horizonOf(t)] || 0) + 1; });
    return c;
  }, [viewedTasks, noDateMode]);
  const shownTasks = useMemo(() => (noDateMode ? viewedTasks.filter(t => horizonOf(t) === horizon) : viewedTasks), [viewedTasks, noDateMode, horizon]);
  const nowHHMM = new Date().toTimeString().slice(0, 5);

  const groups = useMemo(() => {
    if (noDateMode) {
      const flagged = shownTasks.filter(t => t.flagged && !t.done);
      const pending = shownTasks.filter(t => !t.flagged && !t.done);
      const done = shownTasks.filter(t => t.done);
      return { flagged, pending, done, inprogress: [], overdue: [], upcoming: [] };
    }
    if (isToday) {
      const g = { inprogress: [], overdue: [], upcoming: [], done: [] };
      viewedTasks.forEach(t => g[categorizeTask(t, nowHHMM)].push(t));
      Object.keys(g).forEach(k => g[k].sort((a, b) => (a.start_time || '99:99').localeCompare(b.start_time || '99:99')));
      return g;
    }
    if (viewedDate < todayKey()) {
      return { overdue: viewedTasks.filter(t => !t.done), done: viewedTasks.filter(t => t.done), inprogress: [], upcoming: [] };
    }
    const pending = viewedTasks.filter(t => !t.done).sort((a, b) => (a.start_time || '99:99').localeCompare(b.start_time || '99:99'));
    return { upcoming: pending, done: viewedTasks.filter(t => t.done), inprogress: [], overdue: [] };
  }, [viewedTasks, shownTasks, isToday, viewedDate, nowHHMM, noDateMode]);

  const nextTask = isToday ? [...groups.inprogress, ...groups.upcoming][0] : null;

  const sections = noDateMode
    ? [
        { key: 'flagged', label: 'Fixadas' },
        { key: 'pending', label: 'Pendentes' },
        { key: 'done', label: 'Concluídas' },
      ]
    : isToday
    ? [
        { key: 'inprogress', label: 'Em andamento' },
        { key: 'overdue', label: 'Atrasadas' },
        { key: 'upcoming', label: 'Próximas' },
        { key: 'done', label: 'Concluídas' },
      ]
    : viewedDate < todayKey()
    ? [
        { key: 'overdue', label: 'Não realizadas' },
        { key: 'done', label: 'Concluídas' },
      ]
    : [
        { key: 'upcoming', label: 'Planejadas' },
        { key: 'done', label: 'Concluídas' },
      ];

  function openNew() { setEditing(null); setFormOpen(true); }
  function openEdit(task) { setEditing(task); setFormOpen(true); }
  function closeForm() { setFormOpen(false); setEditing(null); }
  function afterSave(savedDate, savedHorizon) {
    setFormOpen(false); setEditing(null); setRecMode(false); setWeekMode(false);
    if (savedDate === null) { setNoDateMode(true); setHorizon(savedHorizon || 'entrada'); loadNoDate(); }
    else { setNoDateMode(false); setViewedDate(savedDate); loadDay(savedDate); }
  }
  function chooseMode(m) {
    setFormOpen(false); setEditing(null);
    setRecMode(m === 'rec');
    setNoDateMode(m === 'nodate');
    setWeekMode(m === 'week');
  }
  const activeRules = rules.filter(r => r.active);

  return (
    <div className="view active">
      <div className="module-heading">
        <div className="section-title">Tarefas {!weekMode && <span className="count">{recMode ? `${activeRules.length} recorrentes` : shownTasks.length}</span>}</div>

        {!weekMode && !recMode && !formOpen && <button type="button" className="btn add-toggle" onClick={openNew}><PlusIcon />Nova tarefa</button>}
      </div>
      <PanelTabs label="Tarefas" value={weekMode ? 'week' : recMode ? 'rec' : noDateMode ? 'nodate' : 'date'} onChange={chooseMode}
        options={[['date', 'Por data'], ['week', 'Semana'], ['nodate', 'Listas'], ['rec', 'Recorrentes']]}>
      {weekMode ? <SemanaPanel onNavigate={onNavigate} /> : recMode ? (
        <>
          {activeRules.length > 0 && <div className="notif-hint" style={{ marginBottom: 10 }}>Para adicionar outra, abra “Por data” e escolha a repetição em “Nova tarefa”.</div>}
          {activeRules.length === 0 ? (
            <div className="empty">Defina a repetição em “Por data” ao criar uma tarefa.</div>
          ) : activeRules.map(r => (
            <div className="row" key={r.id}>
              <div className="row-body">
                <div className="title">
                  {r.priority && r.priority !== 'none' && <span className={`prio-dot ${r.priority}`} />}
                  {r.title}
                </div>
                <div className="meta">↻ {describeRecurrence(r)}{r.start_time ? ` · ${r.start_time}${r.end_time ? ' - ' + r.end_time : ''}` : ''} · {r.category || 'Geral'} · desde {new Date(r.start_date + 'T12:00:00').toLocaleDateString('pt-BR')}</div>
              </div>
              <button className="del-btn" aria-label="Parar de repetir" onClick={async () => {
                if (!confirm(`Parar de repetir "${r.title}"? As próximas não serão mais criadas; as já feitas continuam no histórico.`)) return;
                if (await attempt(() => stopRecurring(r.id)) !== null) refresh();
              }}><TrashIcon /></button>
            </div>
          ))}
        </>
      ) : (
      <>
      {!noDateMode && (
        <div className="day-nav">
          <button className="cal-arrow" aria-label="Dia anterior" onClick={() => changeDay(-1)}>‹</button>
          <div className="day-nav-label">
            {formatDateLabel(viewedDate)}
            {!isToday && <button className="day-nav-today" onClick={goToday}>Hoje</button>}
          </div>
          <button className="cal-arrow" aria-label="Próximo dia" onClick={() => changeDay(1)}>›</button>
        </div>
      )}

      {noDateMode && (
        <>
          <div className="list-chips" role="group" aria-label="Filtrar por lista">
            {HORIZONS.map(h => (
              <button key={h.key} aria-pressed={horizon === h.key}
                className={`list-chip ${horizon === h.key ? 'on' : ''}`} onClick={() => { setHorizon(h.key); setFormOpen(false); }}>
                {h.label}{listCounts[h.key] ? <span className="list-chip-count">{listCounts[h.key]}</span> : null}
              </button>
            ))}
          </div>
          <div className="notif-hint" style={{ marginBottom: 10 }}>{HORIZONS.find(h => h.key === horizon).hint}</div>
        </>
      )}

      {isToday && nextTask && (
        <div className="next-task-card">
          <div className="next-task-label">Próxima tarefa</div>
          <div className="next-task-title">{nextTask.title}</div>
          <div className="next-task-meta">{nextTask.start_time || 'Sem horário'}{nextTask.end_time ? ` - ${nextTask.end_time}` : ''}</div>
        </div>
      )}

      {formOpen && <TaskForm editing={editing} defaultDate={viewedDate} defaultHorizon={horizon} noDateMode={noDateMode} onCancel={closeForm} onSaved={afterSave} />}

      {shownTasks.length === 0 ? (
        <div className="empty">{noDateMode ? `Nenhuma tarefa na lista “${horizonLabel(horizon)}”.` : 'Nenhuma tarefa para este dia.'}</div>
      ) : (
        sections.filter(s => groups[s.key] && groups[s.key].length).map(s => (
          <div className="routine-group" key={s.key}>
            <div className={`routine-group-header ${s.key === 'pending' ? 'neutral' : s.key}`}>{s.label}</div>
            <div className="routine-group-body">
              {groups[s.key].map(t => (
                <TaskRow key={t.id} task={t} subs={subtasksByTask[t.id] || []} rule={t.recurring_id ? rulesById[t.recurring_id] : null}
                  showReschedule={!noDateMode && !isToday} showListTag={noDateMode} onEdit={openEdit} onChanged={applyChange} />
              ))}
            </div>
          </div>
        ))
      )}
      </>
      )}
      </PanelTabs>
    </div>
  );
}
