// Progresso na nuvem. Cada aparelho guarda uma chave secreta, `codigo`, que o jogo não mostra: para abrir em outro lugar, a pessoa entra com apelido e senha (gente.js). O aparelho continua sendo a fonte principal: sem internet, tudo segue valendo aqui e sobe depois.
import { store } from './store.js';

const URL_ = 'https://ztpovhedyrmrnqkjkxlu.supabase.co/rest/v1/rpc/', CHAVE = 'sb_publishable_-5Pemwjq5izteDcrxPuqVw_-FoU2XAK';   // chave pública: só alcança as funções públicas
export const URL_WS = URL_.replace(/^http(.*)\/rest.*$/, 'ws$1/realtime/v1/websocket') + `?apikey=${CHAVE}&vsn=1.0.0`;
const KEY = 'na-gaveta-nuvem', SITE = 'https://golnagaveta.vercel.app/';
const CALMA = 5000, ESPACO = 20000, ESPERAS = [15000, 60000, 300000];
const novoId = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');

export const nuvem = {
  ligada: location.origin + '/' === SITE || location.protocol === 'file:' || !!window.__nuvem,
  d: { codigo: '', rev: 0, base: '', ap: '', lixo: [], link: '', saiu: false }, estado: '', hora: 0, conflito: null, falhas: 0, ult: 0, vez: 0, aviso: '',
  livre: () => true, mudou: () => {}, trocou: () => {},   // ligados pela interface

  iniciar() {
    if (!this.ligada) return;
    try { Object.assign(this.d, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* sem armazenamento: só esta visita */ }
    if (!this.d.ap) { this.d.ap = novoId(); }
    store.aoGravar = () => this.agendar();
    addEventListener('online', () => { this.falhas = 0; this.sincronizar(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.despedida(); else if (Date.now() - this.ult > 30000) this.sincronizar(); });
    addEventListener('pagehide', () => this.despedida());
    this.sincronizar();
  },
  guardar() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* idem */ } },
  pendente() { return this.d.codigo ? store.marca() !== this.d.base : store.temProgresso(); },
  agendar(ms) { if (!this.ligada || this.conflito || (this.falhas && !ms)) return; if (!this.pendente() && !ms) return; const t = Date.now() + (ms ?? Math.max(CALMA, this.ult + ESPACO - Date.now())); if (this.quando > Date.now() && this.quando <= t) return;   // já há um envio marcado para antes
    clearTimeout(this.tm); this.quando = t; this.tm = setTimeout(() => this.sincronizar(), t - Date.now()); },

  rpc(nome, corpo, keepalive) { return this.chama('progresso_' + nome, corpo, keepalive); },
  async chama(funcao, corpo, keepalive = false) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
    try { const r = await fetch(URL_ + funcao, { method: 'POST', headers: { apikey: CHAVE, 'content-type': 'application/json' }, body: JSON.stringify(corpo), signal: c.signal, keepalive }); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); }
    finally { clearTimeout(t); }
  },
  // ao esconder ou fechar a página: manda o que falta sem esperar resposta. Se ela se perder, o servidor reconhece o mesmo aparelho.
  despedida() { store.flush(); if (!this.ligada || !this.d.codigo || this.conflito || this.fazendo || !this.livre() || !this.pendente()) return; const m = store.marca(), vez = this.vez; this.rpc('salvar', { p_codigo: this.d.codigo, p_dados: store.pacote(), p_rev: this.d.rev, p_aparelho: this.d.ap }, true).then((r) => { if (r.rev && !r.erro && vez === this.vez) this.anotar(r.rev, m); }).catch(() => {}); },
  anotar(rev, base) { this.d.rev = rev; this.d.base = base; this.guardar(); this.certo(); },
  certo() { this.falhas = 0; this.hora = Date.now(); this.dizer('ok'); },
  dizer(e) { this.estado = e; this.mudou(); },
  falhou() { this.dizer(navigator.onLine === false ? 'offline' : 'falha'); clearTimeout(this.tm); this.quando = 0; this.tm = setTimeout(() => this.sincronizar(), ESPERAS[Math.min(this.falhas++, 2)]); },

  sincronizar() { return this.fazendo ||= this.passo().catch(() => this.falhou()).finally(() => { this.fazendo = null; if (this.d.lixo.length && !this.falhas) this.agendar(300); }); },
  async passo() {
    clearTimeout(this.tm); this.quando = 0; if (!this.ligada || this.conflito) return; if (!this.livre()) return this.agendar(CALMA);
    while (this.d.lixo.length) { const r = await this.rpc('apagar', { p_codigo: this.d.lixo[0] }); if (r.erro) throw new Error(r.erro); this.d.lixo.shift(); this.guardar(); }
    const m = store.marca(), eu = this.d.codigo, vez = this.vez;
    if (!eu) {
      if (this.d.saiu) return this.dizer('saiu'); if (!store.temProgresso() && !this.forca) return; this.ult = Date.now(); this.dizer('indo'); const r = await this.rpc('criar', { p_dados: store.pacote(), p_aparelho: this.d.ap }); if (r.erro) throw new Error(r.erro);
      if (vez !== this.vez) { this.d.lixo.push(r.codigo); return this.guardar(); }   // a pessoa trocou de código ou apagou tudo enquanto isso
      this.d.codigo = r.codigo; this.anotar(r.rev, m); if (!this.forca) this.aviso = this.trocado ? 'O progresso da nuvem foi apagado em outro aparelho. O daqui continua' : 'Progresso salvo na nuvem. Para jogar em outro aparelho, crie uma conta em Ajustes'; this.trocado = false; return this.mudou();
    }
    this.ult = Date.now(); this.dizer('indo'); const sobe = this.pendente();
    const r = await (sobe ? this.rpc('salvar', { p_codigo: eu, p_dados: store.pacote(), p_rev: this.d.rev, p_aparelho: this.d.ap }) : this.rpc('ler', { p_codigo: eu, p_rev: this.d.rev }));
    if (vez !== this.vez) return this.agendar();
    if (r.erro === 'nao_achei') { this.trocado = true; this.d.codigo = ''; this.d.rev = 0; this.d.base = ''; this.guardar(); this.dizer(''); return this.passo(); }
    if (r.erro === 'saiu') { this.d.codigo = ''; this.d.saiu = true; this.guardar(); return this.dizer('saiu'); }   // a senha mudou em outro aparelho: o progresso fica aqui até a pessoa entrar de novo
    if (r.erro === 'conflito') { this.conflito = { codigo: eu, rev: r.rev, dados: store.limpo(r.dados) }; this.dizer('conflito'); return this.trocou(); }
    if (r.erro) throw new Error(r.erro);
    if (sobe || !r.dados) { this.anotar(r.rev, m); return this.agendar(); }
    // veio novidade de outro aparelho e aqui nada mudou
    if (this.livre() && !this.pendente()) this.receber(eu, r.rev, store.limpo(r.dados)); else { this.conflito = { codigo: eu, rev: r.rev, dados: store.limpo(r.dados) }; this.dizer('conflito'); this.trocou(); }
  },
  receber(codigo, rev, dados) { this.vez++; store.trocar(dados); this.conflito = null; this.d.codigo = codigo; this.d.saiu = false; this.anotar(rev, store.marca()); this.trocou(true); },

  // código antigo digitado, ou o que vai no endereço do ícone do iPhone
  arrumar(t) { const c = String(t).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^GOL/, ''); return /^[2-9A-HJ-NP-Z]{10}$/.test(c) ? `GOL-${c.slice(0, 5)}-${c.slice(5)}` : ''; },
  doLink() { const m = /[#&]gol=([^&]+)/i.exec(location.hash); return m ? this.arrumar(m[1]) : ''; },
  // quem escolhe apelido antes de jogar ainda não tem nada na nuvem
  async garante() { this.forca = true; try { if (this.fazendo) await this.fazendo; if (!this.d.codigo) await this.sincronizar(); } finally { this.forca = false; } if (!this.d.codigo) throw new Error(this.d.saiu ? 'saiu' : 'rede'); },
  trocaChave(c) { this.vez++; this.d.codigo = c; this.guardar(); },
  async buscar(codigo) { const r = await this.rpc('ler', { p_codigo: codigo }); if (r.erro) throw new Error(r.erro); return { codigo, rev: r.rev, dados: store.limpo(r.dados) }; },
  // fica com o progresso deste aparelho, agora sob o código em disputa
  manter(c) { this.vez++; this.conflito = null; this.d.codigo = c.codigo; this.d.saiu = false; this.d.rev = c.rev; this.d.base = ''; this.guardar(); return this.fazendo ? this.agendar(500) : this.sincronizar(); },
  // esquece o código neste aparelho; com `nuvem`, apaga também o que está guardado lá
  soltar(apagar) { this.vez++; clearTimeout(this.tm); this.quando = 0; if (apagar && this.d.codigo) this.d.lixo.push(this.d.codigo); this.conflito = null; this.d.codigo = ''; this.d.saiu = false; this.d.rev = 0; this.d.base = ''; this.guardar(); this.dizer(''); if (apagar) this.sincronizar(); },
};
