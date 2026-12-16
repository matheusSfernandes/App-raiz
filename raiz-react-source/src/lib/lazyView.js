import { lazy } from 'react';
import ViewError from '../components/ui/ViewError';

const loaders = [];
const RELOADED = 'raiz-recarregou-tela';

// Tela baixada à parte. Se o arquivo não existir mais (saiu versão nova com o app aberto), recarrega uma vez.
export function lazyView(load) {
  loaders.push(load);
  return lazy(async () => {
    try {
      const mod = await load();
      try { sessionStorage.removeItem(RELOADED); } catch { /* sem armazenamento */ }
      return mod;
    } catch {
      let again = true;
      try { again = !!sessionStorage.getItem(RELOADED); sessionStorage.setItem(RELOADED, '1'); } catch { /* sem armazenamento */ }
      if (again || !navigator.onLine) return { default: ViewError };
      location.reload();
      return new Promise(() => {});
    }
  });
}

export function preloadViews() {
  const run = () => loaders.forEach(load => load().catch(() => {}));
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 800);
}

