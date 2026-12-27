// Desafio entre amigos por link: cinco cobranças iguais para todos, contra o mesmo goleiro. O resultado vai para o Supabase; sem internet, espera aqui e sobe depois.
import { nuvem } from './nuvem.js';
import { mulberry } from './util.js';
import { foraDaArea } from './physics.js';
import { meuVisual } from './visual.js';

const KEY = 'na-gaveta-amigos', GOLEIROS = ['tiao', 'beto', 'valdir', 'aurea'];
export const N = 5;
export const gols = (l) => l.split('1').length - 1;
// positivo se `a` ficou na frente de `b`: gols e, no empate, pontos
export const compara = (a, b) => gols(a.lances) - gols(b.lances) || a.pts - b.pts;
export const goleiroDe = (nivel) => GOLEIROS[nivel] || GOLEIROS[0];
export const faltas = (semente) => { const r = mulberry(semente); return Array.from({ length: N }, (_, i) => { const d = 17.5 + i * 2 + r() * 2, a = (r() - 0.5) * 0.8; return foraDaArea({ x: Math.sin(a) * d, z: Math.cos(a) * d, n: 3 + ((r() * 3) | 0) }); }); };

export const amigo = {
  d: { meus: [], pend: [], meio: null }, lista: [], indo: new Map(), de: {}, mudou: () => {}, respondido: () => {},
  iniciar() {
    if (!nuvem.ligada) return; try { Object.assign(this.d, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* só nesta visita */ }
    addEventListener('online', () => this.reenvia()); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - (this.ult || 0) > 20000) { this.reenvia(); this.novas(); } }); this.reenvia(); this.novas();
  },
  guardar() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* idem */ } },
  ap() { nuvem.guardar(); return nuvem.d.ap; },
  doLink() { const m = /[#&]d=([2-9A-HJ-NP-Z]{8})(?![A-Z0-9])/i.exec(location.hash); return m ? m[1].toUpperCase() : ''; },
  link: (c) => 'https://golnagaveta.vercel.app/#d=' + c,
  async ler(codigos) { const r = await nuvem.chama('desafio_ler', { p_codigos: codigos, p_aparelho: this.ap() }); if (r.erro) throw new Error(r.erro); return r.lista; },
  async abrir(c) { const [d] = await this.ler([c]); if (!d) throw new Error('nao_achei'); return d; },

  // ───── jogo ─────
  // quem responde e fecha o jogo no meio continua de onde parou: não dá para recomeçar até sair bom
  meio(c) { const m = this.d.meio; return m && m.c === c ? m : null; },
  anota(s) { if (!s.am.d) return; this.d.meio = { c: s.am.d.codigo, d: s.am.d, lances: s.eu, pts: s.points }; this.guardar(); },
  terminou(s, nome, cor) {
    const a = s.am, b = { p_nome: nome, p_cor: cor, p_lances: s.eu, p_pts: Math.min(6000, Math.round(s.points)), p_aparelho: this.ap() };
    const it = { id: Date.now() + '' + Math.random(), f: a.d ? 'responder' : 'criar', b: a.d ? { ...b, p_codigo: a.d.codigo } : { ...b, p_modo: a.modo, p_nivel: a.nivel, p_semente: a.semente, p_visual: meuVisual() }, ...(a.para && { para: a.para, nome: a.nomePara }) }; this.d.pend.push(it); if (a.d) this.d.meio = null; this.guardar(); s.item = it; return this.envia(it);
  },
  envia(it) {
    if (this.indo.has(it.id)) return this.indo.get(it.id);
    const p = (async () => {
      const r = await nuvem.chama('desafio_' + it.f, it.b); if (r.erro && !['invalido', 'nao_achei'].includes(r.erro)) throw new Error(r.erro);
      // vai direto para um amigo. Se um dos passos cair, o reenvio acha o mesmo desafio e não repete
      if (it.para && !r.erro) { const m = await nuvem.chama('amizade_desafia', { p_codigo: nuvem.d.codigo, p_desafio: r.codigo, p_apelido: it.para, p_aparelho: this.ap() }); if (m.erro === 'devagar') throw new Error(m.erro); r.foi = !m.erro; }
      this.d.pend = this.d.pend.filter((x) => x.id !== it.id); if (!r.erro && it.f === 'criar') { this.d.meus = [{ c: r.codigo, visto: 0, ...(r.foi && { para: it.nome }) }, ...this.d.meus.filter((m) => m.c !== r.codigo)].slice(0, 12); this.lista = [r, ...this.lista]; } this.guardar(); if (it.f === 'responder') this.respondido(); if (r.erro) throw new Error(r.erro); return r;
    })().finally(() => this.indo.delete(it.id)); this.indo.set(it.id, p); return p;
  },
  reenvia() { for (const it of this.d.pend) this.envia(it).then(() => this.mudou()).catch(() => {}); },

  // ───── os que eu criei ─────
  async novas() {
    if (!nuvem.ligada || !this.d.meus.length) return; this.ult = Date.now(); const pedi = this.d.meus.map((m) => m.c);
    try { const l = await this.ler(pedi), tem = new Set(l.map((d) => d.codigo)); this.lista = [...this.lista.filter((d) => !pedi.includes(d.codigo)), ...l].filter((d) => this.d.meus.some((m) => m.c === d.codigo)).sort((a, b) => (a.criado < b.criado ? 1 : -1)); if (this.d.meus.some((m) => pedi.includes(m.c) && !tem.has(m.c))) { this.d.meus = this.d.meus.filter((m) => !pedi.includes(m.c) || tem.has(m.c)); this.guardar(); } this.falhou = false; } catch { this.falhou = true; }
    this.mudou();
  },
  novos() { return this.lista.reduce((n, d) => n + Math.max(0, d.total - (this.d.meus.find((m) => m.c === d.codigo)?.visto ?? d.total)), 0); },
  vistos() { for (const m of this.d.meus) { const d = this.lista.find((x) => x.codigo === m.c); if (d) m.visto = d.total; } this.guardar(); },
  async apagar(c) { const r = await nuvem.chama('desafio_apagar', { p_codigo: c, p_aparelho: this.ap() }); if (r.erro) throw new Error(r.erro); this.d.meus = this.d.meus.filter((m) => m.c !== c); this.lista = this.lista.filter((d) => d.codigo !== c); this.guardar(); },
  // junto com "apagar da nuvem"
  esquece() { for (const m of [...this.d.meus]) this.apagar(m.c).catch(() => {}); this.d.pend = []; this.d.meio = null; this.guardar(); },
};
