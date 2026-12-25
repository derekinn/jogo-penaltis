// Texturas procedurais desenhadas em canvas.
import * as THREE from 'three';
import { clamp, mulberry } from './util.js';

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function toTex(c, repeat) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const lum = (h) => { const [r, g, b] = hex(h); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };

// Desenha o padrão da camisa num retângulo qualquer (também usado nas miniaturas da loja).
export function drawPattern(g, w, h, pat, a, b) {
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.strokeStyle = b;
  const u = w / 16;
  if (pat === 'stripes') for (let i = 0; i < 16; i += 2) g.fillRect(i * u + u / 2, 0, u, h);
  if (pat === 'hoops') for (let y = 0; y < 6; y += 2) g.fillRect(0, (y + 0.6) * h / 6, w, h / 6);
  if (pat === 'half') { g.fillRect(0, 0, w / 4, h); g.fillRect(w / 2, 0, w / 4, h); }
  if (pat === 'pin') for (let i = 0; i < 32; i++) g.fillRect(i * u / 2, 0, u * 0.08, h);
  if (pat === 'sash') for (const x of [0, w / 2]) { g.lineWidth = h * 0.2; g.beginPath(); g.moveTo(x + w * 0.05, h * 0.02); g.lineTo(x + w * 0.45, h * 1.02); g.stroke(); }
  if (pat === 'chevron') for (const x of [w / 4, 3 * w / 4]) { g.lineWidth = h * 0.15; g.beginPath(); g.moveTo(x - w / 4, h * 0.18); g.lineTo(x, h * 0.5); g.lineTo(x + w / 4, h * 0.18); g.stroke(); }
  if (pat === 'gradient') { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0.15, a); q.addColorStop(0.95, b); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  if (pat === 'check') for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) if ((x + y) % 2) g.fillRect(x * u, y * h / 10, u + 0.5, h / 10 + 0.5);
  if (pat === 'wave') { g.lineWidth = h * 0.07; for (let y = -1; y < 9; y++) { g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, (y + 0.5) * h / 7 + Math.sin(x / w * Math.PI * 12) * h * 0.05); g.stroke(); } }
  if (pat === 'bolt') for (const x of [w / 4, 3 * w / 4]) { const k = w / 16; g.beginPath(); g.moveTo(x + k, 0); g.lineTo(x - 2 * k, h * 0.55); g.lineTo(x - 0.2 * k, h * 0.55); g.lineTo(x - 1.4 * k, h); g.lineTo(x + 2.2 * k, h * 0.4); g.lineTo(x + 0.4 * k, h * 0.4); g.lineTo(x + 2.6 * k, 0); g.fill(); }
}
export function shirtTex({ pat = 'solid', a, b, number = '', name = '' }) {
  const W = 1024, H = 640, c = cv(W, H), g = c.getContext('2d');
  drawPattern(g, W, H, pat, a, b);
  // sombras de tecido
  const r = mulberry(7); g.globalAlpha = 0.05;
  for (let i = 0; i < 70; i++) { g.strokeStyle = r() > 0.5 ? '#000' : '#fff'; g.lineWidth = 4 + r() * 14; const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40 * (r() - 0.5), y + 60, x + 60 * (r() - 0.5), y + 140 * r()); g.stroke(); }
  g.globalAlpha = 1;
  g.fillStyle = b; g.fillRect(0, 0, W, 26); g.fillRect(0, H - 14, W, 14);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const plain = pat === 'solid' || pat === 'gradient';
  const ink = plain ? (Math.abs(lum(a) - lum(b)) > 0.25 ? b : lum(a) > 0.55 ? '#14182b' : '#ffffff') : lum(a) + lum(b) > 1.15 ? '#14182b' : '#ffffff';
  const out = lum(ink) > 0.5 ? '#14182b' : '#ffffff';
  const put = (t, x, y, px, sq = 0.78) => { g.save(); g.translate(x, y); g.scale(sq, 1); g.font = `900 ${px}px Saira, Arial Narrow, sans-serif`; g.lineJoin = 'round'; g.lineWidth = px * 0.09; g.strokeStyle = out; if (!plain) g.strokeText(t, 0, 0); g.fillStyle = ink; g.fillText(t, 0, 0); g.restore(); };
  if (number !== '') { put(String(number), W * 0.25, H * 0.56, 290); put(String(number), W * 0.8, H * 0.42, 74); }
  if (name) put(String(name).toUpperCase().slice(0, 12), W * 0.25, H * 0.25, name.length > 8 ? 50 : 62, 0.9);
  // escudo no peito
  g.save(); g.translate(W * 0.695, H * 0.34); g.fillStyle = ink; g.beginPath(); g.moveTo(-24, -28); g.lineTo(24, -28); g.lineTo(24, 6); g.quadraticCurveTo(20, 26, 0, 36); g.quadraticCurveTo(-20, 26, -24, 6); g.fill(); g.fillStyle = out; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.restore();
  return toTex(c);
}

