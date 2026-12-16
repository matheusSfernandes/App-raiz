import { useEffect, useState } from 'react';
import { useAppData } from '../context/AppDataContext';
import { MOODS, loadJournal, saveJournal } from '../lib/journal';
import MoodFace from './ui/MoodFace';
import { todayKey, formatKeyBR, dateToKey } from '../lib/helpers';
import { DraftNote } from './ui/FormHelp';
import { useDraft } from '../lib/draft';
import TimeInput from './ui/TimeInput';
import { ChevronIcon } from './ui/Icons';
import { sleepHours, sleepSummary, formatHours } from '../lib/sleep';

const ic = p => ({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, ...p });
const MoonIcon = () => <svg {...ic()}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>;
const SparkIcon = () => <svg {...ic()}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /><path d="M19 17v4M17 19h4" /></svg>;
const TargetIcon = () => <svg {...ic()}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><path d="M12 12h.01" /></svg>;

const EMPTY_EXTRA = { good_1: '', good_2: '', good_3: '', plan_if: '', plan_then: '', sleep_bed: '', sleep_wake: '' };
const EXTRA_KEYS = Object.keys(EMPTY_EXTRA);
const extraFrom = row => Object.fromEntries(EXTRA_KEYS.map(k => [k, row?.[k] || '']));

// Humor + uma linha do dia. Usado no Início (hoje) e no Histórico (dia escolhido).
const OPEN_KEY = 'raiz-journal-details-open';
// Lembra se a pessoa deixou os detalhes abertos ou fechados (null = nunca escolheu)
function readOpen() { try { const v = localStorage.getItem(OPEN_KEY); return v === null ? null : v === '1'; } catch { return null; } }
function writeOpen(v) { try { localStorage.setItem(OPEN_KEY, v ? '1' : '0'); } catch { /* sem armazenamento */ } }

export default function JournalCard({ dateKey = todayKey(), title, onSaved }) {
  const { user, showToast } = useAppData();
  const [entry, setEntry] = useState(null);
  const [note, setNote] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [loadedKey, setLoadedKey] = useState(null);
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
      const saved = readOpen();
      setOpen(saved === null ? EXTRA_KEYS.some(k => rows[0]?.[k]) : saved);
      setLoaded(true);
      setLoadedKey(dateKey);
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
      showToast('Não consegui salvar o diário. Tente de novo.', undefined, { urgent: true });
    }
    setSaving(false);
  }

  const savedExtra = extraFrom(entry);
  const draft = useDraft(loaded && loadedKey === dateKey ? `${user.id}:diario:${dateKey}` : null, {
    note: [note, setNote, entry?.note || ''], extra: [extra, setExtra, savedExtra],
  }, { stamp: JSON.stringify([entry?.note || '', savedExtra]) });
  // Havia detalhes sem salvar: abre a parte recolhida para a pessoa ver
  const extraRestored = draft.restored && JSON.stringify(extra) !== JSON.stringify(savedExtra);
  useEffect(() => { if (extraRestored) setOpen(true); }, [extraRestored]);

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
      <DraftNote draft={draft} />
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
        <input type="text" maxLength={200} aria-label="Uma linha sobre o dia" enterKeyHint="done" placeholder="Uma linha sobre o dia (opcional)" value={note}
          disabled={!loaded} onChange={e => setNote(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && noteChanged) save({}); }} />
        {noteChanged && <button className="btn" disabled={saving} onClick={() => save({})}>Salvar</button>}
      </div>
      <button type="button" className={`journal-toggle ${open ? 'open' : ''}`} disabled={!loaded} aria-expanded={open} onClick={() => setOpen(o => { writeOpen(!o); return !o; })}>
        <span className="jt-icons"><MoonIcon /><SparkIcon /></span>
        <span className="jt-text">{open ? 'Esconder detalhes do dia' : extraFilled ? 'Ver sono, coisas boas e plano' : 'Sono, 3 coisas boas e um plano'}</span>
        <span className="jt-chev"><ChevronIcon /></span>
      </button>
      {open && (
        <div className="journal-extra">
          <section className="jx-card">
            <h4><MoonIcon /> Sono <small>noite que terminou hoje</small></h4>
            <div className="sleep-row">
              <label><span className="sleep-lbl">Dormi às</span><TimeInput value={extra.sleep_bed} onChange={v => setX('sleep_bed', v)} label="Dormi às" emptyLabel="Horário" /></label>
              <label><span className="sleep-lbl">Acordei às</span><TimeInput value={extra.sleep_wake} onChange={v => setX('sleep_wake', v)} label="Acordei às" emptyLabel="Horário" /></label>
            </div>
            {(hours != null || summary) && (
              <div className="sleep-chips">
                {hours != null && <span className="sleep-chip strong">Dormiu {formatHours(hours)}</span>}
                {summary && <span className="sleep-chip">Média de {summary.count} {summary.count === 1 ? 'noite' : 'noites'}: {formatHours(summary.avg)}</span>}
                {summary && <span className={`sleep-chip ${summary.range === 'dentro de 7 a 9 h' ? 'good' : 'warn'}`}>{summary.range}</span>}
                {summary?.regularity && <span className={`sleep-chip ${summary.regularity === 'regular' ? 'good' : 'warn'}`}>Horário {summary.regularity}</span>}
              </div>
            )}
            {summary && !summary.regularity && <div className="jx-hint">Com 3 noites registradas aparece a regularidade do horário.</div>}
          </section>

          <section className="jx-card">
            <h4><SparkIcon /> 3 coisas boas de hoje</h4>
            {[1, 2, 3].map(n => (
              <div className="jx-line" key={n}>
                <span className="jx-num">{n}</span>
                <input type="text" maxLength={120} aria-label={`Coisa boa ${n} de 3`} placeholder="Algo bom, mesmo que pequeno"
                  value={extra[`good_${n}`]} onChange={e => setX(`good_${n}`, e.target.value)} />
              </div>
            ))}
          </section>

          <section className="jx-card">
            <h4><TargetIcon /> Plano para amanhã <small>se X, então Y</small></h4>
            <div className="jx-line">
              <span className="jx-tag">Se</span>
              <input type="text" maxLength={120} aria-label="Plano para amanhã: se" placeholder="der vontade de pular o treino"
                value={extra.plan_if} onChange={e => setX('plan_if', e.target.value)} />
            </div>
            <div className="jx-line">
              <span className="jx-tag">Então</span>
              <input type="text" maxLength={120} aria-label="Plano para amanhã: então" placeholder="coloco o tênis e vou 10 minutos"
                value={extra.plan_then} onChange={e => setX('plan_then', e.target.value)} />
            </div>
          </section>

          {extraChanged && <button type="button" className="btn" disabled={saving} onClick={saveExtra}>Salvar detalhes do dia</button>}
        </div>
      )}
    </div>
  );
}
