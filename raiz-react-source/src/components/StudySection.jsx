import DateInput from './ui/DateInput';
import { moveSelection } from './TabBar';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useAppData } from '../context/AppDataContext';
import { DraftNote, useFormError } from './ui/FormHelp';
import { useDraft } from '../lib/draft';
import { sb } from '../lib/supabaseClient';
import { createLoader, useReloadOnSync } from '../lib/copy';
import { must, DELETE_FAILED } from '../lib/must';
import { todayKey, formatKeyBR } from '../lib/helpers';
import { InlineIcon, FlameIcon, PlusIcon, TrashIcon, PencilIcon } from './ui/Icons';
import TimeInput from './ui/TimeInput';
import { REVIEW_DAYS, addMinutes, registerStudyPlan, SUBJECT_COLORS, STUDY_LIMITS, addDays, fmtMin, weekMinutes, parseReview, studyStreaks, daysStudied, weeklyBySubject } from '../lib/study';

const MINUTES = [15, 25, 45, 60, 90, 120];
const PAGE = 6;
const dayLabel = n => (n === 1 ? '1 dia' : `${n} dias`);

// Carrega matérias, sessões e as tarefas de revisão
export function useStudyData() {
  const { user } = useAppData();
  const [subjects, setSubjects] = useState([]);
  const [sessions, setSessions] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [plans, setPlans] = useState([]);
  const [run] = useState(createLoader);
  const reload = useCallback(copy => run(async db => {
    const [a, b, c] = await Promise.all([
      db.from('study_subjects').select('*').eq('user_id', user.id).order('created_at'),
      db.from('study_sessions').select('*').eq('user_id', user.id).order('date_key', { ascending: false }).order('created_at', { ascending: false }).limit(400),
      db.from('tasks').select('id,title,notes,done,date_key').eq('user_id', user.id).or('notes.like.study:%,notes.like.plan:%').order('date_key').limit(900),
    ]);
    return { subjects: a.data || [], sessions: b.data || [], all: c.data || [] };
  }, d => {
    setSubjects(d.subjects);
    setSessions(d.sessions);
    const all = d.all;
    setReviews(all.filter(t => t.notes?.startsWith('study:')));
    setPlans(all.filter(t => t.notes?.startsWith('plan:')));
  }, { copy: copy === true }), [user, run]);
  useEffect(() => { reload(true); }, [reload]);
  useReloadOnSync(reload);
  return { subjects, sessions, reviews, plans, reload };
}

const colorOf = (subjects, id) => subjects.find(s => s.id === id)?.color || '#8E918A';

// ---------- Hoje: revisões, resumo da semana e registro ----------

function WeekSummary({ sessions }) {
  const today = todayKey();
  const cur = weekMinutes(sessions, today), prev = weekMinutes(sessions, addDays(today, -7));
  const diff = cur - prev;
  const { current: streak, best } = studyStreaks(sessions, today);
  const d30 = daysStudied(sessions, today);
  return (
    <div className="study-week">
      <div className="study-week-l">Esta semana</div>
      <div className="study-week-v">{fmtMin(cur)}</div>
      <div className="study-week-chips">
        <span className="study-chip">{streak > 0 && <InlineIcon><FlameIcon /></InlineIcon>}{streak > 0 ? `${streak} ${streak === 1 ? 'dia seguido' : 'dias seguidos'}` : 'Sem sequência hoje'}</span>
        <span className="study-chip">{d30} de 30 dias estudados</span>
        {best > streak && <span className="study-chip">Recorde: {best} dias</span>}
      </div>
      <div className="study-week-s">{prev === 0 && cur === 0 ? 'Sem sessões nesta semana e na anterior.' : prev === 0 ? 'Semana passada: sem registro.' : `${diff >= 0 ? '+' : '−'}${fmtMin(Math.abs(diff))} vs semana passada (${fmtMin(prev)})`}</div>
    </div>
  );
}

