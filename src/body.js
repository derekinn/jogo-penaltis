// Geometria dos personagens: corpo por anéis suavizados, rosto esculpido, mãos com dedos, uniforme e chuteira.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mix, lum } from './tex.js';
import { clamp, lerp, smooth } from './util.js';

export const BONES = [ // nome, pai, posição absoluta na pose de repouso
  ['hips', null, 0, 0.96, 0], ['spine', 'hips', 0, 1.1, 0], ['chest', 'spine', 0, 1.28, 0], ['neck', 'chest', 0, 1.475, 0], ['head', 'neck', 0, 1.525, 0.01],
  ['armL', 'chest', 0.205, 1.44, 0], ['foreL', 'armL', 0.205, 1.155, 0], ['handL', 'foreL', 0.205, 0.9, 0],
  ['armR', 'chest', -0.205, 1.44, 0], ['foreR', 'armR', -0.205, 1.155, 0], ['handR', 'foreR', -0.205, 0.9, 0],
  ['thighL', 'hips', 0.098, 0.93, 0], ['shinL', 'thighL', 0.098, 0.5, 0], ['footL', 'shinL', 0.098, 0.085, 0],
  ['thighR', 'hips', -0.098, 0.93, 0], ['shinR', 'thighR', -0.098, 0.5, 0], ['footR', 'shinR', -0.098, 0.085, 0],
];
export const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
const PI = Math.PI, gs = (x, s) => Math.exp(-(x * x) / (s * s)), COL = new THREE.Color();
// aspereza por vértice; acima de 1 indica pele (a parte decimal é a aspereza)
export const ROUGH = { skin: 1.52, cloth: 0.86, hair: 0.5, eye: 0.06, boot: 0.34, sock: 0.92, glove: 0.7, metal: 0.25, lip: 1.4 };

const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
class Mesher {
  constructor(lod = 0) { this.lod = lod; this.p = []; this.uv = []; this.c = []; this.r = []; this.si = []; this.sw = []; this.i = []; this.n = []; }
  // anel: [cx, cy, cz, rx, rz, osso, peso, osso2]. sm: subdivisões suaves; def(a, y, t): fator de relevo; tint(a, y, t): fator de cor
  loft(rings, color, { seg = 14, ex = 2, axis = 'y', capA = true, capB = true, v, sm = 1, def, tint, rough = ROUGH.skin, dark = 1 } = {}) {
    if (this.lod) { seg = Math.max(6, Math.round(seg * 0.62)); sm = Math.max(1, Math.round(sm * 0.6)); }
    const col = new THREE.Color(color), base = this.p.length / 3, W0 = (r) => { const m = {}; const w = r[6] ?? 1; m[r[5]] = w; if (r[7] && w < 1) m[r[7]] = (m[r[7]] || 0) + 1 - w; return m; };
    let all = []; const N0 = rings.length;
    for (let i = 0; i < N0 - 1; i++) for (let k = 0; k < sm; k++) {
      const t = k / sm, A = rings[Math.max(0, i - 1)], B = rings[i], C = rings[i + 1], D = rings[Math.min(N0 - 1, i + 2)], q = []; for (let j = 0; j < 5; j++) q[j] = t ? cat(A[j], B[j], C[j], D[j], t) : B[j]; q[3] = Math.max(1e-4, q[3]); q[4] = Math.max(1e-4, q[4]);
      const w = {}, a = W0(B), b = W0(C); for (const n in a) w[n] = a[n] * (1 - t); for (const n in b) w[n] = (w[n] || 0) + b[n] * t; q.w = w; q.k = (i + t) / (N0 - 1); all.push(q);
    }
    const last = rings[N0 - 1].slice(0, 5); last.w = W0(rings[N0 - 1]); last.k = 1; all.push(last);
    const cap = (r) => { const q = [r[0], r[1], r[2], 1e-4, 1e-4]; q.w = r.w; q.k = r.k; q.cap = 1; return q; }; if (capA) all.unshift(cap(all[0])); if (capB) all.push(cap(all[all.length - 1]));
    const P = [], y0 = rings[0][1], y1 = rings[N0 - 1][1];
    for (const r of all) {
      const es = Object.entries(r.w).sort((a, b) => b[1] - a[1]).slice(0, 4), tot = es.reduce((s, e) => s + e[1], 0);
      for (let s = 0; s <= seg; s++) {
        const a = (s / seg) * PI * 2, c = Math.cos(a), q = Math.sin(a), y = axis === 'y' ? r[1] : r[2], m = def && !r.cap ? def(a, y, r.k) : 1;
        const X = r[3] * m * Math.sign(c) * Math.pow(Math.abs(c), 2 / ex), Z = r[4] * m * Math.sign(q) * Math.pow(Math.abs(q), 2 / ex);
        P.push(axis === 'y' ? [r[0] + X, r[1], r[2] + Z] : [r[0] + X, r[1] + Z, r[2]]);
        this.uv.push(1 - s / seg, v ? (r[1] - v[0]) / (v[1] - v[0]) : (r[1] - y0) / (y1 - y0 || 1));
        const f = (tint ? tint(a, y, r.k) : 1) * (r.cap ? dark : 1); this.c.push(col.r * f, col.g * f, col.b * f); this.r.push(rough);
        for (let j = 0; j < 4; j++) { this.si.push(es[j] ? BI[es[j][0]] : 0); this.sw.push(es[j] ? es[j][1] / tot : 0); }
      }
    }
    const W = seg + 1, idx = [], N = P.map(() => new THREE.Vector3()), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (let r = 0; r < all.length - 1; r++) for (let s = 0; s < seg; s++) { const a = r * W + s, b = a + 1, c = a + W, d = c + 1; idx.push([a, c, b], [b, c, d]); }
    let sign = 0;
    for (const t of idx) {
      A.set(...P[t[0]]); B.set(...P[t[1]]).sub(A); C.set(...P[t[2]]).sub(A); B.cross(C); if (B.lengthSq() < 1e-16) continue;
      t.forEach((k) => N[k].add(B)); const r = all[(t[0] / W) | 0]; sign += B.x * (P[t[0]][0] - r[0]) + (axis === 'y' ? B.z * (P[t[0]][2] - r[2]) : B.y * (P[t[0]][1] - r[1]));
    }
    const f = sign < 0 ? -1 : 1; for (let r = 0; r < all.length; r++) { const a = N[r * W], b = N[r * W + seg]; a.add(b); b.copy(a); }
    P.forEach((p, k) => { this.p.push(...p); if (N[k].lengthSq() < 1e-20) N[k].set(0, axis === 'y' ? (k < W ? -f : f) * (y1 >= y0 ? 1 : -1) : f, 0.01); const n = N[k].normalize().multiplyScalar(f); this.n.push(n.x, n.y, n.z); });
    for (const t of idx) f > 0 ? this.i.push(base + t[0], base + t[1], base + t[2]) : this.i.push(base + t[0], base + t[2], base + t[1]);
    return this;
  }
  // peça rígida presa a um osso
  rigid(geo, color, bone, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, rough = ROUGH.boot) {
    geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    const b = this.p.length / 3, P = geo.attributes.position, N = geo.attributes.normal; COL.set(color);
    for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.uv.push(0, 0); this.c.push(COL.r, COL.g, COL.b); this.r.push(rough); this.si.push(BI[bone], 0, 0, 0); this.sw.push(1, 0, 0, 0); }
    const I = geo.index; if (I) for (let i = 0; i < I.count; i++) this.i.push(b + I.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i); return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.uv, 2)); g.setAttribute('color', F(this.c, 3)); g.setAttribute('aR', F(this.r, 1));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', F(this.sw, 4)); g.setIndex(this.i); return g;
  }
}

