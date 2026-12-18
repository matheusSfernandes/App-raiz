import { useEffect, useRef } from 'react';

// Confete do cartão de conquista: folhas do broto, fitas e pontos que sobem da medalha e caem girando.
// Desenhado em canvas, uma única vez (cerca de 3 s). Com movimento reduzido, não aparece.
const PIECES = 64;
const LIFE = 3000;
const GOLD = ['#C49A2C', '#E3BE5A'];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = list => list[Math.floor(Math.random() * list.length)];

function leaf(c, s, [dark, light]) {
  // duas metades em tons diferentes e a nervura no meio
  for (const side of [1, -1]) {
    c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(side * s * 0.95, -s * 0.1, 0, s); c.closePath();
    c.fillStyle = side > 0 ? light : dark; c.fill();
  }
  c.beginPath(); c.moveTo(0, -s * 0.7); c.lineTo(0, s * 1.35);
  c.strokeStyle = dark; c.lineWidth = Math.max(1, s * 0.13); c.lineCap = 'round'; c.stroke();
}
function ribbon(c, s, [color]) {
  c.beginPath(); c.moveTo(-s * 1.3, 0);
  c.bezierCurveTo(-s * 0.7, -s, -s * 0.2, s, s * 0.3, 0); c.bezierCurveTo(s * 0.6, -s * 0.6, s, s * 0.4, s * 1.3, -s * 0.2);
  c.strokeStyle = color; c.lineWidth = s * 0.36; c.lineCap = 'round'; c.stroke();
}
function dot(c, s, [color]) { c.beginPath(); c.arc(0, 0, s * 0.42, 0, 7); c.fillStyle = color; c.fill(); }

export default function LeafConfetti({ originRef, tierColor, delay = 0 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let frame = 0, start = 0, last = 0;
    const wait = setTimeout(fire, delay);
    return () => { clearTimeout(wait); cancelAnimationFrame(frame); };

    function fire() {
      const canvas = ref.current;
      const c = canvas.getContext('2d');
      const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr; canvas.height = h * dpr;
      const box = originRef.current.getBoundingClientRect();
      const x0 = box.left + box.width / 2, y0 = box.top + box.height / 2;
      const greens = [['#17803D', '#35A85D'], ['#2F6B4F', '#5FA37F'], ['#4E9A6E', '#93CFA6']];
      const power = Math.min(1.15, Math.max(0.8, h / 800));
      const pieces = Array.from({ length: PIECES }, (_, i) => {
        const angle = rand(-Math.PI * 0.96, -Math.PI * 0.04); // só para cima, em leque
        const speed = rand(300, 800) * power;
        const kind = i % 8 < 4 ? leaf : i % 8 < 6 ? ribbon : dot;
        return {
          kind, size: kind === leaf ? rand(7, 13) : rand(6, 9),
          colors: kind === leaf ? pick(greens) : [pick([...GOLD, tierColor, '#35A85D'])],
          vx: Math.cos(angle) * speed * 0.75, vy: Math.sin(angle) * speed,
          x: x0, y: y0, turn: rand(0, 7), spin: rand(-4, 4), flip: rand(0, 7), flipSpeed: rand(3, 8),
          sway: rand(14, 34), swaySpeed: rand(2, 4), delay: rand(0, 0.12),
        };
      });
      function draw(now) {
        start ||= now;
        const dt = Math.min((now - (last || now)) / 1000, 0.04), t = (now - start) / 1000;
        last = now;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, w, h);
        c.globalAlpha = Math.min(1, Math.max(0, (LIFE / 1000 - t) / 0.7));
        for (const p of pieces) {
          if (t < p.delay) continue;
          // o ar segura a peça: perde velocidade para os lados e cai devagar, balançando
          p.vx *= Math.exp(-1.7 * dt);
          p.vy = Math.min(p.vy * Math.exp(-1.1 * dt) + 820 * dt, p.kind === dot ? 300 : 210);
          p.x += (p.vx + Math.cos(t * p.swaySpeed + p.flip) * p.sway) * dt;
          p.y += p.vy * dt;
          p.turn += p.spin * dt;
          p.flip += p.flipSpeed * dt;
          c.save();
          c.translate(p.x, p.y); c.rotate(p.turn);
          if (p.kind !== dot) c.scale(0.25 + 0.75 * Math.abs(Math.cos(p.flip)), 1); // gira no próprio eixo
          p.kind(c, p.size, p.colors);
          c.restore();
        }
        if (t * 1000 < LIFE) frame = requestAnimationFrame(draw); else c.clearRect(0, 0, w, h);
      }
      frame = requestAnimationFrame(draw);
    }
  }, [originRef, tierColor, delay]);
  return <canvas ref={ref} className="ach-pop-confetti" aria-hidden="true" />;
}
