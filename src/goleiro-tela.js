// Telas do modo goleiro. Entram na interface por Object.assign em ui.js.
import { goleiro, fama, VIDAS, VOLTA, CRAQUE } from './goleiro.js';
import { store } from './store.js';
import { keeperById } from './data.js';
import { fmt, dec } from './util.js';

const defesas = (n) => (n === 1 ? '1 defesa' : n + ' defesas');
export const telaGoleiro = {
  gkScreen() {
    this.g.menu('keeper'); const t = goleiro.s(), k = keeperById(store.s.equip.keeper);
    this.panel('Goleiro', `<div class="big"><div><b>${t.rec}</b><span>recorde</span></div><div><b>${fmt(t.pts)}</b><span>mais pontos</span></div><div><b>${fmt(t.n)}</b><span>no total</span></div></div>
      <button class="sobre lcb" data-act="gkHist"><span><b>Defesas históricas</b><small>Banks, Taffarel, Marcos e outros. ${this.dfResumo()}</small></span><i>Ver</i></button>
      <div><h3>Só defender</h3><p class="sub">Toque no círculo vermelho para o goleiro voar nele. Ou marque um canto antes do chute: se acertar o palpite, vale mais.</p></div>
      <div><h3>Repare em quem vai bater</h3><p class="sub">A fama do batedor aparece no alto da tela. Quase sempre ela é verdade.</p></div>
      <div><h3>São ${VIDAS} vidas</h3><p class="sub">Gol sofrido tira uma, e ${VOLTA} defesas seguidas devolvem. A cada ${CRAQUE} defesas vem um craque.</p></div>
      <div><h3>No gol: ${k.name}</h3><p class="sub">Reflexo ${k.reflex}, alcance ${k.reach}, posição ${k.pos}. Goleiro com mais alcance pega bolas mais longe.</p><button class="btn alt" data-act="gkTroca">Trocar goleiro</button></div>`, { foot: '<button class="btn" data-act="gkJoga">Começar</button>' });
  },
  gkJoga() { this.play({ kind: 'gol' }); },
  gkHist() { this.sel.lc = 'defesas'; this.open('lances'); },
  gkTroca() { this.tab = 'goleiro'; this.open('shop'); },
  gkPlacar(s) { return `<div class="sb"><div class="n">${s.goals}</div><div><small>${s.goals === 1 ? 'defesa' : 'defesas'}</small></div><div><span class="dots" role="img" aria-label="${s.lives} de ${VIDAS} vidas">${Array.from({ length: VIDAS }, (_, i) => `<i class="${i < s.lives ? 'g' : ''}"></i>`).join('')}</span></div><div>${fmt(s.points)}<small>pontos</small></div></div>`; },
  gkChips(s, g) { const c = s.cob; return c ? `${c.craque ? '<span class="cr">Craque</span>' : ''}<span>${fama(c.tipo)}</span>${c.falta ? `<span>Falta, ${dec(g.dist, 0)} m</span>` : ''}` : ''; },
  gkFim(s) {
    const t = goleiro.s(); return `<h2>${s.record ? 'Novo recorde' : 'Fim de jogo'}</h2><div class="res"><b>${defesas(s.goals)}</b><span>${fmt(s.points)} pontos</span></div><p>${s.record ? `Em ${s.kicks} cobranças.` : t.rec > s.goals ? `Seu recorde é ${t.rec}.` : t.rec ? 'Você igualou o seu recorde.' : 'Dica: espere o círculo vermelho aparecer e toque no meio dele.'}</p>`;
  },
};