// ───── cabeça ─────
const CY = 0.128;
// sobrancelha: 0 a 1 conforme a proximidade do arco
const brow = (ax, Y) => { const t = clamp((ax - 0.012) / 0.037), by = 0.0318 + Math.sin(t * PI * 0.78) * 0.0062 - t * 0.0028; return smooth(1.6 - Math.abs(Y - by) / (0.0032 * (1 - 0.45 * t) + 0.0004)) * smooth((ax - 0.0095) / 0.005) * smooth((0.052 - ax) / 0.006); };
// Ponto da superfície do rosto para uma direção unitária (x para o lado, y para cima, z para a frente)
function facePt(x, y, z, o) {
  const f = Math.max(0, z), dn = clamp(-y), up = clamp(y);
  let X = x * 0.0835 * (1 - 0.3 * Math.pow(dn, 1.7) - 0.05 * up * f), Y = y * (y > 0 ? 0.121 : 0.118), Z = z * (z > 0 ? 0.0945 : 0.106);
  if (z < 0) { Z *= 1 - 0.34 * smooth((-y - 0.15) / 0.7); X *= 1 + 0.05 * up; }                       // nuca
  Z += 0.012 * dn * f; X *= 1 - 0.05 * gs(Y - 0.03, 0.03) * f;                                          // têmporas
  if (z > 0) {
    const ax = Math.abs(X), k = smooth(z / 0.35), nb = clamp((0.026 - Y) / 0.05), nose = Math.min(smooth((0.036 - Y) / 0.026), smooth((Y + 0.0345) / 0.0165));
    let d = 0;
    d += 0.0055 * gs(ax - 0.03, 0.022) * gs(Y - 0.034, 0.0085);                                         // arcada das sobrancelhas
    d -= 0.0115 * gs(ax - 0.0315, 0.0155) * gs(Y - 0.0135, 0.0115);                                     // órbitas
    d += lerp(0.0085, 0.0185, Math.pow(nb, 1.25)) * gs(X, lerp(0.0068, 0.0105, nb)) * nose;                            // dorso e ponta do nariz
    d += 0.0078 * gs(ax - 0.0118, 0.0052) * gs(Y + 0.0205, 0.0062) - 0.0022 * gs(ax - 0.0195, 0.004) * gs(Y + 0.02, 0.008);                                     // narinas
    d += 0.0055 * gs(ax - 0.05, 0.02) * gs(Y + 0.012, 0.016) - 0.003 * gs(ax - 0.045, 0.014) * gs(Y + 0.048, 0.018); // maçãs e bochechas
    d += 0.0055 * gs(X, 0.031) * gs(Y + 0.05, 0.026);                                                    // região da boca
    d += brow(ax, Y) * 0.0014 + 0.0036 * gs(X, 0.0215) * gs(Y + 0.0428, 0.0038) * (1 - 0.3 * gs(X, 0.0035)) + 0.0042 * gs(X, 0.0185) * gs(Y + 0.0545, 0.0048) - 0.0042 * gs(X, 0.025) * gs(Y + 0.0484, 0.0021) - 0.002 * gs(X, 0.0045) * gs(Y + 0.0355, 0.004) - 0.0025 * gs(ax - 0.0275, 0.005) * gs(Y + 0.0485, 0.006); // lábios
    d -= 0.0035 * gs(X, 0.02) * gs(Y + 0.066, 0.006); d += 0.0095 * gs(X, 0.021) * gs(Y + 0.087, 0.017); // queixo
    Z += d * k;
  }
  o.set(X, Y, Z); return o;
}
// Esfera com mais malha no rosto. fn(x,y,z,ponto) devolve [r,g,b,aspereza]
function sculpt(lod, fn, even) {
  const nu = lod ? (even ? 34 : 28) : even ? 104 : 72, nv = lod ? 24 : 64, p = [], c = [], r = [], idx = [], P = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) {
    const t = j / nv, th = PI * (even ? t : t < 0.3 ? t / 0.3 * 0.36 : t < 0.86 ? 0.36 + (t - 0.3) / 0.56 * 0.37 : 0.73 + (t - 0.86) / 0.14 * 0.27), sy = Math.sin(th), y = Math.cos(th);
    for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, ph = PI * (even ? u : 0.36 * u + 0.64 * u * u * u), x = Math.sin(ph) * sy, z = Math.cos(ph) * sy; const q = fn(x, y, z, P); p.push(P.x, P.y, P.z); c.push(q[0], q[1], q[2]); r.push(q[3]); }
  }
  const W = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 1)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * W, b = a + nu, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
function part(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, rough = ROUGH.skin) {
  const g = geo; if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(Array(n).fill(rough), 1)); g.deleteAttribute('uv'); return g;
}
const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mx = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// linha do cabelo: altura (em y unitário) a partir da qual há cabelo, conforme o ângulo ao redor da cabeça
const line = (x, z, front, side, back) => { const f = z / (Math.hypot(x, z) || 1); return f > 0 ? lerp(side, front, smooth((f + 0.02) / 0.66)) + 0.035 * Math.pow(f, 6) : lerp(side, back, smooth(-f * 1.2)); };
const LINE = { short: [0.52, 0.06, -0.55], buzz: [0.53, 0.05, -0.5], afro: [0.45, -0.1, -0.5], mohawk: [0.53, 0.08, -0.5], dreads: [0.5, 0, -0.55], long: [0.5, -0.3, -0.9], pony: [0.52, 0.05, -0.55], bun: [0.52, 0.05, -0.55], triangle: [0.53, 0.05, -0.5] };
// contorno da barba: positivo dentro dela, em metros
const beardEdge = (P, z) => { const ax = Math.abs(P.x), Y = P.y, mouth = (Math.hypot(P.x / 0.0265, (Y + 0.0487) / 0.0118) - 1) * 0.011; return Math.min(lerp(-0.031, -0.004, smooth((ax - 0.04) / 0.036)) - Y, z > 0 ? mouth : 1, (z + 0.16) * 0.09, ax < 0.03 && Y > -0.05 ? -0.0335 - Y + 0.0015 : 1); };
const goatEdge = (P, z, mu) => { const ax = Math.abs(P.x), Y = P.y, m = Math.min(0.0046 - Math.abs(Y + 0.0358 + ax * 0.09), 0.029 - ax), c = Math.min(-0.0615 - Y, 0.0265 - ax, Y + 0.112), s = Math.min(0.0032 - Math.abs(ax - 0.0278), -0.036 - Y, Y + 0.075); return z < 0.2 ? -1 : mu ? m : Math.max(m, c, s); };
function hairCap(lod, color, skin, { front = 0.5, side = 0.02, back = -0.62, top = 0.012, sides = 0.005, fade = 0, grain = 0.0012, freq = 60, blend = 0, wave = 0 }) {
  const H = rgb(color), S = rgb(skin);
  return sculpt(lod, (x, y, z, P) => {
    facePt(x, y, z, P); const l = line(x, z, front, side, back), m = smooth((y - l + 0.05) / 0.14), t = smooth((y - 0.25) / 0.5) * smooth((y - l) / 0.6), an = Math.atan2(x, z), pole = smooth(Math.hypot(x, z) / 0.6);
    const n = (Math.sin(an * freq + y * 9) * 0.6 + Math.sin(an * freq * 0.43 + y * 31) * 0.4) * pole + (1 - pole) * Math.sin(x * 60) * 0.6, k = -0.0045 + m * (0.0045 + lerp(sides, top, t) + grain * n * (0.12 + t) * smooth((m - 0.5) * 2) + wave * Math.sin(an * 7 + y * 12) * t * pole);
    const L = Math.hypot(x, y, z) || 1; P.x += x / L * k; P.y += y / L * k; P.z += z / L * k; P.y += CY;
    const f = fade * (1 - smooth((y - 0.02) / 0.42)), c = mx(H, S, clamp(f * 0.75 + blend)); const s = 0.82 + 0.22 * n * 0.5 + 0.12 * t; return [c[0] * s, c[1] * s, c[2] * s, ROUGH.hair + 0.12 * f];
  }, true);
}

