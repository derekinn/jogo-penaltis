// Geometria dos personagens: corpo por anéis suavizados, rosto esculpido, mãos com dedos, uniforme e chuteira.
import { lista } from './data.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mix, lum, MEIA_V } from './tex.js';
import { clamp, lerp, smooth } from './util.js';
import { CORTES, LINHA, VOLUME, AMASSA, usaTinta, semTinta, tinge, raspado, rente, navalha, nago, enfeita } from './cabelo.js';
import { marcas, sobrancelha, pintaPele, chapeus } from './rosto.js';

export const BONES = [ // nome, pai, posição absoluta na pose de repouso
  ['hips', null, 0, 0.96, 0], ['spine', 'hips', 0, 1.1, 0], ['chest', 'spine', 0, 1.28, 0], ['neck', 'chest', 0, 1.475, 0], ['head', 'neck', 0, 1.525, 0.01],
  ['armL', 'chest', 0.205, 1.44, 0], ['foreL', 'armL', 0.205, 1.155, 0], ['handL', 'foreL', 0.205, 0.9, 0],
  ['armR', 'chest', -0.205, 1.44, 0], ['foreR', 'armR', -0.205, 1.155, 0], ['handR', 'foreR', -0.205, 0.9, 0],
  ['thighL', 'hips', 0.098, 0.93, 0], ['shinL', 'thighL', 0.098, 0.5, 0], ['footL', 'shinL', 0.098, 0.085, 0],
  ['thighR', 'hips', -0.098, 0.93, 0], ['shinR', 'thighR', -0.098, 0.5, 0], ['footR', 'shinR', -0.098, 0.085, 0],
  // dedos, cada um com raiz e ponta: indicador, médio, e anelar com mínimo (grip). O polegar tem um osso só
  ...['L', 'R'].flatMap((s) => { const g = s === 'L' ? 1 : -1; return [...[['ind', 'itip'], ['mid', 'mtip'], ['grip', 'tip']].flatMap(([a, b]) => [[a + s, 'hand' + s, g * 0.202, 0.808, 0], [b + s, a + s, g * 0.198, 0.779, 0]]), ['thumb' + s, 'hand' + s, g * 0.2, 0.882, 0.026]]; }),
  // ossos de apoio, calculados em auxilia(): o ombro faz metade do giro do braço, a manga segue o braço com metade da torção e o cotovelo dobra pela metade. Sem eles a pele e o pano afinam na junta
  ...['L', 'R'].flatMap((s) => { const x = s === 'L' ? 0.205 : -0.205; return [['armo' + s, 'chest', x, 1.44, 0], ['armm' + s, 'chest', x, 1.44, 0], ['forec' + s, 'arm' + s, x, 1.155, 0]]; }),
];
export const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
const D0 = new THREE.Vector3(0, -1, 0), DB = new THREE.Vector3(), DM = new THREE.Vector3(), QB = new THREE.Quaternion();
export function auxilia(B) {
  for (const s of ['L', 'R']) {
    const a = B[BI['arm' + s]], f = B[BI['fore' + s]], o = B[BI['armo' + s]], m = B[BI['armm' + s]], c = B[BI['forec' + s]];
    DB.copy(D0).applyQuaternion(a.quaternion); DM.copy(DB).add(D0); DM.x += (s === 'L' ? 0.7 : -0.7) * (1 - DM.length() / 2); DM.normalize();   // meio do caminho; com o braço para cima ele passa por fora, nunca por dentro do corpo
    o.quaternion.setFromUnitVectors(D0, DM); m.quaternion.setFromUnitVectors(DM, DB).multiply(o.quaternion); m.quaternion.slerp(a.quaternion, 0.5); c.quaternion.identity().slerp(f.quaternion, 0.5); o.position.copy(a.position); m.position.copy(a.position); c.position.copy(f.position);
    for (const b of [o, m, c]) { b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix); }
  }
}
// Reparte com os ossos de apoio o que estava só no peito e no braço. A camisa e a manga usam a mesma conta: na costura as duas andam juntas
function ombreia(M, v0, look, comp) {
  const ch = BUILDS[look?.build]?.ch || 1, { p, si, sw } = M;
  for (let i = v0; i < p.length / 3; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], s = x > 0 ? 'L' : 'R', k = 0.42 * smooth((Math.abs(x) / ch - 0.085) / 0.105) * smooth((y - 1.25) / 0.16), w = {}, mais = (b, v) => { if (v > 0) w[b] = (w[b] || 0) + v; };
    for (let j = 0; j < 4; j++) { const b = si[i * 4 + j], v = sw[i * 4 + j]; if (!v) continue; if (b === BI.chest) { mais(b, v * (1 - k)); mais(BI['armo' + s], v * k); } else if (b === BI['arm' + s]) { const t = comp ? smooth((y - 1.165) / 0.2) : 1, u = 0.65 * smooth((y - 1.32) / 0.12); mais(b, v * (1 - t)); mais(BI['armm' + s], v * t * (1 - u)); mais(BI['armo' + s], v * t * u); } else mais(b, v); }
    const L = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), tt = L.reduce((n, e) => n + e[1], 0) || 1; for (let j = 0; j < 4; j++) { si[i * 4 + j] = L[j] ? +L[j][0] : 0; sw[i * 4 + j] = L[j] ? L[j][1] / tt : 0; }
  }
}
const PI = Math.PI; export const gs = (x, s) => Math.exp(-(x * x) / (s * s)); const COL = new THREE.Color();
// aspereza por vértice; acima de 1 indica pele (a parte decimal é a aspereza)
export const ROUGH = { skin: 1.52, cloth: 0.86, hair: 0.5, eye: 0.06, boot: 0.34, sock: 0.92, glove: 0.7, metal: 0.25, lip: 1.4 };

// Sombra pintada: onde o relevo afunda (entre músculos, no vão de uma dobra) escurece, onde salta clareia. Sai do próprio relevo, então acompanha qualquer porte, e não custa nada por quadro.
// Na pele a sombra puxa para o vermelho, como na pele de verdade; no pano, para o azul
const PINTA = { pele: [24, 0.4, 0.2, [0.72, 1.06, 1.16]], pano: [7, 0.24, 0.1, [1.05, 1, 0.9]] }, vale = (def, a, y, k, da = 0.36, dy = 0.015) => (def(a - da, y, k) + def(a + da, y, k) + def(a, y - dy, k) + def(a, y + dy, k)) / 4 - def(a, y, k);
const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
class Mesher {
  constructor(lod = 0) { this.lod = lod; this.p = []; this.uv = []; this.c = []; this.r = []; this.si = []; this.sw = []; this.i = []; this.n = []; }
  // anel: [cx, cy, cz, rx, rz, osso, peso, osso2]. sm: subdivisões suaves; def(a, y, t): fator de relevo; tint(a, y, t): fator de cor
  loft(rings, color, { seg = 14, ex = 2, axis = 'y', capA = true, capB = true, v, sm = 1, def, tint, rough = ROUGH.skin, dark = 1, raw, forma } = {}) {   // forma(a, k, m, r): troca o lugar do vértice e, se vier um quarto valor, quanto dele fica preso ao peito
    if (this.fit && !raw) rings = rings.map((r) => this.fit(r, axis));
    if (this.lod) { seg = Math.max(6, Math.round(seg * 0.62)); sm = Math.max(1, Math.round(sm * 0.6)); }
    const col = new THREE.Color(color), base = this.p.length / 3, W0 = (r) => { const m = {}; const w = r[6] ?? 1; m[r[5]] = w; if (r[7] && w < 1) m[r[7]] = (m[r[7]] || 0) + 1 - w; return m; };
    let all = []; const N0 = rings.length;
    for (let i = 0; i < N0 - 1; i++) for (let k = 0; k < sm; k++) {
      const t = k / sm, A = rings[Math.max(0, i - 1)], B = rings[i], C = rings[i + 1], D = rings[Math.min(N0 - 1, i + 2)], q = []; for (let j = 0; j < 5; j++) q[j] = t ? cat(A[j], B[j], C[j], D[j], t) : B[j]; q[3] = Math.max(1e-4, q[3]); q[4] = Math.max(1e-4, q[4]);
      const w = {}, a = W0(B), b = W0(C); for (const n in a) w[n] = a[n] * (1 - t); for (const n in b) w[n] = (w[n] || 0) + b[n] * t; q.w = w; q.k = (i + t) / (N0 - 1); all.push(q);
    }
    const last = rings[N0 - 1].slice(0, 5); last.w = W0(rings[N0 - 1]); last.k = 1; all.push(last);
    const cap = (r) => { const q = [r[0], r[1], r[2], 1e-4, 1e-4]; q.w = r.w; q.k = r.k; q.cap = 1; return q; }; if (capA) all.unshift(cap(all[0])); if (capB) all.push(cap(all[all.length - 1]));
    const P = [], y0 = rings[0][1], y1 = rings[N0 - 1][1], [pk, pe, pc, pt] = rough > 1.2 ? PINTA.pele : PINTA.pano;
    for (const r of all) {
      const es = Object.entries(r.w).sort((a, b) => b[1] - a[1]).slice(0, 4), tot = es.reduce((s, e) => s + e[1], 0);
      for (let s = 0; s <= seg; s++) {
        const a = (s / seg) * PI * 2, c = Math.cos(a), q = Math.sin(a), y = axis === 'y' ? r[1] : r[2], m = def && !r.cap ? def(a, y, r.k) : 1;
        const X = r[3] * m * Math.sign(c) * Math.pow(Math.abs(c), 2 / ex), Z = r[4] * m * Math.sign(q) * Math.pow(Math.abs(q), 2 / ex);
        const fo = forma && !r.cap ? forma(a, r.k, m, r) : null; P.push(fo?.slice(0, 3) || (axis === 'y' ? [r[0] + X, r[1], r[2] + Z] : [r[0] + X, r[1] + Z, r[2]]));
        this.uv.push(1 - s / seg, v ? (r[1] - v[0]) / (v[1] - v[0]) : (r[1] - y0) / (y1 - y0 || 1));
        const f = (tint ? tint(a, y, r.k) : 1) * (r.cap ? dark : 1); const v0 = def && !r.cap ? vale(def, a, y, r.k) * pk : 0, e = v0 > 0 ? pe * (1 - Math.exp(-v0 / pe)) : -pc * (1 - Math.exp(v0 / pc)); this.c.push(col.r * f * (1 - e * pt[0]), col.g * f * (1 - e * pt[1]), col.b * f * (1 - e * pt[2])); this.r.push(rough);
        if (fo && fo.length > 3) { const f = fo[3], rest = Object.entries(r.w).filter((e) => e[0] !== 'chest').sort((a, b) => b[1] - a[1]).slice(0, 3), tt = rest.reduce((s, e) => s + e[1], 0) || 1; this.si.push(BI.chest); this.sw.push(f); for (let j = 0; j < 3; j++) { this.si.push(rest[j] ? BI[rest[j][0]] : 0); this.sw.push(rest[j] ? rest[j][1] / tt * (1 - f) : 0); } }
        else for (let j = 0; j < 4; j++) { this.si.push(es[j] ? BI[es[j][0]] : 0); this.sw.push(es[j] ? es[j][1] / tot : 0); }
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
  // some com a linha entre duas peças que se atravessam (dedo e palma): de yA para yB, a peça que começou em v0 pega a luz e a cor do ponto mais perto da outra, [h0, h1)
  solda(h0, h1, v0, yA, yB) {
    const { p, n, c } = this, H = [], lo = Math.min(yA, yB) - 0.02, hi = Math.max(yA, yB) + 0.03; for (let i = h0; i < h1; i++) if (p[i * 3 + 1] > lo && p[i * 3 + 1] < hi) H.push(i);
    for (let i = v0; i < p.length / 3; i++) {
      const w = smooth((p[i * 3 + 1] - yA) / (yB - yA)); if (w <= 0) continue; let d = 1e9, m = -1; for (const j of H) { const x = p[i * 3] - p[j * 3], y = p[i * 3 + 1] - p[j * 3 + 1], z = p[i * 3 + 2] - p[j * 3 + 2], q = x * x + y * y + z * z; if (q < d) { d = q; m = j; } } if (m < 0) continue;
      const N = [0, 1, 2].map((k) => lerp(n[i * 3 + k], n[m * 3 + k], w)), l = Math.hypot(...N) || 1; for (let k = 0; k < 3; k++) { n[i * 3 + k] = N[k] / l; c[i * 3 + k] = lerp(c[i * 3 + k], c[m * 3 + k], w); }
    }
  }
  // peça rígida presa a um osso
  rigid(geo, color, bone, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, rough = ROUGH.boot) {
    geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    const b = this.p.length / 3, P = geo.attributes.position, N = geo.attributes.normal, C = !color && geo.attributes.color; if (!C) COL.set(color);   // sem cor: vale a da própria peça
    for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.uv.push(0, 0); C ? this.c.push(C.getX(i), C.getY(i), C.getZ(i)) : this.c.push(COL.r, COL.g, COL.b); this.r.push(rough); this.si.push(BI[bone], 0, 0, 0); this.sw.push(1, 0, 0, 0); }
    const I = geo.index; if (I) for (let i = 0; i < I.count; i++) this.i.push(b + I.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i); return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.uv, 2)); g.setAttribute('color', F(this.c, 3)); g.setAttribute('aR', F(this.r, 1));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', F(this.sw, 4)); g.setIndex(this.i); return g;
  }
}

