// Tipos de chute e interpretação do gesto de arrasto.
import { clamp, inv, lerp, gauss, rand, smooth } from './util.js';
import { R, solve } from './physics.js';

// v: velocidade horizontal (m/s) em 0% e 100% de força; sweet: faixa ideal de força
export const SHOTS = {
  colocado: { name: 'Colocado', v: [13, 25], curve: 0.6, top: 0, loft: 0.75, sweet: [0.45, 0.82], err: 0.1, tip: 'Força média e gesto limpo. O mais preciso de todos.' },
  forte: { name: 'Forte', v: [20, 35], curve: 0.18, top: 0, loft: 0.5, sweet: [0.55, 0.9], err: 0.26, tip: 'Arraste reto e longo. Gesto torto espalha a bola.' },
  curva: { name: 'Curva', v: [13, 25], curve: 1.45, top: 4, loft: 0.75, sweet: [0.45, 0.85], err: 0.17, tip: 'Desenhe um arco com o dedo: a bola segue o arco.' },
  cavadinha: { name: 'Cavadinha', v: [6.5, 12.5], curve: 0.15, top: -12, loft: 1.25, sweet: [0.35, 0.88], err: 0.12, tip: 'Lenta e alta. Só funciona se o goleiro cair antes.' },
  rasteiro: { name: 'Rasteiro', v: [13, 27.5], curve: 0.35, top: 10, loft: 0.1, sweet: [0.4, 0.85], err: 0.2, ground: true, tip: 'Sempre no chão. Passa por baixo da barreira que pula.' },
  folha: { name: 'Folha seca', v: [17, 29], curve: 0.12, top: 46, loft: 0.75, sweet: [0.55, 0.82], err: 0.22, knuckle: 3.2, tip: 'Gesto rápido e reto. Sobe, balança e despenca no fim.' },
  // só nas jogadas de falta: não entra na lista de escolha. min: a bola pode sair para baixo
  cabeca: { name: 'Cabeçada', v: [8.5, 15], curve: 0, top: 0, loft: 0.75, sweet: [0.4, 1], err: 0.1, min: -14, tip: '' },
};
// Ponto de contato na bola. Bater do lado direito faz a bola girar e voltar para a esquerda, como na vida real (e vice-versa); em cima ela sai mais rápida e baixa, embaixo sobe mais e vai mais devagar.
export const LADO = { colocado: 0.55, forte: 0.6, curva: 0.7, cavadinha: 0.25, rasteiro: 0.55, folha: 0.4, cabeca: 0 };
export const SHOT_IDS = Object.keys(SHOTS).filter((k) => k !== 'cabeca');

// Caminho do dedo: guarda um traço que sempre se afasta da bola, para que corrigir a mira não vire ruído.
export class Gesture {
  constructor(x, y) { this.o = { x, y }; this.pts = [{ r: 0, a: 0 }]; this.x = x; this.y = y; this.t0 = performance.now(); this.len = 0; }
  add(x, y) {
    const dx = x - this.o.x, dy = this.o.y - y, r = Math.hypot(dx, dy), a = Math.atan2(dx, dy), P = this.pts;
    const last = P[P.length - 1];
    if (last.r > 8) {
      let da = a - last.a; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
      // deslizar de lado ou voltar o dedo é corrigir a mira: o traço inteiro gira junto. Só avançar fazendo arco dá curva.
      const dr = r - last.r, k = dr <= 0 ? 1 : smooth(inv(0.9, 1.7, Math.abs(da) * r / dr)); if (k) for (const p of P) p.a += da * k;
    }
    while (P.length > 1 && P[P.length - 1].r >= r) P.pop();
    P.push({ r, a }); this.x = x; this.y = y; this.len = r;
  }
  time() { return (performance.now() - this.t0) / 1000; }
  // Desvio lateral (curva) e tremor (imprecisão) do traço em relação à reta bola → dedo.
  read() {
    const P = this.pts, n = P.length, L = this.len;
    if (n < 4 || L < 20) return { bow: 0, jitter: 0, angle: P[n - 1].a };
    const A = P[n - 1].a; let s = 0, w = 0;
    const off = P.map((p) => ({ u: p.r * Math.cos(p.a - A) / L, d: p.r * Math.sin(p.a - A) / L }));
    for (const o of off) { const k = 4 * o.u * (1 - o.u); if (k > 0) { s += o.d * k; w += k * k; } }
    const bow = w ? s / w : 0; let e = 0;
    for (const o of off) e += Math.abs(o.d - bow * 4 * o.u * (1 - o.u));
    return { bow, jitter: e / n, angle: A };
  }
}

// o polegar já se move em arco: nos chutes que não são de curva, a folga é maior
export const bowToSpin = (bow, id = 'curva') => Math.sign(bow) * clamp((Math.abs(bow) - (id === 'curva' ? 0.025 : 0.06)) / 0.15);

