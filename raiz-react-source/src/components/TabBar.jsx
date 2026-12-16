import { useId } from "react";
import { NAV_ITEMS, NavIcon } from './ui/Icons';

export default function TabBar({ view, onNavigate }) {
  return (
    <nav className="tabbar" aria-label="Navegação inferior">
      {NAV_ITEMS.filter(i => i.inTabbar).map(item => (
        <button
          key={item.view}
          aria-current={view === item.view ? "page" : undefined}
          className={`tab ${view === item.view ? 'active' : ''}`}
          onClick={() => onNavigate(item.view)}
        >
          <NavIcon item={item} />
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

// Navegação com seleção automática em grupos de opções e abas.
export function moveSelection(event) {
  const group = event.currentTarget;
  const radio = group.getAttribute('role') === 'radiogroup';
  const items = Array.from(group.querySelectorAll(radio ? '[role="radio"]' : '[role="tab"]'));
  const index = items.indexOf(event.target);
  if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
  let next;
  switch (event.key) {
    case 'Home': next = 0; break;
    case 'End': next = items.length - 1; break;
    case 'ArrowLeft': next = index - 1; break;
    case 'ArrowRight': next = index + 1; break;
    case 'ArrowUp': if (!radio) return; next = index - 1; break;
    case 'ArrowDown': if (!radio) return; next = index + 1; break;
    default: return;
  }
  event.preventDefault();
  const item = items[(next + items.length) % items.length];
  item.focus();
  if (item !== event.target) item.click();
}

export function PanelTabs({ label, options, value, onChange, action, children }) {
  const id = useId();
  return (
    <>
      <div className="panel-heading">
        <div className="panel-tabs" role="tablist" aria-label={label} onKeyDown={moveSelection}>
          {options.map(([key, text]) => (
            <button type="button" key={key} id={`${id}-${key}`} role="tab"
              aria-selected={value === key} aria-controls={id} tabIndex={value === key ? 0 : -1}
              onClick={() => onChange(key)}>
              {text}
            </button>
          ))}
        </div>
        {action}
      </div>
      <div role="tabpanel" id={id} aria-labelledby={`${id}-${value}`} tabIndex={0}>
        {children}
      </div>
    </>
  );
}
