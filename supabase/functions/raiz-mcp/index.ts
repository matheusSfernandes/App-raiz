// Raiz MCP: conector do Raiz para o Claude (claude.ai, Configurações >
// Conectores > Adicionar conector personalizado).
// Base: https://<projeto>.supabase.co/functions/v1/raiz-mcp
//
// Fala o protocolo MCP (Streamable HTTP, sem sessão, respostas JSON) e
// repassa cada ferramenta para a raiz-api v2 (mesmo projeto), com a chave
// do agente. Não lê nem grava no banco: toda regra (dono da chave,
// tarefas de estudo, sequência de hábito) continua só na raiz-api.
//
// Login (OAuth 2.1 mínimo, sem estado guardado):
// - No claude.ai, em Configurações avançadas do conector, o Client ID é
//   qualquer nome (ex.: raiz-claude) e o Client Secret é a chave do agente
//   (raiz_...), gerada pelo próprio Matheus no SQL Editor (docs/MCP.md).
// - /authorize só aceita voltar para o claude.ai ou o claude.com e devolve
//   um código com o desafio PKCE dentro. Sem a chave, o código não vale nada.
// - /token confere PKCE e testa a chave na raiz-api (/v1/health). Se a
//   chave vale, ela mesma vira o token de acesso. Revogar a chave na
//   tabela api_keys corta o conector na hora.
// A chave nunca é escrita em código, log ou resposta de erro.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const FN = "raiz-mcp";
const SUPABASE_URL = (globalThis as any).Deno?.env.get("SUPABASE_URL") ?? "http://localhost";
const BASE = `${SUPABASE_URL}/functions/v1/${FN}`;
const API = `${SUPABASE_URL}/functions/v1/raiz-api`;
const TZ_OFFSET = "-03:00"; // America/Sao_Paulo, sem horário de verão desde 2019
const CODE_TTL_MS = 5 * 60 * 1000;
const ALLOWED_REDIRECTS = [
  /^https:\/\/claude\.ai\/api\/mcp\/auth_callback$/,
  /^https:\/\/claude\.com\/api\/mcp\/auth_callback$/,
  /^http:\/\/localhost(:\d+)?\/callback$/, // Claude Code e testes locais
  /^http:\/\/127\.0\.0\.1(:\d+)?\/callback$/,
];
const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, mcp-protocol-version, mcp-session-id",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Expose-Headers": "WWW-Authenticate",
};
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store", ...extra },
  });

// ---------- utilidades ----------
const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64urlText = (s: string) => b64url(new TextEncoder().encode(s));
const fromB64urlText = (s: string) => {
  const pad = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  return new TextDecoder().decode(Uint8Array.from(atob(pad), (c) => c.charCodeAt(0)));
};
async function sha256b64url(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return b64url(new Uint8Array(buf));
}

type ApiResult = { status: number; body: any };
async function api(token: string, method: string, path: string, body?: unknown): Promise<ApiResult> {
  const r = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let parsed: any = null;
  try { parsed = await r.json(); } catch { parsed = { error: `Resposta inválida da raiz-api (${r.status}).` }; }
  return { status: r.status, body: parsed };
}
const qs = (params: Record<string, unknown>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
};

// ---------- OAuth ----------
function protectedResourceMetadata() {
  return {
    resource: BASE,
    authorization_servers: [BASE],
    bearer_methods_supported: ["header"],
    resource_name: "Raiz",
  };
}
function authServerMetadata() {
  return {
    issuer: BASE,
    authorization_endpoint: `${BASE}/authorize`,
    token_endpoint: `${BASE}/token`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["client_secret_post", "client_secret_basic"],
    scopes_supported: ["raiz"],
  };
}

function oauthError(error: string, description: string, status = 400) {
  return json({ error, error_description: description }, status);
}