// Bolas: função de cor por direção na esfera, gravada em projeção equiretangular.
const PHI = (1 + Math.sqrt(5)) / 2;
const nrm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const PENT = []; for (const a of [-1, 1]) for (const b of [-PHI, PHI]) PENT.push(nrm([0, a, b]), nrm([a, b, 0]), nrm([b, 0, a]));
const HEXA = [];
for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
  const d = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  if (d(PENT[i], PENT[j]) > 0.4 && d(PENT[j], PENT[k]) > 0.4 && d(PENT[i], PENT[k]) > 0.4) HEXA.push(nrm([0, 1, 2].map((q) => PENT[i][q] + PENT[j][q] + PENT[k][q])));
}
function panels(d) {
  let a = -9, b = -9, ia = 0; const n = 32;
  for (let i = 0; i < n; i++) { const c = i < 12 ? PENT[i] : HEXA[i - 12]; const v = (d[0] * c[0] + d[1] * c[1] + d[2] * c[2]) + (i < 12 ? -0.0182 : 0); if (v > a) { b = a; a = v; ia = i; } else if (v > b) b = v; }
  return { i: ia, pent: ia < 12, edge: a - b };
}
const BALL = {
  classica: (d) => { const p = panels(d), s = clamp(p.edge / 0.012); return p.pent ? [24, 24, 28].map((v) => v * (0.5 + 0.5 * s)) : [245, 245, 240].map((v) => v * (0.6 + 0.4 * s)); },
  capotao: (d) => { const a = Math.atan2(d[2], d[0]) / Math.PI * 6, f = Math.abs(a - Math.round(a)), s = clamp(f / 0.05), n = Math.sin(d[0] * 40) * Math.sin(d[1] * 33) * Math.sin(d[2] * 37) * 12; return [142 + n, 84 + n, 40 + n].map((v) => v * (0.35 + 0.65 * s)); },
  canarinho: (d) => { const p = panels(d), s = clamp(p.edge / 0.014); const c = p.pent ? [18, 70, 190] : p.i % 3 === 0 ? [12, 146, 80] : [255, 214, 30]; return c.map((v) => v * (0.55 + 0.45 * s)); },
  espiral: (d) => { const a = Math.atan2(d[2], d[0]) + d[1] * 3.4, k = Math.sin(a * 3); return k > 0.25 ? [232, 60, 44] : k > 0.05 ? [250, 250, 250] : k > -0.5 ? [246, 246, 242] : [24, 60, 170]; },
  cobogo: (d) => { const p = panels(d), t = p.edge; return t < 0.018 ? [30, 96, 120] : t < 0.05 ? [250, 246, 232] : t < 0.075 ? [240, 120, 60] : [250, 246, 232]; },
  melancia: (d) => { const a = Math.atan2(d[2], d[0]) * 8 + Math.sin(d[1] * 14) * 0.7 + Math.sin(d[1] * 31) * 0.3, k = Math.sin(a); return k > 0.2 ? [22, 74, 34] : k > -0.1 ? [52, 122, 52] : [128, 184, 82]; },
  neon: (d) => { const p = panels(d); return p.edge < 0.02 ? [90, 255, 170] : p.pent ? [18, 90, 80] : [12, 26, 40]; },
  galaxia: (d) => { const n = Math.sin(d[0] * 5 + Math.sin(d[1] * 7) * 2) * Math.cos(d[2] * 6 + d[1] * 3), st = Math.sin(d[0] * 91.7) * Math.sin(d[1] * 87.1) * Math.sin(d[2] * 95.3); if (st > 0.86) return [255, 255, 255]; return [58 + 110 * clamp(n), 26 + 40 * clamp(-n), 110 + 90 * Math.abs(n)]; },
  lenda: (d) => { const p = panels(d); return p.edge < 0.02 ? [255, 206, 60] : p.pent ? [255, 214, 90] : [16 + 26 * clamp(d[1]), 14, 34 + 40 * clamp(d[1])]; },
  ouro: (d) => { const p = panels(d), s = clamp(p.edge / 0.014); return (p.pent ? [170, 112, 14] : [250, 196, 52]).map((v) => v * (0.5 + 0.5 * s)); },
};
const ballCache = {};
export function ballCanvas(id, W = 768) {
  const key = id + W; if (ballCache[key]) return ballCache[key];
  const H = W / 2, c = cv(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), f = BALL[id] || BALL.classica;
  for (let y = 0; y < H; y++) {
    const th = (y + 0.5) / H * Math.PI, st = Math.sin(th), ct = Math.cos(th);
    for (let x = 0; x < W; x++) { const ph = (x + 0.5) / W * Math.PI * 2, r = f([-Math.cos(ph) * st, ct, Math.sin(ph) * st]), i = (y * W + x) * 4; im.data[i] = r[0]; im.data[i + 1] = r[1]; im.data[i + 2] = r[2]; im.data[i + 3] = 255; }
  }
  g.putImageData(im, 0, 0); return (ballCache[key] = c);
}
// Miniatura redonda da bola para a loja
export function ballThumb(id, S = 128) {
  const c = cv(S, S), g = c.getContext('2d'), im = g.createImageData(S, S), f = BALL[id];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x + 0.5) / S * 2 - 1, v = 1 - (y + 0.5) / S * 2, r2 = u * u + v * v; if (r2 > 0.98) continue;
    const z = Math.sqrt(1 - r2), q = 0.4, d = [u, v * Math.cos(q) - z * Math.sin(q), v * Math.sin(q) + z * Math.cos(q)], col = f(d), sh = 0.5 + 0.6 * clamp(u * -0.4 + v * 0.6 + z * 0.6), i = (y * S + x) * 4;
    im.data[i] = col[0] * sh; im.data[i + 1] = col[1] * sh; im.data[i + 2] = col[2] * sh; im.data[i + 3] = r2 > 0.94 ? 255 * (0.98 - r2) / 0.04 : 255;
  }
  g.putImageData(im, 0, 0); return c.toDataURL();
}

