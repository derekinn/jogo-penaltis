// Detalhes do rosto e o que se veste na cabeça: risco na sobrancelha, pintura, fita no nariz, touca, chapéu e tiara.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';
import { lista } from './data.js';
import { mix, lum } from './tex.js';
import { facePt, sculpt, Strands, rgb, mx, rnd, arco, gs, CY, ROUGH } from './body.js';
import { fita } from './cabelo.js';

const PI = Math.PI, P = new THREE.Vector3();
// direção [x, y, z] que cai no ponto (X, Y) do rosto, em metros
function mira(X, Y) { let x = X / 0.08, y = Y / 0.12, z = 1; for (let k = 0; k < 6; k++) { z = Math.sqrt(Math.max(0.01, 1 - x * x - y * y)); facePt(x, y, z, P); x += (X - P.x) / 0.085; y += (Y - P.y) / 0.13; } return [x, y, Math.sqrt(Math.max(0.01, 1 - x * x - y * y))]; }
const risca = (A, w, off, cor, o = {}) => { const n = 9, L = []; for (let k = 0; k < A.length - 1; k++) for (let j = k ? 1 : 0; j <= n; j++) L.push(mira(lerp(A[k][0], A[k + 1][0], j / n), lerp(A[k][1], A[k + 1][1], j / n))); return fita(L, w, off, cor, o.rough ?? ROUGH.skin, o); };
// figura cheia: contorno em volta do centro, com a malha acompanhando a bochecha
function figura(X, Y, pts, off, cor) {
  const p = [], c = [], r = [], I = [], N = pts.length, R = 4, v = new THREE.Vector3(), por = (x, y, o) => { facePt(...mira(x, y), v); const l = v.length(); p.push(v.x * (1 + o / l), v.y * (1 + o / l) + CY, v.z * (1 + o / l)); c.push(...cor); r.push(ROUGH.skin); };
  por(X, Y, off); for (let k = 1; k <= R; k++) for (const [a, b] of pts) por(X + a * k / R, Y + b * k / R, k === R ? off * 0.5 : off);
  for (let i = 0; i < N; i++) { const n = (i + 1) % N; I.push(0, 1 + i, 1 + n); for (let k = 0; k < R - 1; k++) { const a = 1 + k * N; I.push(a + i, a + N + i, a + n, a + n, a + N + i, a + N + n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 1)); g.setIndex(I); g.computeVertexNormals(); { const q = g.attributes.normal; if (q.getZ(0) < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); } } return g;
}
const volta = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * PI * 2));
const ESTRELA = (s) => Array.from({ length: 20 }, (_, i) => { const k = i / 2, a = k * PI / 5, R = (j) => (j % 2 ? 0.42 : 1), r = i % 2 ? (R(k - 0.5) + R(k + 0.5)) / 2 * 0.86 : R(k); return [Math.sin(a) * r * s, Math.cos(a) * r * s]; }), CORACAO = (s) => volta(26, (a) => [16 * Math.sin(a) ** 3 * s / 17, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s / 17]);

