import { useLayoutEffect, useRef, useState } from 'react';
import { sb } from '../lib/supabaseClient';
import { NAV_ITEMS, NavIcon, LogoMark, PanelIcon } from './ui/Icons';

// No computador (900 px ou mais) o menu fica fixo ao lado do conteúdo e pode ser recolhido
// para só os ícones, como no Claude. A escolha fica guardada neste aparelho.
const COLLAPSE_KEY = 'raiz-menu-recolhido';
function readCollapsed() { try { return localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { return false; } }

export default function Sidebar({ open, onClose, triggerRef, view, onNavigate }) {
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 900px)').matches);
  const dialogRef = useRef(null);
  const navRef = useRef(null);
  const transferFocus = useRef(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  function toggleCollapsed() {
    setCollapsed(c => { try { localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1'); } catch { /* sem armazenamento */ } return !c; });
  }

  useLayoutEffect(() => {
    const media = window.matchMedia('(min-width: 900px)');
    function resize() {
      transferFocus.current = navRef.current.contains(document.activeElement) ||
        dialogRef.current?.open || triggerRef.current === document.activeElement;
      onClose();
      setDesktop(media.matches);
    }
    media.addEventListener('change', resize);
    return () => media.removeEventListener('change', resize);
  }, [onClose, triggerRef]);

  useLayoutEffect(() => {
    if (!transferFocus.current) return;
    transferFocus.current = false;
    const target = desktop ? navRef.current.querySelector('[aria-current="page"]') : triggerRef.current;
    target?.focus();
  }, [desktop, triggerRef]);

  useLayoutEffect(() => {
    if (desktop || !open) return;
    const dialog = dialogRef.current;
    const trigger = triggerRef.current;
    const y = window.scrollY;
    document.body.classList.add('drawer-locked');
    document.body.style.top = `-${y}px`;
    // O diálogo nativo também torna inertes a barra inferior e os avisos.
    dialog.showModal();
    navRef.current.focus({ preventScroll: true });
    return () => {
      dialog.close();
      document.body.classList.remove('drawer-locked');
      document.body.style.top = '';
      window.scrollTo(0, y);
      trigger.focus({ preventScroll: true });
    };
  }, [desktop, open, triggerRef]);

  function cycleFocus(event) {
    if (event.key !== 'Tab') return;
    const buttons = navRef.current.querySelectorAll('button:enabled');
    const first = buttons[0], last = buttons[buttons.length - 1];
    if (event.target === navRef.current || event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  const navigation = (
    <nav ref={navRef} tabIndex={desktop ? undefined : -1} className={`sidebar ${open ? 'open' : ''} ${desktop && collapsed ? 'collapsed' : ''}`} id="sidebar" aria-label="Menu">
      <div className="sidebar-logo">
        <LogoMark size={26} /><span className="sidebar-logo-text">Hábito Raiz</span>
        {desktop ? (
          <button type="button" className="sidebar-collapse" onClick={toggleCollapsed}
            aria-label={collapsed ? 'Abrir menu' : 'Recolher menu'} title={collapsed ? 'Abrir menu' : 'Recolher menu'} aria-expanded={!collapsed}>
            <PanelIcon />
          </button>
        ) : (
          <button type="button" className="sidebar-close" aria-label="Fechar menu" onClick={onClose}>
            <NavIcon item={{ path: 'M6 6l12 12M18 6L6 18' }} />
          </button>
        )}
      </div>
      {NAV_ITEMS.map(item => (
        <button
          key={item.view}
          className={`tab ${view === item.view ? 'active' : ''}`}
          onClick={() => onNavigate(item.view)}
          title={desktop && collapsed ? item.label : undefined}
          aria-current={view === item.view ? 'page' : undefined}
        >
          <NavIcon item={item} />
          <span>{item.label}</span>
        </button>
      ))}
      <button className="logout-btn" onClick={() => sb.auth.signOut()}>Sair</button>
    </nav>
  );

  if (desktop) return navigation;
  return (
    <dialog id="sidebar-dialog" ref={dialogRef} aria-label="Menu" onKeyDown={cycleFocus}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      {navigation}
    </dialog>
  );
}
