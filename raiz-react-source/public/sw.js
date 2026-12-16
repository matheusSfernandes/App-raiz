// Raiz v4. Apenas o HTML validado do aplicativo ocupa /.
// O armazenamento de dados e a fila offline continuam a cargo do app.
const CACHE = 'raiz-app-v4';
// Figuras do Treino (public/exercicios/p e g). Mudou alguma figura? Troque a versão para baixar de novo.
const FIG_CACHE = 'raiz-figuras-v2';
const FIGS = 'abdominal-infra abdominal-obliquo abdominal-polia abdominal-supra abdutora adutora afundo afundo-halteres agachamento-bulgaro agachamento-hack agachamento-livre agachamento-smith agachamento-sumo barra-fixa cadeira-extensora cadeira-flexora crossover crossover-polia-baixa crucifixo-inverso crucifixo-inverso-halteres desenvolvimento desenvolvimento-barra desenvolvimento-maquina elevacao-frontal elevacao-lateral elevacao-lateral-polia elevacao-pelvica encolhimento face-pull flexao fly fly-inclinado gluteo-maquina gluteo-polia hiperextensao leg-press levantamento-terra mergulho-no-banco mergulho-paralelas mesa-flexora panturrilha-em-pe panturrilha-sentado prancha prancha-lateral pulldown-bracos-estendidos pullover puxada-aberta puxada-fechada remada-aberta remada-alta remada-articulada remada-baixa remada-baixa-aberta remada-curvada remada-unilateral rosca-alternada rosca-concentrada rosca-direta rosca-inclinada rosca-martelo rosca-polia rosca-scott rosca-scott-maquina stiff supino-declinado supino-fechado supino-inclinado supino-inclinado-halteres supino-maquina supino-reto supino-reto-halteres triceps-coice triceps-corda triceps-frances triceps-frances-polia triceps-polia-barra triceps-testa triceps-testa-polia voador'.split(' ');
const FIG_URLS = FIGS.flatMap(f => [`/exercicios/p/${f}.webp`, `/exercicios/g/${f}.webp`]);

async function cacheFigures() {
  const cache = await caches.open(FIG_CACHE);
  await Promise.all(FIG_URLS.map(async u => { if (!(await cache.match(u))) { try { await cache.add(u); } catch { /* tenta depois */ } } }));
}
const FONT = '/fonts/inter-latin-5.woff2';
const CORE = [FONT, '/manifest.json', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png', '/favicon-32.png', '/icon.svg'];
const LEGAL = /^\/(termos|privacidade)(?:\.html)?\/?$/;

async function validAsset(res, path) {
  const mime = path.endsWith('.css') ? /^text\/css$/i : /^(text|application)\/javascript$/i;
  if (res.status !== 200 || res.redirected || !mime.test(res.headers.get('content-type')?.split(';')[0])) return false;
  const body = await res.clone().text();
  return !!body.trim() && !body.trimStart().startsWith('<');
}

async function ensureAsset(cache, path) {
  // O Vite inclui o hash no caminho. Nunca sobrescrever um recurso em uso.
  if (await cache.match(path, { ignoreVary: true })) return;
  const res = await fetch(path, { cache: 'no-store' });
  if (!await validAsset(res, path)) throw new Error('Recurso inválido: ' + path);
  await cache.put(path, res);
}

// Arquivos citados no HTML. A lista das telas sob demanda vem do vite.config.js.
function assetsOf(html) {
  const list = (re) => [...html.matchAll(re)].map(([, path]) => path);
  const scripts = list(/<script\b[^>]*type="module"[^>]*src="(\/assets\/[\w.-]+\.js)"/g);
  const styles = list(/<link\b[^>]*rel="stylesheet"[^>]*href="(\/assets\/[\w.-]+\.css)"/g);
  const views = /<meta name="raiz-assets" content="([^"]*)"/.exec(html)?.[1].split(' ').filter(p => /^\/assets\/[\w.-]+\.(js|css)$/.test(p)) || [];
  return { scripts, styles, views, all: [...new Set([...scripts, ...styles, ...views])] };
}

async function refreshShell(cache) {
  const res = await fetch('/', { cache: 'no-store', redirect: 'error' });
  if (res.status !== 200 || !/^text\/html\b/i.test(res.headers.get('content-type'))) throw new Error('HTML inválido');
  const html = await res.clone().text();
  const { scripts, styles, views, all } = assetsOf(html);
  if (!html.includes('<div id="root"></div>') || !html.includes('</html>') || !scripts.length || !styles.length) {
    throw new Error('Página principal incompleta');
  }
  // Sem todas as telas, a versão nova não substitui a guardada.
  await Promise.all(all.map(path => ensureAsset(cache, path)));
  const before = await (await cache.match('/'))?.text();
  // A única troca de versão é a última escrita. Abas antigas continuam usando seus hashes.
  await cache.put('/', res.clone());
  // Limpeza é opcional: se falhar, o app abre do mesmo jeito. Sem a lista de telas, não dá para saber o que apagar.
  if (views.length) {
    const old = before ? assetsOf(before).all : [];
    const changed = old.length && old.join() !== all.join();
    await cleanAssets(cache, all, changed ? old : null).catch(() => {});
  }
  return res;
}

