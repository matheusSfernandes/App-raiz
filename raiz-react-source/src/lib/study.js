// Estudos: matérias, minutos e revisões (1, 7 e 30 dias)
import { dateToKey } from './helpers';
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
