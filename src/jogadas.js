// Jogadas de falta: rolar para o companheiro bater ou cruzar na área para a cabeçada. Aqui ficam as regras; o andamento está em jogadas-jogo.js.
import { R, autoWall, foraDaArea } from './physics.js';
import { store } from './store.js';
import { clamp, lerp, rand } from './util.js';

export const VIDAS = 3, VOLTA = 5, ROLA = 0.75;   // ROLA: segundos de bola rolando até o companheiro
export const HORA = 0.16, SALTO = 0.3;   // o toque certo vem um pouco antes de a bola chegar; o marcador sobe SALTO antes
const perto = (x, z) => ({ x: x + rand(-0.3, 0.3), z: z + rand(-0.3, 0.3) });
// fases ímpares são de frente (dá para rolar ou cruzar); as pares, do lado (só cruzar)
export function fase(n, pe = 'R') {
  const k = clamp((n - 1) / 16), frente = n % 2 === 1, d = rand(17.5, 19) + 4 * k, a = rand(-0.28, 0.28), lado = Math.random() < 0.5 ? -1 : 1;
  const ball = frente ? foraDaArea({ x: Math.sin(a) * d, z: Math.cos(a) * d }) : { x: lado * rand(11, 14.5), z: rand(17, 19) };
  const L = frente ? [perto(-2.7, 6.9), perto(2.7, 6.9)] : [perto(lado * 2.7, 5.9), perto(-lado * 0.3, 8.2), perto(-lado * 3.3, 6.7)], livres = L.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, k > 0.55 && !frente ? 1 : Math.ceil(L.length / 2));
  const op = L.map((p, i) => ({ tipo: 'cruza', x: p.x, y: rand(2.08, 2.28), z: p.z, marcado: !livres.includes(i) })), wall = autoWall(ball, frente ? 3 + Math.round(k) : 2);
  if (frente) { const l = Math.hypot(ball.x, ball.z), fx = -ball.x / l, fz = -ball.z / l, g = pe === 'L' ? -1 : 1; op.unshift({ tipo: 'rola', x: ball.x + (-fz * 3.1 * g) + fx * 0.4, y: R, z: ball.z + fx * 3.1 * g + fz * 0.4 }); }
  // o marcador fica ao lado e um pouco atrás, para não tapar a cabeçada
  op.forEach((o) => { if (o.marcado) { o.m = wall.length; wall.push({ x: o.x + (o.x > 0 ? -0.72 : 0.72), z: o.z + 0.5, y: 0, h: 1, delay: -SALTO, marca: true, para: true }); } });
  return { n, ball, op, wall, frente, tempo: lerp(3.9, 2.3, k), folga: lerp(0.075, 0.042, k), nivel: clamp(Math.floor((n - 1) / 5), 0, 3) };
}
// Goleiro depois do passe. Na cabeçada ele acompanha a bola; na rolada continua do lado de antes e demora a reagir
export function posta(K, j, o) {
  if (o.tipo === 'cruza') { K.mode = 'cab'; K.home = clamp(o.x * 0.28, -1.1, 1.1); K.atraso = [-0.24, -0.11, -0.03, 0.03][j.nivel]; }
  else { K.home = clamp(K.home - Math.sign(o.x - j.ball.x) * 0.25, -1.5, 1.5); K.atraso = [0, 0.05, 0.13, 0.17][j.nivel]; }
}
// voo do cruzamento: sai rápido, perde velocidade e faz uma curva leve
export function voo(p0, h) {
  const dx = h.x - p0.x, dz = h.z - p0.z, l = Math.hypot(dx, dz) || 1, T = 1.05 + l * 0.022, c = l * 0.045 * (p0.x > 0 ? 1 : -1), vy = (h.y - p0.y) / T + 4.905 * T;
  const em = (t) => { const s = t / T, e = s * (1.16 - 0.16 * s), b = c * 4 * s * (1 - s); return { x: p0.x + dx * e - dz / l * b, y: Math.max(R, p0.y + vy * t - 4.905 * t * t), z: p0.z + dz * e + dx / l * b }; };
  return { T, em, vel: (t) => { const a = em(t - 0.01), b = em(t); return { x: (b.x - a.x) * 100, y: (b.y - a.y) * 100, z: (b.z - a.z) * 100 }; } };
}
// e: segundos entre o toque e a hora certa (negativo = cedo). Abaixo de MINIMO a cabeçada não sai
export const MINIMO = 0.2;
export const julga = (e, folga) => { const a = Math.abs(e); return a <= folga ? 1 : clamp(1 - (a - folga) / (folga * 3.2)); };
export const folgaDe = (j, o) => j.folga * (o.marcado ? 0.72 : 1);

export const jogadas = {
  s() { return store.s.jog || { n: 0, cab: 0, rec: 0, pts: 0 }; },
  conta(k, { tipo, marcado, seq, q, n }) {
    const partes = [], mais = (v, t) => { v = Math.round(v); if (v > 0) partes.push([t, v]); }, c = tipo === 'cruza', t = (store.s.jog = this.s()), ev = [];
    if (k.goal) { t.n++; if (c) t.cab++; mais(120, 'Gol'); mais(50, c ? 'De cabeça' : 'Bola rolada'); mais(c ? (q - 0.6) * 100 : 0, 'Na hora certa'); mais(marcado ? 50 : 0, 'Marcado'); mais(k.gaveta ? 80 : 0, 'Na gaveta'); mais(Math.min(seq - 1, 10) * 15, 'Sequência'); mais(n * 4, 'Fase'); ev.push(...store.track('goal'), ...store.track('goalFk'), ...store.track(c ? 'cab' : 'rola')); if (k.gaveta) ev.push(...store.track('gaveta')); } else mais(5, 'Tentativa');
    const pts = partes.reduce((a, [, v]) => a + v, 0), coins = Math.max(1, Math.round(pts / 13)); ev.push(...store.track('kick'), ...store.add(coins, pts / 8 + 3), ...store.achieve()); store.save(); return { pts, coins, parts: partes, combo: 1, ev };
  },
  fim(s) { const t = (store.s.jog = this.s()), novo = s.goals > t.rec; t.rec = Math.max(t.rec, s.goals); t.pts = Math.max(t.pts, s.points); return novo; },
};
