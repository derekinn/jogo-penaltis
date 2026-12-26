// Embaixadinhas: um toque na tela, um toque do pé na bola. Só as regras e o tempo da bola; o desenho está em game.js e human.js.
import { store } from './store.js';
import { clamp, lerp } from './util.js';

export const PE = 0.42, CHAO = 0.11, CERTO = 0.035; const G = 9.8;   // altura em que o pé encontra a bola, bola no chão, folga do toque perfeito (s)
export const janela = (n) => { const k = 1 - Math.exp(-n / 22); return { cedo: lerp(0.105, 0.045, k), tarde: lerp(0.08, 0.045, k) }; };
// o aro ajuda no começo e some entre os toques 12 e 25: dali em diante é no olho
export const ajuda = (n) => 1 - clamp((n - 12) / 13);
export const moedas = (n) => Math.min(120, n);

export class Emba {
  constructor(rnd = Math.random) { this.rnd = rnd; this.estado = 'pronto'; this.zera(); this.lanca(0.84); }
  zera() { this.y = PE; this.vy = 0; this.lado = 0; this.n = 0; this.tt = 0; this.trava = 0; this.up = [0, 0]; this.pisa = [0, 0]; this.certos = 0; this.fim = 0; this.parado = false; }
  // manda a bola para cima de modo que ela volte ao pé daqui a T segundos
  lanca(T) { this.T = T; this.tt = this.passou = 0; this.vy = (PE - this.y) / T + G * T / 2; }
  // quanto falta para a bola chegar ao pé. Negativo: já passou
  chega() { return this.vy < 0 && this.y < PE ? -this.passou : (this.vy + Math.sqrt(Math.max(0, this.vy * this.vy + 2 * G * (this.y - PE)))) / G; }
  chuta(pe) { this.pisa[pe] = 0.13; }
  bate(q) {
    const r = this.rnd, v = Math.min(0.05 + this.n * 0.008, 0.26), ritmo = lerp(0.84, 0.7, clamp(this.n / 60)); this.chuta(this.lado); this.lado = 1 - this.lado;
    this.lanca(clamp(ritmo + (r() * 2 - 1) * v - (q === 'certo' ? 0 : 0.1), 0.44, 1.05));   // toque torto sai baixo e volta rápido
  }
  // devolve o que aconteceu: comeca, certo, cedo, tarde, ar (chutou o vento) ou nada
  toca() {
    if (this.parado) { this.parado = false; return ''; }
    if (this.estado === 'pronto' || (this.estado === 'caiu' && this.fim > 0.7)) { this.zera(); this.guardado = false; this.estado = 'vai'; this.chuta(1); this.lanca(1.05); return 'comeca'; }
    if (this.estado !== 'vai' || this.trava > 0) return '';
    const t = this.chega(), w = janela(this.n); if (this.vy > 0 || t > w.cedo || t < -w.tarde) { this.trava = 0.3; this.chuta(this.lado); return 'ar'; }
    const q = Math.abs(t) <= CERTO ? 'certo' : t > 0 ? 'cedo' : 'tarde'; this.n++; if (q === 'certo') this.certos++; this.bate(q); return q;
  }
  // devolve 'caiu' na hora em que a bola escapa e 'quica' nos quiques seguintes
  anda(dt) {
    if (this.parado) return ''; let o = ''; this.tt += dt; this.trava = Math.max(0, this.trava - dt); this.y += this.vy * dt - G * dt * dt / 2; this.vy -= G * dt; if (this.vy < 0 && this.y < PE) this.passou += dt;
    for (const i of [0, 1]) { this.pisa[i] = Math.max(0, this.pisa[i] - dt); this.up[i] = this.pisa[i] > 0 ? Math.min(1, this.up[i] + dt * 22) : Math.max(0, this.up[i] - dt * 5); }
    if (this.estado === 'pronto') { const t = this.chega(); if (t < 0.12) this.pisa[this.lado] = Math.max(this.pisa[this.lado], 0.05); if (t <= 0) { this.y = PE; this.bate('certo'); } }
    else if (this.estado === 'vai') { if (this.passou > janela(this.n).tarde) { this.estado = 'caiu'; this.fim = 0; o = 'caiu'; } }
    else this.fim += dt;
    if (this.y < CHAO) { this.y = CHAO; if (this.estado === 'caiu') { if (this.vy < -0.8) { this.vy *= -0.55; o ||= 'quica'; } else this.vy = 0; } }
    return o;
  }
  // de 0 (longe) a 1 (hora de bater), para o aro na tela
  perto() { return this.vy > 0 && this.chega() > 0.42 ? 0 : clamp(1 - this.chega() / 0.42); }
}
// v: os recordes recomeçaram quando o jogo ficou mais difícil; recorde guardado sem v: 2 é da versão fácil e não conta
export const embaixada = {
  s() { const t = store.s.emba; return { rec: t?.v === 2 ? t.rec : 0, n: t?.n || 0, v: 2 }; },
  fim(n) { const t = (store.s.emba = this.s()), novo = n > t.rec; t.rec = Math.max(t.rec, n); t.n += n; return novo; },
};