function handleAuthorize(url: URL) {
  const p = url.searchParams;
  const redirect = p.get("redirect_uri") || "";
  if (!ALLOWED_REDIRECTS.some((re) => re.test(redirect))) {
    return new Response("Endereço de retorno não permitido para o conector do Raiz.", { status: 400, headers: CORS });
  }
  const back = new URL(redirect);
  const state = p.get("state");
  if (state) back.searchParams.set("state", state);
  const challenge = p.get("code_challenge") || "";
  if (p.get("response_type") !== "code" || !challenge || (p.get("code_challenge_method") || "S256") !== "S256") {
    back.searchParams.set("error", "invalid_request");
    back.searchParams.set("error_description", "Falta PKCE S256 ou response_type=code.");
    return Response.redirect(back.toString(), 302);
  }
  const code = b64urlText(JSON.stringify({ c: challenge, r: redirect, e: Date.now() + CODE_TTL_MS }));
  back.searchParams.set("code", code);
  return Response.redirect(back.toString(), 302);
}

async function readClient(req: Request, form: URLSearchParams) {
  let id = form.get("client_id") || "";
  let secret = form.get("client_secret") || "";
  const basic = req.headers.get("Authorization") || "";
  if (/^Basic\s+/i.test(basic)) {
    try {
      const raw = atob(basic.replace(/^Basic\s+/i, "").trim());
      const i = raw.indexOf(":");
      id = decodeURIComponent(raw.slice(0, i));
      secret = decodeURIComponent(raw.slice(i + 1));
    } catch { /* cai no erro abaixo */ }
  }
  return { id, secret };
}

async function keyIsValid(key: string) {
  if (!key) return false;
  try {
    const r = await api(key, "GET", "/v1/health");
    return r.status === 200 && r.body?.ok === true;
  } catch (e) {
    console.error("raiz-mcp health", (e as Error).message);
    return false;
  }
}

async function handleToken(req: Request) {
  const form = new URLSearchParams(await req.text());
  const { secret } = await readClient(req, form);
  const grant = form.get("grant_type");
  if (grant === "authorization_code") {
    let data: { c: string; r: string; e: number };
    try { data = JSON.parse(fromB64urlText(form.get("code") || "")); } catch {
      return oauthError("invalid_grant", "Código inválido.");
    }
    if (!data?.c || Date.now() > data.e) return oauthError("invalid_grant", "Código vencido. Conecte de novo.");
    if (form.get("redirect_uri") && form.get("redirect_uri") !== data.r) {
      return oauthError("invalid_grant", "redirect_uri diferente do usado no /authorize.");
    }
    const verifier = form.get("code_verifier") || "";
    if (!verifier || (await sha256b64url(verifier)) !== data.c) {
      return oauthError("invalid_grant", "PKCE não confere.");
    }
  } else if (grant === "refresh_token") {
    if ((form.get("refresh_token") || "") !== secret) return oauthError("invalid_grant", "refresh_token inválido.");
  } else {
    return oauthError("unsupported_grant_type", "Use authorization_code ou refresh_token.");
  }
  if (!(await keyIsValid(secret))) {
    return oauthError("invalid_client", "Client Secret não é uma chave válida do Raiz (ou foi revogada).", 401);
  }
  return json({ access_token: secret, token_type: "Bearer", refresh_token: secret, scope: "raiz" });
}

// ---------- ferramentas ----------
const DATE = { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "Data AAAA-MM-DD (fuso de São Paulo). Omitida = hoje." };
const TIME = { type: "string", pattern: "^\\d{2}:\\d{2}$", description: "Hora HH:MM." };
const CATEGORY = { type: "string", enum: ["Geral", "Trabalho", "Saúde", "Estudos", "Finanças", "Alimentação", "Pessoal", "Lazer"] };
const PRIORITY = { type: "string", enum: ["alta", "media", "baixa", "none"] };
const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

type Tool = {
  name: string; title: string; description: string; inputSchema: any; annotations: any;
  run: (token: string, a: any) => Promise<ApiResult>;
};

