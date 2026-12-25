// Personagem procedural com esqueleto: malha contínua por anéis, roupas, rosto, cabelo e cinemática inversa.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shirtTex, mix } from './tex.js';
import { clamp, lerp, smooth } from './util.js';

const BONES = [ // nome, pai, posição absoluta na pose de repouso
  ['hips', null, 0, 0.96, 0], ['spine', 'hips', 0, 1.1, 0], ['chest', 'spine', 0, 1.28, 0], ['neck', 'chest', 0, 1.475, 0], ['head', 'neck', 0, 1.525, 0.01],
  ['armL', 'chest', 0.205, 1.44, 0], ['foreL', 'armL', 0.205, 1.155, 0], ['handL', 'foreL', 0.205, 0.9, 0],
  ['armR', 'chest', -0.205, 1.44, 0], ['foreR', 'armR', -0.205, 1.155, 0], ['handR', 'foreR', -0.205, 0.9, 0],
  ['thighL', 'hips', 0.098, 0.93, 0], ['shinL', 'thighL', 0.098, 0.5, 0], ['footL', 'shinL', 0.098, 0.085, 0],
  ['thighR', 'hips', -0.098, 0.93, 0], ['shinR', 'thighR', -0.098, 0.5, 0], ['footR', 'shinR', -0.098, 0.085, 0],
];
const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
export const LEN = { arm: [0.285, 0.255 + 0.075], leg: [0.43, 0.415] };

class Mesher {
  constructor() { this.p = []; this.uv = []; this.c = []; this.si = []; this.sw = []; this.i = []; this.n = []; }
  // anel: [cx, cy, cz, rx, rz, osso, peso, osso2]
  loft(rings, color, { seg = 14, ex = 2, axis = 'y', capA = true, capB = true, v } = {}) {
    const col = new THREE.Color(color), base = this.p.length / 3, all = [...rings];
    if (capA) all.unshift([...rings[0].slice(0, 3), 1e-4, 1e-4, ...rings[0].slice(5)]);
    if (capB) all.push([...rings[rings.length - 1].slice(0, 3), 1e-4, 1e-4, ...rings[rings.length - 1].slice(5)]);
    const P = [], y0 = rings[0][1], y1 = rings[rings.length - 1][1];
    for (const r of all) for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
      const X = r[3] * Math.sign(c) * Math.pow(Math.abs(c), 2 / ex), Z = r[4] * Math.sign(q) * Math.pow(Math.abs(q), 2 / ex);
      P.push(axis === 'y' ? [r[0] + X, r[1], r[2] + Z] : [r[0] + X, r[1] + Z, r[2]]);
      this.uv.push(1 - s / seg, v ? (r[1] - v[0]) / (v[1] - v[0]) : (r[1] - y0) / (y1 - y0 || 1));
      this.c.push(col.r, col.g, col.b);
      const w = r[6] ?? 1; this.si.push(BI[r[5]], BI[r[7] ?? r[5]], 0, 0); this.sw.push(w, 1 - w, 0, 0);
    }
    const W = seg + 1, idx = [], N = P.map(() => new THREE.Vector3()), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (let r = 0; r < all.length - 1; r++) for (let s = 0; s < seg; s++) { const a = r * W + s, b = a + 1, c = a + W, d = c + 1; idx.push([a, c, b], [b, c, d]); }
    let sign = 0;
    for (const t of idx) {
      A.set(...P[t[0]]); B.set(...P[t[1]]).sub(A); C.set(...P[t[2]]).sub(A); B.cross(C); if (B.lengthSq() < 1e-14) continue;
      t.forEach((k) => N[k].add(B)); const r = all[(t[0] / W) | 0];
      sign += B.x * (P[t[0]][0] - r[0]) + (axis === 'y' ? B.z * (P[t[0]][2] - r[2]) : B.y * (P[t[0]][1] - r[1]));
    }
    const f = sign < 0 ? -1 : 1;
    for (let r = 0; r < all.length; r++) { const a = N[r * W], b = N[r * W + seg]; a.add(b); b.copy(a); }
    P.forEach((p, k) => { this.p.push(...p); const n = N[k].normalize().multiplyScalar(f); this.n.push(n.x, n.y, n.z); });
    for (const t of idx) f > 0 ? this.i.push(base + t[0], base + t[1], base + t[2]) : this.i.push(base + t[0], base + t[2], base + t[1]);
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.uv, 2)); g.setAttribute('color', F(this.c, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', F(this.sw, 4)); g.setIndex(this.i); return g;
  }
}

function part(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo, m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  g.applyMatrix4(m); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const capSphere = (r, from, to) => new THREE.SphereGeometry(r, 20, 14, 0, Math.PI * 2, from, to);
// Calota de cabelo: esfera recortada pela linha da testa
function hairShell(color, grow, front, side, back, rough = 0) {
  const g = new THREE.SphereGeometry(0.108, 44, 34), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = z / 0.108, lim = f > 0 ? lerp(side, front, Math.pow(f, 0.8)) : lerp(side, back, -f);
    const k = lerp(0.86, 1 + grow, smooth((y / 0.108 - lim + 0.1) / 0.16)), q = 1 + rough * Math.sin(x * 190) * Math.sin(y * 170) * Math.sin(z * 180);
    p.setXYZ(i, x * k * 0.95 * q, y * k * 1.14 * q, z * k * 1.03 * q);
  }
  g.computeVertexNormals(); return part(g, color, 0, 0.13, 0);
}

