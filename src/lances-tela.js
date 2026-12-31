// Telas dos lances especiais: a lista, a história de cada um, o placar e o resultado. Entram na interface por Object.assign em ui.js.
import { LANCES, lancePor, sessaoLance, guia, bolaDe, barreiraDe, timeDe, TENTATIVAS, IGUAL } from './lances.js';
import { DEFESAS } from './defesas.js';
import { SHOTS } from './shots.js';
import { store } from './store.js';
import { escudoImg } from './temporada-tela.js';
import { clamp } from './util.js';

const meus = () => store.s.lances || {}, soma = () => LANCES.reduce((a, l) => a + (meus()[l.id] || 0), 0);
export const metros = (m) => (m < 1 ? `${Math.max(1, Math.round(m * 10)) * 10} cm` : `${m.toFixed(1).replace('.', ',')} m`);
// desenho do lance visto por trás da bola: gol, barreira e o caminho da bola
function desenho(l) {
  const b = bolaDe(l), G = guia(l), d = Math.hypot(b.x, b.z), az = Math.atan2(b.x, b.z), D = d + 13, H = 7, cx = Math.sin(az) * D, cz = Math.cos(az) * D, pit = Math.atan2(H - 1, D);
  const P = (x, y, z) => { const X = x - cx, Z = z - cz, u = X * Math.cos(az) - Z * Math.sin(az), w = -(X * Math.sin(az) + Z * Math.cos(az)), v = y - H, f = w * Math.cos(pit) - v * Math.sin(pit); return [u / f, -(v * Math.cos(pit) + w * Math.sin(pit)) / f]; };
  const cam = G.pts.map((p) => P(p.x, p.y, p.z)), gol = [[-3.66, 0], [-3.66, 2.44], [3.66, 2.44], [3.66, 0]].map(([x, y]) => P(x, y, 0)), men = barreiraDe(l).map((m) => [P(m.x, 0, m.z), P(m.x, 1.8, m.z)]), T = [...cam, ...gol, ...men.flat()], x0 = Math.min(...T.map((p) => p[0])), x1 = Math.max(...T.map((p) => p[0])), y0 = Math.min(...T.map((p) => p[1])), y1 = Math.max(...T.map((p) => p[1])), k = Math.min(196 / (x1 - x0), 92 / (y1 - y0)), ox = 110 - (x0 + x1) / 2 * k, oy = 55 - (y0 + y1) / 2 * k, q = ([x, y]) => `${(x * k + ox).toFixed(1)} ${(y * k + oy).toFixed(1)}`, xy = (p) => q(p).split(' '), e = clamp(k * 0.32 / D, 2, 9);
  const fim = xy(cam[cam.length - 1]), ini = xy(cam[0]);
  return `<svg viewBox="0 0 220 110" class="lcd" aria-hidden="true">${men.map(([a, c]) => `<path d="M${q(a)}L${q(c)}" stroke="#0a2a5e" stroke-opacity=".55" stroke-width="${e * 1.7}" stroke-linecap="round"/>`).join('')}<path d="M${gol.map(q).join('L')}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M${cam.map(q).join('L')}" fill="none" stroke="var(--can)" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 6"/><circle cx="${fim[0]}" cy="${fim[1]}" r="5" fill="none" stroke="var(--can)" stroke-width="2.500"/><circle cx="${ini[0]}" cy="${ini[1]}" r="4.500" fill="#fff"/></svg>`;
}
// os que chegaram por último vêm primeiro na lista, separados: no fim de uma tela comprida ninguém os veria
export const grupos = (L, n, carta) => [['Novos', L.slice(n)], ['Os primeiros', L.slice(0, n)]].map(([t, x]) => `<h3>${t}</h3><div class="chs lcs">${x.map(carta).join('')}</div>`).join('');
const memo = {}, arte = (l) => (memo[l.id] ||= desenho(l));