const TOOLS: Tool[] = [
  {
    name: "raiz_dia",
    title: "Seu dia no Raiz",
    description: "O \"Seu dia\" completo do Raiz numa data: tarefas, hábitos, eventos da agenda, treino com exercícios, estudos e revisões, metas com data e o próximo compromisso. Comece por aqui para saber como está o dia do Matheus.",
    inputSchema: { type: "object", properties: { date: DATE }, additionalProperties: false },
    annotations: READ,
    run: (t, a) => api(t, "GET", `/v1/day${qs({ date: a.date })}`),
  },
  {
    name: "raiz_listar_tarefas",
    title: "Listar tarefas",
    description: "Lista tarefas do Raiz de um dia (date) ou de um período (from/to, até 31 dias). done=false traz só as pendentes. Até 100 por chamada. Tarefas com is_study=true são de estudo e não podem ser alteradas.",
    inputSchema: {
      type: "object",
      properties: { date: DATE, from: DATE, to: DATE, done: { type: "boolean" } },
      additionalProperties: false,
    },
    annotations: READ,
    run: (t, a) => api(t, "GET", `/v1/tasks${qs({ date: a.date, from: a.from, to: a.to, done: a.done })}`),
  },
  {
    name: "raiz_criar_tarefa",
    title: "Criar tarefa",
    description: "Cria uma tarefa no Raiz. date_key omitido = hoje; date_key null = sem data (use horizon: entrada, semana, mes ou nao_urgente). Se já existe tarefa com o mesmo título na mesma data, devolve a existente com duplicate=true.",
    inputSchema: {
      type: "object",
      required: ["title"],
      properties: {
        title: { type: "string", maxLength: 200 },
        notes: { type: "string", maxLength: 2000 },
        category: CATEGORY,
        date_key: { type: ["string", "null"], pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "AAAA-MM-DD; null = sem data; omitido = hoje." },
        start_time: TIME,
        end_time: TIME,
        priority: PRIORITY,
        flagged: { type: "boolean" },
        horizon: { type: "string", enum: ["entrada", "semana", "mes", "nao_urgente"] },
      },
      additionalProperties: false,
    },
    annotations: WRITE,
    run: (t, a) => api(t, "POST", "/v1/tasks", a),
  },
  {
    name: "raiz_editar_tarefa",
    title: "Editar, concluir ou reagendar tarefa",
    description: "Altera uma tarefa do Raiz pelo id. Concluir: done=true. Desmarcar: done=false. Reagendar: novo date_key. Tarefas de estudo não podem ser alteradas (erro 409).",
    inputSchema: {
      type: "object",
      required: ["id"],
      properties: {
        id: { type: "string" },
        title: { type: "string", maxLength: 200 },
        notes: { type: "string", maxLength: 2000 },
        category: CATEGORY,
        date_key: { type: ["string", "null"], pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
        start_time: { type: ["string", "null"], pattern: "^\\d{2}:\\d{2}$" },
        end_time: { type: ["string", "null"], pattern: "^\\d{2}:\\d{2}$" },
        priority: PRIORITY,
        flagged: { type: "boolean" },
        done: { type: "boolean" },
      },
      additionalProperties: false,
    },
    annotations: { ...WRITE, idempotentHint: true },
    run: (t, { id, ...rest }) => api(t, "PATCH", `/v1/tasks/${encodeURIComponent(id)}`, rest),
  },
  {
    name: "raiz_listar_habitos",
    title: "Listar hábitos do dia",
    description: "Hábitos que valem para o dia, com done_today, progress_today (hábitos por quantidade), streak (sequência) e week_count.",
    inputSchema: { type: "object", properties: { date: DATE }, additionalProperties: false },
    annotations: READ,
    run: (t, a) => api(t, "GET", `/v1/habits${qs({ date: a.date })}`),
  },
  {
    name: "raiz_marcar_habito",
    title: "Marcar ou desmarcar hábito",
    description: "Marca (done=true) ou desmarca (done=false) um hábito num dia. A sequência é recalculada na hora.",
    inputSchema: {
      type: "object",
      required: ["id"],
      properties: { id: { type: "string" }, done: { type: "boolean", default: true }, date_key: DATE },
      additionalProperties: false,
    },
    annotations: { ...WRITE, idempotentHint: true },
    run: (t, { id, done, date_key }) =>
      api(t, "POST", `/v1/habits/${encodeURIComponent(id)}/done`, { done: done ?? true, ...(date_key ? { date_key } : {}) }),
  },
  {
    name: "raiz_progresso_habito",
    title: "Somar progresso de hábito",
    description: "Só para hábito por quantidade (com target, ex.: 2000 ml de água). value é quanto somar; negativo tira. Ao bater a meta, o dia é marcado.",
    inputSchema: {
      type: "object",
      required: ["id", "value"],
      properties: { id: { type: "string" }, value: { type: "number" }, date_key: DATE },
      additionalProperties: false,
    },
    annotations: WRITE,
    run: (t, { id, value, date_key }) =>
      api(t, "POST", `/v1/habits/${encodeURIComponent(id)}/progress`, { value, ...(date_key ? { date_key } : {}) }),
  },
  {
    name: "raiz_metas",
    title: "Metas",
    description: "Metas com etapas, progresso, prazo e coluna do quadro. status filtra todo, doing ou done.",
    inputSchema: {
      type: "object",
      properties: { status: { type: "string", enum: ["todo", "doing", "done"] } },
      additionalProperties: false,
    },
    annotations: READ,
    run: (t, a) => api(t, "GET", `/v1/goals${qs({ status: a.status })}`),
  },
  {
    name: "raiz_estudos",
    title: "Estudos do dia",
    description: "Estudos do dia (só leitura): minutos, sessões, revisões, estudos agendados e matérias com minutos da semana.",
    inputSchema: { type: "object", properties: { date: DATE }, additionalProperties: false },
    annotations: READ,
    run: (t, a) => api(t, "GET", `/v1/study${qs({ date: a.date })}`),
  },
  {
    name: "raiz_itens_para_agenda",
    title: "Itens com data, prontos para o Google Agenda",
    description:
      "Junta o que tem data no Raiz num período (padrão: hoje + 7 dias; máx. 31) e devolve já no formato de evento do Google Agenda: tarefas pendentes com data e metas com prazo. " +
      "Para passar para o Google Agenda, use o conector do Google Agenda: para cada item, primeiro procure no calendário pelo texto de 'marcador' (ex.: 'raiz:tarefa:<id>'); só crie o evento se não achar, copiando summary, start, end e description. " +
      "Mostre a lista ao Matheus e peça confirmação antes de criar os eventos.",
    inputSchema: {
      type: "object",
      properties: {
        from: DATE,
        to: { ...DATE, description: "Data final AAAA-MM-DD. Omitida = from + 7 dias." },
        incluir_metas: { type: "boolean", default: true },
      },
      additionalProperties: false,
    },
    annotations: READ,
    run: itensParaAgenda,
  },
];

function addDays(dateKey: string, n: number) {
  const d = new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function addMinutes(dateKey: string, hhmm: string, minutes: number) {
  const d = new Date(`${dateKey}T${hhmm}:00${TZ_OFFSET}`);
  d.setTime(d.getTime() + minutes * 60000);
  // volta para o horário de São Paulo
  const local = new Date(d.getTime() - 3 * 3600000).toISOString();
  return `${local.slice(0, 19)}${TZ_OFFSET}`;
}

async function itensParaAgenda(token: string, a: any): Promise<ApiResult> {
  let from: string = a.from;
  if (!from) {
    const h = await api(token, "GET", "/v1/health");
    if (h.status !== 200) return h;
    from = h.body.date;
  }
  const to: string = a.to || addDays(from, 7);
  const t = await api(token, "GET", `/v1/tasks${qs({ from, to, done: false, limit: 100 })}`);
  if (t.status !== 200) return t;
  const itens: any[] = [];
  for (const task of t.body.tasks || []) {
    if (!task.date_key || task.done) continue;
    const marcador = `raiz:tarefa:${task.id}`;
    const descricao = [task.notes && !task.is_study ? task.notes : null, task.category ? `Categoria: ${task.category}` : null, `Criado no Raiz. ${marcador}`]
      .filter(Boolean).join("\n");
    let start: any, end: any;
    if (task.start_time) {
      start = { dateTime: `${task.date_key}T${task.start_time}:00${TZ_OFFSET}`, timeZone: "America/Sao_Paulo" };
      end = task.end_time && task.end_time > task.start_time
        ? { dateTime: `${task.date_key}T${task.end_time}:00${TZ_OFFSET}`, timeZone: "America/Sao_Paulo" }
        : { dateTime: addMinutes(task.date_key, task.start_time, 30), timeZone: "America/Sao_Paulo" };
    } else {
      start = { date: task.date_key };
      end = { date: addDays(task.date_key, 1) };
    }
    itens.push({ tipo: task.is_study ? "estudo" : "tarefa", id: task.id, marcador, summary: task.title, start, end, description: descricao });
  }
  if (a.incluir_metas !== false) {
    const g = await api(token, "GET", "/v1/goals");
    if (g.status === 200) {
      for (const goal of g.body.goals || []) {
        if (!goal.target_date || goal.done_at || goal.target_date < from || goal.target_date > to) continue;
        const marcador = `raiz:meta:${goal.id}`;
        itens.push({
          tipo: "meta", id: goal.id, marcador,
          summary: `Prazo da meta: ${goal.title}`,
          start: { date: goal.target_date }, end: { date: addDays(goal.target_date, 1) },
          description: `Meta do Raiz (${goal.progress?.pct ?? 0}% concluída). ${marcador}`,
        });
      }
    }
  }
  itens.sort((x, y) => String(x.start.dateTime || x.start.date).localeCompare(String(y.start.dateTime || y.start.date)));
  return {
    status: 200,
    body: {
      de: from, ate: to, total: itens.length, itens,
      como_passar:
        "Para cada item: procure no Google Agenda pelo 'marcador'; se não houver evento, crie com summary, start, end e description. " +
        "Hábitos não entram: são diários e já aparecem no Raiz. Eventos que já vêm do Google não aparecem aqui.",
    },
  };
}

// ---------- MCP ----------
type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method?: string; params?: any };
const rpcResult = (id: any, result: unknown) => ({ jsonrpc: "2.0", id, result });
const rpcError = (id: any, code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });

