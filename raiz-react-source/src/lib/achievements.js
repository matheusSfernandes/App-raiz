import { dateToKey, todayKey } from './helpers';
import { studyStreaks, daysStudied } from './study';
import { sb } from './supabaseClient';

export const TIER_COLORS = {
  bronze: { color: '#B07A4E', label: 'Bronze' },
  prata: { color: '#8A939E', label: 'Prata' },
  ouro: { color: '#C49A2C', label: 'Ouro' },
  diamante: { color: '#3F8FA6', label: 'Diamante' },
  lendario: { color: '#8467B0', label: 'Lendário' },
};

export const ACHIEVEMENTS = [
  { id: 'first_habit', area: 'habitos', icon: '🌱', title: 'Primeiro Passo', desc: 'Crie seu primeiro hábito', tier: 'bronze', pts: 10, target: 1, current: s => Math.min(s.habitsCount, 1) },
  { id: 'first_task', area: 'tarefas', icon: '✅', title: 'Primeira Vitória', desc: 'Conclua sua primeira tarefa', tier: 'bronze', pts: 10, target: 1, current: s => Math.min(s.completedTasksEver, 1) },
  { id: 'first_tx', area: 'financas', icon: '💵', title: 'Primeiro Registro', desc: 'Registre 1 transação', tier: 'bronze', pts: 10, target: 1, current: s => Math.min(s.totalTransactions, 1) },
  { id: 'streak3', area: 'habitos', icon: '🔥', title: 'Primeiros Passos', desc: '3 dias seguidos num hábito', tier: 'bronze', pts: 10, target: 3, current: s => Math.min(s.maxStreak, 3) },
  { id: 'logs10', area: 'habitos', icon: '📝', title: 'Consciência', desc: 'Registre 10 conclusões de hábito', tier: 'bronze', pts: 10, target: 10, current: s => Math.min(s.totalHabitLogs, 10) },
  { id: 'has_goal', area: 'metas', icon: '🎯', title: 'Visão de Futuro', desc: 'Defina uma meta em destaque', tier: 'bronze', pts: 10, target: 1, current: s => (s.hasGoal ? 1 : 0) },
  { id: 'freeze1', area: 'habitos', icon: '🧊', title: 'Resiliente', desc: 'Use 1 congelamento de sequência', tier: 'bronze', pts: 10, target: 1, current: s => Math.min(s.freezesUsedTotal, 1) },
  { id: 'cats3', area: 'habitos', icon: '🎨', title: 'Multitarefa', desc: 'Use 3 categorias diferentes', tier: 'bronze', pts: 10, target: 3, current: s => Math.min(s.distinctCategories, 3) },
  { id: 'streak7', area: 'habitos', icon: '🔥', title: 'Uma Semana de Foco', desc: '7 dias seguidos num hábito', tier: 'prata', pts: 25, target: 7, current: s => Math.min(s.maxStreak, 7) },
  { id: 'habits5', area: 'habitos', icon: '📋', title: 'Rotineiro', desc: 'Tenha 5 hábitos ativos', tier: 'prata', pts: 25, target: 5, current: s => Math.min(s.habitsCount, 5) },
  { id: 'tasks20', area: 'tarefas', icon: '⚡', title: 'Produtivo', desc: 'Conclua 20 tarefas', tier: 'prata', pts: 25, target: 20, current: s => Math.min(s.completedTasksEver, 20) },
  { id: 'tx10', area: 'financas', icon: '💰', title: 'Organizador', desc: 'Registre 10 transações', tier: 'prata', pts: 25, target: 10, current: s => Math.min(s.totalTransactions, 10) },
  { id: 'age30', area: 'geral', icon: '📅', title: 'Um Mês de Jornada', desc: 'Use o app por 30 dias', tier: 'prata', pts: 25, target: 30, current: s => Math.min(s.accountAgeDays, 30) },
  { id: 'cats8', area: 'habitos', icon: '🌈', title: 'Vida Equilibrada', desc: 'Use todas as 8 categorias', tier: 'prata', pts: 25, target: 8, current: s => Math.min(s.distinctCategories, 8) },
  { id: 'streak30', area: 'habitos', icon: '💪', title: 'Constância', desc: '30 dias seguidos num hábito', tier: 'ouro', pts: 50, target: 30, current: s => Math.min(s.maxStreak, 30) },
  { id: 'habits10', area: 'habitos', icon: '🗂️', title: 'Organizador de Rotina', desc: 'Tenha 10 hábitos ativos', tier: 'ouro', pts: 50, target: 10, current: s => Math.min(s.habitsCount, 10) },
  { id: 'logs100', area: 'habitos', icon: '📆', title: 'Mês Completo', desc: '100 conclusões de hábitos', tier: 'ouro', pts: 50, target: 100, current: s => Math.min(s.totalHabitLogs, 100) },
  { id: 'tasks100', area: 'tarefas', icon: '🏆', title: 'Cem Tarefas', desc: 'Conclua 100 tarefas', tier: 'ouro', pts: 50, target: 100, current: s => Math.min(s.completedTasksEver, 100) },
  { id: 'tx50', area: 'financas', icon: '📊', title: 'Controle Financeiro', desc: 'Registre 50 transações', tier: 'ouro', pts: 50, target: 50, current: s => Math.min(s.totalTransactions, 50) },
  { id: 'streak100', area: 'habitos', icon: '💎', title: 'Centurião', desc: '100 dias seguidos num hábito', tier: 'diamante', pts: 100, target: 100, current: s => Math.min(s.maxStreak, 100) },
  { id: 'logs500', area: 'habitos', icon: '🏃', title: 'Maratonista', desc: '500 conclusões de hábitos', tier: 'diamante', pts: 100, target: 500, current: s => Math.min(s.totalHabitLogs, 500) },
  { id: 'tasks300', area: 'tarefas', icon: '🚀', title: 'Imparável', desc: 'Conclua 300 tarefas', tier: 'diamante', pts: 100, target: 300, current: s => Math.min(s.completedTasksEver, 300) },
  { id: 'tx200', area: 'financas', icon: '🏦', title: 'Contador Nato', desc: 'Registre 200 transações', tier: 'diamante', pts: 100, target: 200, current: s => Math.min(s.totalTransactions, 200) },
  { id: 'habits15', area: 'habitos', icon: '🧠', title: 'Multitarefa Avançada', desc: 'Tenha 15 hábitos ativos', tier: 'diamante', pts: 100, target: 15, current: s => Math.min(s.habitsCount, 15) },
  { id: 'age180', area: 'geral', icon: '🌗', title: 'Seis Meses de Evolução', desc: 'Use o app por 180 dias', tier: 'diamante', pts: 100, target: 180, current: s => Math.min(s.accountAgeDays, 180) },
  { id: 'streak365', area: 'habitos', icon: '👑', title: 'Lenda Viva', desc: '365 dias seguidos num hábito', tier: 'lendario', pts: 200, target: 365, current: s => Math.min(s.maxStreak, 365) },
  { id: 'logs1000', area: 'habitos', icon: '🌟', title: 'Lendário do Hábito', desc: '1000 conclusões de hábitos', tier: 'lendario', pts: 200, target: 1000, current: s => Math.min(s.totalHabitLogs, 1000) },
  { id: 'tasks500', area: 'tarefas', icon: '🏅', title: 'Mestre da Produtividade', desc: 'Conclua 500 tarefas', tier: 'lendario', pts: 200, target: 500, current: s => Math.min(s.completedTasksEver, 500) },
  { id: 'tx500', area: 'financas', icon: '💎', title: 'Magnata', desc: 'Registre 500 transações', tier: 'lendario', pts: 200, target: 500, current: s => Math.min(s.totalTransactions, 500) },
  { id: 'age365', area: 'geral', icon: '🌳', title: 'Um Ano de Raiz', desc: 'Use o app por 365 dias', tier: 'lendario', pts: 200, target: 365, current: s => Math.min(s.accountAgeDays, 365) },
  // Treino
  { id: 'wk_first', area: 'treino', icon: '🏋️', title: 'Primeiro Treino', desc: 'Conclua seu primeiro treino', tier: 'bronze', pts: 10, target: 1, current: s => Math.min(s.workouts, 1) },
  { id: 'wk_record1', area: 'treino', icon: '📈', title: 'Novo Recorde', desc: 'Supere sua maior carga em um exercício', tier: 'bronze', pts: 10, target: 1, current: s => Math.min(s.loadRecords, 1) },
  { id: 'wk_vol1k', area: 'treino', icon: '🧱', title: 'Primeira Tonelada', desc: 'Some 1.000 kg levantados (carga x repetições)', tier: 'bronze', pts: 10, target: 1000, unit: 'kg', current: s => Math.min(s.liftedKg, 1000) },
  { id: 'wk_10', area: 'treino', icon: '💪', title: 'Pegando o Ritmo', desc: 'Conclua 10 treinos', tier: 'prata', pts: 25, target: 10, current: s => Math.min(s.workouts, 10) },
  { id: 'wk_week', area: 'treino', icon: '🗓️', title: 'Semana Completa', desc: 'Faça na semana todos os treinos programados', tier: 'prata', pts: 25, target: 1, current: s => Math.min(s.fullWeeks, 1) },
  { id: 'wk_vol10k', area: 'treino', icon: '🏗️', title: '10 Toneladas', desc: 'Some 10.000 kg levantados', tier: 'prata', pts: 25, target: 10000, unit: 'kg', current: s => Math.min(s.liftedKg, 10000) },
  { id: 'wk_record10', area: 'treino', icon: '🚀', title: 'Sempre Mais Forte', desc: 'Bata 10 recordes de carga', tier: 'prata', pts: 25, target: 10, current: s => Math.min(s.loadRecords, 10) },
  { id: 'wk_50', area: 'treino', icon: '🔩', title: 'Cinquenta Treinos', desc: 'Conclua 50 treinos', tier: 'ouro', pts: 50, target: 50, current: s => Math.min(s.workouts, 50) },
  { id: 'wk_4weeks', area: 'treino', icon: '🏅', title: 'Mês de Disciplina', desc: '4 semanas completas seguidas', tier: 'ouro', pts: 50, target: 4, current: s => Math.min(s.fullWeeksRun, 4) },
  { id: 'wk_vol100k', area: 'treino', icon: '🏔️', title: '100 Toneladas', desc: 'Some 100.000 kg levantados', tier: 'ouro', pts: 50, target: 100000, unit: 'kg', current: s => Math.min(s.liftedKg, 100000) },
  { id: 'wk_100', area: 'treino', icon: '🦾', title: 'Cem Treinos', desc: 'Conclua 100 treinos', tier: 'diamante', pts: 100, target: 100, current: s => Math.min(s.workouts, 100) },
  { id: 'wk_vol500k', area: 'treino', icon: '🌋', title: '500 Toneladas', desc: 'Some 500.000 kg levantados', tier: 'diamante', pts: 100, target: 500000, unit: 'kg', current: s => Math.min(s.liftedKg, 500000) },
  // Diário
  { id: 'jr_first', area: 'diario', icon: '📔', title: 'Primeira Página', desc: 'Escreva ou registre o humor no diário', tier: 'bronze', pts: 10, target: 1, current: s => Math.min(s.journalDays, 1) },
  { id: 'jr_streak7', area: 'diario', icon: '🖊️', title: 'Semana Registrada', desc: '7 dias seguidos no diário', tier: 'prata', pts: 25, target: 7, current: s => Math.min(s.journalStreak, 7) },
  { id: 'jr_30', area: 'diario', icon: '📚', title: 'Autoconhecimento', desc: '30 dias anotados no diário', tier: 'ouro', pts: 50, target: 30, current: s => Math.min(s.journalDays, 30) },
  // Metas
  { id: 'gl_first', area: 'metas', icon: '🧭', title: 'Primeira Meta', desc: 'Crie uma meta no menu Metas', tier: 'bronze', pts: 10, target: 1, current: s => Math.min(s.goalsCount, 1) },
  { id: 'gl_step', area: 'metas', icon: '🪜', title: 'Primeiro Degrau', desc: 'Conclua uma etapa de meta', tier: 'bronze', pts: 10, target: 1, current: s => Math.min(s.goalStepsDone, 1) },
  { id: 'gl_done', area: 'metas', icon: '🏁', title: 'Meta Cumprida', desc: 'Conclua uma meta', tier: 'prata', pts: 25, target: 1, current: s => Math.min(s.goalsDone, 1) },
  { id: 'gl_done5', area: 'metas', icon: '🏆', title: 'Realizador', desc: 'Conclua 5 metas', tier: 'ouro', pts: 50, target: 5, current: s => Math.min(s.goalsDone, 5) },
  { id: 'st_first', area: 'estudos', icon: '🎓', title: 'Primeira Sessão', desc: 'Registre sua primeira sessão de estudo', tier: 'bronze', pts: 10, target: 1, current: s => Math.min(s.studySessions, 1) },
  { id: 'st_review1', area: 'estudos', icon: '🔁', title: 'Primeira Revisão', desc: 'Conclua uma revisão de estudo', tier: 'bronze', pts: 10, target: 1, current: s => Math.min(s.reviewsDone, 1) },
  { id: 'st_10h', area: 'estudos', icon: '⏱️', title: 'Dez Horas de Estudo', desc: 'Some 10 horas estudadas', tier: 'prata', pts: 25, target: 10, unit: 'h', current: s => Math.min(Math.floor(s.studyMinutes / 60), 10) },
  { id: 'st_streak7', area: 'estudos', icon: '📚', title: 'Semana de Estudos', desc: 'Estude 7 dias seguidos', tier: 'prata', pts: 25, target: 7, current: s => Math.min(s.studyStreakBest, 7) },
  { id: 'st_review20', area: 'estudos', icon: '🧠', title: 'Memória Treinada', desc: 'Conclua 20 revisões de estudo', tier: 'prata', pts: 25, target: 20, current: s => Math.min(s.reviewsDone, 20) },
  { id: 'st_days20', area: 'estudos', icon: '📅', title: 'Constância nos Estudos', desc: 'Estude em 20 dos últimos 30 dias', tier: 'ouro', pts: 50, target: 20, current: s => Math.min(s.studyDays30, 20) },
  { id: 'st_50h', area: 'estudos', icon: '🏫', title: 'Cinquenta Horas', desc: 'Some 50 horas estudadas', tier: 'ouro', pts: 50, target: 50, unit: 'h', current: s => Math.min(Math.floor(s.studyMinutes / 60), 50) },
  { id: 'st_100h', area: 'estudos', icon: '🎖️', title: 'Cem Horas de Estudo', desc: 'Some 100 horas estudadas', tier: 'diamante', pts: 100, target: 100, unit: 'h', current: s => Math.min(Math.floor(s.studyMinutes / 60), 100) },
];