function ReviewItem({ r, sessionById, onDone }) {
  const info = parseReview(r.notes);
  const ses = info && sessionById[info.sessionId];
  return (
    <div className="rev-item">
      <button type="button" className="check" aria-label="Marcar revisão como feita" onClick={() => onDone(r)} />
      <div className="rev-main">
        <div className="tx-desc">{r.title.replace(/^Revisar:\s*/, '')}</div>
        <div className="tx-date">Revisão de {info ? dayLabel(info.days) : ''}{ses ? ` · estudado em ${formatKeyBR(ses.date_key)}` : ''}{r.date_key < todayKey() ? ` · era para ${formatKeyBR(r.date_key)}` : ''}</div>
        {ses?.note && (
          <details className="rev-note">
            <summary>Tente lembrar antes. Abra para ver o que você anotou.</summary>
            <p>{ses.note}</p>
          </details>
        )}
      </div>
    </div>
  );
}

function ReviewsCard({ reviews, sessions, reload }) {
  const { refreshTasks, showToast, attempt } = useAppData();
  const today = todayKey();
  const [shown, setShown] = useState(5);
  const sessionById = useMemo(() => Object.fromEntries((sessions || []).map(s => [s.id, s])), [sessions]);
  const open = reviews.filter(r => !r.done);
  const due = open.filter(r => r.date_key === today);
  const late = open.filter(r => r.date_key < today).sort((a, b) => a.date_key.localeCompare(b.date_key));
  const next = open.filter(r => r.date_key > today)[0];
  async function done(r) {
    if (await attempt(() => must(sb.from('tasks').update({ done: true }).eq('id', r.id))) === null) return;
    showToast('Revisão feita.');
    await reload();
    refreshTasks();
  }
  return (
    <div className="fin-card rev-card">
      <div className="rev-head">Revisar hoje <span className="count">{due.length}</span></div>
      {due.length === 0 && <div className="bills-done">{next ? `Nenhuma revisão para hoje. A próxima é em ${formatKeyBR(next.date_key)}.` : 'Nenhuma revisão para hoje. Registre um estudo para criar as revisões.'}</div>}
      {due.map(r => <ReviewItem key={r.id} r={r} sessionById={sessionById} onDone={done} />)}
      {late.length > 0 && (
        <>
          <div className="rev-head late">Atrasadas <span className="count">{late.length}</span></div>
          {late.slice(0, shown).map(r => <ReviewItem key={r.id} r={r} sessionById={sessionById} onDone={done} />)}
          {late.length > shown && <button type="button" className="link-btn" onClick={() => setShown(n => n + 5)}>Ver mais ({late.length - shown})</button>}
        </>
      )}
    </div>
  );
}

