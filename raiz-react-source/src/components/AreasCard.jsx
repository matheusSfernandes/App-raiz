import { useEffect, useState } from 'react';
import { useAppData } from '../context/AppDataContext';
import { loadAreas } from '../lib/areas';
import { todayKey } from '../lib/helpers';

// Evolução por áreas da vida (constância nos últimos 30 dias)
export default function AreasCard() {
  const { user } = useAppData();
  const [data, setData] = useState(null);
  const [info, setInfo] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadAreas(user.id, todayKey()).then(d => { if (!cancelled) setData(d); }).catch(() => {});
    return () => { cancelled = true; };
  }, [user]);

  if (!data) return null;
  const { overall, delta, areas, usedCount } = data;
  const trend = delta > 0 ? `+${delta} pontos em relação aos 30 dias anteriores` : delta < 0 ? `${delta} pontos em relação aos 30 dias anteriores` : 'igual aos 30 dias anteriores';

  return (
    <div className="areas-card">
      <div className="areas-head">
        <div>
          <div className="areas-title">Evolução por áreas</div>
          <div className="areas-sub">Constância nos últimos 30 dias</div>
        </div>
        <div className="areas-overall">
          <div className="areas-big">{overall}<small>%</small></div>
          <div className={`areas-trend ${delta > 0 ? 'up' : delta < 0 ? 'down' : ''}`}>{usedCount ? trend : 'sem registros ainda'}</div>
        </div>
      </div>
      <div className="areas-list">
        {areas.map(a => (
          <div className={`area-row ${a.inUse ? '' : 'off'}`} key={a.id}>
            <div className="area-row-top">
              <span className="area-name"><span className="area-dot" style={{ background: a.color }} />{a.label}</span>
              <span className="area-val">{a.inUse ? `${a.days} de 30 dias · ${a.pct}%` : 'sem uso'}</span>
            </div>
            <div className="area-track"><div className="area-fill" style={{ width: `${a.pct}%`, background: a.color }} /></div>
          </div>
        ))}
      </div>
      <button type="button" className="link-btn areas-info-btn" onClick={() => setInfo(v => !v)}>{info ? 'Esconder' : 'Como é calculado'}</button>
      {info && (
        <div className="areas-info">
          Cada barra é a quantidade de dias, nos últimos 30, em que você teve pelo menos um registro naquela área (hábito feito, tarefa concluída, lançamento, treino, diário, sono ou etapa de meta), dividida por 30. A evolução geral é a média das áreas em uso; áreas sem nenhum registro nos últimos 60 dias não entram na conta.
          Isso mede constância, e não a qualidade ou o resultado de cada área. A comparação é com os 30 dias imediatamente anteriores.
        </div>
      )}
    </div>
  );
}
