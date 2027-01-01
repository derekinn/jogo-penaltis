// Texturas procedurais desenhadas em canvas.
import * as THREE from 'three';
import { clamp, mulberry } from './util.js';
import { escudo } from './escudo.js';

// willReadFrequently guarda o desenho na memória comum. Na da placa, ele some junto quando o celular derruba o 3D, e a bola volta preta, sem rede, placas nem alvos
export const naMemoria = (c) => { c.getContext('2d', { willReadFrequently: true }); return c; };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return naMemoria(c); };
export function toTex(c, repeat) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const lum = (h) => { const [r, g, b] = hex(h); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };

// Desenha o padrão da camisa num retângulo qualquer (também usado nas miniaturas da loja).
export function drawPattern(g, w, h, pat, a, b, c = b) {
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.strokeStyle = b;
  const u = w / 16;
  if (pat === 'stripes') for (let i = 0; i < 16; i += 2) g.fillRect(i * u + u / 2, 0, u, h);
  if (pat === 'hoops') for (let y = 0; y < 6; y += 2) g.fillRect(0, (y + 0.6) * h / 6, w, h / 6);
  if (pat === 'half') { g.fillRect(0, 0, w / 4, h); g.fillRect(w / 2, 0, w / 4, h); }
  if (pat === 'pin') for (let i = 0; i < 32; i++) g.fillRect(i * u / 2, 0, u * 0.08, h);
  if (pat === 'sash') for (const x of [0, w / 2]) { g.lineWidth = h * 0.2; g.beginPath(); g.moveTo(x + w * 0.05, h * 0.02); g.lineTo(x + w * 0.45, h * 1.02); g.stroke(); }
  if (pat === 'chevron') for (const x of [w / 4, 3 * w / 4]) { g.lineWidth = h * 0.15; g.beginPath(); g.moveTo(x - w / 4, h * 0.18); g.lineTo(x, h * 0.5); g.lineTo(x + w / 4, h * 0.18); g.stroke(); }
  // só dos clubes: três cores em listras ou aros, faixas no peito, listra central e mangas de outra cor
  if (pat === 'tri') for (let i = 0; i < 8; i++) { g.fillStyle = b; g.fillRect(i * 2 * u + u * 0.5, 0, u, h); g.fillStyle = c; g.fillRect(i * 2 * u + u * 0.42, 0, u * 0.16, h); g.fillRect(i * 2 * u + u * 1.42, 0, u * 0.16, h); }
  if (pat === 'tri3') for (let y = 0; y < 3; y++) { g.fillStyle = b; g.fillRect(0, (y * 2 + 0.9) * h / 6, w, h / 7); g.fillStyle = c; g.fillRect(0, (y * 2 + 0.72) * h / 6, w, h / 34); g.fillRect(0, (y * 2 + 1.76) * h / 6, w, h / 34); }
  if (pat === 'peito') { g.fillRect(0, h * 0.3, w, h * 0.075); g.fillStyle = c; g.fillRect(0, h * 0.4, w, h * 0.075); }
  if (pat === 'faixaH') g.fillRect(0, h * 0.27, w, h * 0.24);
  if (pat === 'centro') for (const x of [w / 4, 3 * w / 4]) { g.fillStyle = c; g.fillRect(x - u * 1.25, 0, u * 2.5, h); g.fillStyle = b; g.fillRect(x - u, 0, u * 2, h); }
  g.fillStyle = b;
  if (pat === 'gradient') { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0.15, a); q.addColorStop(0.95, b); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  if (pat === 'check') for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) if ((x + y) % 2) g.fillRect(x * u, y * h / 10, u + 0.5, h / 10 + 0.5);
  if (pat === 'wave') { g.lineWidth = h * 0.07; for (let y = -1; y < 9; y++) { g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, (y + 0.5) * h / 7 + Math.sin(x / w * Math.PI * 12) * h * 0.05); g.stroke(); } }
  if (pat === 'bolt') for (const x of [w / 4, 3 * w / 4]) { const k = w / 16; g.beginPath(); g.moveTo(x + k, 0); g.lineTo(x - 2 * k, h * 0.55); g.lineTo(x - 0.2 * k, h * 0.55); g.lineTo(x - 1.4 * k, h); g.lineTo(x + 2.2 * k, h * 0.4); g.lineTo(x + 0.4 * k, h * 0.4); g.lineTo(x + 2.6 * k, 0); g.fill(); }
}
// Dobras da camisa, pintadas por cima de tudo, número incluído: saem da axila para o peito e da cintura para a barriga, e a barra cai em ondas.
// Cada uma é uma folha comprida que afina, desenhada em camadas para a borda ficar macia: o Safari não tem desfoque no canvas
function prega(g, x0, y0, x1, y1, x2, y2, w, f) {
  const L = [], N = 14; for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t, x = u * u * x0 + 2 * u * t * x1 + t * t * x2, y = u * u * y0 + 2 * u * t * y1 + t * t * y2, dx = u * (x1 - x0) + t * (x2 - x1), dy = u * (y1 - y0) + t * (y2 - y1), d = Math.hypot(dx, dy) || 1; L.push([x, y, -dy / d, dx / d, Math.pow(Math.cos(t * Math.PI / 2), 0.8)]); }
  const folha = (cor, a, larg, desl) => { g.fillStyle = cor; g.globalAlpha = a / 9; for (let k = 9; k > 0; k--) { const q = larg * k / 9; g.beginPath(); L.forEach(([x, y, nx, ny, s], i) => { const m = desl * s + q * s; g[i ? 'lineTo' : 'moveTo'](x + nx * m, y + ny * m); }); for (const [x, y, nx, ny, s] of [...L].reverse()) { const m = desl * s - q * s; g.lineTo(x + nx * m, y + ny * m); } g.fill(); } };
  folha('#0a0d24', f, w, 0); folha('#ffffff', f * 0.55, w * 0.8, -w * 0.95); g.globalAlpha = 1;
}
let PREGAS;   // desenhadas uma vez só e carimbadas em toda camisa
function pregas(G, W, H) {
  if (PREGAS) return void G.drawImage(PREGAS, 0, 0); PREGAS = cv(W, H); const g = PREGAS.getContext('2d');
  // começam na costura do lado, em X, e cada canto tem força e altura um pouco diferentes: iguais, parecem arranhões
  for (const o of [0, W / 2, W]) for (const d of [1, -1]) {
    const n = (o === W / 2 ? 2 : 0) + (d > 0 ? 1 : 0), v = (k) => 0.78 + 0.44 * Math.abs(Math.sin(k * 2.7 + n * 1.9)), P = (k, y0, x1, y1, x2, y2, w, f) => prega(g, o - d * 4, y0, o + d * x1 * v(k), y1, o + d * x2 * v(k + 3), y2 + 14 * Math.sin(k * 5 + n * 2.3), w, f * v(k + 7)); if ((o === 0 && d < 0) || (o === W && d > 0)) continue;
    P(1, 158, 80, 166, 150, 214, 19, 0.27); P(2, 196, 78, 226, 124, 318, 22, 0.25); P(3, 268, 50, 284, 92, 330, 18, 0.15);   // axila
    P(4, 398, 90, 422, 176, 404, 22, 0.25); P(5, 452, 84, 492, 206, 476, 25, 0.27); P(6, 524, 66, 556, 150, 562, 22, 0.18);   // cintura
    for (const [k, x, h] of [[8, 84, 84], [9, 190, 70]]) prega(g, o + d * x * v(k), 652, o + d * (x + 14) * v(k), 640 - h * 0.5, o + d * (x - 8) * v(k), 640 - h * v(k + 1), 30, 0.16 * v(k + 2));   // barra
  }
  G.drawImage(PREGAS, 0, 0);
}
export function shirtTex({ pat = 'solid', a, b, c: c3, number = '', name = '', collar, crest }, look = {}) {
  const W = 1024, H = 640, c = cv(W, H), g = c.getContext('2d');
  drawPattern(g, W, H, pat, a, b, c3);
  g.fillStyle = b; g.fillRect(0, 0, W, 26); g.fillRect(0, H - 14, W, 14);
  const X = W * 0.75;   // meio do peito
  if (collar === 'v') { const V = (w, h) => { g.beginPath(); g.moveTo(X - w, 0); g.lineTo(X - w * 0.86, 22); g.lineTo(X, h); g.lineTo(X + w * 0.86, 22); g.lineTo(X + w, 0); g.fill(); }; g.fillStyle = b; V(92, 142); g.fillStyle = 'rgba(0,0,0,.25)'; V(75, 116); g.fillStyle = look.skinC || '#96613c'; V(72, 111); const q = g.createLinearGradient(0, 10, 0, 60); q.addColorStop(0, 'rgba(30,8,2,.45)'); q.addColorStop(1, 'rgba(30,8,2,0)'); g.fillStyle = q; V(72, 111); }
  if (collar === 'polo' || collar === 'padre') { const h = collar === 'polo' ? 150 : 128, bt = lum(b) > 0.6 ? '#3a4052' : '#ffffff'; g.fillStyle = b; g.fillRect(X - 15, 0, 30, h); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(X - 15, -4, 30, h + 4); g.beginPath(); g.moveTo(X + 3, 0); g.lineTo(X + 3, h - 14); g.stroke(); for (const y of [62, 100, 134]) if (y < h - 6) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(X - 4, y + 1.5, 6.4, 0, 7); g.fill(); g.fillStyle = bt; g.beginPath(); g.arc(X - 4, y, 5.6, 0, 7); g.fill(); } }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const plain = pat === 'solid' || pat === 'gradient';
  const ink = plain ? (Math.abs(lum(a) - lum(b)) > 0.25 ? b : lum(a) > 0.55 ? '#14182b' : '#ffffff') : lum(a) + lum(b) > 1.15 ? '#14182b' : '#ffffff';
  const out = lum(ink) > 0.5 ? '#14182b' : '#ffffff';
  const put = (t, x, y, px, sq = 0.78) => { g.save(); g.translate(x, y); g.scale(sq, 1); g.font = `900 ${px}px Saira, Arial Narrow, sans-serif`; g.lineJoin = 'round'; g.lineWidth = px * 0.09; g.strokeStyle = out; if (!plain) g.strokeText(t, 0, 0); g.fillStyle = ink; g.fillText(t, 0, 0); g.restore(); };
  if (number !== '') { put(String(number), W * 0.25, H * 0.56, 290); put(String(number), W * 0.8, H * 0.42, 74); }
  if (name) { const t = String(name).toUpperCase().slice(0, 12), px = t.length > 8 ? 50 : 62; g.font = `900 ${px}px Saira, Arial Narrow, sans-serif`; put(t, W * 0.25, H * 0.25, px, Math.min(0.9, 236 / g.measureText(t).width)); }   // cabe na parte reta das costas
  // escudo no peito
  if (crest) { escudo(g, W * 0.692, H * 0.345, 40, crest); pregas(g, W, H); return toTex(c); }
  g.save(); g.translate(W * 0.695, H * 0.34); g.fillStyle = ink; g.beginPath(); g.moveTo(-24, -28); g.lineTo(24, -28); g.lineTo(24, 6); g.quadraticCurveTo(20, 26, 0, 36); g.quadraticCurveTo(-20, 26, -24, 6); g.fill(); g.fillStyle = out; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.restore();
  pregas(g, W, H); return toTex(c);
}

