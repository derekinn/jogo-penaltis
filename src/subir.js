// O nível certo: quem ganha sem esforço ouve um convite para subir, e quem só perde, um para descer. Nada muda sozinho.
// `niv` no progresso: l é o último nível escolhido (o jogo reabre nele) e q as vitórias seguidas nele, negativo para derrotas.
import { store } from './store.js';
import { LEVELS } from './keeper.js';
const SOBE = [2, 3, 3, 3], DESCE = 3, paga = (l) => Math.round(40 * LEVELS[l].mult);
export const telaSubir = {
  nvGuarda(l) { if (store.s.niv.l !== l) { store.s.niv = { l, q: 0 }; store.save(); } },
  // conta a partida que acabou e devolve o convite, se for a hora: [texto, botão]
  nvFim(s, win) {
    if (s.kind !== 'pen' || s.cup != null || s.lig || s.aula != null || s.est) return ['', '']; const l = s.level, N = store.s.niv.l === l ? store.s.niv : (store.s.niv = { l, q: 0 });
    N.q = win ? Math.max(0, N.q) + 1 : Math.min(0, N.q) - 1; store.save(); const a = Math.abs(N.q), de = LEVELS[l].name, bt = (v, t) => `<button class="btn" data-act="nvVai" data-v="${v}">${t} ${LEVELS[v].name}</button>`;
    // recusou o convite: ele volta só depois de mais três
    if (win && l < 4 && a >= SOBE[l] && (a - SOBE[l]) % 3 === 0) return [`<p class="nv">${a === 2 ? 'Duas' : a === 3 ? 'Três' : a} vitórias seguidas no ${de}. No ${LEVELS[l + 1].name}, ganhar paga ${paga(l + 1)} moedas em vez de ${paga(l)}.</p>`, bt(l + 1, 'Subir para o')];
    if (!win && l > 0 && a >= DESCE && a % DESCE === 0) return [`<p class="nv">O ${de} está duro. No ${LEVELS[l - 1].name} dá para acertar a mão e voltar.</p>`, bt(l - 1, 'Tentar no')];
    return ['', ''];
  },
  nvVai(v) { const t = this.g.ses?.team; this.sel.level = +v; this.nvGuarda(+v); this.sel.mode = 'amistoso'; if (t) this.play({ kind: 'pen', team: t, keeper: t.k, level: +v }); else this.playPen(); },
};
