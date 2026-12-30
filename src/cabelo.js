// Cabelos: tinta, dreads, tranças, cortes com lateral raspada, enfeites e desenhos na navalha. A cabeça e os cabelos mais antigos ficam em body.js.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';
import { facePt, sculpt, fur, hairCap, locks, line, Strands, lift3, rgb, mx, rnd, gs, CY, ROUGH } from './body.js';

const PI = Math.PI;
// ───── tinta ─────
// Quanto da segunda cor entra: t vai da raiz (0) à ponta (1), i é o número do fio e x, y, z é onde ele nasce
let PINTAS = null;   // só na primeira vez que alguém usa: este arquivo carrega antes de body.js
const pintas = () => (PINTAS ||= Array.from({ length: 96 }, (_, i) => { const y = 1 - 1.5 * (i + 0.5) / 96, a = i * 2.39996 + rnd(i, 71) * 0.5, q = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.sin(a) * q, y, Math.cos(a) * q, 0.75 + 0.5 * rnd(i, 72)]; }));
const onca = (x, y, z) => { let m = 9, k = 1, w = 0; for (const p of pintas()) { const d = (x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2; if (d < m) { m = d; k = p[3]; w = p[0] * 40; } } const d = Math.sqrt(m) / k, a = Math.atan2(y, x + z); return 1 - smooth((0.036 - Math.abs(d - 0.066)) / 0.014) * (Math.sin(a * 9 + w) > -0.55 ? 1 : 0.15); };
const TINTAS = {
  pontas: (t) => smooth((t - 0.6) / 0.1), degrade: (t) => smooth((t - 0.12) / 0.75), raiz: (t) => smooth((t - 0.14) / 0.12),
  luzes: (t, i) => (rnd(i, 61) < 0.36 ? smooth((t - 0.06) / 0.25) * (0.75 + 0.25 * rnd(i, 62)) : 0),
  mechas: (t, i, x, y, z) => (Math.sin(Math.atan2(x, z + 0.25) * 5 + 0.9) > 0.55 ? smooth((t - 0.04) / 0.12) : 0),
  reflexo: (t, i, x, y, z) => smooth((Math.sin(x * 25 + 0.6) * Math.sin(z * 25) - 0.12) / 0.12) * smooth((y - 0.3) / 0.12),
  metade: (t, i, x) => (x > 0 ? 1 : 0), frente: (t, i, x, y, z) => smooth((z - 0.28) / 0.1), onca: (t, i, x, y, z) => onca(x, y, z), arco: () => 1,
};
const ARCO = ['#ff4d5a', '#ff9a2b', '#ffe03a', '#35c76a', '#2f8df0', '#a24be8'];
let TI = null;
export const semTinta = () => { TI = null; };
export function usaTinta(L) { const f = TINTAS[L.tinta === 'luzes' && L.hair === 'buzz' ? 'reflexo' : L.tinta]; TI = f ? { f, c: lift3(L.tintaC || '#e6c66e'), a: L.tinta === 'arco' && ARCO.map(rgb) } : null; }
export const tinge = (B, t, i, x, y, z) => { if (!TI) return B; const k = TI.f(t, i, x, y, z); if (k <= 0) return B; return mx(B, TI.a ? TI.a[Math.floor((Math.atan2(x, z) / PI + 1) * 9 + 0.5) % 6] : TI.c, k); };

// Cortes com a lateral raspada: a sombra do cabelo na pele sobe em degradê, da altura `de` até `ate`
const DEGRADE = { degrade: [-0.12, 0.42], flat: [-0.1, 0.36], topete: [-0.05, 0.38], cachosD: [-0.05, 0.36], twists: [-0.2, 0.28], dreadsD: [-0.02, 0.36], dreadsM: [-0.1, 0.4], mullet: [-0.3, 0.3] };
export const raspado = (hr, y, z) => { const d = DEGRADE[hr]; return d && lerp(0.08, 0.86, smooth((y - d[0]) / (d[1] - d[0]))); };
// linha do cabelo dos novos (frente, lado, nuca)
export const LINHA = { degrade: [0.53, 0.02, -0.5], flat: [0.54, 0.02, -0.5], topete: [0.53, 0.04, -0.52], franja: [0.5, 0, -0.55], cachosD: [0.52, 0.02, -0.5], twists: [0.53, 0.02, -0.52], dreadsC: [0.5, 0, -0.55], dreadsG: [0.5, 0, -0.55], dreadsP: [0.52, 0.02, -0.55], dreadsD: [0.52, 0.03, -0.52], dreadsM: [0.52, 0.03, -0.52], trancasZ: [0.52, 0.04, -0.58], trancasP: [0.52, 0.04, -0.58], boxeadora: [0.52, 0.04, -0.6], box: [0.5, 0, -0.55], mullet: [0.52, 0.04, -0.75] };
// altura do cabelo na testa, para a faixa e a tira da máscara vestirem por cima
export const VOLUME = { degrade: 0.006, flat: 0.02, topete: 0.012, franja: 0.013, cachosD: 0.012, twists: 0.02, dreadsC: 0.022, dreadsG: 0.03, dreadsP: 0.014, dreadsD: 0.02, dreadsM: 0.018, trancasZ: 0.01, trancasP: 0.01, boxeadora: 0.012, box: 0.018, mullet: 0.01 };
// com boné ou chapéu, estes viram raspado
export const AMASSA = ['afro', 'mohawk', 'triangle', 'cachos', 'flat', 'topete', 'twists', 'cachosD', 'dreadsD', 'dreadsM'];

const n3 = (x, y, z, o) => o.set(x / 0.084, y / 0.12, z / 0.1).normalize();
const A = new THREE.Vector3(), B1 = new THREE.Vector3(), D = new THREE.Vector3(), PQ = new THREE.Vector3();
const fora = (p, R) => { A.set(p.x / 0.0835, p.y / 0.12, p.z / 0.1).normalize(); facePt(A.x, A.y, A.z, PQ); const m = PQ.length() + R, l = p.length(); if (l < m) p.multiplyScalar(m / l); };

// ───── enfeites ─────
// aneis: argolas de metal; contas: miçangas nas pontas; fio: linha colorida enrolada
export function enfeita(c, pts, R, i) {
  const q = c.enf; if (!q.length || c.lod) return; const M = pts.length - 1, at = (t) => { const f = clamp(t) * M, k = Math.min(M - 1, Math.floor(f)), u = f - k; return pts[k].map((v, j) => lerp(v, pts[k + 1][j], u)); }, tubo = (S, a, b, k, cor, rough, seg = 8) => { const n = 4; S.add(Array.from({ length: n + 1 }, (_, j) => at(lerp(a, b, j / n))), (t) => R * k * (t === 0 || t === 1 ? 0.86 : 1), () => cor, { seg, rough }); };
  const len = pts.reduce((s, p, k) => (k ? s + Math.hypot(...p.map((v, j) => v - pts[k - 1][j])) : 0), 0), mm = (v) => v / len, livre = clamp(1 - 0.12 / len, 0.25, 0.62);   // só no trecho que já saiu da cabeça
  if (q.includes('aneis') && rnd(i, 81) < 0.42) { const t = lerp(livre, 0.9, rnd(i, 82)), ouro = rgb(rnd(i, 83) < 0.8 ? '#f0b93a' : '#dfe3ea'); tubo(c.E, t, t + mm(0.0075), 1.32, ouro, 0.2); if (rnd(i, 84) < 0.4) tubo(c.E, t - mm(0.013), t - mm(0.009), 1.3, ouro, 0.2); }
  if (q.includes('fio') && rnd(i, 85) < 0.4) { const t = lerp(livre * 0.8, 0.72, rnd(i, 86)); tubo(c.E, t, t + mm(0.02), 1.2, c.enfC, 0.85, 6); }
  if (q.includes('contas') && rnd(i, 87) < 0.75) { const e = pts[M], d = at(1 - mm(0.01)), v = e.map((a, j) => a - d[j]), l = Math.hypot(...v) || 1; for (let k = 0; k < 2; k++) { const p = e.map((a, j) => a + v[j] / l * (k * 0.0105 - 0.004)); c.E.add([-1, -0.6, 0, 0.6, 1].map((s) => p.map((a, j) => a + v[j] / l * s * 0.0052)), (t) => Math.max(0.0021, 0.0062 * Math.sin(PI * lerp(0.12, 0.88, t))), () => (k ? [0.92, 0.9, 0.86] : c.enfC), { seg: 7, rough: 0.25 }); } }
}
// superfície torcida do dread; trança e twist mudam só o passo e a força do relevo
const TIPOS = { dread: { v: 260, r: 0.12, s: 0.2, n: 0.06, rough: 0.84 }, twist: { v: 620, r: 0.2, s: 0.3, n: 0.03, rough: 0.75 }, tranca: { v: 640, r: 0.05, s: 0.12, n: 0.16, rough: 0.6 } };
function fio(c, S, pts, R, i, raiz, { tipo = 'dread', seg = 7, ponta = 0.55, escuro = 0.55 } = {}) {
  const T = TIPOS[tipo], ph = rnd(i, 6) * 6.3, tom = 0.82 + 0.32 * rnd(i, 8), M = pts.length - 1, Lg = []; let len = 0; pts.forEach((p, k) => { if (k) len += Math.hypot(...p.map((v, j) => v - pts[k - 1][j])); Lg.push(len); });
  const gomo = (t) => Math.abs(Math.sin(Lg[Math.round(t * M)] * T.v * 0.5 + ph)), torce = (t, g) => Math.sin(g * 2 + Lg[Math.round(t * M)] * T.v + ph);
  S.add(pts, (t) => R * (0.5 + 0.5 * smooth(t * 6)) * (1 - T.n + 2 * T.n * gomo(t)) * lerp(1, ponta, smooth((t - 0.6) / 0.4)), (t, k, g) => { const q = tinge(c.B, t, i, ...raiz), s = tom * lerp(escuro, 1.08, smooth(t * 5)) * (1 + T.s * torce(t, g)) * (tipo === 'tranca' ? 0.72 + 0.4 * gomo(t) : 1) * (0.92 + 0.1 * k); return [q[0] * s, q[1] * Math.pow(s, 1.12), q[2] * Math.pow(s, 1.25)]; }, { seg, raso: -0.4, rough: T.rough, rel: (t, g) => 1 + T.r * torce(t, g) });
}
// Mechas que saem da cabeça, dobram com o peso e escorregam por cima dela. onde(x, y, z): quais raízes valem; pente: para onde são levadas
function soltos(c, linha, { n, rad, len, alto = 1, cai = 16, onde, pente = [0, 0, 0], m = 11, seg = 7, tipo, frente = 0.4, ponta, deita = 0.6 }) {
  if (c.lod) { n = Math.round(n * 0.4); rad *= 1.5; m = 6; seg = 5; } const S = new Strands(), P = new THREE.Vector3(), p = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const y = 1 - 1.6 * (i + 0.5) / n, a = i * 2.39996 + (rnd(i, 1) - 0.5) * 0.2, q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.sin(a) * q, z = Math.cos(a) * q; if (y < line(x, z, ...linha) + 0.04 || (onde && !onde(x, y, z)) || !c.free(y, z) || y > c.capY) continue;
    facePt(x, y, z, P); n3(x, y, z, d); const R = rad * (0.86 + 0.28 * rnd(i, 3)), fr = smooth((z - 0.35) / 0.4), L = len * (0.82 + 0.36 * rnd(i, 4)) * (1 - frente * fr), ds = L / m, pts = []; p.copy(P).addScaledVector(d, -0.002); { let hx = x + (rnd(i, 5) - 0.5) * 0.5 + pente[0] * 3, hz = z + (rnd(i, 7) - 0.5) * 0.5 + pente[2] * 3; const h = Math.hypot(hx, hz) || 1; d.multiplyScalar(alto); d.x += hx / h * deita; d.y += pente[1]; d.z += hz / h * deita; d.normalize(); if (d.y > 0.86) { d.y = 0.86; const g = Math.hypot(d.x, d.z) || 1; d.x *= 0.51 / g; d.z *= 0.51 / g; } }   // já nasce deitada para um lado, senão as do topo nunca caem
    for (let k = 0; k <= m; k++) { pts.push([p.x, p.y + CY, p.z]); d.y -= cai * ds; d.x += pente[0] * ds * 9; d.z += pente[2] * ds * 9; d.normalize(); p.addScaledVector(d, ds); fora(p, R * 0.85); }
    fio(c, S, pts, R, i, [x, y, z], { tipo, seg, ponta }); enfeita(c, pts, R, i);
  }
  c.G.push(S.geo());
}
// Cabelo preso atrás: fileiras que correm pela cabeça até o elástico e um rabo solto
function preso(c, linha, { fila, rad, tipo, alto = 0.3, rabo, len, seg = 7 }) {
  const ty = c.under || c.band || c.crown ? 0.12 : alto, tz = -Math.sqrt(1 - ty * ty), S = new Strands(), v = new THREE.Vector3(), t0 = new THREE.Vector3(0, ty, tz), r = new THREE.Vector3(), E = c.lod ? 1.5 : 1; let id = 0;
  for (const [x, y, z] of fila) {
    if (!c.free(y, z)) continue; const i = id++; r.set(x, y, z).normalize(); const an = Math.acos(clamp(r.dot(t0), -1, 1)), m = Math.max(4, Math.round(an * (c.lod ? 5 : tipo === 'tranca' ? 22 : 9))), pts = []; if (an < 0.12) continue;
    for (let k = 0; k <= m; k++) { const t = k / m * 0.96, s = Math.sin(an), u = Math.sin((1 - t) * an) / s, w = Math.sin(t * an) / s; A.set(r.x * u, r.y * u + ty * w, r.z * u + tz * w).normalize(); facePt(A.x, A.y, A.z, v); const o = (rad * E * 0.4 * smooth(t * 8) + 0.004 * smooth((t - 0.75) / 0.2)) / v.length(); pts.push([v.x * (1 + o), v.y * (1 + o) + CY, v.z * (1 + o)]); }
    fio(c, S, pts, rad * E, i, [x, y, z], { tipo, seg: c.lod ? 5 : seg, ponta: 0.8, escuro: 0.75 });
  }
  facePt(0, ty, tz, v); const oy = v.y + CY + ty * 0.012, oz = v.z + tz * 0.014, el = c.enfC, n = c.lod ? 8 : rabo;
  S.add(Array.from({ length: 17 }, (_, k) => { const a = k / 16 * PI * 2; return [Math.cos(a) * 0.0185, oy - Math.sin(a) * 0.0185 * tz, oz + Math.sin(a) * 0.0185 * ty]; }), () => 0.0056, () => el, { seg: 7, rough: ROUGH.cloth, ref: [0, ty, tz] });
  for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / n), L = len * (0.82 + 0.3 * rnd(i, 51)), pts = [], M = c.lod ? 6 : tipo === 'tranca' ? 26 : 14; for (let k = 0; k <= M; k++) { const t = k / M, b = 0.012 + 0.026 * smooth(t * 2.2); pts.push([Math.cos(a) * q * b * 1.25 + 0.003 * Math.sin(t * 7 + i), oy + 0.022 * Math.sin(t * 2.6) * (1 - t) + Math.sin(a) * q * b * (1 - t) - L * Math.pow(t, 1.45), oz - 0.05 * Math.sin(Math.min(1, t * 2) * PI / 2) + 0.01 * t * t + Math.sin(a) * q * b * 0.8]); } fio(c, S, pts, rad * E * 1.02, 300 + i, [Math.cos(a) * q, ty, tz], { tipo, seg: c.lod ? 5 : seg }); enfeita(c, pts, rad, 300 + i); }
  c.G.push(S.geo());
}
// Trança de três pernas de verdade: cada mecha vai e volta, passando por cima e por baixo das outras. eixo: pontos do meio
function trancao(c, S, eixo, W, { passo = 0.034, i0 = 0, raiz }) {
  const M = eixo.length - 1, V = eixo.map((p) => new THREE.Vector3(...p)), L = [0]; for (let k = 1; k <= M; k++) L.push(L[k - 1] + V[k].distanceTo(V[k - 1]));
  for (let j = 0; j < 3; j++) { const pts = []; for (let k = 0; k <= M; k++) { D.copy(V[Math.min(M, k + 1)]).sub(V[Math.max(0, k - 1)]).normalize(); A.set(V[k].x, (V[k].y - CY) * 0.7, V[k].z); A.addScaledVector(D, -A.dot(D)).normalize(); B1.crossVectors(D, A); const f = L[k] / passo * PI * 2 + j * PI * 2 / 3, w = W * (0.45 + 0.55 * smooth(k / M * 7)) * (1 - 0.45 * smooth((k / M - 0.75) / 0.25)); pts.push([V[k].x + B1.x * w * 0.62 * Math.sin(f) + A.x * w * 0.34 * Math.sin(2 * f), V[k].y + B1.y * w * 0.62 * Math.sin(f) + A.y * w * 0.34 * Math.sin(2 * f), V[k].z + B1.z * w * 0.62 * Math.sin(f) + A.z * w * 0.34 * Math.sin(2 * f)]); }
    S.add(pts, (t) => W * 0.56 * (0.45 + 0.55 * smooth(t * 7)) * (1 - 0.5 * smooth((t - 0.75) / 0.25)), (t, k, g) => { const q = tinge(c.B, t, i0 + j, ...raiz), s = (0.8 + 0.12 * j) * (0.74 + 0.3 * k) * (1 + 0.1 * Math.sin(g * 5)); return q.map((v) => v * s); }, { seg: c.lod ? 5 : 8, rough: 0.55, fios: i0 + j }); }
}
// Fileiras nagô: da testa à nuca. zig: quanto a fileira serpenteia
export function nago(c, { n = 13, rabo = 1, zig = 0 } = {}) {
  const S = new Strands(), v = new THREE.Vector3(), { lod, under } = c, B = c.B; if (lod) n = 7; const m = lod ? 16 : zig ? 96 : 70, R = under ? 0.0034 : lod ? 0.0085 : 0.0062;
  for (let i = 0; i < n; i++) {
    const o = ((i + 0.5) / n - 0.5) * 2, pts = [], a0 = -Math.acos(lerp(0.56, 0.4, o * o)), a1 = 2.05; let e;
    for (let k = 0; k <= m; k++) { const t = k / m, a = lerp(a0 + (under ? 0.4 : 0), a1, t), w = zig * Math.asin(Math.sin(t * 26)) / 1.57 * smooth(t * 6) * smooth((1 - t) * 5), x = clamp(Math.sin(o * 1.25) * (0.98 - 0.45 * smooth((t - 0.45) / 0.55)) * (0.72 + 0.28 * smooth(t * 3)) + w, -0.97, 0.97), q = Math.sqrt(1 - x * x), y = Math.cos(a) * q, z = -Math.sin(a) * q; facePt(x, y, z, v); const h = (R * 0.45 + (k % 2 ? 0.0006 : 0)) / v.length(); e = [v.x * (1 + h), v.y * (1 + h) + CY, v.z * (1 + h)]; pts.push(e); }
    const r = pts.length, F = lod ? 3 : 12; for (let k = 1; k <= F; k++) { const t = k / F; pts.push([e[0] * (1 - 0.12 * t), e[1] - 0.052 * rabo * t, e[2] - 0.012 * Math.sin(t * 2.4)]); }
    const L2 = pts.length - 1, x0 = Math.sin(o * 1.25) * 0.9; S.add(pts, (t) => { const k = Math.round(t * L2); return R * (0.35 + 0.65 * smooth(t * 14)) * (0.84 + 0.22 * Math.abs(Math.sin(k * 0.9))) * (t > 0.97 ? 0.7 : 1); }, (t, k) => { const j = Math.round(t * L2), q = (0.62 + 0.42 * Math.abs(Math.sin(j * 0.9))) * (0.9 + 0.15 * k); return tinge(B, t, i, x0, Math.cos(lerp(a0, a1, t)), -Math.sin(lerp(a0, a1, t))).map((c) => c * q); }, { seg: lod ? 5 : 8, raso: -0.4, flat: 1.15, rough: 0.62 }); enfeita(c, pts.slice(r - 3), R, i);
  }
  c.G.push(S.geo());
}
// Couro cabeludo pintado em malha fina: a navalha e as estampas saem nítidas
const CLARO = [1, 0.77, 0.55];
export function rente(c, k0) { const { L, lod, hr } = c, H = rgb(c.H), pele = rgb(L.skinC), Li = c.linha; c.G.push(sculpt(lod, (x, y, z, P) => { facePt(x, y, z, P); const e = y - line(x, z, ...Li), k = (raspado(hr, y, z) ?? k0) * smooth((e + 0.04) / 0.13), l = P.length(), testa = z > 0 ? 0.08 * smooth(z / 0.3) * Math.exp(-((P.x / 0.026) ** 2) - (((P.y - 0.056) / 0.017) ** 2)) : 0;   // testa: o mesmo clarão da pele de baixo, para a borda sumir
   P.multiplyScalar(1 + lerp(-0.004, 0.0011, smooth((e + 0.13) / 0.08)) / l); P.y += CY; return [...mx(mx(pele, CLARO, testa), tinge(H, hr === 'buzz' ? 0.95 : 0.02, 7, x, y, z), k), ROUGH.skin + 0.12 * k]; }, lod ? true : 2, true)); }

