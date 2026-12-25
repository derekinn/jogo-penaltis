// Áudio 100% sintetizado com Web Audio API.
import { rand, clamp } from './util.js';
let C = null, bus = {}, noise = null, vol = { master: 0.9, sfx: 0.9, crowd: 0.7, music: 0.45, mute: false }, amb = null, mus = null;

function init() {
  if (C) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  try { C = new A(); } catch { return; }
  const cp = C.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.connect(C.destination);
  bus.master = C.createGain(); bus.master.connect(cp); for (const k of ['sfx', 'crowd', 'music']) { bus[k] = C.createGain(); bus[k].connect(bus.master); }
  noise = C.createBuffer(1, C.sampleRate * 4, C.sampleRate); const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * 0.6 + w * 0.4; d[i] = b * 1.4; }
  apply(); ambience(); if (music.on) music.start();
}
export function unlock() { init(); if (C && C.state === 'suspended') C.resume().catch(() => {}); }
export function setVol(v) { Object.assign(vol, v); apply(); }
function apply() { if (!C) return; const t = C.currentTime; bus.master.gain.setTargetAtTime(vol.mute ? 0 : vol.master, t, 0.03); for (const k of ['sfx', 'crowd', 'music']) bus[k].gain.setTargetAtTime(vol[k], t, 0.03); }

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
  const s = C.createBufferSource(); s.buffer = noise; s.loop = true; const g = C.createGain(); g.gain.value = 0.05; g.connect(bus.crowd);
  for (const [f, q, v] of [[320, 0.8, 0.9], [780, 1.1, 0.8], [1900, 0.9, 0.22]]) { const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const h = C.createGain(); h.gain.value = v; const l = C.createOscillator(), lg = C.createGain(); l.frequency.value = rand(0.07, 0.3); lg.gain.value = v * 0.35; l.connect(lg); lg.connect(h.gain); l.start(); s.connect(b); b.connect(h); h.connect(g); }
  s.start(); amb = g;
  const drum = () => { if (ok() && sfx.drums && !document.hidden) { const t = C.currentTime + 0.05, b = 0.27; for (const [k, p] of [[0, 0.16], [2, 0.09], [3, 0.09], [4, 0.16], [6, 0.1]]) osc('sine', 92, t + k * b, 0.3, p, bus.crowd, 55); for (let i = 0; i < 8; i++) hiss(t + i * b, 0.05, i % 2 ? 0.018 : 0.03, 'bandpass', 2600, 2, bus.crowd); if (Math.random() < 0.3) [196, 196, 220, 196, 165].forEach((f, i) => choir(t + i * b * 1.6, 0.32, [430, 820, 2500], f, f, 7, 0.13, 0.05)); } setTimeout(drum, 2160); }; drum();
}
export const sfx = {
  drums: false,
  tension(v) { if (amb) amb.gain.setTargetAtTime(0.035 + v * 0.13, C.currentTime, 0.4); },
  click() { if (ok()) { const t = C.currentTime; osc('triangle', 620, t, 0.05, 0.13, bus.sfx, 880); } },
  back() { if (ok()) osc('triangle', 520, C.currentTime, 0.07, 0.12, bus.sfx, 340); },
  tick(p) { if (ok()) osc('sine', 300 + p * 600, C.currentTime, 0.03, 0.05, bus.sfx); },
  step() { if (ok()) hiss(C.currentTime, 0.06, 0.12, 'lowpass', 500, 0.6, bus.sfx); },
  kick(p = 0.6, soft) { if (!ok()) return; const t = C.currentTime; osc('sine', 165 + p * 60, t, 0.13 + p * 0.05, 0.75 * (soft ? 0.5 : 0.65 + p * 0.5), bus.sfx, 48, 0.002); hiss(t, 0.05, 0.5 * (0.4 + p), 'bandpass', 1700 + p * 900, 0.8, bus.sfx); osc('triangle', 420, t, 0.045, 0.25 * p, bus.sfx, 120, 0.001); if (p > 0.6) hiss(t + 0.03, 0.5, 0.05 * p, 'bandpass', 900, 0.7, bus.sfx, 350, 0.1); },
  bounce(h) { if (ok()) { const k = clamp(h / 8); osc('sine', 130, C.currentTime, 0.09, 0.3 * k, bus.sfx, 60); hiss(C.currentTime, 0.05, 0.14 * k, 'lowpass', 700, 0.7, bus.sfx); } },
  post(h) { if (!ok()) return; const t = C.currentTime, k = clamp(h / 18, 0.25, 1); for (const [f, a, d] of [[412, 0.4, 0.9], [1105, 0.28, 0.6], [1987, 0.2, 0.42], [3140, 0.12, 0.25], [4420, 0.07, 0.16]]) osc('sine', f, t, d, a * k, bus.sfx, null, 0.001); hiss(t, 0.03, 0.5 * k, 'highpass', 2500, 0.7, bus.sfx); },
  net(h) { if (!ok()) return; const t = C.currentTime, k = clamp(h / 20, 0.2, 1); hiss(t, 0.32, 0.42 * k, 'bandpass', 3800, 0.6, bus.sfx, 1300, 0.012); hiss(t + 0.05, 0.3, 0.2 * k, 'highpass', 5200, 0.5, bus.sfx, null, 0.03); osc('sine', 90, t, 0.12, 0.25 * k, bus.sfx, 50); },
  save(h) { if (!ok()) return; const t = C.currentTime, k = clamp(h / 22, 0.3, 1); hiss(t, 0.08, 0.75 * k, 'lowpass', 1500, 0.8, bus.sfx); osc('sine', 200, t, 0.1, 0.55 * k, bus.sfx, 70, 0.002); },
  body(h) { if (ok()) { const t = C.currentTime; osc('sine', 120, t, 0.12, 0.6, bus.sfx, 50); hiss(t, 0.07, 0.4, 'lowpass', 900, 0.7, bus.sfx); } },
  cheer(k = 1) { if (!ok()) return; const t = C.currentTime; hiss(t, 3.6 * k + 0.6, 0.5 * k, 'bandpass', 900, 0.55, bus.crowd, 700, 0.22); hiss(t, 2.4 * k, 0.24 * k, 'bandpass', 2300, 0.8, bus.crowd, 1700, 0.18); choir(t + 0.02, 1.9 * k + 0.3, [470, 860, 2550], 205, 235, 16, 0.75 * k); if (k > 0.9) for (let i = 0; i < 5; i++) osc('square', rand(380, 520), t + rand(0.5, 2.6), rand(0.3, 0.8), 0.018, bus.crowd); },
  groan() { if (!ok()) return; const t = C.currentTime; choir(t, 0.95, [340, 780, 2300], 235, 150, 14, 0.6, 0.1); hiss(t, 1.3, 0.22, 'bandpass', 620, 0.8, bus.crowd, 380, 0.1); },
  gasp() { if (ok()) { const t = C.currentTime; choir(t, 0.5, [420, 900, 2400], 230, 290, 12, 0.5, 0.05); hiss(t, 0.7, 0.2, 'bandpass', 1100, 0.7, bus.crowd); } },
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
