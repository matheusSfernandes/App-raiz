import { PanelTabs } from '../TabBar';
import { useState, useEffect, useCallback } from 'react';
import { useAppData } from '../../context/AppDataContext';
import { sb } from '../../lib/supabaseClient';
import { createLoader, useReloadOnSync } from '../../lib/copy';
import { dateToKey, todayKey } from '../../lib/helpers';
import { CheckIcon } from '../ui/Icons';
import { countsOnDay, isFlexible } from '../../lib/habits';
import JournalCard from '../JournalCard';
import MoodFace from '../ui/MoodFace';
import WeeklyReview from '../WeeklyReview';
import { loadJournal, moodOf } from '../../lib/journal';

function heatClass(pct) {
  if (pct === null || pct === undefined || pct === 0) return 'heat-0';
  if (pct < 0.34) return 'heat-1';
  if (pct < 0.67) return 'heat-2';
  if (pct < 1) return 'heat-3';
  return 'heat-4';
}

function DiaryList({ calendarDate, onOpenDay }) {
  const { user } = useAppData();
  const [rows, setRows] = useState(null);
  const [shown, setShown] = useState(7);
  const y = calendarDate.getFullYear(), m = calendarDate.getMonth();
  useEffect(() => {
    let cancelled = false;
    setShown(7);
    loadJournal(user.id, dateToKey(new Date(y, m, 1)), dateToKey(new Date(y, m + 1, 0))).then(r => { if (!cancelled) setRows(r.filter(j => j.mood || j.note || j.good_1 || j.good_2 || j.good_3 || j.plan_if || j.sleep_bed)); });
    return () => { cancelled = true; };
  }, [user, y, m]);
  if (!rows) return null;
  if (!rows.length) return <div className="empty">Nenhuma anotação neste mês. Abra um dia no calendário para escrever no diário.</div>;
  return (
    <div className="fin-card">{rows.slice(0, shown).map(j => (
      <button className="diary-row" key={j.date_key} onClick={() => onOpenDay(j.date_key)}>
        <span className="diary-mood" aria-label={moodOf(j.mood)?.label || 'Sem humor'}>{j.mood ? <MoodFace mood={j.mood} size={24} colored /> : '·'}</span>
        <div style={{ minWidth: 0 }}>
          <div className="tx-date">{new Date(j.date_key + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })}{j.mood ? ` · ${moodOf(j.mood).label}` : ''}</div>
          {j.note && <div className="journal-line">{j.note}</div>}
          {[j.good_1, j.good_2, j.good_3].filter(Boolean).map((g, i) => <div className="journal-line" key={i}>+ {g}</div>)}
          {j.sleep_bed && j.sleep_wake && <div className="journal-line">Sono: {j.sleep_bed} às {j.sleep_wake}</div>}
          {j.plan_if && <div className="journal-line">Se {j.plan_if}{j.plan_then ? `, então ${j.plan_then}` : ''}</div>}
        </div>
      </button>
    ))}
    {rows.length > shown && <button className="btn" style={{ margin: '10px auto', display: 'block' }} onClick={() => setShown(n => n + 7)}>Ver mais ({rows.length - shown})</button>}
    </div>
  );
}

