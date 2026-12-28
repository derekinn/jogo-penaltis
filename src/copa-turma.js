// Copa da turma: mata-mata entre quem está na mesma turma. Cada fase são cinco cobranças iguais para os dois, uma tentativa só. O sorteio, o prazo e quem passa ficam no banco (supabase/migrations/20261229130000_copa_da_turma.sql).
import { nuvem } from './nuvem.js';
import { turma } from './turma.js';
import { store } from './store.js';
import { mulberry } from './util.js';
import { foraDaArea } from './physics.js';
import { KEEPERS, SHOP, TEAMS } from './data.js';
import { N } from './amigo.js';
import { album } from './album.js';

const KEY = 'na-gaveta-copa-turma', vale = (r) => r && (r.copa === null || (r.copa && Array.isArray(r.copa.jogos) && Array.isArray(r.copa.gente)));
export const nomeFase = (f, n) => ['Final', 'Semifinal', 'Quartas de final', 'Oitavas de final'][n - f] || `Fase ${f}`;
// a fase sai da semente da copa: os dois lados recebem exatamente as mesmas cobranças. O goleiro melhora até a final
export function faseCopa(c, f = c.fase) {
  const r = mulberry((c.semente ^ Math.imul(f, 40503)) >>> 0), falta = c.fases - f; r(); let lado = r() < 0.5 ? -1 : 1; const pen = [0, 3], de = 18, ate = 25;
  const spots = Array.from({ length: N }, (_, i) => { if (pen.includes(i)) return { x: 0, z: 11, n: 0, w: 0 }; const m = de + (ate - de) * (i + r()) / N, a = lado * (0.06 + r() * 0.34); lado = -lado; return foraDaArea({ x: Math.round(Math.sin(a) * m * 10) / 10, z: Math.round(Math.cos(a) * m * 10) / 10, n: 3 + ((r() * 3) | 0), w: 0 }); });
  return { nome: nomeFase(f, c.fases), nivel: falta === 0 ? 2 : 1, spots, keeper: KEEPERS[(r() * KEEPERS.length) | 0].id, team: TEAMS[(r() * TEAMS.length) | 0], env: { time: falta === 0 ? 'noite' : falta === 1 ? 'poente' : 'dia', weather: 'limpo', stadium: SHOP.stadium[(r() * SHOP.stadium.length) | 0].id } };
}
// moedas e pacotinhos de quem jogou a copa, pela fase em que parou. Copa maior paga mais
export const premioCopa = (c, lugar) => (lugar === 1 ? { c: 250 * c.fases, p: Math.min(3, c.fases) } : lugar === 2 ? { c: 100 * c.fases, p: 1 } : { c: 60, p: 0 });

export const copaTurma = {
  d: { t: {}, meio: null, pend: [] }, falhou: {}, fins: [], mudou: () => {},
  iniciar() { if (!nuvem.ligada) return; try { Object.assign(this.d, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* só nesta visita */ } addEventListener('online', () => this.atualiza()); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - (this.ult || 0) > 60000) this.atualiza(); }); setTimeout(() => this.atualiza(), 1800); },
  guardar() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* idem */ } },
  copa(t) { return this.d.t[t] || null; },
  recebe(t, r) { if (!vale(r)) return; if (r.copa) this.d.t[t] = r.copa; else delete this.d.t[t]; this.guardar(); this.confereFim(t); },
  async faz(t, oque = 'ver') { const r = await nuvem.chama('copa_turma', { p_turma: t, p_faz: oque, p_aparelho: turma.ap() }); this.recebe(t, r); if (r.erro) throw new Error(r.erro); return this.copa(t); },
  // manda o que ficou esperando e olha as copas de todas as minhas turmas
  atualiza() {
    if (!nuvem.ligada || !turma.lista.length) return Promise.resolve(); if (this.indo) return this.indo; this.ult = Date.now(); const meus = new Set(turma.lista.map((t) => t.codigo)); for (const k of Object.keys(this.d.t)) if (!meus.has(k)) delete this.d.t[k];
    return (this.indo = (async () => { for (const x of [...this.d.pend]) await this.envia(x).catch(() => {}); await Promise.all([...meus].map((t) => this.faz(t).then(() => { this.falhou[t] = false; }, () => { this.falhou[t] = true; }))); })().finally(() => { this.indo = null; this.mudou(); }));
  },
  eu(c) { return c.gente.find((g) => g.eu)?.id; }, quem(c, id) { return c.gente.find((g) => g.id === id) || null; },
  espera(c) { return this.d.pend.find((x) => x.c === c.id && x.f === c.fase); },
  // o meu jogo desta fase, se ainda estou na copa
  jogo(c) { const eu = c.estado === 'jogo' && this.eu(c); return (eu && c.jogos.find((j) => j.f === c.fase && !j.ok && (j.a === eu || j.b === eu))) || null; },
  bati(c, j) { return (j.a === this.eu(c) ? j.ja : j.jb) || !!this.espera(c); },
  minhaVez(c) { const j = this.jogo(c); return !!j && !this.bati(c, j) && c.prazo * 1000 > Date.now(); },
  vezes() { return turma.lista.filter((t) => { const c = this.copa(t.codigo); return c && this.minhaVez(c); }).length; },
  // 1 campeão, 2 vice, 3 caiu antes, 0 não jogou
  lugar(c) { const eu = this.eu(c), f = c.jogos.find((j) => j.f === c.fases); return !eu ? 0 : f?.v === eu ? 1 : f && (f.a === eu || f.b === eu) ? 2 : 3; },
  // fechar o jogo no meio não dá outra chance
  meio(k) { const m = this.d.meio; return m && m.c === k.id && m.f === k.fase ? m : null; },
  anota(s) { const k = s.dd.ct; this.d.meio = { c: k.id, f: k.fase, l: s.eu, p: Math.round(s.points) }; this.guardar(); },
  termina(s) { const k = s.dd.ct, x = { t: k.t, c: k.id, f: k.fase, l: s.eu, p: Math.min(9999, Math.round(s.points)) }; this.d.meio = null; this.d.pend = [...this.d.pend.filter((y) => y.c !== x.c || y.f !== x.f), x]; this.guardar(); s.envio = this.envia(x); s.envio.catch(() => {}); return 40; },
  async envia(x) { const r = await nuvem.chama('copa_joga', { p_turma: x.t, p_copa: x.c, p_fase: x.f, p_lances: x.l, p_pts: x.p, p_aparelho: turma.ap() }); if (r.erro && !['passou', 'fora', 'invalido'].includes(r.erro)) throw new Error(r.erro); this.d.pend = this.d.pend.filter((y) => y.c !== x.c || y.f !== x.f); this.recebe(x.t, r); this.guardar(); return r; },
  // copa que acabou: paga uma vez só
  confereFim(t) {
    const c = this.copa(t); if (!c || c.estado !== 'fim' || !this.eu(c)) return; const L = Array.isArray(store.s.copT) ? store.s.copT : []; if (L.includes(c.id)) return; store.s.copT = [...L, c.id].slice(-40);
    const lugar = this.lugar(c), P = premioCopa(c, lugar), ev = store.add(P.c, P.c * 0.6); if (P.p) album.ganha(P.p); store.save(); this.fins.push({ t, copa: c, lugar, ...P, ev });
  },
};
