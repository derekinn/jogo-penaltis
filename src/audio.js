// Áudio sintetizado com Web Audio API. Só a voz do narrador é gravada (src/voz.js).
import { rand, clamp } from './util.js';
let C = null, saida = null, bus = {}, noise = null, vol = { master: 0.9, sfx: 0.9, crowd: 0.7, music: 0.45, vozVol: 0.9, mute: false, silent: true }, amb = null, mus = null, batida = 0, clima = 0.05;

// iPhone: sem isto, a chave de silencioso do aparelho cala o jogo inteiro
function sessao() { const S = navigator.audioSession; if (S) try { S.type = vol.mute || !vol.silent ? 'ambient' : 'playback'; } catch { /* navegador antigo */ } }
function init() {
  if (C) return; sessao(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  try { C = new A(); } catch { return; }
  const cp = C.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; 
  // o compressor deixa passar um pico curto na entrada de um grito. Aqui ele é arredondado em vez de estalar: até 0,8 nada muda, e nunca passa de 0,95
  const lim = C.createWaveShaper(); lim.curve = Float32Array.from({ length: 4097 }, (_, i) => { const x = i / 2048 - 1, m = Math.abs(x); return m < 0.8 ? x : Math.sign(x) * (0.8 + 0.18 * Math.tanh((m - 0.8) / 0.18)); }); cp.connect(lim); lim.connect(C.destination); saida = lim;
  bus.master = C.createGain(); bus.master.connect(cp); for (const k of ['sfx', 'crowd', 'music']) { bus[k] = C.createGain(); bus[k].connect(bus.master); } bus.voz = C.createGain(); bus.voz.connect(bus.master); falando = null;
  noise = C.createBuffer(1, C.sampleRate * 4, C.sampleRate); const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * 0.6 + w * 0.4; d[i] = b * 1.4; }
  apply(); ambience(); if (music.on) music.start();
}
// O iPhone só libera som quando o dedo sai da tela, e pode deixar o áudio "interrupted" ou mudo depois de uma ligação ou de trocar de aplicativo.
let pedido = 0, conferir = false, morto = false;
function refaz() { const v = C; music.stop(); clearTimeout(batida); C = null; amb = null; pedido = 0; morto = false; try { v.close().catch(() => {}); } catch { /* já fechado */ } init(); if (C && C.state !== 'running') C.resume().catch(() => {}); }
export function unlock() {
  if (navigator.userActivation && !navigator.userActivation.isActive) return; if (!C) init(); if (!C) return; const t = performance.now();
  if (C.state === 'running') { pedido = 0; if (morto) return refaz(); if (conferir) { conferir = false; const c = C, a = c.currentTime; setTimeout(() => { if (C === c && c.state === 'running' && c.currentTime === a) morto = true; }, 500); } return; }
  if (pedido && t - pedido > 1200) return refaz(); pedido ||= t; C.resume().catch(() => {});
}
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(e, unlock, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!C) return; pedido = 0; try { if (document.hidden) C.suspend().catch(() => {}); else { conferir = true; C.resume().catch(() => {}); } } catch { /* o próximo toque resolve */ } });
// faixa com tudo o que o jogo toca, para o vídeo do replay
export function trilha() { if (!C || C.state !== 'running') return null; const o = saida, d = C.createMediaStreamDestination(); o.connect(d); return { faixa: d.stream.getAudioTracks()[0], solta() { try { o.disconnect(d); } catch { /* o som foi refeito */ } } }; }
export function medidor() { const a = C.createAnalyser(); a.fftSize = 2048; saida.connect(a); return a; }   // só para os testes
export const som = () => (C ? C.state : 'nada');
export function setVol(v) { Object.assign(vol, v); sessao(); apply(); }
function apply() { if (!C) return; const t = C.currentTime; bus.master.gain.setTargetAtTime(vol.mute ? 0 : vol.master, t, 0.03); for (const k of ['sfx', 'crowd', 'music']) bus[k].gain.setTargetAtTime(vol[k] * (falando ? BAIXA[k] : 1), t, 0.03); bus.voz.gain.setTargetAtTime(vol.vozVol * 1.5, t, 0.03); }
// O narrador: enquanto ele fala, a torcida e a música baixam e depois voltam devagar
const BAIXA = { sfx: 0.8, crowd: 0.42, music: 0.5 };
let falando = null;
function cede(sim) { const t = C.currentTime; for (const k in BAIXA) bus[k].gain.setTargetAtTime(vol[k] * (sim ? BAIXA[k] : 1), t, sim ? 0.05 : 0.35); }
export const locutor = {
  abre(b) { return C ? C.decodeAudioData(b) : Promise.reject(new Error('sem som')); },
  toca(b) {
    if (!ok()) return false; this.para(); const s = C.createBufferSource(), g = C.createGain(), eu = (falando = { s, g, c: C }); s.buffer = b; s.connect(g); g.connect(bus.voz); cede(true);
    s.onended = () => { if (falando === eu) { falando = null; if (C === eu.c) cede(false); } }; s.start(); return true;
  },
  para() { const f = falando; if (!f) return; falando = null; if (f.c !== C) return; try { f.g.gain.setTargetAtTime(0, C.currentTime, 0.02); f.s.stop(C.currentTime + 0.12); } catch { /* já parou */ } cede(false); },
};

