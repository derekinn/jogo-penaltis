// Tela Jogar: todos os modos num lugar só, separados pelo que a pessoa quer fazer. Entra na interface por Object.assign em ui.js.
import { store } from './store.js';
import { CHALLENGES, CUP } from './data.js';
import { clubePor, DIVS } from './clubes.js';
import { carreira } from './carreira.js';
import { temporada } from './temporada.js';
import { copa } from './copa.js';
import { dia, doDia } from './dia.js';
import { gols, N } from './amigo.js';
import { $ } from './util.js';

const svg = (d) => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, GOL = '<path d="M3 26V7h26v19"/>', BOLA = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const ICONE = {
  pen: svg(GOL + BOLA(16, 23, 3.6) + '<path d="M16 17l6-5"/>'), fk: svg('<path d="M7 28V17M12 28V17M17 28V17"/><circle cx="7" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="17" cy="12" r="2"/><path d="M4 7C11 1 22 3 26 15"/>' + BOLA(26.5, 19)),
  gol: svg('<path d="M9 28V17L6 12.500a2 2 0 0 1 3.400-2L11 13V6a2 2 0 0 1 4 0V4.500a2 2 0 0 1 4 0V6.500a2 2 0 0 1 4 0V9a2 2 0 0 1 4 0v10l-3 9z"/>'), train: svg('<circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="6"/>' + BOLA(16, 16, 2.4)),
  carr: svg('<path d="M5 28V20h7v8M12 28V13h8v15M20 28V6h7v22"/>'), temp: svg('<path d="M10 5h12v8a6 6 0 0 1-12 0zM10 7H5c0 5 2 7 5 7M22 7h5c0 5-2 7-5 7M16 19v5M10 28h12"/>'),
  dia: svg('<path d="M5 8h22v19H5zM5 14h22M11 4v6M21 4v6"/>' + BOLA(16, 20.500, 3)), chs: svg('<path d="M16 4l3.600 7.700 8.400 1-6.200 5.800 1.600 8.300L16 22.700l-7.400 4.100 1.600-8.300L4 12.700l8.400-1z"/>'),
  evento: svg('<path d="M6 29V4M6 5h19l-5 6 5 6H6"/>'),
  rank: svg('<path d="M4 28V18h8v10M12 28V9h8v19M20 28V14h8v14M3 28h26"/>'),
  trave: svg('<path d="M4 28V10h24v18"/>' + BOLA(16, 5, 3)), emba: svg('<path d="M16 30c-1-5 4-6 9-7M10 24c1-5 6-7 9-6"/>' + BOLA(14, 8, 4.5)), amigo: svg('<circle cx="11" cy="11" r="4.500"/><path d="M3 27c0-6 3-9 8-9s8 3 8 9"/><path d="M20 7a4.500 4.500 0 0 1 0 9M23 19c4 1 6 4 6 8"/>'),
  dois: svg('<path d="M11 4h10v24H11zM15 24h2"/><path d="M7 11l-4 5 4 5M25 11l4 5-4 5"/>'),
  caderno: svg('<path d="M7 4h17v24H7zM12 4v24M16 11h5M16 16h5"/>'),
  tuto: svg('<path d="M3 12l13-6 13 6-13 6zM8 15v7c4 4 12 4 16 0v-7M29 12v8"/>'),
};
const rec = (n, um, mais) => `Recorde: ${n} ${n === 1 ? um : mais}`;