// Mechas que nascem no couro cabeludo, contornam a cabeça e caem com o peso.
// n: raízes; rad: raio; twist: torção dos dreads (0 = mecha lisa); drop: até onde caem; face: ângulo em que saem de perto do rosto
function locks(lod, color, L, { n, rad, twist = 0, drop, face, spread = 0.008, flat = 1, maxY = 1, wave = 0.003, lift = 0.012 }) {
  const P = [], C = [], I = [], base = rgb(color).map((c, i) => c + [0.03, 0.022, 0.018][i] * (1 - smooth(lum(color) / 0.35))), seg = lod ? 5 : twist ? 8 : 7, m1 = lod ? 5 : 9, m2 = lod ? 4 : twist ? 15 : 9, M = m1 + m2, v = new THREE.Vector3(), T = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3(), rnd = (i, k) => { const q = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); };
  for (let i = 0; i < n; i++) {
    const y0 = 1 - 1.55 * (i + 0.5) / n, a0 = ((i * 2.39996 + PI) % (2 * PI)) - PI, q0 = Math.sqrt(Math.max(0, 1 - y0 * y0)), edge = line(Math.sin(a0) * q0, Math.cos(a0) * q0, ...L); if (y0 < edge + 0.05 || y0 > maxY) continue;
    const sd = (a0 + (Math.abs(a0) < 0.5 && y0 > 0.6 ? (rnd(i, 9) - 0.5) * 0.9 : 0)) < 0 ? -1 : 1, b = Math.abs(a0) / PI, aE = sd * (lerp(face, PI * 0.98, Math.pow(b, 0.85)) + (rnd(i, 1) - 0.5) * 0.16), yE = Math.min(y0 - 0.12, -0.02 - 0.1 * rnd(i, 2)), high = smooth((y0 + 0.1) / 1.0), R = rad * (0.86 + 0.3 * rnd(i, 3)), back = smooth((Math.abs(aE) - 1.5) / 1.2), end = drop - 0.045 * back * (1 - 0.4 * high) + 0.03 * (rnd(i, 4) - 0.5), pts = [];
    for (let k = 0; k <= m1; k++) { // sobre a cabeça: camadas de cima passam por fora das de baixo
      const t = k / m1, a = lerp(a0, aE, smooth(t * 1.15)), y = lerp(y0, yE, Math.pow(t, 1.25)), q = Math.sqrt(Math.max(0, 1 - y * y)); facePt(Math.sin(a) * q, y, Math.cos(a) * q, v); const l = Math.hypot(v.x, v.y, v.z), o = -0.002 + (R * 0.8 + 0.002 + lift * high * smooth(t * 1.4)) * smooth(t * 5 + 0.25) + lift * 0.6 * Math.sin(Math.min(1, t * 1.6) * PI) * high * rnd(i, 5); pts.push([v.x * (1 + o / l), v.y * (1 + o / l) + CY, v.z * (1 + o / l)]);
    }
    const e = pts[m1], sx = Math.sin(aE), cx = Math.cos(aE), ph = rnd(i, 6) * 6.3, len = Math.max(0.03, e[1] - end), sw = spread * (0.5 + rnd(i, 7));
    for (let k = 1; k <= m2; k++) { const t = k / m2, o = sw * Math.sin(t * PI * 0.62) + back * 0.012 * t; pts.push([e[0] + sx * o + cx * wave * Math.sin(t * 5 + ph) * t, e[1] - len * t, e[2] + cx * o - sx * wave * Math.sin(t * 4.2 + ph) * t]); }
    const vb = P.length / 3, tone = 0.8 + 0.34 * rnd(i, 8), dim = lerp(0.72, 1, high);
    for (let k = 0; k <= M; k++) {
      const c = pts[k], d = pts[Math.min(M, k + 1)], f = pts[Math.max(0, k - 1)], t = k / M; T.set(d[0] - f[0], d[1] - f[1], d[2] - f[2]).normalize(); W.set(c[0], (c[1] - CY) * 0.4, c[2] + 0.006); W.addScaledVector(T, -W.dot(T)).normalize(); U.crossVectors(T, W);
      const tip = (0.42 + 0.58 * smooth(t * 5)) * (twist ? 1 - 0.45 * smooth((t - 0.55) / 0.45) - (k === M ? 0.38 : 0) : Math.max(0.12, 1 - Math.pow(t, 3.2) * 0.9)), knot = twist ? 1 + 0.07 * Math.sin(k * 2.1 + ph) : 1;
      for (let j = 0; j < seg; j++) { const g = j / seg * PI * 2, tw = twist ? Math.sin(g * 2 + k * twist + ph) : Math.sin(g * 3 + ph), rr = R * tip * knot * (1 + (twist ? 0.13 : 0.08) * tw), x = Math.cos(g) * rr * flat, z = Math.sin(g) * rr; P.push(c[0] + U.x * x + W.x * z, c[1] + U.y * x + W.y * z, c[2] + U.z * x + W.z * z); const sh = tone * dim * (1 + (twist ? 0.2 : 0.1) * tw) * lerp(0.5, 1, smooth(t * 6)) * lerp(1, 1.12, t); C.push(base[0] * sh, base[1] * Math.pow(sh, 1.18), base[2] * Math.pow(sh, 1.45)); }
      if (k < M) for (let j = 0; j < seg; j++) { const a = vb + k * seg + j, b2 = vb + k * seg + (j + 1) % seg; I.push(a, b2, a + seg, b2, b2 + seg, a + seg); }
    }
    for (const [o, rev] of [[vb, 1], [vb + M * seg, 0]]) for (let j = 1; j < seg - 1; j++) rev ? I.push(o, o + j + 1, o + j) : I.push(o, o + j, o + j + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(Array(P.length / 3).fill(twist ? 0.82 : ROUGH.hair), 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}

export function headGeo(L, lod = 0) {
  const G = [], skin = L.skinC, H = L.hairC, S = rgb(skin), li = lum(skin), dark = rgb(mix(skin, '#1a0703', 0.5)), lipC = rgb(mix(skin, li > 0.55 ? '#b8453f' : '#5a1c1a', li > 0.55 ? 0.5 : 0.6)), red = rgb(mix(skin, '#c2402a', 0.35)), hr = L.acc === 'lucha' ? 'none' : L.acc === 'cap' && ['afro', 'mohawk', 'triangle'].includes(L.hair) ? 'buzz' : L.hair, bd = L.beard, ac = L.acc, lucha = ac === 'lucha';
  const rootC = mix(H, '#24130a', 0.55), hairC = rgb(hr === 'dreads' ? mix(rootC, skin, 0.25) : mix(H, skin, 0.12)), browC = rgb(hr === 'none' ? '#241610' : mix(H, '#0d0705', lum(H) > li ? 0.62 : 0.25)), stub = rgb(mix(skin, '#1b120d', 0.42)), A = lod ? 0.7 : 1, sg = (n) => Math.max(5, Math.round(n * A));
  G.push(sculpt(lod, (x, y, z, P) => {
    facePt(x, y, z, P); const ax = Math.abs(P.x), Y = P.y, fr = smooth(z / 0.3); let c = S.slice();
    if (fr) {
      c = mx(c, red, 0.16 * fr * (gs(ax - 0.047, 0.02) * gs(Y + 0.014, 0.018) + 0.8 * gs(P.x, 0.012) * gs(Y + 0.016, 0.011)));
      c = mx(c, dark, fr * clamp(0.5 * gs(ax - 0.0315, 0.017) * gs(Y - 0.0165, 0.012) + 0.85 * gs(ax - 0.0075, 0.0036) * gs(Y + 0.0282, 0.0026) + 0.3 * gs(ax - 0.0185, 0.003) * gs(Y + 0.019, 0.008) + 0.25 * gs(P.x, 0.02) * gs(Y + 0.066, 0.006)));
      const wide = 0.0235 * Math.sqrt(clamp(1 - Math.pow((Y + 0.0485) / 0.0115, 2))), lp = smooth((wide - ax) / 0.004) * fr; c = mx(c, lipC, lp * 0.9);
      c = mx(c, rgb('#1a0705'), 0.95 * gs(Y + 0.0482, 0.0016) * smooth((0.0235 - ax) / 0.005) * fr);
      if (!lucha) c = mx(c, browC, 0.94 * brow(ax, Y) * fr * (0.86 + 0.14 * Math.sin(ax * 2600 + Y * 900)));
      if (bd === 'none' && li < 0.8) c = mx(c, stub, 0.13 * fr * smooth((-0.03 - Y) / 0.02) * (1 - lp));
    }
    c = mx(c, dark, 0.45 * smooth((-Y - 0.088) / 0.03));
    if (LINE[hr]) c = mx(c, hairC, (hr === 'triangle' || hr === 'mohawk' ? 0.25 : 0.75) * smooth((y - line(x, z, ...LINE[hr]) + 0.035) / 0.05));   // raiz do cabelo e da barba na pele
    if (bd === 'goatee' || bd === 'mustache') c = mx(c, hairC, 0.8 * smooth((goatEdge(P, z, bd === 'mustache') + 0.002) / 0.003));
    if (bd === 'full') c = mx(c, hairC, 0.72 * smooth((beardEdge(P, z) + 0.0035) / 0.005)); P.y += CY; return [...c, fr && gs(P.x, 0.02) * gs(Y + 0.0545, 0.006) > 0.5 ? ROUGH.lip : ROUGH.skin - 0.08 * gs(P.x, 0.03) * fr];
  }));
  const ez = 0.0705, iris = li > 0.72 ? '#5b7d8f' : li > 0.5 ? '#5a3a1e' : '#2c180c', lid = mix(skin, '#2a0f08', 0.16);
  for (const s of [-1, 1]) {
    const ex = s * 0.0315, ey = CY + 0.0135;
    if (ac !== 'cego') {
      G.push(part(ball(0.0135, sg(18), sg(14)), '#f1ede6', ex, ey, ez, 1, 1, 1, 0, 0, 0, ROUGH.eye));
      G.push(part(new THREE.SphereGeometry(0.0139, sg(16), 6, 0, PI * 2, 0, 0.47), iris, ex, ey, ez, 1, 1, 1, PI / 2 - 0.03, 0, s * -0.02, ROUGH.eye), part(new THREE.SphereGeometry(0.0142, sg(12), 4, 0, PI * 2, 0, 0.22), '#050304', ex, ey, ez, 1, 1, 1, PI / 2 - 0.03, 0, s * -0.02, ROUGH.eye));
      if (!lod) G.push(part(ball(0.0016, 6, 5), '#ffffff', ex + 0.0032, ey + 0.0042, ez + 0.0129, 1, 1, 0.5, 0, 0, 0, ROUGH.eye));
      if (!lucha) G.push(part(new THREE.SphereGeometry(0.0152, sg(18), sg(8), 0, PI * 2, 0, 1.12), lid, ex, ey + 0.0005, ez - 0.0002, 1.06, 1, 1, 0.12, 0, s * -0.1), part(new THREE.SphereGeometry(0.0149, sg(18), sg(8), 0, PI * 2, 0, 1.02), lid, ex, ey - 0.0002, ez - 0.0008, 1.06, 1, 1, PI - 0.1, 0, s * 0.06));
      if (!lod && !lucha) G.push(part(new THREE.TorusGeometry(0.0149, 0.0009, 5, 14, PI * 0.72), '#120a08', ex, ey + 0.0003, ez, 1.05, 1, 1, PI / 2 - 0.36, 0, PI * 0.14, ROUGH.hair).rotateY(0));
    }
    // orelha: concha, borda e lóbulo (o cabelo longo e o black cobrem)
    if (hr === 'long' || hr === 'afro' || lucha) continue;
    G.push(part(ball(0.0205, sg(12), sg(10)), mix(skin, '#6b2416', 0.14), s * 0.083, CY + 0.001, -0.008, 0.32, 1.28, 0.82, 0.12, s * 0.35, 0));
    if (!lod) G.push(part(new THREE.TorusGeometry(0.0168, 0.0043, 7, 18, PI * 1.45), skin, s * 0.0885, CY + 0.0045, -0.0095, 1, 1.28, 1, 0.12, s * 1.25, s > 0 ? -0.75 : -0.75 + 0.05), part(ball(0.0062, 8, 6), skin, s * 0.0855, CY - 0.0225, -0.003, 0.7, 1.15, 1));
  }
  const cap = (o) => G.push(hairCap(lod, H, skin, { ...o, front: LINE[hr][0], side: LINE[hr][1], back: LINE[hr][2] })), sh = mix(H, '#000000', 0.2), hair = (...a) => { const q = part(...a); q.attributes.aR.array.fill(ROUGH.hair); G.push(q); };
  if (hr === 'short') cap({ top: 0.02, sides: 0.002, fade: 1, grain: 0.0022, freq: 44, wave: 0.0022 });
  if (hr === 'buzz') cap({ top: 0.002, sides: 0.0008, fade: 0.6, grain: 0.0004, freq: 90, blend: 0.22 });
  if (hr === 'afro') { cap({ top: 0.052, sides: 0.04, grain: 0.0035, freq: 38, wave: 0.002 }); const n = lod ? 60 : 330; for (let i = 0; i < n; i++) { const y = 1 - 1.42 * (i + 0.5) / n, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.cos(a) * r, x = Math.sin(a) * r; if (y < line(x, z, ...LINE.afro) + 0.06) continue; const k = lod ? 0.032 : 0.0165 + 0.003 * Math.sin(i * 5.1); hair(ball(k, 7, 5), i % 4 ? H : sh, x * 0.124, CY + y * 0.163, z * (z > 0 ? 0.135 : 0.143), 1, 1, 1, i, i * 2, 0); } }
  if (hr === 'mohawk') { cap({ top: 0.0015, sides: 0.0006, fade: 0.8, blend: 0.45, grain: 0.0003 }); const n = lod ? 9 : 40; for (let i = 0; i < n; i++) { const a = -0.72 + i / (n - 1) * 2.4, l = (0.05 + 0.01 * Math.sin(i * 2.7)) * Math.min(1, 0.55 + i * 0.09); hair(new THREE.ConeGeometry(0.0115, l, 7), i % 3 ? H : sh, (i % 2 ? 1 : -1) * 0.004, CY + Math.cos(a) * 0.136, -Math.sin(a) * 0.117, 1.2, 1, lod ? 2.4 : 1.3, -a, 0, (i % 2 ? 1 : -1) * -0.08); } }
  const capY = ac === 'cap' ? 0.4 : 1, lift = ac === 'cap' ? 0.003 : ac === 'band' ? 0.006 : 0.012;
  if (hr === 'dreads') { G.push(hairCap(lod, rootC, skin, { front: LINE.dreads[0], side: LINE.dreads[1], back: LINE.dreads[2], top: 0.0025, sides: 0.0015, grain: 0.0004, blend: 0.04 })); G.push(locks(lod, H, LINE.dreads, { n: lod ? 66 : 225, rad: lod ? 0.0118 : 0.0079, twist: 1.15, drop: 0.012, face: 1.22, maxY: capY, lift })); }
  if (hr === 'long') { cap({ top: 0.007, sides: 0.004, grain: 0.0008, freq: 40 }); G.push(locks(lod, H, LINE.long, { n: lod ? 70 : 210, rad: lod ? 0.0165 : 0.0112, drop: 0.0, face: 1.3, flat: 1.5, spread: 0.006, wave: 0.005, maxY: capY, lift: lift * 0.7 })); }
  if (hr === 'pony' || hr === 'bun') { cap({ top: 0.01, sides: 0.006, grain: 0.0016, freq: 54 }); if (hr === 'bun') { hair(ball(0.036, 16, 12), H, 0, CY + 0.098, -0.082, 1, 0.9, 1); hair(new THREE.TorusGeometry(0.021, 0.006, 6, 16), sh, 0, CY + 0.078, -0.066, 1, 1, 1, 0.75); } else { hair(ball(0.02), sh, 0, CY + 0.052, -0.112); hair(new THREE.CapsuleGeometry(0.024, 0.15, 5, 12), H, 0, CY - 0.045, -0.134, 1, 1, 0.8, 0.12); hair(new THREE.ConeGeometry(0.023, 0.06, 10), H, 0, CY - 0.15, -0.146, 1, 1, 0.8, PI + 0.1); } }
  if (hr === 'triangle') { cap({ top: 0.0012, sides: 0.0006, fade: 0.5, blend: 0.62, grain: 0.0002 }); G.push(sculpt(lod, (x, y, z, P) => { facePt(x, y, z, P); const e = Math.min((z - 0.05) * 0.1, (y - 0.47) * 0.12, (0.1 + (z - 0.05) * 0.62 - Math.abs(x)) * 0.09), k = lerp(-0.012, 0.0055, smooth((e + 0.002) / 0.006)) + 0.0006 * Math.sin(x * 90); P.multiplyScalar(1 + k * 10); P.y += CY; const c = rgb(H); return [...c, ROUGH.hair + 0.1]; }, true)); }
  if (bd === 'full') { const B = rgb(H); G.push(sculpt(lod, (x, y, z, P) => { facePt(x, y, z, P); const e = beardEdge(P, z), n = Math.sin(x * 160 + y * 40) * Math.sin(y * 130), k = lerp(-0.005, 0.0042 + 0.0045 * smooth((-P.y - 0.05) / 0.05) + 0.0009 * n, smooth((e + 0.003) / 0.008)); P.x += x * k; P.y += y * k + CY; P.z += z * k; const s = 0.85 + 0.2 * n; return [B[0] * s, B[1] * s, B[2] * s, ROUGH.hair + 0.15]; })); }
  if (bd === 'goatee' || bd === 'mustache') { const B = rgb(H); G.push(sculpt(lod, (x, y, z, P) => { facePt(x, y, z, P); const k = lerp(-0.006, 0.0036, smooth((goatEdge(P, z, bd === 'mustache') + 0.0015) / 0.0045)); P.x += x * k; P.y += y * k + CY; P.z += z * k; const s = 0.9 + 0.2 * Math.sin(x * 210); return [B[0] * s, B[1] * s, B[2] * s, ROUGH.hair + 0.1]; })); }
  const tint = L.accC || '#ffffff', add = (rough, ...a) => { const q = part(...a); q.attributes.aR.array.fill(rough); G.push(q); };
  if (ac === 'band') { const th = { none: 0.003, short: 0.017, buzz: 0.006, afro: 0.05, mohawk: 0.0055, dreads: 0.0245, long: 0.022, pony: 0.015, bun: 0.015, triangle: 0.006 }[hr] ?? 0.012; G.push(sculpt(0, (x, y, z, P) => { facePt(x, y, z, P); const h = y - 0.42 + 0.16 * (1 - z) * 0.5, e = smooth((0.105 - Math.abs(h)) / 0.045), k = lerp(-0.012, th, e); P.x += x * k; P.y += y * k + CY; P.z += z * k; return [...rgb(tint), ROUGH.cloth]; }, true)); }
  if (ac === 'glasses') { for (const s of [-1, 1]) { add(0.2, new THREE.TorusGeometry(0.0235, 0.0028, 8, 26), '#14161c', s * 0.0325, CY + 0.012, 0.094, 1.08, 0.86, 1, 0, s * 0.12); add(0.05, new THREE.CircleGeometry(0.023, 22), '#24455c', s * 0.0325, CY + 0.012, 0.0935, 1.08, 0.86, 1, 0, s * 0.12); add(0.25, new THREE.BoxGeometry(0.0035, 0.006, 0.1), '#14161c', s * 0.0835, CY + 0.016, 0.044, 1, 1, 1, 0, s * 0.12); } add(0.2, new THREE.CylinderGeometry(0.0022, 0.0022, 0.018, 6), '#14161c', 0, CY + 0.016, 0.0965, 1, 1, 1, 0, 0, PI / 2); }
  if (ac === 'mask' || lucha) G.push(sculpt(0, (x, y, z, P) => { // distância até a borda, em metros: a malha cruza a pele numa linha limpa
    facePt(x, y, z, P); const ax = Math.abs(P.x), Y = P.y, eye = z > 0 ? (Math.hypot((ax - 0.032) / 0.0205, (Y - 0.0135) / 0.0138) - 1) * 0.0138 : 1, mouth = z > 0 ? (Math.hypot(P.x / 0.0275, (Y + 0.049) / 0.0135) - 1) * 0.0135 : 1;
    const e = lucha ? Math.min(eye, mouth, (y + 0.93) * 0.1) : Math.min(eye, (z - 0.1) * 0.09, Y + 0.034 - 0.012 * gs(P.x, 0.016), 0.06 - Y), k = lerp(-0.007, 0.0046, smooth((e + 0.0022) / 0.0044)); P.x += x * k; P.y += y * k + CY; P.z += z * k;
    const rim = lucha && z > 0 && Math.min(eye, mouth) < 0.0055, c = lucha ? ((rim && false) || (Math.abs(P.x) < 0.0085 && Y > 0.03) ? rgb(li > 0.9 ? '#d92f2a' : lum(tint) > 0.8 ? '#c8202b' : '#ffffff') : rgb(tint)) : rgb('#20232b'); const d = Math.min(eye, mouth), kr = lucha && z > 0 ? smooth((0.0062 - d) / 0.0032) : 0; return [...mx(c, rgb(lum(tint) > 0.8 ? '#c8202b' : '#ffffff'), kr), lucha ? 0.35 : 0.3]; }));
  if (ac === 'cap') { G.push(sculpt(0, (x, y, z, P) => { facePt(x, y, z, P); const e = smooth((y - 0.31 + 0.1 * z) / 0.075), k = lerp(-0.014, 0.0125 + 0.004 * smooth((y - 0.4) / 0.4), e); P.x += x * k; P.y += y * k + CY; P.z += z * k; const a = Math.atan2(x, z), sm = Math.abs(Math.sin(a * 3)) < 0.07 ? 0.72 : 1, c = rgb(tint); return [c[0] * sm, c[1] * sm, c[2] * sm, ROUGH.cloth]; }, true)); const bg = new THREE.CylinderGeometry(0.083, 0.083, 0.006, 30, 1, false, -PI / 2, PI), q = bg.attributes.position; for (let i = 0; i < q.count; i++) { const zz = q.getZ(i); q.setY(i, q.getY(i) - (q.getX(i) ** 2) * 2.2 - zz * 0.12); } bg.computeVertexNormals(); add(ROUGH.cloth, bg, mix(tint, '#000000', 0.15), 0, CY + 0.052, 0.074, 1, 1, 1.05); add(ROUGH.cloth, ball(0.007, 8, 6), tint, 0, CY + 0.146, -0.002); }
  if (ac === 'crown') { add(ROUGH.metal, new THREE.CylinderGeometry(0.094, 0.088, 0.034, 28, 1, true), '#f0bb2c', 0, CY + 0.095, -0.006, 1, 1, 1.12); add(ROUGH.metal, new THREE.TorusGeometry(0.0885, 0.0045, 6, 30), '#ffd75a', 0, CY + 0.079, -0.006, 1, 1.12, 1, PI / 2); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, x = Math.sin(a) * 0.093, z = Math.cos(a) * 0.104 - 0.006; add(ROUGH.metal, new THREE.ConeGeometry(0.0165, 0.042, 4), '#f0bb2c', x, CY + 0.13, z, 1, 1, 0.4, 0, a); add(0.1, ball(0.0065, 8, 6), i % 2 ? '#d92f2a' : '#1f8fe8', x * 1.03, CY + 0.098, z * 1.03); add(0.15, ball(0.006, 8, 6), '#fff4d0', x, CY + 0.152, z); } }
  const m = mergeGeometries(G.map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'aR'].includes(k)) g.deleteAttribute(k); return g; })); G.forEach((g) => g.dispose()); return m;
}