// ───── cabeça ─────
export const CY = 0.128;
// Formatos do rosto. w: largura; h: comprimento para baixo; j: quanto a mandíbula afina; ck: bochecha; q, qw: queixo (volume e largura)
const FACES = { oval: { w: 1, h: 1, j: 0, ck: 0, q: 0, qw: 1 }, quad: { w: 1.03, h: 0.985, j: -0.25, ck: -0.001, q: 0.002, qw: 2.3 }, redondo: { w: 1.1, h: 0.91, j: -0.12, ck: 0.0075, q: -0.004, qw: 1.2 }, comprido: { w: 0.9, h: 1.15, j: 0, ck: -0.002, q: 0.003, qw: 0.95 }, triangulo: { w: 1.045, h: 1.06, j: 0.17, ck: 0.0015, q: 0.004, qw: 0.6 } };
// Narizes. b: dorso; p: ponta; w: largura; n, s: narinas (volume e distância); up: empinado; k: osso alto
const NOSES = { medio: { b: 1, p: 1, w: 1, n: 1, s: 1, up: 0, k: 0 }, fino: { b: 1.1, p: 0.95, w: 0.64, n: 0.25, s: 0.74, up: 0.001, k: 0 }, largo: { b: 0.8, p: 0.94, w: 1.5, n: 1.4, s: 1.36, up: 0, k: 0 }, arrebitado: { b: 0.2, p: 1.02, w: 0.92, n: 0.8, s: 0.92, up: 0.0075, k: -0.003 }, adunco: { b: 1.3, p: 1.14, w: 0.95, n: 0.8, s: 0.95, up: -0.003, k: 0.006 } };
const LIPS = { medio: [1, 1], fino: [0.42, 0.7], cheio: [1.5, 1.24] }, BROWS = { normal: {}, fina: { e: 0.58 }, grossa: { e: 1.6 }, reta: { e: 1.15, a: 0.2 }, arqueada: { e: 0.9, a: 1.75 }, unida: { e: 1.2, u: 1 }, curta: { e: 1.35, f: 0.043 }, risco: { e: 1.25 }, risco2: { e: 1.25 }, riscoD: { e: 1.25 }, risco3: { e: 1.3 }, falha: { e: 1.2 } };
// Traços: quanto o rosto é esculpido, por cima do formato. j: estreita a mandíbula; h: altura do queixo; m: arcada e ângulo do maxilar; v: vão da bochecha e dobras; b: bochecha cheia; n: nariz; s: sorriso; a, e: altura e grossura da sobrancelha; o: abertura do olho
const TRACOS = { natural: { j: 0.075, h: 0.965, m: 0.6, v: 0.5, b: 0.0024, n: 0.92, s: 1.45, a: 0.0014, e: 0.86, o: 0.385 }, suave: { j: 0.12, h: 0.925, m: 0.25, v: 0.12, b: 0.0052, n: 0.82, s: 1.8, a: 0.0026, e: 0.74, o: 0.415 }, marcado: { j: 0, h: 1, m: 1, v: 1, b: 0, n: 1, s: 1, a: 0, e: 1, o: 0.355 } };
let TR = TRACOS.natural; const traco = (L) => { TR = TRACOS[L.traco] || TRACOS.natural; };
let FC = FACES.oval, NS = NOSES.medio, LP = LIPS.medio, BR = BROWS.normal;   // rosto que está sendo esculpido
// altura do meio da sobrancelha a uma distância ax do nariz
export const arco = (ax) => { const t = clamp((ax - 0.012) / 0.037), a = BR.a ?? 1; return 0.0328 + Math.sin(t * PI * 0.78) * 0.0062 * a + (1 - a) * 0.0018 - t * 0.0028; };
// sobrancelha: 0 a 1 conforme a proximidade do arco
const brow = (ax, Y) => { const t = clamp((ax - 0.012) / 0.037), by = arco(ax) + TR.a, e = (BR.e ?? 1) * TR.e; return smooth(1.6 - Math.abs(Y - by) / (0.0032 * e * (1 - 0.45 * t) * (BR.u ? 0.55 + 0.45 * smooth(ax / 0.012) : 1) + 0.0004)) * (BR.u ? 1 : smooth((ax - 0.0095) / 0.005)) * smooth(((BR.f || 0.052) - ax) / 0.006); };
// leve sorriso: quanto a boca sobe a uma distância ax do meio. Vale para a forma e para a cor
const sorri = (ax) => 0.0042 * TR.s * Math.pow(Math.min(1.15, ax / 0.0235), 2);
// Medidas do crânio por altura (y da esfera unitária, de cima para baixo): meia largura, frente e nuca, já divididas pela largura da esfera ali. É o que tira a cara de ovo: têmpora reta, maçã, ângulo da mandíbula e queixo
const CRANIO = [[1, 0.098, 0.106, 0.11], [0.85, 0.0968, 0.106, 0.111], [0.7, 0.0915, 0.1035, 0.1125], [0.5, 0.0862, 0.0985, 0.111], [0.3, 0.0812, 0.0935, 0.109], [0.1, 0.0775, 0.0876, 0.1045], [-0.1, 0.0755, 0.0872, 0.0985], [-0.3, 0.0738, 0.0915, 0.0912], [-0.5, 0.0742, 0.0985, 0.083], [-0.65, 0.0752, 0.1085, 0.079], [-0.8, 0.0755, 0.127, 0.08], [-0.9, 0.076, 0.15, 0.087], [-1, 0.076, 0.165, 0.09]];
const MED = [0, 0, 0], medida = (y) => { let i = 0; while (i < CRANIO.length - 2 && y < CRANIO[i + 1][0]) i++; const B = CRANIO[i], C = CRANIO[i + 1], A = CRANIO[Math.max(0, i - 1)], D = CRANIO[Math.min(CRANIO.length - 1, i + 2)], t = clamp((B[0] - y) / (B[0] - C[0])); for (let k = 1; k < 4; k++) MED[k - 1] = cat(A[k], B[k], C[k], D[k], t); return MED; };
export const larguraOrelha = () => 0.0772 * FC.w;
// Ponto da superfície do rosto para uma direção unitária (x para o lado, y para cima, z para a frente)
export function facePt(x, y, z, o) {
  const q = Math.sqrt(x * x + z * z) || 1e-6, sn = x / q, cs = z / q, dn = clamp(-y), up = clamp(y), M = medida(y), e = cs > 0 ? lerp(1.13, 0.94, smooth((y + 0.75) / 1)) : 0.93;   // e: de cima, a testa é mais reta e o queixo mais em V
  let X = Math.sign(sn) * Math.pow(Math.abs(sn), cs > 0 ? lerp(1, e, 0.6) : e) * q * M[0] * FC.w * (1 - FC.j * Math.pow(dn, 1.7)) * (1 - TR.j * smooth((dn - 0.3) / 0.55)), Z = Math.sign(cs) * Math.pow(Math.abs(cs), e) * q * (cs > 0 ? M[1] : M[2]), Y = y * (y > 0 ? 0.121 : 0.111 * FC.h * TR.h);
  Y += 0.027 * smooth((dn - 0.35) / 0.65) * (1 - smooth((cs + 0.35) / 1.05));                              // embaixo, a mandíbula sobe do queixo até a orelha
  if (z > 0) {
    const f = Math.max(0, z); X *= 1 - 0.055 * gs(Y - 0.036, 0.022) * smooth(cs * 2.4) * (1 - smooth((cs - 0.75) / 0.25));                                          // têmporas
    const ax = Math.abs(X), sg = X < 0 ? -1 : 1, B = Y - sorri(ax), k = smooth(z / 0.35), nb = clamp((0.024 - Y) / 0.047), nose = Math.min(smooth((0.04 - Y) / 0.03), smooth((Y + 0.0325 - NS.up) / 0.0125));
    let d = 0;
    d += 0.0046 * TR.m * gs(ax - 0.03, 0.021) * gs(Y - 0.0335, 0.0085) - 0.0022 * gs(X, 0.0075) * gs(Y - 0.0335, 0.009);   // arcada das sobrancelhas, com o vão no meio
    d -= 0.0128 * gs(ax - 0.0265, 0.0155) * gs(Y - 0.0172, Y < 0.0172 ? 0.0108 : 0.0118) + 0.0035 * gs(ax - 0.045, 0.009) * gs(Y - 0.012, 0.012);                                      // órbitas
    d += (lerp(0.0062 * NS.b, 0.0188 * NS.p * TR.n, Math.pow(nb, 1.25)) * gs(X, lerp(0.0066, 0.0098, nb) * NS.w) + NS.k * gs(Y - 0.004, 0.011) * gs(X, 0.0075)) * nose;                            // dorso e ponta do nariz
    d += 0.0092 * lerp(1, NS.n, 0.75) * gs(ax - 0.0128 * NS.s, 0.0047) * gs(Y + 0.0205 - NS.up * 0.6, 0.0058) - 0.003 * gs(ax - 0.0205 * lerp(1, NS.s, 0.6), 0.0036) * gs(Y + 0.0205, 0.0085);                                     // asas do nariz e o vinco ao lado delas
    d += (FC.ck + TR.b) * gs(ax - 0.044, 0.02) * gs(Y + 0.03, 0.022) + 0.0048 * gs(ax - 0.046, 0.015) * gs(Y + 0.003, 0.0125) - 0.0046 * TR.v * gs(ax - 0.0465, 0.0135) * gs(Y + 0.041, 0.019); // maçã alta e vão da bochecha embaixo dela
    d += 0.0048 * gs(X, 0.028) * gs(Y + 0.047, 0.022) - 0.0016 * TR.v * gs(ax - 0.029 - 0.35 * clamp(-Y - 0.026), 0.0045) * gs(Y + 0.036, 0.013);                       // região da boca e a dobra do nariz até o canto dela
    d += brow(ax, Y) * 0.0009 + LP[0] * 0.0042 * gs(X, 0.0215) * gs(B + 0.0432, 0.0036) * (1 - 0.32 * gs(X, 0.0035)) + LP[0] * 0.0053 * gs(X, 0.0175) * gs(B + 0.0542, 0.0046 * LP[1]) - 0.0046 * gs(X, 0.0235) * gs(B + 0.0484, 0.0019) - 0.0018 * gs(X, 0.0035) * gs(Y + 0.0355, 0.0045) - 0.0026 * gs(ax - 0.0275, 0.005) * gs(B + 0.0485, 0.006); // lábios
    d -= 0.0048 * gs(X, 0.021) * gs(Y + 0.0655, 0.0058); d += (0.0062 + FC.q) * gs(X, 0.0185 * FC.qw) * gs(Y + 0.085 * FC.h * TR.h, 0.014); // queixo
    Z += d * k; X += sg * (0.0032 * gs(ax - 0.062, 0.017) * gs(Y - 0.001, 0.013) - 0.002 * TR.v * gs(ax - 0.06, 0.018) * gs(Y + 0.033, 0.016) + 0.0022 * TR.m * gs(ax - 0.054, 0.014) * gs(Y + 0.066, 0.014)) * smooth(ax / 0.03);   // maçã, vão e ângulo da mandíbula também para o lado
  }
  o.set(X, Y, Z); return o;
}
// Esfera com mais malha no rosto. fn(x,y,z,ponto) devolve [r,g,b,aspereza]
export function sculpt(lod, fn, even, rente) {   // rente: camada colada na pele, que recebe a luz como a pele
  const nu = even > 1 ? 144 : lod ? (even ? 34 : lod > 1 ? 30 : 54) : even ? 104 : 100, nv = even > 1 ? 110 : lod ? (even || lod > 1 ? 24 : 40) : 64, p = [], c = [], r = [], idx = [], P = new THREE.Vector3(), F = new THREE.Vector3(), H = [], N0 = [];
  for (let j = 0; j <= nv; j++) {
    const t = j / nv, th = PI * (even === true ? t : t < 0.19 ? t / 0.19 * 0.36 : t < 0.87 ? 0.36 + (t - 0.19) / 0.68 * 0.37 : 0.73 + (t - 0.87) / 0.13 * 0.27), sy = Math.sin(th), y = Math.cos(th);
    for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, ph = PI * (even === true ? u : 0.36 * u + 0.64 * u * u * u), x = Math.sin(ph) * sy, z = Math.cos(ph) * sy; const q = fn(x, y, z, P); p.push(P.x, P.y, P.z); facePt(x, y, z, F); if (rente) { F.y += CY; N0.push(F.x, F.y, F.z); F.y -= CY; } P.y -= CY; const l = P.length(), m = F.length(); H.push(l < m - 0.002 && P.dot(F) > 0.9995 * l * m); c.push(q[0], q[1], q[2]); r.push(q[3]); }
  }
  const W = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  // o que está dentro da pele ninguém vê: conta para a luz e não é desenhado
  const g = new THREE.BufferGeometry(), V = []; for (let k = 0; k < idx.length; k += 3) if (!(H[idx[k]] && H[idx[k + 1]] && H[idx[k + 2]])) V.push(idx[k], idx[k + 1], idx[k + 2]); g.setAttribute('position', new THREE.Float32BufferAttribute(rente ? N0 : p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 1)); g.setIndex(idx); g.computeVertexNormals(); if (rente) g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * W, b = a + nu, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  g.setIndex(V); return g;
}
function part(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, rough = ROUGH.skin) {
  const g = geo; if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(Array(n).fill(rough), 1)); g.deleteAttribute('uv'); return g;
}
const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
export const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mx = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// malha em grade: fn(u, v) devolve [x, y, z, [r, g, b], aspereza]
function grid(nu, nv, fn, loop) {
  const p = [], c = [], r = [], I = [], W = nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = fn(i / nu, j / nv); p.push(q[0], q[1], q[2]); c.push(...q[3]); r.push(q[4]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = loop && i === nu - 1 ? j * W : a + 1; I.push(a, a + W, b, b, a + W, b + W); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 1)); g.setIndex(I); g.computeVertexNormals(); { const q = g.attributes.normal; for (let i = 0; i < q.count; i++) if (Math.hypot(q.getX(i), q.getY(i), q.getZ(i)) < 0.5) { const k = i + W < q.count ? i + W : i - W; q.setXYZ(i, q.getX(k), q.getY(k), q.getZ(k)); } } if (loop) { const q = g.attributes.normal; for (let j = 0; j <= nv; j++) q.setXYZ(j * W + nu, q.getX(j * W), q.getY(j * W), q.getZ(j * W)); } return g;
}
export const rnd = (i, k) => { const q = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); };
// Tubos afinados ao longo de pontos: fios, mechas, costuras, hastes
export class Strands {
  constructor() { this.p = []; this.c = []; this.r = []; this.i = []; this.v = []; }
  // raso: corta o lado do fio virado para a cabeça (0 deixa só a metade de fora; negativo, um pouco mais). Ele entra na conta da luz, para o fio continuar redondo, mas não é desenhado
  add(pts, rad, col, { seg = 4, flat = 1, rough = ROUGH.hair, ref, rel, raso, fios } = {}) {   // fios: o material risca fios dentro da mecha (patchChar). O número só muda o desenho de uma para a outra
    const M = pts.length - 1, vb = this.p.length / 3, T = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3();
    for (let k = 0; k <= M; k++) {
      const c = pts[k], d = pts[Math.min(M, k + 1)], f = pts[Math.max(0, k - 1)], t = k / M, R = rad(t); T.set(d[0] - f[0], d[1] - f[1], d[2] - f[2]).normalize(); ref ? W.set(...ref) : W.set(c[0], (c[1] - CY) * 0.8, c[2] + 0.004); W.addScaledVector(T, -W.dot(T)); if (W.lengthSq() < 1e-9) W.set(0.3, 1, 0.2).addScaledVector(T, -(T.x * 0.3 + T.y + T.z * 0.2)); W.normalize(); U.crossVectors(T, W);
      for (let j = 0; j < seg; j++) { const g = (j + 0.25) / seg * PI * 2, F = rel ? R * rel(t, g) : R, x = Math.cos(g) * F * flat, z = Math.sin(g) * F, q = col(t, Math.sin(g), g); this.p.push(c[0] + U.x * x + W.x * z, c[1] + U.y * x + W.y * z, c[2] + U.z * x + W.z * z); this.c.push(q[0], q[1], q[2]); this.r.push(fios == null ? rough : 2.05 + 3 * (fios % 23) + 0.45 * (1 + Math.cos(g))); }
      if (k < M) for (let j = 0; j < seg; j++) { const a = vb + k * seg + j, b = vb + k * seg + (j + 1) % seg, t = [a, b, a + seg, b, b + seg, a + seg]; this.i.push(...t); if (raso == null || Math.sin((j + 0.75) / seg * PI * 2) > raso) this.v.push(...t); }
    }
    if (raso !== 0) for (let j = 1; j < seg - 1; j++) { const o = vb + M * seg, t = [o, o + j, o + j + 1, vb, vb + j + 1, vb + j]; this.i.push(...t); this.v.push(...t); } return this;
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(this.r, 1)); g.setIndex(this.i); g.computeVertexNormals(); g.setIndex(this.v); return g; }
}
export const lift3 = (color) => { const k = 1 - smooth(lum(color) / 0.35); return rgb(color).map((c, i) => c + [0.03, 0.022, 0.018][i] * k); };
// Fios curtos sobre a cabeça. style(x, y, z, i, P) devolve nulo ou { len, h, c: [penteado], rad, off }
export function fur(n, color, style, { seg = 3, steps = 3, flat = 1.5, rough = ROUGH.hair, y0 = 1, y1 = -0.62, rand = false, vary = 0.5 } = {}) {
  const S = new Strands(), B = lift3(color), P = new THREE.Vector3(), N = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const y = rand ? lerp(y0, y1, rnd(i, 21)) : lerp(y0, y1, (i + 0.5) / n), a = rand ? (rnd(i, 22) - 0.5) * PI : i * 2.39996 + (rnd(i, 23) - 0.5) * 0.25, q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.sin(a) * q, z = Math.cos(a) * q; facePt(x, y, z, P); const o = style(x, y, z, i, P); if (!o) continue;
    N.set(x / 0.084, y / 0.12, z / 0.1).normalize(); C.set(...o.c).addScaledVector(N, -N.dot(C)); if (C.lengthSq() > 1e-6) C.normalize(); const R = o.rad * (0.8 + 0.4 * rnd(i, 24)), tone = 1 - vary * 0.5 + vary * rnd(i, 25), off = o.off || 0, pts = [];
    for (let k = 0; k <= steps; k++) { const t = k / steps, h = off - 0.0015 + o.h * (1.7 * t - 0.7 * t * t), l = o.len * t, cu = o.curl ? o.curl * Math.sin(t * 5 + i) : 0, cv = o.curl ? o.curl * Math.cos(t * 5 + i) : 0; pts.push([P.x + N.x * h + C.x * (l + cu) + (C.y * N.z - C.z * N.y) * cv, P.y + CY + N.y * h + C.y * (l + cu) + (C.z * N.x - C.x * N.z) * cv, P.z + N.z * h + C.z * (l + cu) + (C.x * N.y - C.y * N.x) * cv]); }
    S.add(pts, (t) => R * (1 - 0.85 * t * t), (t) => { const k = tone * lerp(0.62, 1.12, t), q = tinge(B, t, i, x, y, z); return [q[0] * k, q[1] * k, q[2] * k]; }, { seg, flat, rough, raso: 0, fios: rough < 0.9 && n > 900 ? i : null });
  }
  return S.geo();
}
// Anel que veste a cabeça (faixa, tira da máscara): segue o contorno e tem borda arredondada. yc(ângulo) = altura na esfera unitária
function ring(th, thick, H, yc, col, rough, N = 72) {
  const v = new THREE.Vector3(); let B = []; for (let i = 0; i < N; i++) { const a = i / N * PI * 2, y = yc(a), q = Math.sqrt(1 - y * y); facePt(Math.sin(a) * q, y, Math.cos(a) * q, v); const o = typeof th === 'function' ? th(a) : th; B.push([v.x + Math.sin(a) * o, v.y + CY, v.z + Math.cos(a) * o]); }
  for (let k = 0; k < 5; k++) B = B.map((b, i) => { const p = B[(i + N - 1) % N], n = B[(i + 1) % N]; return b.map((c, j) => (p[j] + c * 2 + n[j]) / 4); });
  const PR = [[-0.4, -0.5], [0.35, -0.5], [0.85, -0.42], [1, -0.2], [1, 0], [1, 0.2], [0.85, 0.42], [0.35, 0.5], [-0.4, 0.5]];
  return grid(N, 8, (u, w) => { const i = Math.round(u * N) % N, j = Math.round(w * 8), a = i / N * PI * 2, [d, h] = PR[j], o = d * thick - h * H * 0.16; return [B[i][0] + Math.sin(a) * o, B[i][1] + h * H, B[i][2] + Math.cos(a) * o, col(a, h), rough]; }, true);
}
// Orelha: borda, dobra interna, concha e lóbulo numa peça só
function earGeo(s, skin, lod) {
  const S = rgb(skin), D = rgb(mix(skin, '#5a1c10', 0.35));
  const g = grid(lod ? 12 : 30, lod ? 4 : 9, (u, v) => {
    const a = u * PI * 2, up = Math.sin(a), bk = Math.cos(a), R = v, w = (bk > 0 ? 0.0175 : 0.0125) * (up < 0 ? 1 - 0.38 * -up : 1), h = up > 0 ? 0.0295 : 0.0325, lobe = smooth((-up - 0.55) / 0.35), front = smooth((-bk - 0.35) / 0.5) * (1 - lobe);
    let d = 0.0068 * gs(R - 0.8, 0.13) * (1 - 0.75 * front) * (1 - 0.35 * lobe) + 0.0042 * gs(R - 0.46, 0.12) * clamp(bk + 0.55) * (1 - lobe) - 0.0068 * gs(R, 0.34) + 0.0035 * lobe * gs(R - 0.55, 0.3); d -= 0.0085 * Math.pow(clamp((R - 0.8) / 0.2), 1.6);
    const shade = clamp(0.95 * gs(R - 0.04, 0.3) + 0.5 * gs(R - 0.63, 0.07) * (1 - lobe) * (1 - front)), c = mx(S, D, shade); const e = R > 0.93 ? 0.93 - (R - 0.93) * 2.2 : R; return [d, up * h * e, -bk * w * e, c, ROUGH.skin];
  }, true);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(s * (larguraOrelha() + 0.0055), CY + 0.0015, -0.0105), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.14, -s * 0.36, 0)), new THREE.Vector3(s, 1, 1))); if (s < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } } return g;
}

// linha do cabelo: altura (em y unitário) a partir da qual há cabelo, conforme o ângulo ao redor da cabeça
export const line = (x, z, front, side, back) => { const f = z / (Math.hypot(x, z) || 1); return f > 0 ? lerp(side, front + 0.045, smooth((f + 0.02) / 0.62)) + 0.045 * gs(f - 0.8, 0.09) + 0.012 * Math.pow(f, 6) : lerp(side, back, smooth(-f * 1.2)); };
const LINE = { short: [0.52, 0.06, -0.55], buzz: [0.53, 0.05, -0.5], afro: [0.45, -0.1, -0.5], mohawk: [0.53, 0.08, -0.5], dreads: [0.5, 0, -0.55], long: [0.5, -0.3, -0.9], pony: [0.52, 0.05, -0.55], bun: [0.52, 0.05, -0.55], triangle: [0.53, 0.05, -0.5], cachos: [0.5, 0.05, -0.5], trancas: [0.52, 0.04, -0.58], anos70: [0.44, -0.2, -0.8], solto: [0.5, -0.3, -0.9] };
// contorno da barba: positivo dentro dela, em metros
const beardEdge = (P, z) => { const ax = Math.abs(P.x), Y = P.y, mouth = (Math.hypot(P.x / 0.0265, (Y + 0.0487) / 0.0118) - 1) * 0.011; return Math.min(lerp(-0.031, -0.004, smooth((ax - 0.04) / 0.036)) - Y, z > 0 ? mouth : 1, (z + 0.16) * 0.09, ax < 0.03 && Y > -0.05 ? -0.0335 - Y + 0.0015 : 1); };
const goatEdge = (P, z, mu) => { const ax = Math.abs(P.x), Y = P.y, m = Math.min(0.0046 - 0.0022 * smooth((ax - 0.012) / 0.016) - Math.abs(Y + 0.0358 + ax * 0.13), 0.0305 - ax), c = Math.min(-0.0615 - Y, 0.0265 - ax, Y + 0.112), s = Math.min(0.0032 - Math.abs(ax - 0.0278), -0.036 - Y, Y + 0.075); return z < 0.2 ? -1 : mu ? m : Math.max(m, c, s); };
export function hairCap(lod, color, skin, { front = 0.5, side = 0.02, back = -0.62, top = 0.012, sides = 0.005, fade = 0, grain = 0.0012, freq = 60, blend = 0, wave = 0, tie }) {
  const H = rgb(color), S = rgb(skin);
  return sculpt(lod, (x, y, z, P) => {
    facePt(x, y, z, P); const l = line(x, z, front, side, back), m = smooth((y - l + 0.05) / 0.14), t = smooth((y - 0.25) / 0.5) * smooth((y - l) / 0.6), an = Math.atan2(x, z), pole = smooth(Math.hypot(x, z) / 0.6);
    let n = (Math.sin(an * freq + y * 9) * 0.6 + Math.sin(an * freq * 0.43 + y * 31) * 0.4) * pole + (1 - pole) * Math.sin(x * 60) * 0.6;
    if (tie) { const u = Math.atan2(x, y * tie[2] - z * tie[1]); n = (Math.sin(u * freq) * 0.6 + Math.sin(u * freq * 0.43 + 1) * 0.4) * smooth((1 - y * tie[1] - z * tie[2]) / 0.12); }
    const k = -0.0045 + m * (0.0045 + lerp(sides, top, t) + grain * n * (0.12 + t) * smooth((m - 0.5) * 2) + wave * Math.sin(an * 7 + y * 12) * t * pole);
    const L = Math.hypot(x, y, z) || 1; P.x += x / L * k; P.y += y / L * k; P.z += z / L * k; P.y += CY;
    const f = fade * (1 - smooth((y - 0.02) / 0.42)), c = mx(tinge(H, 0.3, 3, x, y, z), S, clamp(f * 0.75 + blend)); const s = 0.82 + 0.22 * n * 0.5 + 0.12 * t; return [c[0] * s, c[1] * s, c[2] * s, f > 0 || blend ? ROUGH.hair + 0.12 * f : 100 + (tie ? Math.atan2(x, y * tie[2] - z * tie[1]) : an) * freq * 0.05];
  }, true);
}

// Mechas que nascem no couro cabeludo, contornam a cabeça e caem com o peso.
// n: raízes; rad: raio; twist: torção dos dreads (0 = mecha lisa); drop: até onde caem; face: ângulo em que saem de perto do rosto
export function locks(lod, color, L, { n, rad, twist = 0, drop, face, spread = 0.008, flat = 1, maxY = 1, wave = 0.003, lift = 0.012, onde, cada, tranca }) {
  const P = [], C = [], I = [], V = [], base = rgb(color).map((c, i) => c + [0.03, 0.022, 0.018][i] * (1 - smooth(lum(color) / 0.35))), seg = lod ? 5 : twist ? 8 : 7, m1 = lod ? 5 : 9, m2 = lod ? 4 : tranca ? 24 : twist ? 15 : 9, M = m1 + m2, v = new THREE.Vector3(), T = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const y0 = 1 - 1.55 * (i + 0.5) / n, a0 = ((i * 2.39996 + PI) % (2 * PI)) - PI, q0 = Math.sqrt(Math.max(0, 1 - y0 * y0)), edge = line(Math.sin(a0) * q0, Math.cos(a0) * q0, ...L); if (y0 < edge + 0.05 || y0 > maxY || (onde && !onde(Math.sin(a0) * q0, y0, Math.cos(a0) * q0))) continue;
    const sd = (a0 + (Math.abs(a0) < 0.5 && y0 > 0.6 ? (rnd(i, 9) - 0.5) * 0.9 : 0)) < 0 ? -1 : 1, b = Math.abs(a0) / PI, aE = sd * (lerp(face, PI * 0.98, Math.pow(b, 0.85)) + (rnd(i, 1) - 0.5) * 0.16), yE = Math.min(y0 - 0.12, -0.02 - 0.1 * rnd(i, 2)), high = smooth((y0 + 0.1) / 1.0), R = rad * (0.86 + 0.3 * rnd(i, 3)), back = smooth((Math.abs(aE) - 1.5) / 1.2), end = drop - 0.045 * back * (1 - 0.4 * high) + 0.03 * (rnd(i, 4) - 0.5), pts = [];
    for (let k = 0; k <= m1; k++) { // sobre a cabeça: camadas de cima passam por fora das de baixo
      const t = k / m1, a = lerp(a0, aE, smooth(t * 1.15)), y = lerp(y0, yE, Math.pow(t, 1.25)), q = Math.sqrt(Math.max(0, 1 - y * y)); facePt(Math.sin(a) * q, y, Math.cos(a) * q, v); const l = Math.hypot(v.x, v.y, v.z), o = -0.002 + (R * 0.8 + 0.002 + lift * high * smooth(t * 1.4)) * smooth(t * 5 + 0.25) + lift * 0.6 * Math.sin(Math.min(1, t * 1.6) * PI) * high * rnd(i, 5); pts.push([v.x * (1 + o / l), v.y * (1 + o / l) + CY, v.z * (1 + o / l)]);
    }
    const e = pts[m1], sx = Math.sin(aE), cx = Math.cos(aE), ph = rnd(i, 6) * 6.3, len = Math.max(0.03, e[1] - end), sw = spread * (0.5 + rnd(i, 7));
    for (let k = 1; k <= m2; k++) { const t = k / m2, o = sw * Math.sin(t * PI * 0.62) + back * 0.012 * t; pts.push([e[0] + sx * o + cx * wave * Math.sin(t * 5 + ph) * t, e[1] - len * t, e[2] + cx * o - sx * wave * Math.sin(t * 4.2 + ph) * t]); }
    cada?.(pts, R, i); const vb = P.length / 3, tone = 0.8 + 0.34 * rnd(i, 8), dim = lerp(0.72, 1, high), rx = Math.sin(a0) * q0, rz = Math.cos(a0) * q0;
    for (let k = 0; k <= M; k++) {
      const c = pts[k], d = pts[Math.min(M, k + 1)], f = pts[Math.max(0, k - 1)], t = k / M; T.set(d[0] - f[0], d[1] - f[1], d[2] - f[2]).normalize(); W.set(c[0], (c[1] - CY) * 0.4, c[2] + 0.006); W.addScaledVector(T, -W.dot(T)).normalize(); U.crossVectors(T, W);
      const tip = (0.42 + 0.58 * smooth(t * 5)) * (twist ? 1 - 0.45 * smooth((t - 0.55) / 0.45) - (k === M ? 0.38 : 0) : Math.max(0.12, 1 - Math.pow(t, 3.2) * 0.9)), knot = tranca ? (k % 2 ? 1.1 : 0.84) : twist ? 1 + 0.07 * Math.sin(k * 2.1 + ph) : 1, bq = tinge(base, t, i, rx, y0, rz);
      for (let j = 0; j < seg; j++) { const g = j / seg * PI * 2, tw = twist ? Math.sin(g * 2 + k * twist + ph) : Math.sin(g * 3 + ph), rr = R * tip * knot * (1 + (twist ? 0.13 : 0.08) * tw), x = Math.cos(g) * rr * flat, z = Math.sin(g) * rr; P.push(c[0] + U.x * x + W.x * z, c[1] + U.y * x + W.y * z, c[2] + U.z * x + W.z * z); const sh = tone * dim * (1 + (twist ? 0.2 : 0.1) * tw) * lerp(0.5, 1, smooth(t * 6)) * lerp(1, 1.12, t) * (tranca ? (k % 2 ? 1.14 : 0.7) : 1); C.push(bq[0] * sh, bq[1] * Math.pow(sh, 1.18), bq[2] * Math.pow(sh, 1.45)); }
      if (k < M) for (let j = 0; j < seg; j++) { const a = vb + k * seg + j, b2 = vb + k * seg + (j + 1) % seg, t2 = [a, b2, a + seg, b2, b2 + seg, a + seg]; I.push(...t2); if (Math.sin((j + 0.5) / seg * PI * 2) > -0.4) V.push(...t2); }
    }
    for (const [o, rev] of [[vb, 1], [vb + M * seg, 0]]) for (let j = 1; j < seg - 1; j++) { const t = rev ? [o, o + j + 1, o + j] : [o, o + j, o + j + 1]; I.push(...t); V.push(...t); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(twist ? Array(P.length / 3).fill(0.82) : Array.from({ length: P.length / 3 }, (_, k) => 2.05 + 3 * (Math.floor(k / seg / (M + 1)) % 23) + 0.45 * (1 + Math.cos(k % seg / seg * PI * 2))), 1)); g.setIndex(I); g.computeVertexNormals(); g.setIndex(V); return g;   // o lado de dentro da mecha, virado para a cabeça, não é desenhado
}

