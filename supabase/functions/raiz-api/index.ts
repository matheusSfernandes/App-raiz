// Raiz API v1: tarefas e "Seu dia" para agentes autorizados pelo Matheus.
// Base: https://<projeto>.supabase.co/functions/v1/raiz-api
// Auth: Authorization: Bearer <chave do agente>. Cada agente tem a sua
// propria chave, com rotulo, na tabela public.api_keys (so o hash fica
// guardado). A funcao valida o hash, identifica o agente e opera sempre
// com o user_id da chave, nunca com user_id vindo do pedido.
// Escopo v1: so tarefas e o dia. Sem habitos, sem financas, sem treino
// (o treino do dia so aparece como leitura no /v1/day), sem diario,
// sem metas, sem estudos. Nao ha DELETE e nao se cria nem apaga habito.
// Datas sao date_key AAAA-MM-DD no fuso America/Sao_Paulo, nunca UTC.
// Tarefas de estudo (marcadores plan:/study:/planned: em notes) nao
// podem ser criadas nem concluidas por aqui: concluir uma delas sem
// replicar registerStudyPlan deixaria as revisoes de 1/7/30 dias sem criar.
// Segue o padrao das funcoes existentes (send-reminders, sync-calendar):
// Deno.serve, cliente service_role e segredos no Vault via raiz_get_secret.
// Nada aqui aplica mudanca no banco: a tabela api_keys e o deploy sao
// passos do Claude, descritos em docs/API.md e sql/2026-12-10-raiz-api.sql.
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
const STUDY_MARKER = /(^|\n)\s*(plan|study|planned):/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
  if (key.scope && key.scope !== "*" && key.scope !== "tasks") {
    return fail(403, `A chave do agente ${key.label} nao tem o escopo tasks.`);
  }
  // Registra o ultimo uso. Se falhar, o pedido continua: o registro nao pode quebrar a leitura.
  sb.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", key.id)
    .then(({ error: uerr }) => { if (uerr) console.error("raiz-api last_used_at", uerr); });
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

async function handleDay(key: ApiKey, req: Request) {
  const params = parseQuery(req);
  const date = params.get("date") || localNow().dateKey;
  if (!isRealDate(date)) return fail(400, "date precisa ser AAAA-MM-DD.");
  const userId = key.user_id;
  await materializeRecurring(userId, date);

  const tasks = await listTasks(userId, date, date, null);
  const { data: events } = await sb.from("calendar_events")
    .select("id,title,location,all_day,starts_at,ends_at,day_start,day_end")
    .eq("user_id", userId).lte("day_start", date).gte("day_end", date)
    .order("starts_at", { ascending: true });

  // Treino do dia, so leitura, como em send-reminders.
  const now = localNow();
  let workout: Record<string, unknown> | null = null;
  const { data: sch } = await sb.from("workout_schedule")
    .select("plan_id,start_time").eq("user_id", userId).eq("weekday", now.dow).maybeSingle();
  if (sch?.plan_id) {
    const { data: plan } = await sb.from("workout_plans")
      .select("id,name,start_time").eq("id", sch.plan_id).maybeSingle();
    if (plan) {
      const { data: done } = await sb.from("workout_sessions").select("id")
        .eq("user_id", userId).eq("date_key", date).limit(1);
      workout = { name: plan.name, start: sch.start_time || plan.start_time || null, done: (done || []).length > 0 };
    }
  }

  const timed = tasks.filter((t) => toMin(t.start_time as string) !== null && !t.done);
  const next = timed
    .map((t) => ({ t, end: toMin(t.end_time as string) ?? (toMin(t.start_time as string)! + 30) }))
    .filter((x) => x.end > now.minutes)
    .sort((a, b) => a.end - b.end)[0]?.t || null;

  return reply({
    date, agent: key.label,
    tasks: { total: tasks.length, done: tasks.filter((t) => t.done).length, items: tasks },
    events: events || [],
    workout,
    next: next ? { id: next.id, title: next.title, start_time: next.start_time } : null,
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
    return fail(400, "Tarefas de estudo (plan:/study:/planned:) nao podem ser criadas pela API no v1.");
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

  // Sem coluna external_id no v1: evita duplicata conferindo titulo e data.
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
    return fail(409, "Tarefas de estudo nao podem ser alteradas pela API no v1, para nao quebrar as revisoes de 1/7/30 dias.");
  }
  if (patch.title !== undefined) {
    if (typeof patch.title !== "string" || !patch.title.trim()) return fail(400, "title nao pode ser vazio.");
    if (patch.title.length > 200) return fail(400, "title pode ter no maximo 200 caracteres.");
    patch.title = patch.title.trim();
  }
  if (patch.notes !== undefined) {
    if (typeof patch.notes !== "string" || patch.notes.length > 2000) return fail(400, "notes pode ter no maximo 2000 caracteres.");
    if (isStudyTask({ notes: patch.notes as string })) {
      return fail(400, "notes com marcador plan:/study:/planned: nao pode ser criado pela API no v1.");
    }
  }
  if (patch.category !== undefined && (typeof patch.category !== "string" || !CATEGORIES.includes(patch.category))) {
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
  // Rotas: /v1/health, /v1/day, /v1/tasks, /v1/tasks/:id
  if (parts.length < 2) return fail(404, "Rota nao encontrada. Use /v1/health, /v1/day ou /v1/tasks.");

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
    return fail(404, "Rota nao encontrada. Use /v1/health, /v1/day ou /v1/tasks.");
  } catch (e) {
    console.error("raiz-api", e);
    return fail(500, "Erro interno da API.");
  }
});
