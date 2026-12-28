// Telas da Copa do Mundo: escolha da seleção, grupos, chaveamento e fim. Entram na interface por Object.assign em ui.js.
import { copa, FASES, NA_FASE, LETRA, JOGOS, faseDe } from './copa.js';
import { temporada } from './temporada.js';
import { SEL, clubePor } from './clubes.js';
import { parecem } from './reserva.js';
import { store } from './store.js';
import { SHOP } from './data.js';
import { escudoImg } from './temporada-tela.js';
import { $ } from './util.js';
import { voz } from './voz.js';

export const est = (id) => { const s = SHOP.stadium.find((x) => x.id === id); return `${{ vila: 'na', bombonera: 'em', wembley: 'em' }[id] || 'no'} ${s.name}`; };
const COMO = ['Parou nos grupos', 'Oitavas', 'Quartas', 'Semifinal', 'Vice', 'Campeão'], img = (id, n = 52) => escudoImg(copa.time(id), n);
// ───── chaveamento: de cima e de baixo até a final, no meio ─────
const L = 340, CX = 79, CY = 47, VAO = 18, MEIO = 60, PAL = 156, xo = (i) => i * (CX + 8), xq = (i) => xo(i * 2) + (CX + 8) / 2, YF = 3 * (CY + VAO) + 4;
function caixa(j, x, y, w, h, eu, nomes) {
  const lh = h / 2, linha = (id, i) => { const yy = y + i * lh, m = yy + lh / 2, perdeu = j.g && j.v !== id, c = id && clubePor(id); if (!c) return `<rect x="${x}" y="${yy}" width="${w}" height="${lh}" class="vazio"/>`;
    return `<g class="${id === eu ? 'eu' : ''}${perdeu ? ' caiu' : ''}"><rect x="${x}" y="${yy}" width="${w}" height="${lh}"/><image href="${img(id)}" x="${x + 4}" y="${m - 9}" width="18" height="18"/><text x="${x + 27}" y="${m + 5.2}">${nomes ? c.name : c.s}</text>${j.g ? `<text class="pl" x="${x + w - 7}" y="${m + 5.4}">${j.g[id === j.a ? 0 : 1]}</text>` : ''}</g>`; };
  return `<g class="cx">${linha(j.a, 0)}${linha(j.b, 1)}<path class="meio" d="M${x} ${y + lh}h${w}"/></g>`;
}
export function chaveSVG(f, eu) {
  const H = YF * 2 + MEIO, meu = (j) => j && (j.a === eu || j.b === eu) && j.v === eu; let o = '', fio = '';
  for (const s of [0, 1]) { // s = 1: a metade de baixo, espelhada
    const y = (n, h = CY) => (s ? H - n - h : n), Y = (n) => (s ? H - n : n), O = f[0].slice(s * 4, s * 4 + 4), Q = f[1].slice(s * 2, s * 2 + 2), S = f[2][s], y1 = CY + VAO, y2 = 2 * y1;
    const liga = (x0, n0, x1, n1, ok) => { const m = (n0 + n1) / 2; fio += `<path class="${ok ? 'eu' : ''}" d="M${x0} ${Y(n0)}V${Y(m)}H${x1}V${Y(n1)}"/>`; };
    O.forEach((j, i) => { liga(xo(i) + CX / 2, CY, xq(i >> 1) + CX / 2, y1, meu(j)); o += caixa(j, xo(i), y(0), CX, CY, eu); }); Q.forEach((j, i) => { liga(xq(i) + CX / 2, y1 + CY, L / 2, y2, meu(j)); o += caixa(j, xq(i), y(y1), CX, CY, eu); }); liga(L / 2, y2 + CY, L / 2, YF, meu(S)); o += caixa(S, (L - CX) / 2, y(y2), CX, CY, eu);
    o += `<text class="fase" x="${L / 2}" y="${y(y1) + CY / 2 + 5}">Quartas</text><text class="fase" x="${(L - CX) / 4}" y="${y(y2) + CY / 2 + 5}">Semifinal</text>`;
  }
  o += `<rect class="moldura" x="${(L - PAL) / 2 - 3}" y="${YF - 3}" width="${PAL + 6}" height="${MEIO + 6}" rx="3"/>${caixa(f[3][0], (L - PAL) / 2, YF, PAL, MEIO, eu, true)}<text class="fase" x="${(L - PAL) / 4 - 2}" y="${YF + MEIO / 2 + 5}">Final</text>`;
  return `<svg class="chave" viewBox="-1 -1 ${L + 2} ${H + 2}" role="img" aria-label="Chaveamento da Copa"><g class="fio">${fio}</g>${o}</svg>`;
}