const env = (g, t, a, peak, d, s = 1e-4) => { g.gain.setValueAtTime(1e-4, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(s, t + a + d); };
function osc(type, f, t, d, peak, out, f2, a = 0.004) { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, a, peak, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + a + 0.05); return o; }
function hiss(t, d, peak, type, f, q, out, f2, a = 0.004) { const s = C.createBufferSource(), g = C.createGain(), l = C.createBiquadFilter(); s.buffer = noise; s.loop = true; l.type = type; l.frequency.setValueAtTime(f, t); if (f2) l.frequency.exponentialRampToValueAtTime(f2, t + d); l.Q.value = q; env(g, t, a, peak, d); s.connect(l); l.connect(g); g.connect(out); s.start(t, rand(0, 3)); s.stop(t + d + a + 0.05); }
const ok = () => C && C.state === 'running';

// Coro com formantes: vogal = [f1, f2, f3]
function choir(t, d, vowel, f0, f1, n, peak, a = 0.15) {
  const mixr = C.createGain(); env(mixr, t, a, peak, d); mixr.connect(bus.crowd);
  const F = vowel.map((f, i) => { const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 6 + i * 2; const g = C.createGain(); g.gain.value = [1, 0.55, 0.16][i]; b.connect(g); g.connect(mixr); return b; });
  for (let i = 0; i < n; i++) { const o = C.createOscillator(), g = C.createGain(), k = rand(0.8, 1.32) * (i % 3 === 0 ? 1.5 : 1), st = t + rand(0, 0.14); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * k, st); o.frequency.linearRampToValueAtTime(f1 * k * rand(0.94, 1.06), st + d); g.gain.value = 0.5 / Math.sqrt(n); const v = C.createOscillator(), vg = C.createGain(); v.frequency.value = rand(4, 7); vg.gain.value = rand(2, 7); v.connect(vg); vg.connect(o.frequency); o.connect(g); F.forEach((b) => g.connect(b)); o.start(st); v.start(st); o.stop(t + d + a + 0.2); v.stop(t + d + a + 0.2); }
}
function ambience() {
  const s = C.createBufferSource(); s.buffer = noise; s.loop = true; const g = C.createGain(); g.gain.value = clima; g.connect(bus.crowd);
  for (const [f, q, v] of [[320, 0.8, 0.9], [780, 1.1, 0.8], [1900, 0.9, 0.22]]) { const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const h = C.createGain(); h.gain.value = v; const l = C.createOscillator(), lg = C.createGain(); l.frequency.value = rand(0.07, 0.3); lg.gain.value = v * 0.35; l.connect(lg); lg.connect(h.gain); l.start(); s.connect(b); b.connect(h); h.connect(g); }
  s.start(); amb = g;
  const drum = () => { if (ok() && sfx.drums && !document.hidden) { const t = C.currentTime + 0.05, b = 0.27; if (sfx.tenso) { if (sfx.tenso !== 2) for (const k of [0, 0.22, 1.04, 1.26]) { osc('sine', 88, t + k, 0.2, 0.34, bus.crowd, 50, 0.008); osc('triangle', 176, t + k, 0.12, 0.13, bus.crowd, 95, 0.008); } batida = setTimeout(drum, 2080); return; } for (const [k, p] of [[0, 0.16], [2, 0.09], [3, 0.09], [4, 0.16], [6, 0.1]]) { osc('sine', 92, t + k * b, 0.3, p, bus.crowd, 55); osc('triangle', 210, t + k * b, 0.14, p * 0.5, bus.crowd, 120); } for (let i = 0; i < 8; i++) hiss(t + i * b, 0.05, i % 2 ? 0.018 : 0.03, 'bandpass', 2600, 2, bus.crowd); if (Math.random() < 0.3) [196, 196, 220, 196, 165].forEach((f, i) => choir(t + i * b * 1.6, 0.32, [430, 820, 2500], f, f, 7, 0.13, 0.05)); } batida = setTimeout(drum, 2160); }; drum();
}
// cantos de arquibancada: [segundo, nota]. Cada time fica sempre com o mesmo
const CANTOS = [
  [[0, 196], [0.4, 247], [0.8, 262], [1.2, 247], [1.8, 196], [2.2, 220], [2.6, 196]], [[0, 220], [0.35, 220], [0.7, 262], [1.05, 220], [1.4, 196], [2, 175], [2.6, 196]],
  [[0, 175], [0.5, 220], [1, 262], [1.5, 294], [1.9, 262], [2.3, 220], [2.7, 262]], [[0, 262], [0.3, 247], [0.6, 220], [1.2, 262], [1.5, 247], [1.8, 220], [2.4, 196]], [[0, 196], [0.3, 196], [0.6, 196], [1.1, 262], [1.5, 247], [2.1, 220], [2.7, 196]],
];
export const sfx = {
  drums: false, tenso: false, hino: 0,
  tension(v) { clima = 0.035 + v * 0.13; if (amb) amb.gain.setTargetAtTime(0.035 + v * 0.13, C.currentTime, 0.4); },
  click() { if (ok()) { const t = C.currentTime; osc('triangle', 620, t, 0.05, 0.13, bus.sfx, 880); } },
  back() { if (ok()) osc('triangle', 520, C.currentTime, 0.07, 0.12, bus.sfx, 340); },
  tick(p) { if (ok()) osc('sine', 300 + p * 600, C.currentTime, 0.03, 0.05, bus.sfx); },
  // batida do coração no lance que decide. O grave puro some no alto-falante do celular: quem se ouve ali é a parte de 150 a 330 Hz
  coracao(f = 1) { if (!ok()) return; const t = C.currentTime + 0.01; for (const [d, v] of [[0, 1], [0.23, 0.72]]) { osc('sine', 74, t + d, 0.22, 0.5 * v * f, bus.sfx, 42, 0.006); osc('triangle', 168, t + d, 0.13, 0.3 * v * f, bus.sfx, 88, 0.005); osc('sine', 330, t + d, 0.05, 0.1 * v * f, bus.sfx, 150, 0.003); hiss(t + d, 0.05, 0.1 * v * f, 'lowpass', 420, 0.7, bus.sfx); } },
  step() { if (ok()) hiss(C.currentTime, 0.06, 0.12, 'lowpass', 500, 0.6, bus.sfx); },
  // Batida: o estalo do couro, o corpo entre 200 e 450 Hz (é o que o alto-falante do celular toca), o grave, o eco curto do estádio e o vento da bola forte. Cada uma sai um pouco diferente
  kick(p = 0.6, soft) {
    if (!ok()) return; const t = C.currentTime, z = rand(0.94, 1.06), k = soft ? 0.42 : 0.6 + p * 0.5;
    hiss(t, 0.016, 0.75 * k, 'highpass', 2600 * z, 0.7, bus.sfx, null, 0.001); hiss(t, 0.045, 0.6 * k, 'bandpass', (1300 + p * 900) * z, 0.9, bus.sfx, 700, 0.001);
    osc('triangle', (430 + p * 70) * z, t, 0.075, 0.5 * k, bus.sfx, 170, 0.001); osc('sine', (178 + p * 55) * z, t, 0.13 + p * 0.06, 0.72 * k, bus.sfx, 50, 0.002); if (soft) return;
    for (const [d, v] of [[0.105, 0.13], [0.21, 0.06]]) { hiss(t + d, 0.09, v * k, 'bandpass', 850 * z, 0.8, bus.sfx, 450, 0.006); osc('triangle', 300 * z, t + d, 0.08, v * 0.8 * k, bus.sfx, 140, 0.005); }
    if (p > 0.55) hiss(t + 0.03, 0.42, 0.14 * p, 'bandpass', 1500, 0.8, bus.sfx, 380, 0.07);
  },
  // a torcida prende o ar enquanto a bola viaja: sobe até a hora em que ela chega
  sobe(T) { if (!ok()) return; const t = C.currentTime + 0.02; hiss(t, 0.28, 0.2, 'bandpass', 620, 0.7, bus.crowd, 1250, T); choir(t, 0.25, [440, 860, 2500], 165, 250, 10, 0.34, T); },
  bounce(h) { if (ok()) { const k = clamp(h / 8); osc('sine', 130, C.currentTime, 0.09, 0.3 * k, bus.sfx, 60); hiss(C.currentTime, 0.05, 0.14 * k, 'lowpass', 700, 0.7, bus.sfx); } },
  post(h) { if (!ok()) return; const t = C.currentTime, k = clamp(h / 18, 0.25, 1); osc('triangle', 208, t, 0.16, 0.42 * k, bus.sfx, 150, 0.001); osc('sine', 415.5, t, 1.1, 0.26 * k, bus.sfx, null, 0.001); hiss(t + 0.11, 0.12, 0.09 * k, 'bandpass', 1100, 1.2, bus.sfx, null, 0.01); for (const [f, a, d] of [[412, 0.4, 0.9], [1105, 0.28, 0.6], [1987, 0.2, 0.42], [3140, 0.12, 0.25], [4420, 0.07, 0.16]]) osc('sine', f, t, d, a * k, bus.sfx, null, 0.001); hiss(t, 0.03, 0.5 * k, 'highpass', 2500, 0.7, bus.sfx); },
  // rede: a pancada na malha, o chiado dela esticando e os fios balançando depois
  net(h) {
    if (!ok()) return; const t = C.currentTime, k = clamp(h / 20, 0.2, 1);
    hiss(t, 0.06, 0.55 * k, 'lowpass', 1100, 0.8, bus.sfx, 400, 0.002); osc('sine', 125, t, 0.14, 0.4 * k, bus.sfx, 52, 0.002); osc('triangle', 260, t, 0.06, 0.18 * k, bus.sfx, 130, 0.002);
    hiss(t + 0.008, 0.4, 0.78 * k, 'bandpass', 4300, 0.7, bus.sfx, 1500, 0.02); hiss(t + 0.03, 0.28, 0.32 * k, 'highpass', 5600, 0.5, bus.sfx, null, 0.03);
    for (let i = 0; i < 7; i++) hiss(t + 0.14 + i * 0.055 + rand(0, 0.03), 0.04, 0.13 * k * (1 - i / 8), 'bandpass', rand(2400, 5200), 1.4, bus.sfx, null, 0.006);
  },
  save(h) { if (!ok()) return; const t = C.currentTime, k = clamp(h / 22, 0.3, 1); hiss(t, 0.08, 0.75 * k, 'lowpass', 1500, 0.8, bus.sfx); osc('sine', 200, t, 0.1, 0.55 * k, bus.sfx, 70, 0.002); },
  body(h) { if (ok()) { const t = C.currentTime; osc('sine', 120, t, 0.12, 0.6, bus.sfx, 50); hiss(t, 0.07, 0.4, 'lowpass', 900, 0.7, bus.sfx); } },
  cheer(k = 1, d = 0) { if (!ok()) return; const t = C.currentTime + d; hiss(t, 3.6 * k + 0.6, 0.5 * k, 'bandpass', 900, 0.55, bus.crowd, 700, 0.22); hiss(t, 2.4 * k, 0.24 * k, 'bandpass', 2300, 0.8, bus.crowd, 1700, 0.18); choir(t + 0.02, 1.9 * k + 0.3, [470, 860, 2550], 205, 235, 16, 0.75 * k); if (k > 0.9) for (let i = 0; i < 5; i++) osc('square', rand(380, 520), t + rand(0.5, 2.6), rand(0.3, 0.8), 0.018, bus.crowd); },
  groan() { if (!ok()) return; const t = C.currentTime; choir(t, 0.95, [340, 780, 2300], 235, 150, 14, 0.6, 0.1); hiss(t, 1.3, 0.22, 'bandpass', 620, 0.8, bus.crowd, 380, 0.1); },
  gasp() { if (ok()) { const t = C.currentTime; choir(t, 0.5, [420, 900, 2400], 230, 290, 12, 0.5, 0.05); hiss(t, 0.7, 0.2, 'bandpass', 1100, 0.7, bus.crowd); } },
  palmas(d = 1.6, k = 1, e = 0) { if (!ok()) return; const t = C.currentTime + e; for (let i = 0; i < 46; i++) { const u = Math.random(); hiss(t + u * d, 0.03, rand(0.04, 0.12) * k * (1 - u * 0.7), 'bandpass', rand(1100, 2300), 1.4, bus.crowd, null, 0.001); } },
  vaia(k = 1) { if (!ok()) return; const t = C.currentTime; choir(t, 1.7, [320, 640, 2100], 150, 128, 14, 0.6 * k, 0.25); hiss(t, 1.9, 0.14 * k, 'bandpass', 430, 0.8, bus.crowd, 330, 0.25); for (let i = 0; i < 3; i++) osc('sine', rand(1700, 2100), t + rand(0.2, 1.3), 0.45, 0.025 * k, bus.crowd, rand(2300, 2800), 0.06); },
  canto(d = 0, h = this.hino) { if (!ok()) return; const t = C.currentTime + d; CANTOS[h % CANTOS.length].forEach(([a, f], i) => { choir(t + a, i === 3 || i === 6 ? 0.5 : 0.3, i % 2 ? [400, 2000, 2700] : [460, 850, 2500], f, f, 9, 0.34, 0.05); if (i % 2 === 0) hiss(t + a, 0.05, 0.12, 'bandpass', 1500, 1.2, bus.crowd); }); },
  // na gaveta: a arquibancada prende o ar e solta um "ôôô" que sobe
  gaveta() { if (!ok()) return; const t = C.currentTime; choir(t, 0.22, [420, 900, 2400], 250, 300, 10, 0.4, 0.03); this.cheer(1.2, 0.2); choir(t + 0.25, 2.6, [430, 800, 2500], 190, 330, 18, 0.8, 0.3); this.palmas(2.6, 1.1, 0.5); },
  // cavadinha: "o-lé", duas vezes
  ole() { if (!ok()) return; const t = C.currentTime; this.cheer(0.6); for (const d of [0.45, 1.6]) { choir(t + d, 0.3, [430, 800, 2500], 208, 220, 16, 0.8, 0.04); choir(t + d + 0.36, 0.55, [520, 1900, 2650], 294, 262, 18, 0.95, 0.04); hiss(t + d + 0.36, 0.5, 0.2, 'bandpass', 1700, 0.8, bus.crowd); } },
  // virada: o rumor cresce com os tambores e explode
  virada() { if (!ok()) return; const t = C.currentTime; hiss(t, 0.35, 0.4, 'bandpass', 700, 0.6, bus.crowd, 1500, 0.55); choir(t, 0.4, [500, 950, 2500], 165, 330, 16, 0.6, 0.5); for (let i = 0; i < 10; i++) osc('sine', 96, t + 0.8 * (1 - Math.pow(1 - i / 10, 1.7)), 0.16, 0.2 + i * 0.02, bus.crowd, 52); this.cheer(1.25, 0.75); this.palmas(3, 1.1, 1.2); this.canto(2.6); },
  // decidiu: a explosão mais longa, com buzina
  decide() { if (!ok()) return; const t = C.currentTime; this.cheer(1.35); this.cheer(1.1, 1.3); this.cheer(0.9, 2.6); choir(t + 0.3, 3.4, [520, 1000, 2600], 215, 262, 18, 0.7, 0.4); for (const [d, n] of [[0.9, 0.5], [1.6, 0.22], [1.9, 0.22], [2.2, 1.1]]) for (const f of [277, 349, 415]) osc('sawtooth', f, t + d, n, 0.028, bus.crowd, null, 0.03); this.palmas(3.6, 1.2, 0.6); },
  // defesa que salva: susto, grito e palmas no ritmo
  paredao() { if (!ok()) return; const t = C.currentTime; this.gasp(); this.cheer(1.05, 0.28); for (const d of [1.7, 2.1, 2.5, 2.7, 2.9, 3.4, 3.8, 4.2, 4.4, 4.6]) for (let i = 0; i < 7; i++) hiss(t + d + rand(0, 0.03), 0.035, 0.12, 'bandpass', rand(1100, 2200), 1.3, bus.crowd, null, 0.001); },
  whistle(n = 1) { if (!ok()) return; let t = C.currentTime; for (let i = 0; i < n; i++) { const d = i === n - 1 ? 0.55 : 0.18; for (const f of [2720, 2890]) { const o = C.createOscillator(), g = C.createGain(), l = C.createOscillator(), lg = C.createGain(); o.type = 'sine'; o.frequency.value = f; l.frequency.value = 34; lg.gain.value = 90; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + 0.02); g.gain.setValueAtTime(0.1, t + d - 0.04); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g); g.connect(bus.sfx); o.start(t); l.start(t); o.stop(t + d + 0.02); l.stop(t + d + 0.02); } t += d + 0.08; } },
  coin(n = 3) { if (ok()) for (let i = 0; i < n; i++) { const t = C.currentTime + i * 0.07; osc('square', 988 + i * 90, t, 0.06, 0.05, bus.sfx); osc('square', 1319 + i * 120, t + 0.04, 0.16, 0.05, bus.sfx); } },
  level() { if (ok()) [523, 659, 784, 1047].forEach((f, i) => { osc('triangle', f, C.currentTime + i * 0.09, 0.3, 0.16, bus.sfx); osc('sine', f * 2, C.currentTime + i * 0.09, 0.25, 0.05, bus.sfx); }); },
  target() { if (ok()) { osc('triangle', 880, C.currentTime, 0.12, 0.2, bus.sfx); osc('triangle', 1320, C.currentTime + 0.08, 0.25, 0.2, bus.sfx); } },
  deny() { if (ok()) { osc('square', 190, C.currentTime, 0.1, 0.07, bus.sfx, 150); osc('square', 150, C.currentTime + 0.11, 0.14, 0.07, bus.sfx, 120); } },
};
// Samba instrumental gerado em tempo real
const CH = [[57, 60, 64, 67], [50, 57, 60, 65], [55, 59, 62, 66], [48, 55, 59, 64], [53, 57, 60, 64], [47, 53, 57, 62], [52, 56, 62, 65], [57, 60, 64, 71]];
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const music = {
  on: false, set(v) { this.on = v; if (!C) return; v ? this.start() : this.stop(); },
  start() { if (mus || !C) return; let step = 0, next = C.currentTime + 0.1; const S = 60 / 96 / 4; const TB = [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0], PN = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0];
    mus = setInterval(() => { if (!ok()) { next = C.currentTime + 0.1; return; } if (next < C.currentTime) next = C.currentTime + 0.05; while (next < C.currentTime + 0.18) { const i = step % 16, bar = Math.floor(step / 16) % 8, c = CH[bar], t = next + (i % 2 ? S * 0.08 : 0), o = bus.music;
      hiss(t, 0.035, [0.1, 0.045, 0.06, 0.09][i % 4], 'highpass', 6500, 0.5, o); if (TB[i]) { osc('triangle', 1150, t, 0.03, 0.06, o, 900, 0.001); hiss(t, 0.02, 0.09, 'bandpass', 3200, 1.5, o); }
      if (i === 4 || i === 12) osc('sine', i === 4 ? 62 : 74, t, 0.34, i === 4 ? 0.5 : 0.36, o, 46); if (i === 0 || i === 6 || i === 8 || i === 14) osc('triangle', hz(c[0] - 12 + (i === 6 || i === 14 ? 7 : 0)), t, 0.26, 0.24, o);
      if (PN[i]) c.forEach((m, k) => { osc('sine', hz(m + 12), t + k * 0.004, 0.42, 0.055, o); osc('sine', hz(m + 24), t + k * 0.004, 0.16, 0.018, o); }); if (bar % 4 === 3 && [2, 5, 7, 10, 12].includes(i)) osc('sine', hz(c[(i * 3) % 4] + 24), t, 0.3, 0.05, o);
      next += S; step++; } }, 60); },
  stop() { clearInterval(mus); mus = null; },
};