let DETAIL = 1; export const setDetail = (k) => { DETAIL = k; }; // fração dos fios de cabelo, conforme a qualidade
// Olho: globo atrás de duas pálpebras que terminam numa curva de amêndoa. De perto a de cima é uma peça à parte, que gira em volta do olho e fecha
const OLHO = [0.0312, 0.0135, 0.0652], GLOBO = 0.0156;
const amendoa = (th, up) => { const t = clamp((th + 1.06) / 2.16), b = lerp(-0.13, 0.05, t); return up ? b + TR.o * Math.pow(Math.sin(PI * Math.pow(t, 0.82)), 0.75) : b - 0.25 * Math.pow(Math.sin(PI * Math.pow(t, 1.12)), 0.85); };
function pele(skin, s, ex, ey, ez, up, lod) {
  const S = rgb(skin), D = rgb(mix(skin, '#3a120a', 0.5)), M = rgb(mix(skin, '#2a0f08', 0.14)), C = rgb('#0d0706'), U = rgb(mix(skin, '#c9695c', 0.5)), nv = lod ? 3 : 7, fim = up ? 1.5 : -1.35;
  const g = grid(lod ? 8 : 20, nv, (u, v) => {
    const th = lerp(-1.32, 1.32, u), e = amendoa(th, up), k = Math.round(v * nv), t = lod ? v : k < 2 ? 0 : (k - 1) / (nv - 1), f = k ? lerp(e, fim, Math.pow(t, 1.25)) : e, bico = up ? smooth((th + 0.2) / 1.2) : 0, r = GLOBO + (k ? 0.0012 - (up ? 0.0005 : 0.0046) * t * t + (up && k === 1 ? 0.0003 + 0.0007 * bico : 0) : -0.0004), c = Math.cos(f);
    const cor = up ? (k < 2 ? C : mx(k === 2 && !lod ? D : M, S, smooth((t - 0.55) / 0.45))) : k < 2 && !lod ? mx(U, D, k ? 0.5 : 0) : mx(M, S, smooth(t / 0.3)), vinco = up ? 1 - 0.3 * gs(f - 0.98, 0.13) : 1;
    return [ex + s * Math.sin(th) * c * r, ey + Math.sin(f) * r, ez + Math.cos(th) * c * r, cor.map((q) => q * vinco), up && k < 2 ? 0.7 : ROUGH.skin];
  });
  if ((s < 0) === up) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; } g.computeVertexNormals(); } return g;
}
export const LID = [0, CY + OLHO[1], OLHO[2]];
export function lidGeo(L, cheia) { // cheia: a pele que cobre os cantos do olho, só com ele fechado
  traco(L); const ac = lista(L.acc); if (ac.includes('lucha') || ac.includes('cego')) return null; const lid = mix(L.skinC, '#2a0f08', 0.16);
  return mergeGeometries([-1, 1].flatMap((s) => (cheia ? [part(ball(GLOBO + 0.0009, 18, 14), lid, s * OLHO[0], 0, 0)] : [pele(L.skinC, s, s * OLHO[0], 0, 0, true, 0)])).map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'aR'].includes(k)) g.deleteAttribute(k); return g; }));
}
export function headGeo(L, lod = 0) {
  traco(L); FC = FACES[L.face] || FACES.oval; NS = NOSES[L.nose] || NOSES.medio; LP = LIPS[L.mouth] || LIPS.medio; BR = BROWS[L.brow] || BROWS.normal;
  const G = [], skin = L.skinC, H = L.hairC, S = rgb(skin), li = lum(skin), dark = rgb(mix(skin, '#1a0703', 0.5)), lipC = rgb(mix(skin, li > 0.55 ? '#b8453f' : '#5a1c1a', li > 0.55 ? 0.5 : 0.6)), red = rgb(mix(skin, '#c2402a', 0.35)), vaoC = rgb(mix(skin, '#4a1408', 0.42)), claroC = rgb(mix(skin, '#ffe3c4', 0.4)), ac = lista(L.acc), lucha = ac.includes('lucha'), touca = ac.includes('durag'), hr = lucha ? 'none' : touca && L.hair !== 'none' ? 'buzz' : (ac.includes('cap') || ac.includes('bucket')) && AMASSA.includes(L.hair) ? 'buzz' : L.hair, bd = L.beard, Hb = L.beardC || H, LN = LINE[hr] || LINHA[hr], dreadlock = /^(dreads|box|twists)/.test(hr) && hr !== 'boxeadora'; usaTinta(lucha ? {} : L);
  const rootC = mix(H, '#24130a', 0.55), hairC = rgb(dreadlock ? mix(rootC, skin, 0.25) : mix(H, skin, 0.12)), beardK = rgb(mix(Hb, skin, 0.12)), browC = rgb(L.browC || (hr === 'none' ? '#241610' : mix(H, '#0d0705', lum(H) > li ? 0.62 : 0.25))), stub = rgb(mix(skin, '#1b120d', 0.42)), A = lod ? 0.7 : 1, sg = (n) => Math.max(5, Math.round(n * A));
  G.push(sculpt(lod, (x, y, z, P) => {
    facePt(x, y, z, P); const ax = Math.abs(P.x), Y = P.y, B = Y - sorri(ax), fr = smooth(z / 0.3); let c = S.slice();
    if (fr) {
      c = mx(c, red, 0.34 * fr * (gs(ax - 0.046, 0.02) * gs(Y + 0.014, 0.018) + 0.8 * gs(P.x, 0.012) * gs(Y + 0.016, 0.011)));
      c = mx(c, dark, fr * clamp(0.3 * gs(ax - 0.0315, 0.017) * gs(Y - 0.0185, 0.011) + 0.7 * gs(ax - 0.0078 * NS.s, 0.0034) * gs(Y + 0.0288 - NS.up * 0.7, 0.0024) + 0.3 * gs(ax - 0.0185, 0.003) * gs(Y + 0.019, 0.008) + 0.25 * gs(P.x, 0.02) * gs(Y + 0.066, 0.006)));
      // volume: vão do olho, têmpora, vão da bochecha, lados do nariz e embaixo do lábio escurecem; testa, dorso do nariz, maçã do rosto e queixo clareiam
      c = mx(c, vaoC, fr * clamp(0.34 * gs(ax - 0.0165, 0.006) * gs(Y - 0.0165, 0.01) + 0.12 * gs(ax - 0.066, 0.013) * gs(Y - 0.034, 0.02) + 0.2 * TR.v * gs(ax - 0.0555 + (Y + 0.036) * 0.35, 0.0105) * gs(Y + 0.036, 0.021) + 0.26 * gs(ax - 0.0125, 0.0045) * gs(Y + 0.004, 0.014) + 0.36 * gs(ax, 0.014) * gs(Y + 0.0605, 0.0042) + 0.3 * smooth((-Y - 0.07) / 0.03) * smooth((ax - 0.012) / 0.03)));
      c = mx(c, claroC, fr * clamp(0.2 * gs(ax, 0.026) * gs(Y - 0.056, 0.017) + 0.26 * gs(ax, 0.0042) * gs(Y - 0.001, 0.018) + 0.24 * gs(ax - 0.043, 0.012) * gs(Y + 0.0045, 0.0075) + 0.18 * gs(ax, 0.012) * gs(Y + 0.076, 0.008)));
      const wide = 0.0235 * Math.sqrt(clamp(1 - Math.pow((B + 0.0485) / (0.0115 * LP[1]), 2))), lp = smooth((wide - ax) / 0.004) * fr; c = mx(c, lipC, lp * 0.9);
      c = mx(c, rgb('#1a0705'), 0.95 * gs(B + 0.0482, 0.0015) * smooth((0.0235 - ax) / 0.005) * fr);
      if (!lucha) c = pintaPele(L, c, P, fr); if (!lucha) c = mx(c, browC, (lod ? 0.94 : 0.72) * brow(ax, Y) * fr);
      if (bd === 'none' && li < 0.8) c = mx(c, stub, 0.13 * fr * smooth((-0.03 - Y) / 0.02) * (1 - lp));
    }
    c = mx(c, dark, 0.45 * smooth((-Y - 0.088) / 0.03));
    if (LN) { const e = y - line(x, z, ...LN), k = raspado(hr, y, z) ?? { triangle: 0.42, mohawk: 0.42, trancas: 0.34, trancasZ: 0.3, trancasP: 0.34, buzz: 0.74, short: lerp(0.3, 0.88, smooth((y + 0.05) / 0.42)) }[hr] ?? 0.8; c = mx(c, tinge(hairC, hr === 'buzz' ? 0.95 : 0.02, 7, x, y, z), k * smooth((e + 0.06) / 0.17)); }   // raiz do cabelo e da barba na pele
    if (hr === 'calvo') c = mx(c, hairC, 0.78 * smooth((y - line(x, z, 0.95, 0.06, -0.5) + 0.05) / 0.12) * smooth(((z < 0 ? 0.62 : 0.5) - y) / 0.2));   // só o rapado dos lados e da nuca
    if (bd === 'goatee' || bd === 'mustache') c = mx(c, beardK, 0.8 * smooth((goatEdge(P, z, bd === 'mustache') + 0.002) / 0.003));
    if (bd === 'full') c = mx(c, beardK, 0.72 * smooth((beardEdge(P, z) + 0.0035) / 0.005)); P.y += CY; return [...c, fr && gs(P.x, 0.02) * gs(Y + 0.0545, 0.006) > 0.5 ? ROUGH.lip : ROUGH.skin - 0.08 * gs(P.x, 0.03) * fr];
  }));
  const ez = OLHO[2], iris = rgb(L.eye ? L.eye : li > 0.72 ? '#5b7d8f' : li > 0.5 ? '#5a3a1e' : '#2c180c');
  for (const s of [-1, 1]) {
    const ex = s * OLHO[0], ey = CY + OLHO[1];
    if (!ac.includes('cego')) {
      // globo inteiro numa peça: pupila, íris com a borda escura e raios, e o branco, que escurece perto das pálpebras. Anéis a partir do centro do olhar
      const RA = lod ? [0, 0.18, 0.42, 0.49, 0.9, 1.5] : [0, 0.09, 0.175, 0.195, 0.27, 0.35, 0.42, 0.455, 0.49, 0.62, 0.85, 1.15, 1.5], n = lod ? 10 : 28, br = rgb('#e9e2d8'), sb = rgb('#a8897c');
      G.push(grid(n, RA.length - 1, (u, v) => { const k = Math.round(v * (RA.length - 1)), a = RA[k], w = u * PI * 2, x = Math.sin(a) * Math.cos(w), y = Math.sin(a) * Math.sin(w), z = Math.cos(a), R = GLOBO + 0.0005 * (1 - smooth((a - 0.32) / 0.25)); let c;
        if (a < 0.185) c = [0.004, 0.003, 0.003]; else if (a < 0.47) { const q = (a - 0.18) / 0.275, m = lerp(0.8, 1.75, gs(q - 0.35, 0.42)) * (0.86 + 0.14 * Math.sin(w * 9 + s)) * (1 - 0.72 * smooth((q - 0.72) / 0.3)) * lerp(1.25, 0.62, smooth((y + 0.2) / 0.5)); c = iris.map((q2) => q2 * m); } else c = mx(br, sb, clamp(0.62 * smooth((y - 0.1) / 0.3) + 0.3 * smooth((Math.abs(x) - 0.5) / 0.45) + 0.22 * smooth((-y - 0.18) / 0.25)));
        return [ex + x * R, ey + y * R, ez + z * R, c, 0.16]; }, true));
      if (!lod) G.push(part(ball(0.0016, 7, 5), '#ffffff', ex + 0.0032, ey + 0.0038, ez + 0.0149, 1, 1, 0.4, 0, 0, 0, ROUGH.eye));
      if (!lucha) { G.push(pele(skin, s, ex, ey, ez, false, lod)); if (lod) G.push(pele(skin, s, ex, ey, ez, true, lod)); }
    }
    // orelha: concha, borda e lóbulo (o cabelo longo e o black cobrem)
    if (hr === 'long' || hr === 'afro' || lucha) continue;
    G.push(earGeo(s, skin, lod));
    const br = lista(L.ear); if (br.length && !lod) { const ex2 = s * (larguraOrelha() + 0.0105), ey2 = CY - 0.0262; if (br.includes('argola')) { const q = part(new THREE.TorusGeometry(0.0088, 0.0013, 7, 22), '#f2b632', ex2 + s * 0.001, ey2 - 0.0075, -0.0095, 1, 1, 1, 0, PI / 2 - s * 0.25, 0, 0.2); G.push(q); }
      if (br.includes('diamante')) { const [dy, dz] = br.length > 1 ? [0.0125, -0.0085] : [0, 0]; G.push(part(new THREE.IcosahedronGeometry(0.0062, 0), '#eaf8ff', ex2 + s * 0.0026, ey2 + dy, -0.0085 + dz, 1, 1, 1, 0.4, 0.3, 0, 0.03), part(new THREE.TorusGeometry(0.0058, 0.0011, 6, 18), '#f2b632', ex2 + s * 0.0006, ey2 + dy, -0.0085 + dz, 1, 1, 1, 0, PI / 2, 0, 0.16)); }
      if (br.includes('brilhante')) { const [dy, dz] = br.length > 1 ? [0.011, -0.0075] : [0, 0]; /* com a argola, vai no segundo furo */ G.push(part(new THREE.IcosahedronGeometry(0.0036, 1), '#f4fbff', ex2 + s * 0.001, ey2 + dy, -0.0085 + dz, 1, 1, 1, 0, 0, 0, 0.06), part(new THREE.TorusGeometry(0.0034, 0.0008, 5, 14), '#c9ced6', ex2 + s * 0.0004, ey2 + dy, -0.0085 + dz, 1, 1, 1, 0, PI / 2, 0, 0.2)); } }
  }
  if (!lod && !lucha) { usaTinta({}); G.push(fur(2600, '#' + new THREE.Color().setRGB(...browC).getHexString(), (x, y, z, i, P) => { const ax = Math.abs(P.x); if (z < 0.3 || brow(ax, P.y) < 0.3 + 0.4 * rnd(i, 61)) return null; const u = clamp((ax - 0.012) / 0.037); return { len: 0.0072 - 0.002 * u, h: 0.0009, off: 0.0011, c: [Math.sign(x) * lerp(0.55, 1, smooth(u * 2.5)), lerp(0.85, -0.3, smooth(u * 1.15)), 0], rad: 0.0008 }; }, { steps: 2, flat: 1.5, y0: 0.2, y1: 0.42, rand: true, vary: 0.35 })); usaTinta(L); }   // fio a fio, para cima perto do nariz e deitados para fora
  const K = L.far ? Math.min(DETAIL, 0.35) : DETAIL, bucket = ac.includes('bucket'), under = ac.includes('cap') || bucket || touca, band = ac.includes('band'), rara = ac.includes('coroaR'), crown = rara || ac.includes('crown'), N = (n) => Math.round(n * (lod ? 0.13 : K)), RL = lod ? 2.3 : Math.pow(K, -0.45);
  const cap = (o) => G.push(hairCap(lod, H, skin, { front: LN[0], side: LN[1], back: LN[2], ...o, ...(under ? { top: Math.min(o.top, 0.003), sides: Math.min(o.sides, 0.003), grain: 0.0002, wave: 0 } : 0) })), sh = mix(H, '#000000', 0.2);
  // onde o acessório cobre, não nasce fio (y na esfera unitária)
  const free = (y, z) => !(under && y > 0.29 + 0.045 * z) && !(band && (hr === 'afro' ? y < 0.53 && y > 0.27 : y < 0.6 && y > 0.18)) && !(crown && y > 0.5);
  if (hr === 'short') {
    cap({ front: 0.52, side: 0.34, back: 0.16, top: 0.012, sides: 0.0035, grain: 0.0012, freq: 44, wave: 0.0012 });
    G.push(fur(N(3000), H, (x, y, z, i) => { const e = y - line(x, z, 0.5, 0.3, 0.1); if (e < 0 || !free(y, z)) return null; const k = smooth(e / 0.3), fr = smooth((z - 0.45) / 0.3) * smooth((0.86 - y) / 0.2); return { len: lerp(0.006, 0.027, k) * (0.8 + 0.4 * rnd(i, 31)) * (1 - 0.3 * fr), h: lerp(0.0008, 0.0045, k) + 0.012 * fr * k, off: lerp(0.0005, 0.0112, k), c: [0.3 * x + 0.3 * k + 0.22 * Math.sin(x * 9 + z * 7) + (rnd(i, 32) - 0.5) * 0.22, -0.7 * (1 - k), lerp(1, 0.55, fr)], rad: lerp(0.0011, 0.0019, k) * RL }; }, { steps: lod ? 2 : 3, seg: 3, flat: 2, vary: 0.4 }));
  }
  if (hr === 'afro') { // volume redondo que afina na linha do cabelo, coberto de cachinhos
    const vol = (x, y, z) => { const e = y - line(x, z, ...LINE.afro); return 0.05 * Math.sqrt(smooth(e / 0.42)) * (1 + 0.16 * smooth(y / 0.9)) * (crown ? 0.35 : 1); }, B0 = lift3(H);
    G.push(sculpt(lod, (x, y, z, P) => { facePt(x, y, z, P); const B = tinge(B0, 0.45, 3, x, y, z), e = y - line(x, z, ...LINE.afro), v = vol(x, y, z), k = e < -0.06 ? -0.006 : v * 0.93 - 0.002 + 0.0022 * Math.sin(x * 31 + y * 9) * Math.sin(y * 27 + z * 11) * smooth(v / 0.03), l = Math.hypot(P.x, P.y, P.z); P.multiplyScalar(1 + k / l); P.y += CY; return [B[0] * 0.55, B[1] * 0.55, B[2] * 0.55, 0.95]; }, true));
    G.push(fur(N(2500), H, (x, y, z, i) => { const e = y - line(x, z, ...LINE.afro); if (e < 0.015 || !free(y, z)) return null; const v = vol(x, y, z); return { len: 0.004, h: 0.0085, off: v * 0.95 - 0.002, c: [rnd(i, 33) - 0.5, rnd(i, 34) - 0.5, rnd(i, 35) - 0.5], curl: 0.0036 * RL, rad: 0.0022 * RL }; }, { steps: lod ? 3 : 4, seg: 3, flat: 1, rough: 0.95, vary: 0.7 }));
  }
  if (hr === 'cachos') { // cachos soltos em cima, laterais baixas
    const vol = (x, y, z) => { const e = y - line(x, z, ...LINE.cachos); return (0.006 * smooth(e / 0.2) + 0.03 * smooth((y - 0.3) / 0.4) * smooth(e / 0.3)) * (crown ? 0.4 : 1); }, B0 = lift3(H);
    G.push(sculpt(lod, (x, y, z, P) => { facePt(x, y, z, P); const B = tinge(B0, 0.45, 3, x, y, z), e = y - line(x, z, ...LINE.cachos), v = vol(x, y, z), k = e < 0 ? -0.006 : v * 0.85 - 0.002 + 0.003 * Math.sin(x * 23 + y * 11) * Math.sin(y * 21 + z * 17) * smooth(v / 0.02), l = Math.hypot(P.x, P.y, P.z); P.multiplyScalar(1 + k / l); P.y += CY; return [B[0] * 0.6, B[1] * 0.6, B[2] * 0.6, 0.8]; }, true));
    G.push(fur(N(1500), H, (x, y, z, i) => { const e = y - line(x, z, ...LINE.cachos); if (e < 0.02 || !free(y, z)) return null; const v = vol(x, y, z), k = smooth((y - 0.25) / 0.4); return { len: lerp(0.004, 0.016, k), h: lerp(0.002, 0.01, k), off: v * 0.9 - 0.002, c: [x * 0.8 + (rnd(i, 33) - 0.5) * 0.8, -0.3, 0.5 + (rnd(i, 35) - 0.5) * 0.6], curl: lerp(0.0016, 0.0062, k) * Math.min(1.6, RL), rad: lerp(0.0016, 0.0027, k) * RL }; }, { steps: lod ? 3 : 7, seg: lod ? 3 : 4, flat: 1.2, rough: 0.55, vary: 0.6 }));
  }
  if (hr === 'mohawk') { // crista cheia, com pontas que abrem de leve
    const S = new Strands(), B = lift3(H), n = lod ? 16 : 58, w = lod ? 3 : 7, v = new THREE.Vector3();
    for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) { const t = i / (n - 1), id = i * 9 + j, a = lerp(-0.78, 1.75, t) + (rnd(id, 41) - 0.5) * 0.06, o = (j / (w - 1) - 0.5) * 2, x = o * 0.15, y = Math.cos(a), z = -Math.sin(a); if (crown && y > 0.45) continue; facePt(x, y * 0.985, z * 0.985, v); const L = (0.05 + 0.012 * rnd(id, 42)) * (0.42 + 0.58 * Math.sin(PI * clamp(0.13 + t * 0.8))) * (1 - 0.18 * o * o) * (band && y < 0.62 && z > 0 ? 0.3 : 1), l = Math.hypot(y, z), ny = y / l, nz = z / l, pts = []; for (let k = 0; k <= 4; k++) { const q = k / 4; pts.push([v.x * (1 - 0.35 * q) + o * 0.006 * q * q + (rnd(id, 43) - 0.5) * 0.006 * q, v.y + CY + ny * (L * q - 0.003), v.z + nz * (L * q - 0.003) - 0.012 * q * q * (1 - t)]); }
      const tone = 0.75 + 0.45 * rnd(id, 44); S.add(pts, (q) => 0.0056 * RL * (1 - 0.88 * Math.pow(q, 1.6)), (q) => tinge(B, q, id, x, y, z).map((c) => c * tone * lerp(0.6, 1.15, q)), { seg: 4, flat: 1.3, ref: [1, 0, 0] }); }
    G.push(S.geo());
  }
  const capY = under ? 0.42 : 1, lift = under ? 0.003 : ac.includes('band') ? 0.006 : 0.012;
  // os cortes de cabelo.js recebem tudo o que precisam aqui
  const E = new Strands(), ctx = { lod, L, H, B: lift3(H), hr, G, E, N, RL, K, under, band, crown, free, capY, lift, cap, linha: LN, enf: lista(L.enf), enfC: rgb(L.enfC || '#e8b71c'),
    raizes: (de = 0, larg = 9) => G.push(sculpt(lod, (x, y, z, P) => { facePt(x, y, z, P); const e = Math.min(y - line(x, z, ...LN), de ? (y - de) * 0.6 : 9, (larg - Math.abs(x)) * 0.8), c = mx(rgb(rootC), S, 0.06), l = P.length(); P.multiplyScalar(1 + lerp(-0.0045, 0.0018, smooth((e + 0.02) / 0.1)) / l); P.y += CY; return [...c, 0.8]; }, true)) };
  if (CORTES[hr]) CORTES[hr](ctx); if (hr === 'trancas') nago(ctx); if (hr === 'buzz' && !lod && !touca && (L.tinta && L.tinta !== 'none' || L.risco && L.risco !== 'none')) rente(ctx, 0.74);
  if (hr === 'dreads') { G.push(hairCap(lod, rootC, skin, { front: LINE.dreads[0], side: LINE.dreads[1], back: LINE.dreads[2], top: 0.0025, sides: 0.0015, grain: 0.0004, blend: 0.04 })); G.push(locks(lod, H, LINE.dreads, { n: lod ? 66 : 225, rad: lod ? 0.0118 : 0.0079, twist: 1.15, drop: 0.012, face: 1.22, maxY: capY, lift, cada: (p, R, i) => enfeita(ctx, p, R, i) })); }
  if (hr === 'long') { cap({ top: 0.007, sides: 0.004, grain: 0.0008, freq: 40 }); G.push(locks(lod, H, LINE.long, { n: lod ? 70 : 210, rad: lod ? 0.0165 : 0.0112, drop: 0.0, face: 1.3, flat: 1.5, spread: 0.006, wave: 0.005, maxY: capY, lift: lift * 0.7 })); }
  if (hr === 'anos70') { cap({ top: 0.016, sides: 0.008, grain: 0.001, freq: 40, wave: 0.002 }); G.push(locks(lod, H, LINE.anos70, { n: lod ? 80 : 260, rad: lod ? 0.0135 : 0.0088, drop: 0.075, face: 1.12, flat: 1.5, spread: 0.014, wave: 0.009, maxY: capY, lift: lift * 1.5 })); }
  if (hr === 'solto') { cap({ top: 0.007, sides: 0.004, grain: 0.0008, freq: 40 }); G.push(locks(lod, H, LINE.solto, { n: lod ? 80 : 270, rad: lod ? 0.012 : 0.0068, twist: 0, drop: 0.0, face: 1.35, flat: 1.2, spread: 0.022, wave: 0.014, maxY: capY, lift: lift * 0.8 })); }
  if (hr === 'pony' || hr === 'bun') { // preso para trás: fios convergem para o elástico
    const low = under || band || crown || hr === 'pony', ty = low ? 0.2 : 0.66, tz = -Math.sqrt(1 - ty * ty), v = new THREE.Vector3(), S = new Strands(), B = lift3(H), col = (tone, i = 0, x = 0) => (q, k) => tinge(B, q, i, x, 0.3, -0.6).map((c) => c * tone * (0.86 + 0.2 * k)); if (!lod && LN) G.push(fur(1500, H, (x, y, z, i) => { const e = y - line(x, z, ...LN) + 0.012 * rnd(i, 71); return z < -0.2 || e < -0.012 || e > 0.09 || !((x, y, z) => raspado(hr, y, z) == null)(x, y, z) ? null : { len: 0.013, h: 0.0012, off: 0.0007 + 0.0035 * smooth(e / 0.06), c: [x * 0.4, y * tz < 0 ? ty : 0, -1], rad: 0.0009 }; }, { steps: 2, flat: 1.6, y0: -0.2, y1: 0.75, rand: true, vary: 0.4 }));   // penugem na linha da testa: sem ela o cabelo preso parece touca
    cap({ top: 0.008, sides: 0.0028, grain: 0.0014, freq: 34, tie: [0, ty, tz] });
    facePt(0, ty, tz, v); const o = [0, v.y + CY + ty * 0.012, v.z + tz * 0.012], el = rgb(lum(H) > 0.5 ? '#1c2f8f' : '#e8b71c');
    { const pts = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * PI * 2; pts.push([Math.cos(a) * 0.0165, o[1] + Math.sin(a) * 0.0165 * -tz, o[2] + Math.sin(a) * 0.0165 * ty]); } S.add(pts, () => 0.0052, () => el, { seg: 7, rough: ROUGH.cloth, ref: [0, ty, tz] }); }
    if (hr === 'pony') for (let i = 0; i < (lod ? 9 : 30); i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / (lod ? 9 : 30)), len = 0.2 + 0.035 * rnd(i, 51) - 0.03 * q, pts = [], f = lod ? 1.7 : 1; for (let k = 0; k <= 12; k++) { const t = k / 12, bulge = 0.011 + 0.017 * Math.sin(PI * Math.min(1, t * 0.86 + 0.06)) - 0.012 * t * t; pts.push([Math.cos(a) * q * bulge * 1.15 + 0.004 * Math.sin(t * 5 + 1), o[1] + 0.02 * Math.sin(t * 2.6) * (1 - t) + Math.sin(a) * q * bulge * (1 - t) - len * Math.pow(t, 1.5), o[2] - 0.052 * Math.sin(Math.min(1, t * 1.9) * PI / 2) + 0.012 * t * t + Math.sin(a) * q * bulge * t]); } S.add(pts, (t) => 0.0064 * f * (0.8 + 0.4 * Math.sin(t * PI)) * (1 - 0.86 * Math.pow(t, 3)), col(0.78 + 0.4 * rnd(i, 52), i, Math.cos(a) * q), { seg: 6, flat: 1.25, ref: [0.2, 0, -1] }); }
    else { // coque enrolado: uma trança de mechas em espiral, do contorno ao centro
      const ax = new THREE.Vector3(0, ty, tz), e2 = new THREE.Vector3(0, -tz, ty), C = [0, o[1] + ty * 0.006, o[2] + tz * 0.006]; G.push(part(ball(0.0275, 16, 12), sh, C[0], C[1] + ax.y * 0.008, C[2] + ax.z * 0.008, 1, 1, 1, 0, 0, 0, ROUGH.hair));
      for (let i = 0; i < 3; i++) { const pts = [], m = lod ? 26 : 60; for (let k = 0; k <= m; k++) { const t = k / m, a = t * PI * 2 * 1.75 + i * PI * 2 / 3, el2 = lerp(-0.25, 1.38, t), R = 0.0315 * Math.cos(el2), h = 0.008 + 0.0285 * Math.sin(el2); pts.push([Math.cos(a) * R, C[1] + e2.y * Math.sin(a) * R + ax.y * h, C[2] + e2.z * Math.sin(a) * R + ax.z * h]); } S.add(pts, (t) => 0.0088 * (0.55 + 0.45 * smooth(t * 8)) * (1 - 0.55 * Math.pow(t, 3)), (t, k) => col(0.82 + 0.16 * i, i)(t, k), { seg: lod ? 5 : 8, ref: [ax.x, ax.y, ax.z] }); }
    }
    G.push(S.geo());
  }
  if (hr === 'triangle') { // topete em triângulo só na frente, resto raspado
    const e3 = (x, y, z) => Math.min((z - 0.05) * 0.1, (y - 0.47) * 0.12, (0.1 + (z - 0.05) * 0.62 - Math.abs(x)) * 0.09);
    G.push(sculpt(lod, (x, y, z, P) => { facePt(x, y, z, P); P.multiplyScalar(1 + lerp(-0.012, 0.004, smooth((e3(x, y, z) + 0.002) / 0.006)) * 10); P.y += CY; const c = rgb(sh); return [...c, ROUGH.hair + 0.1]; }, true));
    G.push(fur(N(2600), H, (x, y, z, i) => e3(x, y, z) < 0.0006 || !free(y, z) ? null : { len: 0.0085, h: 0.002, off: 0.0045, c: [x * 0.4 + (rnd(i, 36) - 0.5) * 0.15, 0, 1], rad: 0.0017 * RL }, { y0: 1, y1: 0.4, steps: 2, seg: 3 }));
  }
  if (E.p.length) G.push(E.geo()); if (LN && /^(buzz|short)$|^(degrade|flat|topete|cachosD|twists|dreadsD|dreadsM|mullet)$/.test(hr) && !touca) navalha(ctx); semTinta(); if (!lucha) G.push(...marcas(L, lod), ...sobrancelha(L, lod));
  if (bd === 'full') { const B = rgb(Hb); G.push(sculpt(lod, (x, y, z, P) => { facePt(x, y, z, P); const e = beardEdge(P, z), n = Math.sin(x * 160 + y * 40) * Math.sin(y * 130), k = lerp(-0.005, 0.0042 + 0.0045 * smooth((-P.y - 0.05) / 0.05) + 0.0009 * n, smooth((e + 0.003) / 0.008)); P.x += x * k; P.y += y * k + CY; P.z += z * k; const s = 0.85 + 0.2 * n; return [B[0] * s, B[1] * s, B[2] * s, ROUGH.hair + 0.15]; })); }
  if (bd === 'goatee' || bd === 'mustache') { const B = rgb(Hb); G.push(sculpt(lod, (x, y, z, P) => { facePt(x, y, z, P); const k = lerp(-0.006, 0.0036, smooth((goatEdge(P, z, bd === 'mustache') + 0.0015) / 0.0045)); P.x += x * k; P.y += y * k + CY; P.z += z * k; const s = 0.9 + 0.2 * Math.sin(x * 210); return [B[0] * s, B[1] * s, B[2] * s, ROUGH.hair + 0.1]; })); }
  if (bd === 'full') G.push(fur(N(4200), Hb, (x, y, z, i, P) => { const e = beardEdge(P, z); if (e < 0.0012) return null; const k = smooth(e / 0.012), ch = smooth((-P.y - 0.06) / 0.04); return { len: lerp(0.005, 0.0105, k), h: lerp(0.001, 0.003, k), off: lerp(-0.001, 0.0045 + 0.004 * ch, k), c: [x * 0.25 + (rnd(i, 37) - 0.5) * 0.4, -1, 0.15], rad: 0.0016 * RL }; }, { rand: true, y0: 0.05, y1: -1, steps: 2, rough: 0.72, vary: 0.7 }));
  if (bd === 'goatee' || bd === 'mustache') G.push(fur(N(9000), Hb, (x, y, z, i, P) => { const e = goatEdge(P, z, bd === 'mustache'); if (e < 0.0001) return null; const up = P.y > -0.045; return { len: up ? 0.0095 : 0.0075, h: 0.0016, off: 0.0018, c: up ? [Math.sign(P.x) * 1.4, -0.8, 0] : [(rnd(i, 38) - 0.5) * 0.5, -1, 0.1], rad: 0.0013 * RL }; }, { rand: true, y0: -0.2, y1: -1, steps: 2, rough: 0.72, vary: 0.7 }));
  const tint = L.accC || '#ffffff', add = (rough, ...a) => { const q = part(...a); q.attributes.aR.array.fill(rough); G.push(q); };
  const T3 = rgb(tint).map((c) => Math.min(c, 0.72)), T4 = rgb(mix(tint, lum(tint) > 0.75 ? '#1c39bb' : '#ffffff', 0.8));
  if (band) { const th = { none: 0.001, short: 0.0095, buzz: 0.0025, afro: 0.043, mohawk: 0.0025, dreads: 0.021, long: 0.024, solto: 0.02, pony: 0.0095, bun: 0.0095, triangle: 0.0025 }[hr] ?? VOLUME[hr] ?? 0.01, solta = th < 0.0145 && hr !== 'franja'; G.push(ring((a) => (solta ? lerp(th, 0.001, smooth(Math.cos(a) / 0.55)) : th), 0.0046, 0.027, (a) => 0.43 - 0.05 * (1 - Math.cos(a)), (a, h) => (Math.abs(h) < 0.1 ? T4 : T3).map((c) => c * (0.94 + 0.06 * Math.sin(a * 90))), 0.95)); }
  if (ac.includes('tiara')) { const th = { none: 0.001, short: 0.0125, buzz: 0.003, afro: 0.05, mohawk: 0.003, dreads: 0.031, long: 0.03, solto: 0.027, box: 0.028, dreadsC: 0.036, dreadsG: 0.042, dreadsD: 0.034, dreadsM: 0.03, twists: 0.034, cachosD: 0.036, flat: 0.03, topete: 0.03, pony: 0.0095, bun: 0.0095, triangle: 0.003, cachos: 0.03 }[hr] ?? (VOLUME[hr] ?? 0.01) + 0.004; G.push(ring(th, 0.0022, 0.0085, (a) => 0.4 + 0.33 * Math.cos(a), () => T3, 0.8)); }
  const lupa = ac.includes('lupa'); if (lupa || ac.includes('glasses')) { // armação esportiva curva, lente degradê e hastes até as orelhas
    const S = new Strands(), fc = rgb(lupa ? '#c9a03a' : '#15171d'), zf = (x) => 0.1035 - 3.1 * x * x, out = (a, k = 1) => { const c = Math.cos(a), q = Math.sin(a), e = 2 / 2.9; return [0.0345 + Math.sign(c) * Math.pow(Math.abs(c), e) * 0.0262 * k * (q > 0 ? 1.03 : 0.94), CY + 0.0115 + Math.sign(q) * Math.pow(Math.abs(q), e) * 0.0178 * k + (c > 0 ? 0.0018 * c : 0)]; };
    for (const s of [-1, 1]) {
      const wx = FC.w; const pts = []; for (let k = 0; k <= 34; k++) { const [x, y] = out(k / 34 * PI * 2); pts.push([s * x, y, zf(x)]); } S.add(pts, () => 0.0026, () => fc, { seg: 6, rough: 0.22, ref: [0, 0, 1] });
      G.push(grid(28, 4, (u, w) => { const [x, y] = out(u * PI * 2, w), k = smooth((y - CY + 0.006) / 0.036), hl = 0.5 * gs((x - 0.034) * 0.8 + (y - CY - 0.012), 0.0035); return [s * x, y, zf(x) + 0.0012, lupa ? mx(mx(rgb('#ff8a1f'), rgb('#e0309a'), smooth(k * 2)), rgb('#2456e8'), smooth(k * 2 - 1)).map((q) => q * 0.85 + hl * 0.4) : mx(mx(rgb('#5f7f93'), rgb('#0a121c'), k), [0.75, 0.9, 1], hl * 0.45), 0.05]; }));
      const x0 = 0.0615; S.add([[s * x0, CY + 0.019, zf(x0)], [s * 0.0735 * wx, CY + 0.0195, 0.0815], [s * 0.0835 * wx, CY + 0.0198, 0.058], [s * 0.0885 * wx, CY + 0.02, 0.03], [s * 0.0905 * wx, CY + 0.0195, 0.006], [s * 0.0895 * wx, CY + 0.013, -0.02], [s * 0.0865 * wx, CY - 0.002, -0.031]], (t) => 0.0021, () => fc, { seg: 6, flat: 1.7, rough: 0.25, ref: [s, 0, 0.01] });
    }
    S.add([-1, -0.5, 0, 0.5, 1].map((t) => [t * 0.0095, CY + 0.0175 + 0.003 * (1 - t * t), 0.1045 + 0.0035 * (1 - t * t)]), () => 0.0024, () => fc, { seg: 6, rough: 0.22, ref: [0, 0, 1] }); G.push(S.geo());
  }
  if (ac.includes('mask') || lucha) G.push(sculpt(0, (x, y, z, P) => { // distância até a borda, em metros: a malha cruza a pele numa linha limpa
    facePt(x, y, z, P); const ax = Math.abs(P.x), Y = P.y, eye = z > 0 ? (Math.hypot((ax - 0.032) / 0.0205, (Y - 0.0135) / 0.0138) - 1) * 0.0138 : 1, mouth = z > 0 ? (Math.hypot(P.x / 0.0275, (Y + 0.049) / 0.0135) - 1) * 0.0135 : 1;
    const e = lucha ? Math.min(eye, mouth, (y + 0.93) * 0.1) : Math.min(eye, (z - 0.1) * 0.09, Y + 0.034 - 0.012 * gs(P.x, 0.016), 0.06 - Y), k = lerp(-0.007, 0.0046, smooth((e + 0.0022) / 0.0044)); P.x += x * k; P.y += y * k + CY; P.z += z * k;
    const c = rgb('#1b1e26'); if (!lucha) return [...mx(c, rgb('#3b4150'), smooth((0.003 - e) / 0.002)), 0.28];
    const wing = Math.min(ax - 0.03, 0.013 - Math.abs(Y - 0.012 - (ax - 0.03) * 0.62) - (ax - 0.03) * 0.2), crest = 0.0095 - ax * (1 + 6 * clamp(0.05 - Y)) - clamp(0.036 - Y) * 2, d = Math.max(0.0058 - Math.min(eye, mouth), z > 0 ? wing : -1, z > -0.6 ? crest : -1), rim = smooth((0.0022 - Math.min(eye, mouth)) / 0.0012);
    return [...mx(mx(T3, rgb(lum(tint) > 0.75 ? '#c8202b' : '#ffd21f'), smooth((d + 0.0008) / 0.0018)), rgb('#15171d'), rim * 0.85), 0.42]; }, lucha ? 2 : 0));
  if (ac.includes('mask')) { const th = { none: 0.001, short: 0.003, buzz: 0.002, mohawk: 0.002, triangle: 0.002, pony: 0.007, bun: 0.007, dreads: 0.021, long: 0.016, afro: 0.03 }[hr] ?? VOLUME[hr] ?? 0.004; G.push(ring((a) => lerp(th, -0.014, smooth((Math.cos(a) - 0.16) / 0.2)), 0.002, 0.0105, (a) => 0.23 - 0.05 * (1 - Math.cos(a)) + 0.12 * Math.pow(Math.abs(Math.sin(a)), 3), (a, h) => (Math.abs(h) < 0.3 ? rgb('#2a2e39') : rgb('#15171d')), 0.8)); }
  if (lucha) { const S = new Strands(), v = new THREE.Vector3(), at = (x, y, o = 0.006) => { facePt(x, y, -Math.sqrt(Math.max(0, 1 - x * x - y * y)), v); const l = v.length(); return [v.x * (1 + o / l), v.y * (1 + o / l) + CY, v.z * (1 + o / l)]; }, wh = rgb(lum(tint) > 0.75 ? '#c8202b' : '#ffffff'); for (let k = 0; k < 7; k++) { const y0 = 0.52 - k * 0.17, y1 = y0 - 0.17; for (const s of [-1, 1]) S.add([at(s * 0.13, y0, 0.0045), at(s * 0.07, lerp(y0, y1, 0.25)), at(0, (y0 + y1) / 2, s > 0 ? 0.0085 : 0.0062), at(-s * 0.07, lerp(y0, y1, 0.75)), at(-s * 0.13, y1, 0.0045)], () => 0.0018, () => wh, { seg: 5, flat: 1.5, rough: 0.8 }); } G.push(S.geo()); }
  if (bucket || touca) chapeus(ctx);
  if (under && !bucket && !touca) { // boné: gomos com costura, abertura atrás com regulagem, aba curva
    const edge = (z) => 0.36 + 0.045 * z, K = (x, y, z) => 0.0088 + 0.004 * smooth((y - 0.4) / 0.4) + 0.0085 * smooth((z - 0.15) / 0.5) * smooth((y - 0.3) / 0.25) * (1 - smooth((y - 0.72) / 0.26)), v = new THREE.Vector3(), at = (a, y, o = 0) => { const q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.sin(a) * q, z = Math.cos(a) * q; facePt(x, y, z, v); const l = v.length(), k = (K(x, y, z) + o) / l; return [v.x * (1 + k), v.y * (1 + k) + CY, v.z * (1 + k)]; }, dk = T3.map((c) => c * 0.62), S = new Strands();
    G.push(sculpt(0, (x, y, z, P) => { facePt(x, y, z, P); const hole = z < 0 ? (Math.hypot(P.x / 0.034, (P.y - 0.045) / 0.03) - 1) * 0.35 : 1, e = smooth(Math.min((y - edge(z)) / 0.05, hole / 0.05)), k = lerp(-0.012, K(x, y, z), e), l = P.length(); P.multiplyScalar(1 + k / l); P.y += CY; return [...T3, ROUGH.cloth]; }, true));
    for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2 + (k % 3 ? 0 : 0), lo = k === 3 ? 0.66 : edge(Math.cos(a)) + 0.03, pts = []; for (let j = 0; j <= 12; j++) pts.push(at(a, lerp(lo, 0.998, j / 12), 0.0004)); S.add(pts, () => 0.0011, () => dk, { seg: 4, flat: 1.4, rough: ROUGH.cloth }); if (k !== 0) { const c = at(a + PI / 6, 0.74, 0.0004); add(ROUGH.cloth, ball(0.0024, 6, 4), mix(tint, '#000000', 0.45), ...c); } }
    { const pts = []; for (let j = 0; j <= 60; j++) { const a = j / 60 * PI * 2; pts.push(at(a, edge(Math.cos(a)) + 0.035, Math.abs(a - PI) < 0.42 ? 0.0004 : 0)); } S.add(pts, (t) => 0.0034, () => T3.map((c) => c * 0.86), { seg: 6, flat: 1.6, rough: ROUGH.cloth }); }
    add(ROUGH.cloth, ball(0.0066, 10, 6), mix(tint, '#000000', 0.12), ...at(0, 1, 0.0006), 1, 0.6, 1); G.push(S.geo());
    const br = (u, w, o) => { const a = lerp(-1.3, 1.3, u), b = at(a, edge(Math.cos(a)) + 0.02), q = Math.pow(Math.max(0, Math.cos(a * 1.2)), 0.62), f = w * 0.072 * q; return [b[0] + Math.sin(a) * f * 0.55 - Math.sin(a) * 0.004, b[1] - 0.004 * w * q - 0.011 * Math.sin(a) ** 2 * (0.25 + w) + o, b[2] + f - 0.004]; }, bc = T3.map((c) => c * 0.9);
    G.push(grid(34, 8, (u, w) => [...br(u, w, 0.0018), [0.24, 0.42, 0.6, 0.78].some((q) => Math.abs(w - q) < 0.03) ? bc.map((c) => c * 0.82) : bc, ROUGH.cloth]), grid(34, 4, (u, w) => [...br(u, w, -0.0014), T3.map((c) => c * 0.5), ROUGH.cloth]), grid(34, 1, (u, w) => [...br(u, 1, w ? -0.0014 : 0.0018), bc, ROUGH.cloth]));
    const lc = at(0, 0.62, 0.001), lg = at(0, 0.68, 0.001), sl = Math.atan2(lc[2] - lg[2], lg[1] - lc[1]); G.push(grid(10, 3, (u, w) => { const a = u * PI * 2, st = Math.round(u * 10) % 2 ? 0.42 : 1, R = 0.0155 * w * st, x = Math.sin(a) * R, y = Math.cos(a) * R; return [x, lc[1] + y * Math.cos(sl), lc[2] - y * Math.sin(sl) - x * x * 5 + 0.0012, T4, 0.6]; }));
  }
  if (crown) { // coroa inteiriça com pontas, aros, pedras e veludo
    const up = hr === 'afro' ? 0.018 : 0, W = (dreadlock || hr === 'long' || hr === 'solto' ? 1.13 : 1.02) * Math.max(1, FC.w), yb = CY + 0.07 + up, gold = rgb(rara ? '#eaf0f8' : '#f0b429'), gd = rgb(rara ? '#8490a6' : '#a86f12'), aro = rgb(rara ? '#f6f9ff' : '#ffcf4a'), pk = 8, top = (a) => 0.027 + 0.037 * Math.pow(Math.abs(((a / (PI * 2) * pk) % 1) * 2 - 1), 1.7), pt = (a, h, o) => { const R = (0.0905 + 0.16 * h + o) * W; return [Math.sin(a) * R, yb + h, Math.cos(a) * R * 1.12 - 0.006]; }, S = new Strands(), rg = lod ? 48 : 128;
    for (const [o, f] of [[0.0014, 1], [-0.0014, 0.55]]) G.push(grid(rg, 6, (u, w) => { const a = u * PI * 2, h = w * top(a); return [...pt(a, h, o), mx(gold, gd, clamp((1 - f) + 0.55 * gs(h - 0.027, 0.0022))), 0.24]; }, true));
    const loop = (h, rad, c, o = 0.0012) => { const pts = []; for (let k = 0; k <= 64; k++) pts.push(pt(k / 64 * PI * 2, h, o)); S.add(pts, () => rad, () => c, { seg: 7, rough: 0.22 }); }; loop(0.0015, 0.0042, aro); loop(0.0265, 0.0021, aro); const edg = []; for (let k = 0; k <= 128; k++) { const a = k / 128 * PI * 2; edg.push(pt(a, top(a), 0)); } S.add(edg, () => 0.0017, () => rgb(rara ? '#ffffff' : '#ffd968'), { seg: 5, rough: rara ? 0.1 : 0.2 }); G.push(S.geo()); if (rara && !lod) for (let k = 0; k < 40; k++) { const a = k / 40 * PI * 2; add(0.05, new THREE.IcosahedronGeometry(0.0029, 0), '#e6f6ff', ...pt(a, 0.0015, 0.0052)); if (k % 5) add(0.05, new THREE.IcosahedronGeometry(0.0024, 0), '#e6f6ff', ...pt(a, top(a) - 0.005, 0.0018)); }
    for (let k = 0; k < pk; k++) { const a = k / pk * PI * 2, b = a + PI / pk, c = pt(a, 0.0145, 0.0022), d = pt(b, 0.0145, 0.002), e = pt(a, top(a) + 0.004, 0); add(0.1, new THREE.IcosahedronGeometry(0.0078, 1), rara ? (k % 2 ? '#0aa36b' : '#7a2be0') : k % 2 ? '#1558d6' : '#d3182b', ...c, 1, 1.15, 0.7, 0, a); add(0.25, new THREE.TorusGeometry(0.0082, 0.0014, 6, 18), rara ? '#f6f9ff' : '#ffd968', ...c, 1, 1.15, 1, 0, a); add(0.12, ball(0.004, 8, 6), '#fff6e2', ...d); add(0.12, ball(0.0052, 10, 8), '#fff6e2', ...e); }
    G.push(sculpt(lod, (x, y, z, P) => { const a = Math.atan2(x, z), q = Math.sqrt(x * x + z * z), h = Math.max(0, y); P.set(x * 0.0845 * W, yb + 0.006 + Math.pow(h, 0.8) * 0.06 - (y < 0 ? 0.004 : 0), z * 0.0945 * W - 0.006); const f = 1 + 0.035 * Math.sin(a * 16) * q; P.x *= f; P.z *= f; const c = 0.8 + 0.25 * Math.sin(a * 16) * q; return rara ? [0.1 * c, 0.02 * c, 0.3 * c, 0.9] : [0.36 * c, 0.012 * c, 0.03 * c, 0.9]; }, true));
  }
  if (ac.includes('aureola')) { const y = CY + 0.185 + (hr === 'afro' ? 0.055 : hr === 'mohawk' || hr === 'flat' || hr === 'dreadsM' || hr === 'topete' ? 0.03 : 0) + (crown ? 0.035 : 0), q = part(new THREE.TorusGeometry(0.076, 0.0062, 10, lod ? 24 : 56), '#ffe680', 0, y, -0.012, 1, 1, 1, PI / 2 - 0.16); q.attributes.aR.array.fill(0.3); q.attributes.color.array.forEach((c, i, A) => { A[i] = c * 2.1; }); G.push(q); }
  if (ac.includes('louros')) { // dois ramos de folhas que vêm da nuca e quase se encontram na testa
    const th = { none: 0.001, short: 0.0095, buzz: 0.0025, afro: 0.043, mohawk: 0.0025, dreads: 0.021, long: 0.024, solto: 0.02, pony: 0.0095, bun: 0.0095, triangle: 0.0025 }[hr] ?? VOLUME[hr] ?? 0.01, v = new THREE.Vector3(), at = (a, h) => { const q = Math.sqrt(1 - h * h); facePt(Math.sin(a) * q, h, Math.cos(a) * q, v); const l = v.length(); v.multiplyScalar(1 + (th + 0.004) / l); return [v.x, v.y + CY, v.z]; }, S = new Strands(), alt = (a) => 0.43 - 0.06 * (1 - Math.cos(a)), n = lod ? 7 : 13;
    for (const s of [-1, 1]) { const pts = []; for (let k = 0; k <= 30; k++) pts.push(at(s * lerp(0.2, PI, k / 30), alt(lerp(0.2, PI, k / 30)))); S.add(pts, () => 0.0018, () => rgb('#b5801a'), { seg: 5, rough: 0.3 });
      for (let k = 0; k < n; k++) for (const u of [-1, 1]) { const a = lerp(0.2, PI - 0.12, k / (n - 1)), c = at(s * a, alt(a) + u * 0.055 + 0.01); add(0.24, ball(1, 8, 6), (k + (u > 0)) % 2 ? '#f3b733' : '#ffd35c', ...c, 0.0034, 0.0066, 0.0165, 0, s * a + s * PI / 2 - s * 0.22, 0); const q = G[G.length - 1]; q.translate(-c[0], -c[1], -c[2]); q.applyMatrix4(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(Math.sin(s * a), 0, Math.cos(s * a)), s * u * 0.5)); q.translate(...c); } }
    G.push(S.geo());
  }
  const m = mergeGeometries(G.map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'aR'].includes(k)) g.deleteAttribute(k); return g; })); G.forEach((g) => g.dispose()); return m;
}

