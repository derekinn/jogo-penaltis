// Temporada: nove rodadas contra times sorteados do grupo, com tabela. Da Série A se sobe para o Mundial, e do Mundial se cai.
// A antiga Copa das Seleções (SEL) virou a Copa do Mundo, em copa.js: aqui, só termina quem já tinha começado.
import { store } from './store.js';
import { DIVS, SEL, clubePor, daDiv, meuTime } from './clubes.js';
import { mulberry, clamp, lerp } from './util.js';
import { foraDaArea } from './physics.js';

export const RODADAS = 9, SOBEM = 2, CAEM = 2;
const TOTAL = RODADAS + 1;   // eu sou o time 0; os outros vão de 1 a 9
// jogos da rodada r, [mandante, visitante], cada um enfrenta todos uma vez
export const jogos = (r) => { const at = (i) => (i ? (i - 1 + r) % RODADAS + 1 : 0); return Array.from({ length: TOTAL / 2 }, (_, i) => { const p = [at(i), at(TOTAL - 1 - i)]; return (i || (r + 1) >> 1) % 2 ? p.reverse() : p; }); };
// resultado dos outros: sai da semente, então não precisa ser guardado
export function simula(sem, r, i, fa, fb) {
  const q = mulberry(sem + r * 977 + i * 131 + 7), p = clamp(0.64 + (fa - fb) * 0.007, 0.3, 0.92), k = clamp(0.64 + (fb - fa) * 0.007, 0.3, 0.92); let a = 0, b = 0; for (let j = 0; j < 5; j++) { a += q() < p; b += q() < k; }
  if (a !== b) return [a, b, 0]; return q() < p / (p + k) ? [a + 1, b, 1] : [a, b + 1, 1];
}
// ponto da falta da cobrança i: o mesmo para os dois lados
export const ponto = (sem, r, i) => { const q = mulberry(sem + r * 31 + i * 7919 + 3), d = 17.5 + (i % 5) * 1.5 + q() * 2, a = (q() - 0.5) * 0.8; return foraDaArea({ x: Math.sin(a) * d, z: Math.cos(a) * d, n: 3 + ((q() * 3) | 0) }); };

