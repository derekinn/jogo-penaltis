// Desafio do travessão: sem goleiro e sem barreira, vale acertar o travessão. A mira sobe e desce, e o acerto depende da hora de soltar.
import { GOAL, BY, PX, R } from './physics.js';
import { store } from './store.js';
import { N } from './amigo.js';
import { mulberry, clamp, rand } from './util.js';

const ALCANCE = R + GOAL.pr;   // distância entre os centros quando a bola encosta no travessão
export const VIDAS = 3, VOLTA = 5;   // a cada cinco acertos seguidos, uma vida volta
// balanço da mira: metros para cada lado e segundos por ida e volta
const balanco = (k) => ({ amp: 0.3 + 0.55 * k, per: 2.6 - 1.05 * k });
export const fase = (n) => { const k = clamp((n - 1) / 14), d = 16.5 + 14.5 * k, a = rand(-0.55, 0.55); return { n, x: Math.sin(a) * d, z: Math.cos(a) * d, ...balanco(k) }; };
// as cinco do desafio entre amigos, iguais para os dois lados
export const pontos = (semente) => { const r = mulberry(semente); return Array.from({ length: N }, (_, i) => { const d = 17 + i * 2.6 + r() * 1.5, a = (r() - 0.5) * 1.1; return { x: Math.sin(a) * d, z: Math.cos(a) * d, ...balanco(0.2 + i * 0.2) }; }); };
// quanto a mira está acima ou abaixo do dedo. A segunda onda evita um vaivém de relógio
export const desvio = (b, t) => { const w = t * Math.PI * 2 / b.per; return b.amp * (0.86 * Math.sin(w) + 0.14 * Math.sin(w * 2.3)); };

// Onde a bola passou em relação ao travessão. `path` são os pontos do voo; `p` é a posição na hora do resultado.
export function mede(path, p, bar) {
  if (bar) return { acertou: true, cheio: Math.abs(bar.y - BY) < 0.055, falta: 0 };
  const P = [...path, [p.x, p.y, p.z]]; let c = null;
  for (let i = 1; i < P.length && !c; i++) { const a = P[i - 1], b = P[i]; if (a[2] > 0 && b[2] <= 0) { const k = a[2] / (a[2] - b[2]); c = { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k }; } }
  if (!c) return { acertou: false, falta: 9, curta: true };
  const dy = c.y - BY, dx = Math.max(0, Math.abs(c.x) - PX); return { acertou: false, falta: Math.max(0.01, Math.hypot(dx, dy) - ALCANCE), acima: dy > 0, lado: dx > 0.4, x: c.x, y: c.y };
}
const cm = (m) => (m < 1 ? `${Math.max(1, Math.round(m * 100))} cm` : `${m.toFixed(1).replace('.', ',')} m`);
export const frase = (m, poste) => (poste ? 'Pegou no poste. Vale só o travessão' : m.curta ? 'A bola não chegou ao gol' : m.lado ? 'Longe do travessão. Mire no meio' : `Passou ${cm(m.falta)} por ${m.acima ? 'cima' : 'baixo'}`);

export const travessao = {
  s() { return store.s.trave || { n: 0, rec: 0, pts: 0 }; },
  // pontos, moedas e missões de uma cobrança. Não mexe nas estatísticas de gol
  conta(m, dist, seq, sozinho) {
    const partes = [], mais = (n, t) => { n = Math.round(n); if (n > 0) partes.push([t, n]); };
    if (m.acertou) { mais(200, 'Travessão'); mais((dist - 16) * 8, 'Distância'); mais(m.cheio ? 80 : 0, 'Em cheio'); if (sozinho) mais(Math.min(seq - 1, 10) * 20, 'Sequência'); } else mais(m.falta < 0.6 ? 90 * (1 - m.falta / 0.6) : 0, 'Quase');
    const pts = partes.reduce((a, [, v]) => a + v, 0), coins = Math.max(1, Math.round(pts / 10)), t = (store.s.trave = this.s()); if (m.acertou) t.n++;
    const ev = [...store.track('kick'), ...store.track(m.acertou ? 'trave' : ''), ...store.add(coins, pts / 9 + 3), ...store.achieve()]; store.save(); return { pts, coins, parts: partes, combo: 1, ev };
  },
  fim(s) { const t = (store.s.trave = this.s()), novo = s.goals > t.rec; t.rec = Math.max(t.rec, s.goals); t.pts = Math.max(t.pts, s.points); return novo; },
};
