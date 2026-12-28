// Modo goleiro: só defender. Cada defesa deixa a cobrança seguinte mais difícil; gol sofrido tira uma vida.
import { evolucao } from './evolucao.js';
import { SHOTS, buildShot, applyError } from './shots.js';
import { makeBall, step, autoWall, foraDaArea, DT, R } from './physics.js';
import { store } from './store.js';
import { clamp, lerp, rand, gauss } from './util.js';

export const VIDAS = 3, VOLTA = 5, CRAQUE = 10;   // vida de volta a cada cinco defesas seguidas; craque a cada dez cobranças
// Quanto o jogo ajuda quem defende (ver DEFEND em keeper.js). see: segundos de bola no ar até o aro aparecer
export const dureza = (n) => { const k = clamp((n - 1) / 44), j = Math.pow(k, 0.8); return { slow: lerp(0.27, 0.48, j), pace: lerp(1.85, 1.34, j), help: lerp(0.86, 0.36, j), rad: lerp(1.9, 1, j), noise: lerp(0.08, 0.36, k), see: lerp(0.015, 0.09, k) }; };
// a fama do batedor aparece antes da cobrança e quase sempre é verdade
const FAMA = { colocado: [1, 'Bate colocado'], rasteiro: [1, 'Gosta da bola rasteira'], forte: [3, 'Enche o pé'], cavadinha: [5, 'Adora uma cavadinha'], curva: [6, 'Bate com curva'], folha: [8, 'Bate de folha seca'] };
export const fama = (t) => FAMA[t][1];
// onde: ponto fixo da falta, com `n` homens na barreira (temporada) ou com a barreira pronta em `wall` (carreira)
export function cobranca(n, antes, onde) {
  const k = clamp((n - 1) / 44), craque = !onde && n % CRAQUE === 0, falta = !!onde || (!craque && n > 4 && n % 3 === 0); let ball = { x: 0, z: 11 }, wall = [];
  if (onde) { ball = { x: onde.x, z: onde.z }; wall = onde.wall || autoWall(ball, onde.n); } else if (falta) { const d = rand(17, 19 + 7 * k), a = rand(-0.45, 0.45); ball = foraDaArea({ x: Math.sin(a) * d, z: Math.cos(a) * d }); wall = autoWall(ball, 2 + Math.round(rand(0, 1 + k))); }
  const L = Object.keys(FAMA).filter((t) => FAMA[t][0] <= n && t !== antes && !(falta && (t === 'cavadinha' || t === 'rasteiro'))), tipo = L[(Math.random() * L.length) | 0];
  return { n, ball, wall, falta, craque, tipo, pe: Math.random() < 0.3 ? 'L' : 'R', D: dureza(n + (craque ? 6 : 0)) };
}
// a bola entraria se não houvesse goleiro?
function entra(s, p0, wall, wet) {
  const b = makeBall(p0); b.v = { ...s.v }; b.w = { ...s.w }; b.kn = s.kn; let r = ''; const W = { wet, wall: wall.map((m) => ({ ...m })), emit: (e) => { if (!r && ['goal', 'out', 'wall', 'post'].includes(e)) r = e; } };
  for (let t = 0; t < 2.6 && !r; t += DT * 2) { for (const m of W.wall) { const j = t - m.delay; m.y = j > 0 ? Math.max(0, 3.05 * j - 4.9 * j * j) : 0; } step(b, DT * 2, W); } return r === 'goal';
}
export function chute(c, p0, wall, wet = false) {
  const k = clamp((c.n - 1) / 44), d = Math.hypot(p0.x, p0.z); let s;
  for (let i = 0; i < 40; i++) {
    const L = Object.keys(FAMA).filter((t) => FAMA[t][0] <= c.n && !(c.falta && t === 'cavadinha')), id = i > 25 ? 'colocado' : Math.random() < 0.75 ? c.tipo : L[(Math.random() * L.length) | 0], q = SHOTS[id], lado = Math.random() < 0.1 ? 0 : Math.random() < 0.5 ? -1 : 1;
    const longe = lerp(1.2, 2.75, Math.pow(k, 0.65)) + rand(-0.4, 0.45), alvo = { x: lado ? lado * Math.min(3.3, longe) : gauss() * 0.4, y: Math.random() < 0.5 ? rand(0.2, 0.8) : rand(1.1, lerp(1.7, 2.15, k)) };
    const forca = lerp(q.sweet[0], q.sweet[1], c.craque ? 1 : clamp(rand(0.1, 0.6) + k * 0.5)), giro = id === 'curva' ? (lado || 1) * rand(0.4, 0.95) * (Math.random() < 0.8 ? 1 : -1) : gauss() * 0.08;
    s = applyError(buildShot(id, p0, alvo, forca, giro, { x: 0, y: 0 }, { wet }), clamp(0.78 + k * 0.2 + rand(-0.06, 0.04)), d); if (entra(s, p0, wall, wet)) break;
  }
  return s;
}
export const goleiro = {
  s() { return store.s.gol || { n: 0, rec: 0, pts: 0 }; },
  // q: { kmh, voo (m que o goleiro andou), agarrou, aposta, falta, craque, seq }
  conta(q) {
    const partes = [], mais = (n, t) => { n = Math.round(n); if (n > 0) partes.push([t, n]); };
    mais(100, 'Defesa'); mais(q.agarrou ? 50 : 0, 'Agarrou'); mais(q.voo > 1 ? Math.min(q.voo, 3.5) * 25 : 0, 'Voo'); mais(q.kmh > 85 ? q.kmh - 75 : 0, 'Potência'); mais(q.aposta ? 60 : 0, 'Adivinhou'); mais(q.falta ? 40 : 0, 'De falta'); mais(Math.min(q.seq - 1, 10) * 15, 'Sequência'); if (q.craque) mais(150, 'Craque parado');
    const pts = partes.reduce((a, [, v]) => a + v, 0), coins = Math.max(1, Math.round(pts / 15)), t = (store.s.gol = this.s()), ng = evolucao.nivel('g').n; t.n++; store.s.st.mySaves++;
    const ev = [...(q.pegou ? store.defendeu(q) : store.track('mySave')), ...store.add(coins, pts / 9 + 3), ...store.achieve(), ...store.evoluiu('g', ng)]; store.save(); return { pts, coins, parts: partes, combo: 1, ev };
  },
  fim(s) { const t = (store.s.gol = this.s()), novo = s.goals > t.rec; t.rec = Math.max(t.rec, s.goals); t.pts = Math.max(t.pts, s.points); return novo; },
};