function headGeo(L) {
  const G = [], skin = L.skinC, dark = mix(skin, '#200a05', 0.35), H = L.hairC, cy = 0.13;
  const sk = new THREE.SphereGeometry(0.105, 26, 20), p = sk.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) * 0.93, y = p.getY(i) * 1.16, z = p.getZ(i) * 1.02; const d = clamp(-y / 0.12);
    x *= 1 - 0.3 * d * d; z = z * (1 - 0.18 * d) + 0.016 * d; if (z > 0 && y > 0.03) z *= 0.97;
    p.setXYZ(i, x, y, z);
  }
  sk.computeVertexNormals(); G.push(part(sk, skin, 0, cy, 0));
  for (const s of [-1, 1]) {
    G.push(part(ball(0.022, 8, 8), skin, s * 0.099, cy - 0.005, -0.004, 0.5, 1.2, 0.9));
    G.push(part(ball(0.0155, 12, 10), '#efece4', s * 0.036, cy + 0.016, 0.088, 1.15, 0.85, 0.7));
    G.push(part(ball(0.0108, 10, 8), '#20140d', s * 0.035, cy + 0.016, 0.0965, 1, 1, 0.55));
    G.push(part(new THREE.BoxGeometry(0.036, 0.0075, 0.012), L.hair === 'none' && L.acc !== 'lucha' ? '#2a1a12' : H, s * 0.037, cy + 0.04, 0.0955, 1, 1, 1, 0, s * 0.28, s * 0.1));
  }
  G.push(part(ball(0.017, 10, 8), mix(skin, '#c0503a', 0.08), 0, cy - 0.012, 0.106, 0.85, 1.25, 1));
  G.push(part(new THREE.TorusGeometry(0.03, 0.0044, 6, 14, Math.PI * 0.62), mix(skin, '#6a1a1c', 0.6), 0, cy - 0.028, 0.0965, 1, 0.85, 1, 0.12, 0, Math.PI * 1.19));
  const hr = L.hair, sh = mix(H, '#000000', 0.1);
  if (hr === 'short') G.push(hairShell(H, 0.09, 0.42, -0.05, -0.55), part(ball(0.05, 12, 8), sh, 0.01, cy + 0.108, 0.045, 1.35, 0.55, 0.9));
  if (hr === 'buzz') G.push(hairShell(mix(H, skin, 0.35), 0.025, 0.46, 0, -0.5));
  if (hr === 'afro') { G.push(hairShell(H, 0.55, 0.36, -0.15, -0.5, 0.03)); }
  if (hr === 'mohawk') { G.push(hairShell(mix(H, skin, 0.6), 0.02, 0.46, 0.05, -0.4)); for (let i = 0; i < 9; i++) { const a = -0.75 + i * 0.29; G.push(part(new THREE.ConeGeometry(0.024, 0.08, 7), H, 0, cy + Math.cos(a) * 0.148, -Math.sin(a) * 0.13, 0.8, 1, 1.3, -a, 0, 0)); } }
  if (hr === 'dreads') { G.push(hairShell(H, 0.1, 0.42, 0, -0.5, 0.03)); for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 1.5 - Math.PI * 0.25 + Math.PI, l = 0.13 + ((i * 7) % 5) * 0.012; G.push(part(new THREE.CapsuleGeometry(0.0125, l, 3, 6), i % 3 ? H : sh, Math.cos(a) * 0.1, cy - 0.02 - (i % 2) * 0.02, Math.sin(a) * 0.1 - 0.012, 1, 1, 1, Math.sin(a) * -0.2, 0, Math.cos(a) * 0.2)); } }
  if (hr === 'long') G.push(hairShell(H, 0.12, 0.4, -0.35, -1.1), part(ball(0.1, 14, 12), H, 0, cy - 0.1, -0.055, 1.08, 1.35, 0.55));
  if (hr === 'pony' || hr === 'bun') { G.push(hairShell(H, 0.07, 0.44, 0, -0.5)); if (hr === 'bun') G.push(part(ball(0.045), H, 0, cy + 0.09, -0.1)); else G.push(part(ball(0.03), sh, 0, cy + 0.06, -0.12), part(new THREE.CapsuleGeometry(0.028, 0.18, 4, 10), H, 0, cy - 0.045, -0.15, 1, 1, 0.8, 0.15)); }
  if (hr === 'triangle') { G.push(hairShell(mix(H, skin, 0.72), 0.015, 0.46, 0, -0.5)); G.push(part(capSphere(0.112, 0, 0.8), H, 0, cy + 0.012, 0.012, 0.75, 1.13, 1, 0.75)); }
  const bd = L.beard;
  if (bd === 'full') { const g = new THREE.SphereGeometry(0.107, 22, 16), q = g.attributes.position; for (let i = 0; i < q.count; i++) { let x = q.getX(i), y = q.getY(i), z = q.getZ(i); const on = y < -0.028 && z > -0.03 && !(Math.abs(x) < 0.028 && y > -0.052 && z > 0); const d = clamp(-y / 0.108), k = on ? 1.075 : 0.8; q.setXYZ(i, x * 0.93 * (1 - 0.28 * d * d) * k, y * 1.16 * k, (z * 1.02 * (1 - 0.18 * d) + 0.018 * d) * k); } g.computeVertexNormals(); G.push(part(g, H, 0, cy, 0)); }
  if (bd === 'mustache' || bd === 'goatee' || bd === 'full') G.push(part(new THREE.CapsuleGeometry(0.0075, 0.045, 3, 6), H, 0, cy - 0.038, 0.1, 1, 1, 1, 0, 0, Math.PI / 2));
  if (bd === 'goatee') G.push(part(ball(0.022, 10, 8), H, 0, cy - 0.092, 0.086, 1, 1.1, 0.8));
  const ac = L.acc, tint = L.accC || '#ffffff';
  if (ac === 'band') G.push(part(new THREE.CylinderGeometry(0.109, 0.111, 0.026, 24, 1, true), tint, 0, cy + 0.058, 0.0, 0.96, 1, 1.03, -0.1));
  if (ac === 'glasses') { for (const s of [-1, 1]) { G.push(part(new THREE.TorusGeometry(0.027, 0.0045, 6, 16), '#16181f', s * 0.037, cy + 0.015, 0.108), part(new THREE.CircleGeometry(0.026, 16), '#7fd0ff', s * 0.037, cy + 0.015, 0.1075), part(new THREE.BoxGeometry(0.005, 0.01, 0.12), '#16181f', s * 0.1, cy + 0.02, 0.05)); } }
  if (ac === 'mask' || ac === 'lucha') {
    const g = new THREE.SphereGeometry(0.1085, 24, 18), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i); const eye = z > 0 && Math.abs(Math.abs(x) - 0.038) < 0.024 && Math.abs(y - 0.013) < 0.017, on = ac === 'lucha' ? !eye && !(z > 0 && Math.abs(x) < 0.03 && y < -0.035 && y > -0.07) : z > 0.03 && y > -0.045 && y < 0.07 && !eye; const d = clamp(-y / 0.108), k = on ? 1.03 : 0.8; q.setXYZ(i, x * 0.95 * (1 - 0.28 * d * d) * k, y * 1.17 * k, (z * 1.04 * (1 - 0.18 * d) + 0.017 * d) * k); }
    g.computeVertexNormals(); G.push(part(g, ac === 'lucha' ? tint : '#23252d', 0, cy, 0));
    if (ac === 'lucha') G.push(part(new THREE.ConeGeometry(0.03, 0.09, 4), '#ff5fa2', 0, cy + 0.105, 0.055, 1, 1, 0.3, 0.4));
  }
  if (ac === 'cap') G.push(part(capSphere(0.119, 0, Math.PI * 0.5), tint, 0, cy + 0.05, -0.004, 0.95, 0.9, 1.05), part(new THREE.CylinderGeometry(0.085, 0.085, 0.008, 20, 1, false, -Math.PI / 2, Math.PI), tint, 0, cy + 0.055, 0.085, 1, 1, 1.15, 0.12));
  if (ac === 'crown') { G.push(part(new THREE.CylinderGeometry(0.092, 0.086, 0.035, 20, 1, true), '#f2c230', 0, cy + 0.125, -0.01)); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; G.push(part(new THREE.ConeGeometry(0.017, 0.045, 5), '#f2c230', Math.cos(a) * 0.09, cy + 0.158, Math.sin(a) * 0.09 - 0.01), part(ball(0.0085, 6, 6), i % 2 ? '#e8402f' : '#28b7ff', Math.cos(a) * 0.093, cy + 0.128, Math.sin(a) * 0.093 - 0.01)); } }
  return mergeGeometries(G.map((g) => { g.deleteAttribute('uv'); return g; }));
}

