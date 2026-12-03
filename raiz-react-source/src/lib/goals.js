// Metas com etapas: tabelas goals e goal_steps
import { sb } from './supabaseClient';
import { todayKey } from './helpers';

export async function loadGoals(userId) {
  const [{ data: goals }, { data: steps }] = await Promise.all([
    sb.from('goals').select('*').eq('user_id', userId).order('created_at'),
    sb.from('goal_steps').select('*').eq('user_id', userId).order('sort').order('created_at'),
  ]);
  return (goals || []).map(g => ({ ...g, steps: (steps || []).filter(s => s.goal_id === g.id) }));
}

export function goalProgress(g) {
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
  if (g.started_at || g.steps.some(s => s.done)) return 'doing';
  return 'todo';
}

// Campos a gravar para mover a meta para uma coluna
export function stageFields(g, stage) {
  const now = new Date().toISOString();
  if (stage === 'done') return { done_at: now, started_at: g.started_at || now };
  if (stage === 'doing') return { done_at: null, started_at: g.started_at || now };
  return { done_at: null, started_at: null };
}
