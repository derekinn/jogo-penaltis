// Ranking entre amigos: turmas por link. O servidor junta os resultados do desafio do dia e os recordes de quem está na mesma turma.
// Cada atualização manda os últimos oito dias, então resultado feito sem internet sobe sozinho na vez seguinte.
import { meuTime } from './clubes.js';
import { nuvem } from './nuvem.js';
import { store } from './store.js';
import { dia, somaDias, semana } from './dia.js';
import { gols } from './amigo.js';
import { embaixada } from './emba.js';

const KEY = 'na-gaveta-turmas', LETRAS = '[2-9A-HJ-NP-Z]';
export const MAX = 3;
// recordes que vão para a tabela. O das embaixadinhas passa por s() porque o da versão antiga não vale
export const RECS = ['trave', 'sobre', 'gol', 'jog', 'emba'], meu = (r) => (r === 'emba' ? embaixada.s() : store.s[r])?.rec || 0;
export const segunda = (d) => somaDias(d, -((semana(d) + 6) % 7));
const vale = (t) => t && typeof t.codigo === 'string' && typeof t.nome === 'string' && Array.isArray(t.membros);

export const turma = {
  lista: [], falhou: false, ult: 0, passou: [], mudou: () => {},
  iniciar() {
    if (!nuvem.ligada) return; try { this.lista = JSON.parse(localStorage.getItem(KEY) || '[]').filter(vale); } catch { this.lista = []; }
    addEventListener('online', () => this.atualiza()); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - this.ult > 30000) this.atualiza(); }); this.atualiza();
  },
  guardar() { try { localStorage.setItem(KEY, JSON.stringify(this.lista)); } catch { /* só nesta visita */ } },
  ap() { nuvem.guardar(); return nuvem.d.ap; },
  eu() { const e = store.s.equip; return { p_nome: e.name, p_cor: meuTime(e).a, p_aparelho: this.ap() }; },
  arruma(t) { const c = String(t).toUpperCase().replace(/^.*#T=/, '').replace(/[^A-Z0-9]/g, ''); return new RegExp(`^${LETRAS}{8}$`).test(c) ? c : ''; },
  mostra: (c) => c.slice(0, 4) + '-' + c.slice(4),
  doLink() { const m = new RegExp(`[#&]t=(${LETRAS}{8})(?![A-Z0-9])`, 'i').exec(location.hash); return m ? m[1].toUpperCase() : ''; },
  link: (c) => 'https://golnagaveta.vercel.app/#t=' + c,
  async rpc(f, b) { const r = await nuvem.chama('turma_' + f, b); if (r.erro) throw new Error(r.erro); return r; },

  // manda o que é meu e recebe as tabelas. Sem turma, não conversa com o servidor
  atualiza() {
    if (!nuvem.ligada || !this.lista.length) return Promise.resolve(); if (this.indo) return (this.outra ||= this.indo.then(() => { this.outra = null; return this.atualiza(); })); this.ult = Date.now();
    return (this.indo = (async () => {
      try {
        const h = dia.hoje(), r = await this.rpc('sobe', { ...this.eu(), p_dias: dia.s().hist.filter((x) => x.d >= somaDias(h, -7) && x.d <= h).map((x) => ({ d: x.d, l: x.l, p: Math.min(6000, x.p) })), ...Object.fromEntries(RECS.map((r) => ['p_' + r, meu(r)])) });
        const era = this.lista; this.lista = r.lista.filter(vale); this.passou = this.quemPassou(era); this.falhou = false; this.guardar();
      } catch { this.falhou = true; } finally { this.indo = null; } this.mudou();
    })());
  },
  // quem estava atrás de mim hoje e agora está na frente
  quemPassou(era) { const o = []; for (const t of this.lista) { const a = era.find((x) => x.codigo === t.codigo), eu = t.membros.find((m) => m.eu); if (!a || a.hoje !== t.hoje || !a.membros.find((m) => m.eu)?.dia || !eu?.dia) continue; for (const m of t.membros) if (!m.eu && m.dia && this.nota(m, 'dia') > this.nota(eu, 'dia') && !(this.nota(a.membros.find((x) => x.id === m.id) || {}, 'dia') > this.nota(eu, 'dia'))) o.push({ nome: m.nome, turma: t.nome }); } return o; },
  nota(m, q) { return q === 'dia' ? (m.dia ? gols(m.dia.l) * 1e5 + m.dia.p : -1) : q === 'sem' ? (m.sem ? m.sem.g * 1e6 + m.sem.p : -1) : m[q] || -1; },
  // do melhor para o pior. O que acabei de fazer aparece antes de o servidor responder, e tabela de ontem não passa por de hoje
  tabela(t, q) {
    const h = dia.hoje(), f = dia.feito(h), velha = t.hoje !== h, outra = segunda(t.hoje) !== segunda(h);
    return t.membros.map((m) => {
      const x = { ...m, dia: velha ? null : m.dia, sem: outra ? null : m.sem };
      if (m.eu) { for (const r of RECS) x[r] = Math.max(m[r] || 0, meu(r)); if (f && !x.dia) { x.dia = { l: f.l, p: f.p }; const s = x.sem || { g: 0, p: 0, n: 0 }; x.sem = { g: s.g + gols(f.l), p: s.p + f.p, n: s.n + 1 }; } } return x;
    }).sort((a, b) => this.nota(b, q) - this.nota(a, q));
  },
  lugar(t, q) { const l = this.tabela(t, q), i = l.findIndex((m) => m.eu); return i < 0 || this.nota(l[i], q) < 0 ? 0 : i + 1; },

  poe(t) { this.lista = [...this.lista.filter((x) => x.codigo !== t.codigo), t].slice(-MAX); this.guardar(); return this.atualiza(); },
  async criar(nome) { const t = await this.rpc('criar', { p_turma: nome, ...this.eu() }); await this.poe(t); return t; },
  espiar(c) { return this.rpc('espiar', { p_codigo: c, p_aparelho: this.ap() }); },
  async entrar(c) { const t = await this.rpc('entrar', { p_codigo: c, ...this.eu() }); await this.poe(t); return t; },
  async sair(c) { await this.rpc('sair', { p_codigo: c, p_id: null, p_aparelho: this.ap() }); this.lista = this.lista.filter((t) => t.codigo !== c); this.guardar(); },
  async tirar(c, id) { await this.rpc('sair', { p_codigo: c, p_id: id, p_aparelho: this.ap() }); await this.atualiza(); },
  // junto com "apagar da nuvem"
  esquece() { if (!this.lista.length) return; this.rpc('sair', { p_codigo: null, p_id: null, p_aparelho: this.ap() }).catch(() => {}); this.lista = []; this.guardar(); },
};
