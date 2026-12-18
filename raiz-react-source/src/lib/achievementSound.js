// Som de conquista nova, gerado no aparelho (sem arquivo de áudio): marimba, escolhida por Matheus em 18/12.
import { audioContext } from './effects';

const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, E6 = 1318.5;

// partials: [múltiplo da frequência, volume, duração]
function strike(ctx, out, freq, at, vol, partials) {
  for (const [ratio, level, len] of partials) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.frequency.value = freq * ratio;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(vol * level, at + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + len);
    osc.connect(gain).connect(out);
    osc.start(at); osc.stop(at + len + 0.02);
  }
}
const WOOD = [[1, 1, 0.75], [2, 0.18, 0.4], [3.93, 0.32, 0.16], [9.2, 0.08, 0.05]];

// três notas subindo e o acorde no fim
function marimba(ctx, out, t) {
  [C5, E5, G5].forEach((f, i) => strike(ctx, out, f, t + i * 0.095, 0.5, WOOD));
  [C5, G5, C6, E6].forEach((f, i) => strike(ctx, out, f, t + 0.3 + i * 0.012, 0.42, WOOD));
}

// Nível final, medido para o pico ficar perto de 0,8 sem distorcer
const LEVEL = 0.65;

// Um pouco de ambiente, para as notas não terminarem secas
function room(ctx) {
  const len = Math.floor(ctx.sampleRate * 1.1), buffer = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buffer.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2;
  }
  const node = ctx.createConvolver();
  node.buffer = buffer;
  return node;
}

export function scheduleAchievementSound(ctx, at) {
  const bus = ctx.createGain(), wet = ctx.createGain(), limiter = ctx.createDynamicsCompressor(), master = ctx.createGain();
  bus.gain.value = 1.15; wet.gain.value = 0.22;
  limiter.threshold.value = -9; limiter.ratio.value = 12; limiter.attack.value = 0.002; limiter.release.value = 0.15;
  bus.connect(limiter);
  bus.connect(room(ctx)).connect(wet).connect(limiter);
  master.gain.value = LEVEL;
  limiter.connect(master).connect(ctx.destination);
  marimba(ctx, bus, at);
}

export function playAchievementSound() {
  try {
    if (localStorage.getItem('raiz_sound_enabled') === '0') return;
    const ctx = audioContext();
    scheduleAchievementSound(ctx, ctx.currentTime + 0.02);
  } catch { /* sem áudio */ }
}
