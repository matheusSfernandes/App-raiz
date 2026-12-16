// Abertura rápida: mostra primeiro a cópia guardada no aparelho (a mesma do modo sem internet, lib/offline.js)
// e atualiza com o servidor por trás. A cópia só é usada quando TODAS as consultas da tela estão guardadas.
import { useEffect, useRef } from 'react';
import { PostgrestClient } from '@supabase/postgrest-js';
import { sb, SUPABASE_URL } from './supabaseClient';
import { copyResponse } from './offline';

// load(db) faz só leituras com o cliente recebido. Devolve undefined se faltar alguma consulta na cópia.
export async function readCopy(load) {
  let missed = false;
  const db = new PostgrestClient(`${SUPABASE_URL}/rest/v1`, {
    fetch: async (input, init) => {
      const res = await copyResponse(String(input?.url || input), new Headers(init?.headers));
      if (res) return res;
      missed = true;
      return new Response('{"message":"sem cópia"}', { status: 404, headers: { 'Content-Type': 'application/json' } });
    },
  });
  try {
    const data = await load(db);
    return missed ? undefined : data;
  } catch { return undefined; }
}

// Relê a tela quando as alterações feitas sem internet terminam de ser enviadas (alguma pode ter sido recusada)
export function useReloadOnSync(reload) {
  const fn = useRef(reload);
  useEffect(() => { fn.current = reload; });
  useEffect(() => {
    const on = () => fn.current();
    window.addEventListener('raiz-synced', on);
    return () => window.removeEventListener('raiz-synced', on);
  }, []);
}

// Um carregador por tela. Só o pedido mais novo é aplicado: uma leitura atrasada nunca passa por cima de outra.
// Use copy: true ao abrir a tela ou trocar de período, nunca ao recarregar depois de gravar.
export function createLoader() {
  let latest = 0, pending = 0;
  const run = async (load, apply, { copy = false } = {}) => {
    const me = ++latest;
    let fresh = false;
    pending = me;
    if (copy) readCopy(load).then(data => { if (data !== undefined && !fresh && me === latest) apply(data); });
    try {
      const data = await load(sb);
      fresh = true;
      if (me === latest) apply(data);
    } finally { if (pending === me) pending = 0; }
  };
  // ainda há leitura do servidor a caminho: depois de uma mudança na tela, recarregue
  run.busy = () => pending !== 0;
  return run;
}
