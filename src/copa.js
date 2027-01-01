// Copa do Mundo: 24 seleções em seis grupos, dois passam e os quatro melhores terceiros também, e depois mata-mata até a final.
// Guarda só o sorteio e os meus jogos. O resto (resultados, chaveamento, campeão) sai da semente toda vez.
import { store } from './store.js';
import { SEL, clubePor, daDiv } from './clubes.js';
import { simula } from './temporada.js';
import { mulberry, lerp } from './util.js';

export const JOGOS = 7, LETRA = 'ABCDEF', FASES = ['Grupos', 'Oitavas', 'Quartas', 'Semifinal', 'Final'];
export const NA_FASE = ['na fase de grupos', 'nas oitavas', 'nas quartas', 'na semifinal', 'na final'];
export const VITORIA = [120, 180, 260, 380, 600], TACA = 2000;   // com 5.000, ganhar a Copa pagava três vezes mais por minuto que o resto do jogo
// rodadas do grupo, pela posição no sorteio
const RODADA = [[[0, 1], [2, 3]], [[2, 0], [1, 3]], [[0, 3], [1, 2]]];
// oitavas: [grupo, colocação] ou, no lugar do terceiro, os grupos de onde ele pode vir
const OITAVAS = [['A2', 'C2'], ['D1', 'BEF'], ['B1', 'ACD'], ['F1', 'E2'], ['C1', 'ABF'], ['E1', 'D2'], ['A1', 'CDE'], ['B2', 'F2']];
const ESTADIOS = ['maraca', 'bombonera', 'orla', 'arena', 'vila', 'wembley'];
const embaralha = (l, q) => { for (let i = l.length - 1; i > 0; i--) { const j = (q() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
const ordena = (l) => l.sort((x, y) => y.p - x.p || y.v - x.v || y.gp - y.gc - x.gp + x.gc || y.gp - x.gp || x.ord - y.ord);
export const faseDe = (r) => (r < 3 ? 0 : r - 2);

export const copa = {
  get t() { return store.s.copa?.g ? store.s.copa : null; },
  // cada grupo recebe um time de cada pote de força
  nova(eu) {
    const v = store.s.copa || {}, sem = (Math.random() * 1e9) | 0, q = mulberry(sem), F = daDiv(SEL).sort((a, b) => b.f - a.f || (a.id < b.id ? -1 : 1)).map((c) => c.id), g = Array.from({ length: 6 }, () => []);
    for (let p = 0; p < 4; p++) embaralha(F.slice(p * 6, p * 6 + 6), q).forEach((id, i) => g[i].push(id)); g.forEach((x) => embaralha(x, q));
    store.s.copa = { n: (v.n || 0) + 1, eu, sem, g, r: 0, meus: [], jogo: null, hist: v.hist || [], tit: v.tit || 0 }; this.memo = null; store.save(); return store.s.copa;
  },
  get grupo() { const t = this.t; return t.g.findIndex((x) => x.includes(t.eu)); },
  // resultado de um jogo. n: número da rodada, i: número do jogo nela. O meu vem do que joguei; sem ele, ainda não aconteceu
  placar(a, b, n, i) { const t = this.t; if (a === t.eu || b === t.eu) { const m = t.meus[n]; return m ? (a === t.eu ? m : [m[1], m[0], m[2]]) : null; } return simula(t.sem, n, i, clubePor(a).f, clubePor(b).f); },
  rodada(k, r) { const g = this.t.g[k]; return RODADA[r].map(([a, b], i) => ({ a: g[a], b: g[b], g: r < this.t.r ? this.placar(g[a], g[b], r, k * 2 + i) : null })); },
  tabela(k, ate = Math.min(3, this.t.r)) {
    const T = Object.fromEntries(this.t.g[k].map((id, ord) => [id, { id, c: clubePor(id), k, ord, p: 0, j: 0, v: 0, gp: 0, gc: 0 }]));
    for (let r = 0; r < ate; r++) for (const { a, b, g } of this.rodada(k, r)) { const A = T[a], B = T[b], w = g[0] > g[1]; A.j++; B.j++; A.gp += g[0]; A.gc += g[1]; B.gp += g[1]; B.gc += g[0]; (w ? A : B).v++; (w ? A : B).p += g[2] ? 2 : 3; if (g[2]) (w ? B : A).p++; }
    return ordena(Object.values(T));
  },
  // os terceiros, do melhor para o pior: passam quatro
  terceiros() { return ordena(this.t.g.map((_, k) => ({ ...this.tabela(k)[2], ord: k }))); },
  // Mata-mata inteiro: fases[0] são as oitavas. Jogo sem time definido fica com null.
  chave() {
    const t = this.t; if (!t || t.r < 3) return null; if (this.memo?.t === t && this.memo.r === t.r) return this.memo.f;
    const T = t.g.map((_, k) => this.tabela(k)), ter = this.terceiros().slice(0, 4).map((x) => LETRA[x.ord]), vagas = OITAVAS.flat().filter((v) => v.length === 3), fica = {};
    const encaixa = (i) => { if (i === vagas.length) return true; for (const l of ter) if (vagas[i].includes(l) && !Object.values(fica).includes(l)) { fica[vagas[i]] = l; if (encaixa(i + 1)) return true; delete fica[vagas[i]]; } return false; }; encaixa(0);
    const quem = (v) => (v.length === 3 ? T[LETRA.indexOf(fica[v])][2].id : T[LETRA.indexOf(v[0])][v[1] - 1].id), f = []; let L = OITAVAS.map(([a, b]) => [quem(a), quem(b)]), vivo = true;
    // depois que saio, o resto da Copa acontece até o fim
    for (let e = 0; e < 4; e++) {
      const n = 3 + e, estou = L.some((p) => p.includes(t.eu)); if (!estou) vivo = false;
      const J = L.map(([a, b], i) => { const g = a && b && (!vivo || t.r > n) ? this.placar(a, b, n, i) : null; return { a, b, g, v: g && (g[0] > g[1] ? a : b) }; });
      f.push(J); L = Array.from({ length: J.length / 2 }, (_, i) => [J[i * 2].v || null, J[i * 2 + 1].v || null]);
    }
    this.memo = { t, r: t.r, f }; return f;
  },
  // minha situação: { fase, dentro, campeao, fora: fase em que saí }
  estado() {
    const t = this.t, f = this.chave(); if (!f) return { fase: 0, dentro: true }; const n = t.r - 3; if (n === 0 && !f[0].some((j) => j.a === t.eu || j.b === t.eu)) return { fase: 0, dentro: false, saiu: 0 };
    if (n === 0) return { fase: 1, dentro: true }; const m = f[n - 1].find((j) => j.a === t.eu || j.b === t.eu); if (!m || m.v !== t.eu) return { fase: n, dentro: false, saiu: n }; return n === 4 ? { fase: 4, dentro: false, campeao: true } : { fase: n + 1, dentro: true };
  },
  get acabou() { return !!this.t && !this.estado().dentro; },
  campea() { const f = this.chave(); return f && f[3][0].v; },
  // a próxima partida: pênaltis e faltas se alternam, e a final é de pênaltis. A dificuldade sobe com a fase e com a força do adversário.
  partida() {
    const t = this.t, r = t.r, e = faseDe(r), J = r < 3 ? this.rodada(this.grupo, r) : this.chave()[r - 3], j = J.find((x) => x.a === t.eu || x.b === t.eu), c = clubePor(j.a === t.eu ? j.b : j.a), F = daDiv(SEL), k = F.filter((x) => x.f < c.f).length / (F.length - 1), q = mulberry(t.sem + r * 53 + 5), falta = r % 2 === 1, w = q(), h = q();
    const gk = falta ? lerp(1.1, 1.5, k) + e * 0.08 : lerp(1.3, 1.9, k) + e * 0.24, est = r === 6 ? ['maraca', 'wembley'][(q() * 2) | 0] : ESTADIOS[(t.sem + r * 5) % ESTADIOS.length];
    return { r, fase: e, c, falta, gk, def: Math.min(3, lerp(1.8, 2.2, k) + e * 0.2), nivel: Math.round(gk), cob: Math.round(lerp(18, 26, k) + e * 2), est, env: { stadium: est, time: r === 6 ? 'noite' : h < 0.4 ? 'dia' : h < 0.65 ? 'poente' : 'noite', weather: r === 6 || w < 0.78 ? 'limpo' : w < 0.9 ? 'nublado' : 'chuva' } };
  },
  time(id = this.t.eu) { const c = clubePor(id); return { ...c, esc: { ...c.esc, est: 0 } }; },
  sessao() { const t = this.t, m = this.partida(), v = (s) => [...(s || '')].map((x) => x === '1'); return { kind: 'pen', lig: m, copa: true, eu: this.time(), falta: m.falta, fora: false, team: m.c, keeper: m.c.k, level: m.nivel, nivel: m.gk, nivDef: m.def, env: m.env, so: { me: v(t.jogo?.me), op: v(t.jogo?.op) } }; },
  anota(s) { const v = (l) => l.map((x) => +x).join(''); this.t.jogo = { me: v(s.so.me), op: v(s.so.op) }; store.save(); },
  conclui(s) {
    const t = this.t, n = (l) => l.filter(Boolean).length, sub = +(s.so.me.length > 5 || s.so.op.length > 5), fase = faseDe(t.r); t.meus.push([n(s.so.me), n(s.so.op), sub]); t.r++; t.jogo = null;
    const e = this.estado(), win = s.over === 'win'; let moedas = win ? VITORIA[fase] : 30;
    if (!e.dentro) { if (e.campeao) { t.tit++; moedas += TACA; } t.hist = [{ n: t.n, eu: t.eu, f: e.campeao ? 5 : e.saiu }, ...t.hist].slice(0, 20); }
    store.save(); return { ...e, copa: true, fase, moedas, passou: win && fase > 0 };   // fase é a que acabei de jogar: a de `e` já é a próxima
  },
  // sair no meio ou depois do fim: ficam só o histórico e os títulos
  larga() { const { n, hist, tit } = store.s.copa || {}; store.s.copa = { n: n || 0, hist: hist || [], tit: tit || 0 }; store.save(); },
  limpa(x) {
    const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, sel = (id) => typeof id === 'string' && clubePor(id)?.div === SEL; if (!x || typeof x !== 'object' || !int(x.n, 0, 1e5)) return null;
    const base = { n: x.n, hist: (Array.isArray(x.hist) ? x.hist : []).filter((h) => h && int(h.n, 1, 1e5) && sel(h.eu) && int(h.f, 0, 5)).slice(0, 20).map(({ n, eu, f }) => ({ n, eu, f })), tit: int(x.tit, 0, 1e5) ? x.tit : 0 }, l = (v) => typeof v === 'string' && /^[01]{0,60}$/.test(v), J = x.jogo;
    const vale = sel(x.eu) && int(x.sem, 0, 1e9) && Array.isArray(x.g) && x.g.length === 6 && x.g.every((g) => Array.isArray(g) && g.length === 4 && g.every(sel)) && new Set(x.g.flat()).size === 24 && int(x.r, 0, JOGOS) && Array.isArray(x.meus) && x.meus.length === x.r && x.meus.every((m) => Array.isArray(m) && m.length === 3 && int(m[0], 0, 99) && int(m[1], 0, 99) && m[0] !== m[1] && int(m[2], 0, 1)) && x.meus.slice(3, -1).every((m) => m[0] > m[1]);
    if (!vale) return base.n ? base : null; const o = { n: base.n, eu: x.eu, sem: x.sem, g: x.g.map((g) => [...g]), r: x.r, meus: x.meus.map((m) => [...m]), jogo: J && l(J.me) && l(J.op) && [0, 1].includes(J.me.length - J.op.length) ? { me: J.me, op: J.op } : null, hist: base.hist, tit: base.tit };
    // jogos de mata-mata sem ter passado do grupo não existem
    if (o.r > 3) { const era = store.s; try { store.s = { copa: { ...o, r: 3, meus: o.meus.slice(0, 3) } }; this.memo = null; if (!this.estado().dentro) return base; } finally { store.s = era; this.memo = null; } } return o;
  },
};