// Qualidade 0..1 a partir da execução exigida por cada chute.
export function quality(id, { power, spin, jitter, hold, tempo, contact, lockErr = 0, fri = 1 }) {   // fri: frieza do batedor, quanto pesam os erros de nervosismo
  const s = SHOTS[id]; let q = 1; const why = [];
  const lose = (v, t) => { if (v > 0.02) { q -= v; why.push([v, t]); } };
  lose(clamp(jitter * 5.5, 0, 0.45) * fri, 'Gesto tremido');
  const [a, b] = s.sweet;
  lose(power < a ? (a - power) * 0.9 : 0, 'Pouca força');
  lose(power > b ? (power - b) * 1.9 * fri : 0, 'Força demais');
  lose(clamp((hold - 3.5) * 0.05, 0, 0.3) * fri, 'Demorou para chutar');
  if (id === 'forte') lose(Math.abs(spin) * 0.3, 'Chute forte pede traço reto');
  if (id === 'curva') lose(clamp(0.35 - Math.abs(spin), 0, 0.35) * 1.0, 'Faltou desenhar o arco');
  if (id === 'folha') { lose(Math.abs(spin) * 0.35, 'Folha seca pede traço reto'); lose(clamp((tempo - 1.6) * 0.12, 0, 0.18), 'Gesto lento demais'); }
  lose(Math.abs(contact.y) * 0.05 + Math.abs(contact.x) * 0.04, 'Contato fora do centro');
  lose(clamp(lockErr * 1.6, 0, 0.35), 'Traço longe do canto marcado');
  why.sort((x, y) => y[0] - x[0]);
  return { q: clamp(q, 0.12, 1), why: why[0] ? why[0][1] : 'Execução limpa' };
}

// Raio de dispersão no gol (m) para a qualidade obtida.
export const spread = (id, q, d) => (0.05 + SHOTS[id].err * 0.35 + (1 - q) * 1.35 * (1 + SHOTS[id].err)) * (0.72 + d / 42);

// Converte a intenção (alvo, força, efeito, contato) em velocidade e rotação. env.v troca a faixa de velocidade do chute; env.efe multiplica o efeito do traço.
export function buildShot(id, p0, target, power, spin, contact, env = {}) {
  const s = SHOTS[id], cy = contact.y, cx = contact.x, ef = env.efe || 1;
  const vv = env.v || s.v, vh = lerp(vv[0], vv[1], clamp(power, 0, 1.08)) * (1 + (id === 'cavadinha' ? 0.06 : 0.16) * cy);
  const lim = 1.45 + 0.3 * Math.abs(cx), sy = clamp(spin * s.curve + cx * LADO[id], -lim, lim) * ef * 58;   // com o arco no máximo, o contato ainda acrescenta
  const w = { x: -(s.top + cy * (id === 'forte' ? 8 : 26)), y: sy, z: 0 };
  const t = { x: target.x, y: s.ground ? R : Math.max(R, target.y), z: s.ground ? 0 : target.z || 0 };
  const v = solve(p0, t, vh, w, { ground: s.ground, wet: env.wet, loft: s.loft * (1 - 0.15 * cy), min: s.min });
  return { id, v, w, target: t, vh, power, spin };
}
// m: quanto do desvio sobra, conforme os atributos de quem bate
export function applyError(shot, q, d, m = 1) {
  const sg = spread(shot.id, q, d) * 0.62 * m, t = shot.v.z ? d / Math.abs(shot.v.z) : 1;
  const e = { x: gauss() * sg, y: gauss() * sg * 0.75 };
  const v = { ...shot.v }; v.x += e.x / t; if (!SHOTS[shot.id].ground) v.y += e.y / t;
  const k = 1 - (1 - q) * 0.08 * Math.random(); v.x *= k; v.y *= k; v.z *= k;
  const kn = SHOTS[shot.id].knuckle ? { amp: SHOTS[shot.id].knuckle * lerp(1.3, 0.85, q), f1: rand(6, 9), f2: rand(12, 16), a: rand(0, 6), b: rand(0, 6) } : null;
  return { ...shot, v, kn, q };
}

// Batedor adversário (usado quando você defende e nas simulações de equilíbrio).
export function aiShot(level, p0) {
  const id = ['colocado', 'colocado', 'forte', 'rasteiro', 'curva', 'cavadinha'][(Math.random() * (level > 1 ? 6 : 5)) | 0];
  const side = Math.random() < 0.12 ? 0 : Math.random() < 0.5 ? -1 : 1;
  const far = lerp(2.0, 3.15, rand(0.2, 1) * (0.6 + level * 0.13));
  const t = { x: side * far + (side ? 0 : gauss() * 0.4), y: Math.random() < 0.5 ? rand(0.2, 0.7) : rand(1.2, 2.05) };
  const s = SHOTS[id], power = lerp(s.sweet[0], s.sweet[1], rand(0.4, 1));
  const spin = id === 'curva' ? (side || 1) * rand(0.4, 0.9) : gauss() * 0.1;
  return applyError(buildShot(id, p0, t, power, spin, { x: 0, y: 0 }), clamp(0.66 + level * 0.09 + rand(-0.08, 0.08)), p0.z);
}
// o que os atributos do batedor (evolucao.js) mudam num chute. A cavadinha não ganha força: ela vive de ser lenta
export const envDe = (id, ev) => ({ efe: ev.efe, ...(ev.v !== 1 && id !== 'cavadinha' && { v: [SHOTS[id].v[0], SHOTS[id].v[1] * ev.v] }) });
export const desvioDe = (id, pen, ev) => (pen ? ev.pen : ev.fal) * (id === 'cavadinha' || id === 'rasteiro' || id === 'folha' ? ev.tec : 1);
export { inv };