// ───── corpo e uniforme ─────
// Portes. ch: peito; ba: barriga; hp: quadril; arm, leg, nk: braço, perna e pescoço; dx: ombro mais para fora; bz: barriga para a frente
const BUILDS = { magro: { ch: 0.91, ba: 0.89, hp: 0.95, arm: 0.8, leg: 0.86, nk: 0.92, dx: -0.012, bz: 0 }, forte: { ch: 1.11, ba: 1.02, hp: 1.06, arm: 1.27, leg: 1.11, nk: 1.16, dx: 0.021, bz: 0 }, robusto: { ch: 1.1, ba: 1.27, hp: 1.15, arm: 1.2, leg: 1.14, nk: 1.15, dx: 0.017, bz: 0.028 } };
const fitOf = (look) => {
  const B = BUILDS[look?.build]; if (!B) return null; const K = [[0.9, B.hp], [1.08, B.ba], [1.2, lerp(B.ba, B.ch, 0.5)], [1.3, B.ch], [1.455, B.ch], [1.49, lerp(1, B.nk, 0.8)], [2, B.nk]];
  const tor = (y) => { if (y <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (y < K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth((y - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return B.nk; };
  return (r, axis) => {
    if (axis === 'z') return r; const q = r.slice(), n = r[5], y = r[1]; let k;
    if (/^(arm|fore|hand|ind|itip|mid|mtip|grip|tip|thumb)/.test(n) || (n === 'chest' && Math.abs(r[0]) > 0.1)) { const w = smooth((y - 0.9) / 0.13); k = lerp(1, B.arm, w); q[0] += Math.sign(r[0]) * B.dx * smooth((y - 0.93) / 0.25); }
    else if (/^(thigh|shin|foot)/.test(n) || (n === 'hips' && Math.abs(r[0]) > 0.05)) k = lerp(lerp(1, B.leg, smooth((y - 0.1) / 0.14)), Math.min(B.leg, B.hp - 0.02), smooth((y - 0.72) / 0.12)); // perto da barra da camisa, nunca mais largo que ela
    else { k = tor(y); q[2] += B.bz * gs(y - 1.07, 0.13); }
    q[3] *= k; q[4] *= k; return q;
  };
};
// Braço com a mão numa peça só, da manga até os nós dos dedos: a película da tatuagem usa a mesma forma.
// Anéis em repouso, com o polegar para a frente (+z) e a palma para o corpo. out: 1 no lado de fora
const PUNHO = 11, bracoR = (s) => { const g = s === 'L' ? 1 : -1, ax = g * 0.205, A = 'arm' + s, F = 'fore' + s, H = 'hand' + s, C = 'forec' + s; return [[ax, 1.31, 0, 0.049, 0.054, A], [ax, 1.27, 0.0005, 0.0475, 0.053, A], [ax, 1.225, 0.001, 0.0435, 0.049, A], [ax, 1.19, 0, 0.0398, 0.0438, A, 0.7, C], [ax, 1.155, -0.0005, 0.039, 0.041, C], [ax + g * 0.001, 1.12, 0, 0.0422, 0.0412, F, 0.7, C], [ax + g * 0.001, 1.085, 0.0005, 0.0422, 0.041, F], [ax, 1.04, 0.0005, 0.0395, 0.0398, F], [ax, 0.985, 0, 0.0325, 0.0345, F], [ax, 0.94, 0, 0.0268, 0.0308, F], [ax, 0.922, 0, 0.0247, 0.0297, F, 0.75, H], [ax, 0.905, 0, 0.0229, 0.0293, F, 0.4, H], [ax, 0.888, 0.001, 0.0221, 0.0318, H], [ax - g * 0.001, 0.866, 0.0025, 0.0204, 0.0373, H], [ax - g * 0.002, 0.838, 0.004, 0.0176, 0.0412, H], [ax - g * 0.003, 0.816, 0.004, 0.0146, 0.0402, H], [ax - g * 0.004, 0.802, 0.004, 0.0102, 0.037, H], [ax - g * 0.004, 0.794, 0.004, 0.005, 0.03, H]]; };
const NOS = [0.0335, 0.0137, -0.0061, -0.0259].map((z) => (z - 0.001) / 0.041), pos = (x) => (x > 0 ? x : 0);
const bracoDef = (g) => (a, y) => {
  const f = Math.sin(a), o = g * Math.cos(a), F = pos(f), B = pos(-f), O = pos(o), I = pos(-o); let m = 1;
  if (y > 0.93) m += 0.105 * gs(y - 1.252, 0.042) * F * F + 0.085 * gs(y - 1.275, 0.05) * B * (0.6 + 0.6 * O) - 0.045 * gs(y - 1.24, 0.055) * gs(f + 0.05, 0.28)   // bíceps, tríceps e o sulco entre os dois
    - 0.075 * gs(y - 1.16, 0.013) * F * F + 0.06 * gs(y - 1.152, 0.02) * Math.pow(B, 3) - 0.04 * gs(y - 1.15, 0.018) * gs(f + 0.55, 0.16)   // dobra e ponta do cotovelo
    + 0.13 * gs(y - 1.103, 0.036) * pos(O * 0.75 + F * 0.6 - 0.25) + 0.085 * gs(y - 1.082, 0.042) * I - 0.035 * gs(y - 1.09, 0.045) * gs(f - 0.15, 0.2) * I - 0.03 * gs(y - 1.02, 0.05) * gs(f + 0.35, 0.22) * O;   // músculos do antebraço
  if (y < 0.96) m += 0.11 * gs(y - 0.917, 0.0085) * gs(f + 0.75, 0.3) * O + 0.05 * gs(y - 0.925, 0.02) * I * gs(f, 0.2);   // osso do punho e tendões
  if (y < 0.905) { let n = 0; for (const q of NOS) n += gs(f - q, 0.13); m += O * n * (0.12 * gs(y - 0.817, 0.011) + 0.04 * gs(y - 0.846, 0.02)) + 0.2 * gs(y - 0.872, 0.02) * gs(f - 1, 0.4) + I * (0.3 * gs(y - 0.866, 0.017) * gs(f - 0.62, 0.35) + 0.2 * gs(y - 0.852, 0.024) * gs(f + 0.7, 0.35) - 0.16 * gs(y - 0.84, 0.018) * gs(f + 0.05, 0.35)); }   // nós, base do polegar e côncavo da palma
  return m;
};
// Dobras pintadas da manga e do calção. L: [ângulo de onde sai, altura, inclinação, comprimento, força]; cada uma é um vão escuro com a borda de cima clara
// Manga costurada no tronco. Cada anel vai da linha de cima (ombro) à de baixo (axila), então começa em pé, na cava, e só deita no punho.
// O começo fica preso ao peito e solta aos poucos: com o braço erguido o pano estica da costela até o braço, em vez de virar um tubo solto.
// [x de cima, y de cima, x de baixo, y de baixo, meia largura, preso em cima, preso embaixo], x a partir do eixo do braço
const CAVA = [[-0.062, 1.4715, -0.036, 1.3, 0.054, 1, 1], [-0.026, 1.468, -0.044, 1.29, 0.0625, 0.8, 0.75], [0.016, 1.4515, -0.051, 1.279, 0.0655, 0.4, 0.42], [0.0445, 1.413, -0.056, 1.268, 0.0662, 0.12, 0.16], [0.0572, 1.362, -0.0585, 1.257, 0.0652, 0.02, 0.04], [0.0602, 1.3, -0.0602, 1.247, 0.0645, 0, 0], [0.0622, 1.235, -0.0605, 1.235, 0.0655, 0, 0]];
const mangaForma = (g, ax, n, fitR) => (a, k, m) => { const u = k * (n - 1), i = Math.floor(u); if (u > CAVA.length - 1) return null; const at = (j) => CAVA[clamp(j, 0, CAVA.length - 1)], A = at(i - 1), B = at(i), C = at(i + 1), D = at(i + 2), q = B.map((_, j) => (j > 4 ? lerp(B[j], C[j], u - i) : cat(A[j], B[j], C[j], D[j], u - i))), F = fitR([ax, 1.3, 0, 1, 1, g > 0 ? 'armL' : 'armR']), c = g * Math.cos(a), o = (1 + c * m) / 2, e = F[3]; return [F[0] + g * lerp(q[2], q[0], o) * e, lerp(q[3], q[1], o), Math.sin(a) * q[4] * e * m, clamp(lerp(q[6], q[5], (1 + c) / 2))]; };
const volta = (d) => Math.atan2(Math.sin(d), Math.cos(d)), vinco = (L) => (a, y) => { let m = 1; for (const [a0, y0, inc, comp, f, larg = 0.009] of L) { const d = volta(a - a0), e = (y - y0 - inc * d) / larg, k = gs(d, comp) * f; m -= k * (gs(e, 1) - 0.5 * gs(e - 1.7, 1)); } return m; };
const fold = (a, y, k = 1) => 1 + k * (0.011 * Math.sin(a * 5 + y * 46) * Math.sin(y * 31 + a * 2) + 0.007 * Math.sin(a * 11 - y * 70));
// Medidas da camisa, de baixo para cima: cai reta do peito à barra e o ombro desce do pescoço até a manga. O colar e a medalha deitam nela
const CAMISA = [[0, 0.868, 0, 0.2, 0.1405, 'hips'], [0, 0.92, 0, 0.1975, 0.138, 'hips'], [0, 0.985, 0, 0.186, 0.1315, 'hips', 0.6, 'spine'], [0, 1.08, 0, 0.1685, 0.1195, 'spine', 0.8, 'hips'], [0, 1.18, 0.002, 0.174, 0.1205, 'spine', 0.5, 'chest'], [0, 1.28, 0.003, 0.189, 0.1275, 'chest'], [0, 1.36, 0.002, 0.196, 0.125, 'chest'], [0, 1.412, -0.003, 0.198, 0.1135, 'chest'], [0, 1.444, -0.007, 0.187, 0.098, 'chest'], [0, 1.47, -0.01, 0.154, 0.083, 'chest'], [0, 1.49, -0.0125, 0.109, 0.0715, 'chest'], [0, 1.503, -0.014, 0.075, 0.066, 'chest', 0.7, 'neck'], [0, 1.512, -0.014, 0.066, 0.062, 'chest', 0.6, 'neck']];
export function shirtGeo(kit, lod, look) {
  const S = new Mesher(lod); S.fit = fitOf(look);
  const def = (a, y) => { const f = Math.sin(a), c = Math.abs(Math.cos(a)); let m = 1; if (f > 0) m += 0.055 * gs(y - 1.365, 0.055) * gs(c - 0.5, 0.35) - 0.03 * gs(y - 1.375, 0.05) * gs(c, 0.14); else m += 0.045 * gs(y - 1.36, 0.08) * gs(c - 0.55, 0.3) - 0.035 * gs(y - 1.3, 0.14) * gs(c, 0.12); return m * fold(a, y, lerp(1.7, 0.35, clamp((y - 0.93) / 0.4))) * (1 + 0.02 * Math.sin(a * 4 + 1) * clamp((1 - y) / 0.12)); };
  S.loft(CAMISA, '#ffffff', { seg: 40, ex: 2.35, v: [0.868, 1.512], sm: 3, def, rough: ROUGH.cloth, dark: 0.15, tint: (a, y) => 1 - 0.3 * gs(Math.abs(Math.cos(a)) - 1, 0.2) * gs(y - 1.33, 0.08) - 0.1 * clamp((1 - y) / 0.14) });
  ombreia(S, 0, look, 0); return S.geo();
}
// O meião e a película com o desenho dele usam as mesmas medidas. alt: 'baixo', 'medio' ou 'alto'
// batata com as duas cabeças do músculo (a de dentro desce mais), canela com caneleira
const batataDe = (g) => (a, y) => { const c = Math.cos(a), s = Math.sin(a), b = clamp(-s), f = clamp(s); return 0.2 * gs(y - 0.352 + (g * c < 0 ? 0.012 : 0), 0.046) * b * gs(Math.abs(c) - 0.5, 0.34) - 0.03 * gs(y - 0.35, 0.05) * b * gs(c, 0.16) + 0.045 * gs(y - 0.285, 0.075) * gs(c, 0.55) * f; };
const meiaR = (lx, alt, N, O) => [...(alt === 'baixo' ? [[lx, 0.243, -0.0085, 0.0455, 0.0497, N]] : alt === 'medio' ? [[lx, 0.335, -0.0134, 0.0568, 0.0624, N], [lx, 0.295, -0.0125, 0.0535, 0.0588, N]] : [[lx, 0.442, -0.0015, 0.0522, 0.0552, N], [lx, 0.4, -0.0085, 0.0565, 0.0605, N], [lx, 0.35, -0.0145, 0.0578, 0.0635, N], [lx, 0.295, -0.0135, 0.0508, 0.0572, N]]), [lx, 0.235, -0.0085, 0.0414, 0.0464, N], [lx, 0.18, -0.004, 0.0352, 0.0405, N], [lx, 0.135, -0.0035, 0.0335, 0.0395, N, 0.85, O], [lx, 0.112, -0.004, 0.0342, 0.0412, N, 0.5, O], [lx, 0.085, -0.004, 0.031, 0.038, O]];
const meiaDef = (g, baixo, b = batataDe(g)) => (a, y) => 1 + b(a, y) + 0.12 * gs(y - (g * Math.cos(a) > 0 ? 0.124 : 0.13), 0.012) * gs(Math.abs(Math.cos(a)) - 1, 0.12) + (baixo ? 0.035 * Math.sin(y * 300 + Math.sin(a * 3) * 0.9) * smooth((0.25 - y) / 0.02) * smooth((y - 0.12) / 0.04) : 0.026 * Math.sin(y * 175 + 1.5 * Math.sin(a * 2 + g)) * (0.6 + 0.4 * Math.sin(a)) * smooth((0.205 - y) / 0.05));
const meiaSombra = (a, y) => 1 - 0.18 * clamp((0.15 - y) / 0.06) - 0.07 * gs(y - 0.3, 0.06) * clamp(-Math.sin(a)) * gs(Math.cos(a), 0.2);
// Película do meião: só existe quando há desenho ou marca. A arte é meiaTex (src/tex.js)
export function meiaGeo(look, meia) {
  const M = new Mesher(0); M.fit = fitOf(look);
  for (const s of ['L', 'R']) { const g = s === 'L' ? 1 : -1, d = meiaDef(g, meia.h === 'baixo'); M.loft(meiaR(g * 0.098, meia.h, 'shin' + s, 'foot' + s).map((r) => { const e = r[1] > 0.15 ? 0.0009 : 0.0005; r[3] += e; r[4] += e; return r; }), '#ffffff', { seg: 32, sm: 4, capA: false, capB: false, rough: ROUGH.sock, v: MEIA_V, def: (a, y) => (1 + 0.006 * Math.sin(a * 16)) * d(a, y), tint: meiaSombra }); }
  return M.geo();
}
export function bodyGeo(look, kit, lod) {
  const M = new Mesher(lod), F0 = (M.fit = fitOf(look)), fitR = (r) => (F0 ? F0(r) : r), sk = look.skinC, comp = kit.slv === 'longa', ex = lista(look.extra), long = kit.long || comp || ex.includes('sleeves'), skinD = mix(sk, '#2a0d06', 0.25);
  // pescoço com trapézio
  M.loft([[0, 1.44, -0.012, 0.1, 0.07, 'chest'], [0, 1.478, -0.012, 0.078, 0.062, 'chest', 0.6, 'neck'], [0, 1.51, -0.009, 0.0615, 0.0595, 'neck'], [0, 1.55, -0.004, 0.0565, 0.0585, 'neck', 0.5, 'head'], [0, 1.6, 0.002, 0.0565, 0.06, 'head']], sk, { seg: 22, sm: 3, def: (a, y) => 1 + 0.05 * gs(Math.abs(Math.cos(a)) - 0.6, 0.18) * clamp(Math.sin(a) * 3) * gs(y - 1.53, 0.04) + 0.035 * gs(Math.cos(a), 0.16) * clamp(Math.sin(a) * 3) * gs(y - 1.555, 0.014), tint: (a, y) => 1 - 0.34 * smooth((y - 1.535) / 0.05) * clamp(Math.sin(a) + 0.6) - 0.15 * smooth((1.5 - y) / 0.03) });
  const slv = kit.slvP === 'a' ? kit.a : kit.slvP === 'b' ? kit.b : kit.pat === 'solid' || kit.pat === 'stripes' || kit.pat === 'pin' ? kit.a : kit.b, trim = kit.slvP === 'b' ? kit.a : kit.slvP === 'a' || kit.pat === 'solid' ? kit.b : kit.a, collar = kit.b;
  gola(M, kit, collar, fitR, lod); if (!kit.collar || kit.collar === 'redonda') M.loft([[0, 1.494, -0.013, 0.0795, 0.07, 'chest', 0.8, 'neck'], [0, 1.505, -0.013, 0.0745, 0.0685, 'chest', 0.7, 'neck'], [0, 1.517, -0.013, 0.0685, 0.0645, 'chest', 0.6, 'neck'], [0, 1.514, -0.013, 0.062, 0.058, 'chest', 0.6, 'neck']], collar, { seg: 26, sm: 2, capA: false, capB: false, rough: ROUGH.cloth });
  for (const s of ['L', 'R']) {
    const g = s === 'L' ? 1 : -1, ax = g * 0.205, lx = g * 0.098, A = 'arm' + s, F = 'fore' + s, H = 'hand' + s, T = 'thigh' + s, N = 'shin' + s, O = 'foot' + s, out = (a) => g * Math.cos(a);
    // manga: calota do deltoide e punho aberto
    const dentro = g > 0 ? PI : 0, mangaV = vinco([[dentro + g * 0.75, 1.352, 0.03 * g, 0.9, 0.34, 0.014], [dentro + g * 0.9, 1.296, 0.026 * g, 0.9, 0.28, 0.014], [dentro - g * 0.8, 1.34, -0.03 * g, 0.9, 0.32, 0.014], [dentro - g * 0.95, 1.285, -0.02 * g, 0.8, 0.26, 0.014]]);
    const mR = [...[1.4695, 1.45, 1.42, 1.385, 1.345, 1.3, 1.235].map((y) => [ax, y, 0, 0.06, 0.065, A, 0.9, 'chest']), ...(comp ? [[ax, 1.155, 0, 0.0555, 0.0575, 'forec' + s], [ax, 1.08, 0, 0.0525, 0.0545, F], [ax, 1.0, 0, 0.0465, 0.049, F], [ax, 0.945, 0, 0.0405, 0.0435, F], [ax, 0.932, 0, 0.0365, 0.0405, F]] : [])];
    if (comp) { mR[6] = [ax, 1.235, 0, 0.0592, 0.063, A, 0.94, 'forec' + s]; mR[5] = [ax, 1.3, 0, 0.06, 0.065, A]; }
    const vm = M.p.length / 3; M.loft(mR, slv, { seg: 26, sm: comp ? 3 : 2, capA: false, capB: true, dark: comp ? 1 : 0.18, rough: ROUGH.cloth, forma: mangaForma(g, ax, mR.length, fitR), def: (a, y) => (comp ? fold(a, y, y > 1.3 ? 0.5 : 1.3) * (1 + 0.016 * Math.sin(y * 105 + a) * (gs(y - 1.155, 0.05) + gs(y - 0.97, 0.05))) : fold(a, y, lerp(1.9, 0.2, clamp((y - 1.24) / 0.2)))), tint: (a, y) => (1 - 0.3 * clamp(-out(a)) * gs(y - 1.36, 0.08)) * (1 - 0.12 * smooth((1.262 - y) / 0.02)) * mangaV(a, y) }); ombreia(M, vm, look, comp);
    if (!comp) M.loft([[ax + g * 0.001, 1.25, 0, 0.0642, 0.0682, 'armm' + s], [ax + g * 0.001, 1.2335, 0, 0.0652, 0.0691, 'armm' + s], [ax + g * 0.001, 1.2325, 0, 0.0605, 0.0643, 'armm' + s]], trim, { seg: 26, capA: false, capB: false, rough: ROUGH.cloth, def: (a, y) => fold(a, y, 1.9) });
    // braço: bíceps, tríceps, cotovelo e antebraço
    const R = bracoR(s), aDef = bracoDef(g), palma = 1 + 0.75 * clamp(0.62 - lum(sk)), pele = (a, y) => (1 - 0.32 * smooth((y - 1.215) / 0.05) - 0.1 * gs(y - 1.15, 0.018) * pos(-Math.sin(a)) - 0.07 * gs(y - 1.16, 0.006) * pos(Math.sin(a)) - 0.1 * gs(y - 0.812, 0.007) * pos(out(a))) * lerp(1, palma, smooth(-out(a) * 2 - 0.2) * smooth((0.905 - y) / 0.03));
    if (long && !comp) M.loft(R.slice(0, PUNHO + 1).map((r) => { r = r.slice(); r[3] *= 1.13; r[4] *= 1.13; return r; }), slv, { seg: 24, sm: 3, def: (a, y) => (aDef(a, y) * 0.6 + 0.4) * fold(a, y, 1.3), rough: ROUGH.cloth });
    if (comp) { // manga comprida do uniforme: solta no braço e com punho
      const cf = { seg: 24, rough: ROUGH.cloth };
      M.loft([[ax, 0.942, 0, 0.0365, 0.0405, F], [ax, 0.94, 0, 0.039, 0.0425, F], [ax, 0.914, 0, 0.036, 0.0405, F, 0.7, H], [ax, 0.912, 0, 0.031, 0.036, F, 0.7, H]], trim, { ...cf, sm: 2 });
    }
    if (!long) R.splice(0, 2, [ax, 1.254, 0, 0.0462, 0.0518, A]); const h0 = M.p.length / 3; M.loft(R.slice(long ? PUNHO - 2 : 0, kit.gloves ? PUNHO + 1 : undefined), sk, { seg: 26, sm: 4, def: aDef, tint: pele }); const h1 = M.p.length / 3;
    if (ex.includes('wrist')) M.loft([[ax, 0.985, 0, 0.034, 0.0355, F], [ax, 0.975, 0, 0.0368, 0.0382, F], [ax, 0.938, 0, 0.034, 0.0362, F], [ax, 0.928, 0, 0.03, 0.032, F]].map((r) => { const f = comp ? 0.0125 : long ? 0.006 : 0; r[3] += f; r[4] += f; return r; }) /* por cima da manga, se houver */, look.armC || look.accC || '#ffffff', { seg: 18, sm: lod ? 2 : 5, rough: 0.95, def: (a, y) => 1 + 0.008 * Math.sin(y * 1400), tint: (a, y) => (Math.abs(y - 0.957) < 0.005 ? 0.45 : 1) });
    const cap = ex.includes('captain'), ouro = ex.includes('dourada');
    if ((cap || ouro) && s === 'L') { // braçadeira em cor que contrasta com a manga, com o C. A de ouro brilha e leva uma estrela
      const a = rgb(slv), y = rgb('#ffd21f'), near = Math.hypot(a[0] - y[0], a[1] - y[1], a[2] - y[2]) < 0.45, bc = ouro ? '#f0a911' : near ? '#c8202b' : '#ffd21f', ink = ouro ? '#fff4c8' : near ? '#ffffff' : '#14161c', fio = ouro ? 0.2 : ROUGH.cloth, d = (a, y) => fold(a, y, 0.5);
      M.loft([[ax, 1.349, 0, 0.0635, 0.0685, 'armmL'], [ax, 1.343, 0, 0.0667, 0.0715, 'armmL'], [ax, 1.283, 0, 0.0667, 0.0713, 'armmL'], [ax, 1.277, 0, 0.0637, 0.0683, 'armmL']], bc, { seg: 26, rough: fio, def: d });
      for (const y of [1.3395, 1.2865]) M.loft([[ax, y + 0.0028, 0, 0.0673, 0.072, 'armmL'], [ax, y - 0.0028, 0, 0.0671, 0.0718, 'armmL']], ink, { seg: 26, capA: false, capB: false, rough: ROUGH.cloth, def: d });
      if (ouro) { const x = (([q, , , r]) => q + g * r)(fitR([ax, 1.313, 0, 0.0725, 0.076, 'armmL'])); for (let i = 0; i < 5; i++) { const t = i / 5 * PI * 2; M.rigid(new THREE.ConeGeometry(0.0072, 0.0165, 4), ink, 'armmL', x + g * 0.0005, 1.313 + Math.cos(t) * 0.0088, 0.004 + Math.sin(t) * 0.0088, 0.45, 1, 1, t, 0, 0, 0.2); } M.rigid(new THREE.SphereGeometry(0.0072, 10, 8), ink, 'armmL', x, 1.313, 0.004, 0.5, 1, 1, 0, 0, 0, 0.2); }
      else M.rigid(new THREE.TorusGeometry(0.0135, 0.0036, 6, 22, PI * 1.45), ink, 'armmL', (([x, , , r]) => x + g * r)(fitR([ax, 1.313, 0, 0.0725, 0.076, 'armmL'])), 1.313, 0.004, 1, 1.15, 0.6, 0, g * PI / 2, PI * 0.275, ROUGH.cloth);
    }
    if (ex.includes('relogio') && s === 'R' && !kit.gloves && !comp) { const f = long ? 1.24 : 1.13, y = 0.921; M.loft([[ax, y + 0.0095, 0, 0.0222 * f, 0.0287 * f, F, 0.6, H], [ax, y + 0.008, 0, 0.0243 * f, 0.0309 * f, F, 0.6, H], [ax, y - 0.006, 0, 0.0238 * f, 0.0305 * f, F, 0.6, H], [ax, y - 0.0075, 0, 0.0216 * f, 0.0285 * f, F, 0.6, H]], '#eab032', { seg: 26, sm: 2, capA: false, capB: false, rough: 0.2, def: (a) => 1 + 0.025 * Math.sin(a * 22) });
      const x = ax + g * 0.0255 * f, D = (r, e, c, o, q) => M.rigid(new THREE.CylinderGeometry(r, r, e, lod ? 10 : 28), c, F, x + g * o, y, 0, 1, 1, 1, 0, 0, PI / 2, q); D(0.0175, 0.008, '#f2b632', 0.001, 0.18); if (!lod) { D(0.0142, 0.0016, '#0d3b2a', 0.0052, 0.12); for (let k = 0; k < 12; k++) { const t = k / 12 * PI * 2; M.rigid(new THREE.BoxGeometry(0.0012, 0.0026, 0.0012), '#fff3cf', F, x + g * 0.006, y + Math.cos(t) * 0.0118, Math.sin(t) * 0.0118, 1, 1, 1, t, 0, 0, 0.2); M.rigid(new THREE.IcosahedronGeometry(0.0015, 0), '#eaf8ff', F, x + g * 0.0052, y + Math.cos(t + 0.26) * 0.0162, Math.sin(t + 0.26) * 0.0162, 1, 1, 1, 0, 0, 0, 0.04); } M.rigid(new THREE.BoxGeometry(0.001, 0.0095, 0.0013), '#fff3cf', F, x + g * 0.0064, y + 0.0035, 0.002, 1, 1, 1, 0.5, 0, 0, 0.2); M.rigid(new THREE.BoxGeometry(0.001, 0.0065, 0.0016), '#fff3cf', F, x + g * 0.0064, y + 0.001, -0.0025, 1, 1, 1, -1, 0, 0, 0.2); } }
    if (ex.includes('pulseiras') && s === 'L' && !kit.gloves && !comp) { const cs = [look.time?.[0] || '#ffd21f', '#17171c', look.time?.[1] || '#0f8a56']; for (let k = 0; k < 3; k++) { const y = 0.9205 - k * 0.0088, f = long ? 1.24 : 1.13; M.loft([[ax, y + 0.0038, 0, 0.0222 * f, 0.0287 * f, F, 0.6, H], [ax, y + 0.001, 0, 0.0242 * f, 0.0307 * f, F, 0.6, H], [ax, y - 0.0018, 0, 0.0238 * f, 0.0303 * f, F, 0.6, H], [ax, y - 0.0038, 0, 0.0214 * f, 0.0285 * f, F, 0.6, H]], cs[k], { seg: 24, sm: 2, capA: false, capB: false, rough: 0.55, def: (a) => 1 + 0.05 * Math.sin(a * 12) }); } }
    if (kit.gloves) { // luva de goleiro: punho com fecho, corpo acolchoado, palma de látex, gomos no dorso e dedos que dobram (a palma fica virada para -z)
      const gl = kit.gloves, z = 0.004, ga = { rough: gl?.lustro ? 0.16 : ROUGH.glove, seg: 14, sm: 2 }, P = 'thumb' + s;
      // o látex é uma casca com a mesma forma: salta do lado da palma e some para dentro no dorso. A borda sai do encontro das duas, nítida em qualquer distância
      const casca = (k) => (a) => lerp(0.8, 1 + k, smooth((-Math.sin(a) + 0.12) / 0.3)), gomo = (k) => (a) => lerp(0.9, 1 + k, smooth((Math.sin(a) - 0.3) / 0.25)), dx = [-0.0385, -0.0128, 0.013, 0.0383], nos = (a, y) => { const x = Math.cos(a) * 0.056 * g; let v = 0; for (const d of dx) v += gs(x - d, 0.0085); return v; };
      // punho: elástico canelado, faixa e a ponta do fecho
      M.loft([[ax, 0.976, 0, 0.0345, 0.0365, F], [ax, 0.974, 0, 0.0395, 0.041, F], [ax, 0.958, 0, 0.0405, 0.0415, F], [ax, 0.925, 0, 0.041, 0.0412, F, 0.7, H], [ax, 0.905, 0, 0.0418, 0.0395, F, 0.2, H], [ax, 0.897, 0, 0.0405, 0.0345, H], [ax, 0.889, 0.001, 0.035, 0.027, H]], gl.b, { ...ga, seg: 26, def: (a, y) => 1 + 0.012 * Math.sin(a * 13) * smooth((y - 0.95) / 0.012) });
      if (!lod) {
        M.loft([[ax, 0.949, 0, 0.0405, 0.041, F, 0.8, H], [ax, 0.947, 0, 0.0446, 0.0452, F, 0.8, H], [ax, 0.921, 0, 0.0448, 0.0446, F, 0.55, H], [ax, 0.919, 0, 0.0405, 0.039, F, 0.55, H]], gl.a, { ...ga, seg: 22, sm: 1, capA: false, capB: false });
        M.loft([[ax + g * 0.004, 0.9445, 0.0375, 0.0165, 0.0105, F, 0.75, H], [ax + g * 0.004, 0.9425, 0.0375, 0.0185, 0.012, F, 0.75, H], [ax + g * 0.004, 0.9255, 0.0365, 0.0185, 0.012, F, 0.55, H], [ax + g * 0.004, 0.9235, 0.0365, 0.0165, 0.0105, F, 0.55, H]], gl.b, { ...ga, seg: 14, sm: 1, ex: 4 });
      }
      const corpo = [[ax, 0.914, z, 0.036, 0.0305, H], [ax, 0.893, z, 0.0445, 0.0325, H], [ax, 0.865, z, 0.053, 0.0335, H], [ax, 0.835, z, 0.0565, 0.0325, H], [ax, 0.808, z, 0.055, 0.029, H], [ax, 0.791, z, 0.0505, 0.0235, H], [ax, 0.782, z, 0.042, 0.015, H]], c0 = M.p.length / 3;
      M.loft(corpo, gl.a, { ...ga, seg: 30, ex: 2.5, sm: 2, def: (a, y) => 1 + 0.07 * nos(a, y) * gs(y - 0.808, 0.013) * pos(Math.sin(a)), tint: (a, y) => 1 - 0.2 * smooth((0.8 - y) / 0.015), ...(gl.tijolo && !lod && { seg: 60, sm: 9, tint: (a, y) => { const f = y / 0.0165, l = Math.floor(f), u = (Math.cos(a) * 1.9 + (l % 2) * 0.5 + 9) % 1; return f - l < 0.2 || u < 0.09 ? 1.75 : 0.9 + 0.14 * Math.sin(l * 7 + Math.floor(Math.cos(a) * 1.9 + (l % 2) * 0.5) * 5); } }) }); const c1 = M.p.length / 3;
      M.loft([[ax, 0.898, z, 0.041, 0.032, H], ...corpo.slice(2, 6)], gl.b, { ...ga, seg: 30, ex: 2.5, sm: 2, def: casca(0.045), tint: (a, y) => 1 - 0.16 * gs(y - 0.822 - 0.01 * Math.cos(a) * g, 0.003) - 0.13 * gs(y - 0.862 + 0.018 * Math.cos(a) * g, 0.0035) });
      // dorso: três gomos em V, na cor do detalhe
      if (!lod && !gl.teia && !gl.tijolo) for (let k = 0; k < 3; k++) { const y = 0.882 - k * 0.0195, R = (h, m) => { const t = clamp((0.893 - y - h) / 0.085) * 3, i = Math.min(2, Math.floor(t)), A = corpo[i + 1], B = corpo[i + 2]; return [ax, y + h, z, lerp(A[3], B[3], t - i) * m, lerp(A[4], B[4], t - i) * m, H]; }; M.loft([R(0.0068, 0.93), R(0.0045, 1.02), R(-0.0045, 1.02), R(-0.0068, 0.93)], gl.b, { ...ga, seg: 20, sm: 1, ex: 2.5, capA: false, capB: false, def: gomo(0.045), forma: (a, q, m, r) => { const c = Math.cos(a), e = Math.sin(a), X = r[3] * m * Math.sign(c) * Math.pow(Math.abs(c), 0.8); return [r[0] + X, r[1] + 0.011 * Math.min(1, Math.abs(X) / 0.05) - 0.004, r[2] + r[4] * m * Math.sign(e) * Math.pow(Math.abs(e), 0.8)]; } }); }
      // dedos gordinhos, com o vinco das juntas no dorso e o látex dobrando por cima da ponta
      for (let i = 0; i < 4; i++) {
        const fx = ax + g * dx[i], l = [0.083, 0.097, 0.092, 0.075][i], sp = g * (i - 1.5) * 0.0052, y = 0.8 - (i === 3 ? 0.003 : 0), Gp = ['ind', 'mid', 'grip', 'grip'][i] + s, Tp = ['itip', 'mtip', 'tip', 'tip'][i] + s, r = i === 3 ? 0.0122 : 0.0133, v0 = M.p.length / 3, an = (t, k, ...b) => [fx + sp * Math.max(0, t) * 1.3, y - l * t, z + 0.001 - 0.004 * t * t, r * k, r * k * 1.16, ...b];
        M.loft([an(-0.12, 0.86, H), an(0.08, 1, H, 0.5, Gp), an(0.3, 1.02, Gp, 0.75, Tp), an(0.46, 0.98, Gp, 0.3, Tp), an(0.62, 1.01, Tp), an(0.8, 0.98, Tp), an(0.93, 0.78, Tp), an(1, 0.42, Tp)], gl.a, { ...ga, seg: 12, sm: 1, def: (a, q, t) => 1 - 0.055 * pos(Math.sin(a)) * (gs(t - 0.4, 0.035) + gs(t - 0.66, 0.035)), tint: (a, q, t) => 1 - 0.2 * pos(Math.sin(a)) * (gs(t - 0.4, 0.04) + gs(t - 0.66, 0.04)) - 0.18 * Math.abs(Math.cos(a)) * smooth((0.25 - t) / 0.25) }); if (!lod) M.solda(c0, c1, v0, y - 0.012, y + 0.004);
        M.loft([an(0.04, 0.92, H, 0.5, Gp), an(0.3, 1.02, Gp, 0.75, Tp), an(0.46, 0.99, Gp, 0.3, Tp), an(0.62, 1.01, Tp), an(0.8, 0.99, Tp), an(0.92, 0.8, Tp)], gl.b, { ...ga, seg: 12, sm: 1, def: casca(0.06), tint: (a, q, t) => 1 - 0.14 * (gs(t - 0.4, 0.05) + gs(t - 0.72, 0.05)) });
      }
      // polegar: sai do lado da palma e abre, também com a face de látex
      const pol = [[-0.02, 0.893, 0.002, 0.017, 0.019, H], [-0.043, 0.872, 0.001, 0.0192, 0.0198, H, 0.6, P], [-0.061, 0.848, -0.002, 0.0168, 0.018, P], [-0.0735, 0.823, -0.005, 0.0158, 0.017, P], [-0.081, 0.802, -0.007, 0.0135, 0.0148, P], [-0.0845, 0.79, -0.008, 0.0078, 0.0088, P]].map(([x, ...q]) => [ax + g * x, ...q]), p0 = M.p.length / 3; M.loft(pol, gl.a, { ...ga, def: (a, q, t) => 1 - 0.05 * pos(Math.sin(a)) * gs(t - 0.62, 0.05), tint: (a, q, t) => 1 - 0.2 * pos(Math.sin(a)) * gs(t - 0.62, 0.05) }); if (!lod) M.solda(c0, c1, p0, 0.868, 0.888); M.loft(pol.slice(1, 5), gl.b, { ...ga, def: casca(0.055) });
      if (gl.teia && !lod) { // teia de aranha no dorso
        const S = new Strands(), W = rgb('#e8e8ee'), at = (a, r) => { const x = Math.sin(a) * r; return [ax + x * 0.046, 0.845 + Math.cos(a) * r * 0.038, z + 0.0372 - 0.011 * Math.abs(x) ** 2.5 - 0.0025 * pos(-Math.cos(a) * r)]; };
        for (let i = 0; i < 8; i++) S.add([0, 0.25, 0.5, 0.75, 1].map((r) => at(i * PI / 4, r)), () => 0.0013, () => W, { ref: [0, 0, 1] }); for (const r of [0.34, 0.64, 0.94]) for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = a + PI / 4; S.add([at(a, r), at((a + b) / 2, r * 0.82), at(b, r)], () => 0.0011, () => W, { ref: [0, 0, 1] }); } M.rigid(S.geo(), null, H, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0.6);
      }
    } else {
      const dd = (a) => lerp(1, palma, smooth(-out(a) * 2 - 0.2)), unha = mix(sk, '#ffd8cc', 0.3);
      if (lod) M.loft([[ax - g * 0.004, 0.81, 0.004, 0.0125, 0.037, H], [ax - g * 0.009, 0.77, 0.005, 0.0115, 0.034, H], [ax - g * 0.022, 0.735, 0.006, 0.0085, 0.026, H]], sk, { seg: 12, sm: 2 });
      else for (let i = 0; i < 4; i++) { // falanges com as juntas marcadas e unha
        const fz = 0.0335 - i * 0.0198, l = [0.079, 0.089, 0.083, 0.066][i], y = 0.812 - (i === 3 ? 0.004 : 0), c = 0.9 + i * 0.12, r = i === 3 ? 0.0087 : 0.0097, Gp = ['ind', 'mid', 'grip', 'grip'][i] + s, Tp = ['itip', 'mtip', 'tip', 'tip'][i] + s, cx = (t) => ax - g * (0.004 + 0.026 * c * Math.pow(pos(t), 2.2)), zz = (t) => fz * (1 + 0.03 * Math.min(1, t * 2)), v0 = M.p.length / 3;
        M.loft([[-0.3, 0.75, H], [-0.12, 0.98, H], [0.03, 1.04, H, 0.45, Gp], [0.16, 1.03, Gp], [0.3, 0.95, Gp], [0.43, 1.07, Gp, 0.5, Tp], [0.57, 0.94, Tp], [0.7, 0.98, Tp], [0.84, 0.92, Tp], [0.94, 0.74, Tp], [1, 0.36, Tp]].map(([t, k, ...b]) => [cx(t), y - l * t, zz(t), r * k * 0.98, r * k, ...b]), sk, { seg: 10, sm: 2, tint: (a, q, t) => dd(a) * (1 - 0.09 * pos(out(a)) * (gs(t - 0.44, 0.05) + gs(t - 0.68, 0.04))) }); M.solda(h0, h1, v0, y - 0.018, y - 0.002);
        if (ex.includes('dedos') && (s === 'R' ? i < 2 : i === 2)) M.loft([0.52, 0.6, 0.7, 0.77].map((t, k) => [cx(t), y - l * t, zz(t), r * (k % 3 ? 1.08 : 0.98), r * (k % 3 ? 1.1 : 1), Tp]), '#f3efe6', { seg: 10, sm: 1, capA: false, capB: false, rough: 0.9 });
        const t = 0.87, th = Math.atan(0.026 * c * 2.2 * Math.pow(t, 1.2) / l); M.rigid(new THREE.SphereGeometry(1, 8, 6), unha, Tp, cx(t) + g * r * 0.8 * Math.cos(th), y - l * t - r * 0.8 * Math.sin(th), zz(t), 0.0019, 0.0066, r * 0.64, 0, 0, -g * th, 0.46);
      }
      // polegar: nasce fundo na palma, abre para a frente e afina na ponta, com a junta marcada
      const p0 = M.p.length / 3; M.loft([[ax - g * 0.002, 0.9, 0.013, 0.008, 0.01, H], [ax - g * 0.006, 0.884, 0.0235, 0.0125, 0.0145, H], [ax - g * 0.0105, 0.867, 0.0355, 0.0142, 0.0152, H, 0.4, 'thumb' + s], [ax - g * 0.0155, 0.849, 0.047, 0.012, 0.0126, 'thumb' + s], [ax - g * 0.02, 0.833, 0.0552, 0.0107, 0.0111, 'thumb' + s], [ax - g * 0.0242, 0.819, 0.0608, 0.0112, 0.0113, 'thumb' + s], [ax - g * 0.0282, 0.804, 0.0649, 0.0101, 0.0106, 'thumb' + s], [ax - g * 0.0308, 0.793, 0.0672, 0.0078, 0.0084, 'thumb' + s], [ax - g * 0.0322, 0.787, 0.0682, 0.0036, 0.004, 'thumb' + s]], sk, { seg: 14, sm: 2, tint: dd }); if (!lod) M.solda(h0, h1, p0, 0.85, 0.882);
      if (!lod) M.rigid(new THREE.SphereGeometry(1, 8, 6), unha, 'thumb' + s, ax - g * 0.0249, 0.8022, 0.0732, 0.006, 0.0074, 0.0019, 0.2, g * 0.25, -g * 0.2, 0.46);
    }
    // perna: quadríceps, joelho e início da panturrilha
    const bk = (a) => clamp(-Math.sin(a)), fr = (a) => clamp(Math.sin(a));
    M.loft([[lx, 0.78, 0, 0.083, 0.088, T], [lx, 0.7, 0.002, 0.077, 0.083, T], [lx, 0.64, 0.004, 0.069, 0.0755, T], [lx, 0.59, 0.005, 0.0608, 0.0672, T], [lx, 0.55, 0.0055, 0.0542, 0.0602, T, 0.92, N], [lx, 0.505, 0.0055, 0.0515, 0.0575, T, 0.5, N], [lx, 0.465, 0.002, 0.0478, 0.0522, N, 0.93, T], [lx, 0.43, -0.003, 0.05, 0.0535, N], [lx, 0.395, -0.007, 0.0535, 0.057, N]], sk, { seg: 28, sm: 4, capB: !kit.meia || kit.meia.h === 'alto', def: (a, y) => { const c = Math.cos(a), o = out(a), f = fr(a), b = bk(a); return 1
      + 0.145 * gs(y - 0.58, 0.028) * gs(o + 0.6, 0.34) * f + 0.1 * gs(y - 0.61, 0.04) * gs(o - 0.62, 0.34) * f - 0.045 * gs(y - 0.6, 0.03) * gs(c, 0.2) * f   // vasto de dentro, de fora e o vale no meio
      + 0.13 * gs(y - 0.512, 0.0185) * gs(c, 0.42) * f - 0.055 * gs(y - 0.548, 0.012) * gs(c, 0.55) * f - 0.07 * gs(y - 0.503, 0.022) * gs(Math.abs(c) - 0.66, 0.17) * f + 0.06 * gs(y - 0.464, 0.011) * gs(c, 0.26) * f   // patela e tendão
      + 0.075 * gs(y - 0.525, 0.032) * gs(Math.abs(c) - 0.62, 0.18) * b - 0.09 * gs(y - 0.505, 0.028) * gs(c, 0.34) * b; },   // tendões e vão atrás do joelho
    tint: (a, y) => 1 - 0.36 * smooth((y - 0.645) / 0.06) - 0.13 * gs(y - 0.51, 0.02) * gs(Math.cos(a), 0.3) * bk(a) - 0.09 * gs(y - 0.51, 0.02) * gs(Math.cos(a), 0.45) * fr(a) - 0.07 * gs(y - 0.546, 0.008) * gs(Math.cos(a), 0.5) * fr(a) });
    // calção com caimento, barra e faixa lateral. As dobras saem da virilha e sobem para fora; embaixo o pano cai em ondas
    const virilha = g > 0 ? PI : 0, calcaoV = (() => { const v = vinco([[virilha - g * 0.75, 0.845, -0.045 * g, 0.85, 0.6, 0.02], [virilha - g * 0.95, 0.765, -0.03 * g, 0.8, 0.48, 0.019], [virilha + g * 0.8, 0.83, 0.045 * g, 0.85, 0.56, 0.02], [virilha + g * 1.0, 0.75, 0.03 * g, 0.8, 0.46, 0.019]]); return (a, y) => v(a, y) * (1 - 0.22 * smooth((0.76 - y) / 0.09) * Math.sin(a * 5 + g + 0.6)); })();
    const sh = kit.shorts, side = kit.sockB && kit.sockB !== sh ? kit.sockB : mix(sh, '#ffffff', 0.55), shDef = (a, y) => fold(a, y, lerp(2.4, 0.7, clamp((y - 0.62) / 0.25))) * (1 + 0.022 * Math.sin(a * 5 + g) * clamp((0.75 - y) / 0.14));
    // o cós fica baixo e justo: mais alto, ele furava a camisa quando o tronco dobra para a frente
    const shR = [[lx * 0.9, 0.922, 0, 0.066, 0.078, 'hips'], [lx * 0.92, 0.892, 0, 0.077, 0.096, 'hips', 0.45, T], [lx * 0.97, 0.838, 0, 0.0925, 0.109, T, 0.85, 'hips'], [lx * 1.01, 0.74, 0.001, 0.0965, 0.1065, T], [lx * 1.03, 0.612, 0.003, 0.0965, 0.104, T]];
    M.loft(shR, sh, { seg: 32, ex: 2.15, sm: 4, def: shDef, dark: 0.12, rough: 0.72, tint: (a, y) => (1 - 0.38 * clamp(-out(a)) * smooth((y - 0.66) / 0.1)) * (1 - 0.22 * smooth((y - 0.86) / 0.035)) * calcaoV(a, y) });
    M.loft([[lx * 1.03, 0.63, 0.003, 0.0975, 0.105, T], [lx * 1.03, 0.6105, 0.003, 0.0982, 0.1057, T], [lx * 1.03, 0.6095, 0.003, 0.094, 0.1015, T]], side, { seg: 32, ex: 2.15, capA: false, capB: false, def: (a, y) => shDef(a, y) + 0.012, rough: 0.72 });
    if (!lod) { const st = []; for (const r of shR.slice(1).map(fitR)) st.push([r[0] + g * (r[3] - 0.0015), r[1] - (r[1] < 0.62 ? -0.004 : 0), r[2], 0.0062, 0.017, ...r.slice(5)]); M.loft(st, side, { raw: true, seg: 12, sm: 4, ex: 3, rough: 0.72, def: (a, y) => 1 + 0.02 * Math.sin(y * 60) }); }
    // meião canelado com caneleira e dobra
    const me = kit.meia, so = me?.a || kit.socks, sb = me?.b || kit.sockB || mix(so, '#ffffff', 0.6), rib = (a) => 1 + (lod ? 0 : 0.006 * Math.sin(a * 16));
    // batata com as duas cabeças do músculo (a de dentro desce mais), canela com caneleira e tornozelo fino
    const perna = lista(look.perna), alt = me?.h || 'alto', baixo = alt === 'baixo', medio = alt === 'medio', batata = batataDe(g);
    // a batata à mostra nasce por dentro da perna, mais acima, para a emenda não riscar a pele, e acaba logo abaixo da boca do meião, mais fina que ele: se descer, fura o pano
    if (baixo || medio) M.loft([[lx, 0.44, -0.002, 0.0465, 0.05, N], [lx, 0.4, -0.0065, 0.0531, 0.0567, N], [lx, 0.35, -0.013, 0.0545, 0.06, N], ...(medio ? [[lx, 0.316, -0.013, 0.0505, 0.0562, N]] : [[lx, 0.295, -0.0128, 0.0488, 0.0548, N], [lx, 0.235, -0.0083, 0.0395, 0.0442, N], [lx, 0.222, -0.0075, 0.037, 0.042, N]])], sk, { seg: 28, sm: 4, capA: false, capB: false, def: (a, y) => 1 + batata(a, y), tint: (a, y) => 1 - 0.08 * gs(y - 0.3, 0.06) * bk(a) * gs(Math.cos(a), 0.2) - 0.25 * smooth(((baixo ? 0.255 : 0.347) - y) / 0.02) });
    M.loft(meiaR(lx, alt, N, O), so, { seg: 32, sm: 4, rough: ROUGH.sock, def: (a, y) => rib(a) * meiaDef(g, baixo)(a, y), tint: meiaSombra });
    if (baixo) M.loft([[lx, 0.256, -0.0095, 0.0445, 0.0492, N], [lx, 0.2555, -0.0095, 0.0492, 0.0537, N], [lx, 0.24, -0.0088, 0.0515, 0.0558, N], [lx, 0.222, -0.0078, 0.0495, 0.0535, N], [lx, 0.219, -0.0076, 0.044, 0.048, N]], sb, { seg: 32, sm: 2, rough: ROUGH.sock, def: (a, y) => rib(a) * (1 + 0.02 * Math.sin(a * 3 + y * 90)) });
    else if (medio) M.loft([[lx, 0.35, -0.0128, 0.0545, 0.06, N], [lx, 0.3475, -0.0131, 0.0596, 0.0652, N], [lx, 0.327, -0.0133, 0.0596, 0.0652, N], [lx, 0.305, -0.0129, 0.0578, 0.0632, N], [lx, 0.302, -0.0128, 0.0545, 0.0598, N]], sb, { seg: 32, sm: 2, rough: ROUGH.sock, def: (a, y) => rib(a) * (1 + batata(a, y)) });
    else M.loft([[lx, 0.45, -0.001, 0.0505, 0.0535, N], [lx, 0.4475, -0.001, 0.0552, 0.0582, N], [lx, 0.424, -0.0045, 0.0568, 0.0604, N], [lx, 0.402, -0.008, 0.0588, 0.0633, N], [lx, 0.399, -0.008, 0.0565, 0.061, N]], sb, { seg: 32, sm: 2, rough: ROUGH.sock, def: (a, y) => rib(a) * (1 + batata(a, y)) });
    if (perna.includes('fitas') && !baixo) for (const [y, k] of medio ? [[0.205, 1]] : [[0.372, 0], [0.205, 1]]) M.loft((k ? [[lx, y + 0.009, -0.0068, 0.0418, 0.0463, N], [lx, y - 0.009, -0.0058, 0.0402, 0.0446, N]] : [[lx, y + 0.01, -0.0112, 0.0588, 0.0638, N], [lx, y - 0.01, -0.013, 0.0592, 0.0646, N]]), lum(so) > 0.6 ? '#17171c' : '#f4f4f0', { seg: 32, sm: 2, capA: false, capB: false, rough: 0.6, def: (a, y) => rib(a) * (1.012 + batata(a, y)) });
    // short térmico, justo na coxa, e joelheira na perna direita
    if (perna.includes('termica')) M.loft([[lx, 0.72, 0.002, 0.0805, 0.0862, T], [lx, 0.64, 0.004, 0.0715, 0.078, T], [lx, 0.594, 0.005, 0.0638, 0.07, T], [lx, 0.578, 0.005, 0.0618, 0.0682, T], [lx, 0.577, 0.005, 0.057, 0.063, T]], look.time ? mix(sh, '#000000', lum(sh) > 0.15 ? 0.35 : 0) : '#17171c', { seg: 28, sm: 3, capA: false, rough: 0.6, def: (a, y) => 1 + 0.145 * gs(y - 0.58, 0.028) * gs(out(a) + 0.6, 0.34) * fr(a) + 0.1 * gs(y - 0.61, 0.04) * gs(out(a) - 0.62, 0.34) * fr(a), tint: (a, y) => (Math.abs(y - 0.588) < 0.003 ? 0.7 : 1) });
    if (perna.includes('joelheira') && s === 'R') M.loft([[lx, 0.575, 0.005, 0.054, 0.06, T], [lx, 0.574, 0.005, 0.0605, 0.067, T], [lx, 0.55, 0.0055, 0.0582, 0.0645, T, 0.92, N], [lx, 0.505, 0.0055, 0.0562, 0.0625, T, 0.5, N], [lx, 0.465, 0.002, 0.0525, 0.057, N, 0.93, T], [lx, 0.446, -0.0005, 0.0535, 0.0575, N], [lx, 0.445, -0.0005, 0.048, 0.052, N]], '#1b1c22', { seg: 28, sm: 3, rough: 0.85, def: (a, y) => 1 + 0.13 * gs(y - 0.512, 0.022) * gs(Math.cos(a), 0.45) * fr(a) + 0.145 * gs(y - 0.58, 0.028) * gs(out(a) + 0.6, 0.34) * fr(a), tint: (a, y) => 1 + 1.6 * smooth((0.0035 - Math.abs(Math.hypot(Math.cos(a) * 0.055, y - 0.512) - 0.03)) / 0.002) * fr(a) });
    if (!lod && alt === 'alto' && (!me || me.p === 'lisa')) M.loft([[lx, 0.388, -0.0103, 0.0583, 0.0628, N], [lx, 0.376, -0.0115, 0.0587, 0.0635, N]], sb, { seg: 32, rough: ROUGH.sock, def: (a, y) => rib(a) * (1.004 + batata(a, y)), capA: false, capB: false });
    // chuteira: cabedal, boca de malha, língua, cadarço, faixa, solado e travas. Tudo o que vai por cima do cabedal nasce da forma dele (noCouro)
    const bt = kit.boots || { a: '#18181b', b: '#ffffff' }, lace = kit.lace || bt.b, malha = mix(bt.a, bt.b, 0.18), bo = { axis: 'z', rough: bt.lustro ? 0.07 : 0.4 }, bx = (z) => lx + g * 0.006 * smooth((z - 0.02) / 0.1);
    const couro = [[-0.0875, 0.054, 0.006, 0.009], [-0.084, 0.056, 0.0185, 0.0245], [-0.075, 0.0595, 0.0292, 0.0385], [-0.055, 0.0625, 0.0362, 0.0475], [-0.02, 0.062, 0.0372, 0.049], [0.02, 0.0575, 0.0385, 0.0455], [0.06, 0.0488, 0.0425, 0.0368], [0.1, 0.0415, 0.0458, 0.029], [0.14, 0.037, 0.0435, 0.0245], [0.168, 0.0345, 0.0352, 0.0212], [0.186, 0.033, 0.0232, 0.0168], [0.194, 0.0325, 0.0125, 0.0102], [0.1965, 0.0325, 0.0045, 0.004]].map(([z, y, rx, ry]) => [bx(z), y, z, rx, ry, O]);
    const couroDef = (a, z) => { const q = Math.sin(a), u = pos(q), I = pos(-out(a)); return 1 - 0.1 * gs(Math.abs(Math.cos(a)) - 0.72, 0.26) * u * smooth((z + 0.01) / 0.04) * smooth((0.15 - z) / 0.05) - 0.09 * gs(z - 0.02, 0.035) * I * (1 - u) + 0.05 * gs(z + 0.062, 0.02) * gs(q - 0.35, 0.35) - 0.022 * (gs(z - 0.088, 0.006) + gs(z - 0.106, 0.006)) * u; };   // peito do pé mais fino em cima, arco por dentro, calcanhar firme e as dobras de onde o pé flexiona
    M.loft(couro, bt.a, { ...bo, seg: 26, ex: 2.35, sm: 2, def: couroDef, tint: (a, z) => 1 - 0.3 * clamp(-Math.sin(a) - 0.3) });
    M.loft([[lx, 0.07, -0.012, 0.0355, 0.049, O], [lx, 0.09, -0.009, 0.0372, 0.0478, O, 0.92, N], [lx, 0.106, -0.0055, 0.0378, 0.0468, O, 0.6, N], [lx, 0.1165, -0.0045, 0.0386, 0.0466, O, 0.32, N], [lx, 0.119, -0.0045, 0.0372, 0.0452, O, 0.32, N], [lx, 0.116, -0.005, 0.0335, 0.0405, O, 0.4, N]], malha, { seg: 24, sm: 2, rough: 0.85, capB: false, forma: (a, k, m, r) => { const q = Math.sin(a), h = smooth((k - 0.2) / 0.4); return [r[0] + Math.cos(a) * r[3], r[1] + h * (0.012 * pos(-q) ** 2 + 0.013 * pos(q) ** 3 - 0.009 * gs(q, 0.45)), r[2] + q * r[4] - h * 0.004 * pos(-q)]; }, tint: (a, y) => 1 - 0.14 * (0.5 + 0.5 * Math.sin(y * 900)) });   // sobe na língua e no tendão, desce no tornozelo. Os pesos seguem os do meião: com outros, ele fura a boca quando o pé dobra
    M.loft([[-0.0905, 0.0175, 0.008, 0.0055], [-0.086, 0.017, 0.0225, 0.0078], [-0.07, 0.0165, 0.0325, 0.0088], [-0.02, 0.0165, 0.0325, 0.0085], [0.05, 0.0165, 0.041, 0.0082], [0.11, 0.0165, 0.0475, 0.0082], [0.155, 0.0178, 0.0405, 0.008], [0.182, 0.0195, 0.0285, 0.0075], [0.196, 0.021, 0.0155, 0.0065], [0.2, 0.0215, 0.006, 0.0045]].map(([z, y, rx, ry]) => [bx(z), y, z, rx, ry, O]), bt.b, { ...bo, seg: 16, ex: 3, sm: 2, def: (a, z) => 1 - 0.13 * gs(z - 0.015, 0.035) * pos(-out(a)) });
    if (bt.asa && !lod) for (let i = 0; i < 4; i++) { const a = 0.28 + i * 0.27, l = 0.05 - i * 0.0065, y = 0.088 + i * 0.0105, z = -0.036; M.rigid(new THREE.SphereGeometry(1, 10, 8), i % 2 ? mix(bt.b, '#ffffff', 0.55) : bt.b, O, lx + g * (0.0458 - i * 0.0012), y + Math.sin(a) * l, z - Math.cos(a) * l, 0.0042, 0.0085, l, a, -g * 0.16, 0, 0.3); }   // asinhas no calcanhar, do lado de fora
    if (!lod) {
      // ponto do cabedal em (z, ângulo), afastado e: 0 é o lado de fora do eixo, PI/2 o peito do pé
      const noCouro = (z, a, e = 0) => { let i = 0; while (i < couro.length - 2 && z > couro[i + 1][2]) i++; const L = [couro[Math.max(0, i - 1)], couro[i], couro[i + 1], couro[Math.min(couro.length - 1, i + 2)]]; let b = 0, c = 1; for (let n = 0; n < 18; n++) { const t = (b + c) / 2; cat(...L.map((r) => r[2]), t) < z ? b = t : c = t; } const [X, Y, , rx, ry] = [0, 1, 2, 3, 4].map((j) => cat(...L.map((r) => r[j]), b)), m = couroDef(a, z), w = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 / 2.35); return [X + w(Math.cos(a)) * (rx * m + e), Y + w(Math.sin(a)) * (ry * m + e), z]; };
      M.loft([0.006, 0.03, 0.054, 0.078, 0.09].map((z, i) => { const c = noCouro(z, PI / 2); return [c[0], c[1] - 0.002, z, [0.011, 0.0125, 0.012, 0.0095, 0.004][i], 0.0038, O]; }), malha, { axis: 'z', seg: 10, sm: 2, rough: 0.85 });   // língua
      const fio = new Strands(), cl = rgb(lace); for (let i = 0; i < 5; i++) for (const q of i === 4 ? [1] : [1, -1]) { const z = 0.021 + i * 0.0145, L = []; for (let k = 0; k <= 6; k++) { const u = k / 3 - 1; L.push(noCouro(z + (i === 4 ? 0 : q * u * 0.0062), PI / 2 - u * 0.46, 0.0014 + (1 - Math.abs(u)) * (q > 0 ? 0.0032 : 0.0018) - (Math.abs(u) > 0.9 ? 0.002 : 0))); } fio.add(L, () => 0.0019, () => cl, { seg: 5, ref: [0, 1, 0.3] }); } M.rigid(fio.geo(), null, O, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0.8);
      for (const q of [-1, 1]) { const c = noCouro(0.018, PI / 2, 0.0035); M.rigid(new THREE.TorusGeometry(0.0085, 0.0016, 5, 12), lace, O, c[0] + q * 0.009, c[1], 0.017, 1, 0.6, 1, -1.15, 0, q * 0.3, 0.8);
        // faixa dos lados: uma lâmina colada no couro, sem espessura
        const nu = 14, P = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= 3; j++) { const u = i / nu, h = 0.2 * Math.pow(1 - u, 0.8) * smooth(u / 0.3) + 0.004, f = lerp(0.02, -0.34, u) + (j / 1.5 - 1) * h; P.push(...noCouro(lerp(-0.042, 0.096, u) - (j / 1.5 - 1) * 0.012 * (1 - u), q > 0 ? f : PI - f, 0.0012)); if (i < nu && j < 3) { const a = i * 4 + j, b = a + 4; ix.push(...(q > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); } }
        const F = new THREE.BufferGeometry(); F.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); F.setIndex(ix); F.computeVertexNormals(); M.rigid(F, bt.b, O, 0, 0, 0, 1, 1, 1, 0, 0, 0, bo.rough); }
      M.rigid(new THREE.BoxGeometry(0.011, 0.024, 0.0028), bt.b, O, lx, 0.117, -0.0555, 1, 1, 1, 0.12, 0, 0, 0.8);   // alça do calcanhar
      for (const [x, z] of [[-0.02, -0.064], [0.02, -0.064], [-0.02, -0.032], [0.02, -0.032], [-0.028, 0.062], [0.031, 0.062], [-0.031, 0.104], [0.035, 0.104], [-0.017, 0.147], [0.024, 0.147]]) M.rigid(new THREE.CylinderGeometry(0.0082, 0.0046, 0.0125, 8), mix(bt.b, '#808080', 0.25), O, lx + g * x + (z > 0 ? g * 0.004 : 0), 0.0065, z);
    }
  }
  M.loft([[0, 0.94, 0, 0.15, 0.098, 'hips'], [0, 0.915, 0, 0.165, 0.112, 'hips'], [0, 0.88, 0, 0.158, 0.117, 'hips'], [0, 0.84, 0, 0.11, 0.1, 'hips'], [0, 0.815, 0, 0.05, 0.07, 'hips']], kit.shorts, { seg: 28, ex: 2.3, sm: 2, rough: 0.72, tint: (a, y) => 1 - 0.35 * smooth((0.89 - y) / 0.06) });
  if (look.colar && look.colar !== 'none' && !kit.gloves) colar(M, look, fitR, lod); void skinD; return M.geo();
}
// Corrente: contorna o pescoço por fora da gola e deita no peito, seguindo a forma da camisa.
// O boneco leve também usa, com menos pontos: sem ela, a medalha sumia quando a câmera se afastava e voltava quando chegava perto
function colar(M, look, fit, lod) {
  const T = look.colar, An = CAMISA.slice(6).map(([, y, z, rx, rz]) => { const r = fit([0, y, z, rx, rz, 'chest']); return [r[1], r[2], r[3], r[4]]; });
  const frente = (x, y) => { let i = 0; while (i < An.length - 2 && y > An[i + 1][0]) i++; const A = An[i], B = An[i + 1], t = clamp((y - A[0]) / (B[0] - A[0])), rx = lerp(A[2], B[2], t), rz = lerp(A[3], B[3], t); return lerp(A[1], B[1], t) + rz * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / rx), 2.35)), 1 / 2.35); };
  if (T === 'medalha') return medalha(M, frente, fit, lod);
  const joia = T === 'diamante', baixo = T === 'contas' ? 0.085 : 0.115, N = lod ? 40 : T === 'contas' ? 160 : 240, R = T === 'contas' ? 0.005 : T === 'ouro' ? 0.0048 : 0.0036, cor = T === 'prata' || joia ? '#d5dae2' : T === 'contas' ? '#6b3d1e' : '#eab032', S = new Strands(), nk = fit([0, 1.51, 0, 1, 1, 'neck'])[3], pts = [];
  for (let k = 0; k <= N; k++) { const a = k / N * PI * 2, f = Math.max(0, -Math.cos(a)), x = Math.sin(a) * 0.082 * nk * (1 - 0.1 * f), y = 1.509 - baixo * Math.pow(f, 1.7), z0 = -0.013 - Math.cos(a) * 0.076 * nk; pts.push([x, y, f > 0 ? Math.max(frente(x, y) + R * 0.9 + 0.0025, lerp(z0, frente(x, y) + R * 0.9 + 0.0025, smooth(f * 1.7))) : z0]); }
  const elo = T === 'contas' ? 40 : 60; S.add(pts, lod ? () => R * 0.9 : (t) => R * (0.62 + 0.42 * Math.abs(Math.sin(t * PI * elo))), () => [1, 1, 1], { seg: lod ? 4 : 5, ref: [0, 0.35, 1] }); M.rigid(S.geo(), cor, 'chest', 0, 0, 0, 1, 1, 1, 0, 0, 0, T === 'contas' ? 0.5 : 0.22);
  if (joia) { const n = lod ? 0 : 48; for (let k = 0; k < n; k++) { const q = pts[Math.round(k / n * N)], f = Math.max(0, -Math.cos(k / n * PI * 2)); M.rigid(new THREE.IcosahedronGeometry(0.0042 + 0.0022 * f, 0), k % 2 ? '#eaf8ff' : '#cfe9ff', 'chest', q[0] * 1.01, q[1], q[2] + 0.003 * f, 1, 1, 1, k * 1.3, k * 0.7, 0, 0.03); } const py = 1.509 - baixo - 0.014, pz = frente(0, py) + 0.008; M.rigid(new THREE.IcosahedronGeometry(0.0135, 0), '#eaf8ff', 'chest', 0, py, pz, 0.85, 1.15, 0.6, -0.2, 0, 0, 0.03); return; }
  const y = 1.509 - baixo, z = frente(0, y - 0.018) + 0.0055, inc = -0.22;
  if (T === 'cruz') { M.rigid(new THREE.BoxGeometry(0.0085, 0.046, 0.005), cor, 'chest', 0, y - 0.025, z, 1, 1, 1, inc, 0, 0, 0.2); M.rigid(new THREE.BoxGeometry(0.031, 0.0085, 0.005), cor, 'chest', 0, y - 0.018, z - 0.0005, 1, 1, 1, inc, 0, 0, 0.2); }
  if (T === 'bola') { M.rigid(new THREE.IcosahedronGeometry(0.0165, lod ? 1 : 2), '#eab032', 'chest', 0, y - 0.018, z + 0.005, 1, 1, 0.8, 0, 0, 0, 0.18); if (!lod) for (let i = 0; i < 6; i++) { const a = i / 5 * PI * 2, k = i === 5 ? 0 : 1; M.rigid(new THREE.CircleGeometry(0.0048, 5), '#5a3a06', 'chest', Math.sin(a) * 0.0116 * k, y - 0.018 + Math.cos(a) * 0.0116 * k, z + 0.0186 - 0.0034 * k, 1, 1, 1, -Math.cos(a) * 0.62 * k, Math.sin(a) * 0.62 * k, 0, 0.35); } }
}
// Medalha: fita larga de duas cores e disco dourado com uma estrela em relevo
function medalha(M, frente, fit, lod) {
  const nk = fit([0, 1.51, 0, 1, 1, 'neck'])[3], S = new Strands(), pts = [], N = lod ? 40 : 160, baixo = 0.2, a0 = rgb('#1836b8'), b0 = rgb('#ffffff');
  for (let k = 0; k <= N; k++) { const a = k / N * PI * 2, f = Math.max(0, -Math.cos(a)), x = Math.sin(a) * 0.082 * nk * (1 - 0.55 * f), y = 1.509 - baixo * Math.pow(f, 1.25), z0 = -0.013 - Math.cos(a) * 0.076 * nk; pts.push([x, y, f > 0 ? Math.max(frente(x, y) + 0.0065, lerp(z0, frente(x, y) + 0.0065, smooth(f * 1.7))) : z0]); }
  S.add(pts, () => 0.003, (t, s, g) => (Math.abs(Math.cos(g)) > 0.5 ? a0 : b0), { seg: lod ? 6 : 12, flat: 3.6, rough: 0.6, ref: [0, 0.35, 1] }); M.rigid(S.geo(), null, 'chest', 0, 0, 0, 1, 1, 1, 0, 0, 0, 0.6);
  const y = 1.509 - baixo - 0.026, z = frente(0, y) + 0.0085, i = -0.1, ouro = '#f2b52c'; M.rigid(new THREE.CylinderGeometry(0.03, 0.03, 0.0055, lod ? 14 : 40), ouro, 'chest', 0, y, z, 1, 1, 1, PI / 2 + i, 0, 0, 0.2); if (lod) return; M.rigid(new THREE.TorusGeometry(0.0285, 0.0026, 8, 40), '#ffd56a', 'chest', 0, y, z + 0.0028, 1, 1, 1, i, 0, 0, 0.18); M.rigid(new THREE.TorusGeometry(0.0062, 0.0018, 6, 16), ouro, 'chest', 0, y + 0.0335, z + 0.001, 1, 1, 1, i, 0, 0, 0.2);
  for (let k = 0; k < 5; k++) { const t = k / 5 * PI * 2; M.rigid(new THREE.ConeGeometry(0.0068, 0.0165, 4), '#fff0b8', 'chest', -Math.sin(t) * 0.0088, y + Math.cos(t) * 0.0088, z + 0.0032, 1, 1, 0.4, 0, 0, t, 0.2); } M.rigid(new THREE.SphereGeometry(0.0068, 12, 8), '#fff0b8', 'chest', 0, y, z + 0.0032, 1, 1, 0.42, 0, 0, 0, 0.2);
}
// Golas V, polo e padre. O recorte da gola V e a carcela são pintados na textura da camisa
function gola(M, kit, col, fit, lod) {
  const T = kit.collar; if (!T || T === 'redonda') return; const nk = fit([0, 1.51, 0, 1, 1, 'neck'])[3], N = lod ? 20 : 56, C = [1, 1, 1];
  const faixa = (gap, prof, c) => M.rigid(grid(N, prof.length - 1, (u, w) => { const a = lerp(gap, PI * 2 - gap, u), [r, y, tip = 0, z = 0] = prof[Math.round(w * (prof.length - 1))], f = Math.pow(clamp((Math.cos(a) + 0.1) / 1.1), 2.2); return [Math.sin(a) * (0.0665 + r) * nk, y - tip * f, -0.013 + Math.cos(a) * (0.063 + r * 0.95) * nk + z * f, C, 0]; }), c, 'chest', 0, 0, 0, 1, 1, 1, 0, 0, 0, ROUGH.cloth);
  if (T === 'v') faixa(0.42, [[-0.004, 1.513], [0.001, 1.518], [0.006, 1.512, 0.004], [0.0125, 1.5, 0.01], [0.0135, 1.493, 0.014]], col);
  if (T === 'padre') faixa(0.09, [[-0.006, 1.512], [-0.007, 1.533], [-0.004, 1.536], [0.0005, 1.532], [0.0065, 1.507], [0.0125, 1.495]], col);
  if (T === 'polo') { faixa(0.1, [[-0.007, 1.508], [-0.007, 1.53], [-0.003, 1.535], [0.003, 1.531], [0.004, 1.51]], mix(col, '#000000', 0.14)); faixa(0.16, [[-0.004, 1.5345], [0.002, 1.536], [0.009, 1.529, 0.002, 0.001], [0.021, 1.514, 0.014, 0.006], [0.031, 1.5025, 0.034, 0.011], [0.033, 1.4985, 0.04, 0.0135], [0.0305, 1.4985, 0.038, 0.01]], col); }
}
// Tatuagem: película sobre o braço, com a arte em textura. lados: 'L', 'R' ou 'LR'
export function tatGeo(look, lados) {
  const M = new Mesher(0); M.fit = fitOf(look);
  for (const s of lados) M.loft([[(s === 'L' ? 1 : -1) * 0.205, 1.254, 0, 0.0462, 0.0518, 'arm' + s], ...bracoR(s).slice(2, PUNHO + 1)].map((r) => { r[3] += 0.0005; r[4] += 0.0005; return r; }), '#ffffff', { seg: 26, sm: 4, capA: false, capB: false, v: [0.905, 1.31], def: bracoDef(s === 'L' ? 1 : -1) });
  return M.geo();
}
export function tatMat(map) { const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: 0.5 }); m.onBeforeCompile = patchChar; return m; }

