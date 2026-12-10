// Estudos: matérias, minutos e revisões (1, 7 e 30 dias)
import { dateToKey, todayKey } from './helpers';
import { sb } from './supabaseClient';
import { weekStartKey } from './habits';

export const REVIEW_DAYS = [1, 7, 30];
export const SUBJECT_COLORS = ['#C08A2E', '#4F7CAC', '#4E9A6E', '#8467B0', '#C46A45', '#3F8F8A', '#B5656F', '#8E918A'];
export const STUDY_LIMITS = { subjects: 30, name: 40, goalHours: 60 };

export function addDays(key, n) {
  const d = new Date(key + 'T12:00:00'); d.setDate(d.getDate() + n); return dateToKey(d);
}

export function fmtMin(m) {
  const n = Math.max(0, Math.round(m));
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60), r = n % 60;
  return r ? `${h} h ${String(r).padStart(2, '0')} min` : `${h} h`;
}

// Minutos estudados na semana (domingo a sábado) que contém `key`; opcionalmente de uma só matéria
export function weekMinutes(sessions, key, subjectId = null) {
  const start = weekStartKey(key), end = addDays(start, 6);
  return sessions.reduce((s, x) => (x.date_key >= start && x.date_key <= end && (!subjectId || x.subject_id === subjectId) ? s + x.minutes : s), 0);
}

// 'study:<id da sessão>:<dias>' -> { sessionId, days }
export function parseReview(notes) {
  const m = /^study:([^:]+):(\d+)$/.exec(notes || '');
  return m ? { sessionId: m[1], days: Number(m[2]) } : null;
}

// Dias seguidos estudando: atual (termina hoje ou ontem, para não zerar antes do dia acabar) e maior de todos
export function studyStreaks(sessions, today) {
  const days = [...new Set(sessions.map(x => x.date_key))].sort();
  if (!days.length) return { current: 0, best: 0 };
  let best = 1, run = 1;
  for (let i = 1; i < days.length; i++) {
    run = days[i] === addDays(days[i - 1], 1) ? run + 1 : 1;
    if (run > best) best = run;
  }
  const set = new Set(days);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (set.has(cursor)) { current++; cursor = addDays(cursor, -1); }
  return { current, best };
}

export function daysStudied(sessions, today, window = 30) {
  const from = addDays(today, -(window - 1));
  return new Set(sessions.filter(x => x.date_key >= from && x.date_key <= today).map(x => x.date_key)).size;
}

// Horas por semana (domingo a sábado) nas últimas n semanas, separadas por matéria (subject_id ou null)
export function weeklyBySubject(sessions, today, n = 6) {
  const start = weekStartKey(today);
  return Array.from({ length: n }, (_, i) => {
    const ws = addDays(start, -7 * (n - 1 - i)), we = addDays(ws, 6);
    const bySubject = {};
    let total = 0;
    sessions.forEach(x => {
      if (x.date_key < ws || x.date_key > we) return;
      const k = x.subject_id || '_none';
      bySubject[k] = (bySubject[k] || 0) + x.minutes;
      total += x.minutes;
    });
    return { weekStart: ws, bySubject, total };
  });
}

// Marcadores internos nas notas das tarefas (revisões e estudos agendados): não aparecem para a pessoa
const MARKER = /^(study|plan|planned):/;
export const isStudyMarker = notes => MARKER.test(notes || '');
export const cleanNotes = notes => (isStudyMarker(notes) ? '' : notes || '');

export function addMinutes(hhmm, min) {
  const [h, m] = hhmm.split(':').map(Number);
  const t = Math.min(23 * 60 + 59, h * 60 + m + min);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

// Estudo agendado ('plan:<matéria>:<minutos>') concluído: vira sessão e cria as revisões de 1, 7 e 30 dias
export async function registerStudyPlan(userId, task) {
  const m = /^plan:([^:]*):(\d+)$/.exec(task.notes || '');
  if (!m) return false;
  const name = task.title.replace(/^Estudar:\s*/, '');
  const today = todayKey();
  const { data: ses, error } = await sb.from('study_sessions').insert({
    user_id: userId, subject: name, subject_id: m[1] === '_' ? null : m[1], minutes: Number(m[2]), date_key: today,
  }).select().single();
  if (error) throw error;
  await sb.from('tasks').update({ notes: `planned:${ses.id}` }).eq('id', task.id);
  const rows = REVIEW_DAYS.map(n => ({ user_id: userId, done: false, title: `Revisar: ${name}`, category: 'Estudos', date_key: addDays(today, n), notes: `study:${ses.id}:${n}` }));
  const { error: e2 } = await sb.from('tasks').insert(rows);
  if (e2) throw e2;
  return true;
}
