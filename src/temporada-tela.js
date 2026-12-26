// Telas da temporada e escolha do time. Entram na interface por Object.assign em ui.js.
import { temporada, RODADAS, SOBEM, CAEM } from './temporada.js';
import { DIVS, SEL, ABAS, clubePor, daDiv, meuTime } from './clubes.js';
import { parecem } from './reserva.js';
import { store } from './store.js';
import { escudoURL } from './escudo.js';
import { SHOP } from './data.js';
import { $, esc, fmt } from './util.js';

const cache = new Map();
export const escudoImg = (c, n = 88) => { const k = JSON.stringify(c.esc) + n; if (!cache.has(k)) { if (cache.size > 200) cache.clear(); cache.set(k, escudoURL(c.esc, n)); } return cache.get(k); };
const nomeDe = (c) => esc(c.name || 'Seu time'), ord = (n) => `${n}º`;
const placar = (g) => (g ? `${g[0]} x ${g[1]}` : 'x');

export const telaTemporada = {
  tempScreen() {
    this.g.menu('stadium'); if (this.compAtual() === 'copa') return this.copaScreen(); const t = temporada.t, eu = this.g.time(); if (!t) return this.tempComeco(eu);
    if (temporada.acabou) return this.tempBalanco();
    const m = temporada.partida(), D = DIVS[t.div], T = temporada.tabela(), casa = m.casa ? eu : m.c, fora = m.casa ? m.c : eu, est = SHOP.stadium.find((x) => x.id === (m.casa || m.c.casa ? m.est : ''));
    const lado = (c) => `<div><img src="${escudoImg(c, 132)}" alt=""><b>${nomeDe(c)}</b></div>`;
    this.panel(D.nome, `${this.compSeg('temp')}<div class="jogo"><p>Rodada ${t.r + 1} de ${RODADAS}</p><div class="vs">${lado(casa)}<i>x</i>${lado(fora)}</div><p>${m.falta ? 'Disputa de faltas' : 'Disputa de pênaltis'}, ${m.casa ? 'em casa' : 'fora de casa'}${est ? `, ${{ vila: 'na', bombonera: 'em', wembley: 'em' }[est.id] || 'no'} ${est.name}` : ''}</p>${parecem(m.c, eu) ? `<p>${!m.casa && clubePor(eu.id) ? 'Camisas parecidas: você joga com o uniforme reserva.' : `Camisas parecidas: ${nomeDe(m.c)} joga com o uniforme reserva.`}</p>` : ''}${t.jogo && t.jogo.me ? `<p><strong>Parou em ${[...t.jogo.me].filter((x) => x === '1').length} a ${[...t.jogo.op].filter((x) => x === '1').length}.</strong> Continua daí.</p>` : ''}</div>
      <div><h3>Classificação</h3>${this.tempTabela(T, t)}<p class="sub" style="margin:8px 0 0">${t.div === 1 ? `Os ${SOBEM} primeiros sobem para o Mundial.` : t.div === SEL ? 'O primeiro leva a taça.' : `O primeiro é campeão do mundo. Os ${CAEM} últimos caem para a Série A.`} Vitória vale 3 pontos. Na morte súbita, 2 para quem ganha e 1 para quem perde.</p></div>
      ${t.r ? `<div><h3>Resultados da rodada ${t.r}</h3>${this.tempJogos(t.r - 1)}</div>` : ''}
      <div><h3>Seu time</h3>${this.timeCartao(eu)}</div>${this.tempHist(t)}
      <button class="btn alt" data-act="tempNova">Começar outra temporada</button>`, { foot: `<button class="btn" data-act="tempJoga">${t.jogo ? 'Continuar a partida' : `Jogar a rodada ${t.r + 1}`}</button>` });
  },
  tempTabela(T, t) { return `<table class="tab"><thead><tr><th></th><th>Time</th><th>P</th><th>J</th><th>V</th><th>SG</th></tr></thead><tbody>${T.map((x, i) => `<tr class="${x.i ? '' : 'eu'} ${i < (t.div === 1 ? SOBEM : 1) ? 'sobe' : !t.div && i >= T.length - CAEM ? 'cai' : ''}"><td>${i + 1}</td><td><img src="${escudoImg(x.c, 52)}" alt=""><span>${nomeDe(x.c)}</span></td><td>${x.p}</td><td>${x.j}</td><td>${x.v}</td><td>${x.gp - x.gc > 0 ? '+' : ''}${x.gp - x.gc}</td></tr>`).join('')}</tbody></table>`; },
  tempJogos(r) { return `<div class="jgs">${temporada.rodada(r).map((j) => { const [a, b] = [j.a, j.b].map((i) => temporada.time(i)); return `<div class="${j.a && j.b ? '' : 'eu'}"><span>${nomeDe(a)}</span><img src="${escudoImg(a, 52)}" alt=""><b>${placar(j.g)}</b><img src="${escudoImg(b, 52)}" alt=""><span>${nomeDe(b)}</span></div>`; }).join('')}</div>`; },
  tempHist(t) { return t.hist.length ? `<div><h3>Temporadas anteriores</h3><div class="jgs h">${t.hist.map((h) => `<div><span>Temporada ${h.n}</span><b>${DIVS[h.div].curto}</b><span>${h.pos === 1 ? 'Campeão' : `${ord(h.pos)} lugar`}</span></div>`).join('')}</div></div>` : ''; },
  timeCartao(c) { return `<div class="teams um"><button data-act="open" data-v="times"><img src="${escudoImg(c)}" alt=""><span>${nomeDe(c)}<small>${clubePor(c.id) ? DIVS[c.div].nome : 'Montado por você no vestiário'}</small></span><em>Trocar</em></button></div>`; },
  tempComeco(eu) {
    const d = (this.sel.div ??= temporada.inicio());
    this.panel('Temporada', `${this.compSeg('temp')}<p style="margin:0">Nove rodadas, uma de pênaltis e outra de faltas. Na Série A, os dois primeiros vão para o Mundial.</p><div><h3>Seu time</h3>${this.timeCartao(eu)}</div><div><h3>O que disputar</h3>${this.seg('tempDiv', d, ABAS.filter(([v]) => v !== SEL))}<p class="sub" style="margin:8px 0 0">${{ 0: 'Contra Real Madrid, Barcelona e outros gigantes. O mais difícil.', 1: 'Contra Flamengo, Palmeiras e os grandes do país. O melhor lugar para começar.' }[d]}</p></div>${store.s.temp?.hist ? this.tempHist(store.s.temp) : ''}`, { foot: '<button class="btn" data-act="tempCria">Começar a temporada</button>' });
  },
  tempDiv(v) { this.sel.div = +v; this.tempScreen(); }, tempCria() { temporada.nova(this.sel.div); this.sel.div = null; this.tempScreen(); $('.pb').scrollTop = 0; },
  tempNova() { this.modal('<h2>Começar outra temporada?</h2><p>A temporada de agora termina aqui e a tabela dela se perde. Títulos e histórico ficam.</p><div class="acts"><button class="btn" data-act="closeModal">Continuar nesta</button><button class="btn alt" data-act="tempNovaSim">Começar outra</button></div>', () => this.closeModal()); },
  tempNovaSim() { const { n, hist, tit } = store.s.temp; store.s.temp = { n, hist, tit }; store.save(); this.closeModal(); this.sel.div = null; this.tempScreen(); $('.pb').scrollTop = 0; },
  tempJoga() { this.play(temporada.sessao()); },
  tempBalanco() {
    const t = temporada.t, pos = temporada.posicao(), para = temporada.destino(), D = DIVS[t.div];
    this.panel(D.nome, `${this.compSeg('temp')}<div class="jogo fim"><img src="${escudoImg(this.g.time(), 200)}" alt=""><h3>${pos === 1 ? `Campeão ${t.div ? 'da ' + D.nome : 'do mundo'}` : para < t.div ? 'Subiu para o Mundial' : para > t.div ? 'Caiu para a Série A' : `${ord(pos)} lugar`}</h3><p>${pos === 1 ? 'O título virou uma estrela no seu escudo.' : para > t.div ? 'Dá para voltar já na próxima.' : para < t.div ? 'Os adversários agora são mais fortes.' : pos < 5 ? 'Faltou pouco. A próxima pode ser a sua.' : 'A próxima pode ser a sua.'}</p></div><div><h3>Classificação final</h3>${this.tempTabela(temporada.tabela(), t)}</div>${this.tempHist(t)}`, { foot: `<button class="btn" data-act="${t.div === SEL ? 'tempCopa' : 'tempProxima'}">${t.div === SEL ? 'Ir para a Copa do Mundo' : para === t.div ? 'Jogar de novo' : para ? 'Começar na Série A' : 'Começar o Mundial'}</button>${pos === 1 || para === t.div ? '<button class="btn alt" data-act="tempOutra">Outra disputa</button>' : ''}` });
  },
  tempOutra() { this.tempNovaSim(); }, tempCopa() { this.sel.comp = 'copa'; this.tempNovaSim(); },
  tempProxima() { temporada.nova(temporada.destino()); this.tempScreen(); $('.pb').scrollTop = 0; },
  // fim da partida, na janela ao lado do jogador
  tempFim(s, win) {
    const f = s.fimLig, [a, b] = [s.so.me, s.so.op].map((l) => l.filter(Boolean).length), sub = s.so.me.length > 5 || s.so.op.length > 5;
    return `<h2>${win ? 'Vitória' : 'Derrota'}</h2><div class="vs p"><img src="${escudoImg(this.g.time(), 132)}" alt=""><b>${a} a ${b}</b><img src="${escudoImg(s.team, 132)}" alt=""></div><p>${sub ? `Decidido na morte súbita: ${win ? '2 pontos' : '1 ponto'}. ` : win ? '3 pontos. ' : ''}${f.antes && f.pos < f.antes ? 'Subiu para o' : f.antes && f.pos > f.antes ? 'Caiu para o' : 'Você está em'} ${ord(f.pos)} lugar${f.fim ? '' : ` na ${temporada.t.div === 1 ? 'Série A' : 'tabela'}`}.</p>${f.fim ? '<p><strong>Foi a última rodada.</strong></p>' : ''}`;
  },
  tempVolta() { this.resume(); this.wipe(() => { const c = this.g.ses?.copa; this.g.quit(); this.home(); this.sel.comp = c ? 'copa' : 'temp'; this.open('temp'); }); },

  // ───── escolha do time ─────
  timesScreen() {
    const e = store.s.equip, c = clubePor(e.clube), d = this.sel.tdiv ?? (c ? c.div : 1), meu = meuTime({ ...e, clube: '' }); this.g.menu('body');
    this.panel('Seu time', `<div class="teams"><button data-act="setTime2" data-v="" aria-pressed="${!c}"><img src="${escudoImg(meu)}" alt=""><span>${nomeDe(meu)}<small>Montado por você no vestiário</small></span></button></div>${this.seg('timesDiv', d, ABAS)}<div class="teams g">${this.timesLista(d, e.clube, 'setTime2')}</div>`);
  },
  timesLista(d, atual, act) { return daDiv(+d).sort((a, b) => b.f - a.f).map((x) => `<button data-act="${act}" data-v="${x.id}" aria-pressed="${x.id === atual}"><img src="${escudoImg(x)}" alt=""><span>${x.name}</span></button>`).join(''); },
  timesDiv(v) { this.sel.tdiv = +v; const y = $('.pb').scrollTop; this.timesScreen(); $('.pb').scrollTop = y; },
  setTime2(v) { store.s.equip.clube = v; this.dressed('clube'); const y = $('.pb').scrollTop; this.timesScreen(); $('.pb').scrollTop = y; this.sel.div = null; },
};
