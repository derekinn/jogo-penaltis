// Eventos por tempo limitado. Saem da data (Brasília), voltam todo ano e não precisam de internet. Cada um tem uma regra própria, três fases em ordem e uma peça que só sai enquanto ele dura.
// store.s.evs[id] = { e: dia em que a edição começou, s: estrelas das três fases, f: o máximo de fases já completas numa edição só }. As fases são desafios (src/desafios.js) com ch.ev
import { store } from './store.js';
import { clubePor, CLUBES, daDiv } from './clubes.js';
import { dia, somaDias } from './dia.js';
import { estrelas } from './desafios.js';

// domingo de Páscoa (conta de Meeus): o Carnaval depende dele
export function pascoa(a) { const g = a % 19, c = (a / 100) | 0, h = (c - ((c / 4) | 0) - (((8 * c + 13) / 25) | 0) + 19 * g + 15) % 30, i = h - ((h / 28) | 0) * (1 - ((29 / (h + 1)) | 0) * (((21 - g) / 11) | 0)), j = (a + ((a / 4) | 0) + i + 2 - c + ((c / 4) | 0)) % 7, l = i - j, m = 3 + (((l + 40) / 44) | 0); return `${a}-0${m}-${String(l + 28 - 31 * ((m / 4) | 0)).padStart(2, '0')}`; }