export function netTex() {
  const c = cv(64, 64), g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(0, 0, 64, 64); g.fillStyle = '#fff'; for (const [x, y] of [[0, 0], [64, 0], [0, 64], [64, 64]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  const t = toTex(c, true); t.anisotropy = 16; return t;
}
const BRANDS = [['Café Trivela', '#5a2d14', '#ffe9c7'], ['GUARANÁ GAVETA', '#0c7a3d', '#ffe11f'], ['Chuteiras Canhota', '#ffffff', '#1d3fc4'], ['Banco Travessão', '#101a4a', '#ffffff'], ['RÁDIO RESENHA 98,7', '#e8402f', '#ffffff'], ['Pastel da Arquibancada', '#ffd21f', '#8d1f1f'], ['Na gaveta', '#1533b5', '#ffd21f'], ['Ótica do Bandeirinha', '#19b3c4', '#0b1445']];
export function boardTex() {
  const c = cv(4096, 128), g = c.getContext('2d'), w = 4096 / BRANDS.length; g.textAlign = 'center'; g.textBaseline = 'middle';
  BRANDS.forEach(([t, bg, fg], i) => { g.fillStyle = bg; g.fillRect(i * w, 0, w, 128); g.fillStyle = fg; g.font = '800 74px Saira, Arial, sans-serif'; g.save(); g.translate(i * w + w / 2, 68); const m = g.measureText(t).width; g.scale(Math.min(1, (w - 50) / m), 1); g.fillText(t, 0, 0); g.restore(); });
  return toTex(c, true);
}
export function glowTex() {
  const c = cv(128, 128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.18, 'rgba(255,255,255,.55)'); q.addColorStop(0.5, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, 128, 128); return toTex(c);
}
export function targetTex() {
  const c = cv(256, 256), g = c.getContext('2d'); [['#fff', 124], ['#e8402f', 104], ['#fff', 76], ['#e8402f', 48], ['#ffd21f', 22]].forEach(([k, r]) => { g.fillStyle = k; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill(); }); return toTex(c);
}
// Telão do estádio
export function screenTex() { const c = cv(1024, 384), t = toTex(c); t.userData = { c, g: c.getContext('2d') }; return t; }
export function drawScreen(t, { big, l, r, sl, sr, flash }) {
  const { g } = t.userData; g.fillStyle = flash ? '#ffd21f' : '#0d1f7a'; g.fillRect(0, 0, 1024, 384); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = flash ? '#0b1445' : '#fff';
  if (big) { g.font = '900 230px Saira, Arial, sans-serif'; const m = g.measureText(big).width; g.save(); g.translate(512, 205); g.scale(Math.min(1, 940 / m), 1); g.fillText(big, 0, 0); g.restore(); }
  else { g.font = '800 90px Saira, Arial, sans-serif'; g.fillText(l, 210, 90); g.fillText(r, 814, 90); g.font = '900 210px Saira, Arial, sans-serif'; g.fillText(sl, 250, 245); g.fillText(sr, 774, 245); g.fillStyle = '#ffd21f'; g.fillText('–', 512, 225); }
  t.needsUpdate = true;
}