export default function HistoricoView({ initialTab }) {
  const { habits, user, setHabitDone, toggleTask } = useAppData();
  const [tab, setTab] = useState(initialTab || 'calendario');
  const [busy, setBusy] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [dayData, setDayData] = useState({});
  const [selectedKey, setSelectedKey] = useState(null);
  const [dayDetail, setDayDetail] = useState(null);

  const [run] = useState(createLoader);
  const loadCalendar = useCallback((copy = false) => run(async db => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const firstKey = dateToKey(first);
    const lastKey = dateToKey(last);

    const [{ data: logs }, { data: monthTasks }] = await Promise.all([
      db.from('habit_logs').select('habit_id,date_key').eq('user_id', user.id).gte('date_key', firstKey).lte('date_key', lastKey),
      db.from('tasks').select('date_key,done').eq('user_id', user.id).gte('date_key', firstKey).lte('date_key', lastKey),
    ]);

    const result = {};
    const daysInMonth = last.getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      const key = dateToKey(date);
      const logged = new Set((logs || []).filter(l => l.date_key === key).map(l => l.habit_id));
      const scheduled = habits.filter(h => countsOnDay(h, new Date(year, month, d, 23, 59), logged.has(h.id)));
      const doneHabits = scheduled.filter(h => logged.has(h.id)).length;
      const dayTasks = (monthTasks || []).filter(t => t.date_key === key);
      const total = scheduled.length + dayTasks.length;
      const done = doneHabits + dayTasks.filter(t => t.done).length;
      result[key] = { total, done, pct: total ? done / total : null };
    }
    return result;
  }, setDayData, { copy }), [calendarDate, habits, user, run]);

  useEffect(() => { loadCalendar(true); }, [loadCalendar]);
  useReloadOnSync(loadCalendar);

  async function toggleDayHabit(habitId, done) {
    setBusy(true);
    await setHabitDone(habitId, selectedKey, done);
    await Promise.all([selectDay(selectedKey, true), loadCalendar()]);
    setBusy(false);
  }
  async function toggleDayTask(task) {
    setBusy(true);
    await toggleTask(task);
    await Promise.all([selectDay(selectedKey, true), loadCalendar()]);
    setBusy(false);
  }

  async function selectDay(key, keep) {
    setSelectedKey(key);
    if (!keep) setDayDetail(null);
    const [{ data: dayTasks }, { data: dayLogs }] = await Promise.all([
      sb.from('tasks').select('*').eq('user_id', user.id).eq('date_key', key),
      sb.from('habit_logs').select('habit_id').eq('user_id', user.id).eq('date_key', key),
    ]);
    const loggedIds = (dayLogs || []).map(l => l.habit_id);
    const dow = new Date(key + 'T12:00:00').getDay();
    const scheduledHabits = habits.filter(h => isFlexible(h) || (h.days_of_week || [0, 1, 2, 3, 4, 5, 6]).includes(dow));
    setDayDetail({ tasks: dayTasks || [], habits: scheduledHabits, loggedIds });
  }

  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = first.getDay();
  const todayK = todayKey();
  const monthLabel = calendarDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(<div className="cal-day empty" key={'e' + i} />);
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month, d);
    const key = dateToKey(date);
    const isFuture = key > todayK;
    const info = dayData[key];
    const progress = isFuture ? 'dia futuro' : !info ? 'carregando' : info.total
      ? `${info.done} de ${info.total} concluídos` : 'sem atividades';
    const classes = ['cal-day'];
    if (isFuture) classes.push('future');
    else classes.push(heatClass(info ? info.pct : null));
    if (key === todayK) classes.push('today');
    if (key === selectedKey) classes.push('selected');
    cells.push(
      <button key={key} type="button" className={classes.join(' ')} disabled={isFuture}
        aria-current={key === todayK ? 'date' : undefined} aria-pressed={key === selectedKey}
        aria-label={`${date.toLocaleDateString('pt-BR', { dateStyle: 'full' })}, ${progress}`}
        onClick={() => selectDay(key)}>{d}</button>
    );
  }

  return (
    <div className="view active">
      <PanelTabs label="Histórico" value={tab} onChange={setTab}
        options={[['calendario', 'Calendário'], ['diario', 'Diário'], ['revisao', 'Revisão da semana']]}>
      {tab === 'revisao' && <WeeklyReview />}
      {tab !== 'revisao' && <>
      <div className="calendar-nav">
        <button className="cal-arrow" aria-label="Mês anterior" onClick={() => setCalendarDate(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))}>‹</button>
        <div className="cal-month">{monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}</div>
        <button className="cal-arrow" aria-label="Próximo mês" onClick={() => setCalendarDate(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))}>›</button>
      </div>
      {tab === 'diario' ? <DiaryList calendarDate={calendarDate} onOpenDay={k => { setTab('calendario'); selectDay(k); }} /> : <>
      <div className="history-month">
        <div className="month-days">
          <div className="calendar-weekdays"><span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span></div>
          <div className="calendar-grid">{cells}</div>
          <div className="calendar-legend">
            <span className="leg-label">Menos</span>
            <span className="leg-dot heat-0" /><span className="leg-dot heat-1" /><span className="leg-dot heat-2" /><span className="leg-dot heat-3" /><span className="leg-dot heat-4" />
            <span className="leg-label">Mais</span>
            <span className="today-key">Hoje</span>
          </div>
        </div>
        {dayDetail && (
          <div className="day-details">
            <div className="section-title">
              {new Date(selectedKey + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </div>
            <JournalCard dateKey={selectedKey} title="Humor e anotação do dia" />
            {(!dayDetail.habits.length && !dayDetail.tasks.length) ? (
              <div className="empty">Nenhuma tarefa ou hábito neste dia.</div>
            ) : (
              <>
                <div className="notif-hint">Use o quadrado ao lado de cada atividade para marcar ou desmarcar a conclusão.</div>
                {dayDetail.habits.map(h => {
                  const done = dayDetail.loggedIds.includes(h.id);
                  return (
                    <div className={`row ${done ? 'done' : ''}`} key={h.id}>
                      <button className={`check ${done ? 'checked' : ''}`} disabled={busy} aria-label={h.name} aria-pressed={done}
                        onClick={() => toggleDayHabit(h.id, !done)}><CheckIcon /></button>
                      <div className="row-body"><div className="title">{h.name}</div><div className="meta">Hábito{h.streak ? ` · sequência ${h.streak}` : ''}</div></div>
                    </div>
                  );
                })}
                {dayDetail.tasks.map(t => (
                  <div className={`row ${t.done ? 'done' : ''}`} key={t.id}>
                    <button className={`check ${t.done ? 'checked' : ''}`} disabled={busy} aria-label={t.title} aria-pressed={t.done}
                      onClick={() => toggleDayTask(t)}><CheckIcon /></button>
                    <div className="row-body"><div className="title">{t.title}</div><div className="meta">Tarefa</div></div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
      </>}
      </>}
      </PanelTabs>
    </div>
  );
}
