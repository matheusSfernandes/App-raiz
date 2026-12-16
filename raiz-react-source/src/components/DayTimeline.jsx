// Seu dia (método Fluxo): faixa de horários com as tarefas de hoje que têm hora,
// linha vermelha do "agora" e, ao lado, as tarefas de hoje sem horário.
// Eventos do Google Agenda (link iCal) aparecem junto, com outro visual e sem caixa de marcar.
// O treino do dia aparece como bloco na cor do treino; marca sozinho ao concluir na aba Treino.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppData } from '../context/AppDataContext';
import { timeToMin } from '../lib/validate';
import { CheckIcon, FlagIcon, ChevronIcon, CalendarIcon, DumbbellIcon } from './ui/Icons';
import { burstConfetti, playSuccessSound } from '../lib/effects';
import { todayKey, todayHabits } from '../lib/helpers';
import { isNumeric } from '../lib/habits';
import { loadEvents, eventsForDay, CAL_EVENT } from '../lib/calendar';

const HOUR_PX = 44;
const PAD = 12; // folga em cima e embaixo para o rótulo 0h e o 24h não ficarem cortados
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
// Recolher e expandir o cartão: a escolha fica guardada no aparelho
const OPEN_KEY = 'raiz-seu-dia-aberto';
function readOpen() { try { return localStorage.getItem(OPEN_KEY) !== '0'; } catch { return true; } }
const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}h${String(m % 60).padStart(2, '0')}`;

export default function DayTimeline({ onNavigate, workout = null }) {
  const { tasks, tasksReady, toggleTask, toggleHabit, habits, user } = useAppData();
  const [events, setEvents] = useState([]);
  const dayKey = todayKey();
  const [now, setNow] = useState(nowMin);
  const [open, setOpen] = useState(readOpen);
  const scroller = useRef(null);

  function toggleOpen() {
    const v = !open;
    setOpen(v);
    try { localStorage.setItem(OPEN_KEY, v ? '1' : '0'); } catch { /* sem armazenamento */ }
  }

  useEffect(() => {
    const id = setInterval(() => setNow(nowMin()), 30000);
    return () => clearInterval(id);
  }, []);

  // eventos da agenda de hoje: ao abrir e quando a sincronização termina
  useEffect(() => {
    if (!user) return undefined;
    let alive = true;
    const load = () => loadEvents(user.id, dayKey, dayKey).then(list => { if (alive) setEvents(list); });
    load();
    window.addEventListener(CAL_EVENT, load);
    return () => { alive = false; window.removeEventListener(CAL_EVENT, load); };
  }, [user, dayKey]);
  const { allDay, timed: timedEvents } = useMemo(() => eventsForDay(events, dayKey), [events, dayKey]);

  // hábitos de hoje: com horário entram na faixa; sem horário, na lista ao lado
  const habitsToday = useMemo(() => todayHabits(habits || []), [habits]);
  const habitDone = h => (isNumeric(h) ? Number(h.progress_today || 0) >= Number(h.target) : h.last_done === dayKey);

  const { timed, untimed, untimedHabits, firstHour, lastHour } = useMemo(() => {
    const timedList = [], untimedList = [], untimedHabitList = [];
    habitsToday.forEach(h => {
      const s = timeToMin(h.time);
      if (s === null) { untimedHabitList.push(h); return; }
      timedList.push({ habit: h, s, e: s + 30 });
    });
    tasks.forEach(t => {
      const s = timeToMin(t.start_time);
      if (s === null) { untimedList.push(t); return; }
      let e = timeToMin(t.end_time);
      if (e === null || e <= s) e = s + 30;
      timedList.push({ task: t, s, e });
    });
    timedEvents.forEach(x => timedList.push({ event: x.ev, s: x.s, e: x.e, start: x.start, end: x.end }));
    if (workout && workout.s !== null) timedList.push({ workout, s: workout.s, e: workout.e });
    timedList.sort((a, b) => a.s - b.s || a.e - b.e);
    // Reserve na grade o espaço de toque, sem mudar os horários reais.
    const checkHeight = 44;
    const laneEnd = item => {
      const minHeight = item.task || item.habit ? checkHeight : 24;
      return Math.max(item.e, item.s + minHeight * 60 / HOUR_PX);
    };
    // tarefas que se sobrepõem dividem a largura em faixas
    const lanesEnd = [];
    let group = [];
    let groupEnd = -1;
    const flush = () => { const n = Math.max(1, ...group.map(g => g.lane + 1)); group.forEach(g => { g.lanes = n; }); group = []; };
    timedList.forEach(item => {
      if (item.s >= groupEnd && group.length) { flush(); lanesEnd.length = 0; }
      const visualEnd = laneEnd(item);
      let lane = lanesEnd.findIndex(end => end <= item.s);
      if (lane === -1) { lane = lanesEnd.length; lanesEnd.push(visualEnd); } else lanesEnd[lane] = visualEnd;
      item.lane = lane;
      group.push(item);
      groupEnd = Math.max(groupEnd, visualEnd);
    });
    if (group.length) flush();
    untimedList.sort((a, b) => (a.done - b.done) || (b.flagged - a.flagged));
    untimedHabitList.sort((a, b) => (habitDone(a) - habitDone(b)));
    // a faixa sempre mostra as 24 horas do dia
    return { timed: timedList, untimed: untimedList, untimedHabits: untimedHabitList, firstHour: 0, lastHour: 24 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, timedEvents, workout, habitsToday]);

  // começa mostrando a hora atual (uma hora antes dela)
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = Math.max(0, ((now - 60) / 60 - firstHour) * HOUR_PX + PAD);
    // só ao abrir: depois a pessoa rola à vontade
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstHour, open]);

  async function toggle(task, evt) {
    const rect = evt.currentTarget.getBoundingClientRect();
    const done = await toggleTask(task);
    if (done) { burstConfetti(rect.x, rect.y); playSuccessSound(); }
  }

  async function toggleHab(h, evt) {
    const rect = evt.currentTarget.getBoundingClientRect();
    const done = await toggleHabit(h.id);
    if (done) { burstConfetti(rect.x, rect.y); playSuccessSound(); }
  }
  const habitMeta = h => (isNumeric(h) ? `${Number(h.progress_today || 0)}/${Number(h.target)}${h.unit ? ` ${h.unit}` : ''}` : '');

  const hours = [];
  for (let h = firstHour; h < lastHour; h++) hours.push(h);
  const top = (m) => (m / 60 - firstHour) * HOUR_PX + PAD;
  const showNow = now >= firstHour * 60 && now < lastHour * 60;

  // Resumo mostrado com o cartão recolhido: feitas e a próxima com horário
  const doneCount = tasks.filter(t => t.done).length + habitsToday.filter(habitDone).length;
  const totalCount = tasks.length + habitsToday.length;
  const next = timed.find(i => (i.event || (i.workout ? !i.workout.done : i.habit ? !habitDone(i.habit) : !i.task.done)) && i.e > now);
  const nextTitle = next ? (next.workout ? `Treino ${next.workout.name}` : (next.event || next.habit || next.task).title || next.habit?.name) : '';
  const nextStart = next ? (next.event ? next.start : next.workout ? next.workout.start : next.habit ? next.habit.time : next.task.start_time) : '';
  const nextLabel = next ? ` · ${next.s <= now ? 'agora' : `às ${nextStart}`}: ${nextTitle}` : '';
  const summary = (!totalCount ? 'nada para hoje' : `${doneCount} de ${totalCount} feitas`) + nextLabel;

  return (
    <div className={`day-tl-card ${open ? '' : 'closed'}`}>
      <div className="day-tl-head">
        <button className="day-tl-toggle" onClick={toggleOpen} aria-expanded={open}
          aria-label={open ? 'Recolher Seu dia' : 'Expandir Seu dia'}>
          <span className="day-tl-chev"><ChevronIcon /></span>
          <span>Seu dia</span>
          {!open && <span className="day-tl-summary">{summary}</span>}
        </button>
        <button className="link-btn" onClick={() => onNavigate?.('rotina')}>Abrir tarefas</button>
      </div>
      {open && allDay.length > 0 && (
        <div className="day-tl-allday" aria-label="Eventos de dia inteiro">
          {allDay.map(ev => (
            <span key={ev.id} className="cal-chip" title={ev.location || undefined}><CalendarIcon />{ev.title}</span>
          ))}
        </div>
      )}
      {open && <div className="day-tl-body">
        <div className="day-tl-scroll" ref={scroller} aria-label="Agenda de hoje">
          <div className="day-tl-grid" style={{ height: (lastHour - firstHour) * HOUR_PX + PAD * 2, minWidth: 46 + 100 * Math.max(1, ...timed.map(item => item.lanes)) }}>
            {hours.map(h => (
              <div key={h} className="day-tl-hour" style={{ top: (h - firstHour) * HOUR_PX + PAD }}>
                {/* O marcador já identifica a hora quando ocupa este espaço na régua. */}
                {(!showNow || Math.abs(top(now) - top(h * 60)) > 18) && <span>{h}h</span>}
              </div>
            ))}
            {timed.map(({ task, event, habit, workout: w, s, e, lane, lanes, start, end }) => habit ? (
              <div key={`h-${habit.id}`} className={`day-tl-block habit ${habitDone(habit) ? 'done' : ''}`}
                style={{ top: top(s) + 1, height: Math.max(24, top(e) - top(s) - 2), left: `calc(42px + (100% - 46px) * ${lane / lanes})`, width: `calc((100% - 46px) / ${lanes} - 3px)` }}>
                {isNumeric(habit)
                  ? <button type="button" className="day-tl-habnum" aria-label="Abrir Hábitos" onClick={() => onNavigate?.('habitos')}>{habitMeta(habit)}</button>
                  : <button className={`check small ${habitDone(habit) ? 'checked' : ''}`} aria-label={habitDone(habit) ? 'Desmarcar hábito' : 'Concluir hábito'} onClick={ev => toggleHab(habit, ev)}><CheckIcon /></button>}
                <div className="day-tl-text">
                  <div className="day-tl-title">{habit.name}</div>
                  {top(e) - top(s) >= 38 && <div className="day-tl-time">{habit.time} · hábito</div>}
                </div>
              </div>
            ) : w ? (
              <button type="button" key="workout" className={`day-tl-block workout ${w.done ? 'done' : ''}`}
                onClick={() => onNavigate?.('treino')} aria-label={`Treino ${w.name}, ${w.start} a ${w.end}${w.done ? ', feito' : ''}. Abrir Treino`}
                style={{ '--pc': w.color, top: top(s) + 1, height: Math.max(24, top(e) - top(s) - 2), left: `calc(42px + (100% - 46px) * ${lane / lanes})`, width: `calc((100% - 46px) / ${lanes} - 3px)` }}>
                <span className={`day-tl-wkicon ${w.done ? 'checked' : ''}`} aria-hidden="true">{w.done ? <CheckIcon /> : <DumbbellIcon />}</span>
                <div className="day-tl-text">
                  <div className="day-tl-title">{w.name}</div>
                  {top(e) - top(s) >= 38 && <div className="day-tl-time">{w.start} - {w.end} · {w.done ? (w.substituted ? `feito: ${w.doneNames}` : 'feito') : 'treino'}</div>}
                </div>
              </button>
            ) : event ? (
              <div key={`ev-${event.id}`} className="day-tl-block event" title={event.location || undefined}
                style={{ top: top(s) + 1, height: Math.max(24, top(e) - top(s) - 2), left: `calc(42px + (100% - 46px) * ${lane / lanes})`, width: `calc((100% - 46px) / ${lanes} - 3px)` }}>
                <span className="day-tl-evicon"><CalendarIcon /></span>
                <div className="day-tl-text">
                  <div className="day-tl-title">{event.title}</div>
                  {top(e) - top(s) >= 38 && <div className="day-tl-time">{start} - {end}{event.location ? ` · ${event.location}` : ''}</div>}
                </div>
              </div>
            ) : (
              <div key={task.id} className={`day-tl-block ${task.done ? 'done' : ''} ${task.flagged ? 'flag' : ''}`}
                style={{ top: top(s) + 1, height: Math.max(24, top(e) - top(s) - 2), left: `calc(42px + (100% - 46px) * ${lane / lanes})`, width: `calc((100% - 46px) / ${lanes} - 3px)` }}>
                <button className={`check small ${task.done ? 'checked' : ''}`} aria-label={task.done ? 'Desmarcar' : 'Concluir'} onClick={ev => toggle(task, ev)}><CheckIcon /></button>
                <div className="day-tl-text">
                  <div className="day-tl-title">{task.flagged && <FlagIcon />}{task.title}</div>
                  {top(e) - top(s) >= 38 && <div className="day-tl-time">{task.start_time}{task.end_time ? ` - ${task.end_time}` : ''}</div>}
                </div>
              </div>
            ))}
            {showNow && (
              <div className="day-tl-now" style={{ top: top(now) }}><span>{fmt(now)}</span></div>
            )}
          </div>
        </div>
        <div className="day-tl-list" aria-label="Tarefas de hoje sem horário">
          <div className="day-tl-list-title">Sem horário</div>
          {workout && workout.s === null && (
            <button type="button" className={`day-tl-item day-tl-wkitem ${workout.done ? 'done' : ''}`} style={{ '--pc': workout.color }} onClick={() => onNavigate?.('treino')}>
              <span className={`day-tl-wkicon ${workout.done ? 'checked' : ''}`} aria-hidden="true">{workout.done ? <CheckIcon /> : <DumbbellIcon />}</span>
              <span className="day-tl-item-title">Treino: {workout.name}{workout.planned ? '' : ' (extra)'}</span>
            </button>
          )}
          {untimedHabits.map(h => (
            <div key={h.id} className={`day-tl-item habit ${habitDone(h) ? 'done' : ''}`}>
              {isNumeric(h)
                ? <button type="button" className="day-tl-habnum" aria-label="Abrir Hábitos" onClick={() => onNavigate?.('habitos')}>{habitMeta(h)}</button>
                : <button className={`check small ${habitDone(h) ? 'checked' : ''}`} aria-label={habitDone(h) ? 'Desmarcar hábito' : 'Concluir hábito'} onClick={ev => toggleHab(h, ev)}><CheckIcon /></button>}
              <span className="day-tl-item-title">{h.name} <span className="day-tl-tag">hábito</span></span>
            </div>
          ))}
          {untimed.length === 0 ? (workout && workout.s === null || untimedHabits.length ? null : 
            <div className="day-tl-empty">{!tasksReady ? 'Carregando tarefas…' : tasks.length ? 'Todas as tarefas de hoje têm horário.' : 'Nenhuma tarefa sem horário.'}</div>
          ) : untimed.map(t => (
            <div key={t.id} className={`day-tl-item ${t.done ? 'done' : ''}`}>
              <button className={`check small ${t.done ? 'checked' : ''}`} aria-label={t.done ? 'Desmarcar' : 'Concluir'} onClick={ev => toggle(t, ev)}><CheckIcon /></button>
              <span className="day-tl-item-title">{t.flagged && <FlagIcon />}{t.title}</span>
            </div>
          ))}
        </div>
      </div>}
    </div>
  );
}