// ───── desenho na navalha ─────
// Fita colada na cabeça. pts: direções [x, y, z]; w: largura; off: altura sobre a pele
export function fita(pts, w, off, cor, rough = ROUGH.skin, { cols = 4, larg } = {}) {
  const M = pts.length - 1, p = [], c = [], r = [], I = [], v = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Vector3();
  for (let k = 0; k <= M; k++) { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(M, k + 1)], d = pts[k]; t.set((b[0] - a[0]) * 0.084, (b[1] - a[1]) * 0.12, (b[2] - a[2]) * 0.1).normalize(); n3(...d, n); s.crossVectors(n, t).normalize(); const W = w * (larg ? larg(k / M) : 1);
    for (let j = 0; j <= cols; j++) { const u = j / cols * 2 - 1, h = W / 2 * u; q.set(d[0] + s.x * h / 0.084, d[1] + s.y * h / 0.12, d[2] + s.z * h / 0.1).normalize(); facePt(q.x, q.y, q.z, v); const o = (Math.abs(u) === 1 ? -0.0004 : off) + (k === 0 || k === M ? -off - 0.0002 : 0); p.push(v.x + n.x * o, v.y + CY + n.y * o, v.z + n.z * o); c.push(...cor); r.push(rough); } }
  const N = cols + 1; for (let k = 0; k < M; k++) for (let j = 0; j < cols; j++) { const a = k * N + j; I.push(a, a + 1, a + N, a + 1, a + N + 1, a + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// ponto da lateral: a = ângulo a partir da frente, y = altura
const lado = (s, a, y) => { const q = Math.sqrt(1 - y * y); return [s * Math.sin(a) * q, y, Math.cos(a) * q]; };
const liga = (P, n = 7) => { const o = []; for (let k = 0; k < P.length - 1; k++) for (let j = k ? 1 : 0; j <= n; j++) o.push([lerp(P[k][0], P[k + 1][0], j / n), lerp(P[k][1], P[k + 1][1], j / n)]); return o; };
const RISCOS = {
  um: [[[0.95, 0.4], [1.5, 0.36], [2.15, 0.22]]], dois: [[[0.95, 0.42], [1.5, 0.38], [2.15, 0.24]], [[1.05, 0.3], [1.5, 0.265], [2.05, 0.14]]],
  raio: [[[1.02, 0.42], [1.5, 0.27], [1.42, 0.38], [2.0, 0.12]]], tribal: [[[1.0, 0.42], [1.35, 0.26], [1.7, 0.4], [2.05, 0.22]], [[1.15, 0.24], [1.4, 0.13], [1.72, 0.26], [2.0, 0.1]]],
  onda: [Array.from({ length: 16 }, (_, k) => [1 + k * 0.085, 0.34 - k * 0.012 + 0.055 * Math.sin(k * 1.25)])], estrela: [Array.from({ length: 6 }, (_, k) => { const a = k * PI * 4 / 5; return [1.6 + 0.17 * Math.sin(a), 0.27 + 0.13 * Math.cos(a)]; })],
};
export function navalha(c) { const R = RISCOS[c.L.risco]; if (!R || c.lod) return; const cor = rgb(c.L.skinC).map((v) => Math.min(1, v * 1.12 + 0.012)); for (const s of [-1, 1]) for (const l of R) c.G.push(fita(liga(l, l.length > 8 ? 2 : 8).map(([a, y]) => lado(s, 1.17 + (a - 0.95) * 0.86, y)), 0.0056, 0.002, cor)); }

// ───── os cabelos ─────
const alto = (k) => (x, y) => y > k + 0.05 * Math.abs(x);
export const CORTES = {
  degrade(c) { rente(c); c.cap({ front: 0.53, side: 0.42, back: 0.34, top: 0.007, sides: 0.0008, grain: 0.0008, freq: 44 }); c.G.push(fur(c.N(3900), c.H, (x, y, z, i) => { const e = y - line(x, z, 0.52, 0.36, 0.26); if (e < 0 || !c.free(y, z)) return null; const k = smooth(e / 0.3); return { len: lerp(0.0035, 0.014, k), h: lerp(0.0006, 0.004, k), off: lerp(0.0002, 0.0065, k), c: [0.35 * x + (rnd(i, 32) - 0.5) * 0.35, -0.5 * (1 - k), 1], rad: lerp(0.0011, 0.0017, k) * c.RL }; }, { steps: 2, seg: 3, flat: 1.8, vary: 0.4 })); },
  topete(c) { // frente comprida, penteada para cima e para trás
    rente(c); c.cap({ front: 0.53, side: 0.4, back: 0.3, top: 0.016, sides: 0.001, grain: 0.0012, freq: 40 });
    // as mechas andam em grupos: fios vizinhos dividem direção e comprimento, com a ponta caindo para trás e para um lado
    c.G.push(fur(c.N(3000), c.H, (x, y, z, i) => { const e = y - line(x, z, 0.51, 0.35, 0.24); if (e < 0 || !c.free(y, z)) return null; const k = smooth(e / 0.28), fr = smooth((z - 0.02) / 0.5) * smooth((0.42 - Math.abs(x)) / 0.3 + 0.3), g = Math.round(x * 9 + z * 2.5) * 13 + Math.round(z * 5) * 7, r = rnd(g, 62) - 0.5, r2 = rnd(g, 63); return { len: (lerp(0.007, 0.03, k) + 0.03 * fr) * (0.85 + 0.3 * r2), h: lerp(0.001, 0.005, k) + 0.012 * fr * k * (0.7 + 0.6 * r2), off: lerp(0.0003, 0.012, k) + 0.012 * fr * smooth(e / 0.16), c: [0.35 * x + 0.32 * fr + r * 0.5 + (rnd(i, 32) - 0.5) * 0.16, -0.35 * (1 - k), -1], rad: lerp(0.0012, 0.0021, k) * c.RL }; }, { steps: c.lod ? 2 : 4, seg: 3, flat: 2.2, vary: 0.4 }));
  },
  franja(c) { // reto, caindo sobre a testa
    c.cap({ top: 0.012, sides: 0.006, grain: 0.0011, freq: 46, wave: 0.0012 });
    c.G.push(fur(c.N(3000), c.H, (x, y, z, i) => { const e = y - line(x, z, 0.48, -0.02, -0.5); if (e < 0 || !c.free(y, z)) return null; const k = smooth(e / 0.35), fr = smooth((z - 0.2) / 0.4); return { len: lerp(0.014, 0.034, k) * (1 + 0.5 * fr) * (0.85 + 0.3 * rnd(i, 31)), h: lerp(0.002, 0.006, k) + 0.004 * fr, off: lerp(0.003, 0.0115, k), c: [0.5 * x + (rnd(i, 32) - 0.5) * 0.2, lerp(-0.9, -0.25, k), lerp(0.1, 0.75, smooth((z + 0.4) / 0.8))], rad: lerp(0.0014, 0.0021, k) * c.RL }; }, { steps: c.lod ? 2 : 4, seg: 3, flat: 2.1, vary: 0.4 }));
  },
  flat(c) { // topo reto, como uma mesa
    rente(c); const v = new THREE.Vector3(), T = c.crown ? 0.13 : 0.162, vol = (x, y, z, P) => { const e = y - line(x, z, 0.54, 0.3, 0.2); if (e < 0) return 0; v.set(x * 0.16, 1, z * 0.16); const k = smooth(e / 0.42); return lerp(0.002, Math.max(0.004, T - 0.007 * (x * x + z * z) - P.y), k); };
    c.G.push(sculpt(c.lod, (x, y, z, P) => { facePt(x, y, z, P); const k = vol(x, y, z, P); if (k) P.addScaledVector(v, k - 0.003); else P.multiplyScalar(0.95); P.y += CY; const q = tinge(c.B, 0.5, 3, x, y, z); return [q[0] * 0.55, q[1] * 0.55, q[2] * 0.55, 0.95]; }, true));
    c.G.push(fur(c.N(2900), c.H, (x, y, z, i, P) => { const k = vol(x, y, z, P); if (k < 0.002 || !c.free(y, z)) return null; P.addScaledVector(v, k - 0.003); return { len: 0.003, h: 0.0045, off: -0.001, c: [rnd(i, 33) - 0.5, rnd(i, 34) - 0.5, rnd(i, 35) - 0.5], curl: 0.0026 * c.RL, rad: 0.0021 * c.RL }; }, { steps: 3, seg: 3, flat: 1, rough: 0.95, vary: 0.65 }));
  },
  cachosD(c) { // cachos altos caindo na testa, lateral raspada
    rente(c); const vol = (x, y, z) => { const e = y - line(x, z, 0.5, 0.38, 0.3); return 0.036 * smooth(e / 0.35) * (1 + 0.25 * smooth(z)) * (c.crown ? 0.4 : 1); };
    c.G.push(sculpt(c.lod, (x, y, z, P) => { facePt(x, y, z, P); const v = vol(x, y, z), k = v < 0.002 ? -0.006 : v * 0.85 - 0.002 + 0.003 * Math.sin(x * 23 + y * 11) * Math.sin(y * 21 + z * 17), l = P.length(), q = tinge(c.B, 0.4, 3, x, y, z); P.multiplyScalar(1 + k / l); P.y += CY; return [q[0] * 0.55, q[1] * 0.55, q[2] * 0.55, 0.8]; }, true));
    c.G.push(fur(c.N(1350), c.H, (x, y, z, i) => { const v = vol(x, y, z); if (v < 0.004 || !c.free(y, z)) return null; const k = smooth(v / 0.03), fr = smooth((z - 0.45) / 0.3); return { len: lerp(0.008, 0.022, k) * (1 + 0.5 * fr), h: lerp(0.003, 0.013, k) * (1 - 0.6 * fr), off: v * 0.9 - 0.002, c: [x * 0.9 + (rnd(i, 33) - 0.5) * 0.9, -0.35 - 0.4 * fr, 0.4 + 0.5 * fr + (rnd(i, 35) - 0.5) * 0.6], curl: 0.0068 * Math.min(1.5, c.RL), rad: 0.0029 * c.RL }; }, { steps: c.lod ? 3 : 8, seg: c.lod ? 3 : 4, flat: 1.2, rough: 0.52, vary: 0.6 }));
  },
  twists(c) { rente(c); c.raizes(); soltos(c, [0.52, 0.24, 0.02], { n: 520, rad: 0.0045, len: 0.05, alto: 1, cai: 24, deita: 0.45, tipo: 'twist', m: 9, seg: 6, frente: 0.1 }); },
  dreadsC(c) { c.raizes(); soltos(c, c.linha, { n: 300, rad: 0.0072, len: 0.1, alto: 0.7, cai: 30, deita: 0.8, m: 12, frente: 0.42 }); },
  dreadsG(c) { c.raizes(); c.G.push(locks(c.lod, c.H, c.linha, { n: c.lod ? 44 : 104, rad: c.lod ? 0.016 : 0.0125, twist: 0.8, drop: -0.012, face: 1.25, maxY: c.capY, lift: c.lift * 1.2, spread: 0.014, wave: 0.006, cada: (p, R, i) => enfeita(c, p, R, i) })); },
  dreadsD(c) { rente(c); c.raizes(0.4); soltos(c, c.linha, { n: 420, rad: 0.0074, len: 0.165, alto: 0.6, cai: 30, deita: 0.9, onde: alto(0.4), pente: [-0.42, 0, -0.06], m: 15, frente: 0.6 }); },
  dreadsM(c) { rente(c); c.raizes(0.36, 0.3); soltos(c, c.linha, { n: 460, rad: 0.0076, len: 0.135, alto: 1.3, cai: 21, deita: 0.7, onde: (x, y, z) => Math.abs(x) < 0.27 && y > (z < 0 ? -0.3 : 0.5), pente: [0, 0.1, -0.25], m: 13, frente: 0.25 }); },
  dreadsP(c) { c.raizes(); const F = []; for (let i = 0; i < 150; i++) { const y = 1 - 1.55 * (i + 0.5) / 150, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.sin(a) * q, z = Math.cos(a) * q; if (y > line(x, z, ...c.linha) + 0.04 && (i % (c.lod ? 3 : 1)) === 0) F.push([x, y, z]); } preso(c, c.linha, { fila: F, rad: 0.0068, tipo: 'dread', alto: 0.42, rabo: 30, len: 0.2 }); },
  trancasZ(c) { nago(c, { n: 9, zig: 0.085, rabo: 1.2 }); },
  trancasP(c) { const F = [], n = c.lod ? 9 : 19; for (let i = 0; i < n; i++) { const a = lerp(-1.95, 1.95, i / (n - 1)), y = line(Math.sin(a), Math.cos(a), ...c.linha) + 0.03, q = Math.sqrt(1 - y * y); F.push([Math.sin(a) * q, y, Math.cos(a) * q]); } preso(c, c.linha, { fila: F, rad: 0.0062, tipo: 'tranca', alto: 0.5, rabo: 22, len: 0.24, seg: 7 }); },
  boxeadora(c) { // duas tranças grossas coladas, que descem pelas costas
    c.cap({ top: 0.006, sides: 0.0035, grain: 0.0012, freq: 40 }); const S = new Strands(), v = new THREE.Vector3(), n = c.lod ? 20 : 78, W = c.under ? 0.009 : 0.0165;
    for (const s of [-1, 1]) { const E = []; for (let k = 0; k <= n; k++) { const t = k / n, a = lerp(c.under ? -0.2 : -0.86, 2.02, t), x = s * (0.3 + 0.2 * Math.sin(t * PI * 0.8)), q = Math.sqrt(1 - x * x); facePt(x, Math.cos(a) * q, -Math.sin(a) * q, v); const o = W * 0.3 / v.length(); E.push([v.x * (1 + o), v.y * (1 + o) + CY, v.z * (1 + o)]); }
      const e = E[n], m = c.lod ? 8 : 34; for (let k = 1; k <= m; k++) { const t = k / m; E.push([e[0] + s * 0.012 * t, e[1] - 0.15 * t, e[2] - 0.03 * Math.sin(t * 1.9)]); } trancao(c, S, E, W, { i0: s > 0 ? 10 : 0, raiz: [s * 0.4, 0.4, 0.1] });
      const f = E[E.length - 3], g = E[E.length - 6]; S.add([g, f], () => W * 0.62, () => c.enfC, { seg: 8, rough: 0.8 }); enfeita(c, E.slice(-Math.round(m * 0.8)), W * 0.75, 1); }
    c.G.push(S.geo());
  },
  box(c) { c.raizes(); c.G.push(locks(c.lod, c.H, c.linha, { n: c.lod ? 66 : 230, rad: c.lod ? 0.0105 : 0.0058, twist: 2.2, tranca: true, drop: -0.05, face: 1.3, maxY: c.capY, lift: c.lift * 0.8, spread: 0.01, wave: 0.004, cada: (p, R, i) => enfeita(c, p, R, i) })); },
  mullet(c) { rente(c); c.cap({ front: 0.52, side: 0.34, back: 0.1, top: 0.011, sides: 0.0015, grain: 0.0012, freq: 44 });
    c.G.push(fur(c.N(2100), c.H, (x, y, z, i) => { const e = y - line(x, z, 0.5, 0.3, 0); if (e < 0 || !c.free(y, z)) return null; const k = smooth(e / 0.3), fr = smooth((z - 0.4) / 0.3); return { len: lerp(0.006, 0.026, k), h: lerp(0.001, 0.005, k) + 0.013 * fr * k, off: lerp(0.0005, 0.0105, k), c: [0.4 * x + (rnd(i, 32) - 0.5) * 0.3, -0.6 * (1 - k), lerp(-0.6, 0.5, fr)], rad: lerp(0.0012, 0.002, k) * c.RL }; }, { steps: c.lod ? 2 : 3, seg: 3, flat: 2, vary: 0.45 }));
    c.G.push(locks(c.lod, c.H, c.linha, { n: c.lod ? 100 : 400, rad: c.lod ? 0.012 : 0.0066, drop: 0.004, face: 2.05, flat: 1.7, spread: 0.014, wave: 0.009, maxY: Math.min(c.capY, 0.62), lift: 0.004, onde: (x, y, z) => z < -0.3 })); },
};
