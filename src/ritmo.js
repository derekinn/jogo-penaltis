// Ritmo do jogo: quanto de nitidez ceder, quando vale tentar 120 quadros por segundo e quando segurar em 60 para o aparelho não ferver.
import { store } from './store.js';
import { deLonge } from './human.js';

const novo = () => ({ n: 0, t: 0, r: 0, rel: 0 });
export const ritmo = {
  zeraRitmo() { this.fps = { ...novo(), ult: this.fps?.ult, hist: this.fps?.hist, h: this.fps?.h }; },
  // limite de 60: escolhido nos ajustes ou posto pelo freio de calor
  limite() { return !!store.s.set.teto || (this.fps.freio > 0 && ['auto', 'high'].includes(this.forca || store.s.set.quality)); },
  // de quanto em quanto tempo a tela pede um quadro, durante o jogo: vai para o teste de desempenho. Faixas: até 10, 14, 20, 28 ms e mais
  ritmoTela(ms) { if (ms > 400 || this.paused || this.phase === 'menu') return; const r = (this.telaR ||= [0, 0, 0, 0, 0]); r[ms < 10 ? 0 : ms < 14 ? 1 : ms < 20 ? 2 : ms < 28 ? 3 : 4]++; if (r[0] + r[1] + r[2] + r[3] + r[4] > 1500) for (let i = 0; i < 5; i++) r[i] /= 2; },
  adapt(dt) {
    // em "Alto" escolhido à mão nenhum detalhe some: só a nitidez cede
    const Q = this.forca || store.s.set.quality, alto = Q === 'high'; if ((Q !== 'auto' && !alto) || document.hidden || this.grava || this.paused || (this.jan && this.jan.v != null)) return; const f = this.fps;
    if (dt > 0.4) return; f.rel = (f.rel || 0) + dt; if (f.freio > 0) f.freio -= dt; if (f.sonda) return this.sondou(dt);
    f.t += dt; if (dt < 0.0108) f.r = (f.r || 0) + 1; if (++f.n < 45) return; const fps = (f.ult = f.n / f.t), r = f.r; const h = (f.h ||= [0, 0]); h[0] += f.t; h[1] += f.n; if (h[0] > 10) { (f.hist ||= []).push([Math.round(h[1] / h[0]), Math.round(this.pr * 100), f.freio > 0 ? 1 : 0]); if (f.hist.length > 24) f.hist.shift(); f.h = [0, 0]; }   // diário para o teste de desempenho: a média de cada 10 segundos
    f.n = f.t = f.r = 0; if (f.pula-- > 0) return;   // o trecho logo depois de uma troca de qualidade não conta
    const livre = !this.limite(); if ((r > 7 || fps > 63) && livre) f.tela = 120;   // quadros tão curtos, ou mais de 60 por segundo, só existem em tela rápida
    if (this.q.fixa) return;   // nitidez escolhida à mão nos ajustes avançados
    const rapida = f.tela === 120 && livre, meta = rapida ? 104 : 57, piso = rapida && fps > 57 ? 0.75 : alto ? 0.65 : 0.55;
    if (f.teto) { if (fps > 40) f.teto = 0; else return; }   // pouca energia: o sistema só entrega 30
    // Correr atrás de 120 o tempo todo esquenta o aparelho, e quente ele corta a própria velocidade até menos de 60.
    // Se nem cedendo um pouco de nitidez os 120 se sustentam, segura em 60 por um tempo e tenta de novo depois; cada tentativa frustrada dobra a espera
    // o freio existe para o jogo ficar liso em 60. Se com ele o jogo anda pior do que andava solto, ele está atrapalhando: solta e não tenta mais
    if (f.freio > 0 && fps < 53 && f.solto && f.solto > fps * 1.15) { if ((f.pior = (f.pior || 0) + 1) >= 2) { f.freio = f.pior = 0; f.semFreio = 1; return; } } else f.pior = 0;
    if (rapida && !f.semFreio && fps < 72 && this.pr <= 0.76) { if ((f.sofre = (f.sofre || 0) + 1) >= 4) { f.solto = fps; f.freio = 60 * 2 ** Math.min(3, f.freou || 0); f.freou = (f.freou || 0) + 1; f.sofre = f.bom = f.subiu = 0; return; } if (fps > 57 || f.freio > 0) return; }
    if (fps >= meta) f.desce = 0;
    if (rapida && fps >= 100) { f.sofre = 0; if ((f.firme = (f.firme || 0) + 1) > 100) f.freou = 0; } else f.firme = 0;
    const antes = f.antes; f.antes = 0; if (antes) f.nada = fps < antes * 1.05 ? (f.nada || 0) + 1 : 0;
    // baixou duas vezes e não rendeu nada: pode ser o sistema limitando a tela. Pergunta a ele, em vez de adivinhar pelo número
    if (f.nada >= 2 && f.rel > (f.prox || 0) && (this.phase === 'aim' || this.phase === 'menu') && !this.g) { f.nada = 0; f.prox = f.rel + 45; f.sonda = []; return; }
    if (f.presa && (f.rel > f.presa.ate || fps < f.presa.fps * 0.8)) f.presa = null;
    if (fps < meta && this.pr > piso + 0.01 && !f.presa) { if (!f.desce) { f.desce = 1; f.ini = fps; f.deOnde = this.pr; } this.nitidez(Math.max(piso, this.pr * (fps < 40 ? 0.82 : rapida ? 0.95 : 0.92))); f.antes = fps; f.bom = 0; }
    else if (fps < 40 && !alto && this.tier !== 'low') this.next = this.tier === 'high' ? 'med' : 'low';
    else if (fps < 50 && this.pr <= piso + 0.01 && f.desce && fps < f.ini * 1.08) { f.presa = { fps, ate: f.rel + 90 }; f.desce = 0; this.nitidez(f.deOnde); }   // ceder não adiantou: não são os pontos que pesam. Devolve a nitidez e fica um tempo sem mexer
    else if (fps > (rapida ? 111 : 58.4) && this.pr < 1 && (f.bom = (f.bom || 0) + 1) > 12 * 2 ** (f.subiu || 0)) { f.subiu = Math.min(5, (f.subiu || 0) + 1); f.bom = 0; this.nitidez(Math.min(1, this.pr * 1.06)); }   // sobe devagar, e cada tentativa espera o dobro da anterior
    if (this.next && (this.phase === 'aim' || this.phase === 'menu') && !this.g) { const n = this.next; this.next = null; f.pula = 1; this.setTier(n); }
  },
  // Sonda: fica alguns quadros sem desenhar. Se o relógio da tela continua lento mesmo sem trabalho nenhum, quem limita é o sistema, e ceder nitidez seria à toa
  sondou(dt) {
    const f = this.fps; f.sonda.push(dt); if (f.sonda.length < 7) return; const m = f.sonda.slice(3).sort((a, b) => a - b)[1]; f.sonda = 0; f.n = f.t = f.r = 0;
    if (m > 0.028) { f.teto = 1; this.next = null; this.nitidez(1); } else if (m > 0.0145 && f.tela === 120 && !this.limite()) { f.tela = 60; this.nitidez(1); }
  },
  // A sombra de quem está parado (ou de quem corre numa tela de 120) pode ser refeita um quadro sim, um não: ninguém vê, e o elenco inteiro deixa de ser desenhado duas vezes
  desenha() {
    const s = this.r.shadowMap, calma = ['aim', 'sim', 'defAim'].includes(this.phase) && !this.jg, alterna = !this.grava && (calma || this.fps.ult > 75) && this.world.sun.shadow.map;
    this.vez = !this.vez; s.autoUpdate = !alterna; s.needsUpdate = !!alterna && this.vez; const volta = deLonge(this.cam, this.r.domElement.height * (this.grava ? 1 : this.pr)); this.world.deLonge(this.cam); this.comp.render(); volta(); s.autoUpdate = true; s.needsUpdate = false;
  },
};
