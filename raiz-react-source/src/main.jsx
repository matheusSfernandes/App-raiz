import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { applyTheme } from './lib/theme'
import { initEnterKey } from './lib/enterKey'

applyTheme();
initEnterKey();

// Como a pessoa está usando o app: com toque, o contorno de foco não aparece; com teclado, aparece.
addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') document.documentElement.dataset.input = 'touch';
  else delete document.documentElement.dataset.input;
}, { capture: true, passive: true });
addEventListener('keydown', (e) => {
  if (e.key === 'Tab' || e.key.startsWith('Arrow')) delete document.documentElement.dataset.input;
}, true);

// O Safari do iPhone só aplica :active (resposta ao encostar o dedo) se a página escutar toques.
addEventListener('touchstart', () => {}, { passive: true });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
