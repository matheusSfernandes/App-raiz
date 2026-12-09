import { useEffect, useState } from 'react';
import { useAppData } from '../context/AppDataContext';
import { MOODS, loadJournal, saveJournal } from '../lib/journal';
import MoodFace from './ui/MoodFace';
import { todayKey, formatKeyBR, dateToKey } from '../lib/helpers';
import TimeInput from './ui/TimeInput';
import { sleepHours, sleepSummary, formatHours } from '../lib/sleep';

const EMPTY_EXTRA = { good_1: '', good_2: '', good_3: '', plan_if: '', plan_then: '', sleep_bed: '', sleep_wake: '' };
const EXTRA_KEYS = Object.keys(EMPTY_EXTRA);
const extraFrom = row => Object.fromEntries(EXTRA_KEYS.map(k => [k, row?.[k] || '']));

// Humor + uma linha do dia. Usado no Início (hoje) e no Histórico (dia escolhido).
export default function JournalCard({ dateKey = todayKey(), title, onSaved }) {
  const { user, showToast } = useAppData();
  const [entry, setEntry] = useState(null);
  const [note, setNote] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [extra, setExtra] = useState(EMPTY_EXTRA);
  const [week, setWeek] = useState([]);

  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    loadJournal(user.id, dateKey, dateKey).then(rows => {
      if (cancelled) return;
      setEntry(rows[0] || null);
      setNote(rows[0]?.note || '');
      setExtra(extraFrom(rows[0]));
      setOpen(EXTRA_KEYS.some(k => rows[0]?.[k]));
      setLoaded(true);
    });
    return () => { cancelled = true; };
  }, [user, dateKey]);

  // noites dos 7 dias que terminam no dia mostrado
  useEffect(() => {
    let cancelled = false;
    const end = new Date(dateKey + 'T12:00:00'); const start = new Date(end); start.setDate(start.getDate() - 6);
    loadJournal(user.id, dateToKey(start), dateKey).then(rows => { if (!cancelled) setWeek(rows); });
    return () => { cancelled = true; };
  }, [user, dateKey, entry?.sleep_bed, entry?.sleep_wake]);

  async function save(fields) {
    setSaving(true);
    try {
      const row = await saveJournal(user.id, dateKey, { mood: entry?.mood ?? null, note: note.trim() || null, ...fields });
      setEntry(row);
      onSaved?.(row);
    } catch {
      showToast('Não consegui salvar o diário. Tente de novo.');
    }
    setSaving(false);
  }

  const extraChanged = EXTRA_KEYS.some(k => extra[k].trim() !== (entry?.[k] || ''));
  const extraFilled = EXTRA_KEYS.some(k => (entry?.[k] || '').trim());
  function saveExtra() {
    save(Object.fromEntries(EXTRA_KEYS.map(k => [k, extra[k].trim() || null])));
  }
  const hours = sleepHours(extra.sleep_bed, extra.sleep_wake);
  const summary = sleepSummary(week);
  const setX = (k, v) => setExtra(e => ({ ...e, [k]: v }));

  const noteChanged = (note.trim() || null) !== (entry?.note || null);
  const isToday = dateKey === todayKey();

  return (
    <div className="journal-card">
      <div className="journal-head">
        <span>{title || (isToday ? 'Como foi seu dia?' : `Diário de ${formatKeyBR(dateKey)}`)}</span>
        {entry?.mood && <span className="journal-saved">salvo</span>}
      </div>
      <div className="mood-row" role="radiogroup" aria-label="Humor do dia">
        {MOODS.map(m => (
          <button key={m.v} role="radio" aria-checked={entry?.mood === m.v} disabled={!loaded || saving}
            className={`mood-btn ${entry?.mood === m.v ? `on mood-${m.v}` : ''}`}
            onClick={() => save({ mood: entry?.mood === m.v ? null : m.v })}>
            <MoodFace mood={m.v} colored={entry?.mood === m.v} /><span className="mood-label">{m.label}</span>
          </button>
        ))}
      </div>
      <div className="journal-note">
        <input type="text" maxLength={200} placeholder="Uma linha sobre o dia (opcional)" value={note}
          disabled={!loaded} onChange={e => setNote(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && noteChanged) save({}); }} />
        {noteChanged && <button className="btn" disabled={saving} onClick={() => save({})}>Salvar</button>}
      </div>
      <button className="journal-more" disabled={!loaded} aria-expanded={open} onClick={() => setOpen(o => !o)}>
        {open ? 'Esconder' : extraFilled ? 'Ver sono, coisas boas e plano' : 'Sono, 3 coisas boas e um plano'}
      </button>
      {open && (
        <div className="journal-extra">
          <div className="journal-sub">Sono (noite que terminou hoje)</div>
          <div className="sleep-row">
            <div><span className="sleep-lbl">Dormi às</span><TimeInput value={extra.sleep_bed} onChange={v => setX('sleep_bed', v)} label="Dormi às" emptyLabel="Horário" /></div>
            <div><span className="sleep-lbl">Acordei às</span><TimeInput value={extra.sleep_wake} onChange={v => setX('sleep_wake', v)} label="Acordei às" emptyLabel="Horário" /></div>
          </div>
          {hours != null && <div className="sleep-sum">Dormiu {formatHours(hours)}</div>}
          {summary && (
            <div className="sleep-sum">
              Média das últimas {summary.count} {summary.count === 1 ? 'noite' : 'noites'}: {formatHours(summary.avg)} ({summary.range})
              {summary.regularity ? `. Horário de dormir ${summary.regularity}.` : '. Com 3 noites registradas aparece a regularidade.'}
            </div>
          )}
          <div className="journal-sub">3 coisas boas de hoje</div>
          {[1, 2, 3].map(n => (
            <input key={n} type="text" maxLength={120} placeholder={`${n}. Algo bom, mesmo que pequeno`}
              value={extra[`good_${n}`]} onChange={e => setX(`good_${n}`, e.target.value)} />
          ))}
          <div className="journal-sub">Plano para amanhã: se acontecer X, então eu faço Y</div>
          <input type="text" maxLength={120} placeholder="Se... (ex.: se der vontade de pular o treino)"
            value={extra.plan_if} onChange={e => setX('plan_if', e.target.value)} />
          <input type="text" maxLength={120} placeholder="Então eu... (ex.: coloco o tênis e vou 10 minutos)"
            value={extra.plan_then} onChange={e => setX('plan_then', e.target.value)} />
          {extraChanged && <button className="btn" disabled={saving} onClick={saveExtra}>Salvar</button>}
        </div>
      )}
    </div>
  );
}