export const telaJogar = {
  // o que está em andamento aparece no lugar da explicação: é por ali que a pessoa continua
  jgDiz: {
    pen: () => { const r = store.s.cup?.r || 0; return r ? `Mata-mata parado: ${CUP[r].toLowerCase()}` : 'Cinco cobranças para cada lado'; },
    fk: () => (store.s.st.bestSeries > 1 ? `Sua melhor fase: ${store.s.st.bestSeries}` : 'Série, jogadas e falta livre'),
    gol: () => (store.s.gol?.rec ? rec(store.s.gol.rec, 'defesa', 'defesas') : 'Só defender, com três vidas'),
    carr: () => { const c = carreira.c; return c ? `${clubePor(c.clube).name}, temporada ${c.ano}` : 'Do primeiro contrato à Bola de Ouro'; },
    temp: () => { const t = temporada.t; return copa.t && !copa.acabou ? 'Copa do Mundo em andamento' : t && !temporada.acabou ? `${DIVS[t.div].curto}, rodada ${t.r + 1}` : 'Tabela, rodadas e Copa do Mundo'; },
    dia: () => { const d = dia.hoje(), f = dia.feito(d); return f ? `Você fez ${gols(f.l)} de ${N}` : doDia(d).nome; },
    chs: () => { const n = CHALLENGES.filter((c) => store.s.challenges[c.id]).length; return n ? `${n} de ${CHALLENGES.length} completos` : 'Missões, lances históricos e chefes'; },
    trave: () => (store.s.trave?.rec ? rec(store.s.trave.rec, 'acerto', 'acertos') : 'Só vale bola na trave de cima'),
    emba: () => (store.s.emba?.v === 2 && store.s.emba.rec ? rec(store.s.emba.rec, 'toque', 'toques') : 'Não deixe a bola cair'),
  },
  // nos atalhos de baixo só aparece o que é da pessoa: recorde ou o que ela deixou no meio. Explicação ali vira parede de texto
  jgTem(v) { const t = temporada.t, d = v === 'dia' && dia.hoje(); return v === 'temp' ? (copa.t && !copa.acabou) || (t && !temporada.acabou) : v === 'dia' ? dia.feito(d) : v === 'chs' ? CHALLENGES.some((c) => store.s.challenges[c.id]) : v === 'trave' ? store.s.trave?.rec : v === 'emba' ? store.s.emba?.v === 2 && store.s.emba.rec : false; },
  jgBotao(v, t) { return `<button class="modo" data-act="open" data-v="${v}"><i>${ICONE[v]}</i><span><b>${t}</b><small>${this.jgDiz[v].call(this)}</small></span></button>`; },
  jgAtalho(v, t, act = 'open') { return `<button class="modo at" data-act="${act}" data-v="${v}"><i>${ICONE[v]}</i><span><b>${t}${v === 'chs' ? this.chSelo() : v === 'amigo' ? this.amSelo() : ''}</b>${this.jgTem(v) ? `<small>${this.jgDiz[v].call(this)}</small>` : ''}</span></button>`; },
  // quatro modos em destaque e o resto em atalhos curtos: com dezesseis cartões iguais, quem chegava não sabia por onde começar. Campeonato em andamento sobe para o destaque
  jogarScreen() {
    this.g.menu('stadium'); const novo = store.s.st.kicks < 10, ev = this.tpFaixa(), meio = !!this.jgTem('temp'), A = [...(meio ? [] : [['temp', 'Copa e liga']]), ['dia', 'Desafio do dia'], ['chs', 'Desafios'], ['rank', 'Ranking da semana'], ['trave', 'Travessão'], ['emba', 'Embaixadinhas'], ['dois', 'Dois no mesmo celular'], ['train', 'Treino'], ['amigo', 'Amigos'], ['caderno', 'Caderno dos goleiros'], ...(ev ? [] : [['evento', 'Eventos']])].map((x) => this.jgAtalho(...x)), T = this.jgAtalho('tuto', 'Tutorial', 'aulaComeca');
    this.panel('Jogar', `${novo ? `<div class="modos um">${T}</div>` : ''}<div class="modos">${[['pen', 'Pênaltis'], ['fk', 'Faltas'], ['gol', 'Goleiro'], ['carr', 'Modo carreira']].map((x) => this.jgBotao(...x)).join('')}${meio ? `<div class="todo">${this.jgBotao('temp', 'Copa e liga')}</div>` : ''}</div>${ev}<div><h3>Mais modos</h3><div class="modos ats">${A.join('')}${novo ? '' : T}</div></div>`); $('.modo', $('#panel'))?.focus({ preventScroll: true });
  },
};
