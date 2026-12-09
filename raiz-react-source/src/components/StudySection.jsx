import { useEffect, useState, useCallback } from 'react';
import { useAppData } from '../context/AppDataContext';
import { sb } from '../lib/supabaseClient';
import { todayKey, dateToKey, formatKeyBR } from '../lib/helpers';

const PAGE = 5;
const MINUTES = [15, 25, 45, 60, 90, 120];
export const REVIEW_DAYS = [1, 7, 30];

function addDays(key, n) {
  const d = new Date(key + 'T12:00:00'); d.setDate(d.getDate() + n); return dateToKey(d);
}

// Registrar uma sessão de estudo cria 3 tarefas de revisão (1, 7 e 30 dias depois)
export default function StudySection() {
  const { user, showToast } = useAppData();
  const [subject, setSubject] = useState('');
  const [minutes, setMinutes] = useState(25);
  const [saving, setSaving] = useState(false);
  const [sessions, setSessions] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [shown, setShown] = useState(PAGE);

  const reload = useCallback(async () => {
    const [s, t] = await Promise.all([
      sb.from('study_sessions').select('*').eq('user_id', user.id).order('date_key', { ascending: false }).order('created_at', { ascending: false }).limit(60),
      sb.from('tasks').select('id,notes,done,date_key').eq('user_id', user.id).like('notes', 'study:%'),
    ]);
    setSessions(s.data || []);
    setReviews(t.data || []);
  }, [user]);
  useEffect(() => { reload(); }, [reload]);

  async function save() {
    const name = subject.trim();
    if (!name) { showToast('Diga o que você estudou.'); return; }
    setSaving(true);
    try {
      const today = todayKey();
      const { data: ses, error } = await sb.from('study_sessions').insert({ user_id: user.id, subject: name, minutes, date_key: today }).select().single();
      if (error) throw error;
      const rows = REVIEW_DAYS.map(n => ({
        user_id: user.id, done: false, title: `Revisar: ${name}`, category: 'Estudos',
        date_key: addDays(today, n), notes: `study:${ses.id}:${n}`,
      }));
      const { error: e2 } = await sb.from('tasks').insert(rows);
      if (e2) throw e2;
      setSubject('');
      showToast('Estudo registrado. Criei as revisões de 1, 7 e 30 dias.');
      await reload();
    } catch {
      showToast('Não consegui salvar. Tente de novo.');
    }
    setSaving(false);
  }

  const total = sessions ? sessions.reduce((s, x) => s + x.minutes, 0) : 0;
  return (
    <div className="study-section">
      <div className="section-title">Estudos <span className="count">{sessions ? sessions.length : 0}</span></div>
      <div className="study-form">
        <input type="text" maxLength={80} placeholder="O que você estudou? (ex.: Macroeconomia, capítulo 3)" value={subject}
          onChange={e => setSubject(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') save(); }} />
        <div className="study-min" role="radiogroup" aria-label="Duração">
          {MINUTES.map(m => (
            <button type="button" key={m} role="radio" aria-checked={minutes === m} className={minutes === m ? 'on' : ''} onClick={() => setMinutes(m)}>{m} min</button>
          ))}
        </div>
        <button type="button" className="btn" disabled={saving} onClick={save}>Registrar estudo</button>
        <div className="study-hint">Ao registrar, o app cria três tarefas de revisão, para 1, 7 e 30 dias depois. Revisar em intervalos ajuda a lembrar por mais tempo (Cepeda e colegas, 2006). Os intervalos fixos são uma escolha do app.</div>
      </div>

      {sessions && sessions.length > 0 && (
        <>
          <div className="study-total">{sessions.length} {sessions.length === 1 ? 'sessão' : 'sessões'} · {Math.floor(total / 60)} h {String(total % 60).padStart(2, '0')} min no total</div>
          {sessions.slice(0, shown).map(s => {
            const mine = reviews.filter(r => (r.notes || '').startsWith(`study:${s.id}:`));
            return (
              <div className="study-row" key={s.id}>
                <div className="study-row-top"><span className="study-subj">{s.subject}</span><span className="study-meta">{formatKeyBR(s.date_key)} · {s.minutes} min</span></div>
                <div className="study-revs">
                  {REVIEW_DAYS.map(n => {
                    const r = mine.find(x => (x.notes || '').endsWith(`:${n}`));
                    return <span key={n} className={`study-rev ${r?.done ? 'done' : ''}`}>{r?.done ? '✓ ' : ''}{n === 1 ? '1 dia' : `${n} dias`}</span>;
                  })}
                </div>
              </div>
            );
          })}
          {sessions.length > shown && <button type="button" className="btn ghost" style={{ marginTop: 8 }} onClick={() => setShown(n => n + PAGE)}>Ver mais ({sessions.length - shown})</button>}
        </>
      )}
      {sessions && sessions.length === 0 && <div className="empty">Nenhum estudo registrado ainda. Registre o primeiro acima.</div>}
    </div>
  );
}
