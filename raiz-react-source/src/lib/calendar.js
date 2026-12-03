// Google Agenda pelo link iCal (só leitura). O link fica guardado no banco e nunca volta
// para o app: aqui só gravamos, removemos, pedimos sincronização e lemos os eventos.
import { sb } from './supabaseClient';
import { dateToKey } from './helpers';

export const CAL_EVENT = 'raiz-calendar-updated'; // avisa Seu dia e Semana para recarregar

const pad = (n) => String(n).padStart(2, '0');
const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
function addDaysKey(key, n) {
  const d = new Date(key + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return dateToKey(d);
}

export async function calendarStatus() {
  const { data, error } = await sb.rpc('raiz_calendar_status');
  if (error) throw error;
  return data || { connected: false };
}

export async function setCalendarUrl(url) {
  const { error } = await sb.rpc('raiz_calendar_set', { p_url: url });
  if (error) throw new Error(/inválido/i.test(error.message) ? 'Cole o link completo, começando com https://' : 'Não deu para salvar o link agora.');
}

export async function removeCalendar() {
  const { error } = await sb.rpc('raiz_calendar_remove');
  if (error) throw error;
  window.dispatchEvent(new Event(CAL_EVENT));
}

// Pede o download ao banco e espera a função gravar os eventos (até ~25 s)
export async function syncCalendarNow({ requestFirst = true } = {}) {
  if (requestFirst) await sb.rpc('raiz_calendar_request');
  for (let i = 0; i < 8; i++) {
    await new Promise(r => setTimeout(r, i === 0 ? 2500 : 3000));
    const { data } = await sb.functions.invoke('sync-calendar', { body: {} });
    if (data?.state === 'pending') continue;
    window.dispatchEvent(new Event(CAL_EVENT));
    return data || {};
  }
  return { pending: true };
}

// Eventos que tocam os dias de fromKey a toKey (inclusive)
export async function loadEvents(userId, fromKey, toKey) {
  const start = new Date(fromKey + 'T00:00:00').toISOString();
  const end = new Date(addDaysKey(toKey, 1) + 'T00:00:00').toISOString();
  const { data, error } = await sb.from('calendar_events')
    .select('id,title,location,all_day,starts_at,ends_at,day_start,day_end')
    .eq('user_id', userId)
    .or(`and(all_day.eq.false,starts_at.lt."${end}",ends_at.gt."${start}"),and(all_day.eq.true,day_start.lte.${toKey},day_end.gt.${fromKey})`)
    .limit(1000);
  if (error) return [];
  return data || [];
}

// Separa os eventos de um dia: dia inteiro e com horário (minutos dentro do dia)
export function eventsForDay(events, dayKey) {
  const dayStart = new Date(dayKey + 'T00:00:00');
  const dayEnd = new Date(addDaysKey(dayKey, 1) + 'T00:00:00');
  const allDay = [], timed = [];
  events.forEach(ev => {
    if (ev.all_day) {
      if (ev.day_start <= dayKey && ev.day_end > dayKey) allDay.push(ev);
      return;
    }
    const s = new Date(ev.starts_at), e = new Date(ev.ends_at || ev.starts_at);
    if (!(s < dayEnd && e > dayStart)) return;
    const from = s < dayStart ? dayStart : s;
    const to = e > dayEnd ? dayEnd : e;
    const sMin = Math.round((from - dayStart) / 60000);
    let eMin = Math.round((to - dayStart) / 60000);
    if (eMin <= sMin) eMin = sMin + 30;
    timed.push({ ev, s: sMin, e: eMin, start: hhmm(s), end: hhmm(e) });
  });
  timed.sort((a, b) => a.s - b.s);
  allDay.sort((a, b) => a.title.localeCompare(b.title));
  return { allDay, timed };
}
