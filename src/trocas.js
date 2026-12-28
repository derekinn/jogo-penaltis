// Troca de figurinhas com amigos. O álbum fica no progresso; aqui vai só um espelho para o amigo ver as repetidas. As regras ficam no banco (supabase/migrations/20261229120000_troca_de_figurinhas.sql).
// A troca aceita é aplicada em cada aparelho uma vez só: os números já aplicados ficam em store.s.alb.t.
import { nuvem } from './nuvem.js';
import { gente } from './gente.js';
import { album } from './album.js';

const vale = (r) => r && Array.isArray(r.trocas) && r.amigos && typeof r.amigos === 'object';
export const trocas = {
  d: { trocas: [], amigos: {} }, ult: 0, falhou: false, novas: [], mudou: () => {},
  pode() { return nuvem.ligada && !!gente.d.apelido && !!nuvem.d.codigo && !nuvem.d.saiu; },
  iniciar() { if (!nuvem.ligada) return; setTimeout(() => this.sobe(), 2500); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - this.ult > 60000) this.sobe(); }); },
  async rpc(f, b) { const de = nuvem.d.codigo, r = await nuvem.chama('album_' + f, { p_codigo: de, ...b }); if (de === nuvem.d.codigo && vale(r)) this.recebe(r); if (r.erro) throw new Error(r.erro); return r; },
  // manda o álbum e recebe os pedidos e os álbuns dos amigos
  sobe() {
    if (!this.pode()) { this.d = { trocas: [], amigos: {} }; return Promise.resolve(); } if (this.indo) return this.indo; this.ult = Date.now();
    return (this.indo = this.rpc('sobe', { p_q: album.s().c }).then(() => { this.falhou = false; }, () => { this.falhou = true; }).finally(() => { this.indo = null; this.mudou(); if (this.suja) { this.suja = false; this.sobe(); } }));
  },
  recebe(r) {
    this.d = r; const ja = album.s().t, L = r.trocas.filter((t) => t.feita && !ja.includes(t.id)); if (!L.length) return;
    const a = album.muda(), ev = []; for (const t of L) { if (album.sobra(t.dou)) album.poe(t.dou, -1); const nova = !album.tem(t.recebo); album.poe(t.recebo, 1); a.t.push(t.id); this.novas.push({ ...t, nova }); } a.t = a.t.slice(-200); this.fechou = album.confere(); void ev; this.suja = true;
  },
  chegaram() { return this.d.trocas.filter((t) => !t.feita && !t.eu); }, mandei() { return this.d.trocas.filter((t) => !t.feita && t.eu); },
  // repetidas já prometidas: { figurinha: quantas }
  guarda() { const g = {}; for (const t of this.mandei()) g[t.dou] = (g[t.dou] || 0) + 1; return g; },
  livre(n, g = this.guarda()) { return album.sobra(n) - (g[n] || 0); },
  // amigos com a figurinha n repetida
  quemTem(n) { return gente.amigos().filter((x) => +this.d.amigos[x.apelido]?.[n] > 1); },
  // o que posso dar a um amigo: primeiro o que falta no álbum dele
  oferta(a) { const q = this.d.amigos[a] || '', g = this.guarda(); return [...Array(300).keys()].filter((n) => this.livre(n, g) > 0).map((n) => ({ n, falta: !+(q[n] || 0) })).sort((x, y) => y.falta - x.falta); },
  propoe(a, dou, quero) { return this.rpc('propoe', { p_apelido: a, p_dou: dou, p_quero: quero }); },
  async responde(id, sim) { try { await this.rpc('responde', { p_id: id, p_sim: sim }); } finally { if (this.suja) { this.suja = false; this.sobe(); } } },
};
