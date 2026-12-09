// Hábitos para largar: dias sem (parar) ou dias dentro do limite (reduzir).
// Deslize não é fracasso: a contagem recomeça, a maior marca fica guardada.
import { dateToKey, todayKey } from './helpers';

export const QUIT_LIMITS = { name: 60, note: 140 };

const dayNum = key => Math.round(new Date(key + 'T12:00:00').getTime() / 86400000);
export const daysBetween = (fromKey, toKey) => dayNum(toKey) - dayNum(fromKey);

function addDays(key, n) {
  const d = new Date(key + 'T12:00:00'); d.setDate(d.getDate() + n); return dateToKey(d);
}

// Quantas vezes o hábito foi usado em cada dia (modo reduzir)
function usesByDay(events) {
  const m = {};
  events.filter(e => e.kind === 'use').forEach(e => { m[e.date_key] = (m[e.date_key] || 0) + 1; });
  return m;
}

// Resumo para o cartão
export function quitStats(habit, events, today = todayKey()) {
  const evs = events.filter(e => e.quit_id === habit.id);
  const started = habit.started_on || today;
  const monthKey = today.slice(0, 7);
  if (habit.mode === 'reduce') {
    const limit = habit.daily_limit ?? 0;
    const uses = usesByDay(evs);
    let current = 0;
    for (let d = today; d >= started && current < 4000; d = addDays(d, -1)) {
      if ((uses[d] || 0) <= limit) current++; else break;
    }
    let best = 0, run = 0;
    for (let d = started; d <= today; d = addDays(d, 1)) {
      if ((uses[d] || 0) <= limit) { run++; best = Math.max(best, run); } else run = 0;
    }
    const overDays = Object.entries(uses).filter(([k, n]) => k.slice(0, 7) === monthKey && n > limit).length;
    return { mode: 'reduce', current, best: Math.max(best, habit.best_days || 0), usesToday: uses[today] || 0, limit, monthSlips: overDays };
  }
  const slips = evs.filter(e => e.kind === 'slip').map(e => e.date_key).sort();
  const lastSlip = slips.length ? slips[slips.length - 1] : null;
  const base = lastSlip && lastSlip >= started ? lastSlip : started;
  const current = Math.max(0, daysBetween(base, today));
  return {
    mode: 'stop', current, best: Math.max(habit.best_days || 0, current),
    monthSlips: slips.filter(k => k.slice(0, 7) === monthKey).length,
    sinceLabel: lastSlip ? 'desde o último deslize' : 'desde que começou',
  };
}
