// Telas dos desafios por capítulo e da Sobrevivência. Entram na interface por Object.assign em ui.js.
import { CHALLENGES } from './data.js';
import { CAPITULOS } from './desafios.js';
import { sobrevive, VANTAGENS, VIDAS, CHEFE } from './sobrevive.js';
import { store } from './store.js';
import { sfx } from './audio.js';
import { $, fmt } from './util.js';

const rodadas = (n) => (n === 1 ? '1 rodada' : n + ' rodadas'), faltam = (n) => (n === 1 ? 'Falta 1' : `Faltam ${n}`);
export const telaDesafios = {
  // aviso no menu para quem ainda não viu os capítulos novos
  chSelo() { const C = store.s.challenges, novo = !store.s.sobre && CHALLENGES.slice(0, 18).every((c) => C[c.id]) && !CHALLENGES.slice(18).some((c) => C[c.id]); return novo || !store.s.lances ? '<em>novos</em>' : ''; },
  chScreen() {
    this.g.menu('stadium'); const C = store.s.challenges, open = CHALLENGES.findIndex((c) => !C[c.id]), T = sobrevive.s(), cap = CAPITULOS.find((c) => c.id === this.sel.cap) || CAPITULOS.find((c) => open >= c.de && open < c.ate) || CAPITULOS[2];
    const L = CHALLENGES.slice(cap.de, cap.ate), feitos = L.filter((c) => C[c.id]).length, est = L.reduce((a, c) => a + (C[c.id] || 0), 0);
    this.panel('Desafios', `<button class="sobre" data-act="open" data-v="sobre"><span><b>Sobrevivência</b><small>${T.rec ? `Seu recorde: ${rodadas(T.rec)}` : 'Rodadas que não acabam, chefes e três vidas'}</small></span><i>Jogar</i></button>
      <button class="sobre lcb" data-act="open" data-v="lances"><span><b>Lances especiais</b><small>${this.lcResumo()}</small></span><i>Ver</i></button>
      ${this.seg('setCap', cap.id, CAPITULOS.map((c) => [c.id, c.nome]))}
      <p class="sub" style="margin:0">${feitos} de ${L.length} completos, ${est} de ${L.length * 3} estrelas.${cap.oque ? ` Prêmio do capítulo: ${cap.oque}.` : ''}${open >= 0 && open < cap.de ? ` Abre depois do capítulo ${CAPITULOS[cap.id - 2].nome}.` : ''}</p>
      <div class="chs">${L.map((c, j) => { const i = cap.de + j, ok = C[c.id], lock = !ok && open >= 0 && i > open + 1; return `<button data-act="playCh" data-v="${i}" ${lock ? 'disabled' : ''} class="${i === open ? 'next' : ''}"><strong>${c.name}</strong><span>${lock ? 'Complete os anteriores para liberar.' : c.desc}</span><small>${ok ? this.estrelas(ok) : `<span>${c.tempo ? `${c.tempo} segundos` : `${c.tries} tentativas`}</span>`}<span style="display:flex;gap:5px;align-items:center;font-size:15px"><i class="coin" style="width:15px;height:15px"></i>${fmt(c.prize)}</span></small></button>`; }).join('')}</div>`, { full: true });
  },
  setCap(v) { this.sel.cap = +v; this.chScreen(); },
  playCh(i) { this.sel.cap = 0; this.play({ kind: 'desafio', ch: CHALLENGES[i] }); },
  // prêmio de capítulo ou de Sobrevivência, no fim do jogo
  premioFim(s) { return s.premios?.length ? `<p><strong>${s.premios.map((p) => p.t).join('. ')}.</strong> Está liberado no Vestiário e loja.</p>` : ''; },

  // ───── Sobrevivência ─────
  sbScreen() {
    this.g.menu('stadium'); const t = sobrevive.s();
    this.panel('Sobrevivência', `<div class="big"><div><b>${t.rec}</b><span>recorde</span></div><div><b>${fmt(t.pts)}</b><span>mais pontos</span></div><div><b>${t.n}</b><span>${t.n === 1 ? 'partida' : 'partidas'}</span></div></div>
      <div><h3>Cada rodada pede uma coisa</h3><p class="sub">Gol de curva, alvo que se mexe, travessão, pouco tempo. É sorteio, e fica mais difícil. São ${VIDAS} vidas.</p></div>
      <div><h3>Um chefe a cada ${CHEFE} rodadas</h3><p class="sub">Passou por ele, escolha uma vantagem: vida extra, goleiro cansado, segunda chance e outras.</p></div>
      ${t.rec < 10 ? '<div><h3>Prêmio</h3><p class="sub">Quem passa da rodada 10 ganha o rastro Raio roxo.</p></div>' : ''}`, { foot: '<button class="btn" data-act="sbJoga">Começar</button>' });
  },
  sbJoga() { this.play({ kind: 'sobre' }); },
  sbPlacar(s) {
    const c = s.ch || s.passou, d = c ? c.desc : ''; return `<div class="sb"><div class="n"><i>Rodada</i>${s.ch || !s.passou ? s.stage : s.stage - 1}</div><div class="task">${d}${c?.need > 1 && s.ch ? ` <b>${s.got} de ${c.need}</b>` : ''}</div><div><span class="dots" role="img" aria-label="${s.lives} vidas">${Array.from({ length: Math.max(VIDAS, s.lives) }, (_, i) => `<i class="${i < s.lives ? 'g' : ''}"></i>`).join('')}</span></div></div>`;
  },
  sbChips(s) { return (s.kind === 'sobre' && s.tempo > 0 ? `<span class="rel"><b id="relogio">${Math.ceil(s.tempo)}</b> s</span>` : '') + Object.entries(s.van || {}).map(([v, n]) => `<span>${VANTAGENS[v].nome}${n < 20 ? `, ${n}` : ''}</span>`).join(''); },
  relogio(n) { const e = $('#relogio'); if (e) { e.textContent = n; e.closest('div,span').classList.toggle('corre', n < 6); } },
  sbEscolhe(s, cb) {
    this.sbCb = cb; $('#splash').innerHTML = ''; sfx.cheer(0.6); this.modal(`<h2>Chefe vencido</h2><p>Escolha uma vantagem para a rodada ${s.stage}.</p><div class="van">${s.escolha.map((v) => `<button data-act="sbPega" data-v="${v}"><b>${VANTAGENS[v].nome}</b><span>${VANTAGENS[v].desc}</span></button>`).join('')}</div>`, () => {}, true);
  },
  sbPega(v) { const cb = this.sbCb; if (!cb) return; this.sbCb = null; $('#modal').hidden = true; this.mBack = null; sfx.coin(3); cb(v); },
  sbFim(s) {
    const t = sobrevive.s(), n = s.stage - 1; return `<h2>${s.record ? 'Novo recorde' : 'Fim da linha'}</h2><div class="res"><b>${rodadas(n)}</b><span>${fmt(s.points)} pontos</span></div><p>${s.record ? `${s.goals} ${s.goals === 1 ? 'gol' : 'gols'} em ${s.kicks} chutes.` : `${faltam(Math.max(1, t.rec - n + 1))} para bater o seu recorde de ${t.rec}.`}${s.ch ? ` Parou em: ${s.ch.desc}` : ''}</p>${this.premioFim(s)}`;
  },
};
