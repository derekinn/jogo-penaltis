// Sobrevivência: rodadas sorteadas que não acabam. Três vidas, um chefe a cada cinco rodadas e uma vantagem para escolher depois dele.
import { KEEPERS } from './data.js';
import { SHOTS } from './shots.js';
import { store } from './store.js';
import { clamp, rand, pick } from './util.js';
import { foraDaArea } from './physics.js';

const pen = { x: 0, z: 11 }, lugar = (a, b, l = 0.45) => { const d = rand(a, b), g = rand(-l, l); return { x: Math.sin(g) * d, z: Math.cos(g) * d }; };
export const VIDAS = 3, MAXV = 5, CHEFE = 5;
const nivel = (n) => (n < 5 ? 0 : n < 11 ? 1 : n < 21 ? 2 : 3);
// cada família recebe a rodada e k de 0 a 1, que cresce até a rodada 30. `de` é a primeira rodada em que ela aparece
const FAM = {
  penalti: { de: 1, faz: () => ({ desc: 'Faça um gol de pênalti.', ball: pen, ok: (q) => q.goal }) },
  falta: { de: 1, faz: (n, k) => ({ desc: 'Faça um gol de falta.', ball: foraDaArea(lugar(17, 19 + 9 * k)), wall: 2 + Math.round(3 * k), ok: (q) => q.goal }) },
  alvo: { de: 1, faz: (n, k) => { const m = n > 7; return { desc: m ? 'Acerte o alvo que se mexe.' : 'Acerte o alvo.', ball: k > 0.4 ? lugar(15, 20) : pen, lv: -1, alvos: [[m ? 0 : pick([-2.9, -1.6, 1.6, 2.9]), rand(0.7, 1.9), 0.5 - 0.14 * k, m ? 2.3 : 0, 4.4 - 1.4 * k]], ok: (q) => q.target }; } },
  tipo: { de: 2, faz: () => { const t = pick(['forte', 'curva', 'rasteiro', 'folha', 'cavadinha']); return { desc: `Faça um gol de ${SHOTS[t].name.toLowerCase()}.`, tipo: t, ball: pen, ok: (q) => q.goal && q.type === t }; } },
  canto: { de: 3, faz: () => ({ desc: 'Faça um gol rasteiro no canto.', ball: pen, ok: (q) => q.goal && q.y < 0.85 && Math.abs(q.x) > 2 }) },
  gaveta: { de: 4, faz: () => ({ desc: 'Sem goleiro. Coloque a bola no ângulo.', ball: pen, lv: -1, ok: (q) => q.goal && q.gaveta }) },
  ferro: { de: 4, faz: (n, k) => ({ desc: 'Acerte o travessão. Gol não vale.', ball: lugar(15, 18 + 9 * k), lv: -1, barra: true, bal: k > 0.25 ? { amp: 0.2 + 0.3 * k, per: 2.3 } : null, ok: (q) => q.barra }) },
  curva: { de: 6, faz: (n, k) => ({ desc: 'Faça um gol com mais de 70 cm de curva.', ball: foraDaArea(lugar(18, 20 + 5 * k)), wall: 3, ok: (q) => q.goal && q.bend >= 0.7 }) },
  pressa: { de: 6, faz: (n, k) => { const t = Math.round(5 - 1.6 * k); return { desc: `Faça um gol. Você tem ${t} segundos para bater.`, ball: k > 0.3 ? lugar(13, 18) : pen, tempo: t, ok: (q) => q.goal }; } },
  bamba: { de: 7, faz: (n, k) => ({ desc: 'A mira balança. Faça um gol.', ball: k > 0.3 ? lugar(15, 20) : pen, bal: { amp: 0.4 + 0.3 * k, per: 2.4 - 0.5 * k }, ok: (q) => q.goal }) },
  vento: { de: 8, faz: (n, k) => ({ desc: 'Vento forte. Faça um gol de falta.', ball: lugar(18, 22 + 4 * k, 0.25), wall: 3, wind: pick([-1, 1]) * (6 + 5 * k), ok: (q) => q.goal }) },
  cego: { de: 9, faz: () => ({ desc: 'Sem linha de mira. Faça um gol.', ball: lugar(13, 19), cego: true, ok: (q) => q.goal }) },
  cima: { de: 11, faz: (n, k) => ({ desc: 'Faça um gol por cima da barreira.', ball: lugar(19, 22 + 3 * k), wall: 4 + Math.round(2 * k), ok: (q) => q.goal && q.over }) },
  longe: { de: 13, faz: (n, k) => ({ desc: 'De longe! Faça um gol.', ball: lugar(28, 30 + 5 * k, 0.2), wall: 2, ok: (q) => q.goal }) },
};
const CHEFES = ['iara', 'beto', 'valdir', 'polvo', 'aurea'];
export function rodada(n, antes = '') {
  const k = clamp((n - 1) / 29);
  if (n % CHEFE === 0) { const i = n / CHEFE - 1, id = CHEFES[Math.min(i, CHEFES.length - 1)], nome = KEEPERS.find((q) => q.id === id).name; return { fam: 'chefe', chefe: nome, desc: `Chefe: ${nome}. Faça 2 gols.`, spots: i % 2 ? [foraDaArea(lugar(18, 20)), lugar(20, 22 + 3 * k)] : [pen, pen], wall: i % 2 ? 4 : 0, k: id, lv: Math.min(3, i + 1), need: 2, ok: (q) => q.goal }; }
  const L = Object.keys(FAM).filter((f) => FAM[f].de <= n && f !== antes), fam = pick(L); return { need: 1, lv: nivel(n), k: pick(KEEPERS).id, ...FAM[fam].faz(n, k), fam };
}
// vantagens oferecidas depois do chefe. `por` é quantas rodadas dura
export const VANTAGENS = {
  vida: { nome: 'Vida extra', desc: 'Mais uma vida agora.', pode: (s) => s.lives < MAXV, ja: (s) => { s.lives++; } },
  cansado: { nome: 'Goleiro cansado', desc: 'Goleiro um nível abaixo por 5 rodadas.', por: 5 },
  barreira: { nome: 'Barreira menor', desc: 'Dois a menos na barreira por 5 rodadas.', por: 5 },
  chance: { nome: 'Segunda chance', desc: 'O próximo erro não tira vida.', por: 99, pode: (s) => !s.van.chance },
  dobro: { nome: 'Moedas em dobro', desc: 'Dobro de moedas por 5 rodadas.', por: 5 },
  calma: { nome: 'Pé firme', desc: 'Sem vento e sem mira balançando por 5 rodadas.', por: 5 },
  atalho: { nome: 'Atalho', desc: 'Pula 2 rodadas.', ja: (s) => { s.stage += 2; } },
};
export function sorteia(s) { const L = Object.keys(VANTAGENS).filter((v) => !VANTAGENS[v].pode || VANTAGENS[v].pode(s)), o = []; if (s.lives < 2) o.push(...L.splice(L.indexOf('vida'), 1)); while (o.length < 3) o.push(...L.splice((Math.random() * L.length) | 0, 1)); return o; }
export const aplica = (s, v) => { const x = VANTAGENS[v]; if (x.ja) x.ja(s); else s.van[v] = x.por; };
export const sobrevive = {
  s() { return store.s.sobre || { rec: 0, pts: 0, n: 0 }; },
  fim(s) { const t = (store.s.sobre = this.s()), feitas = s.stage - 1, novo = feitas > t.rec; t.rec = Math.max(t.rec, feitas); t.pts = Math.max(t.pts, s.points); t.n++; return novo; },
};
