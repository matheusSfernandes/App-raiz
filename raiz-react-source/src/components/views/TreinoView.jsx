import { PanelTabs, moveSelection } from '../TabBar';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAppData } from '../../context/AppDataContext';
import { createLoader, useReloadOnSync } from '../../lib/copy';
import { must, SAVE_FAILED, DELETE_FAILED } from '../../lib/must';
import { sb } from '../../lib/supabaseClient';
import { todayKey, formatKeyBR, dateToKey } from '../../lib/helpers';
import { DumbbellIcon, InlineIcon, NavIcon, PlusIcon, CheckIcon, TrashIcon, PencilIcon } from '../ui/Icons';
import { LIMITS, toNum, maxMsg } from '../../lib/validate';
import { burstConfetti, playSuccessSound, primeRestAudio, playRestDoneAlert } from '../../lib/effects';
import { DraftNote, useFormError } from '../ui/FormHelp';
import { useDraft } from '../../lib/draft';
import TimeInput from '../ui/TimeInput';
import { loadGoals, goalProgress, deadlineLabel, completeWorkoutGoals } from '../../lib/goals';
import { GoalForm } from './MetasView';
import { PLAN_COLORS, planColor, nextFreeColor } from '../../lib/planColors';
import { DURATIONS, DEFAULT_DURATION, slotFor, notifyWorkoutChanged } from '../../lib/workoutDay';
import { workoutConsistency, workoutIndex, plannedDaysFor, nextWeekLog, mondayKey } from '../../lib/achievements';
import ExerciseFigure, { ExerciseSheet, figKeyFor } from '../ui/ExerciseFigure';
import { TEMPLATES, GROUPS, findExercise, searchExercises, groupsOf, repsLabel, parseReps } from '../../lib/exercises';

const DRAFT_KEY = 'raiz_treino_em_andamento';

function loadDraft() {
  try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch { return null; }
}
function saveDraft(d) {
  try {
    if (d) localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    else localStorage.removeItem(DRAFT_KEY);
  } catch { /* ignore */ }
}
function fmtKg(n) {
  return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}

// Totais de um conjunto de treinos: quantos, séries e volume (soma de carga x repetições)
function periodTotals(sessionList, sets) {
  const ids = new Set(sessionList.map(x => x.id));
  let n = 0, volume = 0;
  sets.forEach(st => {
    if (!ids.has(st.session_id)) return;
    n++;
    volume += (Number(st.weight) || 0) * (st.reps || 0);
  });
  return { workouts: sessionList.length, sets: n, volume };
}
function shiftKey(days) {
  const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + days);
  return dateToKey(d);
}

/* ---------- Descanso por exercício ---------- */

// Texto curto do descanso: 30 s, 1 min, 1:30, 2 min, 3 min
function restLabel(sec) {
  const n = Number(sec) || 0;
  if (n < 60) return `${n} s`;
  return n % 60 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : `${n / 60} min`;
}
// Descanso padrão (exercício sem tempo próprio): o escolhido antes no aparelho ou 60 s
function defaultRest() {
  try {
    const n = parseInt(localStorage.getItem('raiz_treino_descanso') || '60', 10);
    return n >= 10 && n <= 600 ? n : 60;
  } catch { return 60; }
}
const REST_HINT = 'Descanso: em média 1 a 2 min entre séries para ganhar músculo; 2 a 3 min nos exercícios pesados com muita carga (ACSM, 2009). Num estudo, 3 min de descanso trouxeram mais força e músculo que 1 min (Schoenfeld e colegas, 2016).';
function RestSelect({ value, onChange, label = 'Descanso' }) {
  return (
    <select className="rest-select" aria-label={label} value={value ?? ''} onChange={e => onChange(e.target.value ? parseInt(e.target.value, 10) : null)}>
      <option value="">Padrão ({restLabel(defaultRest())})</option>
      {[30, 60, 90, 120, 180].map(n => <option key={n} value={n}>{restLabel(n)}</option>)}
    </select>
  );
}

/* ---------- Modelos ---------- */

const newRow = (name, group = null, custom = false) => ({ key: Math.random().toString(36).slice(2), name, group, custom, sets: 3, reps: '10 a 12', rest: null });

function PlanForm({ editing, plans = [], onCancel, onSaved }) {
  const { user, showToast } = useAppData();
  const createdId = useRef(null);
  const [name, setName] = useState(editing?.name || '');
  const [color, setColor] = useState(editing?.color || nextFreeColor(plans));
  const [startTime, setStartTime] = useState(editing?.start_time || '');
  const [rows, setRows] = useState(
    editing?.exercises?.length
      ? editing.exercises.map(e => ({
          ...newRow(e.name, e.muscle_group || null, !findExercise(e.name)),
          sets: e.target_sets, reps: repsLabel(e.target_reps, e.target_reps_max), rest: e.rest_seconds ?? null,
        }))
      : []
  );
  const [q, setQ] = useState('');
  const [grp, setGrp] = useState('');
  const [saving, setSaving] = useState(false);
  const lock = useRef(false); // trava imediata contra cliques no mesmo instante

  function setRow(key, patch) {
    setRows(r => r.map(row => (row.key === key ? { ...row, ...patch } : row)));
  }
  function moveRow(key, dir) {
    setRows(r => {
      const i = r.findIndex(x => x.key === key), j = i + dir;
      if (i < 0 || j < 0 || j >= r.length) return r;
      const c = [...r]; [c[i], c[j]] = [c[j], c[i]]; return c;
    });
  }
  const added = new Set(rows.map(r => r.name.trim().toLowerCase()));
  const matches = (q.trim() || grp) ? searchExercises(q, grp).slice(0, q.trim() ? 8 : 20) : [];
  const exact = q.trim() && findExercise(q);
  function addLib(e) { if (!added.has(e.name.toLowerCase())) setRows(r => [...r, newRow(e.name)]); setQ(''); }
  function addCustom() { setRows(r => [...r, newRow(q.trim(), grp || null, true)]); setQ(''); }

  const [tried, setTried] = useState(false);
  const clean = rows.filter(r => r.name.trim());
  const over = clean.some(r => toNum(r.sets) > LIMITS.sets) ? maxMsg('Séries', LIMITS.sets)
    : clean.some(r => { const p = parseReps(r.reps); return (p.max || p.min) > LIMITS.reps; }) ? maxMsg('Repetições', LIMITS.reps) : '';
  const [missing, badField] = !name.trim() ? ['Dê um nome ao treino.', 'name'] : !clean.length ? ['Adicione pelo menos um exercício.', 'search'] : ['', ''];
  const badRow = over && clean.find(r => { const p = parseReps(r.reps); return toNum(r.sets) > LIMITS.sets || (p.max || p.min) > LIMITS.reps; });
  const errField = over ? `${toNum(badRow.sets) > LIMITS.sets ? 'sets' : 'reps'}${badRow.key}` : badField;
  const err = useFormError(over || (tried ? missing : ''), errField);
  const draft = useDraft(`${user.id}:treino:${editing?.id || 'novo'}`, {
    name: [name, setName], color: [color, setColor], startTime: [startTime, setStartTime], rows: [rows, setRows],
  }, { needs: editing ? undefined : ['name', 'rows'], stamp: editing ? JSON.stringify([editing.name, editing.color, editing.start_time, editing.exercises?.map(e => [e.name, e.target_sets, e.target_reps, e.target_reps_max, e.rest_seconds, e.muscle_group])]) : '' });

  async function handleSave() {
    if (lock.current) return;
    if (over || missing) { setTried(true); err.focus(errField); return; }
    lock.current = true;
    setSaving(true);
    try {
      let planId = editing?.id || createdId.current;
      if (planId) {
        await must(sb.from('workout_plans').update({ name: name.trim(), color, start_time: startTime || null }).eq('id', planId));
        await must(sb.from('workout_plan_exercises').delete().eq('plan_id', planId));
      } else {
        const { data } = await must(sb.from('workout_plans').insert({ user_id: user.id, name: name.trim(), color, start_time: startTime || null }).select().single());
        planId = createdId.current = data.id; // nova tentativa aproveita o mesmo treino
      }
      if (planId) {
        await must(sb.from('workout_plan_exercises').insert(clean.map((r, i) => {
          const p = parseReps(r.reps);
          return {
            user_id: user.id, plan_id: planId, name: r.name.trim(),
            target_sets: Math.max(1, parseInt(r.sets, 10) || 1),
            target_reps: Math.max(1, p.min || 1),
            target_reps_max: p.max,
            muscle_group: r.custom ? (r.group || null) : null,
            rest_seconds: r.rest ?? null,
            position: i,
          };
        })));
      }
    } catch { showToast(SAVE_FAILED, undefined, { urgent: true }); return; } finally { lock.current = false; setSaving(false); }
    draft.clear();
    onSaved();
  }

  return (
    <div className="add-form open">
      <DraftNote draft={draft} />
      <label className="field">
        <span>Nome do treino</span>
        <input type="text" placeholder="Ex.: Treino A, Peito e tríceps" {...err.at('name')} value={name} onChange={e => setName(e.target.value)} />
      </label>

      <div className="pf-label">Cor do treino</div>
      <div className="color-pick" role="radiogroup" aria-label="Cor do treino" onKeyDown={moveSelection}>
        {PLAN_COLORS.map(c => (
          <button key={c.key} type="button" role="radio" tabIndex={color === c.key ? 0 : -1} aria-checked={color === c.key} aria-label={c.name} title={c.name}
            className={`color-dot ${color === c.key ? 'on' : ''}`} style={{ '--pc': c.hex }} onClick={() => setColor(c.key)} />
        ))}
      </div>
      <div className="pf-label">Horário do treino (avisa no celular)</div>
      <TimeInput value={startTime} onChange={setStartTime} label="Horário padrão (vale nos dias da semana sem horário próprio; avisa no celular)" emptyLabel="Sem horário" />

      {rows.length > 0 && <div className="pf-label">Exercícios do treino <span className="count">{rows.length}</span></div>}
      {rows.map((r, i) => (
        <div className="pf-row" key={r.key}>
          <span className="tr-thumb"><ExerciseFigure fig={figKeyFor(r.name, r.group)} /></span>
          <div className="pf-main">
            {r.custom ? (
              <>
                <label className="field">
                  <span>Nome do exercício</span>
                  <input type="text" className="pf-name-input" aria-label="Nome do exercício" value={r.name} onChange={e => setRow(r.key, { name: e.target.value })} />
                </label>
                <label className="field">
                  <span>Grupo muscular</span>
                  <select className="pf-group" aria-label="Grupo muscular" value={r.group || ''} onChange={e => setRow(r.key, { group: e.target.value || null })}>
                    <option value="">Grupo muscular…</option>
                    {GROUPS.map(g => <option key={g}>{g}</option>)}
                  </select>
                </label>
              </>
            ) : (
              <div className="tr-ex-name">{r.name}<span className="pf-grp"> · {findExercise(r.name)?.group}</span></div>
            )}
            <div className="pf-nums">
              <label className="field">
                <span>Séries</span>
                <input type="number" inputMode="numeric" min="1" max={LIMITS.sets} aria-label="Séries" {...err.at(`sets${r.key}`)} value={r.sets} onChange={e => setRow(r.key, { sets: e.target.value })} />
              </label>
              <span>x</span>
              <label className="field">
                <span>Repetições</span>
                <input type="text" className="reps-input" inputMode="text" placeholder="10 a 12" aria-label="Repetições" {...err.at(`reps${r.key}`)} value={r.reps} onChange={e => setRow(r.key, { reps: e.target.value })} />
              </label>
              <span className="pf-tools">
                <button type="button" className="pf-move" aria-label={`Subir exercício: ${r.name}`} disabled={i === 0} onClick={() => moveRow(r.key, -1)}>↑</button>
                <button type="button" className="pf-move" aria-label={`Descer exercício: ${r.name}`} disabled={i === rows.length - 1} onClick={() => moveRow(r.key, 1)}>↓</button>
                <button type="button" className="del-btn" aria-label="Remover exercício" onClick={() => setRows(rs => rs.filter(x => x.key !== r.key))}><TrashIcon /></button>
              </span>
            </div>
            <label className="pf-rest">
              <span>Descanso</span>
              <RestSelect value={r.rest} onChange={v => setRow(r.key, { rest: v })} />
            </label>
          </div>
        </div>
      ))}

      <div className="pf-label">Adicionar exercício</div>
      <label className="field">
        <span>Buscar exercício</span>
        <input type="search" placeholder="Ex.: supino, rosca" {...err.at('search')} value={q} onChange={e => setQ(e.target.value)} />
      </label>
      <div className="list-chips">
        {GROUPS.map(g => (
          <button type="button" key={g} aria-pressed={grp === g} className={`list-chip ${grp === g ? 'on' : ''}`} onClick={() => setGrp(cur => (cur === g ? '' : g))}>{g}</button>
        ))}
      </div>
      {(matches.length > 0 || (q.trim() && !exact)) && (
        <div className="pick-list">
          {matches.map(e => {
            const has = added.has(e.name.toLowerCase());
            return (
              <button type="button" key={e.name} className={`pick-item ${has ? 'has' : ''}`} onClick={() => addLib(e)}>
                <span className="tr-thumb"><ExerciseFigure fig={e.fig} /></span>
                <span className="pick-name">{e.name}<span className="pick-sub">{e.group} · {e.equipment}</span></span>
                <span className="pick-plus" aria-hidden="true">{has ? '✓' : '+'}</span>
              </button>
            );
          })}
          {q.trim() && !exact && (
            <button type="button" className="pick-item custom" onClick={addCustom}>
              <span className="pick-name">Adicionar "{q.trim()}" como exercício personalizado
                <span className="pick-sub">{grp ? `Grupo ${grp}, com a figura do grupo` : 'Depois escolha o grupo muscular para ter a figura'}</span>
              </span>
              <span className="pick-plus" aria-hidden="true">+</span>
            </button>
          )}
        </div>
      )}
      {!rows.length && !q && !grp && <div className="notif-hint">Busque pelo nome ou selecione um grupo muscular. Cada exercício entra com 3 x 10 a 12, que você pode mudar.</div>}
      {rows.length > 0 && <div className="notif-hint">{REST_HINT}</div>}

      {err.hint}
      <div className="btn-row">
        <button className="btn ghost" onClick={() => { draft.clear(); onCancel(); }}>Cancelar</button>
        <button className="btn" onClick={handleSave} disabled={saving}>{saving ? 'Salvando…' : 'Salvar treino'}</button>
      </div>
    </div>
  );
}

