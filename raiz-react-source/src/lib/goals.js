// Metas com etapas: tabelas goals e goal_steps
import { sb } from './supabaseClient';
import { todayKey, dateToKey } from './helpers';

// Última leitura na memória: ao voltar para a tela, as metas aparecem na hora enquanto atualizam.
const lastGoals = new Map();
export const cachedGoals = userId => lastGoals.get(userId) || null;

export async function loadGoals(userId, db = sb) {
  const list = await fetchGoals(userId, db);
  if (db !== sb) return list || []; // cópia do aparelho: não substitui a leitura do servidor
  if (!list) return cachedGoals(userId) || []; // falha na leitura: mantém o que já estava na tela
  lastGoals.set(userId, list);
  return list;
}

async function fetchGoals(userId, db) {
  const [{ data: goals }, { data: steps }] = await Promise.all([
    db.from('goals').select('*').eq('user_id', userId).order('created_at'),
    db.from('goal_steps').select('*').eq('user_id', userId).order('sort').order('created_at'),
  ]);
  if (!goals) return null;
  const list = goals.map(g => ({ ...g, steps: (steps || []).filter(s => s.goal_id === g.id) }));
  if (list.some(g => g.metric)) {
    const [{ data: sessions }, { data: sets }] = await Promise.all([
      db.from('workout_sessions').select('id, date_key').eq('user_id', userId),
      db.from('workout_sets').select('exercise_name, weight').eq('user_id', userId).not('weight', 'is', null),
    ]);
    return withWorkoutProgress(list, sessions || [], sets || []);
  }
  return list;
}

/* ---------- Metas de treino automáticas (avançam sozinhas pelos treinos) ---------- */
export const METRICS = [
  { key: 'treinos', label: 'Número de treinos', hint: 'Conta os treinos concluídos desde que a meta foi criada.' },
  { key: 'semanas', label: 'Treinos por semana', hint: 'Conta as semanas (segunda a domingo) com pelo menos esse número de treinos, desde a semana em que a meta foi criada.' },
  { key: 'carga', label: 'Carga num exercício', hint: 'Usa a maior carga já registrada nesse exercício.' },
];

function mondayOf(key) {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dateToKey(d);
}
const fmtNum = n => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

// Progresso de uma meta automática a partir dos treinos e séries
export function workoutGoalValue(g, sessions, sets) {
  // Dia da criação no horário local (created_at vem em UTC: depois das 21h já seria o dia seguinte)
  const start = g.created_at ? dateToKey(new Date(g.created_at)) : todayKey();
  const target = Number(g.metric_target) || 0;
  if (g.metric === 'treinos') {
    const current = sessions.filter(s => String(s.date_key).slice(0, 10) >= start).length;
    return { current, target, text: `${current} de ${fmtNum(target)} treino${target === 1 ? '' : 's'}` };
  }
  if (g.metric === 'semanas') {
    const per = g.metric_per_week || 1;
    const from = mondayOf(start);
    const count = {};
    sessions.forEach(s => {
      const k = String(s.date_key).slice(0, 10);
      if (k >= from) { const m = mondayOf(k); count[m] = (count[m] || 0) + 1; }
    });
    const current = Object.values(count).filter(n => n >= per).length;
    return { current, target, text: `${current} de ${fmtNum(target)} semana${target === 1 ? '' : 's'} com ${per}+ treino${per === 1 ? '' : 's'}` };
  }
  if (g.metric === 'carga') {
    const name = (g.metric_exercise || '').trim().toLowerCase();
    const current = sets.reduce((m, s) => ((s.exercise_name || '').trim().toLowerCase() === name ? Math.max(m, Number(s.weight) || 0) : m), 0);
    return { current, target, text: `${fmtNum(current)} de ${fmtNum(target)} kg` };
  }
  return null;
}

export function withWorkoutProgress(goals, sessions, sets) {
  return goals.map(g => (g.metric ? { ...g, auto: workoutGoalValue(g, sessions, sets) } : g));
}

// Título sugerido quando a pessoa não escreve um
export function suggestedTitle({ metric, target, perWeek, exercise }) {
  const t = fmtNum(target || 0);
  if (metric === 'treinos') return `Fazer ${t} treinos`;
  if (metric === 'semanas') return `${perWeek || 1} treinos por semana durante ${t} semanas`;
  if (metric === 'carga') return `${exercise || 'Exercício'}: ${t} kg`;
  return '';
}

export function goalProgress(g) {
  if (g.metric && g.auto) {
    const pct = g.auto.target ? Math.min(100, Math.round((g.auto.current / g.auto.target) * 100)) : 0;
    return { total: 0, done: 0, pct, text: g.auto.text, auto: true };
  }
  const total = g.steps.length;
  const done = g.steps.filter(s => s.done).length;
  return { total, done, pct: total ? Math.round((done / total) * 100) : (g.done_at ? 100 : 0) };
}

// "faltam 12 dias", "vence hoje", "atrasada há 3 dias"
export function deadlineLabel(g) {
  if (!g.target_date) return null;
  const t = new Date(g.target_date + 'T12:00:00');
  const today = new Date(todayKey() + 'T12:00:00');
  const days = Math.round((t - today) / 86400000);
  if (days === 0) return { text: 'vence hoje', late: false };
  if (days < 0) return { text: `atrasada há ${-days} ${days === -1 ? 'dia' : 'dias'}`, late: true };
  return { text: `faltam ${days} ${days === 1 ? 'dia' : 'dias'}`, late: false };
}

// Quadro (Etapa 8, passo 4): em que coluna a meta fica
// Concluída = done_at; Em andamento = started_at ou alguma etapa feita; senão Não iniciada
export const GOAL_STAGES = [
  { key: 'todo', label: 'Não iniciadas' },
  { key: 'doing', label: 'Em andamento' },
  { key: 'done', label: 'Concluídas' },
];

export function goalStage(g) {
  if (g.done_at) return 'done';
  if (g.started_at || g.steps.some(s => s.done) || (g.auto && g.auto.current > 0)) return 'doing';
  return 'todo';
}

// Campos a gravar para mover a meta para uma coluna
export function stageFields(g, stage) {
  const now = new Date().toISOString();
  if (stage === 'done') return { done_at: now, started_at: g.started_at || now };
  if (stage === 'doing') return { done_at: null, started_at: g.started_at || now };
  return { done_at: null, started_at: null };
}

// Depois de concluir um treino: marca como concluídas as metas automáticas que este treino fez chegar a 100%.
// Uma meta reaberta que já estava em 100% antes do treino não é concluída de novo.
export async function completeWorkoutGoals(userId, sessionId) {
  const { data: goals } = await sb.from('goals').select('*').eq('user_id', userId).not('metric', 'is', null).is('done_at', null);
  if (!goals?.length) return [];
  const [{ data: sessions }, { data: sets }] = await Promise.all([
    sb.from('workout_sessions').select('id, date_key').eq('user_id', userId),
    sb.from('workout_sets').select('session_id, exercise_name, weight').eq('user_id', userId).not('weight', 'is', null),
  ]);
  const ss = sessions || [], st = sets || [];
  const ssBefore = ss.filter(s => s.id !== sessionId), stBefore = st.filter(s => s.session_id !== sessionId);
  const reached = goals.filter(g => {
    const after = workoutGoalValue(g, ss, st), before = workoutGoalValue(g, ssBefore, stBefore);
    return after && before && after.target && after.current >= after.target && before.current < before.target;
  });
  const now = new Date().toISOString();
  for (const g of reached) await sb.from('goals').update({ done_at: now, started_at: g.started_at || now }).eq('id', g.id);
  return reached.map(g => g.title);
}
