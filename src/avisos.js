// Avisos no celular. O navegador dá um endereço a este aparelho, o banco guarda e a função supabase/functions/avisos entrega. No iPhone só existe com o jogo na tela inicial.
// O que os amigos fazem quem sabe é o banco. Os lembretes (sequência, evento, ranking) quem sabe é o aparelho: a cada abertura ele manda uma agenda nova, que troca a anterior.
import { ehIOS } from './vibra.js';
import { instala } from './instala.js';
import { nuvem } from './nuvem.js';
import { store } from './store.js';
import { dia, somaDias, semana } from './dia.js';
import { eventos } from './eventos.js';

const KEY = 'na-gaveta-avisos', DIAS = 10, hora = (d, h) => Date.parse(`${d}T${String(h).padStart(2, '0')}:00:00-03:00`);
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export const avisos = {
  // fica só neste aparelho: não sobe com o progresso
  d: { on: false, amigos: true, lemb: true, chave: '', perg: false }, foi: '', indo: null, sumiu: 0, mudou: () => {},
  pode() { return instala.site && nuvem.ligada && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && (!ehIOS || instala.app); },
  // no iPhone, no navegador: falta pôr o ícone
  faltaIcone() { return instala.site && nuvem.ligada && ehIOS && !instala.app; },
  negado() { return this.pode() && Notification.permission === 'denied'; },
  ligado() { return this.d.on && this.pode() && Notification.permission === 'granted'; },
  guardar() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* só nesta visita */ } },
  iniciar() {
    if (!instala.site) return; try { Object.assign(this.d, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* idem */ } if (!this.pode()) return;
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.sumiu = Date.now(); this.confere(false, true); } else if (Date.now() - this.sumiu > 60000) { this.vistos(); this.confere(true); } });
    this.vistos(); this.busca(); this.confere(true);
  },
  // o que está na central de avisos a pessoa já veio ver
  vistos() { navigator.serviceWorker.getRegistration().then((r) => r?.getNotifications?.()).then((l) => l?.forEach((n) => n.close())).catch(() => {}); },
  // a chave vem antes do toque: o iPhone só deixa pedir permissão no próprio toque, sem espera de rede no meio
  async busca() { if (this.d.chave || !this.pode()) return; try { const r = await nuvem.chama('avisos_chave', {}); if (r.chave) { this.d.chave = r.chave; this.guardar(); this.mudou(); } } catch { /* tenta na próxima abertura */ } },

  // um lembrete por dia, no máximo: o de cima vence
  agenda(h = dia.hoje(), agora = Date.now()) {
    if (!this.d.lemb) return []; const L = [], seq = dia.seq(h), falta = dia.feito(h) ? somaDias(h, 1) : h, fim = somaDias(h, DIAS), dom = somaDias(h, (7 - semana(h)) % 7);
    if (seq >= 2) L.push({ d: falta, h: 19, k: 'seq', t: `Sua sequência de ${seq} dias`, x: 'Ela acaba à meia-noite. O desafio de hoje leva um minuto.', a: 'dia' });
    for (const x of eventos.lista(+h.slice(0, 4))) { const n = x.e.nome; if (x.ate >= h && somaDias(x.ate, -1) <= fim) L.push({ d: somaDias(x.ate, -1), h: 18, k: 'fim-' + x.e.id, t: n, x: 'Acaba amanhã à meia-noite. Depois, só na próxima edição.', a: 'evento' }); if (x.de > h && x.de <= fim) L.push({ d: x.de, h: 11, k: 'ini-' + x.e.id, t: n, x: 'Começou hoje, com três fases e uma peça que só sai agora.', a: 'evento' }); }
    if (store.s.rank?.on) L.push({ d: dom, h: 18, k: 'rank', t: 'Ranking da semana', x: 'Fecha hoje à meia-noite. Ainda dá para subir de divisão.', a: 'rank' });
    const dias = new Set(); return L.filter((x) => hora(x.d, x.h) > agora + 60000 && !dias.has(x.d) && dias.add(x.d)).slice(0, 8).map((x) => ({ k: `${x.k}:${x.d}`, q: String(hora(x.d, x.h) / 1000), t: x.t, x: x.x, a: x.a }));
  },

  // chamado no toque do botão. Devolve '' ou o motivo de não ter dado
  async liga() {
    if (!this.pode()) return 'nao_da'; if (!this.d.chave) { this.busca(); return 'rede'; }
    const p = await Notification.requestPermission(); if (p !== 'granted') return p === 'denied' ? 'negado' : 'fechou';
    try { await this.inscreve(); this.d.on = true; this.foi = ''; await this.manda(); this.guardar(); return ''; } catch (e) { console.warn('avisos', e); this.d.on = false; this.guardar(); return 'rede'; }
  },
  async inscreve() {
    const r = await Promise.race([navigator.serviceWorker.ready, new Promise((_, n) => setTimeout(() => n(new Error('sem service worker')), 8000))]); let s = await r.pushManager.getSubscription();
    if (!s) s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(this.d.chave) }); const j = s.toJSON(); this.sub = { p_endereco: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth };
  },
  async desliga() { this.d.on = false; this.guardar(); this.foi = ''; const r = await navigator.serviceWorker.getRegistration(), s = await r?.pushManager.getSubscription(); await s?.unsubscribe().catch(() => {}); this.sub = null; nuvem.guardar(); await nuvem.chama('avisos_desliga', { p_aparelho: nuvem.d.ap }); },
  corpo() { nuvem.guardar(); return { p_codigo: nuvem.d.codigo || '', p_aparelho: nuvem.d.ap, ...this.sub, p_amigos: this.d.amigos, p_agenda: this.agenda() }; },
  async manda(saindo) { const c = this.corpo(), m = JSON.stringify(c), r = await nuvem.chama('avisos_liga', c, saindo); if (r.erro) throw new Error(r.erro); this.foi = m; },
  // manda de novo se algo mudou: conta, escolha ou agenda. Com `sempre`, manda de qualquer jeito, porque abrir o jogo esvazia a fila
  confere(sempre, saindo) {
    if (!this.ligado()) return; if (saindo) { if (this.sub && JSON.stringify(this.corpo()) !== this.foi) this.manda(true).catch(() => {}); return; }
    if (this.indo) return this.indo; return (this.indo = (async () => { await null; // sem isto, quando não há o que mandar, o `finally` corre antes de `indo` receber a promessa e ela fica presa
      try { if (!this.sub) await this.inscreve(); if (sempre) await this.manda(); for (let i = 0; i < 4 && this.ligado() && JSON.stringify(this.corpo()) !== this.foi; i++) await this.manda(); /* de novo, se a pessoa mexeu enquanto ia */ } catch { /* sem internet: fica para a próxima */ } finally { this.indo = null; } })());
  },
};