// ───── corpo e uniforme ─────
const fold = (a, y, k = 1) => 1 + k * (0.011 * Math.sin(a * 5 + y * 46) * Math.sin(y * 31 + a * 2) + 0.007 * Math.sin(a * 11 - y * 70));
export function shirtGeo(kit, lod) {
  const S = new Mesher(lod);
  const def = (a, y) => { const f = Math.sin(a), c = Math.abs(Math.cos(a)); let m = 1; if (f > 0) m += 0.055 * gs(y - 1.365, 0.055) * gs(c - 0.5, 0.35) - 0.03 * gs(y - 1.375, 0.05) * gs(c, 0.14); else m += 0.045 * gs(y - 1.36, 0.08) * gs(c - 0.55, 0.3) - 0.035 * gs(y - 1.3, 0.14) * gs(c, 0.12); return m * fold(a, y, lerp(1.7, 0.35, clamp((y - 0.93) / 0.4))) * (1 + 0.02 * Math.sin(a * 4 + 1) * clamp((1 - y) / 0.12)); };
  S.loft([[0, 0.862, 0, 0.187, 0.137, 'hips'], [0, 0.92, 0, 0.181, 0.132, 'hips'], [0, 0.99, 0, 0.17, 0.124, 'hips', 0.6, 'spine'], [0, 1.08, 0, 0.163, 0.118, 'spine', 0.8, 'hips'], [0, 1.18, 0.002, 0.171, 0.121, 'spine', 0.5, 'chest'], [0, 1.28, 0.003, 0.187, 0.126, 'chest'], [0, 1.36, 0.002, 0.194, 0.123, 'chest'], [0, 1.415, -0.003, 0.196, 0.111, 'chest'], [0, 1.455, -0.007, 0.182, 0.094, 'chest'], [0, 1.483, -0.011, 0.134, 0.077, 'chest'], [0, 1.502, -0.014, 0.073, 0.066, 'chest', 0.7, 'neck'], [0, 1.512, -0.014, 0.066, 0.062, 'chest', 0.6, 'neck']], '#ffffff', { seg: 40, ex: 2.35, v: [0.862, 1.512], sm: 3, def, rough: ROUGH.cloth, dark: 0.15, tint: (a, y) => 1 - 0.3 * gs(Math.abs(Math.cos(a)) - 1, 0.2) * gs(y - 1.33, 0.08) - 0.1 * clamp((1 - y) / 0.14) });
  return S.geo();
}
export function bodyGeo(look, kit, lod) {
  const M = new Mesher(lod), sk = look.skinC, long = kit.long || look.extra === 'sleeves', skinD = mix(sk, '#2a0d06', 0.25);
  // pescoço com trapézio
  M.loft([[0, 1.44, -0.012, 0.1, 0.07, 'chest'], [0, 1.478, -0.012, 0.078, 0.062, 'chest', 0.6, 'neck'], [0, 1.51, -0.009, 0.06, 0.058, 'neck'], [0, 1.55, -0.004, 0.0515, 0.0545, 'neck', 0.5, 'head'], [0, 1.6, 0.002, 0.052, 0.057, 'head']], sk, { seg: 22, sm: 3, def: (a, y) => 1 + 0.05 * gs(Math.abs(Math.cos(a)) - 0.6, 0.18) * clamp(Math.sin(a) * 3) * gs(y - 1.53, 0.04) + 0.035 * gs(Math.cos(a), 0.16) * clamp(Math.sin(a) * 3) * gs(y - 1.555, 0.014), tint: (a, y) => 1 - 0.34 * smooth((y - 1.535) / 0.05) * clamp(Math.sin(a) + 0.6) - 0.15 * smooth((1.5 - y) / 0.03) });
  const slv = kit.pat === 'solid' || kit.pat === 'stripes' || kit.pat === 'pin' ? kit.a : kit.b, trim = kit.pat === 'solid' ? kit.b : kit.a, collar = kit.b;
  M.loft([[0, 1.494, -0.013, 0.0795, 0.07, 'chest', 0.8, 'neck'], [0, 1.505, -0.013, 0.0745, 0.0685, 'chest', 0.7, 'neck'], [0, 1.517, -0.013, 0.0685, 0.0645, 'chest', 0.6, 'neck'], [0, 1.514, -0.013, 0.062, 0.058, 'chest', 0.6, 'neck']], collar, { seg: 26, sm: 2, capA: false, capB: false, rough: ROUGH.cloth });
  for (const s of ['L', 'R']) {
    const g = s === 'L' ? 1 : -1, ax = g * 0.205, lx = g * 0.098, A = 'arm' + s, F = 'fore' + s, H = 'hand' + s, T = 'thigh' + s, N = 'shin' + s, O = 'foot' + s, out = (a) => g * Math.cos(a);
    // manga: calota do deltoide e punho aberto
    M.loft([[ax - g * 0.07, 1.482, -0.006, 0.02, 0.03, 'chest', 0.85, A], [ax - g * 0.045, 1.479, -0.005, 0.043, 0.05, 'chest', 0.6, A], [ax - g * 0.022, 1.463, -0.003, 0.058, 0.062, A, 0.7, 'chest'], [ax - g * 0.007, 1.43, 0, 0.0645, 0.0685, A, 0.9, 'chest'], [ax, 1.38, 0, 0.0645, 0.0695, A], [ax + g * 0.001, 1.31, 0, 0.067, 0.0705, A], [ax + g * 0.002, 1.235, 0, 0.0715, 0.0745, A]], slv, { seg: 26, sm: 3, capB: true, dark: 0.18, rough: ROUGH.cloth, def: (a, y) => fold(a, y, lerp(1.9, 0.2, clamp((y - 1.24) / 0.2))), tint: (a, y) => 1 - 0.28 * clamp(-out(a)) * gs(y - 1.36, 0.08) });
    M.loft([[ax + g * 0.002, 1.25, 0, 0.0722, 0.0755, A], [ax + g * 0.002, 1.2335, 0, 0.0735, 0.0765, A], [ax + g * 0.002, 1.2325, 0, 0.07, 0.073, A]], trim, { seg: 26, capA: false, capB: false, rough: ROUGH.cloth, def: (a, y) => fold(a, y, 1.9) });
    // braço: bíceps, tríceps, cotovelo e antebraço
    const armC = long ? slv : sk, lg = long ? 1.17 : 1, armDef = long ? (a, y) => fold(a, y, 1.6) : (a, y) => 1 + 0.07 * gs(y - 1.255, 0.05) * clamp(Math.sin(a)) + 0.06 * gs(y - 1.285, 0.05) * clamp(-Math.sin(a)) + 0.07 * gs(y - 1.075, 0.04) * clamp(out(a)) - 0.05 * gs(y - 1.155, 0.02) * clamp(Math.sin(a)) + 0.05 * gs(y - 1.155, 0.016) * clamp(-Math.sin(a) * 1.5 - 0.5);
    M.loft([[ax, 1.31, 0, 0.049, 0.053, A], [ax, 1.25, 0, 0.0455, 0.0505, A], [ax, 1.19, 0, 0.0405, 0.044, A, 0.92, F], [ax, 1.155, 0, 0.0385, 0.0405, A, 0.5, F], [ax, 1.115, 0, 0.041, 0.0425, F, 0.92, A], [ax, 1.065, 0, 0.0405, 0.0415, F], [ax, 1.0, 0, 0.0335, 0.0345, F], [ax, 0.945, 0, 0.0262, 0.0288, F], [ax, 0.912, 0, 0.0228, 0.0278, F, 0.5, H], [ax, 0.895, 0.001, 0.0195, 0.0255, H]].map((r) => { r[3] *= lg; r[4] *= lg; return r; }), armC, { seg: 20, sm: 3, def: armDef, rough: long ? ROUGH.cloth : ROUGH.skin, tint: long ? undefined : (a, y) => 1 - 0.32 * smooth((y - 1.215) / 0.05) });
    if (look.extra === 'wrist') M.loft([[ax, 0.985, 0, 0.034, 0.0355, F], [ax, 0.975, 0, 0.0368, 0.0382, F], [ax, 0.938, 0, 0.034, 0.0362, F], [ax, 0.928, 0, 0.03, 0.032, F]], look.accC || '#ffffff', { seg: 18, sm: 2, rough: ROUGH.sock });
    if (look.extra === 'captain' && s === 'L') M.loft([[ax, 1.345, 0, 0.0705, 0.0745, A], [ax, 1.335, 0, 0.0725, 0.0765, A], [ax, 1.28, 0, 0.0715, 0.0755, A], [ax, 1.27, 0, 0.069, 0.073, A]], '#ffd21f', { seg: 26, rough: ROUGH.cloth, def: (a, y) => fold(a, y, 0.5) });
    if (kit.gloves) { // luva de goleiro: munhequeira, dorso acolchoado e dedos
      const gl = kit.gloves, z = 0.004, ga = { rough: ROUGH.glove, seg: 12, sm: 2 };
      M.loft([[ax, 0.965, 0, 0.034, 0.036, F], [ax, 0.955, 0, 0.0415, 0.042, F], [ax, 0.905, 0, 0.0425, 0.041, F, 0.4, H], [ax, 0.895, 0, 0.037, 0.034, H]], gl.b, { ...ga, seg: 18 });
      M.loft([[ax, 0.912, z, 0.036, 0.031, H], [ax, 0.88, z, 0.052, 0.034, H], [ax, 0.83, z, 0.058, 0.034, H], [ax, 0.795, z, 0.056, 0.03, H], [ax, 0.78, z, 0.048, 0.024, H]], gl.a, { ...ga, seg: 18, ex: 2.5, sm: 3 });
      for (let i = 0; i < 4; i++) { const fx = ax + g * (-0.039 + i * 0.0262), l = [0.078, 0.092, 0.088, 0.07][i], sp = g * (i - 1.5) * 0.004; M.loft([[fx, 0.802, z, 0.0125, 0.017, H], [fx + sp * 0.4, 0.79 - l * 0.35, z + 0.001, 0.0142, 0.0172, H], [fx + sp, 0.79 - l * 0.75, z + 0.004, 0.0138, 0.0165, H], [fx + sp * 1.3, 0.79 - l, z + 0.008, 0.0095, 0.012, H]], gl.a, ga); M.loft([[fx + sp * 0.3, 0.785 - l * 0.2, z - 0.006, 0.0105, 0.0145, H], [fx + sp * 0.8, 0.785 - l * 0.7, z - 0.003, 0.0102, 0.0135, H]], gl.b, { ...ga, sm: 1 }); }
      M.loft([[ax - g * 0.034, 0.89, 0.01, 0.016, 0.018, H], [ax - g * 0.064, 0.852, 0.02, 0.0175, 0.019, H], [ax - g * 0.08, 0.812, 0.027, 0.0165, 0.0175, H], [ax - g * 0.086, 0.782, 0.031, 0.01, 0.0115, H]], gl.a, ga);
      M.loft([[ax, 0.875, z - 0.0135, 0.036, 0.024, H], [ax, 0.815, z - 0.0125, 0.04, 0.024, H]], gl.b, { ...ga, seg: 16, ex: 3 });
    } else {
      M.loft([[ax, 0.935, 0, 0.018, 0.022, F, 0.8, H], [ax, 0.905, 0.001, 0.0212, 0.0272, F, 0.4, H], [ax, 0.888, 0.002, 0.0208, 0.0315, H], [ax - g * 0.001, 0.868, 0.003, 0.0195, 0.0375, H], [ax - g * 0.002, 0.835, 0.004, 0.0175, 0.0415, H], [ax - g * 0.003, 0.814, 0.004, 0.0142, 0.0395, H], [ax - g * 0.004, 0.801, 0.004, 0.0098, 0.0365, H], [ax - g * 0.004, 0.794, 0.004, 0.005, 0.03, H]], sk, { seg: 16, sm: 3 });
      if (lod) M.loft([[ax - g * 0.004, 0.81, 0.004, 0.0125, 0.037, H], [ax - g * 0.009, 0.77, 0.005, 0.0115, 0.034, H], [ax - g * 0.022, 0.735, 0.006, 0.0085, 0.026, H]], sk, { seg: 12, sm: 2 });
      else for (let i = 0; i < 4; i++) { const fz = 0.0335 - i * 0.0198, l = [0.074, 0.083, 0.077, 0.061][i], y = 0.812 - (i === 3 ? 0.004 : 0), c = 0.9 + i * 0.12, r = i === 3 ? 0.0079 : 0.0089; M.loft([[ax - g * 0.003, y + 0.02, fz * 0.9, r * 0.85, r * 0.9, H], [ax - g * (0.005 + 0.002 * c), y - l * 0.36, fz * 1.02, r * 1.03, r * 1.04, H], [ax - g * (0.006 + 0.012 * c), y - l * 0.7, fz * 1.03, r * 0.94, r * 0.95, H], [ax - g * (0.006 + 0.022 * c), y - l * 0.92, fz * 1.02, r * 0.78, r * 0.8, H], [ax - g * (0.006 + 0.026 * c), y - l * 0.99, fz * 1.02, r * 0.4, r * 0.42, H]], sk, { seg: 9, sm: 2, tint: (a, q, t) => 1 + 0.06 * smooth((t - 0.8) / 0.1) }); }
      M.loft([[ax - g * 0.004, 0.888, 0.022, 0.0125, 0.0145, H], [ax - g * 0.012, 0.856, 0.044, 0.0122, 0.0132, H], [ax - g * 0.02, 0.827, 0.055, 0.0103, 0.0108, H], [ax - g * 0.0265, 0.804, 0.0585, 0.0085, 0.009, H], [ax - g * 0.029, 0.796, 0.059, 0.0045, 0.005, H]], sk, { seg: 10, sm: 2 });
    }
    // perna: quadríceps, joelho e início da panturrilha
    const bk = (a) => clamp(-Math.sin(a)), fr = (a) => clamp(Math.sin(a));
    M.loft([[lx, 0.78, 0, 0.083, 0.088, T], [lx, 0.7, 0.002, 0.0765, 0.082, T], [lx, 0.62, 0.004, 0.0665, 0.0725, T], [lx, 0.555, 0.005, 0.057, 0.0625, T, 0.93, N], [lx, 0.505, 0.006, 0.0525, 0.0575, T, 0.5, N], [lx, 0.46, 0.002, 0.05, 0.0535, N, 0.93, T], [lx, 0.4, -0.006, 0.054, 0.0575, N]], sk, { seg: 24, sm: 4, def: (a, y) => 1 + 0.06 * gs(y - 0.6, 0.035) * gs(out(a) + 0.55, 0.3) * fr(a) + 0.04 * gs(y - 0.625, 0.04) * gs(out(a) - 0.6, 0.3) * fr(a) + 0.075 * gs(y - 0.505, 0.022) * gs(Math.cos(a), 0.5) * fr(a) - 0.045 * gs(y - 0.545, 0.016) * gs(Math.cos(a), 0.6) * fr(a) - 0.04 * gs(y - 0.463, 0.014) * fr(a) - 0.06 * gs(y - 0.51, 0.03) * bk(a) * gs(Math.cos(a), 0.45), tint: (a, y) => 1 - 0.36 * smooth((y - 0.645) / 0.06) - 0.1 * gs(y - 0.512, 0.03) * bk(a) + 0.03 * gs(y - 0.505, 0.02) * fr(a) });
    // calção com caimento, barra e faixa lateral
    const sh = kit.shorts, side = kit.sockB && kit.sockB !== sh ? kit.sockB : mix(sh, '#ffffff', 0.55), shDef = (a, y) => fold(a, y, lerp(2.6, 0.7, clamp((y - 0.64) / 0.25))) * (1 + 0.024 * Math.sin(a * 5 + g) * clamp((0.76 - y) / 0.12));
    const shR = [[lx * 0.97, 0.965, 0, 0.09, 0.119, 'hips'], [lx, 0.9, 0, 0.0985, 0.119, 'hips', 0.45, T], [lx * 1.01, 0.84, 0, 0.1015, 0.1165, T, 0.85, 'hips'], [lx * 1.04, 0.74, 0.001, 0.1025, 0.1125, T], [lx * 1.07, 0.632, 0.003, 0.1065, 0.114, T]];
    M.loft(shR, sh, { seg: 32, ex: 2.15, sm: 4, def: shDef, dark: 0.12, rough: 0.72, tint: (a, y) => 1 - 0.34 * clamp(-out(a)) * smooth((y - 0.66) / 0.1) });
    M.loft([[lx * 1.067, 0.65, 0.003, 0.1075, 0.115, T], [lx * 1.07, 0.6305, 0.003, 0.1085, 0.116, T], [lx * 1.07, 0.6295, 0.003, 0.104, 0.1115, T]], side, { seg: 32, ex: 2.15, capA: false, capB: false, def: shDef, rough: 0.72 });
    if (!lod) { const st = []; for (const r of shR.slice(1)) st.push([r[0] + g * (r[3] - 0.0035), r[1] - (r[1] < 0.64 ? -0.004 : 0), r[2], 0.0062, 0.017, ...r.slice(5)]); M.loft(st, side, { seg: 12, sm: 4, ex: 3, rough: 0.72, def: (a, y) => 1 + 0.02 * Math.sin(y * 60) }); }
    // meião canelado com caneleira e dobra
    const so = kit.socks, sb = kit.sockB || mix(so, '#ffffff', 0.6), rib = (a) => 1 + (lod ? 0 : 0.006 * Math.sin(a * 16));
    M.loft([[lx, 0.442, -0.002, 0.0555, 0.0585, N], [lx, 0.395, -0.009, 0.0592, 0.0635, N], [lx, 0.335, -0.0125, 0.0588, 0.064, N], [lx, 0.265, -0.0095, 0.0515, 0.0555, N], [lx, 0.19, -0.004, 0.0425, 0.0465, N], [lx, 0.135, -0.003, 0.0365, 0.0415, N, 0.85, O], [lx, 0.112, -0.004, 0.035, 0.0415, N, 0.5, O], [lx, 0.085, -0.004, 0.031, 0.038, O]], so, { seg: 32, sm: 4, rough: ROUGH.sock, def: (a, y) => rib(a) * (1 + 0.07 * gs(y - 0.355, 0.055) * bk(a) * gs(Math.abs(Math.cos(a)) - 0.45, 0.35) + 0.035 * gs(y - 0.27, 0.075) * gs(Math.cos(a), 0.6) * fr(a) + 0.03 * gs(y - 0.105, 0.012) * gs(Math.abs(Math.cos(a)) - 1, 0.3) + 0.012 * Math.sin(y * 190) * clamp((0.2 - y) / 0.08)), tint: (a, y) => 1 - 0.18 * clamp((0.15 - y) / 0.06) });
    M.loft([[lx, 0.45, -0.001, 0.0535, 0.0565, N], [lx, 0.4475, -0.001, 0.0592, 0.0622, N], [lx, 0.424, -0.005, 0.0605, 0.0645, N], [lx, 0.402, -0.008, 0.0612, 0.0655, N], [lx, 0.399, -0.008, 0.0585, 0.063, N]], sb, { seg: 32, sm: 2, rough: ROUGH.sock, def: rib });
    if (!lod) M.loft([[lx, 0.388, -0.0095, 0.06, 0.0645, N], [lx, 0.376, -0.0105, 0.0602, 0.0648, N]], sb, { seg: 32, rough: ROUGH.sock, def: (a, y) => rib(a) * (1.004 + 0.07 * gs(y - 0.355, 0.055) * bk(a) * gs(Math.abs(Math.cos(a)) - 0.45, 0.35)), capA: false, capB: false });
    // chuteira: cabedal, boca, língua, cadarço, faixa, solado e travas
    const bt = kit.boots || { a: '#18181b', b: '#ffffff' }, bo = { axis: 'z', rough: ROUGH.boot }, bx = (z) => lx + g * 0.006 * smooth((z - 0.02) / 0.1);
    M.loft([[lx, 0.052, -0.083, 0.014, 0.018, O], [lx, 0.056, -0.077, 0.0285, 0.0345, O], [lx, 0.0605, -0.055, 0.0365, 0.0455, O], [lx, 0.0615, -0.02, 0.0375, 0.0495, O], [bx(0.02), 0.057, 0.02, 0.0385, 0.0455, O], [bx(0.06), 0.049, 0.06, 0.0425, 0.0375, O], [bx(0.1), 0.0415, 0.1, 0.0455, 0.0305, O], [bx(0.14), 0.0365, 0.14, 0.0425, 0.0255, O], [bx(0.172), 0.0335, 0.172, 0.0325, 0.0205, O], [bx(0.19), 0.032, 0.19, 0.0175, 0.0135, O]], bt.a, { ...bo, seg: 22, ex: 2.35, sm: 3, tint: (a, z) => 1 - 0.3 * clamp(-Math.sin(a) - 0.3) });
    M.loft([[lx, 0.07, -0.012, 0.0365, 0.05, O], [lx, 0.09, -0.01, 0.038, 0.0495, O], [lx, 0.108, -0.007, 0.0385, 0.0485, O, 0.85, N], [lx, 0.118, -0.006, 0.0395, 0.0485, O, 0.7, N], [lx, 0.1195, -0.006, 0.0365, 0.045, O, 0.7, N]], mix(bt.a, bt.b, 0.18), { seg: 22, sm: 2, rough: 0.8 });
    M.loft([[lx, 0.0165, -0.086, 0.021, 0.0065, O], [lx, 0.0165, -0.07, 0.032, 0.0078, O], [lx, 0.0165, -0.02, 0.033, 0.0075, O], [bx(0.05), 0.0165, 0.05, 0.0405, 0.0078, O], [bx(0.11), 0.0165, 0.11, 0.0475, 0.0078, O], [bx(0.16), 0.0175, 0.16, 0.0385, 0.0075, O], [bx(0.192), 0.0195, 0.192, 0.0185, 0.0065, O]], bt.b, { ...bo, seg: 16, ex: 3, sm: 2 });
    if (!lod) {
      for (let i = 0; i < 5; i++) { const z = 0.024 + i * 0.0165, y = 0.1015 - i * 0.0072 - (i > 2 ? (i - 2) * 0.0008 : 0); M.rigid(new THREE.CapsuleGeometry(0.0022, 0.03 - i * 0.002, 2, 6), bt.b, O, bx(z), y, z, 1, 1, 1, 0.4, 0.12 * (i % 2 ? 1 : -1), PI / 2, 0.8); }
      for (const q of [-1, 1]) { M.rigid(new THREE.TorusGeometry(0.009, 0.0016, 5, 12), bt.b, O, lx + q * 0.009, 0.1065, 0.016, 1, 0.6, 1, -0.9, 0, q * 0.3, 0.8); M.loft([[lx + q * 0.0025, 0.058, -0.03, 0.0372, 0.007, O], [bx(0.0) + q * 0.0032, 0.056, 0.0, 0.0373, 0.0135, O], [bx(0.035) + q * 0.0032, 0.05, 0.035, 0.0385, 0.0115, O], [bx(0.07) + q * 0.003, 0.036, 0.07, 0.0415, 0.0045, O]], bt.b, { ...bo, seg: 12, ex: 3, sm: 2 }); }
      for (const [x, z] of [[-0.02, -0.062], [0.02, -0.062], [-0.02, -0.03], [0.02, -0.03], [-0.028, 0.065], [0.03, 0.065], [-0.03, 0.105], [0.034, 0.105], [-0.018, 0.145], [0.024, 0.145]]) M.rigid(new THREE.CylinderGeometry(0.0062, 0.0045, 0.012, 7), mix(bt.b, '#808080', 0.25), O, lx + g * x + (z > 0 ? g * 0.004 : 0), 0.0065, z);
    }
  }
  M.loft([[0, 0.975, 0, 0.161, 0.117, 'hips'], [0, 0.93, 0, 0.17, 0.121, 'hips'], [0, 0.88, 0, 0.158, 0.117, 'hips'], [0, 0.84, 0, 0.11, 0.1, 'hips'], [0, 0.815, 0, 0.05, 0.07, 'hips']], kit.shorts, { seg: 28, ex: 2.3, sm: 2, rough: 0.72, tint: (a, y) => 1 - 0.35 * smooth((0.89 - y) / 0.06) });
  void skinD; return M.geo();
}

