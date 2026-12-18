import { Suspense, useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { sb, storedSession } from './lib/supabaseClient';
import { clearDrafts } from './lib/draft';
import { clearOfflineData } from './lib/offline';
import { sessionShouldEnd } from './lib/remember';
import OfflineBar from './components/OfflineBar';
import AuthScreen from './components/AuthScreen';
import ResetPasswordScreen from './components/ResetPasswordScreen';
import Sidebar from './components/Sidebar';
import TabBar from './components/TabBar';
import Toasts from './components/Toasts';
import AchievementPopup from './components/AchievementPopup';
import { HamburgerIcon, NAV_ITEMS, LogoMark } from './components/ui/Icons';
import { AppDataProvider, useAppData } from './context/AppDataContext';
import { lazyView, preloadViews } from './lib/lazyView';
import InicioView from './components/views/InicioView';

// O Início vem junto com o app; as outras telas são arquivos separados, baixados logo depois que o app abre
const RotinaView = lazyView(() => import('./components/views/RotinaView'));
const HabitosView = lazyView(() => import('./components/views/HabitosView'));
const FinancasView = lazyView(() => import('./components/views/FinancasView'));
const HistoricoView = lazyView(() => import('./components/views/HistoricoView'));
const PerfilView = lazyView(() => import('./components/views/PerfilView'));
const ConquistasView = lazyView(() => import('./components/views/ConquistasView'));
const FocoView = lazyView(() => import('./components/views/FocoView'));
const TreinoView = lazyView(() => import('./components/views/TreinoView'));
const MetasView = lazyView(() => import('./components/views/MetasView'));

const DAY_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const VIEWS = ['inicio', 'rotina', 'habitos', 'metas', 'treino', 'financas', 'historico', 'perfil', 'conquistas', 'foco'];

function AppShell() {
  const { profile, loading, toasts } = useAppData();
  // Abre direto numa tela quando vem de um lembrete (?view=historico&tab=revisao)
  const [view, setView] = useState(() => {
    const v = new URLSearchParams(location.search).get('view');
    return VIEWS.includes(v) ? v : 'inicio';
  });
  const [viewTab, setViewTab] = useState(() => new URLSearchParams(location.search).get('tab'));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButton = useRef(null);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  // M5 (testes 24/11): a tela atual fica no endereço (?view=rotina), então recarregar mantém a tela
  // e o Voltar do navegador ou do Android volta para a tela anterior
  useEffect(() => {
    history.replaceState({ view }, '', view === 'inicio' ? location.pathname : `?view=${view}`);
    function onPop(e) {
      const v = e.state?.view || new URLSearchParams(location.search).get('view') || 'inicio';
      setView(v); setViewTab(null); setDrawerOpen(false);
    }
    function onMsg(e) {
      if (e.data?.type !== 'open') return;
      const p = new URL(e.data.url).searchParams;
      const v = p.get('view') || 'inicio';
      setViewTab(p.get('tab'));
      setView(v);
      history.pushState({ view: v }, '', v === 'inicio' ? location.pathname : `?view=${v}`);
    }
    window.addEventListener('popstate', onPop);
    navigator.serviceWorker?.addEventListener('message', onMsg);
    return () => {
      window.removeEventListener('popstate', onPop);
      navigator.serviceWorker?.removeEventListener('message', onMsg);
    };
  }, []);

  // Com o Início já na tela, baixa as outras para a troca ser imediata
  useEffect(() => { if (!loading) preloadViews(); }, [loading]);

  // No celular quem rola é a página: cada tela começa do topo (roda depois de o menu devolver a rolagem)
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [view]);

  // Ao rolar, a faixa de cima (menu e, no Início, a marca) desfoca o conteúdo que passa por baixo
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => { if (!document.body.classList.contains('drawer-locked')) setScrolled(window.scrollY > 4); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // intent 'novo': abre a tela já com o formulário de criação aberto (usado pelo guia do primeiro acesso)
  function navigate(v, intent = null) {
    if (v !== view) history.pushState({ view: v }, '', v === 'inicio' ? location.pathname : `?view=${v}`);
    setView(v);
    setViewTab(intent);
    setDrawerOpen(false);
    const mainEl = document.querySelector('.main');
    if (mainEl) mainEl.scrollTo({ top: 0, behavior: 'instant' });
  }

  const now = new Date();
  const hour = now.getHours();
  const greet = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const nameSuffix = profile.name ? `, ${profile.name.split(' ')[0]}` : '';
  // B1 (testes 24/11): fora do Início, o título mostra o nome da tela atual
  const viewLabel = NAV_ITEMS.find(i => i.view === view)?.label || 'Hábito Raiz';
  const isHome = view === 'inicio';
  useEffect(() => { document.title = isHome ? 'Hábito Raiz' : `${viewLabel} · Hábito Raiz`; }, [isHome, viewLabel]);
  const startNew = viewTab === 'novo';

  return (
    <div className="shell">
      <Sidebar open={drawerOpen} onClose={closeDrawer} triggerRef={menuButton} view={view} onNavigate={navigate} />
      <div className="main" data-view={view}>
        <div className="top">
          <div className={`top-blur ${scrolled ? 'on' : ''}`} aria-hidden="true" />
          <div className="top-edge" aria-hidden="true" />
          <div className="top-row">
            <button ref={menuButton} className="hamburger-btn" onClick={() => setDrawerOpen(true)}
              aria-label="Menu" aria-haspopup="dialog" aria-controls="sidebar-dialog" aria-expanded={drawerOpen}><HamburgerIcon /></button>
            {isHome && <div className="top-brand"><LogoMark size={26} />Raiz</div>}
          </div>
          <div className="eyebrow">{DAY_NAMES[now.getDay()].toUpperCase()}, {now.toLocaleDateString('pt-BR')}</div>
          {isHome ? (
            <>
              <h1 className="greeting">{greet}{nameSuffix}</h1>
              <div className="quote">"{profile.quote || 'Um dia de cada vez, a raiz cresce.'}"</div>
            </>
          ) : (
            <h1 className="greeting view-title">{viewLabel}</h1>
          )}
        </div>

        <div className="content">
          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
              <div className="loading-text">Carregando seus dados...</div>
            </div>
          ) : (
            <Suspense fallback={<div className="loading-state"><div className="spinner" /><div className="loading-text">Abrindo…</div></div>}>
            <div className="dashboard-grid">
              {view === 'inicio' && <InicioView onNavigate={navigate} />}
              {view === 'rotina' && <RotinaView startNew={startNew} onNavigate={navigate} />}
              {view === 'habitos' && <HabitosView startNew={startNew} />}
              {view === 'metas' && <MetasView />}
              {view === 'treino' && <TreinoView onNavigate={navigate} />}
              {view === 'financas' && <FinancasView startNew={startNew} />}
              {view === 'historico' && <HistoricoView key={viewTab || 'h'} initialTab={viewTab} />}
              {view === 'perfil' && <PerfilView onNavigate={navigate} />}
              {view === 'conquistas' && <ConquistasView />}
              {view === 'foco' && <FocoView />}
            </div>
            </Suspense>
          )}
        </div>
      </div>
      <TabBar view={view} onNavigate={navigate} />
      <OfflineBar />
      <Toasts toasts={toasts} />
      <AchievementPopup onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(undefined);
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  useEffect(() => {
    const offlineFallback = () => (!navigator.onLine ? storedSession() : null);
    // Mesma pessoa já na tela: mantém a sessão, para não carregar tudo de novo
    const confirmSession = s => setSession(prev => (prev && s && prev.user.id === s.user.id ? prev : s));
    (async () => {
      // "Lembrar de mim" desmarcado e o app foi fechado: encerra a sessão neste aparelho
      if (sessionShouldEnd() && storedSession()) await sb.auth.signOut({ scope: 'local' }).catch(() => {});
      // Abre na hora com a sessão guardada e confirma por trás (os links de e-mail trazem a sessão no endereço)
      const stored = storedSession();
      if (stored && !location.hash && !/[?&]code=/.test(location.search)) setSession(prev => prev || stored);
      const { data, error } = await sb.auth.getSession();
      confirmSession(data.session || (error ? storedSession() : offlineFallback()));
    })();
    const { data: listener } = sb.auth.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_OUT') { clearOfflineData(); clearDrafts(); }
      if (!s && event === 'INITIAL_SESSION') { const f = storedSession(); if (f && !navigator.onLine) { confirmSession(f); return; } }
      if (event === 'INITIAL_SESSION') confirmSession(s); else setSession(s);
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      const register = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
      if (document.readyState === 'complete') register();
      else window.addEventListener('load', register, { once: true });
    }
  }, []);

  if (session === undefined) return null;
  if (passwordRecovery) return <ResetPasswordScreen onDone={() => setPasswordRecovery(false)} />;
  if (!session) return <AuthScreen />;

  return (
    <AppDataProvider user={session.user}>
      <AppShell />
    </AppDataProvider>
  );
}