// look: {skinC, hair, hairC, beard, acc, accC, extra}; kit: {pat,a,b,shorts,socks,sockB,boots:{a,b},number,name,gloves,long}
export class Human {
  constructor(look, kit, scale = 1) {
    this.group = new THREE.Group(); this.scale = scale; this.bones = {};
    const list = BONES.map(([n, par, x, y, z]) => { const b = new THREE.Bone(); b.name = n; this.bones[n] = b; const q = par && BONES[BI[par]]; b.position.set(x - (q ? q[2] : 0), y - (q ? q[3] : 0), z - (q ? q[4] : 0)); if (par) this.bones[par].add(b); return b; });
    this.rest = BONES.map((b, i) => list[i].position.clone());
    this.root = new THREE.Group(); this.root.scale.setScalar(scale); this.root.add(list[0]); this.group.add(this.root);
    this.root.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(list); this.list = list;
    this.dress(look, kit); this.pose = {};
  }
  dress(look, kit) {
    for (const m of this.meshes || []) { m.removeFromParent(); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); }
    const M = new Mesher(), S = new Mesher(), sk = look.skinC, long = kit.long || look.extra === 'sleeves';
    S.loft([[0, 0.9, 0, 0.176, 0.126, 'hips'], [0, 0.98, 0, 0.17, 0.122, 'hips', 0.7, 'spine'], [0, 1.08, 0, 0.163, 0.116, 'spine', 0.8, 'hips'], [0, 1.2, 0, 0.176, 0.12, 'spine', 0.4, 'chest'], [0, 1.32, 0, 0.198, 0.128, 'chest'], [0, 1.4, 0, 0.206, 0.123, 'chest'], [0, 1.45, 0, 0.19, 0.108, 'chest'], [0, 1.482, -0.004, 0.135, 0.085, 'chest'], [0, 1.505, 0, 0.075, 0.07, 'chest', 0.6, 'neck']], '#ffffff', { seg: 24, ex: 2.5, v: [0.9, 1.505] });
    M.loft([[0, 1.44, -0.004, 0.085, 0.07, 'chest'], [0, 1.49, -0.002, 0.066, 0.062, 'neck', 0.5, 'chest'], [0, 1.53, 0.002, 0.058, 0.06, 'neck'], [0, 1.6, 0.008, 0.056, 0.06, 'head']], sk);
    const slv = kit.pat === 'solid' || kit.pat === 'stripes' || kit.pat === 'pin' ? kit.a : kit.b;
    for (const s of ['L', 'R']) {
      const g = s === 'L' ? 1 : -1, ax = g * 0.205, lx = g * 0.098, A = 'arm' + s, F = 'fore' + s, H = 'hand' + s, T = 'thigh' + s, N = 'shin' + s, O = 'foot' + s;
      M.loft([[ax - g * 0.05, 1.488, 0, 0.03, 0.045, 'chest'], [ax - g * 0.022, 1.478, 0, 0.055, 0.062, A, 0.55, 'chest'], [ax, 1.45, 0, 0.066, 0.07, A, 0.85, 'chest'], [ax, 1.4, 0, 0.066, 0.069, A], [ax, 1.32, 0, 0.062, 0.064, A], [ax, 1.235, 0, 0.066, 0.068, A]], slv, { seg: 16 });
      M.loft([[ax, 1.236, 0, 0.068, 0.07, A], [ax, 1.222, 0, 0.068, 0.07, A]], kit.pat === 'solid' ? kit.b : kit.a, { seg: 16 });
      const armC = long ? slv : sk, wr = look.extra === 'wrist';
      M.loft([[ax, 1.27, 0, 0.046, 0.048, A], [ax, 1.2, 0, 0.043, 0.045, A], [ax, 1.155, 0, 0.039, 0.041, A, 0.5, F], [ax, 1.1, 0, 0.041, 0.042, F], [ax, 1.0, 0, 0.034, 0.034, F], [ax, 0.915, 0, 0.026, 0.028, F]].map((r) => { if (long) { r[3] += 0.007; r[4] += 0.007; } return r; }), armC);
      if (wr) M.loft([[ax, 0.985, 0, 0.037, 0.038, F], [ax, 0.93, 0, 0.034, 0.036, F]], look.accC || '#ffffff');
      if (look.extra === 'captain' && s === 'L') M.loft([[ax, 1.33, 0, 0.069, 0.071, A], [ax, 1.27, 0, 0.07, 0.072, A]], '#ffd21f', { seg: 16 });
      if (kit.gloves) {
        const gl = kit.gloves, z = 0.004;
        M.loft([[ax, 0.945, 0, 0.041, 0.042, F], [ax, 0.9, 0, 0.044, 0.044, H]], gl.b);
        M.loft([[ax, 0.905, z, 0.04, 0.034, H], [ax, 0.86, z, 0.056, 0.034, H], [ax, 0.8, z, 0.063, 0.034, H], [ax, 0.75, z, 0.06, 0.03, H], [ax, 0.71, z, 0.05, 0.026, H], [ax, 0.69, z, 0.03, 0.02, H]], gl.a, { ex: 2.6 });
        M.loft([[ax - g * 0.045, 0.875, 0.015, 0.018, 0.02, H], [ax - g * 0.075, 0.83, 0.024, 0.02, 0.021, H], [ax - g * 0.085, 0.785, 0.028, 0.014, 0.016, H]], gl.a, { seg: 8 });
      } else {
        M.loft([[ax, 0.925, 0, 0.026, 0.026, F, 0.5, H], [ax, 0.885, 0, 0.022, 0.034, H], [ax, 0.84, 0.002, 0.021, 0.042, H], [ax, 0.79, 0.004, 0.02, 0.04, H], [ax, 0.745, 0.008, 0.016, 0.032, H], [ax, 0.73, 0.01, 0.01, 0.02, H]], sk);
        M.loft([[ax, 0.885, 0.03, 0.012, 0.014, H], [ax - g * 0.012, 0.845, 0.052, 0.012, 0.013, H], [ax - g * 0.016, 0.81, 0.058, 0.009, 0.01, H]], sk, { seg: 8 });
      }
      M.loft([[lx, 0.76, 0, 0.082, 0.086, T], [lx, 0.64, 0, 0.069, 0.073, T], [lx, 0.55, 0.004, 0.058, 0.062, T], [lx, 0.5, 0.008, 0.053, 0.058, T, 0.5, N], [lx, 0.45, 0.002, 0.05, 0.054, N], [lx, 0.4, -0.006, 0.055, 0.06, N]], sk);
      const sh = kit.shorts;
      M.loft([[lx * 0.98, 0.955, 0, 0.09, 0.118, 'hips'], [lx, 0.9, 0, 0.096, 0.115, 'hips', 0.45, T], [lx, 0.84, 0, 0.099, 0.112, T, 0.85, 'hips'], [lx * 1.03, 0.74, 0, 0.099, 0.107, T], [lx * 1.05, 0.64, 0, 0.1, 0.106, T]], sh, { seg: 18, ex: 2.2 });
      M.loft([[lx * 1.05, 0.655, 0, 0.1015, 0.1075, T], [lx * 1.05, 0.638, 0, 0.1015, 0.1075, T]], mix(sh, '#ffffff', 0.35), { seg: 18, ex: 2.2 });
      const so = kit.socks, sb = kit.sockB || mix(so, '#ffffff', 0.6);
      M.loft([[lx, 0.44, -0.002, 0.054, 0.058, N], [lx, 0.38, -0.01, 0.059, 0.064, N], [lx, 0.3, -0.011, 0.056, 0.061, N], [lx, 0.2, -0.004, 0.044, 0.048, N], [lx, 0.1, 0, 0.038, 0.042, N, 0.5, O]], so, { seg: 16 });
      M.loft([[lx, 0.435, -0.002, 0.0565, 0.0605, N], [lx, 0.4, -0.007, 0.0595, 0.0645, N]], sb, { seg: 16 });
      const bt = kit.boots || { a: '#18181b', b: '#ffffff' };
      M.loft([[lx, 0.05, -0.078, 0.022, 0.026, O], [lx, 0.056, -0.06, 0.034, 0.042, O], [lx, 0.06, -0.02, 0.038, 0.05, O], [lx, 0.054, 0.03, 0.04, 0.044, O], [lx, 0.044, 0.085, 0.045, 0.035, O], [lx, 0.038, 0.13, 0.043, 0.029, O], [lx, 0.034, 0.165, 0.032, 0.022, O], [lx, 0.032, 0.182, 0.016, 0.013, O]], bt.a, { axis: 'z', seg: 14, ex: 2.3 });
      M.loft([[lx, 0.09, 0, 0.041, 0.047, O], [lx, 0.115, 0, 0.041, 0.046, O, 0.5, N]], bt.b);
      M.loft([[lx, 0.014, -0.082, 0.026, 0.008, O], [lx, 0.014, 0.03, 0.04, 0.009, O], [lx, 0.014, 0.12, 0.046, 0.009, O], [lx, 0.016, 0.186, 0.02, 0.008, O]], bt.b, { axis: 'z', seg: 10 });
      M.loft([[lx + g * 0.004, 0.056, 0.0, 0.0395, 0.02, O], [lx + g * 0.004, 0.053, 0.05, 0.0425, 0.018, O]], bt.b, { axis: 'z', seg: 12, ex: 3 });
    }
    M.loft([[0, 0.99, 0, 0.158, 0.114, 'hips'], [0, 0.9, 0, 0.172, 0.12, 'hips'], [0, 0.85, 0, 0.12, 0.1, 'hips']], kit.shorts, { seg: 20, ex: 2.4 });
    const mk = (geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; this.root.add(m); m.bind(this.skeleton, new THREE.Matrix4()); return m; };
    const saved = this.list.map((b) => [b.position.clone(), b.quaternion.clone()]);
    this.list.forEach((b, i) => { b.position.copy(this.rest[i]); b.quaternion.identity(); });
    const body = mk(M.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, envMapIntensity: 0.55 }));
    const shirt = mk(S.geo(), new THREE.MeshStandardMaterial({ map: shirtTex(kit), roughness: 0.78, envMapIntensity: 0.5 }));
    const head = new THREE.Mesh(headGeo(look), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.55 }));
    head.castShadow = true; this.bones.head.add(head); this.meshes = [body, shirt, head];
    this.list.forEach((b, i) => { b.position.copy(saved[i][0]); b.quaternion.copy(saved[i][1]); });
  }
  dispose() { this.group.removeFromParent(); for (const m of this.meshes) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } }
  // Aplica pose: { osso: [x,y,z] }, hy = altura do quadril; w mistura com a pose atual
  set(p, w = 1) {
    for (const b of this.list) { const r = p[b.name] || ZERO; E.set(r[0], r[1], r[2], 'YXZ'); Q.setFromEuler(E); w >= 1 ? b.quaternion.copy(Q) : b.quaternion.slerp(Q, w); }
    const h = this.bones.hips.position, y = p.hy ?? 0.95, x = p.hx || 0, z = p.hz || 0;
    if (w >= 1) h.set(x, y, z); else { h.x = lerp(h.x, x, w); h.y = lerp(h.y, y, w); h.z = lerp(h.z, z, w); }
    for (const s of ['L', 'R']) { this.bones['fore' + s].position.y = -0.285; this.bones['hand' + s].position.y = -0.255; this.bones['shin' + s].position.y = -0.43; this.bones['foot' + s].position.y = -0.415; }
    this.root.updateWorldMatrix(true, true);
  }
  // IK de dois ossos. kind 'arm' | 'leg'; alvo e polo em coordenadas do mundo.
  ik(kind, side, target, pole, w = 1) {
    const arm = kind === 'arm', up = this.bones[(arm ? 'arm' : 'thigh') + side], lo = this.bones[(arm ? 'fore' : 'shin') + side];
    let [l1, l2] = LEN[kind]; const par = up.parent; par.updateWorldMatrix(true, false);
    T.copy(target); par.worldToLocal(T); T.sub(up.position); PO.copy(pole); par.worldToLocal(PO); PO.sub(up.position);
    let d = T.length(); const max = l1 + l2, k = clamp(d / (max * 0.998), 1, 1.17); l1 *= k; l2 *= k;
    lo.position.y = -l1; this.bones[(arm ? 'hand' : 'foot') + side].position.y = -(arm ? 0.255 : 0.415) * k;
    d = clamp(d, Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.999); T.normalize();
    PO.addScaledVector(T, -PO.dot(T)); if (PO.lengthSq() < 1e-8) PO.set(0, 0, arm ? -1 : 1); PO.normalize();
    const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), s = Math.sqrt(1 - c * c);
    DU.copy(T).multiplyScalar(c).addScaledVector(PO, s);
    DL.copy(T).multiplyScalar(d).addScaledVector(DU, -l1).normalize();
    const ang = Math.acos(clamp(DU.dot(DL), -1, 1));
    Y.copy(DU).negate(); Z.copy(PO).negate().addScaledVector(DU, PO.dot(DU)); if (!arm) Z.negate(); Z.normalize(); X.crossVectors(Y, Z);
    MX.makeBasis(X, Y, Z); Q.setFromRotationMatrix(MX); up.quaternion.slerp(Q, w);
    E.set(arm ? -ang : ang, 0, 0); Q.setFromEuler(E); lo.quaternion.slerp(Q, w);
    up.updateWorldMatrix(false, true);
  }
  // Mantém o pé paralelo ao chão, apontando para yaw
  flat(side, yaw = 0, pitch = 0) {
    const f = this.bones['foot' + side]; f.parent.getWorldQuaternion(Q).invert(); E.set(pitch, yaw, 0, 'YXZ'); Q2.setFromEuler(E); f.quaternion.copy(Q.multiply(Q2)); f.updateWorldMatrix(false, true);
  }
}
const ZERO = [0, 0, 0], E = new THREE.Euler(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), T = new THREE.Vector3(), PO = new THREE.Vector3(), DU = new THREE.Vector3(), DL = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), MX = new THREE.Matrix4();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const mixPose = (a, b, t) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k] ?? (typeof b[k] === 'number' ? (k === 'hy' ? 0.95 : 0) : ZERO), y = b[k] ?? (typeof a[k] === 'number' ? (k === 'hy' ? 0.95 : 0) : ZERO); o[k] = typeof x === 'number' ? lerp(x, y, t) : x.map((v, i) => lerp(v, y[i], t)); } return o; };
const track = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return mixPose(keys[i - 1][1], keys[i][1], smooth((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))); return keys[keys.length - 1][1]; };

