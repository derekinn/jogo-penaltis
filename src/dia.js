// Desafio do dia: cinco cobranças que saem da data, iguais para todo mundo, com uma tentativa só. Não precisa de internet. O dia vira à meia-noite de Brasília.
import { store } from './store.js';
import { mulberry } from './util.js';
import { foraDaArea } from './physics.js';
import { KEEPERS, SHOP, TEAMS } from './data.js';

const FUSO = 'America/Sao_Paulo', DIA = 864e5, INICIO = Date.UTC(2026, 11, 24);   // o nº 1 foi em 25/12/2026
const N = 5, num = (d) => Date.parse(d + 'T00:00:00Z');
export const somaDias = (d, n) => new Date(num(d) + n * DIA).toISOString().slice(0, 10);
export const semana = (d) => new Date(num(d)).getUTCDay();

// um tema por dia da semana, do domingo ao sábado
const TEMAS = [
  { nome: 'Clássico de domingo', desc: 'Dois pênaltis e três faltas, com o estádio cheio.', nivel: 1, time: 'dia', weather: 'limpo', pen: [0, 4], de: 18, ate: 24 },
  { nome: 'Só pênaltis', desc: 'Cinco da marca da cal contra um goleiro ligado.', nivel: 2, time: 'poente', weather: 'limpo', pen: [0, 1, 2, 3, 4] },
  { nome: 'De longe', desc: 'Faltas de 25 metros para mais. Capriche na força.', nivel: 1, time: 'dia', weather: 'nublado', pen: [], de: 25, ate: 31 },
  { nome: 'Ventania', desc: 'O vento muda a cada falta. Olhe a seta antes de bater.', nivel: 1, time: 'dia', weather: 'nublado', pen: [], de: 18, ate: 25, vento: true },
  { nome: 'Noite de chuva', desc: 'Bola molhada e gramado liso: o rasteiro corre mais.', nivel: 1, time: 'noite', weather: 'chuva', pen: [2], de: 17.5, ate: 24 },
  { nome: 'Barreira cheia', desc: 'Seis na barreira em todas as faltas. Por cima ou por fora?', nivel: 1, time: 'poente', weather: 'limpo', pen: [], de: 18, ate: 25, barreira: 6 },
  { nome: 'Sábado de decisão', desc: 'Goleiro em noite inspirada. Quem fizer três já fez bonito.', nivel: 3, time: 'noite', weather: 'limpo', pen: [1, 3], de: 18, ate: 25 },
];

export function doDia(d) {
  const n = Math.round((num(d) - INICIO) / DIA), t = TEMAS[semana(d)], r = mulberry(Math.imul(n + 7919, 2654435761)); r(); let lado = r() < 0.5 ? -1 : 1;
  const spots = Array.from({ length: N }, (_, i) => {
    if (t.pen.includes(i)) return { x: 0, z: 11, n: 0, w: 0 };
    const m = t.de + (t.ate - t.de) * (i + r()) / N, a = lado * (0.06 + r() * 0.36); lado = -lado; const w = t.vento ? (r() < 0.5 ? -1 : 1) * (4 + r() * 5) : 0;
    return foraDaArea({ x: Math.round(Math.sin(a) * m * 10) / 10, z: Math.round(Math.cos(a) * m * 10) / 10, n: t.barreira || 3 + ((r() * 3) | 0), w: Math.round(w * 10) / 10 });
  });
  return { d, n, nome: t.nome, desc: t.desc, nivel: t.nivel, spots, keeper: KEEPERS[(((n * 5) % 6) + 6) % 6].id, team: TEAMS[((n % TEAMS.length) + TEAMS.length) % TEAMS.length], env: { time: t.time, weather: t.weather, stadium: SHOP.stadium[(r() * SHOP.stadium.length) | 0].id } };
}

// prêmio de cada marca da sequência: moedas, e a peça que vem junto (ela sai sozinha da loja, pela melhor sequência). Depois dos 30, as moedas voltam a cada 30 dias
export const MARCOS = [{ q: 3, c: 150 }, { q: 7, c: 300, i: ['ball', 'chamas'] }, { q: 14, c: 600 }, { q: 30, c: 1500, i: ['boots', 'quente'] }];
export const marco = (q) => MARCOS.find((m) => m.q === q) || (q > 30 && q % 30 === 0 ? { q, c: 1500 } : null);
const vazio = () => ({ meio: null, hist: [], rec: 0, n: 0 });
export const dia = {
  hoje(t = Date.now()) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(t).map((x) => [x.type, x.value])); return `${p.year}-${p.month}-${p.day}`; },
  // quanto falta para o próximo, em minutos
  falta(t = Date.now()) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: FUSO, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map((x) => [x.type, +x.value])); return 1440 - p.hour * 60 - p.minute; },
  s() { return store.s.dia || vazio(); },
  feito(d = this.hoje()) { return this.s().hist.find((h) => h.d === d); },
  meio(d = this.hoje()) { const m = this.s().meio; return m && m.d === d ? m : null; },
  // dias seguidos até hoje. Quem jogou ontem ainda não perdeu a sequência
  seq(d = this.hoje()) { let n = 0, x = this.feito(d) ? d : somaDias(d, -1); while (this.feito(x)) { n++; x = somaDias(x, -1); } return n; },
  // a próxima marca e quantos dias faltam para ela
  proximo(d = this.hoje()) { const q = this.seq(d), m = MARCOS.find((x) => x.q > q) || { q: (Math.floor(q / 30) + 1) * 30, c: 1500 }; return { ...m, falta: m.q - q }; },
  anota(s) { (store.s.dia ||= vazio()).meio = { d: s.dd.d, l: s.eu, p: Math.round(s.points) }; store.save(); },
  // guarda o resultado e devolve o prêmio em moedas
  conclui(s) {
    const o = (store.s.dia ||= vazio()), d = s.dd.d; o.meio = null; if (this.feito(d)) return 0;
    o.hist = [{ d, l: s.eu, p: Math.round(s.points) }, ...o.hist].sort((a, b) => (a.d < b.d ? 1 : -1)).slice(0, 400); o.n++; const q = this.seq(d); o.rec = Math.max(o.rec, q); store.save(); return 80 + 10 * Math.min(q, 10) + (marco(q)?.c || 0);
  },
};