async function handleRpc(msg: Rpc, token: string) {
  const id = msg.id ?? null;
  switch (msg.method) {
    case "initialize": {
      const asked = msg.params?.protocolVersion;
      return rpcResult(id, {
        protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "raiz", title: "Raiz", version: "1.0.0" },
        instructions:
          "Raiz é o app de hábitos, tarefas e autodesenvolvimento do Matheus. Datas são AAAA-MM-DD no fuso de São Paulo. " +
          "Use raiz_dia para ver o dia; raiz_criar_tarefa e raiz_editar_tarefa para lançar e concluir tarefas; raiz_marcar_habito e raiz_progresso_habito para hábitos. " +
          "Para levar ao Google Agenda o que tem data, use raiz_itens_para_agenda e depois o conector do Google Agenda, sem duplicar (procure o marcador antes). " +
          "Não há como apagar nada nem criar hábito ou meta por aqui; tarefas de estudo são só leitura.",
      });
    }
    case "ping":
      return rpcResult(id, {});
    case "tools/list":
      return rpcResult(id, {
        tools: TOOLS.map(({ name, title, description, inputSchema, annotations }) => ({ name, title, description, inputSchema, annotations })),
      });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === msg.params?.name);
      if (!tool) return rpcError(id, -32602, `Ferramenta desconhecida: ${msg.params?.name}`);
      try {
        const r = await tool.run(token, msg.params?.arguments || {});
        const ok = r.status >= 200 && r.status < 300;
        const text = ok ? JSON.stringify(r.body) : `Erro ${r.status} da API do Raiz: ${r.body?.error || "sem detalhe"}`;
        return rpcResult(id, {
          content: [{ type: "text", text }],
          ...(ok && r.body && typeof r.body === "object" && !Array.isArray(r.body) ? { structuredContent: r.body } : {}),
          isError: !ok,
        });
      } catch (e) {
        console.error("raiz-mcp tool", tool.name, (e as Error).message);
        return rpcResult(id, { content: [{ type: "text", text: "Não deu para falar com a API do Raiz agora." }], isError: true });
      }
    }
    default:
      return rpcError(id, -32601, `Método não suportado: ${msg.method}`);
  }
}

