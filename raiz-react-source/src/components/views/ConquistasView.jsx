import { useState, useEffect } from 'react';
import { useAppData } from '../../context/AppDataContext';
import { computeAchievements, TIER_COLORS, ACHIEVEMENTS, AREAS, loadAchievementStats } from '../../lib/achievements';
import { LockIcon } from '../ui/Icons';
import AreasCard from '../AreasCard';

export default function ConquistasView() {
  const { habits, transactions, profile, user } = useAppData();
  const [info, setInfo] = useState(null);
  const [area, setArea] = useState('todas');
  const [shown, setShown] = useState(12);

  useEffect(() => {
    loadAchievementStats({ user, habits, transactions, profile }).then(st => setInfo(computeAchievements(st))).catch(() => {});
  }, [habits, transactions, profile, user]);

  return (
    <div className="view active">
      <div className="section-title"><span className="count">{info ? info.unlockedCount : 0} de {ACHIEVEMENTS.length} desbloqueadas</span></div>
      {info && (
        <div className="level-card" style={{ marginBottom: 20 }}>
          <div className="level-top">
            <div className="level-icon">{info.level.icon}</div>
            <div>
              <div className="level-name">{info.level.name}</div>
              <div className="level-pts">{info.totalPoints} pontos</div>
            </div>
          </div>
          <div className="level-bar-track"><div className="level-bar-fill" style={{ width: `${info.barPct}%` }} /></div>
          <div className="level-next">
            {info.nextLevel ? `${info.nextLevel.min - info.totalPoints} pts para ${info.nextLevel.icon} ${info.nextLevel.name}` : 'Nível máximo alcançado'}
          </div>
        </div>
      )}
      <AreasCard />
      <div className="list-chips" style={{ marginBottom: 14 }}>
        {AREAS.map(ar => {
          const list = info ? info.cards.filter(a => ar.id === 'todas' || a.area === ar.id) : [];
          return (
            <button type="button" key={ar.id} aria-pressed={area === ar.id} className={`list-chip ${area === ar.id ? 'on' : ''}`} onClick={() => { setArea(ar.id); setShown(12); }}>
              {ar.label}{info && ar.id !== 'todas' && <span className="list-chip-count">{list.filter(a => a.unlocked).length}/{list.length}</span>}
            </button>
          );
        })}
      </div>
      <div className="achievements-grid">
        {info && info.cards.filter(a => area === 'todas' || a.area === area).slice(0, shown).map(a => {
          const tc = TIER_COLORS[a.tier];
          return (
            <div className={`ach-card ${a.unlocked ? 'unlocked' : ''}`} key={a.id}>
              <div className={`trophy ${a.unlocked ? 'unlocked' : 'locked'}`} style={{ '--tier-color': tc.color }}>
                <span className="trophy-icon">{a.icon}</span>
                {!a.unlocked && <span className="lock-badge"><LockIcon /></span>}
              </div>
              <div className="tier-tag" style={{ color: tc.color }}>{tc.label}</div>
              <div className="ach-title">{a.title}</div>
              <div className="ach-desc">{a.desc}</div>
              {a.unlocked ? (
                <div className="ach-pts">+{a.pts} pts</div>
              ) : (
                <>
                  <div className="ach-bar-track"><div className="ach-bar-fill" style={{ width: `${(a.current / a.target) * 100}%` }} /></div>
                  <div className="ach-pts">{a.current.toLocaleString('pt-BR')}/{a.target.toLocaleString('pt-BR')}{a.unit ? ` ${a.unit}` : ''}</div>
                </>
              )}
            </div>
          );
        })}
      </div>
      {info && (() => { const total = info.cards.filter(a => area === 'todas' || a.area === area).length; return total > shown ? <button type="button" className="btn ghost" style={{ marginTop: 12 }} onClick={() => setShown(n => n + 12)}>Ver mais ({total - shown})</button> : null; })()}
    </div>
  );
}
