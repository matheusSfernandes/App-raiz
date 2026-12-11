// Raiz API v2: tarefas, habitos, estudos, treino, compromissos e metas do dia,
// para agentes autorizados pelo Matheus.
// Base: https://<projeto>.supabase.co/functions/v1/raiz-api
// Auth: Authorization: Bearer <chave do agente>. Cada agente tem a sua
// propria chave, com rotulo, na tabela public.api_keys (so o hash fica
// guardado). A funcao valida o hash, identifica o agente e opera sempre
// com o user_id da chave, nunca com user_id vindo do pedido. Uma chave
// pertence a uma so conta: a chave do Kafka so ve a conta principal do
// Matheus, nunca a conta de teste e nunca a conta de outra pessoa.
// Escopo v2: o valor "tasks" na tabela api_keys cobre tarefas, habitos,
// metas e leitura de estudos e do dia. Nao ha valor novo de escopo e
// nenhuma mudanca de banco na v2: o recalculo da sequencia de habito e
// feito aqui dentro da funcao, com a mesma regra do front-end.
// Datas sao date_key AAAA-MM-DD no fuso America/Sao_Paulo, nunca UTC.
// Tarefas de estudo (marcadores plan:/study:/planned: em notes) nao
// podem ser criadas nem concluidas por aqui: concluir uma delas sem
// replicar registerStudyPlan deixaria as revisoes de 1/7/30 dias sem criar.
// Estudos entram so como leitura. Nao ha DELETE e nao se cria nem apaga
// habito nem meta pela API.
// Segue o padrao das funcoes existentes (send-reminders, sync-calendar):
// Deno.serve, cliente service_role e segredos no Vault via raiz_get_secret.
// Nada aqui aplica mudanca no banco: o deploy e passo do Claude, descrito
// em docs/API.md.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const TZ = "America/Sao_Paulo";
const CATEGORIES = ["Geral", "Trabalho", "Saúde", "Estudos", "Finanças", "Alimentação", "Pessoal", "Lazer"];
const PRIORITIES = ["alta", "media", "baixa", "none"];
const HORIZONS = ["entrada", "semana", "mes", "nao_urgente"];
const TASK_FIELDS = "id,title,notes,category,date_key,start_time,end_time,priority,flagged,done,recurring_id,horizon";
const HABIT_FIELDS = "id,name,category,time,days_of_week,weekly_target,target,unit,streak,last_done,created_at";
const GOAL_FIELDS = "id,title,notes,category,target_date,done_at,started_at,created_at,metric,metric_target,metric_per_week,metric_exercise";
const STEP_FIELDS = "id,goal_id,title,done,done_at,sort";
const SUBJECT_FIELDS = "id,name,color,weekly_goal_min,active,created_at";
const SESSION_FIELDS = "id,subject,subject_id,minutes,date_key,note";
const STUDY_MARKER = /(^|\n)\s*(plan|study|planned):/i;
const PLAN_RE = /^plan:([^:]*):(\d+)$/;
const REVIEW_RE = /^study:([^:]+):(\d+)$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const fail = (status: number, error: string) => reply({ error }, status);

