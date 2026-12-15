import { useMemo, useState, useEffect } from 'react';
import { useAppData } from '../../context/AppDataContext';
import { sb } from '../../lib/supabaseClient';
import { todayKey, todayHabits, dateToKey, AREA_COLORS } from '../../lib/helpers';
import { countsOnDay } from '../../lib/habits';
import { moneyFit, cashBalance } from '../../lib/finance';
import JournalCard from '../JournalCard';
import WelcomeGuide from '../WelcomeGuide';
import DayTimeline from '../DayTimeline';
import { loadGoals, goalProgress, deadlineLabel } from '../../lib/goals';
import { useWorkoutRange, workoutForDay } from '../../lib/workoutDay';

function GoalCard({ profile }) {
  const { goal_label, goal_date } = profile;
  if (!goal_label || !goal_date) return null;
  const target = new Date(goal_date + 'T00:00:00');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((target - today) / 86400000);
  let daysLabel;
  if (diffDays > 0) daysLabel = <>{diffDays} <small>dia{diffDays === 1 ? '' : 's'}</small></>;
  else if (diffDays === 0) daysLabel = 'Hoje!';
  else daysLabel = <>{Math.abs(diffDays)} <small>dia{Math.abs(diffDays) === 1 ? '' : 's'} atrás</small></>;
  return (
    <div className="goal-card">
      <div className="goal-label">{goal_label}</div>
      <div className="goal-days">{daysLabel}</div>
    </div>
  );
}

// Porcentagem do dia: média das partes que existem hoje (hábitos, tarefas e treino programado).
// Dia de descanso não tem a parte do treino.

// Elemento de assinatura do Raiz: um broto que cresce com o progresso do dia.
// Desenho em traço fino verde, sem preenchimento e sem flor, em 4 estágios,
// seguindo a arte aprovada pelo Matheus. Usa só a porcentagem que o cartão
// já calcula, sem dado novo. Traço na cor do tema, funciona no claro e no escuro.
function SproutLeaf({ x, y, dir = 1, size = 1 }) {
  // Folha em contorno saindo do caule em (x, y), apontando para dir (-1 esquerda, 1 direita).
  const tipX = x + dir * 15 * size;
  const tipY = y - 9 * size;
  return (
    <>
      <path d={`M${x} ${y} C${x + dir * 2 * size} ${y - 8 * size}, ${x + dir * 8 * size} ${y - 11 * size}, ${tipX} ${tipY} C${x + dir * 10 * size} ${y - 1 * size}, ${x + dir * 4 * size} ${y + 1 * size}, ${x} ${y} Z`} />
      <path d={`M${x + dir * 1.5 * size} ${y - 1.5 * size} C${x + dir * 6 * size} ${y - 4 * size}, ${x + dir * 10 * size} ${y - 6.5 * size}, ${tipX - dir * 2 * size} ${tipY + 1.5 * size}`} />
    </>
  );
}

function Sprout({ pct }) {
  const stage = pct >= 0.85 ? 4 : pct >= 0.5 ? 3 : pct >= 0.2 ? 2 : 1;
  const topY = [44, 34, 22, 12][stage - 1];
  return (
    <svg className="sprout" width="48" height="64" viewBox="0 0 48 64" role="img"
      fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      aria-label={pct >= 1 ? 'Broto crescido: dia completo' : pct > 0 ? 'Broto crescendo com o dia' : 'Broto plantado para hoje'}>
      <path d="M7 59 Q24 54.5 41 59" />
      <path d={`M24 58 Q${stage === 1 ? 23 : 21} ${(58 + topY) / 2} 24 ${topY}`} />
      {stage === 1 && <>
        <SproutLeaf x={24} y={47} dir={-1} size={0.75} />
        <SproutLeaf x={24} y={45} dir={1} size={0.85} />
      </>}
      {stage === 2 && <>
        <SproutLeaf x={23} y={42} dir={-1} size={1.05} />
        <SproutLeaf x={24} y={38} dir={1} size={1.1} />
      </>}
      {stage === 3 && <>
        <SproutLeaf x={23} y={44} dir={-1} size={1.05} />
        <SproutLeaf x={24} y={38} dir={1} size={1.05} />
        <SproutLeaf x={23.5} y={30} dir={-1} size={1} />
        <SproutLeaf x={24} y={25} dir={1} size={1} />
      </>}
      {stage === 4 && <>
        <SproutLeaf x={23} y={46} dir={-1} size={1.05} />
        <SproutLeaf x={24} y={40} dir={1} size={1.05} />
        <SproutLeaf x={23.5} y={32} dir={-1} size={1} />
        <SproutLeaf x={24} y={26} dir={1} size={0.85} />
        <SproutLeaf x={24} y={17} dir={1} size={0.95} />
      </>}
    </svg>
  );
}

