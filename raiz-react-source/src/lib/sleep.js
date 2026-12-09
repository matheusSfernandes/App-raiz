// Sono: horas dormidas, média de 7 noites e regularidade do horário de dormir.
// O registro vale para o dia em que a pessoa acordou; dormir às 23:30 e acordar às 06:30 dá 7 h.

const toMin = t => {
  if (!t || !/^\d{1,2}:\d{2}/.test(t)) return null;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

// Horas dormidas (número) ou null se faltar horário
export function sleepHours(bed, wake) {
  const b = toMin(bed), w = toMin(wake);
  if (b == null || w == null) return null;
  let d = w - b;
  if (d <= 0) d += 1440;
  return d / 60;
}

export function formatHours(h) {
  const total = Math.round(h * 60);
  const hh = Math.floor(total / 60), mm = total % 60;
  return mm ? `${hh} h ${String(mm).padStart(2, '0')} min` : `${hh} h`;
}

// Resumo das noites registradas: média de horas e regularidade (desvio do horário de dormir)
export function sleepSummary(rows) {
  const nights = rows.map(r => ({ h: sleepHours(r.sleep_bed, r.sleep_wake), bed: toMin(r.sleep_bed) }))
    .filter(n => n.h != null);
  if (!nights.length) return null;
  const avg = nights.reduce((s, n) => s + n.h, 0) / nights.length;
  let spread = null;
  if (nights.length >= 3) {
    // horário de dormir depois da meia-noite conta como "depois" das 23h (00:30 vira 24:30)
    const beds = nights.map(n => (n.bed < 12 * 60 ? n.bed + 1440 : n.bed));
    const mean = beds.reduce((s, x) => s + x, 0) / beds.length;
    spread = Math.sqrt(beds.reduce((s, x) => s + (x - mean) ** 2, 0) / beds.length);
  }
  const regularity = spread == null ? null : spread <= 45 ? 'regular' : spread <= 90 ? 'variável' : 'irregular';
  const range = avg < 7 ? 'abaixo de 7 h' : avg <= 9 ? 'dentro de 7 a 9 h' : 'acima de 9 h';
  return { count: nights.length, avg, range, regularity };
}
