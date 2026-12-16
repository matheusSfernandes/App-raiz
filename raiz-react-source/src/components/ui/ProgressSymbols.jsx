import { LEVELS } from '../../lib/achievements';
import { CalendarIcon, CheckIcon, FlameIcon, FreezeIcon, LockIcon, NavIcon, NAV_ITEMS } from './Icons';

const areaViews = { tarefas: 'rotina', estudos: 'foco', diario: 'historico', geral: 'inicio' };
const marks = {
  bronze: 'M20 39h4',
  prata: 'M17 38l3 1m4 0 3-1',
  ouro: 'M16 38l2 .5M22 39v-2m4 1.5 2-.5',
  diamante: 'M22 35l3 3-3 3-3-3z',
  lendario: 'M16 36l3 2 3-4 3 4 3-2-1 5H17z',
};

function Motif({ area, id }) {
  if (id === 'freeze1') return <FreezeIcon />;
  if (id === 'gl_step') return <NavIcon item={{ path: 'M3 20h6v-6h6V8h6V4' }} />;
  if (id === 'has_goal') return <NavIcon item={{ target: true }} />;
  if (id === 'jr_first') return <NavIcon item={{ path: 'M4 4h12v16H4zM8 4v16M20 5v12' }} />;
  if (/^(streak|jr_streak|st_streak)/.test(id)) return <FlameIcon />;
  if (/^(logs|gl_done|st_review)/.test(id)) return <CheckIcon />;
  if (/^(age|wk_week|wk_4weeks|st_days)/.test(id)) return <CalendarIcon />;
  if (id.startsWith('wk_record')) return <NavIcon item={{ trophy: true }} />;
  if (id.startsWith('wk_vol')) return <NavIcon item={{ path: 'M4 20V14M12 20V9M20 20V4' }} />;
  if (id.startsWith('cats')) return <NavIcon item={{ path: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z' }} />;
  if (area === 'estudos') return <NavIcon item={{ path: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14' }} />;
  return <NavIcon item={NAV_ITEMS.find(item => item.view === (areaViews[area] || area))} />;
}

export function Medal({ achievement }) {
  const { unlocked, tier } = achievement;
  return (
    <div className="trophy" aria-hidden="true">
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 37a18 18 0 1 1 20 0" />
        <path d={marks[tier]} />
      </svg>
      <span className="trophy-icon"><Motif {...achievement} /></span>
      {!unlocked && <span className="lock-badge"><LockIcon /></span>}
    </div>
  );
}

// A silhueta cresce da semente à árvore, sem o aro das medalhas.
const plants = [
  'M6 19Q2 9 18 4Q22 20 6 19L13 11',
  'M12 21V11Q12 4 21 4Q21 12 12 12M12 16Q3 16 3 8Q12 8 12 16',
  'M12 21V8L7 3M12 8L17 3M12 17Q3 17 3 10Q12 10 12 17',
  'M12 21V3M12 11Q4 11 4 4Q12 4 12 11M12 17Q21 17 21 10Q12 10 12 17',
  'M12 21V10Q6 6 12 2Q18 6 12 10M12 17Q3 17 3 9Q12 9 12 17Q21 17 21 9Q12 9 12 17',
  'M12 21V9M8 21h8M12 16l-5-5m5 5 5-5M8 17C1 17 1 8 6 8C6 1 18 1 18 8C23 8 23 17 16 17',
  'M12 21V9M5 22l7-3 7 3M12 15l-5-5m5 5 5-5M8 16Q0 16 2 10L3 5Q7 5 12 2Q17 5 21 5L22 10Q24 16 16 16',
];

export function LevelCard({ info }) {
  const { level, nextLevel, totalPoints, barPct } = info;
  const index = LEVELS.findIndex(entry => entry.name === level.name);
  return (
    <div className="level-card">
      <div className="level-top">
        <div className="level-icon" aria-hidden="true"><NavIcon item={{ path: plants[index] }} /></div>
        <div>
          <div className="level-name">{level.name}</div>
          <div className="level-pts">{totalPoints} pontos</div>
        </div>
      </div>
      <div className="level-bar-track"><div className="level-bar-fill" style={{ width: `${barPct}%` }} /></div>
      <div className="level-next">
        {nextLevel ? `${nextLevel.min - totalPoints} pts para ${nextLevel.name}` : 'Nível máximo alcançado'}
      </div>
    </div>
  );
}