function TodayCard({ habits, tasks, workout, maxStreak, balance }) {
  const today = todayKey();
  const habitsToday = todayHabits(habits);
  const habitsDone = habitsToday.filter(h => h.last_done === today).length;
  const habitsPct = habitsToday.length ? habitsDone / habitsToday.length : 0;
  const tasksDone = tasks.filter(t => t.done).length;
  const tasksPct = tasks.length ? tasksDone / tasks.length : 0;
  const hasWorkout = !!workout?.planned;
  const workoutPct = hasWorkout && workout.done ? 1 : 0;
  const parts = [habitsToday.length ? habitsPct : null, tasks.length ? tasksPct : null, hasWorkout ? workoutPct : null].filter(v => v !== null);
  const overallPct = parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : 0;

  const size = 96, c = size / 2, r = 40, w = 7;
  const circ = 2 * Math.PI * r;
  return (
    <div className="today-card">
      <div className="rings-wrap">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle className="ring-track" cx={c} cy={c} r={r} fill="none" strokeWidth={w} />
          <circle className="ring-fill" cx={c} cy={c} r={r} fill="none" strokeWidth={w}
            strokeDasharray={circ} strokeDashoffset={circ * (1 - overallPct)} strokeLinecap="round"
            transform={`rotate(-90 ${c} ${c})`} />
          <text className="ring-pct" x={c} y={c + 6} textAnchor="middle" fontSize="18">{Math.round(overallPct * 100)}%</text>
        </svg>
        <Sprout pct={overallPct} />
      </div>
      <div className="today-lines">
        <div>
          <div className="today-line-top"><span>Hábitos</span><span>{habitsDone}/{habitsToday.length}</span></div>
          <div className="mini-track"><div className="mini-fill" style={{ width: `${habitsPct * 100}%` }} /></div>
        </div>
        <div>
          <div className="today-line-top"><span>Tarefas</span><span>{tasksDone}/{tasks.length}</span></div>
          <div className="mini-track"><div className="mini-fill" style={{ width: `${tasksPct * 100}%` }} /></div>
        </div>
        {hasWorkout && (
          <div>
            <div className="today-line-top"><span>Treino</span><span>{workout.done ? 1 : 0}/1</span></div>
            <div className="mini-track"><div className="mini-fill" style={{ width: `${workoutPct * 100}%` }} /></div>
          </div>
        )}
        <div className="today-extra">
          <span>Maior sequência <strong>{maxStreak} {maxStreak === 1 ? 'dia' : 'dias'}</strong></span>
          {(() => { const m = moneyFit(balance, { compactFrom: 1e6, noCents: true }); return <span>Saldo <strong className={m.cls} title={m.full}>{m.text}</strong></span>; })()}
        </div>
      </div>
    </div>
  );
}

function GoalsHome({ onNavigate }) {
  const { user } = useAppData();
  const [goals, setGoals] = useState(null);
  useEffect(() => { loadGoals(user.id).then(setGoals); }, [user.id]);
  if (!goals) return null;
  const active = goals.filter(g => !g.done_at)
    .sort((a, b) => (a.target_date || '9999').localeCompare(b.target_date || '9999')).slice(0, 3);
  if (!active.length) return null;
  return (
    <>
      <div className="section-title">Metas<button className="link-btn" onClick={() => onNavigate?.('metas')}>Ver todas</button></div>
      <div className="goals-home">
        {active.map(g => {
          const { done, total, pct } = goalProgress(g);
          const dl = deadlineLabel(g);
          return (
            <button key={g.id} className="goals-home-row" onClick={() => onNavigate?.('metas')}>
              <div className="goals-home-top"><span>{g.title}</span><span>{total ? `${done}/${total}` : g.metric ? `${pct}%` : ''}{dl ? `${total || g.metric ? ' · ' : ''}${dl.text}` : ''}</span></div>
              <div className="mini-track"><div className="mini-fill" style={{ width: `${pct}%` }} /></div>
            </button>
          );
        })}
      </div>
    </>
  );
}