const pen = { x: 0, z: 11 }, gol = (k) => k.goal, alvo = (k) => k.target, novo = (k, s) => k.goal && !s.tipos.includes(k.type), noite = (weather = 'limpo') => ({ time: 'noite', weather }), tarde = { time: 'poente', weather: 'limpo' };
export const EVENTOS = [
  { id: 'virada', nome: 'Virada na gaveta', cores: ['#ffd21f', '#1533b5', '#ff7ab8'], regra: 'Noite de réveillon: contagem regressiva, sete ondas e alvos no céu.', peca: ['trail', 'fogos'], quando: (a) => [`${a}-12-26`, `${a + 1}-01-06`],
    fases: [
      { name: 'Contagem regressiva', desc: 'Faça 5 gols antes da meia-noite. O relógio corre enquanto você mira.', ball: pen, lv: 1, k: 'beto', tempo: 13, need: 5, ok: gol },
      { name: 'Sete ondas', desc: 'Faça 7 gols de falta. A cada gol, a bola vai mais para trás.', spots: [17, 18, 19.5, 21, 22.5, 24, 26].map((z, i) => ({ x: i % 2 ? 3 : -3, z })), wall: 3, lv: 1, k: 'tiao', tries: 14, need: 7, ok: gol },
      { name: 'Queima de fogos', cara: 'fogos', desc: 'Acerte os 4 fogos que passam no alto do gol.', ball: pen, lv: -1, alvos: [[0, 1.9, 0.42, 2.4, 4], [0, 1.7, 0.38, 2.6, 3.4], [0, 2, 0.36, 2.6, 3], [0, 1.85, 0.34, 2.8, 2.7]], tries: 9, need: 4, ok: alvo },
    ].map((f) => ({ env: noite(), ...f })) },
  { id: 'carnaval', nome: 'Carnaval', cores: ['#ff2f92', '#ffd21f', '#17b978'], regra: 'A barreira samba de um lado para o outro. Ela só para quando você chuta.', peca: ['ball', 'confete'], quando: (a) => [somaDias(pascoa(a), -52), somaDias(pascoa(a), -42)],
    fases: [
      { name: 'Comissão de frente', desc: 'A barreira samba. Faça 3 gols de falta.', ball: { x: -2, z: 20 }, wall: 3, samba: { amp: 1.1, per: 3.2 }, lv: 1, k: 'tiao', env: tarde, tries: 7, need: 3, ok: gol },
      { name: 'Paradinha da bateria', desc: 'Faça 3 gols de falta, cada um com um tipo de chute.', ball: { x: 3, z: 19 }, wall: 4, samba: { amp: 1.3, per: 2.7 }, tipos: true, lv: 1, k: 'beto', env: noite(), tries: 8, need: 3, ok: novo },
      { name: 'Apoteose', desc: 'Seis na barreira, sambando depressa. Faça 3 gols.', spots: [{ x: -4, z: 20 }, { x: 4, z: 20 }, { x: 0, z: 23 }], wall: 6, samba: { amp: 1.6, per: 2.3 }, lv: 2, k: 'iara', env: noite(), tries: 9, need: 3, ok: gol },
    ] },
  { id: 'classico', nome: 'Semana do clássico', cores: ['#16161a', '#ffd21f', '#c8102e'], regra: 'Contra o maior rival do seu time. Clássico não perdoa: errou, a conta volta a zero.', peca: ['boots', 'derbi'], quando: (a) => [`${a}-04-09`, `${a}-04-18`], outra: (a) => [`${a}-09-03`, `${a}-09-12`], rival: true,
    fases: [
      { name: 'Aquecimento', desc: 'Faça 3 gols de pênalti seguidos.', ball: pen, lv: 1, row: true, tries: 9, need: 3, ok: gol },
      { name: 'Falta na entrada da área', desc: 'Faça 2 gols de falta seguidos.', ball: { x: 2.5, z: 19 }, wall: 4, lv: 1, row: true, env: tarde, tries: 10, need: 2, ok: gol },
      { name: 'Clássico é clássico', desc: 'Faça 5 gols de pênalti seguidos contra goleiro ligado.', ball: pen, lv: 2, row: true, env: noite(), tries: 16, need: 5, ok: gol },
    ] },
  { id: 'arraia', nome: 'Arraiá', cores: ['#e8331c', '#ffd21f', '#1b78c8'], regra: 'Brincadeira de festa junina: pescaria, fogueira e balão.', peca: ['ball', 'retalhos'], quando: (a) => [`${a}-06-12`, `${a}-06-30`],
    fases: [
      { name: 'Pescaria', cara: 'peixe', desc: 'Acerte 3 peixes que nadam rente à grama.', ball: pen, lv: -1, alvos: [[0, 0.45, 0.4, 2.4, 4], [0, 0.42, 0.36, 2.6, 3.3], [0, 0.4, 0.33, 2.8, 2.8]], tries: 8, need: 3, ok: alvo },
      { name: 'Pular a fogueira', desc: 'Faça 2 gols passando a bola por cima da barreira.', ball: { x: -2, z: 20 }, wall: 3, lv: 0, k: 'tiao', tries: 9, need: 2, ok: (k) => k.goal && k.over },
      { name: 'Olha o balão', cara: 'balao', desc: 'O vento muda a cada chute. Acerte 3 balões de longe.', ball: { x: 0, z: 18 }, lv: -1, rajada: 7, alvos: [[0, 1.8, 0.46, 2.2, 4.4], [0, 1.6, 0.44, 2.4, 4], [0, 1.9, 0.42, 2.4, 3.6]], tries: 10, need: 3, ok: alvo },
    ].map((f) => ({ env: noite(), ...f })) },
  { id: 'final', nome: 'Final de campeonato', cores: ['#ffcf4a', '#0b1445', '#1533b5'], regra: 'Jogo grande faz a perna tremer: a mira balança em todas as fases.', peca: ['gloves', 'finalissima'], quando: (a) => [`${a}-11-26`, `${a}-12-08`],
    fases: [
      { name: 'Jogo de ida', desc: 'Faça 3 gols de falta com a mira balançando.', ball: { x: -3, z: 19 }, wall: 4, bal: { amp: 0.45, per: 2.5 }, lv: 1, k: 'valdir', env: tarde, tries: 8, need: 3, ok: gol },
      { name: 'Jogo de volta', desc: 'Chuva e perna tremendo. Faça 4 gols de pênalti.', ball: pen, bal: { amp: 0.5, per: 2.2 }, lv: 2, k: 'iara', env: noite('chuva'), tries: 7, need: 4, ok: gol },
      { name: 'O pênalti do título', desc: 'Goleiro profissional na frente. Faça 4 gols.', ball: pen, bal: { amp: 0.55, per: 1.9 }, lv: 3, k: 'polvo', env: noite(), tries: 8, need: 4, ok: gol },
    ] },
].map((e) => ({ ...e, fases: e.fases.map((c, i) => ({ ...c, id: `${e.id}${i + 1}`, ev: e.id, i, cores: e.cores, prize: [150, 250, 400][i], tries: c.tries || 99, targets: c.alvos ? 1 : 0 })) }));

