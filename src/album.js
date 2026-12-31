// Álbum de figurinhas: 100 figurinhas em oito páginas. Os pacotinhos só se ganham jogando, nunca com dinheiro de verdade nem com moedas.
// store.s.alb = { c: um algarismo por figurinha (quantas a pessoa tem, até 9), p: pacotinhos fechados, j: partidas desde o último, d: dia do pacotinho da primeira partida, pg: páginas já premiadas (bits), t: trocas com amigos já aplicadas }
import { store } from './store.js';
import { KEEPERS, SHOP } from './data.js';
import { LANCES } from './lances.js';
import { DEFESAS } from './defesas.js';
import { daDiv, SEL } from './clubes.js';
import { dia } from './dia.js';

export const POR_PACOTE = 3, PARTIDAS = 3, BOAS_VINDAS = 2;
// r: 0 comum, 1 rara, 2 lenda. custo: quantas repetidas valem uma que falta
export const RARO = ['Comum', 'Rara', 'Lenda'], CUSTO = [3, 4, 6], PESO = [1, 0.62, 0.34];
const time = (c) => ({ k: 'time', id: c.id, nome: c.name, r: 0, clube: c });
// A ordem nunca muda: o número da figurinha é o lugar dela aqui, e é assim que fica guardado. Figurinha nova entra sempre no fim, numa página nova.
export const PAGINAS = [
  { id: 'gk', nome: 'Goleiros', curto: 'Goleiros', c: 200, L: KEEPERS.map((k) => ({ k: 'gk', id: k.id, nome: k.name, sub: 'Goleiro', txt: k.bio, r: 1 })) },
  { id: 'est', nome: 'Estádios', curto: 'Estádios', c: 200, L: SHOP.stadium.map((s) => ({ k: 'est', id: s.id, nome: s.name, sub: 'Estádio', txt: s.bio, r: 1 })) },
  { id: 'lan', nome: 'Lances históricos', curto: 'Lances', c: 700, L: LANCES.slice(0, 18).map((l) => ({ k: 'lan', id: l.id, nome: l.quem, sub: `${l.nome}, ${l.ano}`, txt: l.txt, r: 2 })) },
  { id: 'def', nome: 'Grandes defesas', curto: 'Defesas', c: 350, L: DEFESAS.slice(0, 8).map((d) => ({ k: 'def', id: d.id, nome: d.quem, sub: `${d.nome}, ${d.ano}`, txt: d.txt, r: 1 })) },
  { id: 'br', nome: 'Clubes do Brasil', curto: 'Brasil', c: 400, L: daDiv(1).map(time) },
  { id: 'mu', nome: 'Clubes do mundo', curto: 'Mundo', c: 350, L: daDiv(0).map(time) },
  { id: 'sel', nome: 'Seleções', curto: 'Seleções', c: 450, L: daDiv(SEL).map(time) },
  { id: 'esp', nome: 'Especiais', curto: 'Especiais', c: 300, L: [{ k: 'eu', id: 'eu', nome: 'Você', sub: 'O craque da capa', txt: 'A figurinha muda junto com o seu craque.', r: 2 }, { k: 'taca', id: 'taca', nome: 'A taça', sub: 'Dourada', txt: 'Todo mundo quer levantar.', r: 2 }] },
];
export const FIGS = PAGINAS.flatMap((p, i) => { p.i = i; return p.L.map((f) => Object.assign(f, { p: i })); }); FIGS.forEach((f, n) => { f.n = n; });
export const TOTAL = FIGS.length;

