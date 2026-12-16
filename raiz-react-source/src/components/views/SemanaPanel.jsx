// Tela Semana (método Fluxo): próximos 7 dias e, embaixo, as listas.
// Tocar numa tarefa abre "Mover para": um dia da semana ou uma lista.
// Eventos do Google Agenda aparecem no topo de cada dia (só leitura).
// O treino programado de cada dia aparece como compromisso na cor do treino (marca sozinho ao concluir no Treino).
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAppData } from '../../context/AppDataContext';
import { sb } from '../../lib/supabaseClient';
import { createLoader, useReloadOnSync } from '../../lib/copy';
import { todayKey, dateToKey } from '../../lib/helpers';
import { loadRecurring, materializeRecurring } from '../../lib/recurring';
import { HORIZONS, horizonOf } from '../../lib/horizons';
import { CheckIcon, CalendarIcon, DumbbellIcon } from '../ui/Icons';
import { loadEvents, eventsForDay, CAL_EVENT } from '../../lib/calendar';
import { burstConfetti, playSuccessSound } from '../../lib/effects';
import { useWorkoutRange, workoutForDay } from '../../lib/workoutDay';

const WEEKDAY = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function addDays(key, n) {
  const d = new Date(key + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return dateToKey(d);
}
function dayLabel(key) {
  const t = todayKey();
  if (key === t) return 'Hoje';
  if (key === addDays(t, 1)) return 'Amanhã';
  const d = new Date(key + 'T12:00:00');
  return `${WEEKDAY[d.getDay()]} ${d.getDate()}`;
}
function rangeLabel(a, b) {
  const da = new Date(a + 'T12:00:00'), db = new Date(b + 'T12:00:00');
  const m = (d) => d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
  return da.getMonth() === db.getMonth()
    ? `${da.getDate()} a ${db.getDate()} de ${m(db)}`
    : `${da.getDate()} de ${m(da)} a ${db.getDate()} de ${m(db)}`;
}

function QuickAdd({ destination, onAdd }) {
  const [text, setText] = useState('');
  const lock = useRef(false);
  async function submit() {
    const title = text.trim();
    if (!title || lock.current) return;
    lock.current = true;
    try { if ((await onAdd(title)) !== false) setText(''); } finally { lock.current = false; }
  }
  return (
    <label className="field">
      <span>Nova tarefa</span>
      <input className="week-add" type="text" aria-label={`Nova tarefa para ${destination}`} value={text}
        onChange={e => setText(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && submit()} onBlur={submit} />
    </label>
  );
}

export default function SemanaPanel({ onNavigate }) {
  const { user, toggleTask, rescheduleTask, saveTask, refreshTasks, showToast } = useAppData();
  const [start, setStart] = useState(todayKey());
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(start, i)), [start]);
  const [dated, setDated] = useState([]);
  const [undated, setUndated] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState([]);

  const [run] = useState(createLoader);
  const load = useCallback(copy => {
    setLoading(true);
    return run(async db => {
      if (db === sb) {
        const rules = await loadRecurring(user.id);
        await Promise.all(days.map(d => materializeRecurring(user.id, d, rules)));
      }
      return Promise.all([
        db.from('tasks').select('*').eq('user_id', user.id).gte('date_key', days[0]).lte('date_key', days[6]).order('start_time'),
        db.from('tasks').select('*').eq('user_id', user.id).is('date_key', null).eq('done', false).order('created_at'),
      ]);
    }, ([a, b]) => {
      setDated(a.data || []);
      setUndated(b.data || []);
      setLoading(false);
    }, { copy });
  }, [user, days, run]);
  // Mudou algo enquanto o servidor ainda respondia: lê de novo, para a resposta antiga não desfazer na tela
  const settle = () => { if (run.busy()) load(false); };

  useEffect(() => { load(true); }, [load]);
  useReloadOnSync(() => load(false));

  useEffect(() => {
    let alive = true;
    const loadEv = () => loadEvents(user.id, days[0], days[6]).then(list => { if (alive) setEvents(list); });
    loadEv();
    window.addEventListener(CAL_EVENT, loadEv);
    return () => { alive = false; window.removeEventListener(CAL_EVENT, loadEv); };
  }, [user, days]);
  const eventsByDay = useMemo(() => Object.fromEntries(days.map(d => [d, eventsForDay(events, d)])), [events, days]);
  const workoutData = useWorkoutRange(user.id, days[0], days[6]);
  const workoutByDay = useMemo(() => Object.fromEntries(days.map(d => [d, workoutForDay(workoutData, d)])), [workoutData, days]);

  const byDay = useMemo(() => {
    const m = Object.fromEntries(days.map(d => [d, []]));
    dated.forEach(t => { if (m[t.date_key]) m[t.date_key].push(t); });
    Object.values(m).forEach(list => list.sort((x, y) =>
      (x.done - y.done) || (x.start_time || '99:99').localeCompare(y.start_time || '99:99')));
    return m;
  }, [dated, days]);
  const byList = useMemo(() => {
    const m = Object.fromEntries(HORIZONS.map(h => [h.key, []]));
    undated.forEach(t => m[horizonOf(t)].push(t));
    return m;
  }, [undated]);

  const all = [...dated, ...undated];
  const sel = all.find(t => t.id === selected) || null;

  async function handleToggle(task, evt) {
    const rect = evt.currentTarget.getBoundingClientRect();
    const willBeDone = await toggleTask(task);
    if (willBeDone === null) return;
    if (willBeDone) { burstConfetti(rect.x, rect.y); playSuccessSound(); }
    setDated(list => list.map(t => (t.id === task.id ? { ...t, done: willBeDone } : t)));
    settle();
  }

  async function moveToDay(task, day) {
    setSelected(null);
    if (await rescheduleTask(task.id, day) === null) return;
    const moved = { ...task, date_key: day };
    setUndated(list => list.filter(t => t.id !== task.id));
    setDated(list => (days.includes(day)
      ? [...list.filter(t => t.id !== task.id), moved]
      : list.filter(t => t.id !== task.id)));
    settle();
  }
  async function moveToList(task, key) {
    setSelected(null);
    const fields = { date_key: null, start_time: '', end_time: '', horizon: key };
    try { await saveTask(task.id, fields); } catch { showToast('Não consegui salvar. Tente de novo.', undefined, { urgent: true }); return; }
    setDated(list => list.filter(t => t.id !== task.id));
    setUndated(list => [...list.filter(t => t.id !== task.id), { ...task, ...fields }]);
    settle();
  }

  async function addTask(title, fields) {
    const { data } = await sb.from('tasks').insert({
      user_id: user.id, done: false, title, notes: null, category: 'Geral', priority: 'none', flagged: false,
      start_time: '', end_time: '', ...fields,
    }).select().single();
    if (!data) { showToast(`Não consegui salvar “${title}”. Tente de novo.`, undefined, { urgent: true }); return false; }
    if (data.date_key) {
      setDated(list => [...list, data]);
      if (data.date_key === todayKey()) await refreshTasks();
    } else {
      setUndated(list => [...list, data]);
    }
    settle();
  }

  function MoveBar({ task }) {
    return (
      <div className="move-quick week-move">
        <span className="week-move-label">Mover para</span>
        {days.filter(d => d !== task.date_key).map(d => (
          <button key={d} className="move-chip" onClick={() => moveToDay(task, d)}>{dayLabel(d)}</button>
        ))}
        {!task.recurring_id && HORIZONS.filter(h => task.date_key || h.key !== horizonOf(task)).map(h => (
          <button key={h.key} className="move-chip list" onClick={() => moveToList(task, h.key)}>{h.label}</button>
        ))}
        <button className="move-chip ghost" aria-label="Fechar" onClick={() => setSelected(null)}>×</button>
      </div>
    );
  }

  function TaskItem({ task, withCheck }) {
    const isSel = selected === task.id;
    return (
      <>
        <div className={`week-task ${task.done ? 'done' : ''} ${isSel ? 'sel' : ''}`}>
          {withCheck && (
            <button className={`check small ${task.done ? 'checked' : ''}`} aria-label={`Concluir tarefa: ${task.title}`} aria-pressed={task.done}
              onClick={e => handleToggle(task, e)}><CheckIcon /></button>
          )}
          <button className="week-task-title" disabled={task.done} onClick={() => setSelected(isSel ? null : task.id)}>
            {task.title}
            {task.start_time ? <span className="week-task-time">{task.start_time}</span> : null}
          </button>
        </div>
        {isSel && sel && <MoveBar task={sel} />}
      </>
    );
  }

  const isThisWeek = start === todayKey();

  return (
    <div className="week">
      <div className="day-nav">
        <button className="cal-arrow" aria-label="Semana anterior" onClick={() => { setSelected(null); setStart(addDays(start, -7)); }}>‹</button>
        <div className="day-nav-label">
          {rangeLabel(days[0], days[6])}
          {!isThisWeek && <button className="day-nav-today" onClick={() => { setSelected(null); setStart(todayKey()); }}>Hoje</button>}
        </div>
        <button className="cal-arrow" aria-label="Próxima semana" onClick={() => { setSelected(null); setStart(addDays(start, 7)); }}>›</button>
      </div>
      {all.some(task => !task.done) && <div className="notif-hint" style={{ marginBottom: 10 }}>Selecione uma tarefa pendente para movê-la para outro dia ou lista.</div>}

      <div className="week-grid">
        {days.map(d => {
          const list = byDay[d];
          const pending = list.filter(t => !t.done).length;
          return (
            <div key={d} className={`week-day ${d === todayKey() ? 'today' : ''}`}>
              <div className="week-day-head">
                <span>{dayLabel(d)}</span>
                {pending ? <span className="week-count">{pending}</span> : null}
              </div>
              {eventsByDay[d].allDay.map(ev => (
                <div key={`ev-${ev.id}`} className="week-event" title={ev.location || undefined}>
                  <CalendarIcon /><span className="week-event-title">{ev.title}</span><span className="week-task-time">Dia todo</span>
                </div>
              ))}
              {eventsByDay[d].timed.map(x => (
                <div key={`ev-${x.ev.id}`} className="week-event" title={x.ev.location || undefined}>
                  <CalendarIcon /><span className="week-event-title">{x.ev.title}</span><span className="week-task-time">{x.start}</span>
                </div>
              ))}
              {(() => {
                const w = workoutByDay[d];
                if (!w) return null;
                const state = w.done ? (w.substituted ? `Feito: ${w.doneNames}` : 'Feito') : d < todayKey() ? 'Passou sem treino' : '';
                return (
                  <button type="button" className={`week-workout ${w.done ? 'done' : ''} ${!w.done && d < todayKey() ? 'missed' : ''}`} style={{ '--pc': w.color }}
                    onClick={() => onNavigate?.('treino')} aria-label={`Treino ${w.name}${w.start ? ` às ${w.start}` : ''}${state ? `, ${state}` : ''}. Abrir Treino`}>
                    <span className={`day-tl-wkicon ${w.done ? 'checked' : ''}`} aria-hidden="true">{w.done ? <CheckIcon /> : <DumbbellIcon />}</span>
                    <span className="week-event-title"><span className="wk-cal-name">{w.name}{w.planned ? '' : ' (extra)'}</span>{state ? <span className="week-workout-state">{state}</span> : null}</span>
                    {w.start ? <span className="week-task-time">{w.start}</span> : null}
                  </button>
                );
              })()}
              {list.map(t => <TaskItem key={t.id} task={t} withCheck />)}
              {d >= todayKey() && <QuickAdd destination={dayLabel(d)} onAdd={title => addTask(title, { date_key: d })} />}
            </div>
          );
        })}
      </div>

      <div className="week-lists-title">Listas</div>
      <div className="week-grid lists">
        {HORIZONS.map(h => (
          <div key={h.key} className="week-day list">
            <div className="week-day-head">
              <span>{h.label}</span>
              {byList[h.key].length ? <span className="week-count">{byList[h.key].length}</span> : null}
            </div>
            {byList[h.key].map(t => <TaskItem key={t.id} task={t} />)}
            <QuickAdd destination={h.label} onAdd={title => addTask(title, { date_key: null, horizon: h.key })} />
          </div>
        ))}
      </div>
      {loading && !all.length && <div className="empty">Carregando…</div>}
    </div>
  );
}
