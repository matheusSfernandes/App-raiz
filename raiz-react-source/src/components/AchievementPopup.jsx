import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useAppData } from '../context/AppDataContext';
import { computeAchievements, loadAchievementStats, TIER_COLORS } from '../lib/achievements';
import { readSeen, markSeen } from '../lib/achievementsSeen';
import { primeRestAudio } from '../lib/effects';
import { playAchievementSound, SOUND_NAMES } from '../lib/achievementSound';
import { isOnline, SAVED_EVENT } from '../lib/offline';
import { Medal } from './ui/ProgressSymbols';
import LeafConfetti from './ui/LeafConfetti';

// Gravações que podem desbloquear uma conquista e nem sempre mudam os dados gerais do app
const TABLES = new Set(['tasks', 'habit_logs', 'goals', 'goal_steps', 'journal_entries', 'study_sessions', 'workout_sessions', 'workout_sets']);
const WAIT = 1200;  // espera a gravação e a tela assentarem; várias ações seguidas viram uma conferência só
const SHOWN = 4;
const FLIP = 950;   // o check sobe e vira a medalha; som e confete entram no meio da virada (tempos em .ach-pop-flip)

// Só nas prévias: com ?testar-conquista no endereço, mostra uma conquista já desbloqueada, sorteada, sem mudar dados.
// ?testar-conquista=1, 2 ou 3 escolhe o som.
const testParam = location.hostname === 'app-raiz.pages.dev' ? null : new URLSearchParams(location.search).get('testar-conquista');
let testing = testParam !== null;
const testSound = SOUND_NAMES[Number(testParam) - 1];

// Não interrompe quem está digitando, com o app em segundo plano ou com outra janela aberta
const isBusy = () => document.hidden || document.activeElement?.matches('input, textarea, select')
  || !!document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]');

function PopupCard({ list, onClose, onSeeAll }) {
  const ref = useRef(null);
  const medal = useRef(null);
  const main = list[0];
  const many = list.length > 1;
  const rest = list.length - SHOWN;

  useLayoutEffect(() => {
    const dialog = ref.current;
    const before = document.activeElement;
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sound = setTimeout(() => playAchievementSound(testSound), still ? 0 : FLIP);
    return () => { clearTimeout(sound); dialog.close(); if (before?.isConnected) before.focus({ preventScroll: true }); };
  }, []);

  return (
    <dialog ref={ref} className="ach-pop" tabIndex={-1} aria-labelledby="ach-pop-title" onCancel={e => { e.preventDefault(); onClose(); }}>
      <div className="ach-pop-card">
      <div className="ach-pop-medal" ref={medal}>
        <div className="ach-pop-flip">
          <svg className="ach-pop-check" viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="38" /><path d="M28 45l11 11 21-23" pathLength="1" /></svg>
          <Medal achievement={main} />
        </div>
      </div>
      <div className="ach-pop-kicker">{many ? `${list.length} conquistas desbloqueadas` : 'Conquista desbloqueada'}</div>
      <h2 id="ach-pop-title">{main.title}</h2>
      <p>{main.desc}</p>
      <div className="ach-pop-meta">{TIER_COLORS[main.tier].label} · +{main.pts} pts</div>
      {many && (
        <ul>
          {list.slice(1, SHOWN).map(a => (
            <li key={a.id}><Medal achievement={a} /><span><strong>{a.title}</strong>{TIER_COLORS[a.tier].label} · +{a.pts} pts</span></li>
          ))}
          {rest > 0 && <li className="more">e mais {rest}</li>}
        </ul>
      )}
      <div className="btn-row">
        <button type="button" className="btn ghost" onClick={onSeeAll}>Ver conquistas</button>
        <button type="button" className="btn" onClick={onClose}>Continuar</button>
      </div>
      </div>
      <LeafConfetti delay={FLIP} originRef={medal} tierColor={TIER_COLORS[main.tier].color} />
    </dialog>
  );
}

// Confere as conquistas ao abrir o app e depois de cada ação; mostra as que a pessoa ainda não viu neste aparelho
export default function AchievementPopup({ onNavigate }) {
  const { user, habits, transactions, profile, refreshed } = useAppData();
  const [found, setFound] = useState([]);
  const [showing, setShowing] = useState(null);
  const data = useRef(null);
  const timer = useRef(0);
  const round = useRef(0);
  useEffect(() => { data.current = { user, habits, transactions, profile }; });

  const check = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      if (!isOnline()) return; // as contagens vêm do servidor; confere quando a internet voltar
      const me = ++round.current;
      try {
        const stats = await loadAchievementStats(data.current, { strict: true });
        if (me !== round.current) return;
        const unlocked = computeAchievements(stats).cards.filter(a => a.unlocked);
        if (testing && unlocked.length) {
          testing = false;
          if (!readSeen(data.current.user.id)) markSeen(data.current.user.id, unlocked.map(a => a.id));
          setFound([unlocked[Math.floor(Math.random() * unlocked.length)]]);
          return;
        }
        const seen = readSeen(data.current.user.id);
        // primeira vez neste aparelho: o que já estava desbloqueado não é novidade
        if (!seen) { markSeen(data.current.user.id, unlocked.map(a => a.id)); return; }
        setFound(unlocked.filter(a => !seen.has(a.id)).reverse()); // a de maior categoria primeiro
      } catch { /* leitura incompleta: confere de novo na próxima ação */ }
    }, WAIT);
  }, []);

  useEffect(() => { if (refreshed) check(); }, [refreshed, habits, transactions, profile, check]);
  useEffect(() => {
    if (!refreshed) return undefined;
    const onSaved = e => { if (TABLES.has(e.detail)) check(); };
    window.addEventListener(SAVED_EVENT, onSaved);
    return () => window.removeEventListener(SAVED_EVENT, onSaved);
  }, [refreshed, check]);
  useEffect(() => () => { clearTimeout(timer.current); round.current++; }, []);
  // O iPhone só libera som depois de um toque: destrava no primeiro, para o som da conquista poder tocar depois
  useEffect(() => {
    window.addEventListener('pointerup', primeRestAudio, { once: true });
    return () => window.removeEventListener('pointerup', primeRestAudio);
  }, []);

  useEffect(() => {
    if (!found.length || showing) return undefined;
    const open = () => { if (!isBusy()) setShowing(found); };
    open();
    const id = setInterval(open, 700);
    return () => clearInterval(id);
  }, [found, showing]);

  // Só conta como vista ao fechar: se o app fechar antes, o cartão volta na próxima abertura
  function close() {
    const ids = new Set(showing.map(a => a.id));
    markSeen(user.id, [...ids]);
    setFound(list => list.filter(a => !ids.has(a.id)));
    setShowing(null);
  }

  if (!showing) return null;
  return <PopupCard list={showing} onClose={close} onSeeAll={() => { close(); onNavigate('conquistas'); }} />;
}
