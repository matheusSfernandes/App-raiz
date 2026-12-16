import DateInput from '../ui/DateInput';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useAppData } from '../../context/AppDataContext';
import { createLoader, useReloadOnSync } from '../../lib/copy';
import { must, SAVE_FAILED, DELETE_FAILED } from '../../lib/must';
import { sb } from '../../lib/supabaseClient';
import { CATEGORIES, AREA_COLORS } from '../../lib/helpers';
import { loadGoals, cachedGoals, goalProgress, deadlineLabel, GOAL_STAGES, goalStage, stageFields, suggestedTitle } from '../../lib/goals';
import WorkoutGoalFields, { emptyWorkoutGoal, workoutGoalFromRow, workoutGoalProblem, workoutGoalColumns } from '../ui/WorkoutGoalFields';
import { DraftNote, useFormError } from '../ui/FormHelp';
import { useDraft } from '../../lib/draft';
import { PlusIcon, CheckIcon, PencilIcon, TrashIcon } from '../ui/Icons';
import { burstConfetti, playSuccessSound } from '../../lib/effects';

export function GoalForm({ editing, onCancel, onSaved, workoutOnly = false, exerciseNames }) {
  const { user, showToast } = useAppData();
  const createdId = useRef(null);
  const [kind, setKind] = useState(workoutOnly || editing?.metric ? 'treino' : 'etapas');
  const [wg, setWg] = useState(() => (editing?.metric ? workoutGoalFromRow(editing) : emptyWorkoutGoal()));
  const [tried, setTried] = useState(false);
  const [title, setTitle] = useState(editing?.title || '');
  const [notes, setNotes] = useState(editing?.notes || '');
  const [category, setCategory] = useState(editing?.category || (workoutOnly ? 'Saúde' : 'Geral'));
  const [hasDate, setHasDate] = useState(!!editing?.target_date);
  const [date, setDate] = useState(editing?.target_date || '');
  const [stepsText, setStepsText] = useState('');
  const [saving, setSaving] = useState(false);
  const lock = useRef(false);

  const isWorkout = kind === 'treino';
  const problem = isWorkout ? workoutGoalProblem(wg) : '';
  const autoTitle = isWorkout ? suggestedTitle({ ...wg, target: Number(String(wg.target).replace(',', '.')) || 0 }) : '';
  const finalTitle = title.trim() || (isWorkout && !problem ? autoTitle : '');

  const message = problem || (finalTitle ? '' : 'Dê um nome à meta.');
  const badField = problem ? (problem.startsWith('Escolha o exercício') ? 'exercise' : 'target') : 'title';
  const err = useFormError(tried ? message : '', badField);
  const draft = useDraft(`${user.id}:meta${workoutOnly ? '-treino' : ''}:${editing?.id || 'nova'}`, {
    kind: [kind, setKind], wg: [wg, setWg], title: [title, setTitle], notes: [notes, setNotes], category: [category, setCategory],
    hasDate: [hasDate, setHasDate], date: [date, setDate], stepsText: [stepsText, setStepsText],
  }, { stamp: editing ? JSON.stringify([editing.title, editing.notes, editing.category, editing.target_date, editing.metric, editing.metric_target, editing.metric_per_week, editing.metric_exercise]) : '' });

  async function save() {
    if (lock.current) return;
    if (message) { setTried(true); err.focus(badField); return; }
    lock.current = true;
    setSaving(true);
    const fields = {
      title: finalTitle, notes: notes.trim() || null, category, target_date: hasDate && date ? date : null,
      ...(isWorkout ? workoutGoalColumns(wg) : { metric: null, metric_target: null, metric_per_week: null, metric_exercise: null }),
    };
    try {
      if (editing) {
        await must(sb.from('goals').update(fields).eq('id', editing.id));
      } else {
        // Se a meta entrou e as etapas não, a nova tentativa aproveita a mesma meta
        if (createdId.current) await must(sb.from('goals').update(fields).eq('id', createdId.current));
        else createdId.current = (await must(sb.from('goals').insert({ ...fields, user_id: user.id }).select().single())).data.id;
        const steps = isWorkout ? [] : stepsText.split('\n').map(s => s.trim()).filter(Boolean);
        if (steps.length) {
          await must(sb.from('goal_steps').insert(steps.map((t, i) => ({ goal_id: createdId.current, user_id: user.id, title: t, sort: i }))));
        }
      }
    } catch { showToast(SAVE_FAILED, undefined, { urgent: true }); return; } finally { lock.current = false; setSaving(false); }
    draft.clear();
    onSaved();
  }

  return (
    <div className="add-form open">
      <DraftNote draft={draft} />
      {!workoutOnly && (
        <div className="segmented goal-kind" role="group" aria-label="Tipo de meta">
          <button type="button" aria-pressed={!isWorkout} className={`seg-btn ${!isWorkout ? 'active' : ''}`} onClick={() => setKind('etapas')}>Por etapas</button>
          <button type="button" aria-pressed={isWorkout} className={`seg-btn ${isWorkout ? 'active' : ''}`} onClick={() => { setKind('treino'); if (!editing && category === 'Geral') setCategory('Saúde'); }}>Meta automática de treino</button>
        </div>
      )}
      {isWorkout && <WorkoutGoalFields at={err.at} value={wg} onChange={setWg} exerciseNames={exerciseNames} />}
      <label className="field">
        <span>{isWorkout ? 'Nome da meta (opcional)' : 'Nome da meta'}</span>
        <input type="text" placeholder={isWorkout ? (autoTitle && !problem ? `Nome (opcional): ${autoTitle}` : 'Nome da meta (opcional)') : 'Qual é a meta?'} {...err.at('title')} value={title} maxLength={120} onChange={e => setTitle(e.target.value)} />
      </label>
      <label className="field">
        <span>Motivação (opcional)</span>
        <input type="text" placeholder="Por que ela importa (opcional)" value={notes} maxLength={200} onChange={e => setNotes(e.target.value)} />
      </label>
      <label className="field">
        <span>Área</span>
        <select value={category} onChange={e => setCategory(e.target.value)}>
          {CATEGORIES.map(c => <option key={c} value={c}>{c === 'Geral' ? 'Área: Geral' : c}</option>)}
        </select>
      </label>
      <label className="flag-check">
        <input type="checkbox" checked={hasDate} onChange={e => setHasDate(e.target.checked)} />
        <span>Tem prazo</span>
      </label>
      {hasDate && <div className="two"><label className="field">
        <span>Prazo</span>
        <DateInput value={date} onChange={e => setDate(e.target.value)} />
      </label></div>}
      {!editing && !isWorkout && (
        <>
          <label className="field">
            <span>Etapas (uma por linha, opcional)</span>
            <textarea className="goal-steps-input" rows={4} placeholder={'Ex:\nPesquisar cursos\nFazer a matrícula\nConcluir o módulo 1'}
              value={stepsText} onChange={e => setStepsText(e.target.value)} />
          </label>
        </>
      )}
      {err.hint}
      <div className="btn-row">
        <button className="btn ghost" onClick={() => { draft.clear(); onCancel(); }}>Cancelar</button>
        <button className="btn" onClick={save} disabled={saving}>{saving ? 'Salvando…' : editing ? 'Salvar' : 'Criar meta'}</button>
      </div>
    </div>
  );
}

