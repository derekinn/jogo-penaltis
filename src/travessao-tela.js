// Telas do desafio do travessão. Entram na interface por Object.assign em ui.js.
import { travessao, VIDAS, VOLTA } from './travessao.js';
import { nuvem } from './nuvem.js';
import { $, fmt } from './util.js';

const acertos = (n) => (n === 1 ? '1 acerto' : n + ' acertos');
export const telaTravessao = {
  trCartao() { const t = travessao.s(); $('#trave').innerHTML = `<b>Travessão</b><small>${t.rec ? `Recorde: ${t.rec}` : 'Acerte a trave'}</small>`; },
  trScreen() {
    this.g.menu('stadium'); const t = travessao.s();
    this.panel('Travessão', `<div class="big"><div><b>${t.rec}</b><span>recorde</span></div><div><b>${fmt(t.pts)}</b><span>mais pontos</span></div><div><b>${fmt(t.n)}</b><span>no total</span></div></div>
      <div><h3>Aqui o gol não vale nada</h3><p class="sub">Só conta a bola que bate no travessão. Sem goleiro e sem barreira.</p></div>
      <div><h3>Solte na hora certa</h3><p class="sub">A mira sobe e desce sozinha. Cada acerto leva a bola para mais longe e faz a mira balançar mais.</p></div>
      <div><h3>São ${VIDAS} vidas</h3><p class="sub">Errou, perde uma. A cada ${VOLTA} acertos seguidos, uma volta.</p></div>`, { foot: `<button class="btn" data-act="trJoga">Começar</button>${nuvem.ligada ? '<button class="btn blue" data-act="trAmigo">Desafiar um amigo</button>' : ''}` });
  },
  trJoga() { this.play({ kind: 'trave' }); },
  // abre a tela dos amigos já no travessão
  trAmigo() { const vai = () => { (this.sel.am ||= { modo: 'pen', nivel: 1 }).modo = 'trave'; this.open('amigo'); }; if (!this.g.ses) return vai(); this.wipe(() => { this.g.quit(); this.home(); vai(); }); },
  trPlacar(s) { return `<div class="sb"><div class="n">${s.goals}</div><div><small>${s.goals === 1 ? 'acerto' : 'acertos'}</small></div><div><span class="dots" role="img" aria-label="${s.lives} de ${VIDAS} vidas">${Array.from({ length: VIDAS }, (_, i) => `<i class="${i < s.lives ? 'g' : ''}"></i>`).join('')}</span></div><div>${fmt(s.points)}<small>pontos</small></div></div>`; },
  trFim(s) {
    const t = travessao.s(); return [`<h2>${s.record ? 'Novo recorde' : 'Fim do desafio'}</h2><div class="res"><b>${acertos(s.goals)}</b><span>${fmt(s.points)} pontos</span></div><p>${s.record ? `Em ${s.kicks} chutes.` : t.rec > s.goals ? `Seu recorde é ${t.rec}.` : t.rec ? 'Você igualou o seu recorde.' : 'Dica: espere a mira passar pelo travessão antes de soltar.'}</p>`, nuvem.ligada ? '<button class="btn blue" data-act="trAmigo">Desafiar um amigo</button>' : ''];
  },
};