export const AREAS = [
  { id: 'todas', label: 'Todas' },
  { id: 'habitos', label: 'Hábitos' },
  { id: 'tarefas', label: 'Tarefas' },
  { id: 'financas', label: 'Finanças' },
  { id: 'treino', label: 'Treino' },
  { id: 'diario', label: 'Diário' },
  { id: 'metas', label: 'Metas' },
  { id: 'estudos', label: 'Estudos' },
  { id: 'geral', label: 'Geral' },
];

const TIER_ORDER = ['bronze', 'prata', 'ouro', 'diamante', 'lendario'];
const ALL_POINTS = ACHIEVEMENTS.reduce((t, a) => t + a.pts, 0);

export const LEVELS = [
  { name: 'Iniciante', icon: '🌱', min: 0 },
  { name: 'Aprendiz', icon: '🌿', min: 100 },
  { name: 'Dedicado', icon: '🌳', min: 250 },
  { name: 'Consistente', icon: '🔥', min: 500 },
  { name: 'Avançado', icon: '⭐', min: 900 },
  { name: 'Mestre', icon: '👑', min: 1500 },
  { name: 'Lendário', icon: '💎', min: ALL_POINTS }, // exige todas as conquistas
];

export function computeAchievements(stats) {
  let totalPoints = 0;
  let unlockedCount = 0;
  const sorted = [...ACHIEVEMENTS].sort((a, b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier));
  const cards = sorted.map(a => {
    const current = a.current(stats);
    const unlocked = current >= a.target;
    if (unlocked) { totalPoints += a.pts; unlockedCount++; }
    return { ...a, current, unlocked };
  });
  let level = LEVELS[0];
  let nextLevel = null;
  for (let i = 0; i < LEVELS.length; i++) {
    if (totalPoints >= LEVELS[i].min) level = LEVELS[i];
    if (totalPoints < LEVELS[i].min) { nextLevel = LEVELS[i]; break; }
  }
  const barPct = nextLevel ? ((totalPoints - level.min) / (nextLevel.min - level.min)) * 100 : 100;
  return { cards, totalPoints, unlockedCount, level, nextLevel, barPct };
}

