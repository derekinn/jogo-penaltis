// Disputa ao vivo: a conversa entre os dois aparelhos. Tudo passa por um canal do Realtime com nome sorteado pelo banco; aqui ficam a ligação, o convite e as mensagens. O andamento em campo está em aovivo-jogo.js.
// Quem defende manda na cobrança: o batedor envia o chute, o aparelho do goleiro simula e devolve a cena quadro a quadro. Assim os dois veem exatamente o mesmo lance.
import { nuvem, URL_WS } from './nuvem.js';
import { gente } from './gente.js';
import { store } from './store.js';
import { meuVisual, doAmigo } from './visual.js';
import { SHOT_IDS } from './shots.js';
import { clamp } from './util.js';

export const ESPERA = 40, RELOGIO = 20, SUMIU = 7, DESISTE = 30, VERSAO = 1;
const agora = () => performance.now() / 1000, num = (v, a = -1e3, b = 1e3) => (Number.isFinite(v) ? clamp(v, a, b) : 0), ponto = (o, m) => ({ x: num(o?.x, -m, m), y: num(o?.y, -m, m), z: num(o?.z, -m, m) });

// Um WebSocket só, com um canal pessoal (avisa que há convite) e, durante a disputa, o da sala
export const linha = {
  ws: null, t: new Map(), ref: 0, tent: 0, quando: 0, bat: 0,
  get aberta() { return this.ws?.readyState === 1; },
  entra(nome, cb) { this.t.set(nome, { cb, ref: '', ok: false }); this.aberta ? this.junta(nome) : this.abre(); },
  sai(nome) { const x = this.t.get(nome); if (!x) return; this.t.delete(nome); if (this.aberta) this.poe({ topic: 'realtime:' + nome, event: 'phx_leave', payload: {}, ref: '' + ++this.ref, join_ref: x.ref }); if (!this.t.size) this.fecha(); },
  pronta(nome) { return this.aberta && !!this.t.get(nome)?.ok; },
  poe(m) { try { this.ws.send(JSON.stringify(m)); } catch { /* caiu agora: a reconexão cuida */ } },
  junta(nome) { const x = this.t.get(nome); x.ref = '' + ++this.ref; x.ok = false; this.poe({ topic: 'realtime:' + nome, event: 'phx_join', payload: { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } }, ref: x.ref, join_ref: x.ref }); },
  manda(nome, d) { const x = this.t.get(nome); if (!x?.ok || !this.aberta) return false; this.poe({ topic: 'realtime:' + nome, event: 'broadcast', payload: { type: 'broadcast', event: 'j', payload: d }, ref: '' + ++this.ref, join_ref: x.ref }); return true; },
  abre() {
    if (this.ws || !this.t.size) return; clearTimeout(this.quando); let w; try { w = this.ws = new WebSocket(URL_WS); } catch { return this.volta(); }
    w.onopen = () => { if (this.ws !== w) return; this.tent = 0; this.eco = true; for (const n of this.t.keys()) this.junta(n); clearInterval(this.bat); this.bat = setInterval(() => { if (!this.eco) return this.cai(); this.eco = false; this.poe({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: 'h' }); }, 20000); };
    w.onclose = w.onerror = () => { if (this.ws === w) this.cai(); };
    w.onmessage = (e) => {
      if (this.ws !== w) return; let m; try { m = JSON.parse(e.data); } catch { return; } this.eco = true; const n = String(m.topic || '').replace(/^realtime:/, ''), x = this.t.get(n); if (!x) return;
      if (m.event === 'phx_reply' && m.ref === x.ref) { if (m.payload?.status === 'ok') { x.ok = true; x.cb({ e: 'dentro' }); } else setTimeout(() => this.t.get(n) === x && this.aberta && !x.ok && this.junta(n), 2000); }
      else if (m.event === 'phx_error' || m.event === 'phx_close') { x.ok = false; setTimeout(() => this.t.get(n) === x && this.aberta && !x.ok && this.junta(n), 1000); }
      else if (m.event === 'broadcast' && m.payload?.payload && typeof m.payload.payload === 'object') x.cb(m.payload.payload);
    };
  },
  cai() { const w = this.ws; this.ws = null; clearInterval(this.bat); for (const x of this.t.values()) x.ok = false; try { w?.close(); } catch { /* já fechado */ } this.volta(); },
  volta() { clearTimeout(this.quando); if (this.t.size) this.quando = setTimeout(() => this.abre(), Math.min(15000, 500 * 2 ** this.tent++)); },
  fecha() { const w = this.ws; this.ws = null; clearInterval(this.bat); clearTimeout(this.quando); for (const x of this.t.values()) x.ok = false; try { w?.close(); } catch { /* idem */ } },
  ja() { this.tent = 0; if (!this.ws) this.abre(); },
};

