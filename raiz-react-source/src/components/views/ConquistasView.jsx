import { useState, useEffect } from 'react';
import { useAppData } from '../../context/AppDataContext';
import { computeAchievements, TIER_COLORS, ACHIEVEMENTS, AREAS, loadAchievementStats } from '../../lib/achievements';
import { Medal, LevelCard } from '../ui/ProgressSymbols';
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
      {info && <LevelCard info={info} />}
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
              <Medal achievement={a} />
              <div className="tier-tag">{tc.label}{!a.unlocked && ' · Bloqueada'}</div>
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
