// iPhone, jogo aberto pela tela inicial. No iOS 26 a página nasce mais baixa que a tela (falta a altura da barra de status) e o sistema embaça a barra e uns 40 px abaixo dela.
// Aqui a página ganha a altura que falta, e o placar desce para fora do embaçado (style.css, "app" e "turvo").
import { ehIOS } from './vibra.js';
import { instala } from './instala.js';

const raiz = document.documentElement, digitando = () => /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '');
export const tela = {
  iniciar() {
    if (!ehIOS || !instala.app) return;
    raiz.classList.add('app'); if (window.CSS?.supports?.('animation-timeline: scroll()')) raiz.classList.add('turvo');   // recurso que chegou no Safari 26
    this.mede(); addEventListener('resize', () => this.mede());
    // a página pode ficar mais alta que a área visível: não deixa rolar, a não ser com o teclado aberto
    const topo = () => { if (!digitando() && (scrollX || scrollY)) scrollTo(0, 0); }; addEventListener('scroll', topo); document.addEventListener('focusout', () => setTimeout(topo, 80));
  },
  mede() {
    if (digitando()) return; const s = raiz.style; innerWidth === screen.width && innerHeight <= screen.height ? s.setProperty('--tela', screen.height + 'px') : s.removeProperty('--tela');
    // enquanto o iOS não reconhece a altura toda, os botões ficam na parte que com certeza recebe toque
    s.setProperty('--falta', Math.max(0, Math.round(document.body.getBoundingClientRect().height - innerHeight)) + 'px');
  },
};
