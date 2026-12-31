// O prêmio que está perto: no fim do jogo, a peça de Conquistas que andou nesta partida e já passou da metade. Só aparece quando andou, para não virar enfeite.
import { store } from './store.js';
import { PREMIOS } from './data.js';
import { fmt } from './util.js';
export const retrato = () => PREMIOS.map(([c, id]) => (store.has(c, id) ? null : store.anda(store.item(c, id))[0]));
export const telaRaros = {
  raroFim(s) {
    const L = s.pr0 ? PREMIOS.map(([c, id], i) => { if (s.pr0[i] == null || store.has(c, id)) return null; const x = store.item(c, id), [v, n] = store.anda(x); return v > s.pr0[i] && v / n >= 0.5 && v < n ? { c, x, v, n } : null; }).filter(Boolean).sort((a, b) => b.v / b.n - a.v / a.n) : [];
    if (!L.length) return ''; const { c, x, v, n } = L[0]; return `<button class="mfim" data-act="raroVe" data-v="${c}:${x.id}"><span>Prêmio perto: ${x.name}<small>${x.premio}</small></span><b>${fmt(v)} de ${fmt(n)}</b><div class="bar"><i style="width:${v / n * 100}%"></i></div></button>`;
  },
  raroVe(v) { this.sai(() => this.verPeca(v)); },
};
