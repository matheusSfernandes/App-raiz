// Listas do método Fluxo para tarefas sem data (coluna tasks.horizon)
export const HORIZONS = [
  { key: 'entrada', label: 'Entrada', hint: 'Anote aqui tudo o que surgir. Depois decida para onde cada tarefa vai.' },
  { key: 'semana', label: 'Esta semana', hint: 'O que precisa sair até o fim da semana, ainda sem dia marcado.' },
  { key: 'mes', label: 'Este mês', hint: 'O que precisa sair este mês, sem pressa para esta semana.' },
  { key: 'nao_urgente', label: 'Não urgente', hint: 'Ideias e coisas sem prazo. Revise de vez em quando.' },
];
export const horizonOf = (t) => t.horizon || 'entrada';
export const horizonLabel = (k) => (HORIZONS.find(h => h.key === k) || HORIZONS[0]).label;
