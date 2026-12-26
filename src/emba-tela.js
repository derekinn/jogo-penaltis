// Tela das embaixadinhas: abre ao tocar no jogador do menu. Entra na interface por Object.assign em ui.js.
import { Emba, embaixada, moedas } from './emba.js';
import { store } from './store.js';
import { turma } from './turma.js';
import { sfx } from './audio.js';
import { vibra } from './vibra.js';
import { $, fmt } from './util.js';

const PERTO = { certo: 'Certinho!', cedo: 'Um pouco cedo', tarde: 'Quase escapou' };
export const telaEmba = {
  emCartao() { const t = embaixada.s(); $('#emAbre').innerHTML = `<b>Embaixadinhas</b><small>${t.rec ? `Recorde: ${fmt(t.rec)}` : 'Toque no jogador'}</small>`; },
  emScreen() {
    $('#menu').classList.add('off'); $('#panel').hidden = true; $('#wallet').hidden = true; $('#emba').hidden = false; this.panelOpen = false; this.g.spinY = 0; this.g.em = new Emba(); this.g.menu('emba'); this.emN(0); $('#emRec').textContent = this.emFrase(); this.emDiz('Toque na tela para começar', 'Bata quando o aro fechar na bola'); $('#emba [data-act=back]').focus({ preventScroll: true });
  },
  emFecha() { $('#emba').hidden = true; if (this.g.em) { if (this.g.em.estado === 'vai') this.emAcabou(this.g.em); this.g.em = null; } },
  emFrase() { const r = embaixada.s().rec; return r ? `Recorde: ${fmt(r)}` : ''; },
  emN(n) { const e = $('#emN'); e.textContent = n; e.classList.remove('bate'); void e.offsetWidth; if (n) e.classList.add('bate'); },
  emDiz(a, b = '') { $('#emDiz').innerHTML = a ? `<strong>${a}</strong>${b ? `<span>${b}</span>` : ''}` : ''; },
  // um toque em qualquer lugar da tela, ou a barra de espaço
  emToca() {
    const e = this.g.em; if (!e) return; const era = e.parado, q = e.toca(); if (era) return this.emDiz(''); if (!q) return;
    if (q === 'comeca') { this.emN(0); this.emDiz(''); sfx.kick(0.25, true); this.emNovo = false; return; }
    if (q === 'ar') { sfx.step(); return this.emDiz('No vento'); }
    this.emN(e.n); sfx.kick(q === 'certo' ? 0.45 : 0.25, true); vibra.faz('toque'); if (q === 'certo') sfx.tick(Math.min(1.6, 0.4 + e.n * 0.012)); this.emDiz(e.n < 4 || q !== 'certo' ? PERTO[q] : '');
    if (e.n === 25) this.emDiz('Agora sem o aro'); const r = embaixada.s().rec; if (r && e.n === r + 1 && !this.emNovo) { this.emNovo = true; this.emDiz('Novo recorde!'); sfx.cheer(0.9); vibra.faz('gol'); this.g.world.excite(1); } else if (e.n > 25 && e.n % 25 === 0) { this.emDiz(`${e.n}!`); sfx.cheer(0.6); this.g.world.excite(0.8); }
  },
  emEvento(o, e) {
    if (o === 'quica') return sfx.step(); if (o !== 'caiu') return; const [novo, c] = this.emAcabou(e); sfx.deny(); if (novo && e.n > 4) sfx.cheer(0.7);
    this.emDiz(novo && e.n ? 'Novo recorde!' : e.n ? 'A bola caiu' : 'Espere a bola descer', `${c ? `+${c} moedas. ` : ''}Toque para tentar de novo`); $('#emRec').textContent = this.emFrase();
  },
  // guarda o resultado uma vez só
  emAcabou(e) { if (e.guardado) return [false, 0]; e.guardado = true; const novo = embaixada.fim(e.n), c = moedas(e.n), ev = c ? store.add(c, c) : []; store.save(); this.toasts([...(Array.isArray(ev) ? ev : []), ...store.achieve()]); if (novo) turma.atualiza(); return [novo, c]; },
  emPausa() { const e = this.g.em; if (e && e.estado === 'vai' && !e.parado) { e.parado = true; this.emDiz('Parado', 'Toque para continuar'); } },
  // o aro fecha até o tamanho da bola na hora certa
  emAro(p, r, k, f = 1) { const a = $('#emAro'); a.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%) scale(${((1 + (1 - k) * 1.5) * r / 50).toFixed(3)})`; a.style.opacity = k > 0 ? (0.35 + k * 0.65) * f : 0; a.classList.toggle('ja', k > 0.88); },
};
