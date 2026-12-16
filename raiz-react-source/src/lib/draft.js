import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// Rascunho de formulário: guarda neste aparelho só o que a pessoa mudou e devolve quando o formulário reabre.
// Some ao salvar, cancelar, sair da conta ou depois de 3 dias.
const PREFIX = 'raiz-rascunho:';
// Espaços no começo e no fim não contam como mudança
const norm = v => JSON.stringify(v, (k, x) => (typeof x === 'string' ? x.trim() : x));
const MAX_AGE = 3 * 24 * 60 * 60 * 1000;

function read(key) {
  try {
    const d = JSON.parse(localStorage.getItem(PREFIX + key) || 'null');
    if (d && Date.now() - d.at < MAX_AGE) return d;
    localStorage.removeItem(PREFIX + key);
  } catch { /* sem armazenamento */ }
  return null;
}
function write(key, d) {
  try {
    if (d) localStorage.setItem(PREFIX + key, JSON.stringify(d));
    else localStorage.removeItem(PREFIX + key);
  } catch { /* sem armazenamento */ }
}
export function clearDrafts() {
  try { Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).forEach(k => localStorage.removeItem(k)); } catch { /* sem armazenamento */ }
}

// key: nome único do formulário (com o id da pessoa), ou null enquanto não houver o que guardar.
// fields: { campo: [valor, setValor, salvo?] }. "salvo" é o valor no banco; sem ele, vale o valor ao abrir.
// needs: campos de texto que precisam ter algo para valer a pena guardar.
// stamp: versão do registro em edição; se mudou desde o rascunho, o rascunho é descartado.
export function useDraft(key, fields, { needs, stamp = '' } = {}) {
  const base = useRef(null);
  const [restored, setRestored] = useState(false);
  const names = Object.keys(fields);
  const values = Object.fromEntries(names.map(n => [n, fields[n][0]]));
  const baseOf = n => (fields[n].length > 2 ? fields[n][2] : base.current?.values[n]);

  useLayoutEffect(() => {
    if (!key) { base.current = null; setRestored(false); return; }
    base.current = { key, values };
    const d = read(key);
    if (d && d.stamp === stamp) {
      names.forEach(n => { if (n in d.fields) fields[n][1](d.fields[n]); });
      setRestored(true);
    } else if (d) write(key, null);
    // só ao abrir o formulário (ou trocar de registro)
  }, [key]);

  const first = useRef(null);
  useEffect(() => {
    if (!key || !base.current) { first.current = null; return; }
    if (first.current !== key) { first.current = key; return; } // a leitura do rascunho ainda vai aparecer
    if (base.current.key !== key) return;
    const changed = names.filter(n => norm(values[n]) !== norm(baseOf(n)));
    const worth = changed.length && (!needs || needs.some(n => String(values[n] ?? '').trim()));
    write(key, worth ? { at: Date.now(), stamp, fields: Object.fromEntries(changed.map(n => [n, values[n]])) } : null);
    if (!changed.length) setRestored(false);
  });

  // Salvou ou cancelou: apaga. Se o formulário continuar aberto, o que está na tela vira o novo ponto de partida.
  function clear(next = {}) {
    if (!key) return;
    base.current = { key, values: { ...values, ...next } };
    write(key, null);
    setRestored(false);
  }
  function discard() {
    names.forEach(n => fields[n][1](baseOf(n)));
    write(key, null);
    setRestored(false);
  }
  return { restored, clear, discard };
}
