// Tecla Enter do teclado do celular: mostra "próximo", "concluir" ou "buscar" e faz o que promete.
// Vale para os campos de texto dos formulários do app. Campos com ação própria no Enter declaram
// enterKeyHint no JSX e ficam de fora; login e cadastro já enviam o formulário pelo navegador.
const FORMS = '.add-form, .quit-form, .study-form, .journal-extra, .profile-account';
const FIELDS = 'input:not([type=checkbox], [type=radio], [type=hidden], [type=date], [type=time], [type=search], [disabled]), textarea:not([disabled])';

function nextField(el) {
  const list = [...el.closest(FORMS).querySelectorAll(FIELDS)].filter(x => x.offsetParent);
  return list[list.indexOf(el) + 1] || null;
}
const mine = el => el?.matches?.('input') && el.closest(FORMS) && (!el.getAttribute('enterkeyhint') || 'autoEnter' in el.dataset)
  && !el.matches('[type=checkbox], [type=radio], [type=date], [type=time]');

function label(e) {
  const el = e.target;
  if (!mine(el)) return;
  el.dataset.autoEnter = '';
  el.setAttribute('enterkeyhint', el.type === 'search' ? 'search' : nextField(el) ? 'next' : 'done');
}
export function initEnterKey() {
  if (!window.matchMedia?.('(pointer: coarse)').matches) return;
  document.addEventListener('pointerdown', label, { capture: true, passive: true });
  document.addEventListener('focusin', label);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing || e.defaultPrevented || !mine(e.target)) return;
    e.preventDefault();
    const next = e.target.type === 'search' ? null : nextField(e.target);
    if (next) next.focus(); else e.target.blur();
  });
}