export const temporada = {
  get t() { return store.s.temp?.adv ? store.s.temp : null; },
  // clube próprio começa na Série A
  inicio: () => { const d = clubePor(store.s.equip.clube)?.div ?? 1; return d === SEL ? 1 : d; },
  nova(div) {
    const v = store.s.temp || {}, eu = store.s.equip.clube, p = daDiv(div).filter((c) => c.id !== eu).map((c) => c.id), adv = []; while (adv.length < RODADAS) adv.push(...p.splice((Math.random() * p.length) | 0, 1));
    // os mais pedidos não faltam no grupo deles
    const F = ['rma', 'bar', 'fla', 'bra', 'arg']; for (const id of F) if (p.includes(id)) { p.splice(p.indexOf(id), 1); const i = adv.findIndex((x) => !F.includes(x)); adv[i] = id; }
    for (let i = adv.length - 1; i; i--) { const j = (Math.random() * (i + 1)) | 0; [adv[i], adv[j]] = [adv[j], adv[i]]; }
    store.s.temp = { n: (v.n || 0) + 1, div, sem: (Math.random() * 1e9) | 0, r: 0, adv, meus: [], jogo: null, hist: v.hist || [], tit: v.tit || 0 }; store.save(); return store.s.temp;
  },
  // quem troca para um clube que já está na tabela não enfrenta a si mesmo
  time(i) { const t = this.t, eu = store.s.equip.clube; if (!i) return { ...meuTime(store.s.equip), eu: true }; const id = t.adv[i - 1]; return clubePor(id !== eu ? id : daDiv(t.div).find((c) => c.id !== eu && !t.adv.includes(c.id)).id); },
  rodada(r) { const t = this.t; return jogos(r).map(([a, b], i) => { if (!a || !b) { const m = t.meus[r]; return { a, b, g: m && (a ? [m[1], m[0], m[2]] : m) }; } return { a, b, g: r < t.r ? simula(t.sem, r, i, this.time(a).f, this.time(b).f) : null }; }); },
  tabela(ate = this.t.r) {
    const T = Array.from({ length: TOTAL }, (_, i) => ({ i, c: this.time(i), p: 0, j: 0, v: 0, gp: 0, gc: 0 }));
    for (let r = 0; r < ate; r++) for (const { a, b, g } of this.rodada(r)) { const A = T[a], B = T[b], w = g[0] > g[1]; A.j++; B.j++; A.gp += g[0]; A.gc += g[1]; B.gp += g[1]; B.gc += g[0]; (w ? A : B).v++; (w ? A : B).p += g[2] ? 2 : 3; if (g[2]) (w ? B : A).p++; }
    return T.sort((x, y) => y.p - x.p || y.v - x.v || y.gp - y.gc - x.gp + x.gc || y.gp - x.gp || x.i - y.i);
  },
  posicao(ate) { return this.tabela(ate).findIndex((x) => !x.i) + 1; },
  // a próxima partida: rodada sim, rodada não, a disputa é de faltas
  partida() {
    const t = this.t, [a, b] = jogos(t.r).find((p) => p.includes(0)), c = this.time(a || b), eu = clubePor(store.s.equip.clube), D = DIVS[t.div], q = mulberry(t.sem + t.r * 53), h = q(), w = q(), l = daDiv(t.div), k = l.filter((x) => x.f < c.f).length / (l.length - 1), m = (v) => lerp(v[0], v[1], k), falta = t.r % 2 === 1, gk = m(falta ? D.gkF : D.gk);
    return { r: t.r, c, casa: !a, falta, gk, def: m(D.def), nivel: Math.round(gk), cob: Math.round(m(D.cob)), est: a ? c.est : eu?.casa ? eu.est : store.s.equip.stadium, env: { stadium: a ? c.est : eu?.casa ? eu.est : store.s.equip.stadium, time: h < 0.4 ? 'dia' : h < 0.65 ? 'poente' : 'noite', weather: w < 0.75 ? 'limpo' : w < 0.88 ? 'nublado' : 'chuva' } };
  },
  // o que game.start recebe; a partida interrompida continua de onde parou
  sessao() { const t = this.t, m = this.partida(), v = (s) => [...(s || '')].map((x) => x === '1'); return { kind: 'pen', lig: m, falta: m.falta, fora: !m.casa, team: m.c, keeper: m.c.k, level: m.nivel, nivel: m.gk, nivDef: m.def, env: m.env, so: { me: v(t.jogo?.me), op: v(t.jogo?.op) } }; },
  anota(s) { const v = (l) => l.map((x) => +x).join(''); this.t.jogo = { me: v(s.so.me), op: v(s.so.op) }; store.save(); },
  conclui(s) {
    const t = this.t, n = (l) => l.filter(Boolean).length, antes = t.r ? this.posicao() : 0, sub = +(s.so.me.length > 5 || s.so.op.length > 5); t.meus.push([n(s.so.me), n(s.so.op), sub]); t.r++; t.jogo = null;
    const pos = this.posicao(), D = DIVS[t.div]; let moedas = s.over === 'win' ? D.vit : Math.round(D.vit * 0.2), fim = null;
    if (t.r >= RODADAS) { const para = this.destino(); fim = { pos, div: t.div, para }; if (pos === 1) { moedas += D.taca; t.tit++; } else if (para < t.div) moedas += D.taca / 2; t.hist = [{ n: t.n, div: t.div, pos }, ...t.hist].slice(0, 20); }
    store.save(); return { antes, pos, moedas, fim };
  },
  get acabou() { return !!this.t && this.t.r >= RODADAS; },
  destino() { const d = this.t.div, pos = this.posicao(); return d === 1 && pos <= SOBEM ? 0 : !d && pos > TOTAL - CAEM ? 1 : d; },
  // o que veio da nuvem é conferido campo a campo
  limpa(x) {
    const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, hist = (Array.isArray(x?.hist) ? x.hist : []).filter((h) => h && int(h.n, 1, 1e5) && int(h.div, 0, SEL) && int(h.pos, 1, TOTAL)).slice(0, 20).map(({ n, div, pos }) => ({ n, div, pos })), tit = int(x?.tit, 0, 1e5) ? x.tit : 0;
    // entre uma temporada e outra, ou parada numa divisão ou contra um time que saiu do jogo: fica o que já foi conquistado
    if (x && int(x.n, 1, 1e5) && (!x.adv || x.div === 2 || x.div === 3 || (Array.isArray(x.adv) && x.adv.length === RODADAS && x.adv.some((i) => typeof i === 'string' && /^[a-z]{3}$/.test(i) && !clubePor(i))))) return { n: x.n, hist, tit };
    if (!x || ![0, 1, SEL].includes(x.div) || !int(x.n, 1, 1e5) || !int(x.sem, 0, 1e9) || !Array.isArray(x.adv) || x.adv.length !== RODADAS || new Set(x.adv).size !== RODADAS || !x.adv.every((i) => clubePor(i)) || !Array.isArray(x.meus) || x.meus.length !== x.r || x.r > RODADAS) return null;
    if (!x.meus.every((m) => Array.isArray(m) && m.length === 3 && int(m[0], 0, 99) && int(m[1], 0, 99) && m[0] !== m[1] && int(m[2], 0, 1))) return null; const l = (v) => typeof v === 'string' && /^[01]{0,60}$/.test(v), J = x.jogo;
    return { n: x.n, div: x.div, sem: x.sem, r: x.r, adv: [...x.adv], meus: x.meus.map((m) => [...m]), jogo: J && l(J.me) && l(J.op) && [0, 1].includes(J.me.length - J.op.length) ? { me: J.me, op: J.op } : null, hist, tit };
  },
};