function ExRow({ name, sets, reps, repsMax, customGroup, rest, onInfo }) {
  const unit = findExercise(name)?.unit;
  const group = findExercise(name)?.group || customGroup;
  return (
    <div className="tr-ex">
      <span className="tr-thumb"><ExerciseFigure fig={figKeyFor(name, customGroup)} /></span>
      <div className="tr-ex-body">
        <div className="tr-ex-name">{name}</div>
        <div className="tr-ex-meta">{group ? `${group} · ` : ''}{sets} x {repsLabel(reps, repsMax, unit)}{rest ? ` · descanso ${restLabel(rest)}` : ''}</div>
      </div>
      <button type="button" className="info-btn" aria-label={`Como fazer: ${name}`} aria-haspopup="dialog" onClick={event => onInfo({ name, trigger: event.currentTarget })}>i</button>
    </div>
  );
}

function WorkoutBadge({ letter, color, rest = false }) {
  return (
    <span className={color ? 'workout-badge has-color' : 'workout-badge'} aria-hidden="true" style={color ? { '--pc': color } : undefined}>
      {rest ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M20.6 14.2A9 9 0 0 1 9.8 3.4a9 9 0 1 0 10.8 10.8Z" />
        </svg>
      ) : letter || <DumbbellIcon />}
    </span>
  );
}

function workoutLabel(name) {
  const match = name.match(/^([A-Za-z]):\s*(\S.*)$/);
  if (!match) return { title: name };
  return {
    letter: match[1],
    title: <><span className="sr-only">{match[1]}: </span>{match[2]}</>,
  };
}

function PlanCard({ p, open, onToggle, onStart, onEdit, onRemove, onInfo }) {
  const groups = groupsOf(p.exercises);
  const n = p.exercises.length;
  const { letter, title } = workoutLabel(p.name);
  return (
    <div className={`tr-card ${open ? 'open' : ''}`}>
      <button type="button" className="tr-card-head" aria-expanded={open} onClick={onToggle}>
        <WorkoutBadge letter={letter} color={planColor(p)} />
        <div className="grow">
          <div className="tr-card-title">{title}</div>
          <div className="tr-card-meta">{groups.length ? `${groups.join(', ')} · ` : ''}{n} exercício{n === 1 ? '' : 's'}{p.start_time ? ` · ${p.start_time}` : ''}</div>
        </div>
        <span className="tr-chev" aria-hidden="true">⌄</span>
      </button>
      {open && (
        <>
          {p.exercises.map(e => <ExRow key={e.id} name={e.name} sets={e.target_sets} reps={e.target_reps} repsMax={e.target_reps_max} customGroup={e.muscle_group} rest={e.rest_seconds} onInfo={onInfo} />)}
          <div className="tr-actions">
            <button className="del-btn" aria-label="Apagar" onClick={onRemove}><TrashIcon /></button>
            <button className="btn ghost" onClick={onEdit}>Editar</button>
            <button className="btn" onClick={onStart}>Treinar</button>
          </div>
        </>
      )}
    </div>
  );
}

function TemplateCard({ t, open, onToggle, onUse, using, onInfo }) {
  const total = t.plans.reduce((n, p) => n + p.exercises.length, 0);
  return (
    <div className={`tr-card ${open ? 'open' : ''}`}>
      <button type="button" className="tr-card-head" aria-expanded={open} onClick={onToggle}>
        <div className="grow">
          <div className="tr-card-title">{t.name}</div>
          <div className="tr-card-meta">{t.plans.length} treino{t.plans.length === 1 ? '' : 's'} · {total} exercícios · {t.desc}</div>
        </div>
        <span className="tr-chev" aria-hidden="true">⌄</span>
      </button>
      {open && (
        <>
          {t.plans.map(p => (
            <div key={p.name}>
              <div className="tr-day">{p.name}</div>
              {p.exercises.map((e, i) => <ExRow key={i} name={e.name} sets={e.sets} reps={e.reps} repsMax={e.max} onInfo={onInfo} />)}
            </div>
          ))}
          <div className="notif-hint" style={{ marginTop: 10 }}>"Usar este" cria uma cópia em Seus treinos, que você pode editar à vontade.</div>
          <div className="tr-actions">
            <button className="btn" onClick={onUse} disabled={using}>{using ? 'Criando…' : 'Usar este'}</button>
          </div>
        </>
      )}
    </div>
  );
}

