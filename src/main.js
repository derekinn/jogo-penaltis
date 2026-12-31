// Ponto de entrada: carrega o progresso, monta o jogo e inicia o laço.
import * as goleiros from './goleiros.js';
import { eventos, EVENTOS, pascoa, rivalDe } from './eventos.js';
import { ranking } from './ranking.js';
import { trocas } from './trocas.js';
import { copaTurma, faseCopa } from './copa-turma.js';
import { avisos } from './avisos.js';
import { album, FIGS, PAGINAS } from './album.js';
import { store } from './store.js';
import { nuvem } from './nuvem.js';
import { UI } from './ui.js';
import { Game } from './game.js';
import { setVol, music, sfx, medidor, trilha } from './audio.js';
import { vibra } from './vibra.js';
import { gente } from './gente.js';
import { amigo } from './amigo.js';
import { instala } from './instala.js';
import { dia } from './dia.js';
import { turma } from './turma.js';
import { temporada } from './temporada.js';
import { copa } from './copa.js';
import { carreira } from './carreira.js';
import * as lances from './lances.js';
import * as defesas from './defesas.js';
import { PREMIOS, ACHIEVEMENTS, MISSIONS, SEMANAIS, COMO } from './data.js';
import * as evo from './evolucao.js';
import { Gesture } from './shots.js';
import { CLUBES } from './clubes.js';
import * as narra from './narra.js';
import { voz } from './voz.js';
import { reserva } from './reserva.js';
import { dureza } from './goleiro.js';
import { KEEPERS } from './data.js';
import { tela } from './tela.js';
import { aovivo, linha } from './aovivo.js';
import { $ } from './util.js';

const nextFrame = () => new Promise((r) => setTimeout(r, 30));
async function boot() {
  instala.iniciar(); tela.iniciar();
  const bar = $('#load i'), step = async (p) => { bar.style.width = p + '%'; await nextFrame(); };
  const s = store.load();
  store.vestir();
  setVol(s.set); vibra.ligada = s.set.vib; music.on = s.set.musicOn; voz.ligada = s.set.voz;
  await step(20); try { await Promise.all(['900 40px Saira', '800 40px Saira', '700 16px Saira'].map((f) => document.fonts.load(f))); } catch { /* usa a fonte reserva */ }
  await step(45); const ui = new UI(); let game;
  try { game = new Game($('#c'), ui); } catch (err) { console.error(err); $('#load').innerHTML = '<p>Este navegador não abriu o modo 3D (WebGL).<br>Ative a aceleração de hardware ou tente em outro navegador.</p>'; return; }
  await step(85); ui.attach(game); ui.contactBall(); game.aquece(); game.frame(0.016); await step(100); $('#load').classList.add('done'); setTimeout(() => $('#load').remove(), 700); ui.nuvemInicia(); setTimeout(() => game.aquece2(), 2500);
  let last = performance.now(), vez = 0, pediu = last;
  // Limite de 60 com hora marcada. Antes ele só olhava o tempo desde o último quadro: quando a tela alterna intervalos de 8 e 17 ms, todos os curtos eram jogados fora e 80 viravam 40.
  // Agora cada quadro tem o seu horário, e um que atrasou não empurra os próximos
  const loop = (t) => { requestAnimationFrame(loop); game.ritmoTela(t - pediu); pediu = t; if (game.limite()) { if (t < vez - 2) return; vez = Math.max(vez + 1000 / 60, t); } else vez = t; const dt = Math.max(0.001, (t - last) / 1000); last = t; const c = performance.now(); game.frame(Math.min(dt, 0.5)); if (!game.medindo) ui.tick(t); if (game.pintou >= c) game.cpu = (game.cpu || 0) * 0.97 + (performance.now() - c) * 0.03; }; requestAnimationFrame(loop);
  addEventListener('pagehide', () => { ui.revert(); store.flush(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { store.flush(); ui.emPausa(); if (game.aoVivo) game.cancel(); else if (game.ses && !game.paused && !ui.edSes) ui.pause(); } });
  for (const n of ['touchmove', 'gesturestart']) document.addEventListener(n, (ev) => { if (!ev.target.closest?.('.pb,.tabs,.box')) ev.preventDefault(); }, { passive: false });
  if (location.hash.startsWith('#debug')) Object.assign(window, { goleiros, voz, game, ui, store, nuvem, amigo, gente, aovivo, linha, dia, turma, ranking, album: Object.assign(album, { FIGS, PAGINAS }), trocas, avisos, copaTurma: Object.assign(copaTurma, { faseCopa }), eventos: Object.assign(eventos, { EVENTOS, pascoa, rivalDe }), temporada, copa, carreira, lances, defesas, data: { PREMIOS, ACHIEVEMENTS, MISSIONS, SEMANAIS, COMO }, evo, gesto: Gesture, dureza, reserva, narra, trilhaTeste: medidor, clubes: CLUBES, KEEPERS, __sfx: { sfx }, audioT: { sfx, music, medidor, setVol, faixa: trilha } });
}
boot();