// Data e hora locais em America/Sao_Paulo, como em send-reminders.
function localNow(tz = TZ) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23",
    }).formatToParts(new Date()).map((p) => [p.type, p.value]),
  );
  const dateKey = `${parts.year}-${parts.month}-${parts.day}`;
  const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
  return { dateKey, dow, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

function shiftKey(key: string, days: number) {
  const d = new Date(key + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function dateToKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dowOf(key: string) {
  return new Date(key + "T12:00:00").getDay();
}

function isRealDate(key: string) {
  if (!DATE_RE.test(key)) return false;
  const d = new Date(key + "T12:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === key;
}

function isStudyTask(t: { notes?: string | null }) {
  return STUDY_MARKER.test(t.notes || "");
}

function toMin(hhmm?: string | null) {
  if (!hhmm || !TIME_RE.test(hhmm)) return null;
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

type ApiKey = { id: string; label: string; scope: string | null; user_id: string; revoked_at: string | null };

// Valida a chave pelo hash na tabela api_keys e devolve quem esta chamando.
// Revogar e so preencher revoked_at na linha do agente: os outros seguem.
// Na v2, o escopo "tasks" cobre tarefas, habitos, metas e leitura de
// estudos e do dia. Nenhum valor novo de escopo foi criado.
async function authenticate(req: Request): Promise<ApiKey | Response> {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return fail(401, "Falta a chave de API no header Authorization: Bearer <chave>.");
  let hash: string;
  try {
    hash = await sha256Hex(token);
  } catch {
    return fail(401, "Chave de API invalida.");
  }
  const { data, error } = await sb.from("api_keys")
    .select("id,label,scope,user_id,revoked_at")
    .eq("key_hash", hash)
    .maybeSingle();
  if (error) {
    console.error("raiz-api auth", error);
    return fail(503, "API ainda nao configurada: falta aplicar o SQL da tabela api_keys (sql/2026-12-10-raiz-api.sql).");
  }
  if (!data || data.revoked_at) return fail(401, "Chave de API invalida ou revogada.");
  const key = data as ApiKey;
  if (key.scope && key.scope !== "*" && key.scope !== "tasks" && key.scope !== "day") {
    return fail(403, `A chave do agente ${key.label} nao tem o escopo tasks.`);
  }
  // Registra o ultimo uso. Se falhar, o pedido continua: o registro nao pode quebrar a leitura.
  sb.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", key.id)
    .then(({ error: uerr }: { error: unknown }) => { if (uerr) console.error("raiz-api last_used_at", uerr); });
  return key;
}

function serializeTask(t: Record<string, unknown>) {
  return { ...t, is_study: isStudyTask(t as { notes?: string | null }) };
}

// Mesma regra do front-end (lib/recurring.js): cria, para a data, as tarefas
// das regras recorrentes que caem nela e ainda nao existem. So vale para
// hoje ou datas futuras, e o indice unico tasks_recurring_date_uniq evita duplicata.
function recurrenceMatches(r: Record<string, unknown>, dateKey: string) {
  if (!r.active || dateKey < String(r.start_date || "")) return false;
  if (((r.skip_dates as string[]) || []).includes(dateKey)) return false;
  const d = new Date(dateKey + "T12:00:00");
  if (r.rule === "daily") return true;
  if (r.rule === "weekly") return ((r.days_of_week as number[]) || []).includes(d.getDay());
  if (r.rule === "monthly") {
    const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return d.getDate() === Math.min(Number(r.day_of_month), lastDay);
  }
  return false;
}

async function materializeRecurring(userId: string, dateKey: string) {
  const today = localNow().dateKey;
  if (dateKey < today) return;
  const { data: rules, error } = await sb.from("recurring_tasks").select("*").eq("user_id", userId);
  if (error || !rules?.length) return;
  const due = (rules as Record<string, unknown>[]).filter((r) => recurrenceMatches(r, dateKey));
  if (!due.length) return;
  const { data: existing } = await sb.from("tasks").select("recurring_id")
    .eq("user_id", userId).eq("date_key", dateKey)
    .in("recurring_id", due.map((r) => r.id as string));
  const have = new Set((existing || []).map((t) => t.recurring_id));
  for (const r of due.filter((x) => !have.has(x.id as string))) {
    const { error: ierr } = await sb.from("tasks").insert({
      user_id: userId, recurring_id: r.id, date_key: dateKey, done: false,
      title: r.title, notes: r.notes, category: r.category || "Geral",
      priority: r.priority || "none", start_time: r.start_time || "",
      end_time: r.end_time || "", flagged: false,
    });
    if (ierr && ierr.code !== "23505") console.error("raiz-api materialize", ierr);
  }
}

async function listTasks(userId: string, from: string, to: string, done: boolean | null) {
  let q = sb.from("tasks").select(TASK_FIELDS)
    .eq("user_id", userId).gte("date_key", from).lte("date_key", to)
    .order("start_time", { ascending: true, nullsFirst: false }).order("title", { ascending: true });
  if (done !== null) q = q.eq("done", done);
  const { data, error } = await q.limit(100);
  if (error) throw error;
  return (data || []).map(serializeTask);
}

function parseQuery(req: Request) {
  return new URL(req.url).searchParams;
}

function parseLimit(params: URLSearchParams) {
  const n = Number(params.get("limit") || "100");
  return Number.isFinite(n) ? Math.min(100, Math.max(1, Math.floor(n))) : 100;
}

async function readJson(req: Request): Promise<Record<string, unknown> | Response> {
  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400, "O corpo precisa ser um objeto JSON.");
    return body as Record<string, unknown>;
  } catch {
    return fail(400, "Corpo JSON invalido.");
  }
}

function cleanTime(v: unknown): string | null {
  if (v === undefined || v === null || v === "") return "";
  if (typeof v !== "string" || !TIME_RE.test(v)) return null;
  return v;
}

// ---- Habitos (port da regra de lib/habits.js e de recomputeHabitRow) ----
// A fonte da verdade e habit_logs. A sequencia (streak) e o ultimo dia
// feito (last_done) sao recalculados aqui a partir dos registros, com a
// mesma regra do front-end, incluindo os dias protegidos por congelamento
// em profiles.freeze_log ("AAAA-MM-DD|id_do_habito").
// O que a API nao replica: o consumo de congelamento ao abrir o app
// (checkStreakBreaks), que so o app faz. Se uma sequencia quebrar, o app
// protege ou zera na proxima abertura, como antes.
function isFlexible(h: Record<string, unknown>) { return !!h.weekly_target; }
function isNumericHabit(h: Record<string, unknown>) { return h.target != null && Number(h.target) > 0; }

function weekStartKey(dateKey: string) {
  const d = new Date(dateKey + "T12:00:00");
  d.setDate(d.getDate() - d.getDay());
  return dateToKey(d);
}

function createdKey(h: Record<string, unknown>) {
  return h.created_at ? dateToKey(new Date(String(h.created_at))) : "0000-00-00";
}

function dayStreakEndingAt(h: Record<string, unknown>, ok: Set<string>, endKey: string, todayKeyStr: string) {
  const days = (h.days_of_week as number[]) || ALL_DAYS;
  const created = createdKey(h);
  const cursor = new Date(endKey + "T12:00:00");
  let streak = 0, first = true;
  for (let i = 0; i < 2000; i++) {
    const key = dateToKey(cursor);
    if (key < created) break;
    if (days.includes(cursor.getDay())) {
      if (ok.has(key)) streak++;
      else if (!(first && key === todayKeyStr)) break;
      first = false;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function weekCounts(ok: Set<string>) {
  const counts: Record<string, number> = {};
  ok.forEach((k) => { const w = weekStartKey(k); counts[w] = (counts[w] || 0) + 1; });
  return counts;
}

function weekStreakEndingAt(h: Record<string, unknown>, ok: Set<string>, endKey: string, todayKeyStr: string) {
  const counts = weekCounts(ok);
  const createdWeek = weekStartKey(createdKey(h) === "0000-00-00" ? "2000-01-02" : createdKey(h));
  const cursor = new Date(weekStartKey(endKey) + "T12:00:00");
  const currentWeek = weekStartKey(todayKeyStr);
  let streak = 0;
  for (let i = 0; i < 300; i++) {
    const w = dateToKey(cursor);
    if (w < createdWeek) break;
    if ((counts[w] || 0) >= Number(h.weekly_target)) streak++;
    else if (w !== currentWeek) break;
    cursor.setDate(cursor.getDate() - 7);
  }
  return streak;
}

function currentStreak(h: Record<string, unknown>, ok: Set<string>, todayKeyStr: string) {
  return isFlexible(h) ? weekStreakEndingAt(h, ok, todayKeyStr, todayKeyStr) : dayStreakEndingAt(h, ok, todayKeyStr, todayKeyStr);
}

async function recomputeHabit(userId: string, habit: Record<string, unknown>, freezeLog: string[]) {
  const { data: logs } = await sb.from("habit_logs").select("date_key")
    .eq("habit_id", habit.id).order("date_key", { ascending: false }).limit(1000);
  const ok = new Set<string>((logs || []).map((l: { date_key: string }) => l.date_key));
  (freezeLog || []).forEach((entry) => {
    const [date, hid] = String(entry).split("|");
    if (hid === habit.id) ok.add(date);
  });
  const today = localNow().dateKey;
  const streak = currentStreak(habit, ok, today);
  const lastDone = [...ok].filter((k) => k <= today).sort().pop() || null;
  if (streak !== habit.streak || lastDone !== habit.last_done) {
    await sb.from("habits").update({ streak, last_done: lastDone }).eq("id", habit.id);
  }
  const weekStart = weekStartKey(today);
  const week_count = (logs || []).filter((l) => (l.date_key as string) >= weekStart && (l.date_key as string) <= today).length;
  return { ...habit, streak, last_done: lastDone, week_count };
}

async function getFreezeLog(userId: string) {
  const { data } = await sb.from("profiles").select("freeze_log").eq("id", userId).maybeSingle();
  return (data?.freeze_log as string[]) || [];
}

// Habito vale para uma data: flexivel aparece enquanto a meta da semana
// nao foi batida naquela semana, ou se foi feito naquela data; de dias
// fixos, quando o dia da semana esta programado. Nunca antes da criacao.
function habitDueOn(h: Record<string, unknown>, dateKey: string, doneThatDay: boolean, weekCount: number) {
  if (createdKey(h) > dateKey) return false;
  if (isFlexible(h)) return doneThatDay || weekCount < Number(h.weekly_target);
  return ((h.days_of_week as number[]) || ALL_DAYS).includes(dowOf(dateKey));
}

function decorateHabit(h: Record<string, unknown>, doneThatDay: boolean, progressToday: number, weekCount: number) {
  const done = isNumericHabit(h) ? progressToday >= Number(h.target) : doneThatDay;
  return {
    id: h.id, name: h.name, category: h.category, time: h.time,
    days_of_week: h.days_of_week, weekly_target: h.weekly_target,
    target: h.target, unit: h.unit, streak: h.streak, last_done: h.last_done,
    created_at: h.created_at, done_today: done, progress_today: progressToday,
    week_count: weekCount,
  };
}

async function listHabitsData(userId: string, dateKey: string) {
  const today = localNow().dateKey;
  const { data: habits, error } = await sb.from("habits").select(HABIT_FIELDS)
    .eq("user_id", userId).order("created_at");
  if (error) throw error;
  let list = (habits || []) as Record<string, unknown>[];
  // No dia de hoje, o recalculo mantem streak e last_done frescos, como
  // o app faz ao abrir. Em datas passadas ou futuras, so leitura.
  if (dateKey === today) {
    const freezeLog = await getFreezeLog(userId);
    list = await Promise.all(list.map((h) => recomputeHabit(userId, h, freezeLog)));
  }
  const ws = weekStartKey(dateKey);
  const [{ data: logsToday }, { data: progressToday }, { data: weekLogs }] = await Promise.all([
    sb.from("habit_logs").select("habit_id").eq("user_id", userId).eq("date_key", dateKey),
    sb.from("habit_progress").select("habit_id,value").eq("user_id", userId).eq("date_key", dateKey),
    sb.from("habit_logs").select("habit_id,date_key").eq("user_id", userId).gte("date_key", ws).lte("date_key", dateKey),
  ]);
  const doneSet = new Set((logsToday || []).map((l) => l.habit_id as string));
  const progressMap: Record<string, number> = {};
  (progressToday || []).forEach((p) => { progressMap[p.habit_id as string] = Number(p.value); });
  const weekCountMap: Record<string, number> = {};
  (weekLogs || []).forEach((l) => { weekCountMap[l.habit_id as string] = (weekCountMap[l.habit_id as string] || 0) + 1; });
  return list
    .filter((h) => habitDueOn(h, dateKey, doneSet.has(h.id as string), weekCountMap[h.id as string] || 0))
    .map((h) => decorateHabit(h, doneSet.has(h.id as string), progressMap[h.id as string] || 0, weekCountMap[h.id as string] || 0));
}

async function handleListHabits(key: ApiKey, req: Request) {
  const params = parseQuery(req);
  const date = params.get("date") || localNow().dateKey;
  if (!isRealDate(date)) return fail(400, "date precisa ser AAAA-MM-DD.");
  try {
    const items = await listHabitsData(key.user_id, date);
    return reply({ date, agent: key.label, count: items.length, habits: items.slice(0, parseLimit(params)) });
  } catch (e) {
    console.error("raiz-api habits list", e);
    return fail(500, "Nao deu para listar os habitos agora.");
  }
}

async function handleHabitDone(key: ApiKey, req: Request, id: string) {
  if (!UUID_RE.test(id)) return fail(400, "O id do habito precisa ser um UUID.");
  const body = await readJson(req);
  if (body instanceof Response) return body;
  if (typeof body.done !== "boolean") return fail(400, "done precisa ser true ou false.");
  const dateKey = body.date_key === undefined ? localNow().dateKey : body.date_key;
  if (typeof dateKey !== "string" || !isRealDate(dateKey)) return fail(400, "date_key precisa ser AAAA-MM-DD.");
  const { data: habit, error: ferr } = await sb.from("habits").select(HABIT_FIELDS)
    .eq("user_id", key.user_id).eq("id", id).maybeSingle();
  if (ferr) { console.error("raiz-api habit read", ferr); return fail(500, "Nao deu para ler o habito agora."); }
  if (!habit) return fail(404, "Habito nao encontrado.");
  if (body.done) {
    const { error } = await sb.from("habit_logs").upsert(
      { user_id: key.user_id, habit_id: id, date_key: dateKey }, { onConflict: "habit_id,date_key" });
    if (error) { console.error("raiz-api habit done", error); return fail(500, "Nao deu para marcar o habito agora."); }
  } else {
    const { error } = await sb.from("habit_logs").delete().eq("habit_id", id).eq("date_key", dateKey);
    if (error) { console.error("raiz-api habit undone", error); return fail(500, "Nao deu para desmarcar o habito agora."); }
  }
  const row = await recomputeHabit(key.user_id, habit as Record<string, unknown>, await getFreezeLog(key.user_id));
  const items = await listHabitsData(key.user_id, dateKey);
  const decorated = items.find((h) => h.id === id) || decorateHabit(row, !!body.done, 0, Number(row.week_count) || 0);
  return reply({ ...decorated, date_key: dateKey });
}

async function handleHabitProgress(key: ApiKey, req: Request, id: string) {
  if (!UUID_RE.test(id)) return fail(400, "O id do habito precisa ser um UUID.");
  const body = await readJson(req);
  if (body instanceof Response) return body;
  if (typeof body.value !== "number" || !Number.isFinite(body.value)) {
    return fail(400, "value precisa ser um numero: a quantidade a somar (use negativo para tirar).");
  }
  const dateKey = body.date_key === undefined ? localNow().dateKey : body.date_key;
  if (typeof dateKey !== "string" || !isRealDate(dateKey)) return fail(400, "date_key precisa ser AAAA-MM-DD.");
  const { data: habit, error: ferr } = await sb.from("habits").select(HABIT_FIELDS)
    .eq("user_id", key.user_id).eq("id", id).maybeSingle();
  if (ferr) { console.error("raiz-api habit read", ferr); return fail(500, "Nao deu para ler o habito agora."); }
  if (!habit) return fail(404, "Habito nao encontrado.");
  if (!isNumericHabit(habit as Record<string, unknown>)) {
    return fail(400, "Esse habito nao e por quantidade: use /done para marcar o dia.");
  }
  const { data: row } = await sb.from("habit_progress").select("value")
    .eq("habit_id", id).eq("date_key", dateKey).maybeSingle();
  const before = Number(row?.value || 0);
  const value = Math.min(1000000, Math.max(0, before + Number(body.value)));
  const { error } = await sb.from("habit_progress").upsert(
    { user_id: key.user_id, habit_id: id, date_key: dateKey, value, updated_at: new Date().toISOString() },
    { onConflict: "habit_id,date_key" });
  if (error) { console.error("raiz-api habit progress", error); return fail(500, "Nao deu para somar o progresso agora."); }
  // Mesma regra do front-end: ao bater a meta, o dia conta como feito;
  // ao baixar de novo, deixa de contar.
  const target = Number((habit as Record<string, unknown>).target);
  const wasDone = before >= target, isDone = value >= target;
  if (wasDone !== isDone) {
    if (isDone) {
      await sb.from("habit_logs").upsert(
        { user_id: key.user_id, habit_id: id, date_key: dateKey }, { onConflict: "habit_id,date_key" });
    } else {
      await sb.from("habit_logs").delete().eq("habit_id", id).eq("date_key", dateKey);
    }
  }
  const updated = await recomputeHabit(key.user_id, habit as Record<string, unknown>, await getFreezeLog(key.user_id));
  const items = await listHabitsData(key.user_id, dateKey);
  const decorated = items.find((h) => h.id === id) || decorateHabit(updated, isDone, value, Number(updated.week_count) || 0);
  return reply({ ...decorated, date_key: dateKey });
}

// ---- Metas (port da regra de lib/goals.js, so leitura) ----
function mondayOf(key: string) {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dateToKey(d);
}

function workoutGoalValue(g: Record<string, unknown>, sessions: Record<string, unknown>[], sets: Record<string, unknown>[]) {
  const start = g.created_at ? dateToKey(new Date(String(g.created_at))) : localNow().dateKey;
  const target = Number(g.metric_target) || 0;
  if (g.metric === "treinos") {
    const current = sessions.filter((s) => String(s.date_key).slice(0, 10) >= start).length;
    return { current, target, text: `${current} de ${target} treino${target === 1 ? "" : "s"}` };
  }
  if (g.metric === "semanas") {
    const per = Number(g.metric_per_week) || 1;
    const from = mondayOf(start);
    const count: Record<string, number> = {};
    sessions.forEach((s) => {
      const k = String(s.date_key).slice(0, 10);
      if (k >= from) { const m = mondayOf(k); count[m] = (count[m] || 0) + 1; }
    });
    const current = Object.values(count).filter((n) => n >= per).length;
    return { current, target, text: `${current} de ${target} semana${target === 1 ? "" : "s"} com ${per}+ treino${per === 1 ? "" : "s"}` };
  }
  if (g.metric === "carga") {
    const name = String(g.metric_exercise || "").trim().toLowerCase();
    const current = sets.reduce((m, s) => ((String(s.exercise_name || "").trim().toLowerCase() === name) ? Math.max(m, Number(s.weight) || 0) : m), 0);
    return { current, target, text: `${current} de ${target} kg` };
  }
  return null;
}

function goalProgress(g: Record<string, unknown>) {
  if (g.metric && g.auto) {
    const auto = g.auto as { target: number; current: number; text: string };
    const pct = auto.target ? Math.min(100, Math.round((auto.current / auto.target) * 100)) : 0;
    return { total: 0, done: 0, pct, text: auto.text, auto: true };
  }
  const steps = (g.steps as Record<string, unknown>[]) || [];
  const total = steps.length;
  const done = steps.filter((s) => s.done).length;
  return { total, done, pct: total ? Math.round((done / total) * 100) : (g.done_at ? 100 : 0) };
}

function deadlineLabel(g: Record<string, unknown>, today: string) {
  if (!g.target_date) return null;
  const t = new Date(String(g.target_date) + "T12:00:00");
  const now = new Date(today + "T12:00:00");
  const days = Math.round((t.getTime() - now.getTime()) / 86400000);
  if (days === 0) return { text: "vence hoje", late: false, days: 0 };
  if (days < 0) return { text: `atrasada ha ${-days} ${days === -1 ? "dia" : "dias"}`, late: true, days };
  return { text: `faltam ${days} ${days === 1 ? "dia" : "dias"}`, late: false, days };
}

function goalStage(g: Record<string, unknown>) {
  if (g.done_at) return "done";
  const steps = (g.steps as Record<string, unknown>[]) || [];
  if (g.started_at || steps.some((s) => s.done) || ((g.auto as { current: number } | null)?.current || 0) > 0) return "doing";
  return "todo";
}

async function loadGoalsData(userId: string) {
  const today = localNow().dateKey;
  const [{ data: goals }, { data: steps }] = await Promise.all([
    sb.from("goals").select(GOAL_FIELDS).eq("user_id", userId).order("created_at"),
    sb.from("goal_steps").select(STEP_FIELDS).eq("user_id", userId).order("sort").order("created_at"),
  ]);
  const list: Record<string, unknown>[] = ((goals || []) as Record<string, unknown>[]).map((g) => ({
    ...g, steps: ((steps || []) as Record<string, unknown>[]).filter((s) => s.goal_id === g.id),
  }));
  if (list.some((g) => g.metric)) {
    const [{ data: sessions }, { data: sets }] = await Promise.all([
      sb.from("workout_sessions").select("id,date_key").eq("user_id", userId),
      sb.from("workout_sets").select("session_id,exercise_name,weight").eq("user_id", userId).not("weight", "is", null),
    ]);
    list.forEach((g) => {
      if (g.metric) g.auto = workoutGoalValue(g, (sessions || []) as Record<string, unknown>[], (sets || []) as Record<string, unknown>[]);
    });
  }
  return list.map((g) => ({
    id: g.id, title: g.title, notes: g.notes, category: g.category,
    target_date: g.target_date, done_at: g.done_at, started_at: g.started_at,
    created_at: g.created_at, metric: g.metric || null,
    metric_target: g.metric_target ?? null, metric_per_week: g.metric_per_week ?? null,
    metric_exercise: g.metric_exercise ?? null,
    steps: (g.steps as Record<string, unknown>[]).map((s) => ({ id: s.id, title: s.title, done: s.done, done_at: s.done_at, sort: s.sort })),
    progress: goalProgress(g), deadline: deadlineLabel(g, today), stage: goalStage(g),
  }));
}

async function handleListGoals(key: ApiKey, req: Request) {
  const params = parseQuery(req);
  const status = params.get("status");
  if (status !== null && !["todo", "doing", "done"].includes(status)) {
    return fail(400, "status precisa ser todo, doing ou done.");
  }
  try {
    const goals = await loadGoalsData(key.user_id);
    const filtered = status ? goals.filter((g) => g.stage === status) : goals;
    const { data: profile } = await sb.from("profiles").select("goal_label,goal_date").eq("id", key.user_id).maybeSingle();
    const today = localNow().dateKey;
    let profile_goal = null;
    if (profile && (profile.goal_label || profile.goal_date)) {
      const days = profile.goal_date
        ? Math.round((new Date(String(profile.goal_date) + "T12:00:00").getTime() - new Date(today + "T12:00:00").getTime()) / 86400000)
        : null;
      profile_goal = { label: profile.goal_label || null, date: profile.goal_date || null, days };
    }
    return reply({ agent: key.label, count: filtered.length, goals: filtered.slice(0, parseLimit(params)), profile_goal });
  } catch (e) {
    console.error("raiz-api goals list", e);
    return fail(500, "Nao deu para listar as metas agora.");
  }
}

// ---- Estudos (so leitura; concluir estudo pela API continua proibido) ----
// Revisoes e estudos agendados sao tarefas com marcadores em notes
// (study:<sessao>:<dias> e plan:<materia>:<minutos>), como em lib/study.js.
// Sessoes ficam em study_sessions e materias em study_subjects.
async function loadStudyData(userId: string, dateKey: string) {
  const ws = weekStartKey(dateKey);
  const we = shiftKey(ws, 6);
  const [{ data: subjects }, { data: sessions }, { data: weekSessions }] = await Promise.all([
    sb.from("study_subjects").select(SUBJECT_FIELDS).eq("user_id", userId).order("created_at"),
    sb.from("study_sessions").select(SESSION_FIELDS).eq("user_id", userId).eq("date_key", dateKey).order("created_at"),
    sb.from("study_sessions").select("subject_id,subject,minutes").eq("user_id", userId).gte("date_key", ws).lte("date_key", we),
  ]);
  const dayTasks = await listTasks(userId, dateKey, dateKey, null);
  const reviews = dayTasks.filter((t) => REVIEW_RE.test(String(t.notes || ""))).map((t) => {
    const m = REVIEW_RE.exec(String(t.notes || ""))!;
    return { ...t, session_id: m[1], review_days: Number(m[2]) };
  });
  const plans = dayTasks.filter((t) => PLAN_RE.test(String(t.notes || ""))).map((t) => {
    const m = PLAN_RE.exec(String(t.notes || ""))!;
    return { ...t, subject_id: m[1] === "_" ? null : m[1], minutes: Number(m[2]) };
  });
  const minutesBySubject: Record<string, number> = {};
  (weekSessions || []).forEach((s) => {
    const k = (s.subject_id as string) || "_none";
    minutesBySubject[k] = (minutesBySubject[k] || 0) + Number(s.minutes);
  });
  const minutesToday = ((sessions || []) as Record<string, unknown>[]).reduce((s, x) => s + Number(x.minutes), 0);
  return {
    date: dateKey,
    minutes_today: minutesToday,
    sessions_today: sessions || [],
    reviews,
    plans,
    subjects: ((subjects || []) as Record<string, unknown>[]).map((s) => ({
      id: s.id, name: s.name, color: s.color, weekly_goal_min: s.weekly_goal_min,
      active: s.active, weekly_minutes: minutesBySubject[s.id as string] || 0,
    })),
  };
}

async function handleStudy(key: ApiKey, req: Request) {
  const params = parseQuery(req);
  const date = params.get("date") || localNow().dateKey;
  if (!isRealDate(date)) return fail(400, "date precisa ser AAAA-MM-DD.");
  try {
    const study = await loadStudyData(key.user_id, date);
    return reply({ agent: key.label, ...study });
  } catch (e) {
    console.error("raiz-api study", e);
    return fail(500, "Nao deu para ler os estudos agora.");
  }
}

// ---- Seu dia (v2: tarefas, habitos, estudos, treino, compromissos, metas) ----
async function handleDay(key: ApiKey, req: Request) {
  const params = parseQuery(req);
  const date = params.get("date") || localNow().dateKey;
  if (!isRealDate(date)) return fail(400, "date precisa ser AAAA-MM-DD.");
  const userId = key.user_id;
  await materializeRecurring(userId, date);

  const tasks = await listTasks(userId, date, date, null);
  const habits = await listHabitsData(userId, date);
  const study = await loadStudyData(userId, date);
  const { data: events } = await sb.from("calendar_events")
    .select("id,title,location,all_day,starts_at,ends_at,day_start,day_end")
    .eq("user_id", userId).lte("day_start", date).gte("day_end", date)
    .order("starts_at", { ascending: true });

  // Treino do dia, so leitura, como em send-reminders. O dia da semana
  // e o da data pedida, nao o de hoje (correcao da v1).
  const now = localNow();
  const dow = dowOf(date);
  let workout: Record<string, unknown> | null = null;
  const { data: sch } = await sb.from("workout_schedule")
    .select("plan_id,start_time").eq("user_id", userId).eq("weekday", dow).maybeSingle();
  if (sch?.plan_id) {
    const { data: plan } = await sb.from("workout_plans")
      .select("id,name,start_time").eq("id", sch.plan_id).maybeSingle();
    if (plan) {
      const { data: done } = await sb.from("workout_sessions").select("id")
        .eq("user_id", userId).eq("date_key", date).limit(1);
      const { data: exercises } = await sb.from("workout_plan_exercises")
        .select("name,target_sets,target_reps,position").eq("plan_id", plan.id).order("position");
      workout = {
        plan_id: plan.id, name: plan.name, start: sch.start_time || plan.start_time || null,
        done: (done || []).length > 0,
        exercises: (exercises || []).map((x) => ({ name: x.name, sets: x.target_sets, reps: x.target_reps })),
      };
    }
  }

  // Metas com data: vencem hoje, atrasadas e as proximas 7 dias.
  const goals = await loadGoalsData(userId);
  const dueToday = goals.filter((g) => g.target_date === date && !g.done_at);
  const overdue = goals.filter((g) => g.target_date && g.target_date < date && !g.done_at);
  const upcoming = goals.filter((g) => g.target_date && g.target_date > date && g.target_date <= shiftKey(date, 7) && !g.done_at);
  const { data: profile } = await sb.from("profiles").select("goal_label,goal_date").eq("id", userId).maybeSingle();
  let profile_goal = null;
  if (profile && (profile.goal_label || profile.goal_date)) {
    const days = profile.goal_date
      ? Math.round((new Date(String(profile.goal_date) + "T12:00:00").getTime() - new Date(date + "T12:00:00").getTime()) / 86400000)
      : null;
    profile_goal = { label: profile.goal_label || null, date: profile.goal_date || null, days };
  }

  // Proxima tarefa com horario (mesma regra da v1, so tarefas).
  const timed = tasks.filter((t) => toMin(t.start_time as string) !== null && !t.done);
  const next = timed
    .map((t) => ({ t, end: toMin(t.end_time as string) ?? (toMin(t.start_time as string)! + 30) }))
    .filter((x) => date === now.dateKey ? x.end > now.minutes : true)
    .sort((a, b) => a.end - b.end)[0]?.t || null;

  // Proximo compromisso do dia, de qualquer tipo: tarefa, habito com hora
  // ou treino. Eventos da agenda nao entram aqui porque o horario deles
  // vem com fuso e nao e HH:MM.
  const candidates: { type: string; id?: string; title: string; start_time: string; end: number }[] = [];
  timed.forEach((t) => candidates.push({
    type: "task", id: t.id as string, title: t.title as string, start_time: t.start_time as string,
    end: toMin(t.end_time as string) ?? (toMin(t.start_time as string)! + 30),
  }));
  habits.filter((h) => h.time && !h.done_today).forEach((h) => candidates.push({
    type: "habit", id: h.id as string, title: h.name as string, start_time: h.time as string,
    end: (toMin(h.time as string) || 0) + 30,
  }));
  if (workout && workout.start && !workout.done) candidates.push({
    type: "workout", title: `Treino ${workout.name}`, start_time: workout.start as string,
    end: (toMin(workout.start as string) || 0) + 60,
  });
  const nextAny = candidates
    .filter((c) => date === now.dateKey ? c.end > now.minutes : true)
    .sort((a, b) => a.end - b.end)[0] || null;

  return reply({
    date, agent: key.label,
    tasks: { total: tasks.length, done: tasks.filter((t) => t.done).length, items: tasks },
    habits: { total: habits.length, done: habits.filter((h) => h.done_today).length, items: habits },
    events: events || [],
    workout,
    study: { minutes_today: study.minutes_today, sessions_today: study.sessions_today, reviews: study.reviews, plans: study.plans },
    goals: { due_today: dueToday, overdue, upcoming, profile_goal },
    next: next ? { id: next.id, title: next.title, start_time: next.start_time } : null,
    next_any: nextAny ? { type: nextAny.type, id: nextAny.id || null, title: nextAny.title, start_time: nextAny.start_time } : null,
  });
}

async function handleListTasks(key: ApiKey, req: Request) {
  const params = parseQuery(req);
  const today = localNow().dateKey;
  const date = params.get("date");
  const from = params.get("from") || date || today;
  const to = params.get("to") || date || today;
  if (!isRealDate(from) || !isRealDate(to) || from > to) {
    return fail(400, "Use date, ou from e to, sempre como AAAA-MM-DD, com from ate to.");
  }
  if (shiftKey(from, 31) < to) return fail(400, "O intervalo maximo e de 31 dias.");
  const doneRaw = params.get("done");
  const done = doneRaw === null ? null : doneRaw === "true" ? true : doneRaw === "false" ? false : undefined;
  if (done === undefined) return fail(400, "done precisa ser true ou false.");
  if (from >= today) await materializeRecurring(key.user_id, from);
  try {
    const items = await listTasks(key.user_id, from, to, done);
    return reply({ date: from, to, agent: key.label, count: items.length, tasks: items.slice(0, parseLimit(params)) });
  } catch (e) {
    console.error("raiz-api list", e);
    return fail(500, "Nao deu para listar as tarefas agora.");
  }
}

async function handleCreateTask(key: ApiKey, req: Request) {
  const body = await readJson(req);
  if (body instanceof Response) return body;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) return fail(400, "title e obrigatorio.");
  if (title.length > 200) return fail(400, "title pode ter no maximo 200 caracteres.");
  const notes = typeof body.notes === "string" ? body.notes : "";
  if (notes.length > 2000) return fail(400, "notes pode ter no maximo 2000 caracteres.");
  if (isStudyTask({ notes })) {
    return fail(400, "Tarefas de estudo (plan:/study:/planned:) nao podem ser criadas pela API.");
  }
  const dateKey = body.date_key === undefined ? localNow().dateKey : body.date_key;
  if (dateKey !== null && (typeof dateKey !== "string" || !isRealDate(dateKey))) {
    return fail(400, "date_key precisa ser AAAA-MM-DD ou null (sem data).");
  }
  const category = body.category === undefined ? "Geral" : body.category;
  if (typeof category !== "string" || !CATEGORIES.includes(category)) {
    return fail(400, `category precisa ser uma de: ${CATEGORIES.join(", ")}.`);
  }
  const priority = body.priority === undefined ? "none" : body.priority;
  if (typeof priority !== "string" || !PRIORITIES.includes(priority)) {
    return fail(400, `priority precisa ser uma de: ${PRIORITIES.join(", ")}.`);
  }
  const startTime = cleanTime(body.start_time);
  const endTime = cleanTime(body.end_time);
  if (startTime === null || endTime === null) return fail(400, "start_time e end_time precisam ser HH:MM.");
  const horizon = body.horizon === undefined ? null : body.horizon;
  if (horizon !== null && (typeof horizon !== "string" || !HORIZONS.includes(horizon))) {
    return fail(400, `horizon precisa ser um de: ${HORIZONS.join(", ")}.`);
  }
  if (dateKey !== null && horizon !== null) {
    return fail(400, "horizon so vale para tarefa sem data (date_key null).");
  }
  const flagged = body.flagged === undefined ? false : body.flagged;
  if (typeof flagged !== "boolean") return fail(400, "flagged precisa ser true ou false.");

  // Sem coluna external_id: evita duplicata conferindo titulo e data.
  // Se ja existe uma tarefa com o mesmo titulo na mesma data, devolve ela.
  let dupQuery = sb.from("tasks").select(TASK_FIELDS).eq("user_id", key.user_id).eq("title", title);
  dupQuery = dateKey === null ? dupQuery.is("date_key", null) : dupQuery.eq("date_key", dateKey);
  const { data: dup } = await dupQuery.limit(1);
  if (dup?.length) return reply({ ...serializeTask(dup[0]), duplicate: true }, 200);

  const { data, error } = await sb.from("tasks").insert({
    user_id: key.user_id, title, notes, category, date_key: dateKey,
    start_time: startTime, end_time: endTime, priority, flagged,
    horizon: dateKey === null ? (horizon ?? "entrada") : "entrada", done: false,
  }).select(TASK_FIELDS).single();
  if (error || !data) {
    console.error("raiz-api create", error);
    return fail(500, "Nao deu para criar a tarefa agora.");
  }
  return reply({ ...serializeTask(data), duplicate: false }, 201);
}

async function handlePatchTask(key: ApiKey, req: Request, id: string) {
  if (!UUID_RE.test(id)) return fail(400, "O id da tarefa precisa ser um UUID.");
  const body = await readJson(req);
  if (body instanceof Response) return body;
  const allowed = ["title", "notes", "category", "date_key", "start_time", "end_time", "priority", "flagged", "done"];
  const patch: Record<string, unknown> = {};
  for (const f of allowed) if (body[f] !== undefined) patch[f] = body[f];
  if (!Object.keys(patch).length) return fail(400, "Nada para alterar. Envie ao menos um campo.");

  const { data: existing, error: ferr } = await sb.from("tasks").select(TASK_FIELDS)
    .eq("user_id", key.user_id).eq("id", id).maybeSingle();
  if (ferr) { console.error("raiz-api patch read", ferr); return fail(500, "Nao deu para ler a tarefa agora."); }
  if (!existing) return fail(404, "Tarefa nao encontrada.");
  if (isStudyTask(existing as { notes?: string | null })) {
    return fail(409, "Tarefas de estudo nao podem ser alteradas pela API, para nao quebrar as revisoes de 1/7/30 dias.");
  }
  if (patch.title !== undefined) {
    if (typeof patch.title !== "string" || !patch.title.trim()) return fail(400, "title nao pode ser vazio.");
    if (patch.title.length > 200) return fail(400, "title pode ter no maximo 200 caracteres.");
    patch.title = patch.title.trim();
  }
  if (patch.notes !== undefined) {
    if (typeof patch.notes !== "string" || patch.notes.length > 2000) return fail(400, "notes pode ter no maximo 2000 caracteres.");
    if (isStudyTask({ notes: patch.notes as string })) {
      return fail(400, "notes com marcador plan:/study:/planned: nao pode ser criado pela API.");
    }
  }
  if (patch.category !== undefined && (typeof patch.category !== "string" || !CATEGORIES.includes(patch.category as string))) {
    return fail(400, `category precisa ser uma de: ${CATEGORIES.join(", ")}.`);
  }
  if (patch.priority !== undefined && (typeof patch.priority !== "string" || !PRIORITIES.includes(patch.priority))) {
    return fail(400, `priority precisa ser uma de: ${PRIORITIES.join(", ")}.`);
  }
  if (patch.date_key !== undefined) {
    if (patch.date_key !== null && (typeof patch.date_key !== "string" || !isRealDate(patch.date_key))) {
      return fail(400, "date_key precisa ser AAAA-MM-DD ou null (sem data).");
    }
    if (patch.date_key === null && patch.horizon === undefined) patch.horizon = "entrada";
  }
  if (patch.start_time !== undefined) {
    const v = cleanTime(patch.start_time);
    if (v === null) return fail(400, "start_time precisa ser HH:MM.");
    patch.start_time = v;
  }
  if (patch.end_time !== undefined) {
    const v = cleanTime(patch.end_time);
    if (v === null) return fail(400, "end_time precisa ser HH:MM.");
    patch.end_time = v;
  }
  if (patch.flagged !== undefined && typeof patch.flagged !== "boolean") return fail(400, "flagged precisa ser true ou false.");
  if (patch.done !== undefined && typeof patch.done !== "boolean") return fail(400, "done precisa ser true ou false.");

  const { data, error } = await sb.from("tasks").update(patch)
    .eq("user_id", key.user_id).eq("id", id).select(TASK_FIELDS).single();
  if (error || !data) {
    console.error("raiz-api patch", error);
    return fail(500, "Nao deu para alterar a tarefa agora.");
  }
  return reply(serializeTask(data));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = new URL(req.url);
  const segs = url.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  // No Supabase o caminho chega com o nome da funcao na frente (/raiz-api/v1/...): ignora o que vem antes de v1.
  const at = segs.indexOf("v1");
  const parts = at === -1 ? [] : segs.slice(at);
  // Rotas v2: /v1/health, /v1/day, /v1/tasks, /v1/tasks/:id,
  // /v1/habits, /v1/habits/:id/done, /v1/habits/:id/progress,
  // /v1/goals, /v1/study
  if (parts.length < 2) {
    return fail(404, "Rota nao encontrada. Use /v1/health, /v1/day, /v1/tasks, /v1/habits, /v1/goals ou /v1/study.");
  }

  const auth = await authenticate(req);
  if (auth instanceof Response) return auth;
  const key = auth;

  try {
    if (parts[1] === "health" && req.method === "GET" && parts.length === 2) {
      return reply({ ok: true, agent: key.label, scope: key.scope || "tasks", date: localNow().dateKey });
    }
    if (parts[1] === "day" && req.method === "GET" && parts.length === 2) {
      return await handleDay(key, req);
    }
    if (parts[1] === "tasks" && req.method === "GET" && parts.length === 2) {
      return await handleListTasks(key, req);
    }
    if (parts[1] === "tasks" && req.method === "POST" && parts.length === 2) {
      return await handleCreateTask(key, req);
    }
    if (parts[1] === "tasks" && req.method === "PATCH" && parts.length === 3) {
      return await handlePatchTask(key, req, parts[2]);
    }
    if (parts[1] === "habits" && req.method === "GET" && parts.length === 2) {
      return await handleListHabits(key, req);
    }
    if (parts[1] === "habits" && req.method === "POST" && parts.length === 4 && parts[3] === "done") {
      return await handleHabitDone(key, req, parts[2]);
    }
    if (parts[1] === "habits" && req.method === "POST" && parts.length === 4 && parts[3] === "progress") {
      return await handleHabitProgress(key, req, parts[2]);
    }
    if (parts[1] === "goals" && req.method === "GET" && parts.length === 2) {
      return await handleListGoals(key, req);
    }
    if (parts[1] === "study" && req.method === "GET" && parts.length === 2) {
      return await handleStudy(key, req);
    }
    return fail(404, "Rota nao encontrada. Use /v1/health, /v1/day, /v1/tasks, /v1/habits, /v1/goals ou /v1/study.");
  } catch (e) {
    console.error("raiz-api", e);
    return fail(500, "Erro interno da API.");
  }
});
