// Telas das defesas históricas: a lista (na mesma tela dos lances), a história de cada uma, o placar e o resultado.
import { DEFESAS, defesaPor, sessaoDefesa, feitas, chuteD, bolaD, NIVEL, TENTA } from './defesas.js';
import { preview, GOAL } from './physics.js';
import { timeDe } from './lances.js';
import { store } from './store.js';
import { escudoImg } from './temporada-tela.js';
import { grupos } from './lances-tela.js';

const total = () => DEFESAS.reduce((a, d) => a + (feitas()[d.id] || 0), 0);
// o gol visto de trás, como a pessoa joga, com o ponto aonde a bola chegou e de onde o goleiro saiu
const memo = {}, arte = (d) => (memo[d.id] ||= (() => {
  const p0 = bolaD(d), s = chuteD(d), P = preview(p0, s.v, s.w, {}).filter((q) => q.z > -0.05), f = P[P.length - 1], X = (x) => 110 - x * 23, Y = (y) => 88 - y * 25, h = d.casa || 0, dx = Math.sign(f.x - h), lon = Math.abs(f.x - h), rede = Array.from({ length: 13 }, (_, i) => `M${X(-GOAL.hw + i * 0.61)} ${Y(GOAL.h)}V${Y(0)}`).join('') + Array.from({ length: 4 }, (_, i) => `M${X(-GOAL.hw)} ${Y(0.5 + i * 0.5)}H${X(GOAL.hw)}`).join('');
  const cx = X(h + dx * Math.min(lon * 0.35, 0.8)), cy = Y(Math.max(0.55, lon > 1.2 ? 0.55 + f.y * 0.3 : 0.9)), mx = X(f.x - dx * 0.1), my = Y(f.y);
  return `<svg viewBox="0 0 220 110" class="lcd" aria-hidden="true"><path d="${rede}" stroke="#fff" stroke-opacity=".22" stroke-width="1" fill="none"/><path d="M${X(-GOAL.hw)} ${Y(0)}V${Y(GOAL.h)}H${X(GOAL.hw)}V${Y(0)}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M${X(h)} ${Y(0.1)}L${cx} ${cy}L${mx} ${my}" fill="none" stroke="#0a2a5e" stroke-opacity=".6" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${X(f.x)}" cy="${my}" r="5" fill="#fff"/><circle cx="${X(f.x)}" cy="${my}" r="10" fill="none" stroke="var(--can)" stroke-width="2.5"/></svg>`;
})());

export const telaDefesas = {
  dfResumo() { return `${total()} de ${DEFESAS.length * 3} estrelas`; },
  dfLista() { const M = feitas(); return `<p class="sub" style="margin:0">${DEFESAS.length} defesas que viraram história. Agora o goleiro é você. ${this.dfResumo()}.</p>
      ${grupos(DEFESAS, 8, (d) => `<button data-act="dfAbre" data-v="${d.id}">${arte(d)}<strong>${d.nome}</strong><span>${d.quem}, ${d.ano}</span><small>${this.estrelas(M[d.id] || 0)}<img alt="${timeDe(d.eu).name}" src="${escudoImg(timeDe(d.eu), 72)}"></small></button>`)}`; },
  dfAbre(id) { this.sel.defesa = id; this.open('defesa'); },
  dfUm() {
    this.g.menu('stadium'); const d = defesaPor(this.sel.defesa) || DEFESAS[0], n = feitas()[d.id] || 0;
    this.panel(d.nome, `<div class="lcc">${arte(d)}</div><div><h3>${d.quem}, ${d.ano}</h3><p class="sub">${d.jogo}</p></div><p style="margin:0">${d.txt}</p>
      <div><h3>Suas estrelas</h3>${this.estrelas(n)}<ol class="lco"><li>Defenda o chute de ${d.bate}.</li><li>Defenda de novo, mais rápido.</li><li>Defenda sem o círculo vermelho${d.so ? '' : '. A bola pode ir para o outro lado'}.</li></ol></div>
      <p class="sub" style="margin:0">O canto exato e a roupa do goleiro são aproximados. São ${TENTA} tentativas${n && n < 3 ? `, e você continua da estrela ${n + 1}` : ''}.</p>`, { foot: `<button class="btn" data-act="dfJoga" data-v="${d.id}">Ir para o gol</button><button class="btn alt" data-act="dfVe" data-v="${d.id}">Ver como foi</button>` });
  },
  dfJoga(id) { this.dfVai(id); }, dfVe(id) { this.dfVai(id, true); },
  dfVai(id, demo) { const d = defesaPor(id); if (!d) return; this.sel.defesa = id; this.play(sessaoDefesa(d, demo)); },
  dfPlacar(s) { return `<div class="sb"><div class="n">${this.estrelas(Math.max(s.est0, s.est))}</div><div class="task">${s.dh.quem}, ${s.dh.ano}</div><div><small>${s.left} ${s.left === 1 ? 'tentativa' : 'tentativas'}</small></div></div>`; },
  dfChips(s) { return `<span>${s.dh.bate} ${s.dh.de ? 'cabeceia' : 'bate'}</span><span>${s.demo ? 'Como foi' : NIVEL[s.nv - 1]}</span>`; },
  // texto depois de cada defesa, com o que vem na próxima
  dfNota(s, n, como) { return n === 3 ? ['Defesa histórica!', `Igual a ${s.dh.quem}`] : [n === 2 ? 'Que defesa!' : 'Defendeu!', s.left ? `${como}. ${n === 1 ? 'Agora mais rápido' : 'Agora sem o círculo'}` : como]; },
  dfFim(s) {
    const d = s.dh, n = Math.max(s.est, s.est ? s.est0 : 0), i = DEFESAS.indexOf(d), M = feitas(), prox = [...DEFESAS.slice(i + 1), ...DEFESAS.slice(0, i)].find((x) => (M[x.id] || 0) < 3);
    return [`<h2>${['A bola entrou', 'Você defendeu', 'Que reflexo', 'Defesa histórica'][n]}</h2>${this.estrelas(n)}<p>${n === 3 ? `Você repetiu a defesa de ${d.quem}.` : n === 2 ? 'Para a terceira estrela, defenda sem o círculo: olhe para a bola.' : n === 1 ? 'Para a segunda estrela, defenda de novo, com menos tempo.' : `${d.dica}. Ver como foi ajuda.`}</p>${this.premioFim(s)}`, n && prox ? `<button class="btn" data-act="dfJoga" data-v="${prox.id}">Próxima: ${prox.nome}</button>` : ''];
  },
  dfTotal: total,
};