function GoalCard({ goal, open, onToggleOpen, onChanged, onEdit, board }) {
  const { user, showToast, attempt } = useAppData();
  const [newStep, setNewStep] = useState('');
  const { total, done, pct, text: autoText } = goalProgress(goal);
  const deadline = deadlineLabel(goal);
  const color = AREA_COLORS[goal.category] || '#8E918A';
  const finished = !!goal.done_at;

  async function toggleStep(step, e) {
    const nowDone = !step.done;
    const r = e.currentTarget.getBoundingClientRect();
    const saved = await attempt(async () => {
      await must(sb.from('goal_steps').update({ done: nowDone, done_at: nowDone ? new Date().toISOString() : null }).eq('id', step.id));
      // Primeira etapa feita: a meta passa para Em andamento
      if (nowDone && !goal.started_at) await must(sb.from('goals').update({ started_at: new Date().toISOString() }).eq('id', goal.id));
    });
    if (saved === null) return;
    if (nowDone) {
      playSuccessSound();
      if (done + 1 === total && !finished) {
        burstConfetti(r.left + r.width / 2, r.top);
        showToast('Todas as etapas feitas. Marque a meta como concluída quando quiser.');
      }
    }
    onChanged();
  }

  async function addStep() {
    const t = newStep.trim();
    if (!t) return;
    setNewStep('');
    const sort = goal.steps.length ? Math.max(...goal.steps.map(s => s.sort)) + 1 : 0;
    try { await must(sb.from('goal_steps').insert({ goal_id: goal.id, user_id: user.id, title: t, sort })); }
    catch { setNewStep(t); showToast(SAVE_FAILED, undefined, { urgent: true }); return; }
    onChanged();
  }

  async function removeStep(step) {
    if (!window.confirm(`Excluir a etapa "${step.title}"?`)) return;
    if (await attempt(() => must(sb.from('goal_steps').delete().eq('id', step.id)), DELETE_FAILED) === null) return;
    onChanged();
  }

  async function toggleFinished(e) {
    const value = finished ? null : new Date().toISOString();
    const r = e.currentTarget.getBoundingClientRect();
    if (await attempt(() => must(sb.from('goals').update(stageFields(goal, finished ? 'doing' : 'done')).eq('id', goal.id))) === null) return;
    if (!finished) {
      burstConfetti(r.left + r.width / 2, r.top);
      playSuccessSound();
      showToast('Meta concluída!');
    }
    onChanged();
  }

  async function moveTo(stage, e) {
    const r = e.currentTarget.getBoundingClientRect();
    if (await attempt(() => must(sb.from('goals').update(stageFields(goal, stage)).eq('id', goal.id))) === null) return;
    if (stage === 'done') {
      burstConfetti(r.left + r.width / 2, r.top);
      playSuccessSound();
      showToast('Meta concluída!');
    }
    onChanged();
  }

  const stage = goalStage(goal);
  const hasDoneStep = goal.steps.some(s => s.done);
  // Com etapa feita a meta já está em andamento; para voltar a Não iniciadas, desmarque as etapas
  const targets = GOAL_STAGES.filter(st => st.key !== stage && !(st.key === 'todo' && hasDoneStep));

  async function removeGoal() {
    if (!window.confirm(`Excluir a meta "${goal.title}" e as etapas dela?`)) return;
    if (await attempt(() => must(sb.from('goals').delete().eq('id', goal.id)), DELETE_FAILED) === null) return;
    onChanged();
  }

  return (
    <div className={`goal-item ${finished ? 'finished' : ''}`}>
      <button className="goal-head" onClick={onToggleOpen} aria-expanded={open}>
        <div className="goal-top">
          <span className="goal-title">{goal.title}</span>
          <span className="goal-pct">{pct}%</span>
        </div>
        <div className="mini-track"><div className="mini-fill" style={{ width: `${pct}%`, background: 'var(--accent)' }} /></div>
        <div className="goal-meta">
          <span className="area-dot" style={{ background: color }} />{goal.category}
          <span>· {goal.metric ? (autoText || 'meta de treino') : total ? `${done} de ${total} etapas` : 'sem etapas'}</span>
          {finished
            ? <span>· concluída em {new Date(goal.done_at).toLocaleDateString('pt-BR')}</span>
            : deadline && <span className={deadline.late ? 'late' : ''}>· {deadline.text}</span>}
        </div>
      </button>

      {open && (
        <div className="goal-body">
          {goal.notes && <div className="goal-notes">{goal.notes}</div>}
          {goal.metric && <div className="goal-notes">Meta de treino: avança sozinha a cada treino concluído e é concluída ao chegar a 100%.</div>}
          {!goal.metric && goal.steps.map(s => (
            <div key={s.id} className={`goal-step ${s.done ? 'done' : ''}`}>
              <button className={`check ${s.done ? 'checked' : ''}`} onClick={e => toggleStep(s, e)} aria-label={s.done ? 'Desmarcar etapa' : 'Marcar etapa'}><CheckIcon /></button>
              <span className="goal-step-title">{s.title}</span>
              <button className="icon-btn" onClick={() => removeStep(s)} aria-label="Excluir etapa"><TrashIcon /></button>
            </div>
          ))}
          {!goal.metric && <div className="goal-add-step">
            <label className="field">
              <span>Nova etapa</span>
              <input type="text" value={newStep} maxLength={120} enterKeyHint="done"
                onChange={e => setNewStep(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addStep(); }} />
            </label>
            <button className="btn ghost" onClick={addStep} disabled={!newStep.trim()} aria-label="Adicionar etapa">{board ? '+' : 'Adicionar'}</button>
          </div>}
          {board && targets.length > 0 && (
            <div className="move-quick week-move">
              <span className="week-move-label">Mover para</span>
              {targets.map(st => (
                <button key={st.key} className="move-chip" onClick={e => moveTo(st.key, e)}>{st.label}</button>
              ))}
            </div>
          )}
          <div className="goal-actions">
            {/* No quadro, concluir e reabrir ficam no Mover para */}
            {!board && <button className={`btn ${finished ? 'ghost' : ''}`} onClick={toggleFinished}>{finished ? 'Reabrir meta' : 'Marcar meta como concluída'}</button>}
            <button className="icon-btn" onClick={onEdit} aria-label="Editar meta"><PencilIcon /></button>
            <button className="icon-btn" onClick={removeGoal} aria-label="Excluir meta"><TrashIcon /></button>
          </div>
        </div>
      )}
    </div>
  );
}

