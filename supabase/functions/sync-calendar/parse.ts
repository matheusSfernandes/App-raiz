// deno-lint-ignore-file no-explicit-any
// Lê um arquivo iCal e devolve os eventos (com repetições expandidas) dentro da janela.
import ICAL from "npm:ical.js@2.2.1";

export type CalEvent = {
  uid: string; title: string; location: string | null; all_day: boolean;
  starts_at: string | null; ends_at: string | null; day_start: string | null; day_end: string | null;
};

const MAX_EVENTS = 3000;
const MAX_STEPS = 40000; // limite de repetições por evento (séries antigas e diárias)

function addDays(date: string, n: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const dateStr = (t: any) =>
  `${t.year}-${String(t.month).padStart(2, "0")}-${String(t.day).padStart(2, "0")}`;

export function parseIcs(text: string, from: Date, to: Date): CalEvent[] {
  const root = new ICAL.Component(ICAL.parse(text));
  // fusos declarados no próprio arquivo (o Google manda VTIMEZONE)
  for (const tz of root.getAllSubcomponents("vtimezone")) {
    try {
      const zone = new ICAL.Timezone(tz);
      if (zone.tzid && !ICAL.TimezoneService.has(zone.tzid)) ICAL.TimezoneService.register(zone);
    } catch { /* fuso ilegível: o horário fica como veio */ }
  }

  const masters = new Map<string, any>();
  const exceptions: any[] = [];
  for (const comp of root.getAllSubcomponents("vevent")) {
    const ev = new ICAL.Event(comp);
    if (!ev.startDate) continue;
    if (ev.isRecurrenceException()) exceptions.push(ev);
    else masters.set(ev.uid, ev);
  }
  for (const ex of exceptions) {
    const m = masters.get(ex.uid);
    if (m) m.relateException(ex); else masters.set(ex.uid + "#" + ex.recurrenceId, ex);
  }

  const fromMs = from.getTime(), toMs = to.getTime();
  const out: CalEvent[] = [];

  function push(item: any, start: any, end: any, key: string) {
    const status = String(item.component.getFirstPropertyValue("status") || "").toUpperCase();
    if (status === "CANCELLED") return;
    const title = (item.summary || "").trim() || "(Sem título)";
    const location = (item.location || "").trim() || null;
    if (start.isDate) {
      const ds = dateStr(start);
      let de = end ? dateStr(end) : addDays(ds, 1);
      if (de <= ds) de = addDays(ds, 1);
      if (new Date(de + "T00:00:00Z").getTime() + 86400000 < fromMs) return;
      if (new Date(ds + "T00:00:00Z").getTime() - 86400000 > toMs) return;
      out.push({ uid: key, title, location, all_day: true, starts_at: null, ends_at: null, day_start: ds, day_end: de });
      return;
    }
    const s = start.toJSDate();
    let e = end ? end.toJSDate() : new Date(s.getTime() + 30 * 60000);
    if (e.getTime() <= s.getTime()) e = new Date(s.getTime() + 30 * 60000);
    if (e.getTime() < fromMs || s.getTime() > toMs) return;
    out.push({ uid: key, title, location, all_day: false, starts_at: s.toISOString(), ends_at: e.toISOString(), day_start: null, day_end: null });
  }

  for (const [uid, ev] of masters) {
    if (out.length >= MAX_EVENTS) break;
    if (!ev.isRecurring()) { push(ev, ev.startDate, ev.endDate, uid); continue; }
    const it = ev.iterator();
    let next: any;
    let steps = 0;
    while ((next = it.next()) && steps++ < MAX_STEPS && out.length < MAX_EVENTS) {
      if (next.toJSDate().getTime() > toMs) break;
      const d = ev.getOccurrenceDetails(next);
      push(d.item, d.startDate, d.endDate, `${uid}#${next.toString()}`);
    }
  }
  return out;
}
