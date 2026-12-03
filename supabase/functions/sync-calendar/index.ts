// Raiz: copia os eventos do Google Agenda (link secreto no formato iCal) para calendar_events.
// Chamada pelo pg_cron a cada 15 minutos (todas as agendas, com o segredo do Vault)
// e pelo app depois de "Sincronizar agora" (só a agenda de quem está logado).
// Quem baixa o arquivo é o banco (pg_net); esta função lê a resposta e grava os eventos.
// O link fica em calendar_feeds e nunca é devolvido ao app.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { parseIcs } from "./parse.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const DAYS_BACK = 7, DAYS_AHEAD = 60;
const MAX_BYTES = 5 * 1024 * 1024;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

async function secret(name: string): Promise<string | null> {
  const { data } = await sb.rpc("raiz_get_secret", { p_name: name });
  return (data as string) || null;
}

class Friendly extends Error {}

// O download é feito pelo banco (pg_net): o Google bloqueia as funções com erro 429.
// Aqui só lemos a resposta que o banco guardou.
function checkResponse(r: { status: number | null; content: string | null; error: string | null }): string {
  if (r.error || !r.status) throw new Friendly("Não deu para baixar a agenda agora. Tentaremos de novo em 15 minutos.");
  if (r.status === 429) throw new Friendly("O Google pediu para esperar um pouco. Tentaremos de novo em 15 minutos.");
  if (r.status === 401 || r.status === 403 || r.status === 404) {
    throw new Friendly("O Google não aceitou o link. Confira se colou o endereço secreto no formato iCal.");
  }
  if (r.status >= 400) throw new Friendly(`A agenda respondeu com erro (${r.status}). Tentaremos de novo em 15 minutos.`);
  const text = r.content || "";
  if (text.length > MAX_BYTES) throw new Friendly("A agenda é grande demais para importar (limite de 5 MB).");
  if (!text.includes("BEGIN:VCALENDAR")) {
    throw new Friendly("Esse link não é de uma agenda no formato iCal. Use o endereço secreto que termina em .ics.");
  }
  return text;
}

async function syncOne(userId: string) {
  const { data: resp, error: rpcErr } = await sb.rpc("raiz_calendar_response", { p_user: userId });
  if (rpcErr) { console.error("sync-calendar rpc", rpcErr); return { ok: false, error: "Erro interno." }; }
  if (resp.state !== "done") return { ok: false, state: resp.state }; // none: nada pedido; pending: ainda baixando
  const now = Date.now();
  const from = new Date(now - DAYS_BACK * 86400000), to = new Date(now + DAYS_AHEAD * 86400000);
  try {
    const events = parseIcs(checkResponse(resp), from, to);
    const del = await sb.from("calendar_events").delete().eq("user_id", userId);
    if (del.error) throw del.error;
    for (let i = 0; i < events.length; i += 500) {
      const chunk = events.slice(i, i + 500).map((e) => ({ ...e, user_id: userId }));
      const ins = await sb.from("calendar_events").insert(chunk);
      if (ins.error) throw ins.error;
    }
    await sb.from("calendar_feeds").update({ last_sync: new Date().toISOString(), last_error: null, event_count: events.length })
      .eq("user_id", userId);
    return { ok: true, count: events.length };
  } catch (e) {
    const msg = e instanceof Friendly ? e.message : "Não deu para ler a agenda. Tentaremos de novo em 15 minutos.";
    if (!(e instanceof Friendly)) console.error("sync-calendar", userId, e);
    await sb.from("calendar_feeds").update({ last_error: msg }).eq("user_id", userId);
    return { ok: false, error: msg };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  // 1) Agendamento: todas as agendas
  const cronHeader = req.headers.get("x-cron-secret");
  if (cronHeader) {
    const expected = await secret("raiz_cron_secret");
    if (!expected || cronHeader !== expected) return reply({ error: "forbidden" }, 403);
    const { data: feeds } = await sb.from("calendar_feeds").select("user_id").not("pending_req", "is", null);
    let ok = 0;
    for (const f of feeds || []) if ((await syncOne(f.user_id)).ok) ok++;
    return reply({ feeds: feeds?.length || 0, ok });
  }

  // 2) Botão no app: só a agenda de quem está logado
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: auth } = token ? await sb.auth.getUser(token) : { data: { user: null } };
  const user = auth?.user;
  if (!user) return reply({ error: "Faça login de novo." }, 401);
  return reply(await syncOne(user.id));
});
