// Evolução por áreas da vida: constância nos últimos 30 dias.
// Cada área = dias com pelo menos um registro nos últimos 30 ÷ 30 × 100.
// Evolução geral = média das áreas em uso. Compara com os 30 dias anteriores.
// Mede constância (você registrou naquele dia), não qualidade nem resultado.
import { sb } from './supabaseClient';
import { dateToKey } from './helpers';

export const AREA_DEFS = [
  { id: 'habitos', label: 'Hábitos', color: '#2F6B4F' },
  { id: 'tarefas', label: 'Tarefas', color: '#3E7CB1' },
  { id: 'financas', label: 'Finanças', color: '#B8860B' },
  { id: 'treino', label: 'Treino', color: '#C0562F' },
  { id: 'diario', label: 'Diário', color: '#8A5FA8' },
  { id: 'sono', label: 'Sono', color: '#4B5FA8' },
  { id: 'metas', label: 'Metas', color: '#2E8B8B' },
  { id: 'estudos', label: 'Estudos', color: '#C08A2E' },
];

const WINDOW = 30;

function addDays(key, n) {
  const d = new Date(key + 'T12:00:00'); d.setDate(d.getDate() + n); return dateToKey(d);
}

// rows: lista de chaves de data (YYYY-MM-DD) com registro. Retorna dias ativos na janela atual e na anterior.
export function windowCounts(keys, today) {
  const curStart = addDays(today, -(WINDOW - 1));
  const prevStart = addDays(today, -(2 * WINDOW - 1));
  const cur = new Set(), prev = new Set();
  let any = false;
  keys.forEach(k => {
    if (!k) return;
    const key = String(k).slice(0, 10);
    if (key >= curStart && key <= today) { cur.add(key); any = true; }
    else if (key >= prevStart && key < curStart) { prev.add(key); any = true; }
  });
  return { cur: cur.size, prev: prev.size, any };
}

export function buildAreas(keysByArea, today) {
  const areas = AREA_DEFS.map(def => {
    const w = windowCounts(keysByArea[def.id] || [], today);
    return { ...def, days: w.cur, pct: Math.round((w.cur / WINDOW) * 100), prevPct: Math.round((w.prev / WINDOW) * 100), inUse: w.any };
  });
  const used = areas.filter(a => a.inUse);
  const overall = used.length ? Math.round(used.reduce((s, a) => s + a.pct, 0) / used.length) : 0;
  const prevOverall = used.length ? Math.round(used.reduce((s, a) => s + a.prevPct, 0) / used.length) : 0;
  return { areas, usedCount: used.length, overall, delta: overall - prevOverall, window: WINDOW };
}

export async function loadAreas(userId, today) {
  const from = addDays(today, -(2 * WINDOW - 1));
  const q = (table, col = 'date_key', extra = b => b) =>
    extra(sb.from(table).select(col).eq('user_id', userId).gte(col, from).lte(col, today)).then(r => (r.data || []).map(x => x[col]));
  const [habitos, tarefas, financas, treino, diarioRows, metas, estudos] = await Promise.all([
    q('habit_logs'),
    q('tasks', 'date_key', b => b.eq('done', true)),
    q('transactions'),
    q('workout_sessions'),
    sb.from('journal_entries').select('date_key, mood, note, good_1, good_2, good_3, plan_if, sleep_bed, sleep_wake').eq('user_id', userId).gte('date_key', from).lte('date_key', today).then(r => r.data || []),
    sb.from('goal_steps').select('done_at').eq('user_id', userId).eq('done', true).gte('done_at', from + 'T00:00:00').then(r => (r.data || []).map(x => dateToKey(new Date(x.done_at)))),
    q('study_sessions'),
  ]);
  const diario = diarioRows.filter(j => j.mood || (j.note && j.note.trim()) || j.good_1 || j.good_2 || j.good_3 || j.plan_if).map(j => j.date_key);
  const sono = diarioRows.filter(j => j.sleep_bed && j.sleep_wake).map(j => j.date_key);
  return buildAreas({ habitos, tarefas, financas, treino, diario, sono, metas, estudos }, today);
}
