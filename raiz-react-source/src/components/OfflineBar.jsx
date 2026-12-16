import { useEffect, useState } from 'react';
import { onOfflineState, dismissRefused } from '../lib/offline';

const NAMES = {
  tasks: 'tarefa', subtasks: 'subtarefa', recurring_tasks: 'tarefa recorrente', habits: 'hábito', habit_logs: 'marcação de hábito',
  habit_progress: 'quantidade de hábito', quit_habits: 'hábito para largar', quit_events: 'registro em Para largar',
  goals: 'meta', goal_steps: 'etapa de meta', transactions: 'movimentação', fixed_bills: 'conta fixa', credit_cards: 'cartão',
  journal_entries: 'diário', profiles: 'perfil', study_sessions: 'estudo', study_subjects: 'matéria',
  workout_plans: 'treino', workout_plan_exercises: 'exercício do treino', workout_sessions: 'treino feito',
  workout_sets: 'séries do treino', workout_schedule: 'semana de treino',
};
const SHOWN = 3;

// Alterações feitas sem internet que o servidor recusou: fica na tela até a pessoa tocar em "Entendi"
function RefusedNotice({ list }) {
  const names = [...new Set(list.map(r => `${NAMES[r.table] || 'alteração'}${r.title ? ` “${r.title}”` : ''}`))];
  const more = names.length - SHOWN;
  const text = names.slice(0, SHOWN).join(', ');
  const one = list.length === 1;
  return (
    <div className="offline-refused" role="alert">
      <div>
        <strong>{one ? '1 alteração feita sem internet não foi salva' : `${list.length} alterações feitas sem internet não foram salvas`}</strong>
        <p>{text[0].toUpperCase() + text.slice(1)}{more > 0 ? ` e mais ${more}` : ''}. Confira e faça de novo, se precisar.</p>
      </div>
      <button type="button" className="btn" onClick={dismissRefused}>Entendi</button>
    </div>
  );
}

// Faixa discreta: só aparece sem internet, enquanto há alterações a enviar ou se alguma foi recusada
export default function OfflineBar() {
  const [st, setSt] = useState({ online: true, pending: 0, syncing: false, refused: [] });
  useEffect(() => onOfflineState(setSt), []);
  const busy = !st.online || st.pending > 0;
  if (!busy && !st.refused.length) return null;
  const n = st.pending;
  const items = `${n} ${n === 1 ? 'alteração' : 'alterações'}`;
  const text = !st.online
    ? (n ? `Sem internet · ${items} ${n === 1 ? 'guardada' : 'guardadas'} no aparelho` : 'Sem internet · mostrando os últimos dados salvos')
    : `Enviando ${items}...`;
  return (
    <div className="offline-stack">
      {st.refused.length > 0 && <RefusedNotice list={st.refused} />}
      {busy && <div className={`offline-bar ${st.online ? 'syncing' : ''}`} role="status">{text}</div>}
    </div>
  );
}