// ───── materiais ─────
let bumpT = null; // relevo de tecido: dobras largas e trama fina
function clothBump() {
  if (bumpT) return bumpT; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), im = g.createImageData(N, N), d = im.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * PI * 2, v = y / N, w = Math.sin(u * 3 + v * 9 + Math.sin(u * 2 + v * 14) * 1.3) * 0.5 + Math.sin(u * 7 - v * 17 + Math.sin(u * 3) * 1.6) * 0.3 + Math.sin(u * 13 + v * 28) * 0.12, k = 128 + 62 * w * (0.55 + 0.45 * Math.abs(v - 0.55) * 2) + ((x + y) % 2 ? 5 : -5); d.set([k, k, k, 255], (y * N + x) * 4); }
  g.putImageData(im, 0, 0); bumpT = new THREE.CanvasTexture(c); bumpT.wrapS = THREE.RepeatWrapping; bumpT.anisotropy = 4; return bumpT;
}
function patchChar(s) { // aspereza por vértice, luz de contorno e tom quente na passagem de sombra da pele
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aR;varying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vR;').replace('#include <roughnessmap_fragment>', 'float isHair=step(2.,vR),isSkin=step(1.,vR)*(1.-isHair);float roughnessFactor=isHair>.5?(vR>75.?.85:.6):vR-isSkin;')
    // acima de 2 é cabelo: riscos ao longo da mecha, que somem de longe para não cintilar
    .replace('#include <color_fragment>', `#include <color_fragment>
      if(vR>=2.){float fq=fwidth(vR),fs=sin(vR*31.)*.5+sin(vR*13.7+1.3)*.32+sin(vR*57.+.6)*.24;diffuseColor.rgb*=1.+.75*fs*(1.-smoothstep(.04,.2,fq));}`)
    .replace('#include <normal_fragment_maps>', `vec3 nGeo=normal;
      #include <normal_fragment_maps>
      if(!(dot(normal,normal)>.25&&dot(normal,normal)<4.))normal=nGeo; // o relevo pode dar 0/0 em pixels rasantes
      if(vR<1.){vec3 vv=normalize(vViewPosition);float nv=dot(normal,vv);if(nv<0.)normal=normalize(normal-2.*nv*vv);} // com o braço erguido, o pano da axila fica com a normal virada para trás e brilhava como um remendo cinza`)
    .replace('#include <opaque_fragment>', `float fz=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=diffuseColor.rgb*fz*mix(vec3(.16,.18,.22),vec3(.26,.17,.13),isSkin)*(.35+ambientLightColor*.35);
      #if NUM_DIR_LIGHTS>0
      float wr=dot(normal,directionalLights[0].direction);outgoingLight+=isSkin*diffuseColor.rgb*directionalLights[0].color*vec3(.06,.018,.009)*smoothstep(-.45,.05,wr)*(1.-smoothstep(.05,.55,wr));
      #endif
      outgoingLight=clamp(outgoingLight,vec3(0.),vec3(6.));
      #include <opaque_fragment>`);
}
// uB faz o bico: junta os cantos da boca e leva os lábios para a frente
// Expressão: o rosto é uma peça só, então quem se mexe é o lugar dos pontos. uE = boca aberta, sorriso (negativo entristece), sobrancelha (negativo é bravo, positivo é aflito) e sobrancelhas para cima.
// Entre os lábios os pontos se afastam; a pele esticada ali vira o escuro da boca, com os dentes em cima. Parado (tudo zero) não custa conta
function patchRosto(s) {
  patchChar(s); s.uniforms.uE = this.userData.uE; s.uniforms.uB = this.userData.uB;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uE;uniform float uB;varying vec3 vB;float gE(float x,float k){return exp(-x*x/(k*k));}').replace('#include <begin_vertex>', `#include <begin_vertex>
    vB=vec3(0.,9.,0.);if((uE!=vec4(0.)||uB>0.)&&position.z>.03){float ax=abs(position.x),y=position.y-CY_,b=y-.0042*pow(min(1.15,ax/.0235),2.)+.0484,fr=smoothstep(.03,.062,position.z);
      float larg=sqrt(max(0.,1.-ax*ax/.00058)),q=smoothstep(.0012,-.0012,b);
      float abre=fr*uE.x*(.0025*larg*smoothstep(-.0008,.002,b)*gE(b,.012)-.0185*q*mix(larg,1.-smoothstep(.045,.08,ax),smoothstep(-.008,-.03,b)));transformed.y+=abre;vB=vec3(position.x,b+abre,1.);
      float c=gE(ax-.0245,.0125)*gE(b,.0135)*fr;transformed.y+=c*uE.y*.0066;transformed.x+=sign(position.x)*c*uE.y*.0032;transformed.y+=uE.y*max(0.,uE.y)*.0022*gE(ax-.04,.016)*gE(y+.012,.014)*fr;
      float s=gE(y-.036,.0125)*fr;transformed.y+=s*(uE.z*.0072*(gE(ax-.012,.013)-.45*gE(ax-.044,.012))+uE.w*.0056*smoothstep(.058,.03,ax));
      if(uB>0.){float k=uB*fr,gx=gE(ax,.0145),gy=gE(b,.0125),g=k*gx*gy;transformed.x-=position.x*k*.5*gE(b,.017)*smoothstep(.05,.024,ax);transformed.z+=.021*g;transformed.y+=.0045*k*gx*(smoothstep(0.,.006,b)*gE(b-.007,.008)-smoothstep(0.,-.006,b)*gE(b+.008,.008));
        vec3 dn=vec3(position.x/.00021,b/.000156,0.)*.021*g*.55;
        #ifdef USE_SKINNING
        dn=(skinMatrix*vec4(dn,0.)).xyz;
        #endif
        vNormal=normalize(vNormal+normalMatrix*dn);}}`.replace('CY_', CY.toFixed(4)));
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uE;varying vec3 vB;').replace('#include <opaque_fragment>', `if(uE.x>.02&&vB.z>.99&&vR>=1.&&vR<2.){float l=sqrt(max(0.,1.-vB.x*vB.x/.00054)),c=uE.x*.0024*l+.0002,h=uE.x*.0205*l+.0002,t=(c-vB.y)/h,e=smoothstep(0.,.0007,c-vB.y)*smoothstep(0.,.0007,h-c+vB.y);if(l>0.){float d=smoothstep(.02,.08,t)*smoothstep(.36,.3,t)*smoothstep(.0185,.016,abs(vB.x)),g=smoothstep(.62,.8,t);outgoingLight=mix(outgoingLight,mix(mix(vec3(.03,.005,.005),vec3(.2,.04,.04),g),vec3(.6,.58,.54)*(ambientLightColor+.35),d),e);}}
      #include <opaque_fragment>`);
}
export function charMats(shirtMap) {
  const body = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 0.6 }), shirt = new THREE.MeshStandardMaterial({ map: shirtMap, vertexColors: true, envMapIntensity: 0.5, bumpMap: clothBump(), bumpScale: 2.2 }), head = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 0.6, side: THREE.DoubleSide });
  for (const m of [body, shirt]) m.onBeforeCompile = patchChar; head.userData.uE = { value: new THREE.Vector4() }; head.userData.uB = { value: 0 }; head.onBeforeCompile = patchRosto; return { body, shirt, head };
}
