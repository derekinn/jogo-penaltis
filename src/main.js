// Ponto de entrada: carrega o progresso, monta o jogo e inicia o laço.
import { store } from './store.js';
import { SHOP } from './data.js';
import { UI } from './ui.js';
import { Game } from './game.js';
import { setVol, music } from './audio.js';
import { $ } from './util.js';

const nextFrame = () => new Promise((r) => setTimeout(r, 30));
async function boot() {
  const bar = $('#load i'), step = async (p) => { bar.style.width = p + '%'; await nextFrame(); };
  const s = store.load(), e = s.equip;
  // itens apenas experimentados na loja não ficam equipados
  for (const [cat, def] of Object.entries({ pat: 'stripes', boots: 'preta', hair: 'short', beard: 'none', acc: 'none', extra: 'none', ball: 'classica', trail: 'vento', grass: 'listrado', stadium: 'vila', gloves: 'classica', celeb: 'bracos' })) if (!SHOP[cat].some((i) => i.id === e[cat]) || !store.has(cat, e[cat])) e[cat] = def;
  if (!store.has('keeper', e.keeper)) store.setKeeper('tiao');
  setVol(s.set); music.on = s.set.musicOn;
  await step(20); try { await Promise.all(['900 40px Saira', '800 40px Saira', '700 16px Saira'].map((f) => document.fonts.load(f))); } catch { /* usa a fonte reserva */ }
  await step(45); const ui = new UI(); let game;
  try { game = new Game($('#c'), ui); } catch (err) { console.error(err); $('#load').innerHTML = '<p>Este navegador não abriu o modo 3D (WebGL).<br>Ative a aceleração de hardware ou tente em outro navegador.</p>'; return; }
  await step(85); ui.attach(game); ui.contactBall(); game.frame(0.016); await step(100); $('#load').classList.add('done'); setTimeout(() => $('#load').remove(), 700);
  let last = performance.now(); const loop = (t) => { requestAnimationFrame(loop); const dt = Math.max(0.001, (t - last) / 1000); last = t; game.frame(Math.min(dt, 0.5)); ui.tick(t); }; requestAnimationFrame(loop);
  addEventListener('pagehide', () => { ui.revert(); store.flush(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { store.flush(); if (game.ses && !game.paused && !ui.edSes) ui.pause(); } });
  for (const n of ['touchmove', 'gesturestart']) document.addEventListener(n, (ev) => { if (!ev.target.closest?.('.pb,.tabs,.box')) ev.preventDefault(); }, { passive: false });
  if (location.hash === '#debug') Object.assign(window, { game, ui, store });
}
boot();