const VIEW_KEY = 'raiz-metas-view';
function readView() { try { return localStorage.getItem(VIEW_KEY) === 'board' ? 'board' : 'list'; } catch { return 'list'; } }

export default function MetasView() {
  const { user } = useAppData();
  const [goals, setGoals] = useState(() => cachedGoals(user.id));
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [showDone, setShowDone] = useState(false);
  const [view, setView] = useState(readView);

  const [run] = useState(createLoader);
  const reload = useCallback(copy => run(db => loadGoals(user.id, db), setGoals, { copy: copy === true }), [user.id, run]);
  useEffect(() => { reload(!cachedGoals(user.id)); }, [reload, user.id]);
  useReloadOnSync(reload);

  function chooseView(v) {
    setView(v);
    try { localStorage.setItem(VIEW_KEY, v); } catch { /* sem armazenamento */ }
  }

  if (!goals) return <div className="view active"><div className="empty">Carregando metas...</div></div>;

  const byDeadline = (a, b) => (a.target_date || '9999').localeCompare(b.target_date || '9999');
  const active = goals.filter(g => !g.done_at).sort(byDeadline);
  const finished = goals.filter(g => g.done_at).sort((a, b) => b.done_at.localeCompare(a.done_at));

  function closeForm() { setFormOpen(false); setEditing(null); }
  const card = (g, extra = {}) => (
    <GoalCard key={g.id} goal={g} open={openId === g.id} onToggleOpen={() => setOpenId(openId === g.id ? null : g.id)}
      onChanged={reload} onEdit={() => { setEditing(g); setFormOpen(false); window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }} {...extra} />
  );

  return (
    <div className="view active">
      <div className="module-heading">
        <div className="section-title"><span className="count">{active.length} {active.length === 1 ? 'meta' : 'metas'} em aberto</span></div>

        <div className="segmented" role="group" aria-label="Visualização das metas">
          <button aria-pressed={view === 'list'} className={`seg-btn ${view === 'list' ? 'active' : ''}`} onClick={() => chooseView('list')}>Lista</button>
          <button aria-pressed={view === 'board'} className={`seg-btn ${view === 'board' ? 'active' : ''}`} onClick={() => chooseView('board')}>Quadro</button>
        </div>

        {!formOpen && !editing && <button type="button" className={`btn add-toggle${openId ? ' ghost' : ''}`} onClick={() => setFormOpen(true)}><PlusIcon />Nova meta</button>}
      </div>
      {(formOpen || editing) && (
        <GoalForm key={editing?.id || 'new'} editing={editing} onCancel={closeForm} onSaved={() => { closeForm(); reload(); }} />
      )}

      {view === 'board' ? (
        <div className="goal-board">
          {GOAL_STAGES.map(st => {
            const list = st.key === 'done' ? finished : active.filter(g => goalStage(g) === st.key);
            return (
              <section key={st.key} className={`goal-col ${st.key}`}>
                <div className="week-day-head">{st.label}<span className="week-count">{list.length}</span></div>
                {list.length === 0 && <div className="goal-col-empty">{st.key === 'todo' ? 'Nenhuma meta na fila.' : st.key === 'doing' ? 'Nenhuma meta em andamento.' : 'Nenhuma meta concluída.'}</div>}
                {list.map(g => card(g, { board: true }))}
              </section>
            );
          })}
        </div>
      ) : (
        <>
          {active.length === 0 && !formOpen && (
            <div className="empty">Nenhuma meta em aberto.</div>
          )}
          {active.map(g => card(g))}

          {finished.length > 0 && (
            <>
              <button className="goal-done-toggle" onClick={() => setShowDone(!showDone)}>
                {showDone ? 'Ocultar' : 'Ver'} concluídas ({finished.length})
              </button>
              {showDone && finished.map(g => card(g))}
            </>
          )}
        </>
      )}
    </div>
  );
}