// Espaço no aparelho: ficam a versão atual e a anterior (uma aba antiga ainda pode pedir um arquivo dela).
const PREVIOUS = '/__versao-anterior';
async function cleanAssets(cache, current, replaced) {
  if (replaced) await cache.put(PREVIOUS, new Response(JSON.stringify(replaced)));
  const saved = await cache.match(PREVIOUS);
  if (!saved) { // primeira vez com esta regra: só limpa na próxima abertura
    await cache.put(PREVIOUS, new Response('[]'));
    return;
  }
  const keep = new Set([...current, ...await saved.json()]);
  for (const req of await cache.keys()) {
    const path = new URL(req.url).pathname;
    if (path.startsWith('/assets/') && !keep.has(path)) await cache.delete(req);
  }
}

let updating;
// Internet fraca: depois deste tempo abre a versão guardada, e a nova termina de baixar por trás.
const SHELL_WAIT = 2500;
async function shell(e) {
  const cache = await caches.open(CACHE);
  updating ??= refreshShell(cache).finally(() => { updating = null; });
  const fresh = updating.then(res => res.clone());
  e.waitUntil(fresh.catch(() => {}));
  const saved = await cache.match('/');
  try {
    if (!saved) return await fresh;
    const late = new Promise(resolve => setTimeout(() => resolve(saved), SHELL_WAIT));
    return await Promise.race([fresh, late]);
  } catch { return saved || Response.error(); }
}

async function documentPage(req, path) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.status === 200 && /^text\/html\b/i.test(res.headers.get('content-type'))
        && (await res.clone().text()).includes('<title>' + (path.startsWith('/termos') ? 'Termos de uso' : 'Política de privacidade'))) {
      await cache.put(path, res.clone()).catch(() => {});
    }
    if (res.ok || res.type === 'opaqueredirect') return res;
  } catch { /* tenta a cópia do próprio documento */ }
  return (await cache.match(path)) || Response.error();
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await refreshShell(cache);
    await Promise.all(CORE.map(async path => {
      try {
        const res = await fetch(path, { cache: 'no-store' });
        if (res.ok && !res.headers.get('content-type')?.includes('text/html')) await cache.put(path, res);
      } catch { /* recursos opcionais podem ser recuperados pela rede */ }
    }));
    await cacheFigures();
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Caches de versões anteriores (figuras e aplicativo) não são mais usados e só ocupariam espaço.
    for (const k of await caches.keys()) if (k.startsWith('raiz-') && k !== FIG_CACHE && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin && req.mode === 'navigate') {
    if (url.pathname === '/' || url.pathname === '/index.html') e.respondWith(shell(e));
    else {
      const legal = LEGAL.exec(url.pathname);
      if (legal) e.respondWith(documentPage(req, '/' + legal[1] + '.html'));
    }
    return;
  }

  if (sameOrigin && url.pathname.startsWith('/exercicios/')) {
    e.respondWith((async () => {
      const cache = await caches.open(FIG_CACHE);
      const hit = await cache.match(url.pathname);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(url.pathname, res.clone());
        return res;
      } catch {
        return Response.error();
      }
    })());
    return;
  }

  if (sameOrigin && (url.pathname.startsWith('/assets/') || CORE.includes(url.pathname))) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(req, { ignoreVary: true });
      if (hit && (url.pathname === FONT || !CORE.includes(url.pathname))) return hit;
      try {
        const res = await fetch(req);
        const valid = url.pathname.startsWith('/assets/')
          ? await validAsset(res, url.pathname)
          : res.ok && !res.headers.get('content-type')?.includes('text/html');
        if (valid) {
          await c.put(req, res.clone()).catch(() => {});
        }
        return valid || !hit ? res : hit;
      } catch {
        return hit || Response.error();
      }
    })());
  }
});

// Lembrete enviado pelo servidor (função send-reminders)
self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(data.title || 'Hábito Raiz', {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/favicon-32.png',
    tag: data.tag,
    data: { url: data.url || '/' },
  }));
});

// Toque na notificação: abre (ou foca) o app na tela certa
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/', self.location.origin).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.startsWith(self.location.origin)) {
        await c.focus();
        c.postMessage({ type: 'open', url });
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
