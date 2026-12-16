// Campos da meta de treino automática (usados no Treino e no menu Metas)
import { METRICS } from '../../lib/goals';
import { EXERCISES } from '../../lib/exercises';
import { LIMITS } from '../../lib/validate';

export const emptyWorkoutGoal = () => ({ metric: 'treinos', target: '', perWeek: 3, exercise: '' });

export function workoutGoalFromRow(g) {
  return { metric: g.metric || 'treinos', target: g.metric_target ?? '', perWeek: g.metric_per_week || 3, exercise: g.metric_exercise || '' };
}

const MAX = { treinos: 1000, semanas: 104, carga: LIMITS.weight };

// Mensagem do que falta ou passou do limite; vazio quando está tudo certo
export function workoutGoalProblem(v) {
  const t = Number(String(v.target).replace(',', '.'));
  if (v.metric === 'carga' && !v.exercise.trim()) return 'Escolha o exercício.';
  if (!t || t <= 0) return v.metric === 'carga' ? 'Informe a carga, ex: 80.' : v.metric === 'semanas' ? 'Informe quantas semanas, ex: 8.' : 'Informe quantos treinos, ex: 50.';
  if (t > MAX[v.metric]) return `O máximo é ${MAX[v.metric].toLocaleString('pt-BR')}${v.metric === 'carga' ? ' kg' : ''}.`;
  return '';
}

export function workoutGoalColumns(v) {
  const t = Number(String(v.target).replace(',', '.'));
  return {
    metric: v.metric,
    metric_target: v.metric === 'carga' ? Math.round(t * 2) / 2 : Math.round(t),
    metric_per_week: v.metric === 'semanas' ? Math.min(7, Math.max(1, parseInt(v.perWeek, 10) || 1)) : null,
    metric_exercise: v.metric === 'carga' ? v.exercise.trim() : null,
  };
}

export default function WorkoutGoalFields({ value, onChange, exerciseNames = [], at = () => ({}) }) {
  const set = patch => onChange({ ...value, ...patch });
  const names = [...new Set([...exerciseNames, ...EXERCISES.map(e => e.name)])];
  const m = METRICS.find(x => x.key === value.metric) || METRICS[0];
  return (
    <div className="wg-fields">
      <div className="list-chips wg-metrics" role="radiogroup" aria-label="Tipo de meta de treino">
        {METRICS.map(x => (
          <button key={x.key} type="button" role="radio" aria-checked={value.metric === x.key}
            className={`list-chip ${value.metric === x.key ? 'on' : ''}`} onClick={() => set({ metric: x.key })}>{x.label}</button>
        ))}
      </div>
      {value.metric === 'treinos' && (
        <div className="wg-line">
          <span>Fazer</span>
          <input type="number" inputMode="numeric" min="1" max={MAX.treinos} placeholder="50" aria-label="Quantidade de treinos" {...at('target')} value={value.target} onChange={e => set({ target: e.target.value })} />
          <span>treinos</span>
        </div>
      )}
      {value.metric === 'semanas' && (
        <div className="wg-line">
          <input type="number" inputMode="numeric" min="1" max="7" aria-label="Treinos por semana" value={value.perWeek} onChange={e => set({ perWeek: e.target.value })} />
          <span>treinos por semana durante</span>
          <input type="number" inputMode="numeric" min="1" max={MAX.semanas} placeholder="8" aria-label="Quantidade de semanas" {...at('target')} value={value.target} onChange={e => set({ target: e.target.value })} />
          <span>semanas</span>
        </div>
      )}
      {value.metric === 'carga' && (
        <>
          <label className="field">
            <span>Exercício</span>
            <input type="text" list="wg-exercises" placeholder="Ex.: Supino reto" aria-label="Exercício" {...at('exercise')} value={value.exercise} onChange={e => set({ exercise: e.target.value })} />
          </label>
          <datalist id="wg-exercises">{names.map(n => <option key={n} value={n} />)}</datalist>
          <div className="wg-line">
            <span>Chegar a</span>
            <input type="number" inputMode="decimal" step="0.5" min="0.5" max={MAX.carga} placeholder="80" aria-label="Carga alvo em kg" {...at('target')} value={value.target} onChange={e => set({ target: e.target.value })} />
            <span>kg</span>
          </div>
        </>
      )}
      <div className="notif-hint">{m.hint} Avança sozinha a cada treino e é concluída ao chegar a 100%.</div>
    </div>
  );
}