function unauthorized(message: string) {
  return json(
    { jsonrpc: "2.0", id: null, error: { code: -32001, message } },
    401,
    { "WWW-Authenticate": `Bearer resource_metadata="${BASE}/.well-known/oauth-protected-resource"` },
  );
}

async function handleMcp(req: Request) {
  if (req.method === "GET") return new Response("Este servidor não abre fluxo SSE.", { status: 405, headers: { ...CORS, Allow: "POST" } });
  if (req.method === "DELETE") return new Response(null, { status: 405, headers: CORS });
  if (req.method !== "POST") return new Response(null, { status: 405, headers: CORS });
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return unauthorized("Conecte o Raiz: falta o login.");

  let body: Rpc | Rpc[];
  try { body = await req.json(); } catch { return json(rpcError(null, -32700, "JSON inválido."), 400); }
  const list = Array.isArray(body) ? body : [body];

  // Confere a chave antes de qualquer coisa que não seja notificação.
  const needsAuth = list.some((m) => m.id !== undefined && m.method && m.method !== "ping");
  if (needsAuth && list.some((m) => m.method === "initialize") && !(await keyIsValid(token))) {
    return unauthorized("Chave do Raiz inválida ou revogada. Reconecte o conector.");
  }

  const out: unknown[] = [];
  for (const m of list) {
    if (m.id === undefined || m.id === null) continue; // notificações e respostas: nada a devolver
    const r = await handleRpc(m, token);
    if ((r as any).result?.isError && /^Erro 401/.test((r as any).result.content?.[0]?.text || "")) {
      return unauthorized("Chave do Raiz inválida ou revogada. Reconecte o conector.");
    }
    out.push(r);
  }
  if (!out.length) return new Response(null, { status: 202, headers: CORS });
  return json(Array.isArray(body) ? out : out[0]);
}

export async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = new URL(req.url);
  const segs = url.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  const at = segs.indexOf(FN);
  const rest = "/" + (at === -1 ? segs : segs.slice(at + 1)).join("/");

  try {
    if (rest.startsWith("/.well-known/oauth-protected-resource")) return json(protectedResourceMetadata());
    if (rest.startsWith("/.well-known/oauth-authorization-server") || rest.startsWith("/.well-known/openid-configuration")) {
      return json(authServerMetadata());
    }
    if (rest === "/authorize" && req.method === "GET") return handleAuthorize(url);
    if (rest === "/token" && req.method === "POST") return await handleToken(req);
    if (rest === "/" || rest === "/mcp") return await handleMcp(req);
    return json({ error: "Rota não encontrada." }, 404);
  } catch (e) {
    console.error("raiz-mcp", (e as Error).message);
    return json({ error: "Erro interno do conector." }, 500);
  }
}

if ((globalThis as any).Deno?.serve) (globalThis as any).Deno.serve(handle);