export const aovivo = {
  s: null, convite: null, canal: '', jogo: null, tela: {},   // s: a sala em que estou; jogo e tela: ligados pelo motor e pela interface
  iniciar() {
    gente.chegou = (r) => this.sinal(r); gente.saiu = () => { this.canal && linha.sai('u:' + this.canal); this.canal = ''; this.poeConvite(null); };
    document.addEventListener('visibilitychange', () => { const s = this.s; if (document.hidden) { if (s) { s.saiuEm = Date.now(); this.pinga(); } else linha.fecha(); } else { linha.ja(); if (s) { const f = (Date.now() - (s.saiuEm || Date.now())) / 1000; s.visto = agora(); if (f > DESISTE && s.fase === 'jogo') this.acabou('eu'); else this.pinga(); } } });
    addEventListener('online', () => linha.ja()); addEventListener('pagehide', () => { if (this.s?.sala) this.adeus(this.s); }); setInterval(() => this.passo(), 500);
  },
  // resposta do pulso: qual é o meu canal e se alguém está me chamando
  sinal(r) {
    if (r.canal && r.canal !== this.canal) { if (this.canal) linha.sai('u:' + this.canal); this.canal = r.canal; } if (this.canal && !linha.t.has('u:' + this.canal) && gente.amigos().length) linha.entra('u:' + this.canal, (m) => { if (m.e === 'olha') this.olha(); }); this.poeConvite(r.vivo || null);
  },
  olha() { const t = Date.now(); if (t - (this.olhou || 0) < 700) { clearTimeout(this.olhaT); this.olhaT = setTimeout(() => this.olha(), 800); return; } this.olhou = t; gente.pulso(); },
  poeConvite(v) {
    if (v?.sala === this.ignora) v = null; if (v && this.s) { if (this.s.fase !== 'chamando') { this.fecha(v.sala, false); this.ignora = v.sala; } v = null; } if (v?.sala === this.convite?.sala) return; this.convite = v; clearTimeout(this.conT); if (v) this.conT = setTimeout(() => this.poeConvite(null), 45000); this.tela.convite?.(v);
  },
  fecha(sala, sim, viva) { return nuvem.chama('vivo_fecha', { p_codigo: nuvem.d.codigo, p_sala: sala, p_sim: sim }, viva); },

  // ───── convite ─────
  async chama(a) {
    const x = gente.amigo(a); if (!x || this.s) return; const s = (this.s = { a, nome: x.nome, cor: x.cor, fase: 'chamando', desde: agora(), m: 1 });
    try { const r = await gente.rpc('vivo_chama', { p_codigo: nuvem.d.codigo, p_apelido: a }); if (this.s !== s) return void this.fecha(r.sala, false).catch(() => {}); this.abreSala(r.sala, !r.entra); }
    catch (e) { if (this.s === s) { this.s = null; this.tela.falhou?.(s, e.message); } }
  },
  async aceita() {
    const v = this.convite; if (!v) return; const x = gente.amigo(v.de); this.ignora = v.sala; this.poeConvite(null); if (this.s) this.sai(); const s = (this.s = { a: v.de, nome: x?.nome || v.nome, cor: x?.cor, fase: 'entrando', desde: agora(), m: 1 }); this.tela.espera?.(s);
    try { const r = await this.fecha(v.sala, true); if (r.erro) throw new Error(r.erro); if (this.s === s) this.abreSala(v.sala, false); } catch (e) { if (this.s === s) { this.s = null; this.tela.falhou?.(s, e.message); } }
  },
  recusa() { const v = this.convite; if (!v) return; this.ignora = v.sala; this.poeConvite(null); this.fecha(v.sala, false).catch(() => {}); },
  abreSala(sala, dono) { const s = this.s; Object.assign(s, { sala, dono, q: dono ? 'c' : 'd', visto: agora(), pingo: 0 }); if (!dono) s.fase = 'entrando'; s.desde = agora(); linha.entra('s:' + sala, (m) => this.s === s && this.chega(m)); },
  sai() { const s = this.s; if (!s) return; this.s = null; if (!s.sala) return; if (s.fase === 'chamando') this.fecha(s.sala, false, true).catch(() => {}); this.adeus(s); this.tela.aviso?.(''); },

  // ───── mensagens ─────
  adeus(s) { linha.manda('s:' + s.sala, { e: 'tchau', q: s.q, m: s.m, h: this.jogo?.vvHist() || '', f: s.fase === 'fim' || undefined }); setTimeout(() => linha.sai('s:' + s.sala), 300); },
  manda(d) { const s = this.s; return !!s?.sala && linha.manda('s:' + s.sala, { ...d, q: s.q, m: s.m }); },
  oi() { const s = this.s; this.manda({ e: 'oi', ver: VERSAO, v: meuVisual(), c: store.s.equip.celeb, pe: store.s.equip.foot, ...(s.dono && { com: (s.com ||= Math.random() < 0.5 ? 'c' : 'd'), hora: (s.hora ||= { h: ['dia', 'poente', 'noite'][(Math.random() * 3) | 0], st: store.s.equip.stadium }) }) }); },
  pinga() { const s = this.s; if (!s?.sala || !['jogo', 'fim'].includes(s.fase)) return; s.pingo = agora(); this.manda({ e: 'p', h: this.jogo?.vvHist() || '', o: document.hidden || undefined, rv: s.rv, f: s.fase === 'fim' || undefined }); },
  chega(m) {
    const s = this.s; if (m.e === 'dentro') { if (!s.dono && s.fase === 'entrando') this.oi(); else this.pinga(); return; } if (m.e === 'nao') { if (s.fase === 'chamando') { this.s = null; linha.sai('s:' + s.sala); this.tela.falhou?.(s, 'nao'); } return; }
    if (m.q !== (s.q === 'c' ? 'd' : 'c')) return; if (!m.o) { s.visto = agora(); s.oculto = false; } else s.oculto = true;
    const h = String(m.h || '').replace(/[^01]/g, '').slice(0, 60); if (m.m === s.m && m.f) s.fimH = h; if (m.e === 'tchau') return this.foi();
    if (m.e === 'oi') {
      if (m.ver !== VERSAO) { this.sai(); return this.tela.falhou?.(s, 'versao'); } if (s.fase === 'jogo' || s.fase === 'fim') { if (s.dono && !this.jogo.vvHist()) this.oi(); return; }
      s.visual = doAmigo(m.v); if (!s.visual) return; s.visual.celeb = doAmigo({ celeb: m.c })?.celeb || 'bracos'; s.pe = m.pe === 'L' ? 'L' : 'R'; if (s.dono) this.oi(); else { s.com = m.com === 'c' ? 'c' : 'd'; s.hora = { h: ['dia', 'poente', 'noite'].includes(m.hora?.h) ? m.hora.h : 'dia', st: doAmigo({ stadium: m.hora?.st })?.stadium }; } s.fase = 'jogo'; return this.tela.comeca?.(s);
    }
    if (m.e === 'p') { if (s.rv && m.m === s.rv) m.rv = s.rv; if (m.rv && !s.rvd && m.rv === s.m + 1) { s.rvd = m.rv; this.revanchou(); } if (m.m === s.m) this.jogo?.vvConfere(h); return; }
    if (m.e === 'f') return this.tela.fala?.(s, m.i | 0);
    if (m.m === s.m && s.fase === 'jogo') this.jogo?.vvChega(m);
  },
  // o que vem de fora é conferido antes de entrar no motor
  chute(m) { const v = ponto(m.v, 60); return v.z > -4 || !SHOT_IDS.includes(m.id) ? null : { n: m.n | 0, pe: m.pe === 'L' ? 'L' : 'R', sh: { id: m.id, v, w: ponto(m.w, 120), kn: m.kn && typeof m.kn === 'object' ? Object.fromEntries(['amp', 'f1', 'f2', 'a', 'b'].map((k) => [k, num(m.kn[k], 0, 40)])) : null, q: num(m.qu, 0, 1) } }; },

  terminou() { const s = this.s; if (!s) return; s.fase = 'fim'; s.visto = agora(); this.pinga(); this.tela.aviso?.(''); if (s.foise) this.foi(); },

  // ───── revanche, sumiço e fim ─────
  revanche() { const s = this.s; if (!s || s.fase !== 'fim') return false; s.rv = s.m + 1; this.pinga(); this.revanchou(); return true; },
  revanchou() { const s = this.s; if (s.rv && s.rvd) { s.m = s.rv; s.rv = s.rvd = 0; s.com = s.com === 'c' ? 'd' : 'c'; s.fimH = ''; s.foise = false; s.fase = 'jogo'; s.visto = agora(); this.tela.comeca?.(s); } else this.tela.revanche?.(s); },
  // o outro lado saiu de propósito
  foi() { const s = this.s; if (s.fase === 'jogo') { if (s.fimH) { s.foise = true; return; } return this.acabou('ele'); }   // já tinha terminado lá: aqui a última cobrança ainda está passando
    this.s = null; linha.sai('s:' + s.sala); if (s.fase === 'fim') this.tela.revanche?.({ ...s, foi: true }); else this.tela.falhou?.(s, 'nao'); },
  // quem: 'ele' (abandonou), 'eu' (fiquei fora tempo demais) ou 'rede' (sem conexão aqui: ninguém ganha)
  acabou(quem) { const s = this.s; this.s = null; if (s.sala) this.adeus(s); this.tela.aviso?.(''); this.jogo?.vvWO(quem, s); },
  passo() {
    const s = this.s; if (!s || document.hidden) return; const t = agora(), cala = t - s.visto;
    if (s.fase === 'chamando') { this.tela.espera?.(s, Math.max(0, Math.ceil(ESPERA - (t - s.desde)))); if (t - s.desde > ESPERA) { this.sai(); this.tela.falhou?.(s, 'sumiu'); } return; }
    if (s.fase === 'entrando') { if (s.sala && linha.pronta('s:' + s.sala)) this.oi(); if (t - s.desde > 15) { this.sai(); this.tela.falhou?.(s, 'acabou'); } return; }
    if (t - s.pingo > 1.4) this.pinga(); if (s.fase === 'fim') { if (cala > DESISTE) this.foi(); return; }
    if (s.fimH) return void this.jogo?.vvConfere(s.fimH); const on = linha.pronta('s:' + s.sala); this.tela.aviso?.(cala < SUMIU && on ? '' : on ? `Esperando ${s.nome} voltar: ${Math.max(0, Math.ceil(DESISTE - cala))} s` : cala < 2.5 ? '' : 'Sem conexão. Tentando voltar…'); if (cala > DESISTE) this.acabou(on ? 'ele' : 'rede');
  },
};