// falhas feitas na navalha: [lado, distância do nariz]. x > 0 é o lado esquerdo do personagem
const FALHAS = { risco: [[1, 0.0385]], risco2: [[1, 0.0355], [1, 0.0415]], risco3: [[1, 0.0335], [1, 0.0385], [1, 0.0435]], riscoD: [[1, 0.0385], [-1, 0.0385]], falha: [[1, 0.032]] };
export function sobrancelha(L, lod) {
  if (lod) return []; const pele = rgb(L.skinC), larga = L.brow === 'falha';
  return (FALHAS[L.brow] || []).map(([s, ax]) => { const y = arco(ax); return risca([[s * (ax - 0.0024), y - 0.0052], [s * (ax + 0.0024), y + 0.0052]], larga ? 0.0074 : 0.0034, 0.0006, pele); });
}
// pintura que é tom de pele, sem peça por cima
export function pintaPele(L, c, p, fr) {
  if (L.pint !== 'metade' || !fr) return c; const [a, b] = cores(L), ax = Math.abs(p.x), Y = p.y, k = fr * smooth((0.066 - ax) / 0.012) * smooth((0.062 - Y) / 0.012) * smooth((Y + 0.1) / 0.014) * (1 - gs(ax - 0.0315, 0.014) * gs(Y - 0.0135, 0.008));
  return mx(c, p.x > 0 ? a : b, 0.82 * k);
}
const cores = (L) => { const [a, b] = L.time || ['#ffd21f', '#0f8a56'], c = L.pintC || a; return [rgb(c), rgb(L.pintC ? (lum(c) > 0.6 ? '#17171c' : '#ffffff') : b)]; };
export function marcas(L, lod) {
  if (lod) return []; const G = [], p = L.pint, [a, b] = cores(L), preto = rgb('#121214');
  if (p === 'guerra') for (const s of [-1, 1]) G.push(risca([[s * 0.0175, -0.0085], [s * 0.034, -0.0095], [s * 0.05, -0.0045]], 0.0085, 0.0009, L.pintC ? a : preto, { larg: (t) => 0.55 + 0.45 * Math.sin(t * PI) }));
  if (p === 'listras') for (const s of [-1, 1]) for (const [k, c] of [[0, a], [1, b], [2, a]]) G.push(risca([[s * 0.0265, -0.013 - k * 0.0072], [s * 0.057, -0.004 - k * 0.0084]], 0.0058, 0.0009, c));
  if (p === 'raio') { const f = [[0.043, 0.007], [0.031, -0.0165], [0.0435, -0.0145], [0.0305, -0.043]]; G.push(risca(f, 0.0092, 0.0008, b, { larg: (t) => 0.55 + 0.6 * Math.sin(t * PI) }), risca(f, 0.0056, 0.0014, a, { larg: (t) => 0.4 + 0.7 * Math.sin(t * PI) })); }
  if (p === 'estrela') G.push(figura(0.0415, -0.0175, ESTRELA(0.0125), 0.0008, b), figura(0.0415, -0.0175, ESTRELA(0.0092), 0.0014, a));
  if (p === 'coracao') G.push(figura(0.041, -0.0165, CORACAO(0.0088), 0.0009, L.pintC ? a : rgb('#d81f3a')));
  if (p === 'sardas') { const c = rgb(mix(L.skinC, '#5a1f08', 0.42)); for (let i = 0; i < 38; i++) { const x = (rnd(i, 91) - 0.5) * 0.094, y = -0.0135 + (rnd(i, 92) - 0.5) * 0.026 + 0.004 * Math.cos(x * 60), s = 0.0009 + 0.0009 * rnd(i, 93); if (Math.abs(x) < 0.011 && y < -0.015) continue; G.push(figura(x, y, volta(6, (q) => [Math.cos(q) * s, Math.sin(q) * s]), 0.0005, c)); } }
  if (lista(L.acc).includes('fita')) { const c = rgb('#f1ece2'); G.push(risca([[-0.0215, -0.0105], [-0.011, -0.006], [0, -0.0035], [0.011, -0.006], [0.0215, -0.0105]], 0.0105, 0.0012, c, { rough: 0.9 })); }
  return G;
}