// Tatuagens: arte que fecha em volta do braço. Em cima fica o ombro; embaixo, o punho
const TAT = {
  tribal(g, W, H) { for (let k = 0; k < 7; k++) for (let i = 0; i < 3; i++) { const y = H * (0.1 + k * 0.128), x = (i + (k % 2) * 0.5) * W / 3; for (const dx of [-W, 0, W]) { g.save(); g.translate(x + dx, y); g.scale(k % 2 ? -1 : 1, 1); g.beginPath(); g.moveTo(-80, 26); g.bezierCurveTo(-34, -52, 30, -46, 86, -58); g.bezierCurveTo(44, -22, 40, 2, 66, 36); g.bezierCurveTo(24, 20, 4, 14, -20, 40); g.bezierCurveTo(-18, 18, -40, 10, -80, 26); g.fill(); g.beginPath(); g.moveTo(-60, 46); g.bezierCurveTo(-20, 34, 6, 40, 34, 66); g.bezierCurveTo(-6, 58, -30, 56, -60, 46); g.fill(); g.restore(); } } },
  flores(g, W, H) { const r = mulberry(5), rosa = (x, y, R) => { g.save(); g.translate(x, y); g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 0, R * 1.02, 0, 7); g.fill(); g.restore(); for (let k = 0; k < 4; k++) { const q = R * (1 - k * 0.235), n = 6 - k; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + k * 0.7; g.save(); g.rotate(a); g.beginPath(); g.moveTo(q * 0.18, -q * 0.3); g.bezierCurveTo(q * 0.75, -q * 0.75, q * 1.12, -q * 0.1, q * 0.62, q * 0.52); g.lineWidth = 5; g.stroke(); g.globalAlpha = 0.3; g.fill(); g.globalAlpha = 1; g.restore(); } } g.beginPath(); g.arc(0, 0, R * 0.12, 0, 7); g.fill(); g.restore(); }, folha = (x, y, a, L) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -L * 0.42, L, 0); g.quadraticCurveTo(L * 0.5, L * 0.42, 0, 0); g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1; g.lineWidth = 4; g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.9, 0); for (const t of [0.3, 0.5, 0.7]) { g.moveTo(L * t, 0); g.lineTo(L * (t + 0.13), -L * 0.13); g.moveTo(L * t, 0); g.lineTo(L * (t + 0.13), L * 0.13); } g.lineWidth = 2.5; g.stroke(); g.restore(); };
    const P = []; for (let k = 0; k < 6; k++) for (let i = 0; i < 2; i++) P.push([(i + (k % 2) * 0.5) * W / 2 + 40 * (r() - 0.5), H * (0.1 + k * 0.16), 62 + r() * 18]); for (const [x, y, R] of P) for (const dx of [-W, 0, W]) for (let j = 0; j < 5; j++) folha(x + dx, y, j * 1.257 + y, R * 1.62); for (const [x, y, R] of P) for (const dx of [-W, 0, W]) rosa(x + dx, y, R); },
  geometrica(g, W, H) { const M = (x, y, R) => { g.save(); g.translate(x, y); for (const [q, n] of [[1, 16], [0.72, 12], [0.44, 8]]) { g.lineWidth = 4; g.beginPath(); g.arc(0, 0, R * q, 0, 7); g.stroke(); for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * 6.283); g.beginPath(); g.moveTo(-R * 0.1, -R * q * 0.76); g.lineTo(0, -R * q); g.lineTo(R * 0.1, -R * q * 0.76); g.closePath(); i % 2 ? g.fill() : g.stroke(); g.restore(); } } g.beginPath(); g.arc(0, 0, R * 0.13, 0, 7); g.fill(); g.restore(); };
    for (const [y, R] of [[0.2, 104], [0.56, 100]]) for (let i = 0; i < 2; i++) M((i + 0.5) * W / 2, H * y, R); for (const y of [0.03, 0.38, 0.74, 0.86, 0.97]) { g.fillRect(0, H * y, W, 7); g.fillRect(0, H * y + 34, W, 7); for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * W / 16, H * y + 34); g.lineTo((i + 0.5) * W / 16, H * y + 8); g.lineTo((i + 1) * W / 16, H * y + 34); g.fill(); } } },
  ondas(g, W, H) { const n = 6, u = W / n, d = u * 0.36; for (let j = -1; j < H / d + 2; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * u + u / 2, y = j * d + u * 0.4; g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y, u * 0.5, 0, 7); g.fill(); g.restore(); for (const [q, l] of [[0.485, 7], [0.36, 5], [0.24, 5]]) { g.lineWidth = l; g.beginPath(); g.arc(x, y, u * q, 0, 7); g.stroke(); } g.beginPath(); g.arc(x, y, u * 0.12, 0, 7); g.fill(); } g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(0, H * 0.96, W, H); g.restore(); g.fillRect(0, H * 0.95, W, 14); },
  estrelas(g, W, H) { const r = mulberry(11); for (let i = 0; i < 34; i++) { const x = r() * W, y = H * (0.04 + 0.92 * (i + r() * 0.6) / 34), R = 14 + r() * r() * 46, a = r(); for (const dx of [-W, 0, W]) { g.save(); g.translate(x + dx, y); g.rotate(a); g.beginPath(); for (let k = 0; k < 10; k++) { const q = k % 2 ? R * 0.42 : R, b = k / 5 * Math.PI; g[k ? 'lineTo' : 'moveTo'](Math.sin(b) * q, -Math.cos(b) * q); } g.closePath(); g.lineWidth = 4; i % 3 ? g.fill() : g.stroke(); g.restore(); } } },
  nome(g, W, H, q) { const k = q, t = String(k.name || 'Craque').toUpperCase(); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [W * 0.25, W * 0.75]) { g.save(); g.translate(x, H * 0.68); g.rotate(Math.PI / 2); g.font = '900 112px Saira, Arial Narrow, sans-serif'; g.scale(Math.min(1, H * 0.5 / g.measureText(t).width), 1); g.fillText(t, 0, 0); g.restore(); g.font = '900 170px Saira, Arial Narrow, sans-serif'; g.fillText(String(k.number ?? ''), x, H * 0.29); } g.fillRect(0, H * 0.4, W, 8); g.fillRect(0, H * 0.965, W, 10); },
};
const tatPics = {};
export function tatThumb(id, kit) { const k = [id, id === 'nome' && kit.name, id === 'nome' && kit.number].join(); if (tatPics[k]) return tatPics[k]; const W = 768, H = 960, c = cv(W, H), g = c.getContext('2d'); g.fillStyle = '#e8c4a0'; g.fillRect(0, 0, W, H); const t = cv(W, H), q = t.getContext('2d'); q.fillStyle = q.strokeStyle = '#11151d'; q.lineCap = q.lineJoin = 'round'; TAT[id](q, W, H, kit); g.drawImage(t, 0, 0); const o = cv(120, 72); o.getContext('2d').drawImage(c, 0, 60, W, W * 0.6, 0, 0, 120, 72); return (tatPics[k] = o.toDataURL()); }
export function tatTex(id, kit, pele) {   // na pele escura a tinta vai mais forte, para não sumir
  const esc = pele && lum(pele) < 0.36; const W = 768, H = 960, c = cv(W, H), g = c.getContext('2d'); g.fillStyle = g.strokeStyle = esc ? '#020304' : '#11151d'; g.lineCap = g.lineJoin = 'round'; (TAT[id] || TAT.tribal)(g, W, H, kit); g.globalCompositeOperation = 'destination-in'; g.fillStyle = `rgba(0,0,0,${esc ? 0.97 : 0.84})`; g.fillRect(0, 0, W, H); return toTex(c); }

