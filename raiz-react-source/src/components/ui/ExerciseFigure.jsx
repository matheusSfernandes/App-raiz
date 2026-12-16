import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { findExercise, GROUP_FIG } from '../../lib/exercises';

// Figuras dos exercícios (geradas no ChatGPT, 07/12/2026), em public/exercicios/:
// p = figurinha (160 px), g = ficha e treino um por vez (720 px).
// O service worker guarda todas no aparelho para funcionar sem internet.
export function figKeyFor(name, group) {
  return findExercise(name)?.fig || GROUP_FIG[group] || null;
}

export default function ExerciseFigure({ fig, size = 'p', className = '', label }) {
  if (!fig) return <span className={`ex-fig ${className}`} aria-hidden="true" />;
  return (
    <span className={`ex-fig ${className}`}>
      <img src={`/exercicios/${size}/${fig}.webp`} alt={label || ''} aria-hidden={label ? undefined : 'true'}
        loading="lazy" decoding="async" draggable="false" />
    </span>
  );
}

// Ficha do exercício: figura grande, grupo, equipamento e dicas.
// No celular: trava a tela de fundo, fecha no X, tocando fora ou arrastando para baixo.
export function ExerciseSheet({ name, trigger, onClose }) {
  const ex = findExercise(name);
  const sheetRef = useRef(null);
  const bodyRef = useRef(null);
  const drag = useRef(null);
  const [dy, setDy] = useState(0);

  const close = useEffectEvent(onClose);
  useEffect(() => {
    const sheet = sheetRef.current;
    const onKey = e => {
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab') return;
      // Os dois botões de fechar delimitam a navegação da ficha.
      const buttons = sheet.querySelectorAll('button:enabled');
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (!sheet.contains(document.activeElement) || document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    window.addEventListener('keydown', onKey);
    const y = window.scrollY || window.pageYOffset || 0;
    const body = document.body;
    const wasLocked = body.classList.contains('drawer-locked');
    if (!wasLocked) { body.classList.add('drawer-locked'); body.style.top = `-${y}px`; }
    sheet.querySelector('.sheet-close').focus({ preventScroll: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      if (!wasLocked) { body.classList.remove('drawer-locked'); body.style.top = ''; window.scrollTo(0, y); }
      trigger?.focus({ preventScroll: true });
    };
  }, [trigger]);

  function onTouchStart(e) {
    // Só arrasta para fechar quando a ficha está no topo da rolagem
    if ((bodyRef.current?.scrollTop || 0) > 0) { drag.current = null; return; }
    drag.current = e.touches[0].clientY;
  }
  function onTouchMove(e) {
    if (drag.current == null) return;
    const d = e.touches[0].clientY - drag.current;
    setDy(d > 0 ? d : 0);
  }
  function onTouchEnd() {
    if (drag.current == null) return;
    drag.current = null;
    if (dy > 90) onClose(); else setDy(0);
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" ref={sheetRef} role="dialog" aria-modal="true" aria-label={name} onClick={e => e.stopPropagation()}
        onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
        style={dy ? { transform: `translateY(${dy}px)`, transition: 'none' } : undefined}>
        <div className="sheet-top">
          <div className="sheet-grab" />
          <button type="button" className="sheet-close" aria-label="Fechar" onClick={onClose}>×</button>
        </div>
        <div className="sheet-body" ref={bodyRef} tabIndex={0} role="region" aria-label="Instruções do exercício">
          <div className="sheet-fig"><ExerciseFigure fig={ex?.fig} size="g" label={`Ilustração: ${name}`} /></div>
          <div className="sheet-title">{ex?.name || name}</div>
          {ex ? (
            <>
              <div className="sheet-chips"><span className="chip">{ex.group}</span><span className="chip">{ex.equipment}</span></div>
              <ol className="sheet-tips">{ex.tips.map((t, i) => <li key={i}>{t}</li>)}</ol>
            </>
          ) : (
            <div className="notif-hint" style={{ marginTop: 8 }}>Exercício personalizado: ainda sem ficha na biblioteca.</div>
          )}
        </div>
        <button className="btn" style={{ marginTop: 14 }} onClick={onClose}>Fechar</button>
      </div>
    </div>
  );
}