// o maior rival de cada um. Quem não está aqui enfrenta alguém do mesmo grupo e de força parecida
const PARES = 'fla-flu vas-fla pal-cor sao-cor san-sao cru-cam bah-vit cap-cfc for-bah gre-fla rbb-san mir-nov jve-gre vil-nov rma-bar bay-bvb mci-liv ars-liv psg-bay juv-int mil-int boc-riv aja-ben bra-arg uru-arg esp-prt fra-ing ale-hol ita-fra bel-hol cro-ita eua-mex jap-kor nga-cmr sen-mar col-equ prg-chi'.split(' ').map((p) => p.split('-'));
export function rivalDe(id) {
  const eu = clubePor(id); if (!eu) return clubePor('arg'); const p = PARES.find((x) => x[0] === id) || PARES.find((x) => x[1] === id), r = p && clubePor(p[0] === id ? p[1] : p[0]); if (r) return r;
  return daDiv(eu.div).filter((c) => c.id !== id).sort((a, b) => Math.abs(a.f - eu.f) - Math.abs(b.f - eu.f))[0] || CLUBES[0];
}

const vazio = (e) => ({ e, s: [0, 0, 0] });
export const eventos = {
  // todas as edições que tocam o ano, em ordem
  lista(a) { return EVENTOS.flatMap((e) => [a - 1, a, a + 1].flatMap((x) => [e.quando(x), e.outra?.(x)]).filter(Boolean).map(([de, ate]) => ({ e, de, ate }))).sort((x, y) => (x.de < y.de ? -1 : 1)); },
  agora(d = dia.hoje()) { return this.lista(+d.slice(0, 4)).find((x) => x.de <= d && d <= x.ate) || null; },
  proximo(d = dia.hoje()) { return this.lista(+d.slice(0, 4)).find((x) => x.de > d); },
  volta(id, d = dia.hoje()) { return this.lista(+d.slice(0, 4)).find((x) => x.e.id === id && x.ate >= d); },
  dias: (de, ate) => Math.round((Date.parse(ate) - Date.parse(de)) / 864e5),
  // o que a pessoa fez nesta edição
  meu(x) { const m = store.s.evs?.[x.e.id]; return m && m.e === x.de ? m : vazio(x.de); },
  aberta(x, i) { return i === 0 || this.meu(x).s[i - 1] > 0; },
  // guarda a fase ganha e devolve as moedas. Vale para quem começou a fase antes de o evento acabar
  conclui(s) {
    const c = s.ch, T = (store.s.evs ||= {}), ant = T[c.ev], m = ant?.e === s.edicao ? ant : { ...vazio(s.edicao), f: ant?.f || 0 }, est = estrelas(c, c.tempo ? s.tempo : s.left), old = m.s[c.i]; s.stars = est; m.s[c.i] = Math.max(old, est); m.f = Math.max(m.f || 0, m.s.filter(Boolean).length); T[c.ev] = m;
    return old ? (est > old ? Math.round(c.prize * 0.25) : 10) : c.prize;
  },
  limpo(x) { const o = {}; for (const e of EVENTOS) { const m = x?.[e.id]; if (m && /^20\d\d-[01]\d-[0-3]\d$/.test(m.e) && Array.isArray(m.s)) { const n = (v, b) => (Number.isInteger(v) && v >= 0 && v <= b ? v : 0); o[e.id] = { e: m.e, s: [0, 1, 2].map((i) => n(m.s[i], 3)), f: n(m.f, 3) }; } } return Object.keys(o).length ? o : null; },
};
