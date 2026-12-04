import { useEffect, useState } from 'react';
import { findExercise, GROUP_FIG } from '../../lib/exercises';

// As ilustrações ficam num arquivo separado, carregado só quando a aba Treino mostra uma figura.
let cache = null;
let pending = null;
function loadFigures() {
  if (cache) return Promise.resolve(cache);
  if (!pending) pending = import('../../lib/exerciseFigures.js').then(m => (cache = m.default));
  return pending;
}

export function figKeyFor(name, group) {
  return findExercise(name)?.fig || GROUP_FIG[group] || null;
}

export default function ExerciseFigure({ fig, className = '', label }) {
  const [figs, setFigs] = useState(cache);
  useEffect(() => { if (!figs) loadFigures().then(setFigs); }, [figs]);
  const f = fig && figs ? figs[fig] : null;
  if (!f) return <span className={`ex-fig ${className}`} aria-hidden="true" />;
  return (
    <svg className={`ex-fig ${className}`} viewBox={f.vb} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
      {f.red.map((p, i) => (
        <polygon key={i} points={p} className="ex-fig-muscle" />
      ))}
      <path d={f.d} fill="currentColor" fillRule={f.rule} />
    </svg>
  );
}

// Ficha do exercício: figura grande, grupo, equipamento e dicas
export function ExerciseSheet({ name, onClose }) {
  const ex = findExercise(name);
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={name} onClick={e => e.stopPropagation()}>
        <div className="sheet-grab" />
        <div className="sheet-fig"><ExerciseFigure fig={ex?.fig} label={`Ilustração: ${name}`} /></div>
        <div className="sheet-title">{ex?.name || name}</div>
        {ex ? (
          <>
            <div className="sheet-chips"><span className="chip">{ex.group}</span><span className="chip">{ex.equipment}</span></div>
            <ol className="sheet-tips">{ex.tips.map((t, i) => <li key={i}>{t}</li>)}</ol>
          </>
        ) : (
          <div className="notif-hint" style={{ marginTop: 8 }}>Exercício personalizado: ainda sem ficha na biblioteca.</div>
        )}
        <button className="btn" style={{ marginTop: 14 }} onClick={onClose}>Fechar</button>
      </div>
    </div>
  );
}