// ───── materiais ─────
let bumpT = null; // relevo de tecido: dobras largas e trama fina
function clothBump() {
  if (bumpT) return bumpT; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * PI * 2, v = y / N, w = Math.sin(u * 3 + v * 9 + Math.sin(u * 2 + v * 14) * 1.3) * 0.5 + Math.sin(u * 7 - v * 17 + Math.sin(u * 3) * 1.6) * 0.3 + Math.sin(u * 13 + v * 28) * 0.12, k = 128 + 62 * w * (0.55 + 0.45 * Math.abs(v - 0.55) * 2) + ((x + y) % 2 ? 5 : -5); d.set([k, k, k, 255], (y * N + x) * 4); }
  g.putImageData(im, 0, 0); bumpT = new THREE.CanvasTexture(c); bumpT.wrapS = THREE.RepeatWrapping; bumpT.anisotropy = 4; return bumpT;
}
function patchChar(s) { // aspereza por vértice, luz de contorno e tom quente na passagem de sombra da pele
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aR;varying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vR;').replace('#include <roughnessmap_fragment>', 'float isSkin=step(1.,vR);float roughnessFactor=vR-isSkin;')
    .replace('#include <normal_fragment_maps>', `vec3 nGeo=normal;
      #include <normal_fragment_maps>
      if(!(dot(normal,normal)>.25&&dot(normal,normal)<4.))normal=nGeo; // o relevo pode dar 0/0 em pixels rasantes`)
    .replace('#include <opaque_fragment>', `float fz=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=diffuseColor.rgb*fz*mix(vec3(.16,.18,.22),vec3(.26,.17,.13),isSkin)*(.35+ambientLightColor*.35);
      #if NUM_DIR_LIGHTS>0
      float wr=dot(normal,directionalLights[0].direction);outgoingLight+=isSkin*diffuseColor.rgb*directionalLights[0].color*vec3(.06,.018,.009)*smoothstep(-.45,.05,wr)*(1.-smoothstep(.05,.55,wr));
      #endif
      outgoingLight=clamp(outgoingLight,vec3(0.),vec3(6.));
      #include <opaque_fragment>`);
}
export function charMats(shirtMap) {
  const body = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 0.6 }), shirt = new THREE.MeshStandardMaterial({ map: shirtMap, vertexColors: true, envMapIntensity: 0.5, bumpMap: clothBump(), bumpScale: 2.2 }), head = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 0.6, side: THREE.DoubleSide });
  for (const m of [body, shirt, head]) m.onBeforeCompile = patchChar; return { body, shirt, head };
}
