// Estreia: quem abre o jogo pela primeira vez já cai num pênalti, sem pergunta nem menu. Fez o gol, defende um chute e só então escolhe para onde vai.
// Por baixo é a sessão das aulas (tutorial.js) com `est` ligado: os mesmos dois primeiros exercícios, sem cartões. Entra na interface por Object.assign em ui.js.
import { store } from './store.js';
import { nuvem } from './nuvem.js';
import { AULAS } from './tutorial.js';
import { instala } from './instala.js';
import { sfx } from './audio.js';
import { vibra, ehIOS } from './vibra.js';
import { GOAL } from './physics.js';
import { $, fmt } from './util.js';

const ERROS = 2, FRASE = ['Faça o seu primeiro gol', 'Agora é a sua vez de defender'];   // depois de dois erros o goleiro sai: ninguém fica preso no primeiro chute
// o que dizer depois de um chute perdido, pelo que aconteceu com a bola
const conselho = (g) => { const k = g.k || {}; return g.done === 'save' ? 'Ele pegou. Mire mais no canto' : k.post ? 'Na trave! Mire um pouco mais para dentro' : k.y > GOAL.h ? 'Subiu demais. Arraste até dentro do gol' : 'Foi para fora. Arraste até dentro do gol'; };

export const telaEstreia = {
  // só quem nunca jogou e abriu o jogo direto, sem ser por um link. No ícone do iPhone vem antes a pergunta de quem já jogava no Safari (primeiraVez)
  esNovato() { return !store.s.tutI && !store.temProgresso() && !store.s.carr && !this.g.ses && /^(#debug&novo)?$/.test(location.hash) && $('#modal').hidden && !(instala.app && ehIOS && nuvem.ligada && !store.s.set.inst); },
  esAbre() { if (this.esNovato()) this.play({ ...AULAS[0].cfg(), aula: 0, est: { errou: 0, def: false } }); },
  esZero() { this.closeModal(); this.esAbre(); },
  esPlacar(s) { return `<div class="esT">${FRASE[s.aula]}</div>`; },
  // chamado por phase(): o que fica na tela e a frase ao lado da mão
  esFase(s, p) {
    $('#hud').classList.toggle('estreia', !!s?.est); const b = $('#esB'); b.hidden = !s?.est || p !== 'aim' || s.aula > 0; if (!s?.est) return;
    if (!b.innerHTML) b.innerHTML = `<button data-act="esPula">Já sei jogar</button>${nuvem.ligada ? '<button data-act="esConta">Já tenho conta</button>' : ''}`; if (p === 'aim' && s.est.diz) $('#hint span').textContent = s.est.diz;
  },
  // terminou uma cobrança: acertar segue, errar repete com um conselho
  esPassa(g) {
    const s = g.ses, E = s.est; if (s.virando) return; s.virando = true; s.over = null;
    if (s.aula) { E.def = g.done === 'save'; if (E.def || g.done === 'out' || ++E.errou >= ERROS) return this.esFim(g); return this.wipe(() => this.aulaRepete()); }
    if (g.k?.goal) { s.aula = 1; E.errou = 0; E.diz = ''; } else { E.diz = conselho(g); if (++E.errou >= ERROS && s.keeperOn !== false) { s.keeperOn = false; E.diz = 'Sem goleiro agora. É só acertar o gol'; } }
    this.wipe(() => this.aulaRepete());
  },
  esFim(g) {
    const s = g.ses, E = s.est; this.aulaVisto(); g.paused = true; if (E.def) { sfx.level(); vibra.faz('vitoria'); }
    this.modal(`<h2>${E.def ? 'Um gol e uma defesa!' : 'Você já sabe jogar'}</h2><p>É isso: você bate, depois defende. Numa disputa são cinco para cada lado.${s.coins ? ` Você já ganhou <strong>${fmt(s.coins)} moedas</strong>.` : ''}</p><div class="acts"><button class="btn" data-act="esJoga">Jogar uma disputa</button><button class="btn alt" data-act="esAula">Aprender curva e outros modos</button><button class="btn alt" data-act="quit">Ver o menu</button></div>`, () => this.quit());
  },
  // a primeira disputa é no Fácil: perder feio logo de cara espanta mais do que a facilidade
  esJoga() { this.resume(); this.stack = []; this.sel.mode = 'amistoso'; this.sel.level = 0; this.nvGuarda(0); this.playPen(); },
  esAula() { this.resume(); this.aulaAbre(2); },   // chutar e defender já foram: o tutorial segue da falta com curva
  esPula() { this.aulaVisto(); this.quit(); this.toasts([{ kind: 'info', t: 'O tutorial fica em Jogar, se precisar' }]); },
  esConta() { this.aulaVisto(); this.wipe(() => { this.g.quit(); this.home(); this.ctEntra(); }); },
};
