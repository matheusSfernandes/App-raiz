// Conquistas cujo cartão a pessoa já viu, guardadas neste aparelho e separadas por conta
const keyOf = userId => `raiz-conquistas-vistas:${userId}`;

// null: este aparelho ainda não tem registro
export function readSeen(userId) {
  try {
    const raw = localStorage.getItem(keyOf(userId));
    return raw === null ? null : new Set(JSON.parse(raw));
  } catch { return null; }
}

export function markSeen(userId, ids) {
  try { localStorage.setItem(keyOf(userId), JSON.stringify([...new Set([...(readSeen(userId) || []), ...ids])])); } catch { /* sem armazenamento: não mostra */ }
}