// Meião: o desenho e a marca vão numa película por cima dele. A largura dá a volta na perna (frente em 3/4, atrás em 1/4, a emenda do lado de fora) e a altura é a perna, em metros
export const MEIA_V = [0.1, 0.4], temArte = (m) => !!m && (m.p !== 'lisa' || m.m !== 'none');
const TOPO = { baixo: 0.222, medio: 0.304, alto: 0.4 }, LOGO = { baixo: [0.176, 0.72], medio: [0.248, 0.94], alto: [0.302, 1.06] }, MW = 768, MH = 640, my = (y) => (1 - (y - MEIA_V[0]) / (MEIA_V[1] - MEIA_V[0])) * MH;
// a pedido de quem joga, o símbolo é bem parecido com o de cada marca (três folhas com riscos, curva que vira reta, puma saltando), mas traçado à mão aqui, sem arquivo oficial
const PUMA = [[-188, -179], [-188, -179], [-174, -171], [-161, -183], [-161, -183], [-155, -166], [-120, -157], [-70, -128], [-20, -88], [30, -52], [72, -35], [104, -38], [126, -59], [142, -93], [158, -132], [181, -165], [206, -181], [228, -174], [229, -151], [212, -136], [184, -122], [165, -100], [150, -68], [134, -37], [109, -18], [109, -18], [123, 9], [129, 41], [129, 75], [137, 95], [150, 107], [150, 107], [161, 145], [161, 145], [158, 161], [160, 181], [160, 181], [139, 178], [129, 156], [128, 123], [128, 123], [99, 101], [75, 69], [59, 31], [46, 7], [20, -7], [-20, -9], [-60, -24], [-90, -46], [-110, -63], [-123, -50], [-142, -47], [-170, -54], [-192, -65], [-201, -65], [-201, -65], [-203, -53], [-203, -53], [-217, -52], [-229, -65], [-226, -83], [-210, -94], [-190, -95], [-167, -91], [-167, -91], [-169, -105], [-169, -105], [-184, -110], [-198, -107], [-198, -107], [-210, -117], [-222, -126], [-220, -138], [-210, -147], [-207, -160], [-195, -163]];   // ponto repetido faz a quina
const MARCA = {
  adidas: { t: 'adidas', f: '800', sx: 1, forma: (g, fundo) => { g.scale(1.15, 1.15); for (const [x, r, k] of [[-19, -0.62, 0.86], [19, 0.62, 0.86], [0, 0, 1]]) { g.save(); g.translate(x * 0.35, 27); g.rotate(r); g.scale(k, k); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-21, -18, -17, -44, 0, -60); g.bezierCurveTo(17, -44, 21, -18, 0, 0); g.fill(); g.restore(); } g.strokeStyle = fundo; g.lineWidth = 5; for (const y of [2, 11, 20]) { g.beginPath(); g.moveTo(-60, y); g.lineTo(60, y); g.stroke(); } } },
  nike: { t: 'NIKE', f: 'italic 900', sx: 1.05, forma: (g) => { g.scale(1.15, 1.15); g.beginPath(); g.moveTo(-50, -14); g.bezierCurveTo(-66, 14, -46, 34, -16, 23); g.lineTo(62, -24); g.lineTo(-18, 5); g.bezierCurveTo(-42, 13, -52, 4, -50, -14); g.fill(); } },
  puma: { t: 'PUMA', f: '900', sx: 1.12, forma: (g) => { g.scale(0.215, 0.215); const n = PUMA.length, m = (i) => [0, 1].map((k) => (PUMA[i % n][k] + PUMA[(i + 1) % n][k]) / 2); g.beginPath(); g.moveTo(...m(0)); for (let i = 1; i <= n; i++) g.quadraticCurveTo(...PUMA[i % n], ...m(i)); g.fill(); } },
};
const DESENHO = {
  faixas: (g, W, t, b) => { const h = (t - b) * 0.11; for (const y of [t - h * 0.8, t - h * 2.8]) g.fillRect(0, my(y), W, my(y - h) - my(y)); },
  argolas: (g, W, t) => { for (let y = t - 0.014; y > 0.1; y -= 0.036) g.fillRect(0, my(y), W, my(y - 0.018) - my(y)); },
  lateral: (g, W, t) => { for (const x of [0, W / 2, W]) g.fillRect(x - W * 0.035, my(t), W * 0.07, MH); },
  metade: (g, W, t) => g.fillRect(0, my(0.1 + (t - 0.1) * 0.5), W, MH),
  degrade: (g, W, t, b, c) => { const q = g.createLinearGradient(0, my(t), 0, my(0.12)); q.addColorStop(0.1, c + '00'); q.addColorStop(0.95, c); g.fillStyle = q; g.fillRect(0, my(t), W, MH); },
  pontos: (g, W, t) => { const n = 12, p = W / n; for (let j = 0, y = my(t) + p * 0.5; y < MH; j++, y += p * 0.8) for (let i = 0; i <= n; i++) { g.beginPath(); g.arc((i + (j % 2) / 2) * p, y, p * 0.2, 0, 7); g.fill(); } },
  zigue: (g, W, t) => { const n = 12, p = W / n; g.lineWidth = 17; g.lineJoin = 'miter'; for (let y = my(t) + 34; y < MH; y += 66) { g.beginPath(); for (let i = -1; i <= n * 2 + 1; i++) g.lineTo(i * p / 2, y + (i % 2 ? 17 : -17)); g.stroke(); } },
  losangos: (g, W, t) => { const n = 6, p = W / n; for (let j = 0, y = my(t) + p * 0.3; y < MH + p; j++, y += p * 0.62) for (let i = 0; i <= n; i++) { const x = (i + (j % 2) / 2) * p; g.beginPath(); g.moveTo(x, y - p * 0.52); g.lineTo(x + p * 0.36, y); g.lineTo(x, y + p * 0.52); g.lineTo(x - p * 0.36, y); g.fill(); } },
};
function meiaDes(g, m) {
  const t = TOPO[m.h] || TOPO.alto, [ly, k] = LOGO[m.h] || LOGO.alto, M = MARCA[m.m]; g.fillStyle = g.strokeStyle = m.b; g.save(); DESENHO[m.p]?.(g, MW, t, 0.1, m.b); g.restore(); if (!M) return;
  for (const x of [MW * 0.25, MW * 0.75]) {   // na canela e na batata: assim aparece também quando a câmera está atrás de quem bate
    g.save(); g.translate(x, my(ly)); g.scale(k * (m.h === 'baixo' ? 1.45 : m.h === 'medio' ? 1.12 : 1), k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `${M.f} 58px Saira, Arial Narrow, sans-serif`; const sx = Math.min(M.sx, 168 / g.measureText(M.t).width);
    if (m.p !== 'lisa') { g.fillStyle = m.a; g.beginPath(); g.roundRect(-102, -88, 204, 172, 22); g.fill(); }
    g.fillStyle = g.strokeStyle = m.c; g.save(); g.translate(0, -36); M.forma(g, m.a); g.restore();
    g.fillStyle = m.c; g.save(); g.translate(0, 38); g.scale(sx, 1); g.fillText(M.t, 0, 0); g.restore(); g.restore();
  }
}
export function meiaTex(m) { const c = cv(MW, MH); meiaDes(c.getContext('2d'), m); return toTex(c); }
// miniatura da loja: a frente do meião aberta
export function meiaThumb(m) { let y = my((LOGO[m.h] || LOGO.alto)[0]); const c = cv(MW, MH), g = c.getContext('2d'), o = cv(120, 72), w = m.p === 'lisa' ? 300 : m.p === 'metade' ? MW : 400; if (m.p === 'metade') y = my(0.25); g.fillStyle = m.a; g.fillRect(0, 0, MW, MH); meiaDes(g, m); o.getContext('2d').drawImage(c, MW * 0.75 - w / 2 > MW - w ? MW - w : MW * 0.75 - w / 2, Math.min(MH - w * 0.6, Math.max(0, y - w * 0.3)), w, w * 0.6, 0, 0, 120, 72); return o.toDataURL(); }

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
// centros das pintas da onça, espalhados por igual na bola
const PINTAS = new Float32Array(270); for (let i = 0; i < 90; i++) { const y = 1 - (i + 0.5) / 45, r = Math.sqrt(1 - y * y), a = i * 2.39996; PINTAS.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
const BALL = {
  classica: (d) => { const p = panels(d), s = clamp(p.edge / 0.012); return p.pent ? [24, 24, 28].map((v) => v * (0.5 + 0.5 * s)) : [245, 245, 240].map((v) => v * (0.6 + 0.4 * s)); },
  capotao: (d) => { const a = Math.atan2(d[2], d[0]) / Math.PI * 6, f = Math.abs(a - Math.round(a)), s = clamp(f / 0.05), n = Math.sin(d[0] * 40) * Math.sin(d[1] * 33) * Math.sin(d[2] * 37) * 12; return [142 + n, 84 + n, 40 + n].map((v) => v * (0.35 + 0.65 * s)); },
  canarinho: (d) => { const p = panels(d), s = clamp(p.edge / 0.014); const c = p.pent ? [18, 70, 190] : p.i % 3 === 0 ? [12, 146, 80] : [255, 214, 30]; return c.map((v) => v * (0.55 + 0.45 * s)); },
  espiral: (d) => { const a = Math.atan2(d[2], d[0]) + d[1] * 3.4, k = Math.sin(a * 3); return k > 0.25 ? [232, 60, 44] : k > 0.05 ? [250, 250, 250] : k > -0.5 ? [246, 246, 242] : [24, 60, 170]; },
  cobogo: (d) => { const p = panels(d), t = p.edge; return t < 0.018 ? [30, 96, 120] : t < 0.05 ? [250, 246, 232] : t < 0.075 ? [240, 120, 60] : [250, 246, 232]; },
  melancia: (d) => { const a = Math.atan2(d[2], d[0]) * 8 + Math.sin(d[1] * 14) * 0.7 + Math.sin(d[1] * 31) * 0.3, k = Math.sin(a); return k > 0.2 ? [22, 74, 34] : k > -0.1 ? [52, 122, 52] : [128, 184, 82]; },
  neon: (d) => { const p = panels(d); return p.edge < 0.02 ? [90, 255, 170] : p.pent ? [18, 90, 80] : [12, 26, 40]; },
  // lapidada: cada pedra é cortada em triângulos, do centro para cada vizinha, e cada corte pega a luz de um jeito
  diamante: (d) => { let q = -1, q2 = -1, k = 0, k2 = 0; for (let i = 0; i < 270; i += 3) { const v = d[0] * PINTAS[i] + d[1] * PINTAS[i + 1] + d[2] * PINTAS[i + 2]; if (v > q) { q2 = q; k2 = k; q = v; k = i / 3; } else if (v > q2) { q2 = v; k2 = i / 3; } } const h = Math.abs(Math.sin(k * 12.9898 + k2 * 78.233) * 43758.5453) % 1, e = clamp((q - q2) / 0.006), u = h < 0.16 ? 0.05 : h > 0.72 ? 1 : 0.35 + h * 0.6, b = (1 - e) * 0.5; return [60 + 195 * u, 140 + 115 * u, 205 + 50 * u].map((v) => v + (255 - v) * b); },
  galaxia: (d) => { const n = Math.sin(d[0] * 5 + Math.sin(d[1] * 7) * 2) * Math.cos(d[2] * 6 + d[1] * 3), st = Math.sin(d[0] * 91.7) * Math.sin(d[1] * 87.1) * Math.sin(d[2] * 95.3); if (st > 0.86) return [255, 255, 255]; return [58 + 110 * clamp(n), 26 + 40 * clamp(-n), 110 + 90 * Math.abs(n)]; },
  vitral: (d) => { const p = panels(d), k = clamp((p.edge - 0.02) / 0.1), c = p.pent ? [255, 205, 60] : [[214, 40, 57], [22, 120, 200], [20, 150, 95], [120, 50, 170], [240, 120, 30]][p.i % 5]; return p.edge < 0.022 ? [22, 20, 28] : c.map((v) => v * (0.62 + 0.38 * k) + 40 * k * (0.5 + 0.5 * Math.sin(d[0] * 9 + d[1] * 7))); },
  onca: (d) => { let q = -1; for (let i = 0; i < 270; i += 3) { const k = d[0] * PINTAS[i] + d[1] * PINTAS[i + 1] + d[2] * PINTAS[i + 2]; if (k > q) q = k; } const k = Math.sqrt(Math.max(0, 2 - 2 * q)) + 0.018 * Math.sin(d[0] * 23 + d[1] * 17) * Math.cos(d[2] * 21); return k <= 0.062 ? [176, 104, 34] : k < 0.115 && Math.sin(Math.atan2(d[1], d[0]) * 3 + d[2] * 31) > -0.72 ? [34, 22, 14] : [236, 172, 72]; },
  lenda: (d) => { const p = panels(d); return p.edge < 0.02 ? [255, 206, 60] : p.pent ? [255, 214, 90] : [16 + 26 * clamp(d[1]), 14, 34 + 40 * clamp(d[1])]; },
  praia: (d) => { const a = (Math.atan2(d[2], d[0]) / Math.PI + 1) * 3, i = Math.floor(a) % 6, f = Math.min(a % 1, 1 - a % 1), y = Math.abs(d[1]); if (y > 0.965) return [250, 250, 246]; const c = [[232, 52, 46], [250, 250, 246], [255, 205, 24], [250, 250, 246], [28, 124, 214], [250, 250, 246]][i]; return c.map((v) => v * (0.82 + 0.18 * clamp(f * Math.sqrt(1 - y * y) / 0.03))); },
  lata: (d) => { const p = panels(d), risca = 10 * Math.sin(d[1] * 160 + Math.sin(d[0] * 9) * 3), s = clamp(p.edge / 0.012), reb = p.edge > 0.028 && p.edge < 0.05 && Math.sin(Math.atan2(d[1], d[0]) * 26) * Math.sin(d[2] * 34) > 0.62; return (reb ? [236, 240, 246] : p.pent ? [96, 106, 122] : [172, 182, 196]).map((v) => (v + risca) * (0.35 + 0.65 * s)); },
  // Carnaval: confete de cinco cores sobre branco, com serpentina nas emendas
  confete: (d) => { let q = -1, k = 0; for (let i = 0; i < 270; i += 3) { const v = d[0] * PINTAS[i] + d[1] * PINTAS[i + 1] + d[2] * PINTAS[i + 2]; if (v > q) { q = v; k = i / 3; } } const p = panels(d); if (Math.sqrt(Math.max(0, 2 - 2 * q)) < 0.088) return [[255, 47, 146], [255, 200, 20], [18, 170, 110], [30, 120, 230], [140, 60, 220]][k % 5]; return p.edge < 0.014 ? [90, 40, 130] : [250, 248, 242]; },
  // Arraiá: gomos de pano, uns lisos, outros xadrez ou de bolinha, com a costura à mostra
  retalhos: (d) => { const p = panels(d), c = [[226, 60, 44], [255, 200, 40], [34, 120, 200], [32, 150, 92], [240, 120, 40]][p.i % 5], u = Math.sin(d[0] * 34) * 0.5 + Math.sin(d[1] * 34 + d[2] * 12) * 0.5; if (p.edge < 0.03) return p.edge > 0.012 && p.edge < 0.02 && Math.sin((d[0] + d[1] * 1.7 + d[2] * 2.3) * 60) > 0 ? [250, 244, 226] : c.map((v) => v * 0.62); return p.i % 3 === 0 ? c.map((v) => v * (u > 0.15 ? 1 : u < -0.35 ? 0.62 : 0.8)) : p.i % 3 === 1 && Math.sin(d[0] * 40) * Math.sin(d[1] * 40) * Math.cos(d[2] * 40) > 0.4 ? [250, 246, 236] : c; },
  // os seis chutes: uma cor para cada um, em gomos que escurecem até a borda, com a costura clara
  poliglota: (d) => { const p = panels(d); if (p.pent) return p.edge < 0.02 ? [236, 240, 250] : [16, 20, 46]; const c = [[255, 206, 40], [232, 56, 44], [30, 170, 120], [40, 130, 240], [150, 70, 220], [255, 128, 32]][p.i % 6], k = 0.62 + 0.38 * clamp(p.edge / 0.16); return p.edge < 0.014 ? [236, 240, 250] : c.map((v) => v * k); },
  // álbum completo: cada gomo é uma figurinha, com a borda branca e o brilho atravessado
  colecao: (d) => { const p = panels(d), c = p.pent ? [255, 206, 56] : [[20, 184, 166], [226, 58, 60], [30, 92, 214], [122, 58, 196], [240, 128, 32]][p.i % 5], k = Math.abs(((d[0] + d[1] * 0.8 + d[2] * 0.6) * 2.4 + 9) % 1 - 0.5); return p.edge < 0.01 ? [40, 44, 70] : p.edge < 0.05 ? [252, 252, 248] : c.map((v) => v + (k < 0.09 ? 60 : k < 0.14 ? 26 : 0)); },
  realeza: (d) => { const p = panels(d), s = clamp(p.edge / 0.012), n = 14 * Math.sin(d[0] * 11 + d[1] * 8); return p.edge < 0.016 ? [255, 206, 74] : p.pent ? [255, 214 + n, 92].map((v) => v * (0.7 + 0.3 * s)) : p.edge < 0.05 ? [250, 247, 238] : [92 + n, 36, 176 + n]; },
  duelo: (d) => { const k = d[0] + 0.17 * (Math.abs(((d[1] * 3.2 + 9) % 1) * 2 - 1) - 0.5) * 2; if (Math.abs(k) < 0.075) return [250, 250, 250]; const p = panels(d), s = clamp(p.edge / 0.012); return (k > 0 ? (p.pent ? [255, 208, 40] : [214, 30, 46]) : p.pent ? [255, 208, 40] : [22, 66, 196]).map((v) => v * (0.55 + 0.45 * s)); },
  milesimo: (d) => { const p = panels(d), s = clamp(p.edge / 0.016); return p.edge < 0.012 ? [214, 158, 30] : p.pent ? [246, 190, 48].map((v) => v * (0.72 + 0.28 * s)) : [252, 251, 246].map((v) => v * (0.86 + 0.14 * s)); },
  chamas: (d) => { const a = Math.atan2(d[2], d[0]), h = d[1] + 0.2 * Math.sin(a * 5 + 1.3 * Math.sin(a * 2)) + 0.09 * Math.sin(a * 11 + 2), p = panels(d), s = 0.6 + 0.4 * clamp(p.edge / 0.013); return (h < -0.42 ? [255, 236, 140] : h < -0.12 ? [255, 190, 34] : h < 0.2 ? [244, 104, 22] : h < 0.4 ? [206, 30, 30] : [22, 22, 40]).map((v) => v * s); },
  // pedra escura rachada, com o fogo aparecendo nas fendas (game.js acende o desenho)
  magma: (d) => { const o = 0.05 * Math.sin(d[0] * 13 + d[2] * 9) + 0.04 * Math.sin(d[1] * 19 + d[0] * 7); let q = -1, q2 = -1; for (let i = 0; i < 270; i += 3) { const v = (d[0] + o) * PINTAS[i] + (d[1] - o) * PINTAS[i + 1] + (d[2] + o * 0.6) * PINTAS[i + 2]; if (v > q) { q2 = q; q = v; } else if (v > q2) q2 = v; } const e = (q - q2) / 0.05, n = 8 * Math.sin(d[0] * 31) * Math.sin(d[1] * 27) * Math.sin(d[2] * 29); return e < 0.1 ? [255, 206, 84] : e < 0.24 ? [255, 116, 18] : e < 0.42 ? [170, 30, 8] : [46 + n, 30 + n, 32 + n]; },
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

export function netTex(fio = 5) {
  const c = cv(64, 64), g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = fio; g.strokeRect(0, 0, 64, 64); g.fillStyle = '#fff'; for (const [x, y] of [[0, 0], [64, 0], [0, 64], [64, 64]]) { g.beginPath(); g.arc(x, y, fio + 1, 0, 7); g.fill(); }
  const t = toTex(c, true); t.anisotropy = 16; return t;
}
const MARCAS = [['Café Trivela', '#5a2d14', '#ffe9c7'], ['GUARANÁ GAVETA', '#0c7a3d', '#ffe11f'], ['Chuteiras Canhota', '#ffffff', '#1d3fc4'], ['Banco Travessão', '#101a4a', '#ffffff'], ['RÁDIO RESENHA 98,7', '#e8402f', '#ffffff'], ['Pastel da Arquibancada', '#ffd21f', '#8d1f1f'], ['Na gaveta', '#1533b5', '#ffd21f'], ['Ótica do Bandeirinha', '#19b3c4', '#0b1445']];
export function boardTex(clube) {   // a placa do clube, se houver, entra junto com as marcas
  const BRANDS = clube?.nome ? [...MARCAS.slice(0, 6), [clube.nome, clube.a, clube.b, clube.crest], ...MARCAS.slice(6)] : MARCAS;
  const c = cv(4096, 128), g = c.getContext('2d'), w = 4096 / BRANDS.length; g.textAlign = 'center'; g.textBaseline = 'middle';
  BRANDS.forEach(([t, bg, fg, esc], i) => { g.fillStyle = bg; g.fillRect(i * w, 0, w, 128); g.fillStyle = fg; g.font = '800 74px Saira, Arial, sans-serif'; g.save(); g.translate(i * w + w / 2 + (esc ? 48 : 0), 68); const m = g.measureText(t).width, k = Math.min(1, (w - (esc ? 160 : 50)) / m); g.scale(k, 1); g.fillText(t, 0, 0); g.restore(); if (esc) escudo(g, i * w + w / 2 + 48 - m * k / 2 - 62, 64, 46, esc); });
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
// Alvos com cara própria nos eventos. O fundo escuro marca até onde vale: a bola que encosta nele acerta, e ele separa o desenho da torcida
const CARA = {
  fogos: (g) => { const C = ['#ffd21f', '#ff3d94', '#43c6ff', '#ff7a1f']; for (const [n, r0, r1, d, v] of [[14, 62, 112, 8.5, 0], [10, 30, 72, 7, 0.3]]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + v, x = Math.cos(a), y = Math.sin(a), c = C[(i + (v ? 1 : 0)) % 4], nx = -y, ny = x; g.fillStyle = c; g.beginPath(); g.moveTo(x * r0, y * r0); g.lineTo(x * r1 + nx * d, y * r1 + ny * d); g.lineTo(x * r1 - nx * d, y * r1 - ny * d); g.fill(); g.beginPath(); g.arc(x * r1, y * r1, d, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x * r1, y * r1, d * 0.45, 0, 7); g.fill(); } const q = g.createRadialGradient(0, 0, 2, 0, 0, 34); q.addColorStop(0, '#fff'); q.addColorStop(0.4, '#ffe89a'); q.addColorStop(1, 'rgba(255,190,60,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); },
  peixe: (g) => { g.fillStyle = '#ff8a1f'; g.beginPath(); g.moveTo(-46, 0); g.lineTo(-104, -46); g.quadraticCurveTo(-84, 0, -104, 46); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-24, -40); g.quadraticCurveTo(10, -86, 40, -44); g.closePath(); g.fill(); g.fillStyle = '#ffb02e'; g.beginPath(); g.ellipse(18, 0, 82, 50, 0, 0, 7); g.fill(); g.strokeStyle = '#fff4d6'; g.lineWidth = 11; for (const x of [-22, 14]) { g.beginPath(); g.arc(x - 34, 0, 54, -0.72, 0.72); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(66, -13, 14, 0, 7); g.fill(); g.fillStyle = '#14182b'; g.beginPath(); g.arc(70, -13, 7, 0, 7); g.fill(); },
  balao: (g) => { const L = ['#e8331c', '#ffd21f', '#1b78c8', '#17b978']; g.save(); g.beginPath(); g.moveTo(0, -106); g.lineTo(84, -26); g.lineTo(34, 66); g.lineTo(-34, 66); g.lineTo(-84, -26); g.closePath(); g.clip(); L.forEach((c, i) => { g.fillStyle = c; g.fillRect(-88 + i * 44, -110, 45, 180); }); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(-90, -31, 180, 10); g.restore(); g.fillStyle = '#ff9a1f'; g.beginPath(); g.moveTo(-17, 72); g.quadraticCurveTo(0, 122, 17, 72); g.closePath(); g.fill(); g.fillStyle = '#5a2d14'; g.fillRect(-36, 63, 72, 11); },
};
export function caraTex(id) {
  const c = cv(256, 256), g = c.getContext('2d'); g.translate(128, 128); g.lineCap = g.lineJoin = 'round'; const f = id === 'fogos'; g.fillStyle = 'rgba(8,14,48,.62)'; if (f) { const q = g.createRadialGradient(0, 0, 40, 0, 0, 125); q.addColorStop(0, 'rgba(6,10,40,.85)'); q.addColorStop(0.7, 'rgba(6,10,40,.6)'); q.addColorStop(1, 'rgba(6,10,40,0)'); g.fillStyle = q; } g.beginPath(); g.arc(0, 0, 125, 0, 7); g.fill(); if (!f) { g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 121, 0, 7); g.stroke(); } CARA[id](g); return toTex(c);
}
// Telão do estádio
export function screenTex() { const c = cv(1024, 384), t = toTex(c); t.userData = { c, g: c.getContext('2d') }; return t; }
export function drawScreen(t, { big, l, r, sl, sr, flash }) {
  const { g } = t.userData; g.fillStyle = flash ? '#ffd21f' : '#0d1f7a'; g.fillRect(0, 0, 1024, 384); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = flash ? '#0b1445' : '#fff';
  if (big) { g.font = '900 230px Saira, Arial, sans-serif'; const m = g.measureText(big).width; g.save(); g.translate(512, 205); g.scale(Math.min(1, 940 / m), 1); g.fillText(big, 0, 0); g.restore(); }
  else { g.font = '800 90px Saira, Arial, sans-serif'; g.fillText(l, 210, 90); g.fillText(r, 814, 90); g.font = '900 210px Saira, Arial, sans-serif'; g.fillText(sl, 250, 245); g.fillText(sr, 774, 245); g.fillStyle = '#ffd21f'; g.fillText('–', 512, 225); }
  t.needsUpdate = true;
}
