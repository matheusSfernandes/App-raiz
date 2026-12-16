import { useId } from 'react';

// Aviso no alto do formulário quando o app devolve o que ficou sem salvar
export function DraftNote({ draft }) {
  if (!draft.restored) return null;
  return (
    <div className="draft-note" role="status">
      <span>Recuperei o que você tinha digitado.</span>
      <button type="button" className="link-btn" onClick={draft.discard}>Descartar</button>
    </div>
  );
}

// Liga a mensagem de erro ao campo certo e leva a pessoa até ele.
// text: mensagem visível ('' quando não há); field: nome do campo com problema.
export function useFormError(text, field) {
  const id = useId();
  const mark = name => ({ 'data-field': `${id}${name}` });
  return {
    mark, // botões e grupos: só recebem o foco
    at: name => ({ ...mark(name), ...(text && field === name ? { 'aria-invalid': true, 'aria-describedby': id } : {}) }),
    focus: name => {
      const el = [...document.querySelectorAll('[data-field]')].find(x => x.dataset.field === `${id}${name}`);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: 'center' });
    },
    hint: text ? <div className="form-hint" id={id} role="alert">{text}</div> : null,
  };
}