export const telaCopa = {
  // Temporada e Copa dividem a mesma entrada do menu
  compSeg(v) { return this.seg('setComp', v, [['temp', 'Temporada'], ['copa', 'Copa do Mundo']]); },
  setComp(v) { this.sel.comp = v; this.tempScreen(); $('.pb').scrollTop = 0; },
  compAtual() { return this.sel.comp ||= copa.t && !temporada.t ? 'copa' : !temporada.t && clubePor(store.s.equip.clube)?.div === SEL ? 'copa' : 'temp'; },
  copaScreen() {
    const t = copa.t; if (!t) return this.copaComeco(); if (copa.acabou) return this.copaBalanco();
    const m = copa.partida(), eu = copa.time(), k = copa.grupo, f = copa.chave(), lado = (c) => `<div><img src="${escudoImg(c, 132)}" alt=""><b>${c.name}</b></div>`, pos = m.fase ? 0 : copa.tabela(k).findIndex((x) => x.id === t.eu) + 1;
    const parou = t.jogo?.me ? `<p><strong>Parou em ${[...t.jogo.me].filter((x) => x === '1').length} a ${[...t.jogo.op].filter((x) => x === '1').length}.</strong> Continua daí.</p>` : '';
    this.panel('Copa do Mundo', `${this.compSeg('copa')}<div class="jogo"><p>${m.fase ? FASES[m.fase] : `Grupo ${LETRA[k]}, jogo ${t.r + 1} de 3`}</p><div class="vs">${lado(eu)}<i>x</i>${lado(m.c)}</div><p>${m.falta ? 'Disputa de faltas' : 'Disputa de pênaltis'}, ${est(m.est)}</p>${parecem(m.c, eu) ? `<p>Camisas parecidas: ${m.c.name} joga com o uniforme reserva.</p>` : ''}${m.fase ? '<p>Quem perde está fora.</p>' : ''}${parou}</div>
      ${m.fase ? `<div><h3>Chaveamento</h3>${chaveSVG(f, t.eu)}</div>` : `<div><h3>Seu grupo</h3>${this.copaTabela(k)}<p class="sub" style="margin:8px 0 0">${t.r ? `Você está em ${pos}º. ` : ''}Passam os dois primeiros de cada grupo e os quatro melhores terceiros. Vitória vale 3 pontos. Na morte súbita, 2 para quem ganha e 1 para quem perde.</p></div>${t.r ? `<div><h3>Resultados do grupo</h3>${this.copaJogos(k, t.r - 1)}</div>` : ''}`}
      ${this.copaGrupos(m.fase ? -1 : k)}${this.copaHist(t)}<button class="btn alt" data-act="copaSai">Desistir desta Copa</button>`, { foot: `<button class="btn" data-act="copaJoga">${t.jogo ? 'Continuar a partida' : m.fase ? `Jogar ${m.fase === 4 ? 'a final' : m.fase === 3 ? 'a semifinal' : `as ${FASES[m.fase].toLowerCase()}`}` : `Jogar contra ${m.c.name}`}</button>` });
  },
  copaTabela(k) { const eu = copa.t.eu, passa = copa.t.r >= 3 ? new Set(copa.chave()[0].flatMap((j) => [j.a, j.b])) : null; return `<table class="tab"><thead><tr><th></th><th>Seleção</th><th>P</th><th>J</th><th>V</th><th>SG</th></tr></thead><tbody>${copa.tabela(k).map((x, i) => `<tr class="${x.id === eu ? 'eu' : ''} ${(passa ? passa.has(x.id) : i < 2) ? 'sobe' : ''}"><td>${i + 1}</td><td><img src="${img(x.id)}" alt=""><span>${x.c.name}</span></td><td>${x.p}</td><td>${x.j}</td><td>${x.v}</td><td>${x.gp - x.gc > 0 ? '+' : ''}${x.gp - x.gc}</td></tr>`).join('')}</tbody></table>`; },
  copaJogos(k, r) { const eu = copa.t.eu; return `<div class="jgs">${copa.rodada(k, r).map((j) => `<div class="${j.a === eu || j.b === eu ? 'eu' : ''}"><span>${clubePor(j.a).name}</span><img src="${img(j.a)}" alt=""><b>${j.g[0]} x ${j.g[1]}</b><img src="${img(j.b)}" alt=""><span>${clubePor(j.b).name}</span></div>`).join('')}</div>`; },
  // todos os grupos, menos o que já está na tela
  copaGrupos(fora) { return `<details class="grs"><summary>${fora < 0 ? 'Fase de grupos' : 'Outros grupos'}</summary><div class="grd">${copa.t.g.map((_, k) => (k === fora ? '' : `<div><h3>Grupo ${LETRA[k]}</h3>${this.copaTabela(k)}</div>`)).join('')}</div></details>`; },
  copaHist(t) { return t?.hist?.length ? `<div><h3>Copas anteriores</h3><div class="jgs h">${t.hist.map((h) => `<div><span>Copa ${h.n}</span><b>${clubePor(h.eu).name}</b><span>${COMO[h.f]}</span></div>`).join('')}</div></div>` : ''; },
  copaComeco() {
    const c = clubePor(store.s.equip.clube), s = (this.sel.selecao ??= c?.div === SEL ? c.id : 'bra');
    this.panel('Copa do Mundo', `${this.compSeg('copa')}<p style="margin:0">São 24 seleções em seis grupos, e depois mata-mata até a final. São ${JOGOS} jogos até a taça, e cada fase é mais difícil.</p><div><h3>Sua seleção na Copa</h3><p class="sub">Vale só aqui. Seu time continua o mesmo no resto do jogo.</p><div class="teams g">${this.timesLista(SEL, s, 'copaSel')}</div></div>${this.copaHist(store.s.copa)}`, { foot: '<button class="btn" data-act="copaCria">Sortear os grupos</button>' });
  },
  copaSel(v) { this.sel.selecao = v; const y = $('.pb').scrollTop; this.copaComeco(); $('.pb').scrollTop = y; },
  copaCria() { copa.nova(this.sel.selecao); this.copaScreen(); $('.pb').scrollTop = 0; },
  copaSai() { this.modal('<h2>Desistir desta Copa?</h2><p>O sorteio e os resultados desta Copa se perdem. Títulos e histórico ficam.</p><div class="acts"><button class="btn" data-act="closeModal">Continuar nesta</button><button class="btn alt" data-act="copaSaiSim">Desistir</button></div>', () => this.closeModal()); },
  copaSaiSim() { copa.larga(); this.closeModal(); this.copaScreen(); $('.pb').scrollTop = 0; },
  copaJoga() { this.play(copa.sessao()); }, copaOutra() { copa.larga(); this.copaScreen(); $('.pb').scrollTop = 0; },
  copaBalanco() {
    const t = copa.t, e = copa.estado(), c = clubePor(copa.campea()), eu = copa.time();
    this.panel('Copa do Mundo', `${this.compSeg('copa')}<div class="jogo fim"><img src="${escudoImg(e.campeao ? eu : copa.time(c.id), 200)}" alt=""><h3>${e.campeao ? `${eu.name}: campeão do mundo` : `${c.name}: campeão`}</h3><p>${e.campeao ? 'O título virou uma estrela no escudo do seu time.' : `${eu.name} parou ${NA_FASE[e.saiu]}. ${e.saiu > 2 ? 'Faltou muito pouco.' : 'A próxima pode ser a sua.'}`}</p></div><div><h3>Chaveamento</h3>${chaveSVG(copa.chave(), t.eu)}</div>${e.saiu === 0 ? `<div><h3>Seu grupo</h3>${this.copaTabela(copa.grupo)}</div>` : ''}${this.copaGrupos(e.saiu === 0 ? copa.grupo : -1)}${this.copaHist(t)}`, { foot: '<button class="btn" data-act="copaOutra">Jogar outra Copa</button>' });
  },
  // fim da partida, na janela ao lado do jogador
  copaFim(s, win) {
    const f = s.fimLig, [a, b] = [s.so.me, s.so.op].map((l) => l.filter(Boolean).length), sub = s.so.me.length > 5 || s.so.op.length > 5, pos = !f.fase && copa.tabela(copa.grupo).findIndex((x) => x.id === copa.t.eu) + 1, fimG = !f.fase && copa.t.r === 3;
    if (f.campeao) voz.grito('#campeao');
    const t = f.campeao ? 'Campeão do mundo!' : !f.fase ? (win ? 'Vitória' : 'Derrota') : win ? { 1: 'Está nas quartas', 2: 'Está na semifinal', 3: 'Está na final' }[f.fase] : f.fase === 4 ? 'Vice da Copa' : 'Fora da Copa';
    const x = f.campeao ? `${s.eu.name} é campeão da Copa do Mundo.` : f.fase ? (win ? `${s.team.name} está fora.` : `${s.team.name} passou. O resto da Copa já aconteceu: veja quem foi campeão.`) : fimG ? (f.dentro ? `Terminou em ${pos}º no grupo e está nas oitavas.` : `Terminou em ${pos}º no grupo e não passou.`) : `Você está em ${pos}º no Grupo ${LETRA[copa.grupo]}.`;
    return `<h2>${t}</h2><div class="vs p"><img src="${escudoImg(s.eu, 132)}" alt=""><b>${a} a ${b}</b><img src="${escudoImg(s.team, 132)}" alt=""></div><p>${sub ? 'Decidido na morte súbita. ' : ''}${x}</p>`;
  },
};
export { faseDe };