export default function InicioView({ onNavigate }) {
  const { habits, tasks, transactions, profile, user } = useAppData();
  const today = todayKey();
  const workoutData = useWorkoutRange(user?.id, today, today);
  const workout = useMemo(() => workoutForDay(workoutData, today), [workoutData, today]);

  const habitsToday = useMemo(() => todayHabits(habits), [habits]);
  const maxStreak = habits.reduce((m, h) => Math.max(m, h.streak), 0);
  const balance = cashBalance(transactions, today);

  const byArea = useMemo(() => {
    const map = {};
    habitsToday.forEach(h => {
      const cat = h.category || 'Geral';
      map[cat] = map[cat] || { total: 0, done: 0 };
      map[cat].total++;
      if (h.last_done === today) map[cat].done++;
    });
    tasks.forEach(t => {
      const cat = t.category || 'Geral';
      map[cat] = map[cat] || { total: 0, done: 0 };
      map[cat].total++;
      if (t.done) map[cat].done++;
    });
    return map;
  }, [habitsToday, tasks, today]);

  return (
    <div className="view active">
      <WelcomeGuide onNavigate={onNavigate} />
      <GoalCard profile={profile} />
      <TodayCard habits={habits} tasks={tasks} workout={workout} maxStreak={maxStreak} balance={balance} />
      <DayTimeline onNavigate={onNavigate} workout={workout} />

      <JournalCard />

      <GoalsHome onNavigate={onNavigate} />

      <div className="section-title">Áreas da vida</div>
      {Object.keys(byArea).length === 0 ? (
        <div className="empty">
          Nada por aqui ainda. Comece com um hábito pequeno ou uma tarefa de hoje.
          <div className="empty-actions">
            <button className="btn ghost" onClick={() => onNavigate?.('habitos', 'novo')}>Criar hábito</button>
            <button className="btn ghost" onClick={() => onNavigate?.('rotina', 'novo')}>Criar tarefa</button>
          </div>
        </div>
      ) : (
        Object.entries(byArea).map(([cat, info]) => {
          const pct = info.total ? Math.round((info.done / info.total) * 100) : 0;
          const color = AREA_COLORS[cat] || '#8E918A';
          return (
            <div className="area-row" key={cat}>
              <div className="area-top"><span className="area-name"><span className="area-dot" style={{ background: color }} />{cat}</span><span className="area-pct">{info.done}/{info.total} · {pct}%</span></div>
              <div className="area-bar-track"><div className="area-bar-fill" style={{ width: `${pct}%` }} /></div>
            </div>
          );
        })
      )}

      <div className="section-title">Resumo da semana</div>
      <WeeklySummaryCard />
    </div>
  );
}

function WeeklySummaryCard() {
  const { habits, user } = useAppData();
  const [state, setStateFn] = useState(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const start14 = new Date(today); start14.setDate(start14.getDate() - 13);
      const startKey = dateToKey(start14);
      const todayK = dateToKey(today);
      const [{ data: logs }, { data: rangeTasks }] = await Promise.all([
        sb.from('habit_logs').select('habit_id,date_key').eq('user_id', user.id).gte('date_key', startKey).lte('date_key', todayK),
        sb.from('tasks').select('date_key,done').eq('user_id', user.id).gte('date_key', startKey).lte('date_key', todayK),
      ]);
      function pctForRange(offsetStart, offsetEnd) {
        let total = 0, done = 0;
        for (let i = offsetStart; i <= offsetEnd; i++) {
          const d = new Date(today); d.setDate(d.getDate() - i);
          const key = dateToKey(d);
          const logged = new Set((logs || []).filter(l => l.date_key === key).map(l => l.habit_id));
          const endOfDay = new Date(d); endOfDay.setHours(23, 59);
          const scheduled = habits.filter(h => countsOnDay(h, endOfDay, logged.has(h.id)));
          const doneHabits = scheduled.filter(h => logged.has(h.id)).length;
          const dayTasks = (rangeTasks || []).filter(t => t.date_key === key);
          total += scheduled.length + dayTasks.length;
          done += doneHabits + dayTasks.filter(t => t.done).length;
        }
        return total ? Math.round((done / total) * 100) : null;
      }
      if (!cancelled) setStateFn({ thisWeek: pctForRange(0, 6), lastWeek: pctForRange(7, 13) });
    })();
    return () => { cancelled = true; };
  }, [habits, user]);

  if (!state || state.thisWeek === null) return <div className="empty">A semana ainda está no começo. Registre um hábito ou uma tarefa e o resumo aparece aqui.</div>;
  const delta = state.lastWeek !== null ? state.thisWeek - state.lastWeek : null;
  const cls = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const arrow = delta > 0 ? '↑' : delta < 0 ? '↓' : '=';
  return (
    <div className="week-summary-card">
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <div className="week-pct">{state.thisWeek}%</div>
          {delta !== null && <div className={`week-delta ${cls}`}>{arrow} {Math.abs(delta)} pts</div>}
        </div>
        <div className="week-label">concluído nos últimos 7 dias{delta !== null ? ', comparado à semana anterior' : ''}</div>
        <div className="week-bar-track"><div className="week-bar-fill" style={{ width: `${state.thisWeek}%` }} /></div>
      </div>
    </div>
  );
}
