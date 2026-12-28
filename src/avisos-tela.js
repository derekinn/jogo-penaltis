// Avisos no celular: o bloco em Ajustes, o convite no menu e o que abre quando a pessoa toca num aviso. Entram na interface por Object.assign em ui.js.
import { avisos } from './avisos.js';
import { ehIOS } from './vibra.js';
import { nuvem } from './nuvem.js';
import { gente } from './gente.js';
import { turma } from './turma.js';
import { eventos } from './eventos.js';
import { store } from './store.js';
import { $ } from './util.js';

const ERRO = { rede: 'Não deu para ligar agora. Confira a internet e tente de novo.', negado: '', fechou: '', nao_da: 'Este aparelho não recebe avisos.' };
export const telaAvisos = {
  ntInicia() {
    avisos.mudou = () => this.ntPinta(); avisos.iniciar(); if (!('serviceWorker' in navigator)) return;
    const ve = () => { const m = /[#&]av=([\w:%]{0,24})/.exec(location.hash); if (!m) return; history.replaceState(null, '', location.pathname + location.search + (location.hash.startsWith('#debug') ? '#debug' : '')); this.ntVai(decodeURIComponent(m[1])); };
    navigator.serviceWorker.addEventListener('message', (e) => { if (typeof e.data?.av === 'string') this.ntVai(e.data.av); }); addEventListener('hashchange', ve); ve();
  },
  ntBloco() {
    if (this.g.ses) return ''; if (avisos.faltaIcone()) return '<div><h3>Avisos no celular</h3><p class="sub" style="margin:0">No iPhone, os avisos só funcionam com o jogo na tela inicial. Coloque o ícone, abra por ele e volte aqui.</p></div>'; if (!avisos.pode()) return '';
    const on = avisos.ligado(), d = avisos.d; return `<div id="ntB"><h3>Avisos no celular</h3>${avisos.negado() ? `<p class="sub" style="margin:0">Os avisos estão bloqueados. Para liberar, abra ${ehIOS ? 'os Ajustes do iPhone, Notificações, Na gaveta' : 'as configurações deste site no navegador'}.</p>` : `<div class="row"><span>Receber avisos</span>${this.sw('ntLiga', on, 'Receber avisos')}</div>${on ? `<div class="row"><span>Amigos, turma e copa</span>${this.sw('ntAmigos', d.amigos, 'Avisos de amigos, turma e copa')}</div><div class="row"><span>Lembretes do jogo</span>${this.sw('ntLemb', d.lemb, 'Lembretes do jogo')}</div>` : ''}<p class="sub" style="margin:0">${on ? 'Nada chega entre 22h e 9h.' : 'Quando um amigo passar você, mandar um desafio ou for a sua vez na copa.'}</p>`}<p id="ntE" class="erro" role="alert"></p></div>`;
  },
  ntPinta(e = '') { const b = $('#ntB'); if (!b) return; b.outerHTML = this.ntBloco(); if (e) $('#ntE').textContent = ERRO[e] || ''; },
  async ntLiga() {
    if (this.ntI) return; this.ntI = true; const on = avisos.ligado(); let e = '';
    try { if (on) await avisos.desliga().catch(() => {}); else e = await avisos.liga(); } finally { this.ntI = false; } this.ntPinta(e); if (!on && !e) this.toasts([{ kind: 'info', t: 'Avisos ligados neste aparelho' }]);
  },
  ntTroca(k) { avisos.d[k] = !avisos.d[k]; avisos.guardar(); this.ntPinta(); avisos.confere(); }, ntAmigos() { this.ntTroca('amigos'); }, ntLemb() { this.ntTroca('lemb'); },

  // uma vez só, para quem já tem com quem jogar
  ntConvida() {
    if (avisos.d.perg || !avisos.pode() || !avisos.d.chave || Notification.permission !== 'default' || !(gente.d.apelido || turma.lista.length) || store.s.st.kicks < 15) return false; avisos.d.perg = true; avisos.guardar();
    this.modal('<h2>Quer ser avisado?</h2><p>O celular avisa quando um amigo passar você, mandar um desafio ou for a sua vez na copa da turma. Nada chega entre 22h e 9h.</p><p id="ntM" class="erro" role="alert"></p><div class="acts"><button class="btn" data-act="ntQuero">Quero receber avisos</button><button class="btn alt" data-act="closeModal">Agora não</button></div><p class="sub">Dá para mudar depois em Ajustes.</p>', () => this.closeModal()); return true;
  },
  async ntQuero() { if (this.ntI) return; this.ntI = true; const e = await avisos.liga(); this.ntI = false; if (e && ERRO[e]) { const m = $('#ntM'); if (m) m.textContent = ERRO[e]; return; } this.closeModal(); if (!e) this.toasts([{ kind: 'info', t: 'Avisos ligados neste aparelho' }]); },

  // tocou no aviso. No meio de uma partida, espera ela acabar
  ntVai(a) {
    if (this.g.ses) { this.linkN = a; this.toasts([{ kind: 'info', t: 'O aviso abre quando você sair deste jogo' }]); return; } this.linkN = null; if (this.busy) return void setTimeout(() => this.ntVai(a), 450);
    const [q, t] = String(a).split(':'); if (!['gente', 'desafio', 'turma', 'copa', 'album', 'dia', 'rank', 'evento'].includes(q) || !$('#pacote').hidden) return; this.emPausa(); if (!$('#modal').hidden) this.closeModal(); if (this.stack.length) this.home();
    if (q === 'copa' && turma.lista.some((x) => x.codigo === t)) return this.cmAbre(t); if (q === 'evento' && !eventos.agora()) return;
    if (['gente', 'desafio', 'turma', 'copa'].includes(q)) { this.sel.aba = q === 'copa' ? 'turma' : q; return this.open('amigo'); } this.open(q);
  },
};