export const telaLances = {
  lcResumo() { const n = soma() + this.dfTotal(), t = (LANCES.length + DEFESAS.length) * 3; return n ? `${n} de ${t} estrelas` : 'Gols e defesas que todo mundo lembra'; },
  setLc(v) { this.sel.lc = v; this.lcScreen(); },
  lcScreen() {
    this.g.menu('stadium'); const M = meus();
    const abas = this.seg('setLc', this.sel.lc || 'gols', [['gols', 'Gols'], ['defesas', 'Defesas']]); if (this.sel.lc === 'defesas') return this.panel('Lances especiais', abas + this.dfLista(), { full: true });
    this.panel('Lances especiais', `${abas}<p class="sub" style="margin:0">${LANCES.length} cobranças famosas para repetir. ${soma()} de ${LANCES.length * 3} estrelas.</p>
      ${grupos(LANCES, 18, (l) => `<button data-act="lcAbre" data-v="${l.id}">${arte(l)}<strong>${l.nome}</strong><span>${l.quem}, ${l.ano}</span><small>${this.estrelas(M[l.id] || 0)}<img alt="${timeDe(l.eu).name}" src="${escudoImg(timeDe(l.eu), 72)}"></small></button>`)}`, { full: true });
  },
  lcAbre(id) { this.sel.lance = id; this.open('lance'); },
  lcUm() {
    this.g.menu('stadium'); const l = lancePor(this.sel.lance) || LANCES[0], n = meus()[l.id] || 0;
    this.panel(l.nome, `<div class="lcc">${arte(l)}</div><div><h3>${l.quem}, ${l.ano}</h3><p class="sub">${l.jogo}</p></div><p style="margin:0">${l.txt}</p>
      <div><h3>Suas estrelas</h3>${this.estrelas(n)}<ol class="lco"><li>Faça o gol.</li><li>Coloque a bola perto do círculo azul${l.baixo ? ', passando por baixo da barreira' : ''}.</li><li>Acerte o círculo e siga a linha azul.</li></ol></div>
      <p class="sub" style="margin:0">${l.bola ? 'O lugar da falta e a barreira são aproximados.' : 'A altura e o canto exatos são aproximados.'} São ${TENTATIVAS} tentativas.</p>`, { foot: `<button class="btn" data-act="lcJoga" data-v="${l.id}">Bater ${l.bola ? 'a falta' : 'o pênalti'}</button><button class="btn alt" data-act="lcVe" data-v="${l.id}">Ver o lance antes</button>` });
  },
  lcJoga(id) { this.lcBate(id); }, lcVe(id) { this.lcBate(id, true); },
  lcBate(id, demo) { const l = lancePor(id); if (!l) return; this.sel.lance = id; this.play(sessaoLance(l, demo)); },
  // o chute do lance já vem escolhido; a pessoa pode trocar
  lcChute(l) { this.shot(l.ref[0], null, true); },
  lcPlacar(s) { return `<div class="sb"><div class="n">${this.estrelas(s.est)}</div><div class="task">${s.lance.quem}, ${s.lance.ano}</div><div><small>${s.left} ${s.left === 1 ? 'chute' : 'chutes'}</small></div></div>`; },
  lcDica(v) { const l = this.g.ses?.lance; return !l ? '' : v === l.ref[0] ? `${l.dica}.` : `O original foi de ${SHOTS[l.ref[0]].name.toLowerCase()}. ${SHOTS[v].tip}`; },
  // texto depois de cada gol, com o que faltou para a próxima estrela
  lcNota(l, n) {
    if (n.est === 3) return ['Igual ao original!', `${metros(n.fim)} do ponto onde ${l.quem} colocou`]; if (n.est === 2) return ['Quase igual!', n.fim > IGUAL ? `${metros(n.fim)} do ponto original` : 'No lugar certo, por outro caminho'];
    return ['Gol!', n.passou ? `Entrou a ${metros(n.fim)} do ponto original` : 'Faltou passar por baixo da barreira'];
  },
  lcFim(s) {
    const l = s.lance, n = s.est, i = LANCES.indexOf(l), M = meus(), prox = [...LANCES.slice(i + 1), ...LANCES.slice(0, i)].find((x) => (M[x.id] || 0) < 3);
    const h = `<h2>${['Não foi dessa vez', 'Valeu o gol', 'Quase igual', 'Igual ao original'][n]}</h2>${this.estrelas(n)}<p>${n === 3 ? `Você repetiu o lance de ${l.quem}.` : n === 2 ? 'Para a terceira estrela, acerte o círculo e siga a linha azul do começo ao fim.' : n === 1 ? `Para a segunda estrela, ${l.baixo ? 'passe por baixo da barreira e ' : ''}coloque a bola perto do círculo azul.` : 'Siga a linha azul e mire no círculo. Ver o lance antes ajuda.'}</p>`;
    return [h, n && prox ? `<button class="btn" data-act="lcJoga" data-v="${prox.id}">Próximo: ${prox.nome}</button>` : ''];
  },
};