function PlansTab({ plans, onChanged, onStart, startChooser, onChooserShown }) {
  const { user, showToast, attempt } = useAppData();
  const [formOpen, setFormOpen] = useState(false);
  const [chooser, setChooser] = useState(!!startChooser);
  useEffect(() => { if (startChooser) onChooserShown(); }, [startChooser, onChooserShown]);
  const readyRef = useRef(null);
  const [editing, setEditing] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [info, setInfo] = useState(null);
  const [using, setUsing] = useState(null);

  async function remove(p) {
    if (!confirm(`Apagar o modelo "${p.name}"? O histórico dos treinos feitos continua salvo.`)) return;
    if (await attempt(() => must(sb.from('workout_plans').delete().eq('id', p.id)), DELETE_FAILED) === null) return;
    onChanged();
  }

  async function useTemplate(t) {
    if (using) return;
    setUsing(t.id);
    let ok = true;
    const taken = [...plans];
    for (const tp of t.plans) {
      const color = nextFreeColor(taken);
      taken.push({ color });
      const { data, error } = await sb.from('workout_plans').insert({ user_id: user.id, name: tp.name, color }).select().single();
      if (error || !data) { ok = false; break; }
      const { error: e2 } = await sb.from('workout_plan_exercises').insert(tp.exercises.map((e, i) => ({
        user_id: user.id, plan_id: data.id, name: e.name, target_sets: e.sets, target_reps: e.reps, target_reps_max: e.max ?? null, position: i,
      })));
      if (e2) { ok = false; break; }
    }
    setUsing(null);
    showToast(ok ? `${t.name}: ${t.plans.length} treino${t.plans.length === 1 ? '' : 's'} criado${t.plans.length === 1 ? '' : 's'} em Seus treinos.` : 'Não deu para criar tudo. Confira a internet e tente de novo.');
    setOpenId(null);
    onChanged();
  }

  const toggle = id => setOpenId(cur => (cur === id ? null : id));

  return (
    <>
      <div className="create-heading">
        <div className="tr-sub">Seus treinos</div>
        {!formOpen && !chooser && <button type="button" className={`btn add-toggle${openId ? ' ghost' : ''}`} onClick={() => setChooser(true)}><PlusIcon />Novo treino</button>}
      </div>
      {chooser && !formOpen && (
        <div className="nw-choose">
          <button type="button" className="nw-opt" onClick={() => { setChooser(false); readyRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' }); }}>
            <span className="nw-title">Usar modelo pronto</span>
            <span className="nw-sub">ABCDE, ABC, Corpo todo e outros. Selecione "Usar este" e edite como quiser.</span>
          </button>
          <button type="button" className="nw-opt" onClick={() => { setChooser(false); setEditing(null); setFormOpen(true); }}>
            <span className="nw-title">Criar do zero</span>
            <span className="nw-sub">Busque ou selecione o grupo muscular. Cada exercício entra com 3 x 10 a 12.</span>
          </button>
          <button type="button" className="link-btn" onClick={() => setChooser(false)}>Cancelar</button>
        </div>
      )}
      {formOpen && <PlanForm editing={editing} plans={plans} onCancel={() => setFormOpen(false)} onSaved={() => { setFormOpen(false); notifyWorkoutChanged(); onChanged(); }} />}
      {plans.length === 0 && !formOpen && (
        <div className="empty">Crie um treino ou escolha um modelo.</div>
      )}
      {plans.map(p => (
        <PlanCard key={p.id} p={p} open={openId === p.id} onToggle={() => toggle(p.id)} onInfo={setInfo}
          onStart={() => onStart(p)} onEdit={() => { setEditing(p); setFormOpen(true); setOpenId(null); }} onRemove={() => remove(p)} />
      ))}

      <div className="tr-sub" ref={readyRef}>Modelos prontos</div>
      {TEMPLATES.map(t => (
        <TemplateCard key={t.id} t={t} open={openId === t.id} onToggle={() => toggle(t.id)} onInfo={setInfo}
          using={using === t.id} onUse={() => useTemplate(t)} />
      ))}

      {info && <ExerciseSheet name={info.name} trigger={info.trigger} onClose={() => setInfo(null)} />}
    </>
  );
}

/* ---------- Semana ---------- */

const WD_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WD_LONG = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const WD_PREP = ['no domingo', 'na segunda', 'na terça', 'na quarta', 'na quinta', 'na sexta', 'no sábado'];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // segunda a domingo

// Dias da semana atual, de segunda a domingo
function currentWeek() {
  const t = new Date(); t.setHours(12, 0, 0, 0);
  const off = (t.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(t); d.setDate(t.getDate() - off + i);
    return { key: dateToKey(d), wd: d.getDay(), label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}` };
  });
}

// Estado de um dia: feito, substituído, hoje, a fazer, passou sem treino ou descanso
function dayInfo(day, today, planned, daySessions) {
  if (daySessions.length) {
    const sub = daySessions.find(x => x.scheduled_plan_name && x.plan_id !== x.scheduled_plan_id);
    if (sub) return { state: 'sub', text: `${sub.scheduled_plan_name} substituído por ${sub.plan_name || 'outro treino'}`, badge: 'Substituído' };
    const names = daySessions.map(x => x.plan_name || 'Treino').join(' + ');
    return { state: 'done', text: planned ? names : `${names} (extra)`, badge: 'Feito' };
  }
  if (!planned) return { state: 'rest', text: 'Descanso', badge: day.key === today ? 'Hoje' : '' };
  if (day.key === today) return { state: 'today', text: planned.name, badge: 'Hoje' };
  if (day.key < today) return { state: 'missed', text: planned.name, badge: 'Passou sem treino' };
  return { state: 'todo', text: planned.name, badge: 'A fazer' };
}

function WeekEditor({ plans, schedule, slots, onCancel, onSaved }) {
  const { user, profile, saveProfile, showToast } = useAppData();
  const [pick, setPick] = useState(() => {
    const o = {}; WEEK_ORDER.forEach(wd => { o[wd] = schedule[wd] || ''; }); return o;
  });
  // Horário e duração de cada dia (vazio = usa o horário do treino; duração padrão 60 min)
  const [time, setTime] = useState(() => {
    const o = {}; WEEK_ORDER.forEach(wd => { o[wd] = slots[wd]?.start_time || ''; }); return o;
  });
  const [dur, setDur] = useState(() => {
    const o = {}; WEEK_ORDER.forEach(wd => { o[wd] = slots[wd]?.duration_min || DEFAULT_DURATION; }); return o;
  });
  const [saving, setSaving] = useState(false);
  const planById = Object.fromEntries(plans.map(p => [p.id, p]));

  async function save() {
    if (saving) return;
    setSaving(true);
    const { error } = await sb.from('workout_schedule').upsert(WEEK_ORDER.map(wd => ({
      user_id: user.id, weekday: wd, plan_id: pick[wd] || null,
      start_time: pick[wd] && time[wd] ? time[wd] : null,
      duration_min: pick[wd] ? Number(dur[wd]) || DEFAULT_DURATION : null,
      updated_at: new Date().toISOString(),
    })));
    if (!error) {
      // Guarda no histórico leve quantos dias têm treino a partir desta semana
      const days = WEEK_ORDER.filter(wd => pick[wd]).length;
      await saveProfile({ workout_week_log: nextWeekLog(profile.workout_week_log, mondayKey(todayKey()), days) }).catch(() => {}); // só histórico: a semana já foi salva
    }
    setSaving(false);
    if (error) { showToast('Não deu para salvar a semana. Tente de novo.', undefined, { urgent: true }); return; }
    showToast('Semana de treino salva. Os treinos aparecem no Seu dia e na Semana da Rotina.');
    notifyWorkoutChanged();
    onSaved();
  }

  return (
    <div className="add-form open">
      <div className="notif-hint" style={{ marginBottom: 8 }}>Escolha o treino, o horário e a duração de cada dia. O treino aparece como compromisso no Seu dia e na Semana da Rotina. Você pode treinar outro quando quiser; o dia fica marcado como substituído.</div>
      {WEEK_ORDER.map(wd => {
        const pl = planById[pick[wd]];
        return (
          <div key={wd}>
            <label className="wk-edit-row">
              <span className="wk-edit-day">{WD_LONG[wd]}</span>
              <select className="plain-select" value={pick[wd]} onChange={e => setPick(p => ({ ...p, [wd]: e.target.value }))}>
                <option value="">Descanso</option>
                {plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            {pl && (
              <div className="wk-edit-slot">
                <div className="field"><span>Horário</span><TimeInput value={time[wd]} onChange={v => setTime(t => ({ ...t, [wd]: v }))} label={`Horário ${WD_PREP[wd]}`} emptyLabel="Horário" /></div>
                <label className="field">
                  <span>Duração</span>
                  <select className="plain-select" aria-label={`Duração ${WD_PREP[wd]}`} value={dur[wd]} onChange={e => setDur(d => ({ ...d, [wd]: Number(e.target.value) }))}>
                    {[...new Set([...DURATIONS, Number(dur[wd])])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{n < 60 ? `${n} min` : `${Math.floor(n / 60)}h${n % 60 ? String(n % 60).padStart(2, '0') : ''}`}</option>)}
                  </select>
                </label>
                {!time[wd] && <span className="wk-edit-hint">{pl.start_time ? `Sem horário: usa ${pl.start_time} do treino` : 'Sem horário: fica em "Sem horário" no Seu dia'}</span>}
              </div>
            )}
          </div>
        );
      })}
      <div className="btn-row">
        <button className="btn ghost" onClick={onCancel}>Cancelar</button>
        <button className="btn" onClick={save} disabled={saving}>{saving ? 'Salvando…' : 'Salvar semana'}</button>
      </div>
    </div>
  );
}

/* ---------- Metas de treino (atalho; o progresso vem dos treinos) ---------- */
function WorkoutGoals({ plans, sessions, onNavigate }) {
  const { user, showToast } = useAppData();
  const [goals, setGoals] = useState(null);
  const [adding, setAdding] = useState(false);
  const reload = useCallback(() => loadGoals(user.id).then(list => setGoals(list.filter(g => g.metric))), [user.id]);
  // Recarrega quando muda a quantidade de treinos (ex: depois de concluir um)
  useEffect(() => { reload(); }, [reload, sessions.length]);
  if (!goals) return null;
  const active = goals.filter(g => !g.done_at).sort((a, b) => (a.target_date || '9999').localeCompare(b.target_date || '9999'));
  const doneCount = goals.length - active.length;
  const names = [...new Set(plans.flatMap(p => p.exercises.map(e => e.name)))];
  return (
    <div className="wg-card">
      <div className="wg-head">
        <div className="next-task-label">Metas de treino</div>
        {!adding && <button type="button" className="link-btn" onClick={() => setAdding(true)}>+ Meta</button>}
      </div>
      {adding && (
        <GoalForm workoutOnly exerciseNames={names} onCancel={() => setAdding(false)}
          onSaved={() => { setAdding(false); reload(); showToast('Meta de treino criada. Ela avança sozinha a cada treino.'); }} />
      )}
      {!adding && !active.length && (
        <div className="wg-empty">Defina um alvo, como 50 treinos, 4 treinos por semana durante 8 semanas ou 80 kg no supino. O progresso atualiza sozinho.</div>
      )}
      {active.map(g => {
        const { pct, text } = goalProgress(g);
        const dl = deadlineLabel(g);
        return (
          <button key={g.id} type="button" className="wg-row" onClick={() => onNavigate?.('metas')}>
            <div className="wg-top"><span className="wg-title">{g.title}</span><span className="wg-pct">{pct}%</span></div>
            <div className="mini-track"><div className="mini-fill" style={{ width: `${pct}%` }} /></div>
            <div className="wg-meta">{text}{dl ? <span className={dl.late ? 'late' : ''}> · {dl.text}</span> : null}</div>
          </button>
        );
      })}
      {(active.length > 0 || doneCount > 0) && !adding && (
        <button type="button" className="link-btn wg-all" onClick={() => onNavigate?.('metas')}>
          Ver em Metas{doneCount ? ` (${doneCount} concluída${doneCount === 1 ? '' : 's'})` : ''}
        </button>
      )}
    </div>
  );
}

function WeekHome({ plans, schedule, slots, sessions, sets, onStart, onNewWorkout, onScheduleSaved, onNavigate }) {
  const [editing, setEditing] = useState(false);
  const [other, setOther] = useState(false);
  const [info, setInfo] = useState(null);
  const today = todayKey();
  const week = useMemo(currentWeek, [today]);
  const planById = useMemo(() => Object.fromEntries(plans.map(p => [p.id, p])), [plans]);
  const plannedFor = wd => planById[schedule[wd]] || null;
  const todayWd = new Date().getDay();
  const todayPlan = plannedFor(todayWd);
  const todaySessions = sessions.filter(x => x.date_key === today);
  const hasSchedule = WEEK_ORDER.some(wd => plannedFor(wd));

  if (!plans.length) {
    return (
      <div className="empty">
        Crie um treino para organizar a semana.
        <div style={{ marginTop: 12 }}><button type="button" className="btn add-toggle" onClick={onNewWorkout}><PlusIcon />Novo treino</button></div>
      </div>
    );
  }

  const others = plans.filter(p => p.id !== todayPlan?.id || todaySessions.length);
  const otherList = other && (
    <div className="wk-other">
      {others.map(p => (
        <button className="setting-row link-row" key={p.id} onClick={() => onStart(p)}>
          <div><div className="setting-text">{p.name}</div><div className="setting-sub">{groupsOf(p.exercises).join(', ') || `${p.exercises.length} exercícios`}</div></div>
          <span className="chev">›</span>
        </button>
      ))}
    </div>
  );

  const done = todaySessions[0];
  const plan = done ? planById[done.plan_id] : todayPlan;
  const rest = !done && !todayPlan;
  const name = done ? done.plan_name || 'Treino' : todayPlan?.name;
  const { letter, title } = workoutLabel(name || '');
  const slot = todayPlan && slotFor(slots[todayWd], todayPlan);
  const groups = todayPlan ? groupsOf(todayPlan.exercises) : [];
  const nextDay = WEEK_ORDER.map((_, i) => (todayWd + i + 1) % 7).find(wd => plannedFor(wd));
  const restMessage = nextDay !== undefined
    ? `Próximo: ${plannedFor(nextDay).name}, ${WD_LONG[nextDay].toLowerCase()}`
    : 'Se quiser, pode treinar mesmo assim.';

  const card = (
    <div className="next-task-card wk-today">
      <WorkoutBadge letter={letter} color={planColor(plan)} rest={rest} />
      <div className="wk-description">
        <div className="next-task-label">Treino de hoje · {WD_LONG[todayWd]}</div>
        {done ? (
          <>
            <div className="next-task-title">Feito: {title}{todaySessions.slice(1).map(s => ` + ${s.plan_name || 'Treino'}`)}</div>
            <div className="next-task-meta">Bom trabalho. Quer treinar mais alguma coisa?</div>
          </>
        ) : todayPlan ? (
          <>
            <div className="next-task-title">{title}{slot.start && <span className="wk-time"> · {slot.start} às {slot.end}</span>}</div>
            <div className="next-task-meta">{groups.length ? `${groups.join(', ')} · ` : ''}{todayPlan.exercises.length} exercícios</div>
          </>
        ) : (
          <>
            <div className="next-task-title">{hasSchedule ? 'Hoje é descanso' : 'Monte sua semana de treino'}</div>
            <div className="next-task-meta">{hasSchedule ? restMessage : 'Escolha o treino de cada dia e ele aparece aqui.'}</div>
          </>
        )}
      </div>
      <div className="tr-actions">
        <button className="btn ghost" onClick={() => setOther(o => !o)}>
          {other ? 'Fechar' : done ? 'Fazer outro treino' : todayPlan ? 'Trocar treino' : 'Treinar mesmo assim'}
        </button>
        {!done && todayPlan && <button className="btn" onClick={() => onStart(todayPlan)}>Iniciar</button>}
        {rest && !hasSchedule && <button className="btn" onClick={() => setEditing(true)}>Montar semana</button>}
      </div>
      {!done && todayPlan && (
        <div className="wk-thumbs">
          {todayPlan.exercises.slice(0, 6).map(e => (
            <button type="button" key={e.id} className="tr-thumb wk-thumb" aria-label={`Como fazer: ${e.name}`} title={e.name} aria-haspopup="dialog" onClick={event => setInfo({ name: e.name, trigger: event.currentTarget })}>
              <ExerciseFigure fig={figKeyFor(e.name, e.muscle_group)} />
            </button>
          ))}
          {todayPlan.exercises.length > 6 && <span className="wk-more">+{todayPlan.exercises.length - 6}</span>}
        </div>
      )}
      {otherList}
    </div>
  );

  return (
    <>
      {card}
      <div className="wk-head">
        <div className="tr-sub" style={{ margin: 0 }}>Sua semana</div>
        {!editing && <button className="pill-btn" onClick={() => setEditing(true)}><PencilIcon />Editar semana</button>}
      </div>
      {!editing && <WeekSummary week={week} plannedFor={plannedFor} sessions={sessions} sets={sets} />}
      {!editing && <WorkoutGoals plans={plans} sessions={sessions} onNavigate={onNavigate} />}
      {editing ? (
        <WeekEditor plans={plans} schedule={schedule} slots={slots} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); onScheduleSaved(); }} />
      ) : (
        <div className="wk-list">
          {week.map(day => {
            const pl = plannedFor(day.wd);
            const d = dayInfo(day, today, pl, sessions.filter(x => x.date_key === day.key));
            return (
              <div key={day.key} className={`wk-row wk-${d.state} ${day.key === today ? 'is-today' : ''}`}>
                <div className="wk-day"><b>{WD_SHORT[day.wd]}</b><span>{day.label}</span></div>
                <span className={`wk-dot ${pl?.color && d.state !== 'rest' ? 'has-color' : ''}`} style={pl?.color ? { '--pc': planColor(pl) } : undefined} aria-hidden="true" />
                <div className="wk-text">{d.text}{pl && (d.state === 'today' || d.state === 'todo') && slotFor(slots[day.wd], pl).start ? <span className="wk-time"> · {slotFor(slots[day.wd], pl).start}</span> : null}</div>
                {d.badge && <span className="wk-badge">{d.badge}</span>}
              </div>
            );
          })}
        </div>
      )}
      <button type="button" className="btn add-toggle ghost" style={{ marginTop: 12 }} onClick={onNewWorkout}><PlusIcon />Novo treino</button>
      {info && <ExerciseSheet name={info.name} trigger={info.trigger} onClose={() => setInfo(null)} />}
    </>
  );
}

// Resumo da semana atual: programados feitos, extras, séries e volume
function WeekSummary({ week, plannedFor, sessions, sets }) {
  const keys = new Set(week.map(d => d.key));
  const weekSessions = sessions.filter(x => keys.has(x.date_key));
  const plannedDays = week.filter(d => plannedFor(d.wd));
  const doneDays = plannedDays.filter(d => weekSessions.some(x => x.date_key === d.key)).length;
  const extras = week.filter(d => !plannedFor(d.wd) && weekSessions.some(x => x.date_key === d.key)).length;
  const t = periodTotals(weekSessions, sets);
  if (!plannedDays.length && !weekSessions.length) return null;
  const pct = plannedDays.length ? Math.round((doneDays / plannedDays.length) * 100) : 0;
  return (
    <div className="wk-summary">
      <div className="wk-sum-top">
        <span><b>{doneDays} de {plannedDays.length}</b> treinos programados feitos{extras ? ` · +${extras} extra${extras === 1 ? '' : 's'}` : ''}</span>
        <span className="wk-sum-pct">{pct}%</span>
      </div>
      <div className="wk-bar"><span style={{ width: `${Math.min(100, pct)}%` }} /></div>
      <div className="wk-sum-meta">{t.sets} série{t.sets === 1 ? '' : 's'} · {fmtKg(t.volume)} kg de volume na semana</div>
    </div>
  );
}

/* ---------- Treinar ---------- */

const MODE_KEY = 'raiz_treino_modo';      // 'um' (um por vez) ou 'lista'
const REST_OPTIONS = [30, 60, 90, 120, 180];
function loadPref(key, fallback) {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
}
function savePref(key, value) {
  try { localStorage.setItem(key, String(value)); } catch { /* ignore */ }
}
function fmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Barra fixa do descanso: o fim fica guardado no treino em andamento (endsAt), então continua contando se recarregar a página
function RestBar({ rest, onChange }) {
  const [now, setNow] = useState(Date.now());
  const alerted = useRef(null);
  const left = rest ? (rest.endsAt - now) / 1000 : 0;

  useEffect(() => {
    if (!rest) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [rest]);

  const done = !!rest && left <= 0;
  // Terminou com a página fechada (há mais de 3 s): some sem avisar, sem mostrar "Bora!" fora de hora
  const stale = !!rest && Date.now() - rest.endsAt >= 3000;
  useEffect(() => {
    if (!done) return;
    if (stale) { onChange(null); return; }
    if (alerted.current !== rest.endsAt) {
      alerted.current = rest.endsAt;
      playRestDoneAlert();
    }
    const t = setTimeout(() => onChange(null), 2500);
    return () => clearTimeout(t);
  }, [done, stale, rest, onChange]);

  if (!rest || stale) return null;
  const pct = done ? 100 : Math.min(100, Math.max(0, 100 - (left / rest.total) * 100));
  function shift(sec) {
    const endsAt = rest.endsAt + sec * 1000;
    if (endsAt <= Date.now()) { onChange(null); return; }
    onChange({ endsAt, total: Math.max(rest.total + sec, 1) });
  }
  return (
    <div className={`rest-bar ${done ? 'done' : ''}`} role="timer" aria-live="off">
      {/* O relógio muda a cada segundo: o leitor de tela anuncia só o fim */}
      <div className="sr-only" role="status">{done ? 'Descanso terminado' : ''}</div>
      <div className="rest-bar-fill" style={{ width: `${pct}%` }} />
      <div className="rest-bar-body">
        <div className="rest-bar-time">
          <span className="rest-bar-label">{done ? 'Descanso terminado' : 'Descanso'}</span>
          <span className="rest-bar-clock">{done ? 'Bora!' : fmtClock(left)}</span>
        </div>
        {!done && (
          <div className="rest-bar-btns">
            <button type="button" onClick={() => shift(-15)} aria-label="Menos 15 segundos">-15</button>
            <button type="button" onClick={() => shift(15)} aria-label="Mais 15 segundos">+15</button>
            <button type="button" className="skip" onClick={() => onChange(null)}>Pular</button>
          </div>
        )}
      </div>
    </div>
  );
}

function SetTable({ ex, ei, updateSet, toggleSet, addSet }) {
  return (
    <>
      <div className="set-head"><span>Série</span><span>Reps</span><span>Carga (kg)</span><span /></div>
      {ex.sets.map((s, si) => (
        <div className={`set-row ${s.done ? 'done' : ''}`} key={si}>
          <span className="set-n">{si + 1}</span>
          <input type="number" inputMode="numeric" min="0" max={LIMITS.reps} aria-label={`Repetições na série ${si + 1} de ${ex.name}`} value={s.reps} onChange={e => updateSet(ei, si, { reps: e.target.value })} />
          <input type="number" inputMode="decimal" step="0.5" min="0" max={LIMITS.weight} aria-label={`Carga em kg na série ${si + 1} de ${ex.name}`} value={s.weight} placeholder="0" onChange={e => updateSet(ei, si, { weight: e.target.value })} />
          <button className={`check ${s.done ? 'checked' : ''}`} aria-label={s.done ? 'Desmarcar série' : 'Série feita'} onClick={e => toggleSet(ei, si, e)}><CheckIcon /></button>
        </div>
      ))}
      <button className="link-btn" onClick={() => addSet(ei)}>+ Série</button>
    </>
  );
}

function exMeta(ex, last) {
  const goal = ex.reps ? `Meta ${ex.sets.length} x ${repsLabel(ex.reps, ex.repsMax, findExercise(ex.name)?.unit)}` : '';
  const lastTxt = last ? `Última: ${last.sets}×${last.reps ?? '–'}${last.weight ? ` · ${fmtKg(last.weight)} kg` : ''}` : '';
  return { goal, lastTxt };
}

function TrainTab({ plans, schedule, slots, sessions, sets, draft, setDraft, lastByExercise, onFinished, onNewWorkout, onScheduleSaved, onRestSaved, onNavigate }) {
  const { user, showToast } = useAppData();
  const [saving, setSaving] = useState(false);
  const [info, setInfo] = useState(null);
  const [mode, setModeState] = useState(() => (loadPref(MODE_KEY, 'um') === 'lista' ? 'lista' : 'um'));
  const lock = useRef(false); // trava imediata contra cliques no mesmo instante
  const advanceTimer = useRef(null);
  const topRef = useRef(null);

  useEffect(() => () => clearTimeout(advanceTimer.current), []);

  if (!draft) {
    return <WeekHome plans={plans} schedule={schedule} slots={slots} sessions={sessions} sets={sets} onNewWorkout={onNewWorkout} onScheduleSaved={onScheduleSaved} onNavigate={onNavigate}
      onStart={p => setDraft(newDraft(p, lastByExercise))} />;
  }

  const total = draft.exercises.length;
  const current = Math.min(Math.max(draft.current || 0, 0), Math.max(total - 1, 0));

  function setMode(m) { setModeState(m); savePref(MODE_KEY, m); }
  const restOf = x => x?.restSec || defaultRest();
  // Muda o descanso de um exercício: vale já neste treino e fica salvo no treino (modelo)
  async function setExRest(ei, n) {
    const target = draft.exercises[ei];
    setDraft(d => ({ ...d, exercises: d.exercises.map((x, i) => (i === ei ? { ...x, restSec: n } : x)) }));
    if (!target?.peId) return;
    const { error } = await sb.from('workout_plan_exercises').update({ rest_seconds: n }).eq('id', target.peId);
    if (error) showToast('Não deu para salvar o descanso no treino. Vale só para hoje.', undefined, { urgent: true });
    else onRestSaved?.();
  }
  function goTo(i) {
    clearTimeout(advanceTimer.current);
    setDraft(d => ({ ...d, current: Math.min(Math.max(i, 0), d.exercises.length - 1) }));
    topRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  }

  function updateSet(ei, si, patch) {
    setDraft(d => ({
      ...d,
      exercises: d.exercises.map((ex, i) => i !== ei ? ex : {
        ...ex, sets: ex.sets.map((s, j) => (j === si ? { ...s, ...patch } : s)),
      }),
    }));
  }
  function addSet(ei) {
    setDraft(d => ({
      ...d,
      exercises: d.exercises.map((ex, i) => {
        if (i !== ei) return ex;
        const last = ex.sets[ex.sets.length - 1] || { reps: '', weight: '' };
        return { ...ex, sets: [...ex.sets, { reps: last.reps, weight: last.weight, done: false }] };
      }),
    }));
  }
  function toggleSet(ei, si, evt) {
    const s = draft.exercises[ei].sets[si];
    const marking = !s.done;
    if (marking) {
      const rect = evt.currentTarget.getBoundingClientRect();
      burstConfetti(rect.x, rect.y);
      primeRestAudio(); // libera o som no iPhone enquanto há um toque
    }
    const exDone = marking && draft.exercises[ei].sets.every((x, j) => j === si || x.done);
    const allDone = marking && draft.exercises.every((ex, i) => ex.sets.every((x, j) => x.done || (i === ei && j === si)));
    setDraft(d => ({
      ...d,
      exercises: d.exercises.map((ex, i) => i !== ei ? ex : {
        ...ex, sets: ex.sets.map((x, j) => (j === si ? { ...x, done: marking } : x)),
      }),
      // Descanso começa ao marcar uma série (não quando o treino inteiro já terminou)
      rest: marking && !allDone ? { endsAt: Date.now() + restOf(d.exercises[ei]) * 1000, total: restOf(d.exercises[ei]) } : d.rest,
    }));
    // Um por vez: ao marcar a última série do exercício, passa sozinho ao próximo
    if (mode === 'um' && exDone && ei === current && ei < total - 1) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = setTimeout(() => goTo(ei + 1), 700);
    }
  }

  const doneSets = draft.exercises.reduce((n, ex) => n + ex.sets.filter(s => s.done).length, 0);
  const totalSets = draft.exercises.reduce((n, ex) => n + ex.sets.length, 0);

  async function finish() {
    if (!doneSets) { showToast('Marque pelo menos uma série feita.'); return; }
    if (lock.current) return;
    const doneList = draft.exercises.flatMap(ex => ex.sets.filter(s => s.done));
    if (doneList.some(s => toNum(s.reps) > LIMITS.reps)) { showToast(maxMsg('Repetições', LIMITS.reps)); return; }
    if (doneList.some(s => toNum(s.weight) > LIMITS.weight)) { showToast(maxMsg('Carga', LIMITS.weight, ' kg')); return; }
    lock.current = true;
    setSaving(true);
    const wd = new Date().getDay();
    const scheduled = plans.find(p => p.id === schedule[wd]) || null;
    const { data: session, error } = await sb.from('workout_sessions').insert({
      user_id: user.id, plan_id: draft.planId, plan_name: draft.planName, date_key: todayKey(),
      scheduled_plan_id: scheduled?.id ?? null, scheduled_plan_name: scheduled?.name ?? null,
    }).select().single();
    if (error || !session) { lock.current = false; setSaving(false); showToast('Não deu para salvar. Tente de novo.', undefined, { urgent: true }); return; }
    const rows = [];
    draft.exercises.forEach(ex => {
      let n = 0;
      ex.sets.forEach(s => {
        if (!s.done) return;
        n++;
        rows.push({
          user_id: user.id, session_id: session.id, exercise_name: ex.name, set_number: n,
          reps: s.reps === '' ? null : parseInt(s.reps, 10) || null,
          weight: s.weight === '' ? null : parseFloat(String(s.weight).replace(',', '.')) || 0,
        });
      });
    });
    const { error: setsError } = await sb.from('workout_sets').insert(rows);
    if (setsError) {
      // as séries não entraram: desfaz o treino vazio e mantém tudo na tela para tentar de novo
      await sb.from('workout_sessions').delete().eq('id', session.id);
      lock.current = false; setSaving(false);
      showToast('Não deu para salvar. Tente de novo.', undefined, { urgent: true });
      return;
    }
    const reachedGoals = await completeWorkoutGoals(user.id, session.id).catch(() => []);
    lock.current = false;
    setSaving(false);
    playSuccessSound();
    const substituted = scheduled && scheduled.id !== draft.planId;
    if (substituted) showToast(`Treino ${scheduled.name} substituído ${WD_PREP[wd]} por ${draft.planName}.`, 6500);
    else showToast(`Treino salvo: ${rows.length} série${rows.length === 1 ? '' : 's'}.`);
    if (reachedGoals.length) {
      setTimeout(() => {
        burstConfetti(window.innerWidth / 2, window.innerHeight / 3);
        showToast(`Meta cumprida: ${reachedGoals.join(', ')}!`, 6500);
      }, substituted ? 6800 : 2600);
    }
    setDraft(null);
    notifyWorkoutChanged();
    onFinished();
  }

  function cancel() {
    if (doneSets && !confirm('Descartar este treino? As séries marcadas não serão salvas.')) return;
    setDraft(null);
  }

  const ex = draft.exercises[current];
  const setProps = { updateSet, toggleSet, addSet };

  return (
    <>
      <div className="next-task-card" ref={topRef}>
        <div className="next-task-label">Treinando agora</div>
        <div className="next-task-title">{draft.planName}</div>
        <div className="next-task-meta">{doneSets} de {totalSets} séries feitas</div>
      </div>

      <div className="segmented tr-mode" role="group" aria-label="Apresentação dos exercícios">
        <button aria-pressed={mode === 'um'} className={`seg-btn ${mode === 'um' ? 'active' : ''}`} onClick={() => setMode('um')}>Um por vez</button>
        <button aria-pressed={mode === 'lista'} className={`seg-btn ${mode === 'lista' ? 'active' : ''}`} onClick={() => setMode('lista')}>Lista</button>
      </div>

      {mode === 'um' && ex && (() => {
        const { goal, lastTxt } = exMeta(ex, lastByExercise[ex.name]);
        return (
          <div className="workout-ex one-ex">
            <div className="one-dots" role="group" aria-label="Exercícios">
              {draft.exercises.map((x, i) => {
                const full = x.sets.length > 0 && x.sets.every(s => s.done);
                return <button key={i} type="button" aria-label={`Exercício ${i + 1}: ${x.name}`} aria-current={i === current}
                  className={`one-dot ${full ? 'full' : ''} ${i === current ? 'on' : ''}`} onClick={() => goTo(i)} />;
              })}
            </div>
            <div className="one-count">Exercício {current + 1} de {total}</div>
            <button type="button" className="one-fig" aria-haspopup="dialog" onClick={event => setInfo({ name: ex.name, trigger: event.currentTarget })} aria-label={`Ver como fazer: ${ex.name}`}>
              <ExerciseFigure fig={figKeyFor(ex.name, ex.group)} size="g" />
            </button>
            <div className="one-head">
              <div className="grow">
                <div className="one-name">{ex.name}</div>
                {goal && <div className="meta">{goal}</div>}
                {lastTxt && <div className="meta">{lastTxt}</div>}
              </div>
              <button type="button" className="info-btn" aria-label={`Como fazer: ${ex.name}`} aria-haspopup="dialog" onClick={event => setInfo({ name: ex.name, trigger: event.currentTarget })}>i</button>
            </div>
            <div className="rest-pick">
              <span>Descanso deste exercício</span>
              {REST_OPTIONS.map(n => (
                <button key={n} type="button" className={`list-chip ${restOf(ex) === n ? 'on' : ''}`} aria-pressed={restOf(ex) === n} onClick={() => setExRest(current, n)}>{restLabel(n)}</button>
              ))}
            </div>
            <SetTable ex={ex} ei={current} {...setProps} />
            <div className="one-nav">
              <button className="btn ghost" onClick={() => goTo(current - 1)} disabled={current === 0}>‹ Anterior</button>
              <button className="btn ghost" onClick={() => goTo(current + 1)} disabled={current >= total - 1}>Próximo ›</button>
            </div>
          </div>
        );
      })()}

      {mode === 'lista' && draft.exercises.map((x, ei) => {
        const { goal, lastTxt } = exMeta(x, lastByExercise[x.name]);
        return (
          <div className="workout-ex" key={ei}>
            <div className="workout-ex-top">
              <span className="tr-thumb"><ExerciseFigure fig={figKeyFor(x.name, x.group)} /></span>
              <div className="grow">
                <div className="title">{x.name}</div>
                <div className="meta">{goal}{goal && lastTxt ? ' · ' : ''}{lastTxt}</div>
              </div>
              <button type="button" className="info-btn" aria-label={`Como fazer: ${x.name}`} aria-haspopup="dialog" onClick={event => setInfo({ name: x.name, trigger: event.currentTarget })}>i</button>
            </div>
            <label className="pf-rest">
              <span>Descanso</span>
              <select className="rest-select" aria-label={`Descanso: ${x.name}`} value={restOf(x)} onChange={e => setExRest(ei, parseInt(e.target.value, 10))}>
                {[...new Set([...REST_OPTIONS, restOf(x)])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{restLabel(n)}</option>)}
              </select>
            </label>
            <SetTable ex={x} ei={ei} {...setProps} />
          </div>
        );
      })}

      <div className="btn-row" style={{ marginTop: 6 }}>
        <button className="btn ghost" onClick={cancel}>Descartar</button>
        <button className="btn" onClick={finish} disabled={saving}>{saving ? 'Salvando…' : 'Concluir treino'}</button>
      </div>
      {info && <ExerciseSheet name={info.name} trigger={info.trigger} onClose={() => setInfo(null)} />}
    </>
  );
}

function newDraft(plan, lastByExercise) {
  return {
    planId: plan.id,
    planName: plan.name,
    color: planColor(plan),
    startedAt: Date.now(),
    current: 0,
    rest: null,
    exercises: plan.exercises.map(e => {
      const last = lastByExercise[e.name];
      return {
        name: e.name,
        group: e.muscle_group || null,
        peId: e.id || null,
        restSec: e.rest_seconds ?? null,
        reps: e.target_reps,
        repsMax: e.target_reps_max ?? null,
        sets: Array.from({ length: e.target_sets }, () => ({
          reps: e.target_reps,
          weight: last?.weight ?? '',
          done: false,
        })),
      };
    }),
  };
}

/* ---------- Histórico e progresso ---------- */

function ProgressChart({ points }) {
  if (points.length < 2) {
    return <div className="notif-hint">Faça pelo menos dois treinos com esse exercício para ver a evolução.</div>;
  }
  const W = 340, H = 150, P = { l: 34, r: 10, t: 12, b: 22 };
  const ys = points.map(p => p.value);
  let min = Math.min(...ys), max = Math.max(...ys);
  if (min === max) { min -= 1; max += 1; }
  const x = i => P.l + (i * (W - P.l - P.r)) / (points.length - 1);
  const y = v => P.t + (1 - (v - min) / (max - min)) * (H - P.t - P.b);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(' ');
  const first = points[0], last = points[points.length - 1];
  return (
    <svg className="progress-chart" viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Evolução da carga máxima">
      {[max, (max + min) / 2, min].map((v, i) => (
        <g key={i}>
          <line className="grid" x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} />
          <text className="axis" x={P.l - 6} y={y(v) + 4} textAnchor="end">{fmtKg(v)}</text>
        </g>
      ))}
      <path className="line" d={d} fill="none" />
      {points.map((p, i) => <circle key={i} className="dot" cx={x(i)} cy={y(p.value)} r="3" />)}
      <text className="axis" x={P.l} y={H - 4}>{formatKeyBR(first.date).slice(0, 5)}</text>
      <text className="axis" x={W - P.r} y={H - 4} textAnchor="end">{formatKeyBR(last.date).slice(0, 5)}</text>
    </svg>
  );
}

function Delta({ now, before }) {
  if (!before && !now) return <span className="evo-delta same">–</span>;
  if (!before) return <span className="evo-delta up">novo</span>;
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return <span className="evo-delta same">igual</span>;
  return <span className={`evo-delta ${pct > 0 ? 'up' : 'down'}`}>{pct > 0 ? '↑' : '↓'} {Math.abs(pct)}%</span>;
}

function Evolution({ sessions, sets }) {
  const [days, setDays] = useState(7);
  const today = todayKey();
  const startNow = shiftKey(-(days - 1)), startBefore = shiftKey(-(2 * days - 1));
  const cur = periodTotals(sessions.filter(x => x.date_key >= startNow && x.date_key <= today), sets);
  const prev = periodTotals(sessions.filter(x => x.date_key >= startBefore && x.date_key < startNow), sets);
  const items = [
    ['Treinos', cur.workouts, prev.workouts, String(cur.workouts)],
    ['Séries', cur.sets, prev.sets, String(cur.sets)],
    ['Volume', cur.volume, prev.volume, cur.volume >= 10000 ? `${(cur.volume / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} t` : `${fmtKg(cur.volume)} kg`],
  ];
  return (
    <div className="level-card" style={{ marginBottom: 18 }}>
      <div className="budget-top">
        <div className="budget-label">Evolução</div>
        <div className="evo-switch">
          {[7, 30].map(d => <button key={d} type="button" className={days === d ? 'on' : ''} onClick={() => setDays(d)}>{d} dias</button>)}
        </div>
      </div>
      <div className="evo-grid">
        {items.map(([label, now, before, shown]) => (
          <div className="evo-item" key={label}>
            <div className="evo-k">{shown}</div>
            <div className="evo-l">{label}</div>
            <Delta now={now} before={before} />
          </div>
        ))}
      </div>
      <div className="notif-hint" style={{ marginTop: 8 }}>Últimos {days} dias comparados aos {days} dias anteriores. Volume = carga x repetições somadas.</div>
      <WeeklyChart sessions={sessions} sets={sets} />
    </div>
  );
}

// Volume (barras) e quantidade de treinos (número em cima) nas últimas 8 semanas
function WeeklyChart({ sessions, sets }) {
  const weeks = useMemo(() => {
    const t = new Date(); t.setHours(12, 0, 0, 0);
    const monday = new Date(t); monday.setDate(t.getDate() - ((t.getDay() + 6) % 7));
    return Array.from({ length: 8 }, (_, i) => {
      const a = new Date(monday); a.setDate(monday.getDate() - 7 * (7 - i));
      const b = new Date(a); b.setDate(a.getDate() + 6);
      const from = dateToKey(a), to = dateToKey(b);
      const tot = periodTotals(sessions.filter(x => x.date_key >= from && x.date_key <= to), sets);
      return { label: `${String(a.getDate()).padStart(2, '0')}/${String(a.getMonth() + 1).padStart(2, '0')}`, ...tot };
    });
  }, [sessions, sets]);
  if (!weeks.some(w => w.workouts)) return null;
  const W = 340, H = 150, P = { l: 6, r: 6, t: 18, b: 22 };
  // Sem carga registrada em nenhuma semana, as barras mostram a quantidade de treinos
  const byVolume = weeks.some(w => w.volume > 0);
  const val = w => (byVolume ? w.volume : w.workouts);
  const max = Math.max(...weeks.map(val), byVolume ? 1 : 5); // com poucos treinos, a barra não ocupa a altura toda
  const bw = (W - P.l - P.r) / weeks.length;
  const y = v => P.t + (1 - v / max) * (H - P.t - P.b);
  return (
    <>
      <div className="evo-chart-title">{byVolume ? <>Volume por semana <span>(número = treinos feitos)</span></> : <>Treinos por semana <span>(sem carga registrada ainda)</span></>}</div>
      <svg className="progress-chart evo-svg" viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Volume e treinos nas últimas 8 semanas">
        <line className="grid" x1={P.l} x2={W - P.r} y1={H - P.b} y2={H - P.b} />
        {weeks.map((w, i) => {
          const x = P.l + i * bw + bw * 0.18, v = val(w), h = H - P.b - y(v);
          return (
            <g key={i}>
              <title>{`Semana de ${w.label}: ${w.workouts} treino${w.workouts === 1 ? '' : 's'}, ${fmtKg(w.volume)} kg`}</title>
              <rect className={`evo-bar ${i === weeks.length - 1 ? 'now' : ''}`} x={x} y={y(v)} width={bw * 0.64} height={Math.max(h, w.workouts ? 2 : 0)} rx="3" />
              {w.workouts > 0 && <text className="axis evo-n" x={x + bw * 0.32} y={y(v) - 5} textAnchor="middle">{w.workouts}</text>}
              <text className="axis" x={x + bw * 0.32} y={H - 6} textAnchor="middle">{w.label}</text>
            </g>
          );
        })}
      </svg>
    </>
  );
}

function ConsistencyCard({ sessions, plannedDays }) {
  const { profile } = useAppData();
  const c = useMemo(() => workoutConsistency(sessions, plannedDaysFor(profile.workout_week_log, plannedDays), todayKey()), [sessions, plannedDays, profile.workout_week_log]);
  const [help, setHelp] = useState(false);
  const pct = c.next ? Math.min(100, Math.round((c.best / c.next.min) * 100)) : 100;
  const wk = n => `${n} semana${n === 1 ? '' : 's'}`;
  return (
    <div className="level-card" style={{ marginBottom: 18 }}>
      <div className="budget-top">
        <div className="budget-label">Consistência</div>
        <div className="budget-values"><InlineIcon><NavIcon item={{ trophy: true }} /></InlineIcon> {c.level.name}</div>
      </div>
      <div className="cons-grid">
        <div><b>{c.current}</b><span>{c.current === 1 ? 'semana seguida' : 'semanas seguidas'}</span></div>
        <div><b>{c.best}</b><span>melhor sequência</span></div>
        <div><b>{c.monthWorkouts}</b><span>treinos no mês</span></div>
        <div><b>{c.monthDays}</b><span>{c.monthDays === 1 ? 'dia treinado' : 'dias treinados'} no mês</span></div>
      </div>
      <div className="level-bar-track"><div className="level-bar-fill" style={{ width: `${pct}%` }} /></div>
      <div className="notif-hint" style={{ marginTop: 8 }}>
        {c.next ? `Faltam ${wk(c.next.min - c.best)} na melhor sequência para o nível ${c.next.name}.` : 'Você chegou ao nível máximo.'}
        {c.thisWeekPlanned > 0 ? ` Esta semana: ${c.thisWeekCount} de ${c.thisWeekPlanned} treinos${c.thisWeekFull ? ', completa' : ''}.` : ' Monte sua semana na aba Semana para contar as semanas completas.'}
      </div>
      <button type="button" className="link-btn" onClick={() => setHelp(h => !h)}>{help ? 'Fechar' : 'Como é calculado'}</button>
      {help && (
        <div className="notif-hint">
          Semana completa (segunda a domingo) é a que tem tantos treinos feitos quanto os dias que estavam programados naquela semana na aba Semana. Sequência é o número de semanas completas seguidas; a semana em andamento ainda não quebra a sequência. Níveis pela melhor sequência: Prata com 4 semanas, Ouro com 12 e Diamante com 26. Se você mudar a semana, a mudança vale a partir da semana atual; as semanas que já terminaram não mudam.
        </div>
      )}
    </div>
  );
}

function IndexCard({ sessions, sets, plans }) {
  const idx = useMemo(() => {
    const custom = {};
    plans.forEach(pl => pl.exercises.forEach(x => { if (x.muscle_group) custom[x.name] = x.muscle_group; }));
    const groupOf = name => findExercise(name)?.group || custom[name] || null;
    const planGroups = [...new Set(plans.flatMap(pl => pl.exercises.map(x => groupOf(x.name))).filter(Boolean))];
    return workoutIndex(sessions, sets, groupOf, planGroups, todayKey());
  }, [sessions, sets, plans]);
  const [help, setHelp] = useState(false);
  const r = 46, circ = 2 * Math.PI * r;
  const v = idx.value ?? 0;
  const status = sc => sc === null ? { label: 'Sem dado', cls: 'st-none' } : sc >= 85 ? { label: 'Ótimo', cls: 'st-great' } : sc >= 60 ? { label: 'Bom', cls: 'st-good' } : sc >= 30 ? { label: 'Atenção', cls: 'st-warn' } : { label: 'Baixo', cls: 'st-low' };
  const scored = idx.parts.filter(p => p.score !== null);
  const top = [...scored].sort((a, b) => b.score - a.score)[0];
  const weak = [...scored].sort((a, b) => a.score - b.score)[0];
  const summary = idx.value === null ? 'O índice aparece depois da primeira semana fechada com treino.'
    : top && weak && top.key !== weak.key ? `${top.name} é seu ponto forte. ${weak.name} é onde dá para crescer.`
    : 'Últimas 4 semanas fechadas.';
  return (
    <div className="level-card" style={{ marginBottom: 18 }}>
      <div className="budget-top">
        <div className="budget-label">Índice de treino</div>
        <div className="budget-values idx-period">últimas 4 semanas</div>
      </div>
      <div className="idx-hero">
        <svg width="112" height="112" viewBox="0 0 112 112" aria-label={idx.value === null ? 'Índice ainda sem dados' : `Índice ${idx.value} de 100`}>
          <circle className="ring-track" cx="56" cy="56" r={r} fill="none" strokeWidth="9" />
          <circle className="ring-fill" cx="56" cy="56" r={r} fill="none" strokeWidth="9" strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={circ * (1 - v / 100)} transform="rotate(-90 56 56)" />
          <text className="ring-pct" x="56" y="60" textAnchor="middle" fontSize="28">{idx.value === null ? '–' : idx.value}</text>
          <text x="56" y="78" textAnchor="middle" fontSize="12" className="idx-of">de 100</text>
        </svg>
        <div className="idx-hero-text">
          {idx.value !== null && <span className="idx-pill">{idx.level.name}</span>}
          <div className="idx-summary">{summary}</div>
        </div>
      </div>
      <div className="idx-contrib-title">O que compõe a nota</div>
      <div className="idx-contribs">
        {idx.parts.map(p => {
          const st = status(p.score);
          return (
            <div key={p.key} className="idx-contrib">
              <div className="idx-contrib-top"><span>{p.name}</span><span className={`idx-status ${st.cls}`}>{st.label}</span></div>
              <div className="idx-bar"><div className={st.cls} style={{ width: `${p.score ?? 0}%` }} /></div>
              <div className="idx-part-detail">{p.detail}</div>
            </div>
          );
        })}
      </div>
      {idx.tip && (
        <div className="idx-focus">
          <div className="idx-focus-head">
            <span className="idx-focus-icon" aria-hidden="true"><NavIcon item={{ target: true }} /></span>
            <div><div className="idx-focus-label">Foco sugerido</div><div className="idx-focus-group">{idx.tip.group}</div></div>
          </div>
          {[
            { v: idx.tip.sets, ref: idx.tip.setsRef, label: 'Séries por semana' },
            { v: idx.tip.days, ref: idx.tip.daysRef, label: 'Dias por semana' },
          ].map(m => (
            <div key={m.label} className="idx-focus-metric">
              <div className="idx-focus-row"><span>{m.label}</span><b>{idx.tip.fmt(m.v)} <i>/ {m.ref}</i></b></div>
              <div className="idx-seg" style={{ gridTemplateColumns: `repeat(${m.ref}, 1fr)` }}>
                {Array.from({ length: m.ref }, (_, i) => <span key={i} style={{ '--f': `${Math.max(0, Math.min(1, m.v - i)) * 100}%` }} />)}
              </div>
            </div>
          ))}
          <div className="idx-focus-text">Somar séries ou um segundo dia para {idx.tip.group.toLowerCase()} ajuda. Você decide como treinar.</div>
        </div>
      )}
      <button type="button" className="link-btn" onClick={() => setHelp(h => !h)}>{help ? 'Fechar' : 'Como é calculado'}</button>
      {help && (
        <div className="notif-hint">
          Nota de 0 a 100 das últimas 4 semanas fechadas (segunda a domingo); a semana atual entra quando terminar. É a média de três partes, com o mesmo peso, baseadas em referências do treino de força:
          <br />• Frequência: parte dos seus grupos musculares treinados em 2 dias ou mais na semana. Estudos que compararam 1, 2 e 3 vezes por semana encontraram mais ganho de músculo com 2 vezes (Schoenfeld e colegas, 2016).
          <br />• Séries por grupo: séries feitas por grupo na semana, contra a referência de 10. Mais séries semanais tendem a dar mais ganho, e 10 ou mais por grupo foi a faixa de melhor resultado (Schoenfeld e colegas, 2017). Passar de 10 não aumenta a nota.
          <br />• Progressão: exercícios que você fez nestas 4 semanas e nas 4 anteriores. Carga maior, ou mais repetições com a mesma carga, vale 100; igual vale 50; menor vale 0. É a sobrecarga progressiva, base das recomendações do ACSM (2009).
          <br />Os grupos avaliados são os dos exercícios dos seus treinos. Parte sem dado sai da conta. Faixas: até 39 Recomeçando, 40 a 69 Em construção, 70 a 89 Firme, 90 ou mais Imparável.
          <br />Ressalvas: são referências médias de estudos, sobretudo de ganho de massa muscular, e cada pessoa responde de um jeito; com o mesmo total de séries, a frequência pesa menos. O índice é uma sugestão: você treina do jeito que quiser.
        </div>
      )}
    </div>
  );
}

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const PAGE = 10;

// Treinos feitos: 10 por vez, agrupados por mês (títulos que fecham), card resumido que abre as séries
function SessionList({ sessions, sets, plans, onRemove }) {
  const [limit, setLimit] = useState(PAGE);
  const [closed, setClosed] = useState({});
  const [open, setOpen] = useState(null);
  const setsBySession = useMemo(() => {
    const o = {};
    sets.forEach(st => { (o[st.session_id] = o[st.session_id] || []).push(st); });
    return o;
  }, [sets]);
  const monthCount = useMemo(() => {
    const o = {};
    sessions.forEach(se => { const m = se.date_key.slice(0, 7); o[m] = (o[m] || 0) + 1; });
    return o;
  }, [sessions]);
  const shown = sessions.slice(0, limit);
  const groups = [];
  shown.forEach(se => {
    const m = se.date_key.slice(0, 7);
    if (!groups.length || groups[groups.length - 1].m !== m) groups.push({ m, items: [] });
    groups[groups.length - 1].items.push(se);
  });
  const rest = sessions.length - shown.length;
  const monthLabel = m => { const [y, mo] = m.split('-'); const n = MONTHS[Number(mo) - 1]; return `${n[0].toUpperCase()}${n.slice(1)} de ${y}`; };

  return (
    <>
      <div className="section-title" style={{ marginTop: 0 }}>Treinos feitos <span className="count">{sessions.length}</span></div>
      {groups.map(g => (
        <div key={g.m} className="hist-month">
          <button type="button" className="hist-month-head" aria-expanded={!closed[g.m]} onClick={() => setClosed(c => ({ ...c, [g.m]: !c[g.m] }))}>
            <span className={`hist-chev${closed[g.m] ? '' : ' open'}`}>›</span>
            <span className="hist-month-name">{monthLabel(g.m)}</span>
            <span className="hist-month-count">{monthCount[g.m]} treino{monthCount[g.m] === 1 ? '' : 's'}</span>
          </button>
          {!closed[g.m] && g.items.map(se => {
            const ss = setsBySession[se.id] || [];
            const volume = ss.reduce((v, x) => v + (Number(x.weight) || 0) * (x.reps || 0), 0);
            const byEx = [];
            ss.forEach(x => { let e = byEx.find(b => b.name === x.exercise_name); if (!e) byEx.push(e = { name: x.exercise_name, sets: [] }); e.sets.push(x); });
            const color = planColor(plans.find(pl => pl.id === se.plan_id));
            const isOpen = open === se.id;
            return (
              <div className={`hist-card${isOpen ? ' open' : ''}`} key={se.id}>
                <button type="button" className="hist-card-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : se.id)}>
                  <span className="hist-dot" style={color ? { background: color } : undefined} />
                  <span className="hist-card-body">
                    <span className="title">{se.plan_name || 'Treino'}</span>
                    <span className="meta">{formatKeyBR(se.date_key)} · {byEx.length} exercício{byEx.length === 1 ? '' : 's'} · {ss.length} série{ss.length === 1 ? '' : 's'}{volume ? ` · ${fmtKg(volume)} kg` : ''}</span>
                  </span>
                  <span className={`hist-chev${isOpen ? ' open' : ''}`}>›</span>
                </button>
                {isOpen && (
                  <div className="hist-detail">
                    {byEx.length ? byEx.map(e => (
                      <div key={e.name} className="hist-ex">
                        <div className="hist-ex-name">{e.name}</div>
                        <div className="hist-ex-sets">{e.sets.map(x => `${x.reps ?? 0}${x.weight != null && Number(x.weight) ? ` × ${fmtKg(Number(x.weight))} kg` : ' reps'}`).join(' · ')}</div>
                      </div>
                    )) : <div className="hist-ex-sets">Sem séries registradas.</div>}
                    <button type="button" className="link-btn danger" onClick={() => onRemove(se)}>Apagar este treino</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
      {rest > 0 && (
        <button type="button" className="hist-more" onClick={() => setLimit(l => l + PAGE)}>
          Ver mais {Math.min(PAGE, rest)} <span>({rest} restante{rest === 1 ? '' : 's'})</span>
        </button>
      )}
    </>
  );
}

function HistoryTab({ sessions, sets, plans, plannedDays, onChanged }) {
  const { attempt } = useAppData();
  const exerciseNames = useMemo(() => {
    const count = {};
    sets.forEach(s => { count[s.exercise_name] = (count[s.exercise_name] || 0) + 1; });
    return Object.keys(count).sort((a, b) => count[b] - count[a] || a.localeCompare(b));
  }, [sets]);
  const [exercise, setExercise] = useState('');
  const chosen = exercise || exerciseNames[0] || '';

  const points = useMemo(() => {
    const bySession = {};
    sets.filter(s => s.exercise_name === chosen && s.weight != null).forEach(s => {
      bySession[s.session_id] = Math.max(bySession[s.session_id] ?? 0, Number(s.weight));
    });
    return sessions
      .filter(se => bySession[se.id] !== undefined)
      .sort((a, b) => (a.date_key + a.created_at).localeCompare(b.date_key + b.created_at))
      .map(se => ({ date: se.date_key, value: bySession[se.id] }));
  }, [sets, sessions, chosen]);

  async function remove(se) {
    if (!confirm(`Apagar o treino de ${formatKeyBR(se.date_key)}?`)) return;
    if (await attempt(() => must(sb.from('workout_sessions').delete().eq('id', se.id)), DELETE_FAILED) === null) return;
    notifyWorkoutChanged();
    onChanged();
  }

  if (!sessions.length) return <div className="empty">Conclua um treino para ver o histórico.</div>;

  const best = points.length ? Math.max(...points.map(p => p.value)) : null;
  return (
    <>
      <IndexCard sessions={sessions} sets={sets} plans={plans} />
      <ConsistencyCard sessions={sessions} plannedDays={plannedDays} />
      <Evolution sessions={sessions} sets={sets} />
      {exerciseNames.length > 0 && (
        <div className="level-card" style={{ marginBottom: 18 }}>
          <div className="budget-top">
            <div className="budget-label">Carga máxima por treino</div>
            {best !== null && <div className="budget-values">recorde {fmtKg(best)} kg</div>}
          </div>
          <label className="field">
            <span>Exercício</span>
            <select className="plain-select" value={chosen} onChange={e => setExercise(e.target.value)}>
              {exerciseNames.map(n => <option key={n}>{n}</option>)}
            </select>
          </label>
          <ProgressChart points={points} />
        </div>
      )}
      <SessionList sessions={sessions} sets={sets} plans={plans} onRemove={remove} />
    </>
  );
}

/* ---------- Tela ---------- */

export default function TreinoView({ onNavigate }) {
  const { user } = useAppData();
  const [tab, setTab] = useState('treinar');
  const [plans, setPlans] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [sets, setSets] = useState([]);
  const [schedule, setSchedule] = useState({});
  const [slots, setSlots] = useState({});
  const [openChooser, setOpenChooser] = useState(false);
  const [draft, setDraftState] = useState(loadDraft);
  const [status, setStatus] = useState('loading');

  const setDraft = useCallback(updater => {
    setDraftState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveDraft(next);
      return next;
    });
  }, []);

  const setRest = useCallback(rest => setDraft(d => (d ? { ...d, rest } : d)), [setDraft]);

  const [run] = useState(createLoader);
  const load = useCallback(copy => run(db => Promise.all([
    db.from('workout_plans').select('*').eq('user_id', user.id).order('created_at'),
    db.from('workout_plan_exercises').select('*').eq('user_id', user.id).order('position'),
    db.from('workout_sessions').select('*').eq('user_id', user.id).order('date_key', { ascending: false }).order('created_at', { ascending: false }),
    db.from('workout_sets').select('*').eq('user_id', user.id).order('set_number'),
    db.from('workout_schedule').select('*').eq('user_id', user.id),
  ]), ([p, e, s, st, sc]) => {
    if (p.error || e.error || s.error || st.error) { setStatus('missing'); return; }
    const exByPlan = {};
    (e.data || []).forEach(x => { (exByPlan[x.plan_id] = exByPlan[x.plan_id] || []).push(x); });
    setPlans((p.data || []).map(pl => ({ ...pl, exercises: exByPlan[pl.id] || [] })));
    setSessions(s.data || []);
    setSets(st.data || []);
    const sch = {};
    const sl = {};
    (sc.data || []).forEach(r => { if (r.plan_id) { sch[r.weekday] = r.plan_id; sl[r.weekday] = { start_time: r.start_time, duration_min: r.duration_min }; } });
    setSchedule(sch);
    setSlots(sl);
    setStatus('ok');
  }, { copy: copy === true }), [user, run]);

  useEffect(() => { load(true); }, [load]);
  useReloadOnSync(load);

  // Última vez que cada exercício foi feito: séries, reps e carga máxima
  const lastByExercise = useMemo(() => {
    const out = {};
    const order = {};
    sessions.forEach((se, i) => { order[se.id] = i; });
    sets.forEach(s => {
      const rank = order[s.session_id];
      if (rank === undefined) return;
      const cur = out[s.exercise_name];
      if (!cur || rank < cur.rank) out[s.exercise_name] = { rank, session: s.session_id, sets: 0, reps: s.reps, weight: null };
    });
    sets.forEach(s => {
      const cur = out[s.exercise_name];
      if (!cur || cur.session !== s.session_id) return;
      cur.sets++;
      if (s.weight != null) cur.weight = Math.max(cur.weight ?? 0, Number(s.weight));
    });
    return out;
  }, [sessions, sets]);

  return (
    <div className="view active">
      {status === 'ok' && <div className="section-title"><span className="count">{sessions.length} {sessions.length === 1 ? 'treino feito' : 'treinos feitos'}</span></div>}

      {status === 'loading' && <div className="loading-state"><div className="spinner" /></div>}

      {status === 'missing' && (
        <div className="empty">
          O banco ainda não tem as tabelas de treino.<br />
          Rode o arquivo <b>sql/2026-11-17-treino.sql</b> no Supabase (SQL Editor) e abra esta tela de novo.
        </div>
      )}

      {status === 'ok' && (
        <>
          <PanelTabs label="Treino" value={tab} onChange={setTab}
            options={[['treinar', draft ? 'Em andamento' : 'Semana'], ['modelos', 'Modelos'], ['historico', 'Histórico']]}>
          {tab === 'treinar' && (
            <TrainTab plans={plans} schedule={schedule} slots={slots} sessions={sessions} sets={sets} draft={draft} setDraft={setDraft} lastByExercise={lastByExercise}
              onFinished={load} onScheduleSaved={load} onRestSaved={load} onNavigate={onNavigate} onNewWorkout={() => { setOpenChooser(true); setTab('modelos'); }} />
          )}
          {tab === 'modelos' && (
            <PlansTab startChooser={openChooser} onChooserShown={() => setOpenChooser(false)} plans={plans} onChanged={load} onStart={p => {
              if (draft && !confirm(`Você tem o treino "${draft.planName}" em andamento. Trocar por "${p.name}"?`)) { setTab('treinar'); return; }
              setDraft(newDraft(p, lastByExercise)); setTab('treinar');
            }} />
          )}
          {tab === 'historico' && <HistoryTab sessions={sessions} sets={sets} plans={plans} plannedDays={Object.values(schedule).filter(Boolean).length} onChanged={load} />}
          </PanelTabs>
          {draft?.rest && <><div className="rest-space" /><RestBar rest={draft.rest} onChange={setRest} /></>}
        </>
      )}
    </div>
  );
}