/* ---------- Estatísticas de treino, diário e metas ---------- */

export function mondayKey(dateKey) {
  const d = new Date(`${dateKey}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dateToKey(d);
}
function daysBetween(a, b) {
  return Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);
}
// Maior sequência de chaves seguidas, com passo em dias (1 para dias, 7 para semanas)
function longestRun(keys, step) {
  const list = [...new Set(keys)].sort();
  let best = 0, run = 0;
  list.forEach((k, i) => {
    run = i && daysBetween(list[i - 1], k) === step ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

/* Histórico leve da semana programada: profiles.workout_week_log = [{ w: 'AAAA-MM-DD' (segunda), d: dias com treino }].
   Só ganha uma linha quando o número de dias muda; mudar no meio da semana vale para a semana atual inteira.
   Cada semana usa a última linha com w <= segunda dela; antes da primeira linha, nada programado. */
export function plannedDaysFor(log, fallback = 0) {
  const list = [...(log || [])].sort((a, b) => a.w.localeCompare(b.w));
  if (!list.length) return () => fallback; // conta antiga sem histórico: comportamento anterior
  return weekKey => {
    let d = 0;
    for (const e of list) { if (e.w <= weekKey) d = e.d; else break; }
    return d;
  };
}

// Nova versão do histórico ao salvar a semana programada
export function nextWeekLog(log, weekKey, days) {
  const list = (log || []).filter(e => e.w !== weekKey).sort((a, b) => a.w.localeCompare(b.w));
  const prev = list.filter(e => e.w < weekKey).pop();
  if ((prev ? prev.d : 0) !== days) list.push({ w: weekKey, d: days });
  return list.sort((a, b) => a.w.localeCompare(b.w));
}

// sessions: [{id, date_key, created_at}]; sets: [{session_id, exercise_name, weight, reps}]; plannedFor(segunda): dias programados naquela semana
export function workoutStats(sessions, sets, plannedFor) {
  let liftedKg = 0;
  const bySession = {};
  sets.forEach(st => {
    liftedKg += (Number(st.weight) || 0) * (st.reps || 0);
    (bySession[st.session_id] = bySession[st.session_id] || []).push(st);
  });
  // Recorde de carga: num treino, carga maior que a maior já feita antes no mesmo exercício (conta uma vez por exercício por treino)
  const ordered = [...sessions].sort((a, b) => (a.date_key + (a.created_at || '')).localeCompare(b.date_key + (b.created_at || '')));
  const best = {};
  let loadRecords = 0;
  ordered.forEach(se => {
    const top = {};
    (bySession[se.id] || []).forEach(st => {
      const w = Number(st.weight) || 0;
      if (w > (top[st.exercise_name] || 0)) top[st.exercise_name] = w;
    });
    Object.entries(top).forEach(([ex, w]) => {
      if (best[ex] > 0 && w > best[ex]) loadRecords++;
      if (!(best[ex] >= w)) best[ex] = w;
    });
  });
  // Semana completa: treinos da semana (segunda a domingo) chegam ao número de dias programados
  const perWeek = {};
  sessions.forEach(se => { const k = mondayKey(se.date_key); perWeek[k] = (perWeek[k] || 0) + 1; });
  const fullKeys = Object.keys(perWeek).filter(k => { const p = plannedFor(k); return p > 0 && perWeek[k] >= p; });
  return { workouts: sessions.length, liftedKg: Math.round(liftedKg), loadRecords, fullWeeks: fullKeys.length, fullWeeksRun: longestRun(fullKeys, 7) };
}

// Níveis de disciplina do treino, pela maior sequência de semanas completas seguidas
export const DISCIPLINE = [
  { name: 'Bronze', icon: '🥉', min: 0 },
  { name: 'Prata', icon: '🥈', min: 4 },
  { name: 'Ouro', icon: '🥇', min: 12 },
  { name: 'Diamante', icon: '💎', min: 26 },
];

function shiftWeek(key, days) {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + days);
  return dateToKey(d);
}

// Consistência do treino. Semana completa = treinos da semana (segunda a domingo) chegam ao número de
// dias programados naquela semana (plannedFor). A semana em andamento não quebra a sequência: se ainda
// não está completa, a contagem parte da semana anterior.
export function workoutConsistency(sessions, plannedFor, today) {
  const perWeek = {};
  sessions.forEach(se => { const k = mondayKey(se.date_key); perWeek[k] = (perWeek[k] || 0) + 1; });
  const full = Object.keys(perWeek).filter(k => { const p = plannedFor(k); return p > 0 && perWeek[k] >= p; });
  const fullSet = new Set(full);
  const thisWeek = mondayKey(today);
  let k = fullSet.has(thisWeek) ? thisWeek : shiftWeek(thisWeek, -7);
  let current = 0;
  while (fullSet.has(k)) { current++; k = shiftWeek(k, -7); }
  const best = Math.max(longestRun(full, 7), current);
  const monthSessions = sessions.filter(se => se.date_key.startsWith(today.slice(0, 7)));
  let level = DISCIPLINE[0], next = null;
  DISCIPLINE.forEach((l, i) => { if (best >= l.min) { level = l; next = DISCIPLINE[i + 1] || null; } });
  return {
    current, best, level, next,
    monthWorkouts: monthSessions.length,
    monthDays: new Set(monthSessions.map(se => se.date_key)).size,
    thisWeekCount: perWeek[thisWeek] || 0,
    thisWeekPlanned: plannedFor(thisWeek),
    thisWeekFull: fullSet.has(thisWeek),
  };
}

export function journalStats(entries) {
  const keys = entries.filter(e => e.mood || (e.note && e.note.trim())).map(e => String(e.date_key));
  return { journalDays: new Set(keys).size, journalStreak: longestRun(keys, 1) };
}

// Junta tudo o que as conquistas precisam (usado em Conquistas, no Perfil e no cartão de conquista nova).
// strict: falha se alguma leitura falhar, em vez de contar como zero.
export async function loadAchievementStats({ user, habits, transactions, profile }, { strict = false } = {}) {
  const results = await Promise.all([
    sb.from('tasks').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('done', true),
    sb.from('habit_logs').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
    sb.from('workout_sessions').select('id, date_key, created_at').eq('user_id', user.id),
    sb.from('workout_sets').select('session_id, exercise_name, weight, reps').eq('user_id', user.id),
    sb.from('workout_schedule').select('plan_id').eq('user_id', user.id),
    sb.from('journal_entries').select('date_key, mood, note').eq('user_id', user.id),
    sb.from('goals').select('done_at').eq('user_id', user.id),
    sb.from('goal_steps').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('done', true),
    sb.from('study_sessions').select('date_key, minutes').eq('user_id', user.id),
    sb.from('tasks').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('done', true).like('notes', 'study:%'),
  ]);
  if (strict && results.some(r => r.error || (r.count ?? r.data) == null)) throw new Error('Leitura incompleta');
  const [{ count: completedTasksEver }, { count: totalHabitLogs }, ws, wst, wsc, jr, gl, gs, st, { count: reviewsDone }] = results;
  const plannedDays = (wsc.data || []).filter(r => r.plan_id).length;
  const goals = gl.data || [];
  const freezeLog = profile.freeze_log || [];
  return {
    habitsCount: habits.length,
    completedTasksEver: completedTasksEver || 0,
    totalHabitLogs: totalHabitLogs || 0,
    totalTransactions: transactions.length,
    maxStreak: habits.reduce((m, h) => Math.max(m, h.streak), 0),
    hasGoal: !!(profile.goal_label && profile.goal_date),
    freezesUsedTotal: freezeLog.length,
    distinctCategories: new Set(habits.map(h => h.category || 'Geral')).size,
    accountAgeDays: user.created_at ? Math.floor((Date.now() - new Date(user.created_at).getTime()) / 86400000) : 0,
    ...workoutStats(ws.data || [], wst.data || [], plannedDaysFor(profile.workout_week_log, plannedDays)),
    ...journalStats(jr.data || []),
    goalsCount: goals.length,
    goalsDone: goals.filter(g => g.done_at).length,
    goalStepsDone: gs.count || 0,
    studySessions: (st.data || []).length,
    studyMinutes: (st.data || []).reduce((a, x) => a + x.minutes, 0),
    studyStreakBest: studyStreaks(st.data || [], todayKey()).best,
    studyDays30: daysStudied(st.data || [], todayKey()),
    reviewsDone: reviewsDone || 0,
  };
}

/* Índice de treino (0 a 100), pelas últimas 4 semanas fechadas (segunda a domingo; a semana atual entra quando terminar).
   Três partes com o mesmo peso, baseadas em referências do treino de força:
   Frequência: em cada semana, parte dos grupos musculares treinados em 2 dias ou mais (Schoenfeld e colegas, 2016).
   Séries: em cada semana, séries feitas por grupo contra a referência de 10 séries semanais, sem passar de 100% (Schoenfeld e colegas, 2017).
   Progressão: exercícios feitos nas 4 semanas e nas 4 anteriores; carga maior (ou mais repetições com a mesma carga) vale 100,
   igual vale 50, menor vale 0 (sobrecarga progressiva, ACSM 2009).
   Grupos avaliados: os dos exercícios dos treinos da pessoa (ou, sem treinos, os que ela fez no período). Parte sem dado sai da conta. */
export const INDEX_LEVELS = [
  { min: 0, name: 'Recomeçando' },
  { min: 40, name: 'Em construção' },
  { min: 70, name: 'Firme' },
  { min: 90, name: 'Imparável' },
];
export const INDEX_SETS_REF = 10;

// groupOf(nomeDoExercício) -> grupo muscular ou null
export function workoutIndex(sessions, sets, groupOf, planGroups, today) {
  const thisWeek = mondayKey(today);
  const first = sessions.reduce((m, se) => (!m || se.date_key < m ? se.date_key : m), null);
  const firstWeek = first ? mondayKey(first) : null;
  const weeks = [1, 2, 3, 4].map(i => shiftWeek(thisWeek, -7 * i)).filter(k => firstWeek && k >= firstWeek);
  const prevWeeks = [5, 6, 7, 8].map(i => shiftWeek(thisWeek, -7 * i));
  const sessionById = {};
  sessions.forEach(se => { sessionById[se.id] = se; });

  // por semana e grupo: dias distintos e séries
  const days = {}, count = {};
  const inWin = new Set(weeks), inPrev = new Set(prevWeeks);
  const best = { cur: {}, prev: {} };
  const seenGroups = new Set();
  sets.forEach(st => {
    const se = sessionById[st.session_id];
    if (!se) return;
    const wk = mondayKey(se.date_key);
    const g = groupOf(st.exercise_name);
    if (inWin.has(wk) && g) {
      seenGroups.add(g);
      const key = `${wk}|${g}`;
      (days[key] = days[key] || new Set()).add(se.date_key);
      count[key] = (count[key] || 0) + 1;
    }
    const bucket = inWin.has(wk) ? best.cur : inPrev.has(wk) ? best.prev : null;
    if (bucket) {
      const w = Number(st.weight) || 0, r = st.reps || 0;
      const b = bucket[st.exercise_name];
      if (!b || w > b.w || (w === b.w && r > b.r)) bucket[st.exercise_name] = { w, r };
    }
  });
  const groups = (planGroups && planGroups.length ? planGroups : [...seenGroups]).filter(Boolean);

  let freq = null, vol = null, freqAvg = 0, setsAvg = {};
  if (weeks.length && groups.length) {
    let f = 0, v = 0;
    weeks.forEach(wk => {
      const twice = groups.filter(g => (days[`${wk}|${g}`]?.size || 0) >= 2).length;
      f += twice / groups.length;
      v += groups.reduce((a, g) => a + Math.min((count[`${wk}|${g}`] || 0) / INDEX_SETS_REF, 1), 0) / groups.length;
    });
    freq = Math.round((f / weeks.length) * 100);
    vol = Math.round((v / weeks.length) * 100);
    freqAvg = (f / weeks.length) * groups.length;
    groups.forEach(g => { setsAvg[g] = weeks.reduce((a, wk) => a + (count[`${wk}|${g}`] || 0), 0) / weeks.length; });
  }
  const compared = Object.keys(best.cur).filter(ex => best.prev[ex]);
  let up = 0, same = 0;
  compared.forEach(ex => {
    const c = best.cur[ex], p = best.prev[ex];
    if (c.w > p.w || (c.w === p.w && c.r > p.r)) up++;
    else if (c.w === p.w && c.r === p.r) same++;
  });
  const prog = compared.length ? Math.round(((up + same * 0.5) / compared.length) * 100) : null;

  const fmt = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');
  const avgSets = groups.length ? groups.reduce((a, g) => a + (setsAvg[g] || 0), 0) / groups.length : 0;
  const parts = [
    { key: 'freq', name: 'Frequência', score: freq,
      detail: freq === null ? 'sem treinos no período' : `em média ${fmt(freqAvg)} de ${groups.length} grupos treinados 2 vezes ou mais por semana` },
    { key: 'sets', name: 'Séries por grupo', score: vol,
      detail: vol === null ? 'sem treinos no período' : `média de ${fmt(avgSets)} séries por grupo na semana (referência: ${INDEX_SETS_REF})` },
    { key: 'prog', name: 'Progressão', score: prog,
      detail: prog === null ? 'aparece quando houver exercícios para comparar com as 4 semanas anteriores' : `${up} de ${compared.length} exercícios com carga ou repetições maiores${same ? `, ${same} iguais` : ''}` },
  ];
  const used = parts.filter(p => p.score !== null);
  const value = used.length ? Math.round(used.reduce((a, p) => a + p.score, 0) / used.length) : null;
  let level = INDEX_LEVELS[0];
  INDEX_LEVELS.forEach(l => { if (value !== null && value >= l.min) level = l; });

  // Dica: o grupo com menos séries na média (sugestão, a pessoa decide)
  let tip = null;
  if (value !== null && groups.length) {
    const low = [...groups].sort((a, b) => (setsAvg[a] || 0) - (setsAvg[b] || 0))[0];
    const lowDays = weeks.reduce((a, wk) => a + (days[`${wk}|${low}`]?.size || 0), 0) / weeks.length;
    if ((setsAvg[low] || 0) < INDEX_SETS_REF || lowDays < 2)
      tip = { group: low, sets: setsAvg[low] || 0, days: lowDays, setsRef: INDEX_SETS_REF, daysRef: 2, fmt };
  }
  return { value: weeks.length ? value : null, level, parts, tip };
}
