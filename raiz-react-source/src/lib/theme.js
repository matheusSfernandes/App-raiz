// Tema do app: 'auto' (segue o celular), 'light' ou 'dark'
const KEY = 'raiz_theme';

export function getTheme() {
  try { return localStorage.getItem(KEY) || 'auto'; } catch { return 'auto'; }
}

function effectiveDark(theme) {
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

// PRÉVIA (temporário): como as figuras do Treino aparecem no tema escuro. Sai depois da escolha.
const FIG_KEY = 'raiz_fig_escuro';
export function getFigDark() {
  try { return localStorage.getItem(FIG_KEY) || 'cartao'; } catch { return 'cartao'; }
}
export function setFigDark(v) {
  try { localStorage.setItem(FIG_KEY, v); } catch { /* ignore */ }
  applyTheme();
}

export function applyTheme(theme = getTheme()) {
  const root = document.documentElement;
  root.setAttribute('data-figdark', getFigDark());
  if (theme === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', effectiveDark(theme) ? '#111312' : '#F6F6F3');
}

export function setTheme(theme) {
  try { localStorage.setItem(KEY, theme); } catch { /* ignore */ }
  applyTheme(theme);
}

if (typeof window !== 'undefined' && window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    if (getTheme() === 'auto') applyTheme('auto');
  });
}
