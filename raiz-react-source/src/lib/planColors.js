// Cores dos treinos: tons terrosos que combinam com o verde-musgo do Raiz e funcionam nos temas claro e escuro.
// A chave é o que fica no banco (workout_plans.color).
export const PLAN_COLORS = [
  { key: 'musgo', name: 'Musgo', hex: '#3F7D5C' },
  { key: 'terracota', name: 'Terracota', hex: '#C0674A' },
  { key: 'mostarda', name: 'Mostarda', hex: '#CFA030' },
  { key: 'petroleo', name: 'Petróleo', hex: '#3F7F96' },
  { key: 'ameixa', name: 'Ameixa', hex: '#9A5C8E' },
  { key: 'pedra', name: 'Pedra', hex: '#8A8578' },
];

export const planColor = p => PLAN_COLORS.find(c => c.key === p?.color)?.hex || null;

// Primeira cor ainda não usada pelos treinos da pessoa; se todas estão em uso, segue a ordem da paleta
export function nextFreeColor(plans) {
  const used = new Set(plans.map(p => p.color).filter(Boolean));
  const free = PLAN_COLORS.find(c => !used.has(c.key));
  return (free || PLAN_COLORS[plans.length % PLAN_COLORS.length]).key;
}
