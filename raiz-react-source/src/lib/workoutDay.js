// Treino no calendário: o treino programado de cada dia vira um bloco no Seu dia e na Semana da Rotina.
// Não é hábito nem tarefa: só se marca concluindo o treino na aba Treino.
import { useEffect, useState } from 'react';
import { sb } from './supabaseClient';
import { createLoader } from './copy';
import { planColor } from './planColors';
import { timeToMin } from './validate';

export const WORKOUT_EVENT = 'raiz-workout-changed';
export const DEFAULT_DURATION = 60;
export const DURATIONS = [30, 45, 60, 75, 90, 120];

// Avisa as outras telas que a semana ou os treinos feitos mudaram
export function notifyWorkoutChanged() {
  try { window.dispatchEvent(new Event(WORKOUT_EVENT)); } catch { /* sem janela */ }
}

const weekdayOf = key => new Date(key + 'T12:00:00').getDay();
const fmtMin = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Horário e duração do dia: o do dia na semana; se vazio, o horário do treino; duração padrão 60 min
export function slotFor(row, plan) {
  const start = row?.start_time || plan?.start_time || '';
  const s = timeToMin(start);
  if (s === null) return { start: '', end: '', s: null, e: null };
  const dur = Number(row?.duration_min) || DEFAULT_DURATION;
  const e = Math.min(24 * 60, s + dur);
  return { start, end: fmtMin(e), s, e, dur };
}

// Lê treinos, semana programada e treinos feitos entre duas datas (inclusive)
export async function loadWorkoutRange(userId, fromKey, toKey, db = sb) {
  const [p, sc, se] = await Promise.all([
    db.from('workout_plans').select('id,name,color,start_time').eq('user_id', userId),
    db.from('workout_schedule').select('*').eq('user_id', userId),
    db.from('workout_sessions').select('id,date_key,plan_id,plan_name,scheduled_plan_id').eq('user_id', userId).gte('date_key', fromKey).lte('date_key', toKey),
  ]);
  if (p.error || sc.error || se.error) return null;
  return { plans: p.data || [], schedule: sc.data || [], sessions: se.data || [] };
}

// Treino de um dia. null quando é descanso e nada foi feito.
// done = há treino concluído nesse dia (substituído também conta).
export function workoutForDay(data, dayKey) {
  if (!data) return null;
  const wd = weekdayOf(dayKey);
  const row = data.schedule.find(r => r.weekday === wd);
  const plan = row?.plan_id ? data.plans.find(pl => pl.id === row.plan_id) : null;
  const done = data.sessions.filter(x => x.date_key === dayKey);
  if (!plan && !done.length) return null;
  const donePlan = done.length ? data.plans.find(pl => pl.id === done[0].plan_id) : null;
  const shown = plan || donePlan;
  const slot = plan ? slotFor(row, plan) : { start: '', end: '', s: null, e: null };
  const doneNames = done.map(x => x.plan_name || 'Treino').join(' + ');
  return {
    planned: !!plan,
    name: plan ? plan.name : doneNames,
    color: planColor(shown) || 'var(--accent)',
    done: done.length > 0,
    substituted: !!plan && done.length > 0 && !done.some(x => x.plan_id === plan.id),
    doneNames,
    ...slot,
  };
}

// Gancho: dados de treino do período, recarregados quando o treino muda em outra tela
export function useWorkoutRange(userId, fromKey, toKey) {
  const [data, setData] = useState(null);
  useEffect(() => {
    if (!userId) return undefined;
    let alive = true;
    const run = createLoader();
    const read = copy => run(db => loadWorkoutRange(userId, fromKey, toKey, db), d => { if (alive) setData(d); }, { copy });
    const load = () => read(false);
    read(true);
    window.addEventListener(WORKOUT_EVENT, load);
    return () => { alive = false; window.removeEventListener(WORKOUT_EVENT, load); };
  }, [userId, fromKey, toKey]);
  return data;
}