// ───── na cabeça ─────
export function chapeus(c) {
  const { L, G, lod } = c, ac = lista(L.acc), cor = rgb(L.accC || '#ffffff').map((v) => Math.min(v, 0.72)), dk = cor.map((v) => v * 0.62), v = new THREE.Vector3(), S = new Strands(), CL = ROUGH.cloth;
  const em = (a, y, o) => { const q = Math.sqrt(Math.max(0, 1 - y * y)); facePt(Math.sin(a) * q, y, Math.cos(a) * q, v); const k = o / v.length(); return [v.x * (1 + k), v.y * (1 + k) + CY, v.z * (1 + k)]; };
  if (ac.includes('durag')) { // pano amarrado atrás, com a costura no meio e duas pontas
    const barra = (a) => 0.5 - 0.41 * (1 - Math.cos(a)) + 0.06 * Math.abs(Math.sin(a)) ** 3; G.push(sculpt(lod, (x, y, z, p) => { facePt(x, y, z, p); const a = Math.atan2(x, z), e = smooth((y - barra(a)) / 0.05), d = 0.0008 * Math.sin(a * 13 + y * 6) * (1 - y), l = p.length(); p.multiplyScalar(1 + (lerp(-0.012, 0.0062 + d, e)) / l); p.y += CY; const s = 0.93 + 0.09 * Math.sin(a * 13 + y * 6) * (1 - y); return [...cor.map((q) => q * s), 0.42]; }, true));
    S.add(Array.from({ length: 33 }, (_, k) => { const t = lerp(0.98, -2.3, k / 32); facePt(0, Math.cos(t), Math.sin(t), v); const o = 0.0068 / v.length(); return [0, v.y * (1 + o) + CY, v.z * (1 + o)]; }), () => 0.0011, () => dk, { seg: 5, rough: 0.6, ref: [0, 1, 0.01] });
    S.add(Array.from({ length: 61 }, (_, k) => { const a = k / 60 * PI * 2; return em(a, barra(a) + 0.045, 0.0062); }), () => 0.0031, () => cor.map((q) => q * 0.84), { seg: 6, flat: 1.9, rough: 0.5 });
    const n = em(PI, -0.3, 0.011); S.add([[-0.012, n[1], n[2]], [0, n[1] + 0.002, n[2] - 0.006], [0.012, n[1], n[2]]], () => 0.0085, () => cor, { seg: 8, rough: 0.5 }); for (const s of [-1, 1]) S.add(Array.from({ length: 12 }, (_, k) => { const t = k / 11; return [s * (0.004 + 0.024 * t + 0.004 * Math.sin(t * 7)), n[1] - 0.13 * t, n[2] - 0.012 - 0.018 * Math.sin(t * 2)]; }), (t) => 0.0035 + 0.0025 * t, () => cor.map((q) => q * 0.92), { seg: 6, flat: 3.4, rough: 0.5, ref: [0, 0, -1] });
  }
  if (ac.includes('bucket')) { // chapéu de pescador: copa baixa e aba caída em volta
    const topo = 0.15, base = 0.5, K = (a, h) => { const q = em(a, base - 0.1 * (1 - Math.cos(a)), 0.011), R = Math.hypot(q[0], q[2]), y = lerp(q[1], topo + CY, h), f = lerp(1, 0.86, h); return [q[0] * f, y, q[2] * f, R]; };
    G.push(grade(40, 7, (u, w) => { const a = u * PI * 2, q = K(a, Math.min(1, w / 0.8)), f = w > 0.8 ? 1 - (w - 0.8) / 0.2 * 0.999 : 1; return [q[0] * f, q[1] + (w > 0.8 ? 0.004 * Math.sin((w - 0.8) / 0.2 * PI / 2) : 0), q[2] * f, cor.map((x) => x * (w > 0.78 && w < 0.85 ? 0.85 : 1))]; }));
    for (const [o, k] of [[0.0012, 1], [-0.0012, 0.6]]) G.push(grade(48, 6, (u, w) => { const a = u * PI * 2, q = K(a, 0), r = 1 + w * 0.042 / q[3]; return [q[0] * r, q[1] + 0.002 - w * 0.021 + o, q[2] * r, cor.map((x) => x * k * ([2, 4].includes(Math.round(w * 6)) ? 0.88 : 1))]; }));
    S.add(Array.from({ length: 49 }, (_, k) => { const a = k / 48 * PI * 2, q = K(a, 0), r = 1 + 0.042 / q[3]; return [q[0] * r, q[1] - 0.019, q[2] * r]; }), () => 0.0018, () => dk, { seg: 6, rough: CL }); S.add(Array.from({ length: 49 }, (_, k) => { const q = K(k / 48 * PI * 2, 0.1); return [q[0] * 1.008, q[1], q[2] * 1.008]; }), () => 0.0045, () => dk, { seg: 6, flat: 1.6, rough: CL });
  }
  if (S.p.length) G.push(S.geo());
}
function grade(nu, nv, fn) {
  const p = [], c = [], r = [], I = [], W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = fn(i / nu, j / nv); p.push(q[0], q[1], q[2]); c.push(...q[3]); r.push(ROUGH.cloth); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; I.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 1)); g.setIndex(I); g.computeVertexNormals(); const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * W, b = a + nu; n.setXYZ(b, n.getX(a), n.getY(a), n.getZ(a)); } return g;
}
void clamp;