export const idlePose = (t, ph = 0) => { const b = Math.sin(t * 1.9 + ph); return { hy: 0.948 + b * 0.003, spine: [0.03 + b * 0.012, 0, 0], chest: [0.02 + b * 0.015, 0, 0], head: [-0.03, Math.sin(t * 0.5 + ph) * 0.12, 0], armL: [0.05, 0, 0.16 + b * 0.02], armR: [0.05, 0, -0.16 - b * 0.02], foreL: [-0.28, 0, 0], foreR: [-0.28, 0, 0], thighL: [-0.05, 0, 0.09], thighR: [-0.05, 0, -0.09], shinL: [0.08, 0, 0], shinR: [0.08, 0, 0] }; };
const hipsPose = (t) => ({ ...idlePose(t), armL: [0.35, 0, 0.72], armR: [0.35, 0, -0.72], foreL: [-1.0, 0, -1.25], foreR: [-1.0, 0, 1.25], thighR: [-0.12, 0, -0.16], thighL: [0.02, 0, 0.12] });
const runPose = (p, k = 1) => { const s = Math.sin(p), c = Math.cos(p), th = (v) => -0.35 * k - v * 0.75 * k, sh = (v) => 0.45 * k + clamp(v) * 1.15 * k; return { hy: 0.92 - Math.abs(c) * 0.03 + 0.02, spine: [0.16 * k, s * 0.12, 0], chest: [0.08, s * 0.16, 0], head: [-0.05, -s * 0.2, 0], thighL: [th(s), 0, 0.04], thighR: [th(-s), 0, -0.04], shinL: [sh(-Math.cos(p + 0.5)), 0, 0], shinR: [sh(Math.cos(p + 0.5)), 0, 0], armL: [s * 0.9 * k, 0, 0.2], armR: [-s * 0.9 * k, 0, -0.2], foreL: [-1.35, 0, 0], foreR: [-1.35, 0, 0] }; };
const swap = (p) => { const o = {}; for (const k in p) { const v = p[k]; if (typeof v === 'number') { o[k] = k === 'hx' ? -v : v; continue; } const n = k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k; o[n] = [v[0], -v[1], -v[2]]; } return o; };

