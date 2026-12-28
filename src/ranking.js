// Ranking geral da semana: a soma dos pontos do desafio do dia, de segunda a domingo, em quatro divisões. As regras e o fechamento ficam no banco (supabase/migrations/20261228130000_ranking_da_semana.sql).
// Só entra quem pede. store.s.rank: on, está dentro; pago, a última semana já premiada; max, a divisão mais alta a que chegou.
import { nuvem } from './nuvem.js';
import { store } from './store.js';
import { meuTime } from './clubes.js';
import { dia } from './dia.js';
import { segunda } from './turma.js';

const KEY = 'na-gaveta-ranking', vale = (r) => r && Array.isArray(r.lista) && Array.isArray(r.gente) && r.divisao >= 0 && r.divisao < 4;
export const DIVISOES = ['Bronze', 'Prata', 'Ouro', 'Craque'], CORES = ['#b0703a', '#8f9bb0', '#e0a100', '#6a2fd0'], BASE = [150, 250, 400, 700], DIAS_SOBE = 3;
// moedas de segunda-feira: os três primeiros ganham mais, e quem jogou pelo menos um dia leva a base da divisão
export const premioRank = (div, pos) => Math.round(BASE[div] * ([0, 3, 2, 1.5][pos] || 1));
// quantos sobem e quantos caem numa divisão com n pessoas
export const sobem = (div, n) => (div < 3 ? Math.ceil(n / 3) : 0), caem = (div, n) => (div > 0 ? Math.floor(n / 3) : 0);

export const ranking = {
  r: null, falhou: '', ult: 0, fim: null, mudou: () => {},
  s() { return store.s.rank || {}; },
  iniciar() {
    if (!nuvem.ligada) return; try { const g = JSON.parse(localStorage.getItem(KEY) || 'null'); if (g && g.de === nuvem.d.codigo && vale(g.r)) this.r = g.r; } catch { /* só nesta visita */ }
    addEventListener('online', () => this.atualiza()); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - this.ult > 60000) this.atualiza(); }); this.atualiza();
  },
  // a tabela guardada só serve na semana em que chegou
  tabela() { return this.s().on && this.r && segunda(this.r.hoje) === segunda(dia.hoje()) ? this.r : null; },
  dias() { const h = dia.hoje(), s = segunda(h); return dia.s().hist.filter((x) => x.d >= s && x.d <= h).slice(0, 7).map((x) => ({ d: x.d, l: x.l, p: Math.min(9999, x.p) })); },
  async pede(div, entrar) {
    const e = store.s.equip, de = nuvem.d.codigo, r = await nuvem.chama('ranking_sobe', { p_codigo: de, p_nome: e.name, p_cor: meuTime(e).a, p_dias: this.dias(), p_div: div, p_entrar: !!entrar });
    if (nuvem.d.codigo !== de) return null; if (r.erro) throw new Error(r.erro); if (!vale(r)) throw new Error('rede'); return r;
  },
  recebe(r) {
    const S = (store.s.rank ||= {}), f = r.fim; S.on = 1; S.max = Math.max(S.max || 0, r.divisao); if (r.ver === r.divisao) { this.r = r; try { localStorage.setItem(KEY, JSON.stringify({ de: nuvem.d.codigo, r })); } catch { /* idem */ } }
    if (f && f.semana > (S.pago || '')) { S.pago = f.semana; const c = premioRank(f.divisao, f.pos); this.fim = { ...f, c, ev: store.add(c, c * 0.5) }; } store.save();
  },
  async entra() { await nuvem.garante(); const r = await this.pede(null, true); if (r) { this.recebe(r); this.falhou = ''; } },
  atualiza() {
    if (!nuvem.ligada || !this.s().on || !nuvem.d.codigo || nuvem.d.saiu) return Promise.resolve(); if (this.indo) return this.indo; this.ult = Date.now();
    return (this.indo = (async () => { try { const r = await this.pede(null); if (r) this.recebe(r); this.falhou = ''; } catch (e) { this.falhou = e.message; if (e.message === 'fora') { store.s.rank.on = 0; this.r = null; store.save(); } } finally { this.indo = null; } this.mudou(); })());
  },
  async sai() { const r = await nuvem.chama('ranking_sair', { p_codigo: nuvem.d.codigo }); if (r.erro) throw new Error(r.erro); store.s.rank.on = 0; this.r = null; store.save(); try { localStorage.removeItem(KEY); } catch { /* idem */ } },
};