const vazio = () => ({ c: '', p: BOAS_VINDAS, j: 0, d: '', pg: 0, t: [] });
export const album = {
  // só passa a existir no que é guardado quando algo muda: abrir o jogo não conta como progresso
  s() { return store.s.alb || vazio(); },
  muda() { return (store.s.alb ||= vazio()); },
  tem(n, a = this.s()) { return +a.c[n] || 0; },
  poe(n, d) { const a = this.muda(), c = [...a.c.padEnd(TOTAL, '0')]; c[n] = Math.max(0, Math.min(9, +c[n] + d)); a.c = c.join(''); },
  coladas(a = this.s()) { return FIGS.reduce((s, f) => s + (this.tem(f.n, a) > 0), 0); },
  daPagina(i, a = this.s()) { return PAGINAS[i].L.reduce((s, f) => s + (this.tem(f.n, a) > 0), 0); },
  // repetidas: tudo além da que está colada
  sobra(n) { return Math.max(0, this.tem(n) - 1); },
  sobras() { return FIGS.reduce((s, f) => s + this.sobra(f.n), 0); },
  pacotes() { return this.s().p; },
  ganha(n = 1) { const a = this.muda(); a.p = Math.min(99, a.p + n); return n; },
  // no fim de cada partida: [quantos pacotinhos saíram]. s: a sessão que acabou
  partida(s) {
    if (s.wo || s.over === 'caiu' || s.kind === 'treino' || s.tr || s.aula != null) return 0; const a = this.muda(), h = dia.hoje(); let n = 0; if (a.d !== h) { a.d = h; n++; } if (++a.j >= PARTIDAS) { a.j = 0; n++; } if (s.kind === 'dia' && !s.dd.ct) n++; if (s.faseNova) n++; return n && this.ganha(n);
  },
  faltaPartidas() { return PARTIDAS - this.s().j; },
  primeiraHoje() { return this.s().d !== dia.hoje(); },
  // três figurinhas, sem repetir dentro do pacotinho. A última puxa um pouco para as que faltam: no fim do álbum ainda vem novidade
  sorteia(rnd = Math.random) {
    const out = []; for (let i = 0; i < POR_PACOTE; i++) { const puxa = i === POR_PACOTE - 1 ? 2.2 : 1, W = FIGS.map((f) => (out.includes(f.n) ? 0 : PESO[f.r] * (this.tem(f.n) ? 1 : puxa))); let x = rnd() * W.reduce((a, b) => a + b, 0), k = 0; while (k < TOTAL - 1 && (x -= W[k]) >= 0) k++; out.push(k); } return out;
  },
  // abre um: guarda na hora, antes da animação. Devolve [{ n, nova }] e as páginas que fecharam
  abre(rnd) { const a = this.muda(); if (!a.p) return null; const L = this.sorteia(rnd); a.p--; const figs = L.map((n) => { const nova = !this.tem(n); this.poe(n, 1); return { n, nova }; }); return { figs, ...this.confere() }; },
  // páginas completas que ainda não pagaram o prêmio
  confere() { const a = this.muda(), paginas = PAGINAS.filter((p) => !(a.pg & (1 << p.i)) && this.daPagina(p.i) === p.L.length), ev = []; for (const p of paginas) { a.pg |= 1 << p.i; ev.push(...store.add(p.c, p.c * 0.5)); } if (paginas.length) ev.push(...store.premios(), ...store.achieve()); store.save(); return { paginas, ev }; },
  // as repetidas que pagam uma que falta, das que a pessoa mais tem para as que menos tem. guarda: as já prometidas a amigos
  paga(n, guarda = {}) { const q = CUSTO[FIGS[n].r], L = []; const s = FIGS.map((f) => [f.n, this.sobra(f.n) - (guarda[f.n] || 0)]).filter((x) => x[1] > 0); while (L.length < q) { s.sort((a, b) => b[1] - a[1] || FIGS[a[0]].r - FIGS[b[0]].r); if (!s[0]?.[1]) return null; s[0][1]--; L.push(s[0][0]); } return L; },
  troca(n, guarda) { const L = !this.tem(n) && this.paga(n, guarda); if (!L) return null; for (const k of L) this.poe(k, -1); this.poe(n, 1); return this.confere(); },
  // o que vem da nuvem ou do aparelho é conferido campo a campo
  limpo(x) {
    if (!x || typeof x !== 'object') return null; const n = (v, b) => (Number.isInteger(v) && v >= 0 && v <= b ? v : 0);
    return { c: typeof x.c === 'string' && /^\d{0,300}$/.test(x.c) ? x.c : '', p: n(x.p, 99), j: n(x.j, PARTIDAS - 1), d: /^20\d\d-[01]\d-[0-3]\d$/.test(x.d) ? x.d : '', pg: n(x.pg, 2 ** 20), t: Array.isArray(x.t) ? x.t.filter((v) => Number.isSafeInteger(v) && v > 0).slice(-200) : [] };
  },
};