// Chaves do chute (perna direita chutando), tempo relativo ao contato
const KICK = (pw) => [
  [-0.2, { hy: 0.9, spine: [0.1, 0.25, 0], chest: [0.05, 0.3, 0], head: [0.25, -0.35, 0], thighR: [0.55, 0, -0.12], shinR: [1.35, 0, 0], thighL: [-0.55, 0, 0.1], shinL: [0.5, 0, 0], armL: [-0.5, 0, 1.15], armR: [0.5, 0, -0.55], foreL: [-0.5, 0, 0], foreR: [-0.7, 0, 0] }],
  [-0.09, { hy: 0.87, hips: [-0.06, 0.2, 0.16], spine: [0.02, 0.2, 0.08], chest: [0, 0.35, 0], head: [0.35, -0.4, 0], thighR: [0.75, 0, -0.2], shinR: [1.75, 0, 0], thighL: [-0.3, 0, 0.02], shinL: [0.42, 0, 0], armL: [-0.7, 0, 1.4], armR: [0.7, 0, -0.75], foreL: [-0.3, 0, 0], foreR: [-0.6, 0, 0] }],
  [0, { hy: 0.87, hips: [-0.12, -0.05, 0.2], spine: [0.1, -0.1, 0.06], chest: [0.08, -0.12, 0], head: [0.35, 0, 0], thighR: [-0.5, 0, -0.18], shinR: [0.35, 0, 0], thighL: [-0.05, 0, -0.05], shinL: [0.3, 0, 0], armL: [0.1, 0, 1.25], armR: [0.6, 0, -0.9], foreL: [-0.5, 0, 0], foreR: [-0.4, 0, 0] }],
  [0.13, { hy: 0.93, hips: [-0.15, -0.3, 0.12], spine: [0.22 * pw, -0.25, 0], chest: [0.12, -0.25, 0], head: [0.05, 0.25, 0], thighR: [-1.35 * pw, 0, -0.05], shinR: [0.18, 0, 0], thighL: [0.12, 0, 0], shinL: [0.12, 0, 0], armL: [0.75, 0, 0.7], armR: [0.4, 0, -1.0], foreL: [-0.7, 0, 0], foreR: [-0.4, 0, 0] }],
  [0.42, { hy: 0.92, hips: [0, -0.2, 0], spine: [0.15, 0, 0], thighR: [-0.55, 0, 0], shinR: [0.6, 0, 0], thighL: [0.2, 0, 0], shinL: [0.35, 0, 0], armL: [0.2, 0, 0.5], armR: [-0.1, 0, -0.5], foreL: [-0.8, 0, 0], foreR: [-0.8, 0, 0] }],
  [0.75, { ...idlePose(0), head: [-0.05, 0, 0] }],
];
export const RUN = 0.62;    // duração da corrida até a bola

