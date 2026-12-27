// Amigos por apelido e conta com senha opcional. O apelido e os amigos ficam presos ao progresso da nuvem: quem entra na conta em outro aparelho leva tudo.
import { nuvem } from './nuvem.js';
import { store } from './store.js';
import { amigo } from './amigo.js';
import { RECS, meu } from './turma.js';
import { meuTime, clubePor } from './clubes.js';
import { evolucao } from './evolucao.js';
import { carreira } from './carreira.js';
import { dia, somaDias } from './dia.js';
import { meuVisual } from './visual.js';

const KEY = 'na-gaveta-conta', RITMO = 60000, vazio = () => ({ apelido: '', senha: false, de: '', lista: null });
const vale = (r) => r && typeof r.hoje === 'string' && r.eu && ['membros', 'chegaram', 'mandei', 'bloqueei', 'desafios'].every((k) => Array.isArray(r[k]));
export const arroba = (t) => String(t).trim().toLowerCase().replace(/^.*[#&]a=/, '').replace(/^@/, '');
export const serve = (a) => /^[a-z0-9_]{3,15}$/.test(a);

export const gente = {
  d: vazio(), falhou: false, ult: 0, avisos: [], mudou: () => {}, livre: () => true,
  iniciar() {
    if (!nuvem.ligada) return; try { Object.assign(this.d, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* só nesta visita */ } if (!vale(this.d.lista)) this.d.lista = null;
    amigo.respondido = () => this.atualiza(); addEventListener('online', () => this.atualiza());
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - this.ult > 20000) this.atualiza(); }); setInterval(() => { if (!document.hidden && this.livre() && Date.now() - this.ult > RITMO - 5000) this.atualiza(); }, RITMO); this.confere(); if (this.d.apelido) this.atualiza();
  },
  guardar() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* idem */ } },
  // o progresso da nuvem mudou de chave: descobre se esta tem apelido
  confere() { if (!nuvem.ligada || nuvem.d.saiu || nuvem.d.codigo === this.d.de) return; this.d = { ...vazio(), de: nuvem.d.codigo }; this.guardar(); this.mudou(); if (this.d.de) this.atualiza(true); },
  esquece() { this.d = vazio(); this.guardar(); },
  link: (a) => 'https://golnagaveta.vercel.app/#a=' + a,
  doLink() { const m = /[#&]a=@?([a-z0-9_]{3,15})(?![a-z0-9_])/i.exec(location.hash); return m ? m[1].toLowerCase() : ''; },
  async rpc(f, b) { const r = await nuvem.chama(f, b); if (r.erro) throw new Error(r.erro); return r; },
  com(b) { nuvem.guardar(); return { p_codigo: nuvem.d.codigo, ...b, p_aparelho: nuvem.d.ap }; },
  resumo() {
    const c = carreira.c, T = c && carreira.totais(c); return { nv: store.level().l, clube: meuTime(store.s.equip).name, bat: evolucao.geral('b'), def: evolucao.geral('g'), gols: store.s.st.goals, copas: store.s.st.cups, ...Object.fromEntries(RECS.map((r) => [r, meu(r)])),
      ...(c && { carr: { clube: clubePor(c.clube)?.name || '', ano: c.ano, t: T.t, g: T.g, q: c.q } }) };
  },

  // manda como estou e recebe tudo. Quem não tem apelido só pergunta uma vez por progresso
  atualiza(pergunta) {
    if (!nuvem.ligada || !nuvem.d.codigo || nuvem.d.saiu || (!this.d.apelido && !pergunta)) return Promise.resolve(); if (this.indo) return this.indo; this.ult = Date.now(); const de = nuvem.d.codigo;
    return (this.indo = (async () => {
      try {
        const h = dia.hoje(), e = store.s.equip, r = await nuvem.chama('amizade_sobe', this.com({ p_nome: e.name, p_cor: meuTime(e).a, p_resumo: this.resumo(), p_visual: meuVisual(), p_dias: dia.s().hist.filter((x) => x.d >= somaDias(h, -7) && x.d <= h).slice(0, 8).map((x) => ({ d: x.d, l: x.l, p: Math.min(6000, x.p) })) }));
        if (nuvem.d.codigo !== de) return; if (r.erro === 'sem_apelido') { this.d = { ...vazio(), de }; this.guardar(); } else if (r.erro) throw new Error(r.erro); else this.recebe(r); this.falhou = false;
      } catch (x) { this.falhou = true; if (x.message === 'saiu') nuvem.sincronizar(); } finally { this.indo = null; } this.mudou();
    })());
  },
  recebe(r) {
    if (!vale(r)) return; const era = this.d.lista, q = (x) => x.apelido; this.d.apelido = r.eu.apelido; this.d.senha = !!r.eu.senha; this.d.lista = r; this.guardar(); if (!era) return;
    for (const x of r.chegaram) if (!era.chegaram.some((y) => q(y) === q(x))) this.avisos.push(['quer ser seu amigo', x]);
    for (const x of r.membros) if (!x.eu && era.mandei.some((y) => q(y) === q(x))) this.avisos.push(['aceitou o seu pedido', x]);
    for (const x of r.desafios) if (!era.desafios.some((y) => y.codigo === x.codigo)) this.avisos.push(['desafiou você', x]);
  },
  // no formato das tabelas da turma
  tabela() { const l = this.d.lista; return l && { hoje: l.hoje, campeao: l.campeao, membros: l.membros.map((m) => ({ ...m.r, ...m, id: m.apelido })) }; },
  amigos() { return (this.d.lista?.membros || []).filter((m) => !m.eu); },
  amigo(a) { return this.amigos().find((m) => m.apelido === a); },
  novos() { const l = this.d.lista; return l ? l.chegaram.length + l.desafios.length : 0; },

  // ───── amizade: cada pedido devolve a lista nova ─────
  async muda(f, b) { const r = await this.rpc('amizade_' + f, this.com(b)); this.recebe(r); this.mudou(); return r; },
  async busca(t) { return (await this.rpc('amizade_busca', { p_codigo: nuvem.d.codigo, p_texto: arroba(t) })).lista; },
  pede(a) { return this.muda('pede', { p_apelido: a }); }, responde(a, sim) { return this.muda('responde', { p_apelido: a, p_sim: sim }); },
  tira(a, como) { return this.muda('tira', { p_apelido: a, p_como: como }); }, dispensa(c) { return this.muda('dispensa', { p_desafio: c }); },
  async visual(a) { return (await this.rpc('amizade_perfil', { p_codigo: nuvem.d.codigo, p_apelido: a })).visual; },

  // ───── conta ─────
  async apelida(a) { await nuvem.garante(); const e = store.s.equip, r = await this.rpc('conta_apelido', { p_codigo: nuvem.d.codigo, p_apelido: a, p_nome: e.name, p_cor: meuTime(e).a }); this.d.de = nuvem.d.codigo; this.d.apelido = r.apelido; this.d.senha = r.senha; this.guardar(); await this.atualiza(); },
  // trocar uma senha que já existia muda a chave deste aparelho e tira os outros da conta
  async cria(s) { const r = await this.rpc('conta_senha', { p_codigo: nuvem.d.codigo, p_senha: s }); if (r.codigo) nuvem.trocaChave(r.codigo); this.d.de = nuvem.d.codigo; this.d.senha = true; this.guardar(); this.mudou(); },
  async entra(a, s) { const r = await this.rpc('conta_entrar', { p_apelido: a, p_senha: s }); return { codigo: r.codigo, rev: r.rev, dados: store.limpo(r.dados), apelido: r.apelido }; },
  assume(r) { this.d = { ...vazio(), apelido: r.apelido, senha: true, de: r.codigo }; this.guardar(); this.atualiza(); },
  larga(codigo) { if (codigo) this.rpc('conta_sair', { p_codigo: codigo }).catch(() => {}); },
  solta(codigo) { this.rpc('conta_apagar', { p_codigo: codigo }).catch(() => {}); },
};