function RegisterForm({ subjects, reload }) {
  const { user, showToast, refreshTasks } = useAppData();
  const active = subjects;
  const [subjectId, setSubjectId] = useState('');
  const [other, setOther] = useState('');
  const [note, setNote] = useState('');
  const [minutes, setMinutes] = useState(25);
  const [saving, setSaving] = useState(false);
  const useFree = active.length === 0 || subjectId === '__other';
  const chosen = active.find(s => s.id === subjectId);

  const [problem, setProblem] = useState(null); // [mensagem, campo]
  const err = useFormError(problem?.[0] || '', problem?.[1]);
  function fail(message, field) { setProblem([message, field]); err.focus(field); }
  const draft = useDraft(`${user.id}:estudo`, { subjectId: [subjectId, setSubjectId], other: [other, setOther], note: [note, setNote], minutes: [minutes, setMinutes] }, { needs: ['other', 'note'] });
  async function save() {
    const name = useFree ? other.trim() : chosen?.name;
    if (!name) { fail(useFree ? 'Diga o que você estudou.' : 'Escolha a matéria.', useFree ? 'other' : 'subject'); return; }
    setProblem(null);
    setSaving(true);
    try {
      const today = todayKey();
      const { data: ses, error } = await sb.from('study_sessions').insert({ user_id: user.id, subject: name, subject_id: useFree ? null : chosen.id, minutes, date_key: today, note: note.trim() || null }).select().single();
      if (error) throw error;
      const rows = REVIEW_DAYS.map(n => ({ user_id: user.id, done: false, title: `Revisar: ${name}`, category: 'Estudos', date_key: addDays(today, n), notes: `study:${ses.id}:${n}` }));
      const { error: e2 } = await sb.from('tasks').insert(rows);
      if (e2) throw e2;
      setOther('');
      setNote('');
      draft.clear({ other: '', note: '' });
      showToast('Estudo registrado. Criei as revisões de 1, 7 e 30 dias.');
      await reload();
      refreshTasks();
    } catch {
      showToast('Não consegui salvar. Tente de novo.', undefined, { urgent: true });
    }
    setSaving(false);
  }

  return (
    <div className="study-form">
      <div className="rev-head" style={{ marginBottom: 0 }}>Registrar estudo</div>
      <DraftNote draft={draft} />
      {active.length > 0 && (
        <label className="field">
          <span>Matéria</span>
          <select {...err.at('subject')} value={subjectId} onChange={e => setSubjectId(e.target.value)}>
            <option value="">Escolha a matéria…</option>
            {active.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            <option value="__other">Outra (sem matéria cadastrada)</option>
          </select>
        </label>
      )}
      {useFree && (
        <label className="field">
          <span>O que você estudou?</span>
          <input type="text" maxLength={80} enterKeyHint="done" placeholder="Ex.: Macroeconomia, capítulo 3" {...err.at('other')} value={other}
            onChange={e => setOther(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') save(); }} />
        </label>
      )}
      <div className="sleep-lbl">Duração</div>
      <div className="study-min" role="radiogroup" onKeyDown={moveSelection} aria-label="Duração">
        {MINUTES.map(m => (
          <button type="button" key={m} role="radio" tabIndex={minutes === m ? 0 : -1} aria-checked={minutes === m} className={minutes === m ? 'on' : ''} onClick={() => setMinutes(m)}>{m} min</button>
        ))}
      </div>
      <label className="field">
        <span>Anotação curta (opcional)</span>
        <textarea className="study-note" maxLength={500} rows={3} placeholder="Registre o que aprendeu e suas dúvidas para a revisão." value={note} onChange={e => setNote(e.target.value)} />
      </label>
      {err.hint}
      <button type="button" className="btn" disabled={saving} onClick={save}>Registrar estudo</button>
      <div className="study-hint">Ao registrar, o app cria três tarefas de revisão, para 1, 7 e 30 dias depois. Revisar em intervalos ajuda a lembrar por mais tempo (Cepeda e colegas, 2006). Os intervalos fixos são uma escolha do app.</div>
    </div>
  );
}


// ---------- Agendar estudo: vira tarefa e aparece no Seu dia e na Rotina ----------

function PlanForm({ subjects, reload }) {
  const { user, showToast, refreshTasks } = useAppData();
  const [subjectId, setSubjectId] = useState('');
  const [other, setOther] = useState('');
  const [date, setDate] = useState(todayKey());
  const [time, setTime] = useState('');
  const [minutes, setMinutes] = useState(45);
  const [saving, setSaving] = useState(false);
  const useFree = subjects.length === 0 || subjectId === '__other';
  const chosen = subjects.find(s => s.id === subjectId);
  const [problem, setProblem] = useState(null); // [mensagem, campo]
  const err = useFormError(problem?.[0] || '', problem?.[1]);
  function fail(message, field) { setProblem([message, field]); err.focus(field); }
  const draft = useDraft(`${user.id}:estudo-agendado`, { subjectId: [subjectId, setSubjectId], other: [other, setOther], date: [date, setDate], time: [time, setTime], minutes: [minutes, setMinutes] }, { needs: ['other'] });
  async function save() {
    const name = useFree ? other.trim() : chosen?.name;
    if (!name) { fail(useFree ? 'Diga o que vai estudar.' : 'Escolha a matéria.', useFree ? 'other' : 'subject'); return; }
    if (!date || date < todayKey()) { fail('Escolha uma data de hoje em diante.', 'date'); return; }
    setProblem(null);
    setSaving(true);
    try {
      const { error } = await sb.from('tasks').insert({
        user_id: user.id, done: false, title: `Estudar: ${name}`, category: 'Estudos', date_key: date,
        start_time: time || '', end_time: time ? addMinutes(time, minutes) : '', notes: `plan:${useFree ? '_' : chosen.id}:${minutes}`,
      });
      if (error) throw error;
      setOther(''); setTime('');
      draft.clear({ other: '', time: '' });
      showToast(`Estudo agendado para ${formatKeyBR(date)}${time ? ` às ${time}` : ''}. Ele aparece no Seu dia.`);
      await reload();
      refreshTasks();
    } catch { showToast('Não consegui agendar. Tente de novo.'); }
    setSaving(false);
  }
  return (
    <div className="study-form">
      <div className="rev-head" style={{ marginBottom: 0 }}>Agendar estudo</div>
      <DraftNote draft={draft} />
      {subjects.length > 0 && (
        <label className="field">
          <span>Matéria</span>
          <select {...err.at('subject')} value={subjectId} onChange={e => setSubjectId(e.target.value)}>
            <option value="">Escolha a matéria…</option>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            <option value="__other">Outra (sem matéria cadastrada)</option>
          </select>
        </label>
      )}
      {useFree && <label className="field">
        <span>O que vai estudar?</span>
        <input type="text" maxLength={80} {...err.at('other')} value={other} onChange={e => setOther(e.target.value)} />
      </label>}
      <div className="study-grid">
        <label><span className="sleep-lbl">Data</span><DateInput {...err.at('date')} min={todayKey()} value={date} onChange={e => setDate(e.target.value)} /></label>
        <div><span className="sleep-lbl">Horário (opcional)</span><TimeInput value={time} onChange={setTime} label="Horário (opcional)" emptyLabel="Sem horário" /></div>
      </div>
      <div className="sleep-lbl" style={{ marginBottom: -4 }}>Duração prevista</div>
      <div className="study-min" role="radiogroup" onKeyDown={moveSelection} aria-label="Duração prevista">
        {MINUTES.map(m => (
          <button type="button" key={m} role="radio" tabIndex={minutes === m ? 0 : -1} aria-checked={minutes === m} className={minutes === m ? 'on' : ''} onClick={() => setMinutes(m)}>{m} min</button>
        ))}
      </div>
      {err.hint}
      <button type="button" className="btn" disabled={saving} onClick={save}>Agendar estudo</button>
      <div className="study-hint">Com horário, o estudo aparece na faixa do Seu dia; sem horário, na lista “Sem horário”. Ao concluir (no Seu dia, na Rotina ou aqui), o app registra a sessão e cria as revisões de 1, 7 e 30 dias.</div>
    </div>
  );
}

function PlansCard({ plans, reload }) {
  const { user, showToast, refreshTasks, attempt } = useAppData();
  const [shown, setShown] = useState(5);
  const open = plans.filter(p => !p.done).sort((a, b) => a.date_key.localeCompare(b.date_key) || (a.start_time || '').localeCompare(b.start_time || ''));
  if (!open.length) return null;
  async function done(p) {
    if (await attempt(() => must(sb.from('tasks').update({ done: true }).eq('id', p.id))) === null) return;
    try { await registerStudyPlan(user.id, p); showToast('Estudo registrado. Criei as revisões de 1, 7 e 30 dias.'); } catch { showToast('Marquei como feito, mas não consegui registrar o estudo.'); }
    await reload();
    refreshTasks();
  }
  async function remove(p) {
    if (!confirm('Apagar este estudo agendado?')) return;
    if (await attempt(() => must(sb.from('tasks').delete().eq('id', p.id)), DELETE_FAILED) === null) return;
    await reload();
    refreshTasks();
  }
  const today = todayKey();
  return (
    <div className="fin-card rev-card">
      <div className="rev-head">Estudos agendados <span className="count">{open.length}</span></div>
      {open.slice(0, shown).map(p => (
        <div className="rev-item" key={p.id}>
          <button type="button" className="check" aria-label="Concluir e registrar estudo" onClick={() => done(p)} />
          <div className="rev-main" style={{ flex: 1 }}>
            <div className="tx-desc">{p.title.replace(/^Estudar:\s*/, '')}</div>
            <div className="tx-date">{p.date_key === today ? 'Hoje' : p.date_key < today ? `Atrasado, era ${formatKeyBR(p.date_key)}` : formatKeyBR(p.date_key)}{p.start_time ? ` às ${p.start_time}` : ' · sem horário'} · {p.notes.split(':')[2]} min</div>
          </div>
          <button className="del-btn" aria-label="Apagar estudo agendado" onClick={() => remove(p)}><TrashIcon /></button>
        </div>
      ))}
      {open.length > shown && <button type="button" className="link-btn" onClick={() => setShown(n => n + 5)}>Ver mais ({open.length - shown})</button>}
    </div>
  );
}

export function StudyToday({ data }) {
  const { subjects, sessions, reviews, plans, reload } = data;
  if (!sessions) return <div className="loading-state" style={{ padding: 30 }}><div className="spinner" /></div>;
  return (
    <>
      <div className="study-today">
        <div className="study-overview">
          <WeekSummary sessions={sessions} />
          <ReviewsCard reviews={reviews} sessions={sessions} reload={reload} />
          <PlansCard plans={plans} reload={reload} />
        </div>
        <div className="study-entry">
          <RegisterForm subjects={subjects} reload={reload} />
          <div style={{ height: 12 }} />
          <PlanForm subjects={subjects} reload={reload} />
        </div>
      </div>
    </>
  );
}

// ---------- Matérias ----------

function SubjectForm({ subject, onCancel, reload }) {
  const { user, showToast } = useAppData();
  const [name, setName] = useState(subject?.name || '');
  const [color, setColor] = useState(subject?.color || SUBJECT_COLORS[0]);
  const [goal, setGoal] = useState(subject?.weekly_goal_min ? String(subject.weekly_goal_min / 60) : '');
  const [saving, setSaving] = useState(false);
  const [tried, setTried] = useState(false);
  const g = goal === '' ? null : Number(String(goal).replace(',', '.'));
  const [bad, badField] = !name.trim() ? ['Dê um nome à matéria, ex: Macroeconomia.', 'name'] : g !== null && !(g > 0 && g <= STUDY_LIMITS.goalHours) ? [`A meta semanal vai de 0,5 a ${STUDY_LIMITS.goalHours} horas.`, 'goal'] : ['', ''];
  const err = useFormError(tried ? bad : '', badField);
  const draft = useDraft(`${user.id}:materia:${subject?.id || 'nova'}`, { name: [name, setName], color: [color, setColor], goal: [goal, setGoal] },
    { needs: subject ? undefined : ['name', 'goal'], stamp: subject ? JSON.stringify([subject.name, subject.color, subject.weekly_goal_min]) : '' });
  async function save() {
    if (bad) { setTried(true); err.focus(badField); return; }
    setSaving(true);
    const fields = { name: name.trim(), color, weekly_goal_min: g === null ? null : Math.round(g * 60) };
    try {
      const r = subject ? await sb.from('study_subjects').update(fields).eq('id', subject.id) : await sb.from('study_subjects').insert({ user_id: user.id, ...fields });
      if (r.error) throw r.error;
      draft.clear();
      await reload();
      onCancel();
    } catch { showToast('Não consegui salvar a matéria.', undefined, { urgent: true }); }
    setSaving(false);
  }
  return (
    <div className="add-form open">
      <DraftNote draft={draft} />
      <label className="field">
        <span>Nome da matéria</span>
        <input type="text" maxLength={STUDY_LIMITS.name} placeholder="Ex.: Macroeconomia, TCC" {...err.at('name')} value={name} onChange={e => setName(e.target.value)} />
      </label>
      <div className="form-label">Cor da matéria</div>
      <div className="subj-colors" role="radiogroup" onKeyDown={moveSelection} aria-label="Cor">
        {SUBJECT_COLORS.map(c => <button type="button" key={c} role="radio" tabIndex={color === c ? 0 : -1} aria-checked={color === c} aria-label={`Cor ${c}`} className={color === c ? 'on' : ''} style={{ background: c }} onClick={() => setColor(c)} />)}
      </div>
      <label className="field">
        <span>Meta semanal em horas (opcional)</span>
        <input type="number" inputMode="decimal" min="0.5" max={STUDY_LIMITS.goalHours} step="0.5" {...err.at('goal')} value={goal} onChange={e => setGoal(e.target.value)} />
      </label>
      {err.hint}
      <div className="btn-row">
        <button className="btn ghost" onClick={() => { draft.clear(); onCancel(); }}>Cancelar</button>
        <button className="btn" onClick={save} disabled={saving}>{saving ? 'Salvando…' : subject ? 'Salvar alterações' : 'Salvar matéria'}</button>
      </div>
    </div>
  );
}


function WeeksChart({ subjects, sessions }) {
  const weeks = weeklyBySubject(sessions, todayKey());
  const max = Math.max(60, ...weeks.map(w => w.total));
  const ids = [...subjects.map(s => s.id), '_none'];
  const color = id => (id === '_none' ? '#8E918A' : subjects.find(s => s.id === id)?.color || '#8E918A');
  const nameOf = id => (id === '_none' ? 'Sem matéria' : subjects.find(s => s.id === id)?.name || 'Matéria apagada');
  if (weeks.every(w => w.total === 0)) return null;
  const used = ids.filter(id => weeks.some(w => w.bySubject[id]));
  return (
    <div className="fin-card" style={{ marginTop: 14, padding: '12px 16px' }}>
      <div className="rev-head">Horas por semana</div>
      <div className="wchart" role="img" aria-label="Horas estudadas nas últimas 6 semanas, por matéria">
        {weeks.map(w => (
          <div className="wchart-col" key={w.weekStart}>
            <div className="wchart-total">{w.total ? fmtMin(w.total).replace(/ (h|min)/g, '$1') : ''}</div>
            <div className="wchart-bar" style={{ height: `${(w.total / max) * 100}%` }}>
              {ids.filter(id => w.bySubject[id]).map(id => <div key={id} style={{ flex: w.bySubject[id], background: color(id) }} title={`${nameOf(id)}: ${fmtMin(w.bySubject[id])}`} />)}
            </div>
            <div className="wchart-lbl">{formatKeyBR(w.weekStart).slice(0, 5)}</div>
          </div>
        ))}
      </div>
      <div className="wchart-legend">{used.map(id => <span key={id}><i style={{ background: color(id) }} />{nameOf(id)}</span>)}</div>
      <div className="tx-date" style={{ marginTop: 6 }}>Cada coluna é uma semana (de domingo a sábado), com a data do domingo embaixo.</div>
    </div>
  );
}

export function StudySubjects({ data }) {
  const { subjects, sessions, reload } = data;
  const { showToast, attempt } = useAppData();
  const [editing, setEditing] = useState(null);
  if (!sessions) return <div className="loading-state" style={{ padding: 30 }}><div className="spinner" /></div>;
  const today = todayKey();
  async function remove(s) {
    if (!confirm(`Apagar a matéria "${s.name}"? As sessões já registradas continuam no histórico.`)) return;
    if (await attempt(() => must(sb.from('study_subjects').delete().eq('id', s.id)), DELETE_FAILED) === null) return;
    showToast('Matéria apagada.');
    reload();
  }
  return (
    <>
      {editing
        ? <SubjectForm key={editing === 'new' ? 'new' : editing.id} subject={editing === 'new' ? null : editing} onCancel={() => setEditing(null)} reload={reload} />
        : subjects.length >= STUDY_LIMITS.subjects
          ? <div className="empty">Limite de {STUDY_LIMITS.subjects} matérias.</div>
          : <button type="button" className="btn add-toggle" onClick={() => setEditing('new')}><PlusIcon />Nova matéria</button>}
      {subjects.length === 0 && !editing && <div className="empty">Adicione uma matéria para acompanhar a meta semanal.</div>}
      <WeeksChart subjects={subjects} sessions={sessions} />
      {subjects.map(s => {
        const wk = weekMinutes(sessions, today, s.id);
        const total = sessions.filter(x => x.subject_id === s.id).reduce((a, x) => a + x.minutes, 0);
        const pct = s.weekly_goal_min ? Math.min(100, Math.round((wk / s.weekly_goal_min) * 100)) : 0;
        return (
          <div className="subj-card" key={s.id}>
            <div className="subj-top">
              <span className="subj-dot" style={{ background: s.color }} />
              <div className="subj-name">{s.name}</div>
              <button className="del-btn" aria-label="Editar matéria" onClick={() => setEditing(s)}><PencilIcon /></button>
              <button className="del-btn" aria-label="Apagar matéria" onClick={() => remove(s)}><TrashIcon /></button>
            </div>
            {s.weekly_goal_min ? (
              <>
                <div className="subj-bar"><div style={{ width: `${pct}%` }} /></div>
                <div className="tx-date">{fmtMin(wk)} de {fmtMin(s.weekly_goal_min)} esta semana{wk >= s.weekly_goal_min ? ' · meta batida' : ''}</div>
              </>
            ) : <div className="tx-date">{fmtMin(wk)} esta semana · sem meta definida</div>}
            <div className="tx-date">Total registrado: {fmtMin(total)}</div>
          </div>
        );
      })}
    </>
  );
}

// ---------- Histórico ----------

export function StudyHistory({ data }) {
  const { subjects, sessions, reviews, reload } = data;
  const { refreshTasks, attempt } = useAppData();
  const [filter, setFilter] = useState('all');
  const [shown, setShown] = useState(PAGE);
  if (!sessions) return <div className="loading-state" style={{ padding: 30 }}><div className="spinner" /></div>;
  const list = sessions.filter(s => filter === 'all' || s.subject_id === filter);
  const total = list.reduce((a, s) => a + s.minutes, 0);
  async function remove(s) {
    if (!confirm('Apagar esta sessão e as revisões que ainda não foram feitas?')) return;
    const removed = await attempt(async () => {
      await must(sb.from('tasks').delete().eq('user_id', s.user_id).eq('done', false).like('notes', `study:${s.id}:%`));
      await must(sb.from('study_sessions').delete().eq('id', s.id));
    }, DELETE_FAILED);
    if (removed === null) return;
    await reload();
    refreshTasks();
  }
  return (
    <>
      {subjects.length > 0 && (
        <div className="list-chips" style={{ marginBottom: 12 }}>
          <button type="button" aria-pressed={filter === 'all'} className={`list-chip ${filter === 'all' ? 'on' : ''}`} onClick={() => { setFilter('all'); setShown(PAGE); }}>Todas</button>
          {subjects.map(s => <button type="button" key={s.id} aria-pressed={filter === s.id} className={`list-chip ${filter === s.id ? 'on' : ''}`} onClick={() => { setFilter(s.id); setShown(PAGE); }}>{s.name}</button>)}
        </div>
      )}
      {list.length === 0 ? <div className="empty">{filter === 'all' ? 'Nenhuma sessão registrada.' : 'Nenhuma sessão nesta matéria.'}</div> : (
        <>
          <div className="study-total">{list.length} {list.length === 1 ? 'sessão' : 'sessões'} · {fmtMin(total)} no total</div>
          {list.slice(0, shown).map(s => {
            const mine = reviews.filter(r => (r.notes || '').startsWith(`study:${s.id}:`));
            return (
              <div className="study-row" key={s.id}>
                <div className="study-row-top">
                  <span className="study-subj"><span className="subj-dot sm" style={{ background: colorOf(subjects, s.subject_id) }} />{s.subject}</span>
                  <span className="study-meta">{formatKeyBR(s.date_key)} · {s.minutes} min <button className="del-btn" aria-label="Apagar sessão" onClick={() => remove(s)}><TrashIcon /></button></span>
                </div>
                {s.note && <div className="study-note-show">{s.note}</div>}
                <div className="study-revs">
                  {REVIEW_DAYS.map(n => {
                    const r = mine.find(x => (x.notes || '').endsWith(`:${n}`));
                    return <span key={n} className={`study-rev ${r?.done ? 'done' : ''}`}>{r?.done ? '✓ ' : ''}{dayLabel(n)}</span>;
                  })}
                </div>
              </div>
            );
          })}
          {list.length > shown && <button type="button" className="btn ghost" style={{ marginTop: 8 }} onClick={() => setShown(n => n + PAGE)}>Ver mais ({list.length - shown})</button>}
        </>
      )}
    </>
  );
}