export class Kicker {
  constructor(look, kit) { this.h = new Human(look, kit, 1); this.group = this.h.group; this.reset({ x: 0, z: 11 }, 'R'); }
  reset(ball, foot = 'R', yaw = 0) { this.ball = ball; this.foot = foot; this.yaw = yaw; this.pw = 1; this.mode = 'idle'; this.t = 0; this.cel = null; }
  // Embaixadinhas (menu e vestiário). Devolve a posição da bola.
  juggle(clock, x, z, yaw) {
    const T = 0.82, k = (clock / T) % 1, alt = Math.floor(clock / T) % 2, h = this.h, K = alt ? 'L' : 'R', g = alt ? 1 : -1, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = fz, rz = -fx;
    this.group.position.set(x, 0, z); this.group.rotation.set(0, yaw, 0); h.root.rotation.x = 0; h.root.position.set(0, 0, 0); this.group.updateMatrixWorld(true);
    const next = smooth((k - 0.6) / 0.4), side = lerp(g, -g, smooth(k)) * 0.11, bx = x + fx * 0.36 + rx * side, bz = z + fz * 0.36 + rz * side, by = 0.4 + 4 * 0.42 * k * (1 - k) + 0.02;
    const sway = Math.sin(clock / T * Math.PI) * 0.06;
    h.set({ hy: 0.93, hx: -sway * 0.7, spine: [0.1, 0, sway], chest: [0.1, sway, 0], head: [0.34, 0, 0], armL: [0.1, 0, 0.62 + sway], armR: [0.1, 0, -0.62 + sway], foreL: [-0.6, 0, 0], foreR: [-0.6, 0, 0], thighL: [-0.04, 0, 0.07], thighR: [-0.04, 0, -0.07], shinL: [0.12, 0, 0], shinR: [0.12, 0, 0] });
    for (const [s, gs] of [['L', 1], ['R', -1]]) { const up = s === K ? 1 - smooth(k / 0.3) : next, px = x + rx * gs * 0.11 + fx * 0.3 * up, pz = z + rz * gs * 0.11 + fz * 0.3 * up; h.ik('leg', s, V(px, 0.09 + 0.2 * up, pz), V(px + fx * 2, 0.8, pz + fz * 2)); h.flat(s, yaw + gs * 0.12, 0.35 * up); }
    return { x: bx, y: by, z: bz };
  }
  // t: tempo relativo ao contato (negativo = corrida); mood: null | {id, t}
  update(clock, t, mood) {
    const s = this.foot === 'R' ? 1 : -1, h = this.h, b = this.ball, yaw = this.yaw;
    const fx = Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;         // frente e direita do batedor
    const at = (f, r) => ({ x: b.x + fx * f + rx * r * s, z: b.z + fz * f + rz * r * s });
    const c0 = at(-2.35, -1.5), c1 = at(-0.3, -0.2), c2 = at(0.35, -0.12);
    let px, pz, face, pose, plant = 0;
    if (t == null || t < -RUN) { px = c0.x; pz = c0.z; face = Math.atan2(b.x - px, b.z - pz); pose = hipsPose(clock); }
    else if (t < 0) {
      const k = 1 + t / RUN, e = Math.pow(k, 1.35); px = lerp(c0.x, c1.x, e); pz = lerp(c0.z, c1.z, e);
      const a = Math.atan2(b.x - c0.x, b.z - c0.z), g = Math.atan2(fx, fz); face = a + wrap(g - a) * smooth(k * 1.2 - 0.35);
      const run = runPose(k * 9.2 + 1.2, clamp(k * 4)); pose = mixPose(run, track(KICK(this.pw), t), smooth((t + 0.26) / 0.12)); if (k < 0.12) pose = mixPose(hipsPose(clock), pose, k / 0.12);
      plant = smooth((t + 0.16) / 0.06);
    } else {
      const e = smooth(t / 0.5); px = lerp(c1.x, c2.x, e); pz = lerp(c1.z, c2.z, e); face = Math.atan2(fx, fz); pose = track(KICK(this.pw), t); plant = 1 - smooth((t - 0.12) / 0.12);
    }
    let gy = 0;
    if (mood && t > 0.5) { const m = MOODS[mood.id](mood.t, clock); pose = mixPose(pose, m.p, clamp(mood.t * 3.5)); gy = m.y || 0; px += fx * (m.f || 0); pz += fz * (m.f || 0); face += (m.spin || 0) + (m.turn || 0) * smooth(mood.t * 2); this.flip = m.flip || 0; } else this.flip = 0;
    if (s < 0) pose = swap(pose);
    this.group.position.set(px, gy, pz); this.group.rotation.set(0, face, 0); h.root.position.set(0, 0, 0); h.root.rotation.x = 0;
    if (this.flip) { h.root.rotation.x = this.flip; h.root.position.set(0, 0.95 - Math.cos(this.flip) * 0.95, -Math.sin(this.flip) * 0.95); }
    this.group.updateMatrixWorld(true); h.set(pose);
    const K = this.foot, O = K === 'R' ? 'L' : 'R';
    if (plant > 0) { const q = at(-0.05, -0.25); h.ik('leg', O, V(q.x, 0.085, q.z), V(q.x + fx, 0.6, q.z + fz), plant); h.flat(O, face); }
    if (t != null && t > -0.1 && t < 0.09) {
      const k = t < 0 ? (t + 0.1) / 0.1 : 1, f = t < 0 ? lerp(-0.62, -0.2, k * k) : -0.2 + t * 6.2, y = t < 0 ? lerp(0.36, 0.1, k) : 0.1 + t * 3.2, q = at(f, t < 0 ? lerp(0.1, 0.02, k) : 0);
      const w = t < 0 ? smooth(k * 1.6) : 1 - smooth(t / 0.09); h.ik('leg', K, V(q.x, y, q.z), V(q.x + fx * 2, 0.8, q.z + fz * 2), w); h.flat(K, face - s * 0.35, 0.55);
    } else if (t == null || t < -RUN || t > 0.6) { if (!mood) { h.flat('L', face + 0.25); h.flat('R', face - 0.25); } }
  }
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const arms = (l, r, fl, fr) => ({ armL: l, armR: r, foreL: fl, foreR: fr });
export const MOODS = {
  bracos: (t) => ({ p: { ...runPose(t * 9, 0.8), ...arms([0, 0, 1.75], [0, 0, -1.75], [-0.15, 0, 0], [-0.15, 0, 0]), chest: [-0.15, 0, 0], head: [-0.25, 0, 0] }, f: Math.min(t, 1.8) * 2, turn: 0 }),
  soco: (t) => { const j = Math.max(0, Math.sin(clamp((t - 0.25) / 0.6) * Math.PI)); return { p: { hy: 0.95, spine: [-0.08, 0, 0], head: [-0.3, 0, 0], ...arms([0.3, 0, 0.4], [-2.7, 0, -0.15 + Math.sin(t * 14) * 0.08], [-1.2, 0, 0], [-0.35, 0, 0]), thighL: [-0.2 - j, 0, 0.1], shinL: [0.3 + j * 1.4, 0, 0], thighR: [0, 0, -0.1], shinR: [0.1 + j * 0.5, 0, 0] }, y: j * 0.55, turn: 0 }; },
  joelhos: (t) => { const k = smooth((t - 0.35) * 3); return { p: { hy: lerp(0.9, 0.5, k), spine: [-0.2 * k, 0, 0], chest: [-0.25 * k, 0, 0], head: [-0.35 * k, 0, 0], ...arms([-0.5, 0, 1.3 + 0.9 * k], [-0.5, 0, -1.3 - 0.9 * k], [-0.3, 0, 0], [-0.3, 0, 0]), thighL: [-0.2, 0, 0.16], thighR: [-0.2, 0, -0.16], shinL: [0.4 + 1.35 * k, 0, 0], shinR: [0.4 + 1.35 * k, 0, 0], footL: [0.5 * k, 0, 0], footR: [0.5 * k, 0, 0] }, f: 2.6 * (1 - Math.exp(-2.2 * t)) }; },
  samba: (t) => { const a = Math.sin(t * 12), b = Math.cos(t * 12); return { p: { hy: 0.93 + Math.abs(a) * 0.02, hips: [0, a * 0.35, b * 0.1], spine: [0.05, -a * 0.3, -b * 0.08], head: [-0.05, a * 0.12, 0], ...arms([-0.35 + a * 0.3, 0, 0.75], [-0.35 - a * 0.3, 0, -0.75], [-1.35, 0, 0], [-1.35, 0, 0]), thighL: [-0.25 - a * 0.3, 0, 0.12], shinL: [0.5 + a * 0.35, 0, 0], thighR: [-0.25 + a * 0.3, 0, -0.12], shinR: [0.5 - a * 0.35, 0, 0] }, turn: 0 }; },
  mortal: (t) => { const k = clamp((t - 0.35) / 0.75), tuck = Math.sin(k * Math.PI), pre = smooth(t / 0.3) * (1 - smooth((t - 0.3) / 0.1)); return { p: { hy: 0.95 - pre * 0.25 , spine: [0.1 + tuck * 0.5 + pre * 0.3, 0, 0], ...arms([-2.6 * (1 - tuck) * (t > 0.3 ? 1 : 0) + pre * 0.9 - tuck, 0, 0.4], [-2.6 * (1 - tuck) * (t > 0.3 ? 1 : 0) + pre * 0.9 - tuck, 0, -0.4], [-0.5, 0, 0], [-0.5, 0, 0]), thighL: [-1.9 * tuck - pre * 0.9, 0, 0.1], thighR: [-1.9 * tuck - pre * 0.9, 0, -0.1], shinL: [1.9 * tuck + pre * 1.4, 0, 0], shinR: [1.9 * tuck + pre * 1.4, 0, 0] }, y: Math.sin(k * Math.PI) * 1.15, flip: -k * Math.PI * 2 * (k < 1 ? 1 : 0), turn: 0 }; },
  triste: (t) => ({ p: { hy: 0.94, spine: [0.22, 0, 0], chest: [0.16, 0, 0], head: [0.45, Math.sin(t * 2) * 0.12, 0], ...arms([-2.3, 0, 0.75], [-2.3, 0, -0.75], [-2.05, 0, -0.5], [-2.05, 0, 0.5]), thighL: [-0.05, 0, 0.1], thighR: [-0.05, 0, -0.1], shinL: [0.08, 0, 0], shinR: [0.08, 0, 0] }, f: Math.min(t, 1) * 0.3 }),
  vibra: (t) => ({ p: { hy: 0.92, spine: [0.15, 0, 0], head: [-0.2, 0, 0], ...arms([-1.1 + Math.sin(t * 11) * 0.35, 0, 0.35], [-1.1 + Math.sin(t * 11) * 0.35, 0, -0.35], [-1.7, 0, 0], [-1.7, 0, 0]), thighL: [-0.3, 0, 0.22], thighR: [-0.3, 0, -0.22], shinL: [0.5, 0, 0], shinR: [0.5, 0, 0] } }),
};

// Goleiro visual: segue a cinemática calculada em keeper.js
export class KeeperRig {
  constructor(look, kit) { this.h = new Human(look, { ...kit, long: true }, 1.05); this.group = this.h.group; }
  update(K, clock, mood) {
    const h = this.h, H = K.hip, phi = K.phi, dv = K.state === 'dive', k = dv ? smooth(K.dive.t / 0.18) : 0;
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0);
    const up = mood ? smooth((mood.t - 0.5) * 1.6) : 0;
    const crouch = dv ? 0.4 * (1 - Math.abs(phi)) * (1 - k * 0.6) : 0.34, tw = dv ? clamp(phi, -1, 1) * 0.25 : 0;
    h.set({ hy: 0.95, spine: [crouch * 0.5, tw, -phi * 0.08], chest: [crouch * 0.5, tw, -phi * 0.1], head: [-crouch * 0.6, 0, phi * 0.25] });
    const hb = h.bones.hips; hb.position.set(H.x / 1.05, H.y / 1.05, H.z / 1.05); hb.rotation.set(dv ? 0 : 0.18, 0, -phi); h.root.updateWorldMatrix(true, true);
    const ux = Math.sin(phi), uy = Math.cos(phi);
    for (const [s, g, hand, foot] of [['L', 1, K.hl, K.fl], ['R', -1, K.hr, K.fr]]) {
      h.ik('arm', s, V(hand.x, hand.y, hand.z), V(H.x + ux * 0.2 + uy * g * 0.75, H.y - uy * 0.1 - ux * g * 0.6, H.z - 0.45));
      h.ik('leg', s, V(foot.x, foot.y + 0.05, foot.z), V(H.x + g * 0.35 - ux * 0.2, H.y - 0.3, H.z + 1.4));
      if (Math.abs(phi) < 0.5) h.flat(s, g * 0.3);
      h.bones['hand' + s].rotation.set(dv ? -0.35 : -0.5, 0, 0);
    }
    if (up > 0) { const m = MOODS[mood.id](mood.t, clock); if (mood.id === 'triste') m.p.head = [0.5, 0, 0]; const px = H.x / 1.05; m.p.hx = px; m.p.hz = H.z / 1.05; h.set(m.p, up); }
  }
}
// Jogador da barreira
export class WallMan {
  constructor(look, kit) { this.h = new Human(look, kit, 1); this.group = this.h.group; this.ph = Math.random() * 6; }
  update(m, clock) {
    const h = this.h, j = m.y || 0, k = clamp(j * 5);
    this.group.position.set(m.x, j, m.z); this.group.rotation.set(0, m.yaw || 0, 0); this.group.scale.setScalar(m.h || 1);
    h.set({ hy: 0.945 + Math.sin(clock * 1.7 + this.ph) * 0.004, spine: [0.06, 0, 0], chest: [0.05, 0, 0], head: [0.05 + k * 0.15, Math.sin(clock * 0.8 + this.ph) * 0.1, 0], armL: [-0.32, 0, -0.02], armR: [-0.32, 0, 0.02], foreL: [-0.62, 0, -0.72], foreR: [-0.62, 0, 0.72], thighL: [-0.04 - k * 0.12, 0, 0.05], thighR: [-0.04 - k * 0.12, 0, -0.05], shinL: [0.08 + k * 0.5, 0, 0], shinR: [0.08 + k * 0.5, 0, 0], footL: [k * 0.5, 0, 0], footR: [k * 0.5, 0, 0] });
  }
}
