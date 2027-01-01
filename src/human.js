// Personagem com esqueleto: poses, cinemática inversa e animações. A geometria fica em body.js.
import * as THREE from 'three';
import { lista } from './data.js';
import { shirtTex, tatTex, meiaTex, temArte } from './tex.js';
import { BONES, BI, auxilia, bodyGeo, shirtGeo, headGeo, lidGeo, LID, charMats, tatGeo, tatMat, meiaGeo } from './body.js';
import { clamp, lerp, smooth } from './util.js';
import { fazTaca } from './taca.js';

export const LEN = { arm: [0.285, 0.255 + 0.075], leg: [0.43, 0.415], wrist: [0.285, 0.255] };

// look: {skinC, hair, hairC, beard, acc, accC, extra}; kit: {pat,a,b,shorts,socks,sockB,boots:{a,b},number,name,gloves,long}
const BLOB = {};
// A pose vai para a placa assim que é calculada, antes de o desenho começar. Enviada no meio dele, obrigaria a placa a guardar e reler a imagem inteira, uma vez por jogador
export const placa = { r: null };
function envia() { auxilia(this.bones); THREE.Skeleton.prototype.update.call(this); if (!this.boneTexture) this.computeBoneTexture(); placa.r?.initTexture(this.boneTexture); }
// Quem está longe e quem só faz sombra usa um boneco leve. O completo (o cabelo sozinho passa de 50 mil triângulos) fica para quando dá para ver.
// A troca dura só o desenho: fora dele todos estão completos, e as fotos do vestiário e da carta nem ficam sabendo
const vivos = new Set(), POS = new THREE.Vector3();
const naCena = (h) => { for (let o = h.group; o; o = o.parent) { if (!o.visible) return false; if (o.isScene) return true; } return false; };
export function deLonge(cam, alto) { const f = alto / 2 / Math.tan(cam.fov * Math.PI / 360), L = []; for (const h of vivos) { if (h.lod > 1 || !naCena(h)) continue; const px = 0.25 * f / Math.max(0.1, h.bones.head.getWorldPosition(POS).distanceTo(cam.position)); h.longe = px < (h.longe ? 38 : 32); if (h.longe) { h.usa(true); L.push(h); } } return () => { for (const h of L) h.usa(false); }; }
export function sombraLeve(r) { const s = r.shadowMap, f = s.render; s.render = function (...a) { if (!s.enabled || (!s.autoUpdate && !s.needsUpdate)) return f.apply(s, a); const L = []; for (const h of vivos) if (h.lod < 2 && !h.leveOn && naCena(h)) { h.usa(true); L.push(h); } try { return f.apply(s, a); } finally { for (const h of L) h.usa(false); } }; }
export class Human {
  constructor(look, kit, scale = 1) {
    this.group = new THREE.Group(); this.base = this.scale = scale; this.bones = {};
    const list = BONES.map(([n, par, x, y, z]) => { const b = new THREE.Bone(); b.name = n; this.bones[n] = b; const q = par && BONES[BI[par]]; b.position.set(x - (q ? q[2] : 0), y - (q ? q[3] : 0), z - (q ? q[4] : 0)); if (par) this.bones[par].add(b); return b; });
    this.bola = new THREE.Sphere(undefined, 1.9); this.bola.center = list[0].position;   // anda junto com o quadril: quem está fora da vista não é desenhado, sem recalcular a pele
    this.rest = BONES.map((b, i) => list[i].position.clone());
    this.root = new THREE.Group(); this.root.scale.setScalar(scale); this.root.add(list[0]); this.group.add(this.root);
    this.root.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(list); this.skeleton.update = envia; this.list = list;
    this.dress(look, kit); this.pose = {}; vivos.add(this);
    const b = (this.blob = new THREE.Mesh(BLOB.g ||= new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { k: { value: 0.4 } }, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying vec2 p;void main(){float d=1.-min(1.,length(p));gl_FragColor=vec4(0.,.015,0.,k*d*d*(3.-2.*d));}' }))); b.renderOrder = 1; this.group.add(b);
  }
  // sombra de contato sob o corpo: some no salto e alonga quando deita
  contact() { this.pisca(); const h = this.bones.hips.position, s = this.scale, y = h.y * s + this.group.position.y, f = 1 - smooth((y - 0.98) / 1.3), r = 0.42 + 0.4 * (1 - clamp(y / 0.95)); this.blob.position.set(h.x * s, 0.012 - this.group.position.y, h.z * s); this.blob.scale.set(r, 1, r); this.blob.material.uniforms.k.value = 0.5 * f; }
  // olhos: 0 abertos, 1 fechados. Aberto, pisca de vez em quando
  pisca() { if (!this.lid) return; const t = performance.now() / 1000 + (this.fase ??= Math.random() * 9), q = t % 3.7, p = q < 0.16 ? Math.sin(q / 0.16 * Math.PI) : 0; const f = Math.max(p, smooth(this.olhos || 0)); this.lid.rotation.x = 0.92 * f; this.lidC.visible = f > 0.8; }
  usa(leve) {
    if (this.leveOn === leve) return; this.leveOn = leve; if (leve && !this.leves) { const { look, kit } = this.veste; this.leves = [bodyGeo(look, kit, 2), shirtGeo(kit, 2, look), headGeo(look, 2)]; }
    const G = leve ? this.leves : this.cheios; for (let i = 0; i < 3; i++) this.meshes[i].geometry = G[i]; if (this.lid) this.lid.visible = !leve;
  }
  // fecha os dedos de uma mão: indicador, médio e os dois últimos (0 esticado, 1 fechado); pol: giro do polegar
  // abre: afasta o polegar da palma
  dedos(side, ind, mid, grip, pol, w, abre = 0) { const g = side === 'L' ? -1 : 1, B = this.bones; for (const [n, m, k] of [['ind', 'itip', ind], ['mid', 'mtip', mid], ['grip', 'tip', grip]]) { B[n + side].quaternion.slerp(Q.setFromEuler(E.set(0, 0, g * 1.5 * k)), w); B[m + side].quaternion.slerp(Q.setFromEuler(E.set(0, 0, g * 1.6 * k)), w); } B['thumb' + side].quaternion.slerp(Q.setFromEuler(E.set(pol, 0, -g * abre)), w); }
  dress(look, kit) {
    if (this.leveOn) this.usa(false); for (const g of this.leves || []) g.dispose(); this.leves = null; this.leveOn = false; this.veste = { look, kit };
    for (const m of this.meshes || []) { m.removeFromParent(); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); }
    this.scale = this.base * (look.size || 1); this.root.scale.setScalar(this.scale);
    const lod = (this.lod = look.lod || 0), mats = charMats(shirtTex(kit, look));
    const mk = (geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.boundingSphere = this.bola; this.root.add(m); m.bind(this.skeleton, new THREE.Matrix4()); return m; };
    const saved = this.list.map((b) => [b.position.clone(), b.quaternion.clone()]);
    this.list.forEach((b, i) => { b.position.copy(this.rest[i]); b.quaternion.identity(); });
    const body = mk(bodyGeo(look, kit, lod), mats.body), shirt = mk(shirtGeo(kit, lod, look), mats.shirt), head = new THREE.Mesh(headGeo(look, lod), mats.head); head.receiveShadow = true;
    head.castShadow = true; head.position.set(0, -0.037, 0.004); head.scale.setScalar(1.085); /* cabeça um pouco maior e pescoço mais curto */ this.bones.head.add(head); this.meshes = [body, shirt, head]; this.cheios = this.meshes.map((m) => m.geometry);
    const lg = !lod && lidGeo(look); this.lid = null; if (lg) { const l = (this.lid = new THREE.Mesh(lg, mats.head)); l.position.set(...LID); l.receiveShadow = true; head.add(l); const c = (this.lidC = new THREE.Mesh(lidGeo(look, true), mats.head)); c.position.copy(l.position); c.receiveShadow = true; c.visible = false; head.add(c); this.meshes.push(l, c); }
    if (!lod && temArte(kit.meia)) { const t = mk(meiaGeo(look, kit.meia), tatMat(meiaTex(kit.meia))); t.material.polygonOffset = false; /* senão ela passa por cima do cano da chuteira */ t.castShadow = false; this.meshes.push(t); }
    if (!lod && kit.slv !== 'longa' && !lista(look.extra).includes('sleeves')) { // uma tatuagem por braço; iguais, dividem a mesma película
      const d = look.tat || 'none', e = look.tatE || 'none'; for (const [id, lados] of d === e ? [[d, 'LR']] : [[d, 'R'], [e, 'L']]) if (id !== 'none') { const t = mk(tatGeo(look, lados), tatMat(tatTex(id, kit, look.skinC))); t.castShadow = false; this.meshes.push(t); }
    }
    this.list.forEach((b, i) => { b.position.copy(saved[i][0]); b.quaternion.copy(saved[i][1]); });
  }
  dispose() { vivos.delete(this); for (const g of this.leves || []) g.dispose(); this.group.removeFromParent(); this.skeleton.dispose(); this.blob.material.dispose(); for (const m of this.meshes) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } }
  // rosto: [boca aberta, sorriso, sobrancelha brava (-) ou aflita (+), sobrancelhas para cima]
  cara(c, w = 1) { const D = this.meshes[2].material.userData, u = D.uE.value; c ||= ZERO; D.uB.value = lerp(D.uB.value, c[4] || 0, w); u.set(lerp(u.x, c[0], w), lerp(u.y, c[1], w), lerp(u.z, c[2], w), lerp(u.w, c[3], w)); }
  // Aplica pose: { osso: [x,y,z] }, hy = altura do quadril; w mistura com a pose atual
  set(p, w = 1) {
    this.olhos = p.olhos || 0; this.cara(p.cara, w); if (this.copo) this.copo.visible = false; const luva = this.veste.kit.gloves, pu = p.punho ?? (luva ? 0.17 : 0);   // punho: quanto as mãos estão fechadas
    for (const b of this.list) { const r = p[b.name] || ZERO, d = pu && DEDO[b.name]; if (d && luva) b.name.startsWith('thumb') ? E.set(0.85 * pu + 0.75 * pu ** 4, 0, Math.sign(d[1]) * (-0.3 * pu + 1.2 * pu ** 4)) : E.set(Math.abs(d[1]) * (0.92 * pu + (b.name.includes('tip') ? 0.4 : 0.1) * pu ** 4), 0, 0); /* na luva os dedos dobram para a palma, que olha para trás */ else if (d) E.set(d[0] * pu, 0, d[1] * pu); else E.set(r[0], r[1], r[2], 'YXZ'); Q.setFromEuler(E); w >= 1 ? b.quaternion.copy(Q) : b.quaternion.slerp(Q, w); if (d && luva && b.name.includes('tip')) { const a = 2 * Math.asin(clamp(b.quaternion.x, -1, 1)), r = this.rest[BI[b.name]]; b.position.set(r.x, r.y - 0.017 * (1 - Math.cos(a)), r.z + 0.017 * Math.sin(a)); } /* o dedo da luva é mais comprido: dobra mais embaixo que o da mão */ }
    const h = this.bones.hips.position, y = p.hy ?? 0.95, x = p.hx || 0, z = p.hz || 0;
    if (w >= 1) h.set(x, y, z); else { h.x = lerp(h.x, x, w); h.y = lerp(h.y, y, w); h.z = lerp(h.z, z, w); }
    for (const s of ['L', 'R']) { T.set(0, -1, 0).applyQuaternion(this.bones['arm' + s].quaternion); this.ombro(s, T.y); this.bones['fore' + s].position.y = -0.285; this.bones['hand' + s].position.y = -0.255; this.bones['shin' + s].position.y = -0.43; this.bones['foot' + s].position.y = -0.415; }
    this.root.updateWorldMatrix(true, true);
  }
  // guarda a pose como está nos ossos, e depois mistura outra com ela: serve para qualquer pose, até as que usam ik
  guarda() { return this.list.map((b) => [b.quaternion.clone(), b.position.clone()]); }
  mistura(F, w) { this.list.forEach((b, i) => { b.quaternion.copy(Q.copy(F[i][0]).slerp(b.quaternion, w)); b.position.lerpVectors(F[i][1], b.position, w); }); this.root.updateWorldMatrix(true, true); }
  // Clavícula: com o braço acima da horizontal o ombro sobe e entra, e leva a camisa junto. alto: -1 braço para baixo, 1 para cima
  ombro(side, alto) { const u = smooth((alto + 0.25) / 1.15), r = this.rest[BI['arm' + side]]; this.bones['arm' + side].position.set(r.x - (side === 'L' ? 1 : -1) * 0.014 * u, r.y + 0.045 * u, r.z); }
  // IK de dois ossos. kind 'arm' (até a palma) | 'wrist' (até o punho) | 'leg'; alvo e polo em coordenadas do mundo.
  ik(kind, side, target, pole, w = 1) {
    const arm = kind !== 'leg', up = this.bones[(arm ? 'arm' : 'thigh') + side], lo = this.bones[(arm ? 'fore' : 'shin') + side];
    let [l1, l2] = LEN[kind]; const par = up.parent; par.updateWorldMatrix(true, false);
    T.copy(target); par.worldToLocal(T); if (arm) { T.sub(this.rest[BI['arm' + side]]); this.ombro(side, T.y / (T.length() || 1)); T.add(this.rest[BI['arm' + side]]); } T.sub(up.position); PO.copy(pole); par.worldToLocal(PO); PO.sub(up.position);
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
  // Leva a mão a um ponto da cabeça. p: onde fica o punho; d: para onde apontam os dedos; n: para onde olha a palma; e: cotovelo (tudo no espaço da cabeça)
  toHead(side, p, d, n, e, w) { this.leva(this.bones.head, side, p, d, n, e, w); }
  // O mesmo no peito, com p e e em metros do corpo em pé (y a partir do chão)
  toPeito(side, p, d, n, e, w) { const y = this.rest[BI.chest].y + this.rest[BI.spine].y + this.rest[BI.hips].y; this.leva(this.bones.chest, side, [p[0], p[1] - y, p[2]], d, n, [e[0], e[1] - y, e[2]], w); }
  leva(hd, side, p, d, n, e, w) {
    const hand = this.bones['hand' + side], g = side === 'L' ? 1 : -1; hd.updateWorldMatrix(true, false);
    this.ik('wrist', side, hd.localToWorld(V(...p)), hd.localToWorld(V(...e)), w);
    Y.set(...d).normalize().negate(); X.set(...n).multiplyScalar(-g); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); MX.makeBasis(X, Y, Z);
    hd.getWorldQuaternion(Q); Q.multiply(Q2.setFromRotationMatrix(MX)); hand.parent.getWorldQuaternion(Q2).invert(); hand.quaternion.slerp(Q2.multiply(Q), w); hand.updateWorldMatrix(false, true);
  }
  // Mantém o pé paralelo ao chão, apontando para yaw
  flat(side, yaw = 0, pitch = 0) {
    const f = this.bones['foot' + side]; f.parent.getWorldQuaternion(Q).invert(); E.set(pitch, yaw, 0, 'YXZ'); Q2.setFromEuler(E); f.quaternion.copy(Q.multiply(Q2)); f.updateWorldMatrix(false, true);
  }
}
const DEDO = Object.fromEntries(['L', 'R'].flatMap((s) => { const g = s === 'L' ? -1 : 1; return [...['ind', 'mid', 'grip'].map((n, i) => [n + s, [0, g * (1.3 + i * 0.08)]]), ...['itip', 'mtip', 'tip'].map((n) => [n + s, [0, g * 1.5]]), ['thumb' + s, [0.9, g * 0.3]]]; }));
const ZERO = [0, 0, 0, 0, 0], E = new THREE.Euler(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), T = new THREE.Vector3(), PO = new THREE.Vector3(), DU = new THREE.Vector3(), DL = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), MX = new THREE.Matrix4();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const mixPose = (a, b, t) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k] ?? (typeof b[k] === 'number' ? (k === 'hy' ? 0.95 : 0) : ZERO), y = b[k] ?? (typeof a[k] === 'number' ? (k === 'hy' ? 0.95 : 0) : ZERO); o[k] = typeof x === 'number' ? lerp(x, y, t) : x.map((v, i) => lerp(v, y[i], t)); } return o; };
// Passa pelas chaves sem parar em cada uma: a velocidade de chegada é a de saída (cúbica monótona, então nunca passa do ponto nem atravessa o chão)
const inclina = (a, b, c, h0, h1) => { const u = (b - a) / h0, v = (c - b) / h1; return u * v <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / u + (h1 + 2 * h0) / v); };
const track = (keys, t) => {
  const N = keys.length; if (t <= keys[0][0]) return keys[0][1]; let i = 1; while (i < N && t >= keys[i][0]) i++; if (i >= N) return keys[N - 1][1];
  const A = keys[i - 2], B = keys[i - 1], C = keys[i], D = keys[i + 1], h = C[0] - B[0], u = (t - B[0]) / h, u2 = u * u, u3 = u2 * u, o = {};
  const val = (a, b, c, d) => { const m0 = A ? inclina(a, b, c, B[0] - A[0], h) : 0, m1 = D ? inclina(b, c, d, h, D[0] - C[0]) : 0; return b * (2 * u3 - 3 * u2 + 1) + c * (3 * u2 - 2 * u3) + h * (m0 * (u3 - 2 * u2 + u) + m1 * (u3 - u2)); };
  for (const k of new Set([...Object.keys(B[1]), ...Object.keys(C[1])])) { const z = typeof (B[1][k] ?? C[1][k]) === 'number' ? (k === 'hy' ? 0.95 : 0) : ZERO, a = A?.[1][k] ?? z, b = B[1][k] ?? z, c = C[1][k] ?? z, d = D?.[1][k] ?? z; o[k] = typeof z === 'number' ? val(a, b, c, d) : [0, 1, 2].map((n) => val(a[n], b[n], c[n], d[n])); }
  return o;
};
// Troca o peso de uma perna para a outra, devagar, com os pés no lugar: o quadril anda para o lado, as pernas inclinam de volta e o peito compensa
const soma = (v, x, y, z) => [(v?.[0] || 0) + x, (v?.[1] || 0) + y, (v?.[2] || 0) + z];
const peso = (p, t, ph = 0, f = 1) => { const w = (Math.sin(t * 0.62 + ph) + 0.35 * Math.sin(t * 0.27 + ph * 2)) * f, hx = 0.017 * w, r = 0.03 * w, i = -hx / 0.87 - r; return { ...p, hx: (p.hx || 0) + hx, hips: soma(p.hips, 0, 0.02 * w, r), thighL: soma(p.thighL, 0, 0, i), thighR: soma(p.thighR, 0, 0, i), shinL: soma(p.shinL, 0.05 * Math.max(0, -w), 0, 0), shinR: soma(p.shinR, 0.05 * Math.max(0, w), 0, 0), spine: soma(p.spine, 0, 0, -r * 0.9), chest: soma(p.chest, 0, -0.02 * w, -r * 0.5), head: soma(p.head, 0, 0, r * 0.5) }; };

export const idlePose = (t, ph = 0) => { const b = Math.sin(t * 1.9 + ph); return { hy: 0.948 + b * 0.003, spine: [0.03 + b * 0.012, 0, 0], chest: [0.02 + b * 0.015, 0, 0], head: [-0.03, Math.sin(t * 0.5 + ph) * 0.12, 0], armL: [0.05, 0, 0.16 + b * 0.02], armR: [0.05, 0, -0.16 - b * 0.02], foreL: [-0.28, 0, 0], foreR: [-0.28, 0, 0], thighL: [-0.05, 0, 0.09], thighR: [-0.05, 0, -0.09], shinL: [0.08, 0, 0], shinR: [0.08, 0, 0] }; };
const hipsPose = (t) => ({ ...idlePose(t), armL: [0.35, 0, 0.72], armR: [0.35, 0, -0.72], foreL: [-1.0, 0, -1.25], foreR: [-1.0, 0, 1.25], thighR: [-0.12, 0, -0.16], thighL: [0.02, 0, 0.12] });
export const runPose = (p, k = 1) => { const s = Math.sin(p), c = Math.cos(p), th = (v) => -0.35 * k - v * 0.75 * k, sh = (v) => 0.45 * k + clamp(v) * 1.15 * k; return { punho: 0.72 * k, hy: 0.945 - Math.abs(c) * 0.042, hips: [0, -s * 0.13 * k, c * 0.035 * k], spine: [0.16 * k, s * 0.19 * k, -c * 0.03 * k], chest: [0.08, s * 0.2 * k, 0], head: [-0.05 - 0.09 * k, -s * 0.24 * k, 0], footL: [(0.28 * clamp(-s) - 0.3 * clamp(s)) * k, 0, 0], footR: [(0.28 * clamp(s) - 0.3 * clamp(-s)) * k, 0, 0], thighL: [th(s), 0, 0.04], thighR: [th(-s), 0, -0.04], shinL: [sh(-Math.cos(p + 0.5)), 0, 0], shinR: [sh(Math.cos(p + 0.5)), 0, 0], armL: [s * 0.9 * k, 0, 0.2 + 0.07 * s], armR: [-s * 0.9 * k, 0, -0.2 + 0.07 * s], foreL: [-1.3 + 0.34 * s * k, 0, 0], foreR: [-1.3 - 0.34 * s * k, 0, 0] }; };
const swap = (p) => { const o = {}; for (const k in p) { const v = p[k]; if (typeof v === 'number' || k === 'cara') { o[k] = k === 'hx' ? -v : v; continue; } const n = k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k; o[n] = [v[0], -v[1], -v[2]]; } return o; };

// Chaves do chute (perna direita chutando), tempo relativo ao contato
const KICK = (pw) => [
  [-0.2, { hy: 0.9, spine: [0.1, 0.25, 0], chest: [0.05, 0.3, 0], head: [0.25, -0.35, 0], thighR: [0.55, 0, -0.12], shinR: [1.35, 0, 0], thighL: [-0.55, 0, 0.1], shinL: [0.5, 0, 0], armL: [-0.5, 0, 1.15], armR: [0.5, 0, -0.55], foreL: [-0.5, 0, 0], foreR: [-0.7, 0, 0] }],
  [-0.09, { hy: 0.87, hips: [-0.06, 0.2, 0.16], spine: [0.02, 0.2, 0.08], chest: [0, 0.35, 0], head: [0.35, -0.4, 0], thighR: [0.75, 0, -0.2], shinR: [1.75, 0, 0], thighL: [-0.3, 0, 0.02], shinL: [0.42, 0, 0], armL: [-0.7, 0, 1.4], armR: [0.7, 0, -0.75], foreL: [-0.3, 0, 0], foreR: [-0.6, 0, 0] }],
  [0, { hy: 0.87, hips: [-0.12, -0.05, 0.2], spine: [0.1, -0.1, 0.06], chest: [0.08, -0.12, 0], head: [0.35, 0, 0], thighR: [-0.5, 0, -0.18], shinR: [0.35, 0, 0], thighL: [-0.05, 0, -0.05], shinL: [0.3, 0, 0], armL: [0.1, 0, 1.25], armR: [0.6, 0, -0.9], foreL: [-0.5, 0, 0], foreR: [-0.4, 0, 0] }],
  [0.13, { hy: 0.93, hips: [-0.15, -0.3, 0.12], spine: [0.22 * pw, -0.25, 0], chest: [0.12, -0.25, 0], head: [0.05, 0.25, 0], thighR: [-1.35 * pw, 0, -0.05], shinR: [0.18, 0, 0], thighL: [0.12, 0, 0], shinL: [0.12, 0, 0], armL: [0.75, 0, 0.7], armR: [0.4, 0, -1.0], foreL: [-0.7, 0, 0], foreR: [-0.4, 0, 0] }],
  [0.42, { hy: 0.92, hips: [0, -0.2, 0], spine: [0.15, 0, 0], thighR: [-0.55, 0, 0], shinR: [0.6, 0, 0], thighL: [0.2, 0, 0], shinL: [0.35, 0, 0], armL: [0.2, 0, 0.5], armR: [-0.1, 0, -0.5], foreL: [-0.8, 0, 0], foreR: [-0.8, 0, 0] }],
  [0.75, { ...idlePose(0), head: [-0.05, 0, 0] }],
];
const chute = (pw, t) => { const K = KICK(pw), p = track(K, t), q = track(K, t - 0.04); return { ...p, armL: q.armL, armR: q.armR, foreL: q.foreL, foreR: q.foreR }; };   // os braços chegam um instante depois do tronco
// Postura antes do chute e jeito de correr. Só mudam a animação: o tempo até a bola é sempre o mesmo
const STANCE = {
  cintura: hipsPose, relaxada: (t) => ({ ...idlePose(t), head: [0.06, Math.sin(t * 0.5) * 0.08, 0] }),
  aberta: (t) => { const b = Math.sin(t * 1.5); return { hy: 0.885, spine: [0.02 + b * 0.012, 0, 0], chest: [-0.1 + b * 0.03, 0, 0], head: [0.1, 0, 0], armL: [0.02, 0, 0.42 + b * 0.02], armR: [0.02, 0, -0.42 - b * 0.02], foreL: [-0.18, 0, 0], foreR: [-0.18, 0, 0], thighL: [-0.02, 0, 0.36], thighR: [-0.02, 0, -0.36], shinL: [0.04, 0, 0], shinR: [0.04, 0, 0] }; },
  cruzados: (t) => ({ ...idlePose(t), chest: [-0.05, 0, 0], head: [-0.04, Math.sin(t * 0.6) * 0.14, 0], thighL: [-0.03, 0, 0.15], thighR: [-0.03, 0, -0.15], shinL: [0.06, 0, 0], shinR: [0.06, 0, 0] }),
  respira: (t) => { const b = 0.5 - 0.5 * Math.cos(t * 1.7); return { ...idlePose(t), hy: 0.94 + b * 0.008, spine: [0.1 - 0.12 * b, 0, 0], chest: [0.1 - 0.24 * b, 0, 0], head: [0.2 - 0.34 * b, 0, 0], armL: [0.05 - 0.25 * b, 0, 0.2 + 0.42 * b], armR: [0.05 - 0.25 * b, 0, -0.2 - 0.42 * b], foreL: [-0.5 - 0.3 * b, 0, 0], foreR: [-0.5 - 0.3 * b, 0, 0], thighL: [-0.05, 0, 0.17], thighR: [-0.05, 0, -0.17] }; },
  aquece: (t) => { const c = (t % 5.2) / 5.2, w = (a, b) => smooth((c - a) / 0.06) * (1 - smooth((c - b) / 0.06)), L = w(0.02, 0.26), R = w(0.3, 0.54), G = w(0.58, 0.94), q = t * 5; return mixPose({ hy: 0.945, spine: [0.06, 0, 0], head: [0.05, 0, 0], armL: [-0.75 * L, 0, 0.2], armR: [-0.75 * R, 0, -0.2], foreL: [-0.5 - 0.9 * L, 0, 0], foreR: [-0.5 - 0.9 * R, 0, 0], thighL: [-0.05 - 1.75 * L, 0, 0.09], thighR: [-0.05 - 1.75 * R, 0, -0.09], shinL: [0.1 + 2 * L, 0, 0], shinR: [0.1 + 2 * R, 0, 0], footL: [0.3 * L, 0, 0], footR: [0.3 * R, 0, 0] }, { hy: 0.935, hips: [0, 0, 0], spine: [0.05, Math.sin(q) * 0.75, 0], chest: [0, Math.sin(q) * 0.3, 0], head: [0, -Math.sin(q) * 0.5, 0], ...arms([-1.2, 0, 1.1], [-1.2, 0, -1.1], [-1.7, 0, 0], [-1.7, 0, 0]), thighL: [-0.1, 0, 0.2], thighR: [-0.1, 0, -0.2], shinL: [0.18, 0, 0], shinR: [0.18, 0, 0] }, G); },
  quicando: (t) => { const a = Math.sin(t * 8.5), l = clamp(a), r = clamp(-a); return { hy: 0.925 + 0.02 * Math.abs(a), spine: [0.12, 0, 0], chest: [0.04, a * 0.06, 0], head: [0, -a * 0.04, 0], armL: [0.15 - r * 0.35, 0, 0.24], armR: [0.15 - l * 0.35, 0, -0.24], foreL: [-1.25, 0, 0], foreR: [-1.25, 0, 0], thighL: [-0.12 - l * 0.42, 0, 0.09], thighR: [-0.12 - r * 0.42, 0, -0.09], shinL: [0.24 + l * 0.75, 0, 0], shinR: [0.24 + r * 0.75, 0, 0] }; },
};
const CORRE = { normal: { f: 9.2, a: 1 }, curtos: { f: 17, a: 0.6 }, saltos: { f: 9.2, a: 0.95, up: 0.17 }, paradinha: { f: 9.2, a: 1, para: true }, zigue: { f: 12, a: 0.9, zig: 0.34 }, giro: { f: 10, a: 0.85, gira: true } };
// Ajuste fino da postura, depois da pose: braços cruzados com uma mão por baixo e outra por cima
const DEPOIS = {
  cruzados: (h) => { h.toPeito('L', [-0.045, 1.225, 0.205], [-1, 0.12, -0.35], [0, -0.1, -1], [0.42, 1.12, 0.12], 1); h.toPeito('R', [0.05, 1.27, 0.235], [1, 0.05, -0.42], [0, 0, -1], [-0.42, 1.14, 0.14], 1); h.dedos('L', 0.25, 0.3, 0.3, 0, 1); h.dedos('R', 0.25, 0.3, 0.3, 0, 1); },
  respira: (h, t) => { h.olhos = 1; },
};
export const RUN = 0.62;    // duração da corrida até a bola
// Cabeçada: t = 0 é o contato, no alto do salto
const CAB_RUN = 0.95, TESTA = 1.66, PULO = (y) => Math.max(0.16, y - TESTA);
const CABECA = (a) => [
  [-a - 0.02, { hy: 0.84, spine: [0.22, 0, 0], chest: [0.1, 0, 0], head: [-0.4, 0, 0], ...arms([0.7, 0, 0.35], [0.7, 0, -0.35], [-0.6, 0, 0], [-0.6, 0, 0]), thighL: [-0.75, 0, 0.06], thighR: [-0.45, 0, -0.06], shinL: [1.1, 0, 0], shinR: [0.9, 0, 0] }],
  [-0.1, { hy: 0.95, spine: [-0.26, 0, 0], chest: [-0.24, 0, 0], head: [-0.34, 0, 0], ...arms([-0.75, 0, 0.95], [-0.75, 0, -0.95], [-0.9, 0, 0], [-0.9, 0, 0]), thighL: [0.12, 0, 0.1], thighR: [0.2, 0, -0.1], shinL: [0.95, 0, 0], shinR: [1.15, 0, 0] }],
  [0, { hy: 0.95, spine: [0.1, 0, 0], chest: [0.1, 0, 0], head: [0.12, 0, 0], ...arms([0.1, 0, 0.9], [0.1, 0, -0.9], [-0.8, 0, 0], [-0.8, 0, 0]), thighL: [-0.2, 0, 0.1], thighR: [-0.12, 0, -0.1], shinL: [0.6, 0, 0], shinR: [0.7, 0, 0] }],
  [0.13, { hy: 0.95, spine: [0.38, 0, 0], chest: [0.24, 0, 0], head: [0.42, 0, 0], ...arms([0.6, 0, 0.7], [0.6, 0, -0.7], [-0.5, 0, 0], [-0.5, 0, 0]), thighL: [-0.42, 0, 0.1], thighR: [-0.3, 0, -0.1], shinL: [0.4, 0, 0], shinR: [0.45, 0, 0] }],
  [a, { hy: 0.86, spine: [0.3, 0, 0], head: [-0.05, 0, 0], ...arms([0.1, 0, 0.7], [0.1, 0, -0.7], [-0.6, 0, 0], [-0.6, 0, 0]), thighL: [-0.6, 0, 0.1], thighR: [-0.35, 0, -0.1], shinL: [0.85, 0, 0], shinR: [0.75, 0, 0] }],
  [a + 0.3, { ...idlePose(0), head: [-0.12, 0, 0] }],
];

export class Kicker {
  constructor(look, kit) { this.h = new Human(look, kit, 1); this.group = this.h.group; this.reset({ x: 0, z: 11 }, 'R'); }
  reset(ball, foot = 'R', yaw = 0) { this.ball = ball; this.foot = foot; this.yaw = yaw; this.pw = 1; this.mode = 'idle'; this.t = 0; this.cel = null; this.cab = this.yaw0 = null; }
  // Cambalhota (flip) ou estrelinha (roll): gira o corpo inteiro em volta do quadril
  vira() { const r = this.h.root, a = this.flip, b = this.roll || 0, p = 0.95 * this.h.scale; if (a) { r.rotation.x = a; r.position.set(0, (1 - Math.cos(a)) * p, -Math.sin(a) * p); } else if (b) { r.rotation.z = b; r.position.set(Math.sin(b) * p, (1 - Math.cos(b)) * p, 0); } }
  // Embaixadinhas (menu e vestiário). Devolve a posição da bola.
  juggle(clock, x, z, yaw) {
    const T = 0.82, k = (clock / T) % 1, alt = Math.floor(clock / T) % 2, g = alt ? 1 : -1, next = smooth((k - 0.6) / 0.4), volta = 1 - smooth(k / 0.3);
    return this.embaixa(x, z, yaw, lerp(g, -g, smooth(k)), 0.42 + 4 * 0.42 * k * (1 - k), alt ? volta : next, alt ? next : volta, Math.sin(clock / T * Math.PI) * 0.06);
  }
  // lado: 1 = bola no pé esquerdo, -1 = no direito. upL e upR: quanto cada pé está levantado, de 0 a 1
  embaixa(x, z, yaw, lado, by, upL, upR, sway) {
    const h = this.h, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = fz, rz = -fx, side = lado * 0.11, bx = x + fx * 0.36 + rx * side, bz = z + fz * 0.36 + rz * side;
    this.group.position.set(x, 0, z); this.group.rotation.set(0, yaw, 0); h.root.rotation.set(0, 0, 0); h.root.position.set(0, 0, 0); this.group.updateMatrixWorld(true);
    h.set({ hy: 0.93, hx: -sway * 0.7, spine: [0.1, 0, sway], chest: [0.1, sway, 0], head: [0.34, 0, 0], armL: [0.1, 0, 0.62 + sway], armR: [0.1, 0, -0.62 + sway], foreL: [-0.6, 0, 0], foreR: [-0.6, 0, 0], thighL: [-0.04, 0, 0.07], thighR: [-0.04, 0, -0.07], shinL: [0.12, 0, 0], shinR: [0.12, 0, 0] });
    for (const [s, gs] of [['L', 1], ['R', -1]]) { const up = s === 'L' ? upL : upR, px = x + rx * gs * 0.11 + fx * 0.3 * up, pz = z + rz * gs * 0.11 + fz * 0.3 * up; h.ik('leg', s, V(px, 0.09 + 0.2 * up, pz), V(px + fx * 2, 0.8, pz + fz * 2)); h.flat(s, yaw + gs * 0.12, 0.35 * up); }
    return { x: bx, y: by, z: bz };
  }
  // Vestiário: antebraços à frente do corpo, para ver munhequeira, braçadeira e manga
  showArms(clock, x, z, yaw) {
    const h = this.h, b = Math.sin(clock * 1.6), r = Math.sin(clock * 0.9) * 0.12; this.group.position.set(x, 0, z); this.group.rotation.set(0, yaw, 0); h.root.rotation.set(0, 0, 0); h.root.position.set(0, 0, 0); this.group.updateMatrixWorld(true);
    h.set({ ...idlePose(clock), head: [0.02, 0.1, 0], armL: [-0.12 + b * 0.015, 0, 0.42], armR: [-0.12 - b * 0.015, 0, -0.42], foreL: [-1.5 + r, 0, -0.12], foreR: [-1.5 - r, 0, 0.12], handL: [0, 0.5, 0], handR: [0, -0.5, 0] }); h.flat('L', yaw + 0.2); h.flat('R', yaw - 0.2);
  }
  // Aba do escudo: parado de frente, braços ao lado do corpo
  posa(clock, x, z, yaw) { const h = this.h; this.group.position.set(x, 0, z); this.group.rotation.set(0, yaw, 0); h.root.rotation.set(0, 0, 0); h.root.position.set(0, 0, 0); this.group.updateMatrixWorld(true); h.set(peso(idlePose(clock), clock)); h.flat('L', yaw + 0.2); h.flat('R', yaw - 0.2); }
  // Cabeçada. this.cab: { x, z } = direção do gol; de = { x, z } de onde vem a bola; this.ball = ponto do contato
  cabeceia(clock, t, mood) {
    const h = this.h, b = this.ball, c = this.cab, J = PULO(b.y), a = Math.sqrt(J / 4.905), frente = Math.atan2(c.x, c.z), olha = Math.atan2(c.de.x - b.x, c.de.z - b.z), para = t == null || t < -CAB_RUN; let s, y = 0, face = frente, pose;
    if (para) { s = -2.5; face = frente + wrap(olha - frente) * 0.62; pose = { ...idlePose(clock, b.x), hy: 0.92, spine: [0.12, 0, 0], thighL: [-0.22, 0, 0.13], thighR: [-0.12, 0, -0.13], shinL: [0.3, 0, 0], shinR: [0.26, 0, 0], foreL: [-0.9, 0, 0], foreR: [-0.9, 0, 0] }; }
    else if (t < -a) { const k = clamp((t + CAB_RUN) / (CAB_RUN - a)); s = lerp(-2.5, -0.72, Math.pow(k, 1.3)); face = frente + wrap(olha - frente) * 0.62 * (1 - smooth(k * 1.6)); pose = mixPose(runPose(k * 10.5, clamp(k * 5)), CABECA(a)[0][1], smooth((k - 0.72) / 0.28)); }
    else { s = t < 0 ? lerp(-0.72, -0.24, (t + a) / a) : -0.24 + 1.5 * Math.min(t, a) + 0.35 * smooth((t - a) / 0.4); y = Math.max(0, J - 4.905 * t * t); pose = track(CABECA(a), t); }
    let px = b.x + c.x * s, pz = b.z + c.z * s; this.flip = this.roll = 0; if (mood && t > a + 0.15) { const m = MOODS[mood.id](mood.t + (mood.mais || 0), clock); pose = mixPose(pose, m.p, smooth(mood.t * 3)); y = m.y || 0; px += c.x * (m.f || 0); pz += c.z * (m.f || 0); face += (m.spin || 0) + (m.turn || 0) * smooth(mood.t * 2); this.flip = m.flip || 0; this.roll = m.roll || 0; if (m.lado) { px += Math.cos(face) * m.lado; pz -= Math.sin(face) * m.lado; } }
    this.group.position.set(px, y, pz); this.group.rotation.set(0, face, 0); h.root.position.set(0, 0, 0); h.root.rotation.set(0, 0, 0); this.vira();
    this.group.updateMatrixWorld(true); h.set(pose); if (mood && t > a + 0.15) MOODS[mood.id].after?.(h, mood.t + (mood.mais || 0)); if (para) { h.flat('L', face + 0.25); h.flat('R', face - 0.25); }
  }
  // Festa: comemora parado num ponto do palco, de frente para onde aponta yaw
  festeja(clock, x, y, z, yaw, mood) {
    const h = this.h, m = MOODS[mood.id](mood.t, clock), j = mood.pulo ? Math.abs(Math.sin(mood.t * 5.2)) : 0; this.cab = null; this.flip = 0; this.group.position.set(x, y + (m.y || 0) + j * 0.2, z); this.group.rotation.set(0, yaw, 0); h.root.rotation.set(0, 0, 0); h.root.position.set(0, 0, 0); this.group.updateMatrixWorld(true);
    h.set(mood.pulo ? { ...m.p, thighL: [-0.1 - (1 - j) * 0.35, 0, 0.1], thighR: [-0.1 - (1 - j) * 0.35, 0, -0.1], shinL: [0.2 + (1 - j) * 0.6, 0, 0], shinR: [0.2 + (1 - j) * 0.6, 0, 0] } : m.p);
    if (mood.id === 'taca') { // as mãos seguram os dois lados da taça
      const c = Math.cos(yaw), s = Math.sin(yaw), at = (r, f, yy) => V(x + c * r + s * f, yy, z - s * r + c * f), up = clamp((mood.t - 0.5) / 0.7), f = lerp(0.36, 0.14, up); for (const [l, g] of [['L', 1], ['R', -1]]) { h.ik('arm', l, at(g * 0.13, f, mood.y), at(g * 0.75, 0.25 - up * 0.1, y + lerp(0.9, 1.75, up))); }
    } if (!mood.pulo && !m.y) { h.flat('L', yaw + 0.2); h.flat('R', yaw - 0.2); }
  }
  // t: tempo relativo ao contato (negativo = corrida); mood: null | {id, t}
  update(clock, t, mood) {
    if (this.cab) return this.cabeceia(clock, t, mood); const s = this.foot === 'R' ? 1 : -1, h = this.h, b = this.ball, yaw = this.yaw;
    const fx = Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;         // frente e direita do batedor
    const at = (f, r) => ({ x: b.x + fx * f + rx * r * s, z: b.z + fz * f + rz * r * s });
    const c0 = this.yaw0 == null ? at(-2.35, -1.5) : { x: b.x - Math.sin(this.yaw0) * 2.35 - Math.cos(this.yaw0) * 1.5 * s, z: b.z + Math.cos(this.yaw0) * 2.35 - Math.sin(this.yaw0) * 1.5 * s }, c1 = at(-0.3, -0.2), c2 = at(0.35, -0.12);
    const post = STANCE[this.stance] || hipsPose, parado = ['aberta', 'quicando', 'aquece'].includes(this.stance) ? post : (c) => peso(post(c), c), C = CORRE[this.corrida] || CORRE.normal; let px, pz, face, pose, plant = 0, gy = 0, solto = false, espera = false, gesto = false;
    if (t == null || t < -RUN) { px = c0.x; pz = c0.z; face = Math.atan2(b.x - px, b.z - pz); pose = parado(clock); solto = ['aberta', 'quicando', 'aquece'].includes(this.stance); espera = true; }
    else if (t < 0) {
      const k0 = 1 + t / RUN, k = C.para ? (k0 < 0.34 ? k0 * 1.35 : k0 < 0.56 ? 0.459 + (k0 - 0.34) * 0.12 : lerp(0.4854, 1, Math.pow((k0 - 0.56) / 0.44, 0.9))) : k0, e = Math.pow(k, 1.35); px = lerp(c0.x, c1.x, e); pz = lerp(c0.z, c1.z, e);
      const a = Math.atan2(b.x - c0.x, b.z - c0.z), g = Math.atan2(fx, fz); face = a + wrap(g - a) * smooth(k * 1.2 - 0.35);
      if (C.zig) { const l = C.zig * Math.sin(k * Math.PI * 3) * (1 - smooth((k - 0.7) / 0.3)); px += Math.cos(a) * l; pz -= Math.sin(a) * l; face += Math.cos(k * Math.PI * 3) * 0.6 * (1 - smooth((k - 0.55) / 0.3)) * smooth(k * 6); }
      if (C.gira) face -= Math.PI * 2 * smooth((k - 0.1) / 0.5) * (k < 0.6 ? 1 : 0);
      const run = runPose(k * C.f + 1.2, clamp(k * 4) * C.a); if (C.up) gy = C.up * Math.abs(Math.sin(k * 7)) * smooth((0.72 - k) / 0.15); pose = mixPose(run, chute(this.pw, t), smooth((t + 0.26) / 0.12)); if (k < 0.12) pose = mixPose(parado(clock), pose, smooth(k / 0.12));
      plant = smooth((t + 0.16) / 0.06);
    } else {
      const e = smooth(t / 0.5); px = lerp(c1.x, c2.x, e); pz = lerp(c1.z, c2.z, e); face = Math.atan2(fx, fz); pose = chute(this.pw, t); plant = 1 - smooth((t - 0.12) / 0.12);
    }
    if (mood && t > 0.5) { const m = MOODS[mood.id](mood.t + (mood.mais || 0), clock); gesto = s < 0 && !!MOODS[mood.id].after; pose = mixPose(gesto ? swap(pose) : pose, m.p, mood.mais ? 1 : smooth(mood.t * 3)); if (mood.mais) { const c = Math.cos(face), q = Math.sin(face); px += c * m.entra.x + q * m.entra.f; pz += c * m.entra.f - q * m.entra.x; } gy = m.y || 0; px += fx * (m.f || 0); pz += fz * (m.f || 0); face += (m.spin || 0) + (m.turn || 0) * smooth(mood.t * 2); this.flip = m.flip || 0; this.roll = m.roll || 0; if (m.lado) { px += Math.cos(face) * m.lado; pz -= Math.sin(face) * m.lado; } } else this.flip = this.roll = 0;
    if (s < 0 && !gesto) pose = swap(pose);   // gesto com mão certa (after) não se espelha
    this.group.position.set(px, gy, pz); this.group.rotation.set(0, face, 0); h.root.position.set(0, 0, 0); h.root.rotation.set(0, 0, 0);
    this.vira();
    this.group.updateMatrixWorld(true); h.set(pose); if (espera) DEPOIS[this.stance]?.(h, clock);
    if (mood && t > 0.5) MOODS[mood.id].after?.(h, mood.t + (mood.mais || 0));
    const K = this.foot, O = K === 'R' ? 'L' : 'R';
    if (plant > 0) { const q = at(-0.05, -0.25); h.ik('leg', O, V(q.x, 0.085, q.z), V(q.x + fx, 0.6, q.z + fz), plant); h.flat(O, face); }
    if (t != null && t > -0.1 && t < 0.09) {
      const k = t < 0 ? (t + 0.1) / 0.1 : 1, f = t < 0 ? lerp(-0.62, -0.2, k * k) : -0.2 + t * 6.2, y = t < 0 ? lerp(0.36, 0.1, k) : 0.1 + t * 3.2, q = at(f, t < 0 ? lerp(0.1, 0.02, k) : 0);
      const w = t < 0 ? smooth(k * 1.6) : 1 - smooth(t / 0.09); h.ik('leg', K, V(q.x, y, q.z), V(q.x + fx * 2, 0.8, q.z + fz * 2), w); h.flat(K, face - s * 0.35, 0.55);
    } else if (t == null || t < -RUN || t > 0.6) { if (!mood && !solto) { h.flat('L', face + 0.25); h.flat('R', face - 0.25); } else if (solto && this.stance === 'aberta') { h.flat('L', face + 0.4); h.flat('R', face - 0.4); } }
  }
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const arms = (l, r, fl, fr) => ({ armL: l, armR: r, foreL: fl, foreR: fr });
export const MOODS = {
  bracos: (t) => ({ p: { ...runPose(t * 9, 0.8), punho: 0, ...arms([0, 0, 1.75], [0, 0, -1.75], [-0.15, 0, 0], [-0.15, 0, 0]), chest: [-0.15, 0, 0], head: [-0.25, 0, 0] }, f: Math.min(t, 1.8) * 2, turn: 0 }),
  soco: (t) => { const u = clamp((t - 0.25) / 0.62), j = Math.sin(u * Math.PI), pre = smooth(t / 0.2) * (1 - smooth((t - 0.25) / 0.12)), k = smooth((t - 0.86) / 0.22), P = { punho: 1, hy: 0.95 - pre * 0.12, spine: [-0.08 + pre * 0.25, 0.12 * j, 0], chest: [-0.05, 0, 0], head: [-0.24, 0, 0], ...arms([0.5 * j, 0, 0.35], [lerp(0.7, -2.8, smooth((t - 0.2) / 0.22)), 0, -0.12], [-1.35, 0, 0], [-0.9 + 0.75 * smooth((t - 0.25) / 0.2), 0, 0]), thighL: [-0.3 * pre - 1.15 * j, 0, 0.08], shinL: [0.6 * pre + 1.5 * j, 0, 0], thighR: [-0.3 * pre + 0.12 * j, 0, -0.08], shinR: [0.6 * pre + 0.55 * j, 0, 0], footR: [0.5 * j, 0, 0] }; return { p: k > 0 ? mixPose(P, MOODS.vibra(t).p, k) : P, y: j * 0.55, f: 0.9 * smooth(t / 0.9), turn: 0 }; },
  joelhos: (t) => { const k = smooth((t - 0.35) * 3); return { p: { hy: lerp(0.9, 0.5, k), spine: [-0.2 * k, 0, 0], chest: [-0.25 * k, 0, 0], head: [-0.35 * k, 0, 0], ...arms([-0.5, 0, 1.3 + 0.9 * k], [-0.5, 0, -1.3 - 0.9 * k], [-0.3, 0, 0], [-0.3, 0, 0]), thighL: [-0.2, 0, 0.16], thighR: [-0.2, 0, -0.16], shinL: [0.4 + 1.35 * k, 0, 0], shinR: [0.4 + 1.35 * k, 0, 0], footL: [0.5 * k, 0, 0], footR: [0.5 * k, 0, 0] }, f: 2.6 * (1 - Math.exp(-2.2 * t)) }; },
  samba: (t) => { const a = Math.sin(t * 12), b = Math.cos(t * 12); return { p: { hy: 0.93 + Math.abs(a) * 0.02, hips: [0, a * 0.35, b * 0.1], spine: [0.05, -a * 0.3, -b * 0.08], head: [-0.05, a * 0.12, 0], ...arms([-0.35 + a * 0.3, 0, 0.75], [-0.35 - a * 0.3, 0, -0.75], [-1.35, 0, 0], [-1.35, 0, 0]), thighL: [-0.25 - a * 0.3, 0, 0.12], shinL: [0.5 + a * 0.35, 0, 0], thighR: [-0.25 + a * 0.3, 0, -0.12], shinR: [0.5 - a * 0.35, 0, 0] }, turn: 0 }; },
  mortal: (t) => { const k = clamp((t - 0.35) / 0.75), tuck = Math.sin(k * Math.PI), pre = smooth(t / 0.3) * (1 - smooth((t - 0.3) / 0.1)); return { p: { hy: 0.95 - pre * 0.25 , spine: [0.1 + tuck * 0.5 + pre * 0.3, 0, 0], ...arms([-2.6 * (1 - tuck) * (t > 0.3 ? 1 : 0) + pre * 0.9 - tuck, 0, 0.4], [-2.6 * (1 - tuck) * (t > 0.3 ? 1 : 0) + pre * 0.9 - tuck, 0, -0.4], [-0.5, 0, 0], [-0.5, 0, 0]), thighL: [-1.9 * tuck - pre * 0.9, 0, 0.1], thighR: [-1.9 * tuck - pre * 0.9, 0, -0.1], shinL: [1.9 * tuck + pre * 1.4, 0, 0], shinR: [1.9 * tuck + pre * 1.4, 0, 0] }, y: Math.sin(k * Math.PI) * 1.15, flip: -k * Math.PI * 2 * (k < 1 ? 1 : 0), turn: 0 }; },
  // goleiro frio: ajeita as luvas e nem comemora. Goleiro provocador: balança o dedo, "aqui não"
  calmo: (t) => { const a = Math.sin(t * 5) * 0.1; return { p: { ...idlePose(t), cara: [0, 0.75, -0.15, 0.2], punho: 0.3, head: [0.12, 0, 0], ...arms([-0.75, 0, -0.1 + a], [-0.75, 0, 0.1 + a], [-1.45, 0, -0.55], [-1.45, 0, 0.55]) } }; },
  provoca: (t) => ({ p: { cara: [0.1, 0.9, -0.5, 0.3], hy: 0.945, spine: [-0.04, 0, 0], chest: [-0.1, 0, 0], head: [-0.12, Math.sin(t * 5) * 0.16, 0], ...arms([0.15, 0, 0.35], [-1.35, 0, -0.3 + Math.sin(t * 9) * 0.22], [-1.1, 0, -0.5], [-1.25, 0, 0]), thighL: [-0.05, 0, 0.18], thighR: [-0.05, 0, -0.18], shinL: [0.08, 0, 0], shinR: [0.08, 0, 0] } }),
  triste: (t) => ({ p: { cara: [0.22, -0.9, 1, 0.2], olhos: 0.45 + 0.3 * smooth(Math.sin(t * 1.3)), hy: 0.94, spine: [0.22, 0, 0], chest: [0.16, 0, 0], head: [0.45, Math.sin(t * 2) * 0.12, 0], ...arms([-2.3, 0, 0.75], [-2.3, 0, -0.75], [-2.05, 0, -0.5], [-2.05, 0, 0.5]), thighL: [-0.05, 0, 0.1], thighR: [-0.05, 0, -0.1], shinL: [0.08, 0, 0], shinR: [0.08, 0, 0] }, f: Math.min(t, 1) * 0.3 }),
  // defesa: soca o ar com os dois braços e solta o grito
  vibra: (t) => { const q = t * 7.5, a = Math.sin(q), b = Math.max(0, a); return { p: { punho: 1, cara: [0.75 + 0.25 * b, 0.35, -0.9, 0.1], olhos: 0.3 * b, hy: 0.9 + 0.035 * b, spine: [0.16 - 0.12 * b, 0, 0], chest: [0.04 - 0.1 * b, 0, 0], head: [-0.2 - 0.12 * b, 0, 0], ...arms([-1.05 + a * 0.4, 0, 0.42], [-1.05 + a * 0.4, 0, -0.42], [-1.75 + 0.2 * a, 0, 0], [-1.75 + 0.2 * a, 0, 0]), thighL: [-0.32, 0, 0.24], thighR: [-0.32, 0, -0.24], shinL: [0.55 - 0.12 * b, 0, 0], shinR: [0.55 - 0.12 * b, 0, 0] } }; },
  // defesa grande: abre os braços, enche o peito e ruge para a torcida
  ruge: (t) => { const k = smooth((t - 0.55) / 0.35), v = Math.sin(t * 23) * 0.02 * k; return { p: { punho: 1, cara: [lerp(0.3, 1, k), 0.15, -1, 0], olhos: 0.45 * k, hy: 0.915, spine: [0.12 - 0.26 * k, v, 0], chest: [0.06 - 0.2 * k, v, 0], head: [-0.05 - 0.3 * k + v, v, 0], ...arms([-0.9 + 0.75 * k, 0, lerp(0.2, 0.95, k) + v], [-0.9 + 0.75 * k, 0, -lerp(0.2, 0.95, k) - v], [-1.5 + 0.35 * k, 0, 0], [-1.5 + 0.35 * k, 0, 0]), thighL: [-0.26, 0, 0.28], thighR: [-0.26, 0, -0.28], shinL: [0.42, 0, 0], shinR: [0.42, 0, 0] } }; },
  // gol sofrido: cai de joelhos e bate no chão; reclama com a defesa; mãos na cintura, balançando a cabeça
  chao: (t) => { const k = smooth((t - 0.25) / 0.6), q = Math.max(0, t - 0.95) / 0.75, b = q > 0 && q < 2 ? Math.sin((q % 1) * Math.PI) ** 2 : 0; return { p: { punho: 0.9, cara: [0.25 + 0.4 * b, -0.8, 0.5 - 1.2 * b, 0], olhos: 0.5 + 0.4 * b, hy: lerp(0.93, 0.44, k), spine: [0.5 * k - 0.1 * b, 0, 0], chest: [0.42 * k - 0.1 * b, 0, 0], head: [0.3 * k, 0, 0], ...arms([-1.0 * k, 0, 0.16], [-1.0 * k - 0.95 * b, 0, -0.16], [-0.3, 0, 0], [-0.3 - 0.75 * b, 0, 0]), thighL: [-0.45 * k, 0, 0.2], thighR: [-0.45 * k, 0, -0.2], shinL: [2.0 * k, 0, 0], shinR: [2.0 * k, 0, 0], footL: [0.6 * k, 0, 0], footR: [0.6 * k, 0, 0] } }; },
  bronca: (t) => { const b = Math.sin(t * 7), g = Math.sin(t * 1.7); return { p: { punho: 0.08, cara: [0.55 + 0.35 * Math.sin(t * 13), -0.5, -1, 0.15], hy: 0.935, spine: [0.04, g * 0.22, 0], chest: [-0.04, g * 0.16, 0], head: [-0.06 + b * 0.05, g * 0.3, 0], ...arms([-0.42 + b * 0.14, 0, 0.34], [-0.42 + b * 0.14, 0, -0.34], [-1.0 - b * 0.22, 0, 0.62], [-1.0 - b * 0.22, 0, -0.62]), thighL: [-0.08, 0, 0.18], thighR: [-0.08, 0, -0.18], shinL: [0.14, 0, 0], shinR: [0.14, 0, 0] } }; },
  cintura: (t) => { const n = Math.sin(t * 3.4) * 0.3; return { p: { punho: 0.5, cara: [0, -0.8, 0.45, 0], olhos: 0.35, hy: 0.945, spine: [0.07, 0, 0], chest: [0.06, 0, 0], head: [0.28, n, 0], ...arms([0.32, 0, 0.72], [0.32, 0, -0.72], [-0.95, 0, -1.25], [-0.95, 0, 1.25]), thighL: [-0.04, 0, 0.14], thighR: [-0.04, 0, -0.14], shinL: [0.08, 0, 0], shinR: [0.08, 0, 0] } }; },
};

// Protesto: para, cobre a boca com uma mão e aponta os dedos da outra, em forma de arma, para a têmpora
MOODS.protesto = (t) => { const b = Math.sin(t * 1.7), k = smooth(t / 0.7), r = runPose(t * 9, 0.6); return { p: mixPose(r, { hy: 0.945 + b * 0.002, spine: [-0.02 + b * 0.008, 0, 0], chest: [-0.04 + b * 0.01, 0, 0], head: [-0.06, 0, 0], armL: [0.05, 0, 0.3], armR: [0.05, 0, -0.3], foreL: [-0.5, 0, 0], foreR: [-0.5, 0, 0], thighL: [-0.03, 0, 0.13], thighR: [-0.03, 0, -0.13], shinL: [0.06, 0, 0], shinR: [0.06, 0, 0] }, k), f: 1.1 * (1 - Math.exp(-3 * t)), turn: 0 }; };
MOODS.protesto.after = (h, t) => {
  const a = smooth((t - 0.3) / 0.4), b = smooth((t - 0.55) / 0.45);
  h.olhos = clamp((t - 0.7) / 0.35); if (a > 0) h.dedos('L', 0.07, 0.05, 0.08, -0.12, a, 0.42);   // fecha os olhos quando a mão chega
  if (a > 0) h.toHead('L', [0.078, -0.012, 0.142], [-1, 0.62, 0.0], [-0.12, 0, -1], [0.5, -0.5, 0.22], a);   // na diagonal, tapando boca e nariz, com o polegar subindo ao lado do nariz
  if (b > 0) {
    h.toHead('R', [-0.243, 0.076, 0.07], [1, 0.16, -0.14], [0, 0, -1], [-0.55, -0.42, 0.16], b);
    h.dedos('R', 0, 0.03, 0.72, -0.42, b);   // cano de dois dedos, polegar para cima
  }
};

// Ergue a taça: freia, a taça sobe das mãos até o alto e dança com quem a segura
MOODS.erguer = (t) => { const k = smooth(t / 0.5), m = MOODS.taca(t); return { p: mixPose(runPose(t * 9, 0.6), m.p, k), f: 1.1 * (1 - Math.exp(-3 * t)), turn: 0 }; };
MOODS.erguer.after = (h, t) => {
  const w = smooth((t - 0.3) / 0.25); if (w <= 0) return; if (!h.copo) h.root.add((h.copo = fazTaca())); const up = smooth((t - 0.6) / 0.7), b = t > 1.4 ? Math.sin(t * 7) * 0.035 : 0, y = lerp(1.16, 1.98, up) + b, f = lerp(0.36, 0.14, up), em = (x, yy, z) => h.root.localToWorld(V(x, yy, z));
  h.copo.visible = true; h.copo.scale.setScalar(w); h.copo.position.set(0, y, f); h.copo.rotation.set(0.12 * up, Math.sin(t * 1.6) * 0.18, Math.sin(t * 3.5) * 0.05 * up);
  for (const [l, g] of [['L', 1], ['R', -1]]) h.ik('arm', l, em(g * 0.13, y + 0.17, f), em(g * 0.75, lerp(0.9, 1.75, up), 0.25 - up * 0.1), w);
};

// Mais comemorações
MOODS.aviao = (t) => { const k = smooth(t / 0.35), b = Math.sin(t * 2.6) * 0.3; return { p: mixPose(runPose(t * 9, 0.85), { ...runPose(t * 9, 0.85), punho: 0, spine: [0.3, 0, b], head: [-0.4, 0, -b * 0.6], ...arms([0, 0, 1.5 + b], [0, 0, -1.5 + b], [-0.06, 0, 0], [-0.06, 0, 0]) }, k), f: Math.min(t, 2) * 1.7, spin: Math.sin(t * 1.3) * 0.5, turn: 0 }; };
MOODS.nana = (t) => { const k = smooth(t / 0.5), s = Math.sin(t * 3.4); return { p: mixPose(runPose(t * 9, 0.5), { hy: 0.94, hx: s * 0.02, hips: [0, 0, s * 0.05], spine: [0.02, s * 0.14, -s * 0.06], head: [0.34, 0.12 + s * 0.08, 0.06], ...arms([-0.42, 0.1, 0.2], [-0.5, -0.1, -0.2], [-1.12, 0, -1.0], [-1.3, 0, 0.95]), thighL: [-0.12, 0, 0.14], thighR: [-0.12, 0, -0.14], shinL: [0.22 + s * 0.06, 0, 0], shinR: [0.22 - s * 0.06, 0, 0] }, k), f: Math.min(t, 0.6) * 1.2, turn: 0 }; };
// os antebraços fazem o berço, um atrás do outro, e balançam juntos
MOODS.nana.after = (h, t) => { const w = surge(t, 0.25, 0.35), s = Math.sin(t * 3.4), x = 0.035 * s, y = 0.02 * s; if (w <= 0) return; h.toPeito('L', [-0.055 + x, 1.1 + y, 0.235], [-1, 0.12, -0.12], [0, 0.75, -0.65], [0.42 + x, 1.03, 0.1], w); h.toPeito('R', [0.045 + x, 1.13 - y, 0.31], [1, 0.22, -0.3], [0, 0.6, -0.8], [-0.42 + x, 1.03, 0.14], w); for (const l of ['L', 'R']) h.dedos(l, 0.22, 0.22, 0.24, 0, w); };
MOODS.silencio = (t) => { const k = smooth(t / 0.6), b = Math.sin(t * 1.6); return { p: mixPose(runPose(t * 9, 0.7), { hy: 0.945, spine: [-0.03 + b * 0.008, 0, 0], chest: [-0.06, 0, 0], head: [-0.05, b * 0.16, 0], ...arms([0.35, 0, 0.72], [0.05, 0, -0.3], [-1.0, 0, -1.25], [-0.5, 0, 0]), thighL: [-0.03, 0, 0.12], thighR: [-0.03, 0, -0.12], shinL: [0.06, 0, 0], shinR: [0.06, 0, 0] }, k), f: 1.3 * (1 - Math.exp(-3 * t)), turn: 0 }; };
MOODS.silencio.after = (h, t) => { const b = smooth((t - 0.45) / 0.4), v = Math.sin(t * 2.2) * 0.004; if (b <= 0) return; h.toHead('R', [0.012, -0.1 + v, 0.158], [-0.04, 1, -0.02], [0.75, 0, -0.66], [-0.5, -0.62, 0.2], b); h.dedos('R', 0, 1, 1, 0.1, b, -0.7); };   // o indicador encosta nos lábios; a mão fica de quina, com o polegar para dentro
MOODS.giro = (t) => { // corre, salta girando e cai de peito aberto
  const a = clamp((t - 0.55) / 0.62), ar = Math.sin(a * Math.PI), pre = smooth((t - 0.32) / 0.2) * (1 - smooth((t - 0.55) / 0.1)), cai = smooth((t - 1.12) / 0.12), am = cai * Math.exp(-Math.max(0, t - 1.2) * 5);
  const base = { hy: 0.94 - pre * 0.2 - am * 0.1, spine: [pre * 0.35 - cai * 0.16, 0, 0], chest: [-cai * 0.14, 0, 0], head: [-0.05 - cai * 0.22, 0, 0], ...arms([-2.5 * ar * (1 - cai) + 0.42 * cai, 0, 0.25 + 0.45 * cai], [-2.5 * ar * (1 - cai) + 0.42 * cai, 0, -0.25 - 0.45 * cai], [-0.5 * (1 - cai), 0, 0], [-0.5 * (1 - cai), 0, 0]), thighL: [-pre * 0.75 - ar * 0.25 - am * 0.5, 0, 0.1 + 0.25 * cai], thighR: [-pre * 0.75 - ar * 0.1 - am * 0.5, 0, -0.1 - 0.25 * cai], shinL: [pre * 1.4 + ar * 0.9 + am * 0.9, 0, 0], shinR: [pre * 1.4 + ar * 0.7 + am * 0.9, 0, 0] };
  return { p: t < 0.35 ? mixPose(runPose(t * 9, 0.9), base, smooth(t / 0.35)) : base, y: ar * 0.62 - cai * 0.045, f: Math.min(t, 1.15) * 1.5, spin: smooth(a) * Math.PI * 2 * (a < 1 ? 1 : 0), turn: 0 };
};
MOODS.medita = (t) => { const k = smooth((t - 0.2) / 0.6), b = Math.sin(t * 1.5); return { p: mixPose(runPose(t * 8, 0.4), { hy: 0.14, spine: [-0.02 + b * 0.012, 0, 0], chest: [b * 0.014, 0, 0], head: [0.05, 0, 0], ...arms([-0.55, 0, 0.42], [-0.55, 0, -0.42], [-0.62, 0, -0.1], [-0.62, 0, 0.1]), thighL: [-1.42, 0.95, 0.35], thighR: [-1.42, -0.95, -0.35], shinL: [2.25, 0, 0], shinR: [2.25, 0, 0] }, k), f: 0.5 * k, turn: 0 }; };
// pernas cruzadas no chão, uma na frente da outra, e as mãos nos joelhos com o polegar no indicador
MOODS.medita.after = (h, t) => { const w = surge(t, 0.35, 0.4); if (w <= 0) return; h.olhos = surge(t, 0.9, 0.4); const g = h.group, em = (x, y, z) => g.localToWorld(V(x, y, z)); for (const [s, k] of [['L', 1], ['R', -1]]) { const z = s === 'L' ? 0.36 : 0.25; h.ik('leg', s, em(-k * 0.13, 0.075, z), em(k * 1.2, 0.35, 0.45), w); h.flat(s, g.rotation.y - k * 1.15, 0.25); const j = g.worldToLocal(h.bones['shin' + s].getWorldPosition(V(0, 0, 0))); h.leva(h.group, s, [j.x - k * 0.02, j.y + 0.085, j.z - 0.02], [k * 0.45, -0.1, 1], [0, 1, 0.1], [k * 0.5, 0.35, -0.25], w); h.dedos(s, 0.55, 0.12, 0.16, 0.1, w, -0.7); } };
MOODS.peixinho = (t) => { // mergulha e desliza de barriga
  const a = clamp((t - 0.45) / 0.4), v = smooth(a), d = Math.max(0, t - 0.7); return { p: mixPose(runPose(t * 10, 0.9), { hy: 0.95, spine: [-0.3 * v, 0, 0], chest: [-0.2 * v, 0, 0], head: [-0.75 * v, 0, 0], ...arms([-2.75, 0, 0.32], [-2.75, 0, -0.32], [-0.12, 0, 0], [-0.12, 0, 0]), thighL: [0.12, 0, 0.12], thighR: [0.12, 0, -0.12], shinL: [0.3 + 0.2 * Math.sin(t * 9) * v, 0, 0], shinR: [0.3 - 0.2 * Math.sin(t * 9) * v, 0, 0], footL: [0.8, 0, 0], footR: [0.8, 0, 0] }, smooth((t - 0.2) / 0.3)), y: Math.sin(a * Math.PI) * 0.28 - 0.79 * v, flip: 1.5 * v, f: Math.min(t, 0.8) * 2 + 1.6 * (1 - Math.exp(-1.7 * d)), turn: 0 };
};

// ───── comemorações com gesto ─────
const firme = { hy: 0.946, thighL: [-0.03, 0, 0.12], thighR: [-0.03, 0, -0.12], shinL: [0.06, 0, 0], shinR: [0.06, 0, 0] }, freia = (v, k = 3) => (t) => v * (1 - Math.exp(-k * t)), LADO = (t, q) => Math.sin(t * q);
// corre um pouco, freia e entra na pose
const para = (q, pose, f = 1.2) => (t) => { const k = smooth(t / q); return { p: mixPose(runPose(t * 9, 0.7), { ...firme, ...pose(t) }, k), f: freia(f)(t), turn: 0 }; };
const surge = (t, a, d = 0.4) => smooth((t - a) / d);
MOODS.ceu = para(0.6, (t) => { const b = LADO(t, 1.8) * 0.03; return { spine: [-0.06, 0, 0], chest: [-0.12 + b, 0, 0], head: [-0.42 + b, 0, 0], ...arms([-2.75, 0, 0.3 + b], [-2.75, 0, -0.3 - b], [-0.1, 0, 0], [-0.1, 0, 0]) }; });
MOODS.ceu.after = (h, t) => { const b = surge(t, 0.35); h.olhos = surge(t, 1.1, 0.5) * (1 - surge(t, 2.5, 0.3)); for (const s of ['L', 'R']) h.dedos(s, 0, 1, 1, 0.5, b); };
MOODS.escudo = para(0.5, (t) => { const b = Math.abs(LADO(t, 7)); return { hy: 0.94, spine: [0.02, 0.1, 0], chest: [-0.1 - b * 0.03, 0.05, 0], head: [-0.16, 0.1 + LADO(t, 1.4) * 0.2, 0], ...arms([0, 0, 0.3], [-1.75, 0, -0.75 + LADO(t, 1.4) * 0.12], [-0.5, 0, 0], [-0.15, 0, 0]) }; }, 1.6);
MOODS.escudo.after = (h, t) => { const w = surge(t, 0.3, 0.3), b = Math.max(0, LADO(t, 7)) ** 0.7; if (w <= 0) return; h.toPeito('L', [0.045 + b * 0.05, 1.27, 0.165 + b * 0.13], [-1, 0.3, -0.12], [0, 0, -1], [0.5, 1.08, 0.2], w); h.dedos('L', 0.12, 0.12, 0.12, 0.1, w); h.dedos('R', 0, 1, 1, 0.1, w, -0.8); };   // o escudo fica no lado direito do peito: a mão esquerda bate nele e a outra aponta para a torcida
MOODS.orelha = para(0.55, (t) => { const g = LADO(t, 1.3); return { spine: [0.1, g * 0.22, 0.03], chest: [0.06, g * 0.16, 0], head: [0.02, g * 0.3 - 0.12, 0.16], ...arms([0.3, 0, 0.7], [0, 0, -0.4], [-1.0, 0, -1.25], [-0.6, 0, 0]) }; });
MOODS.orelha.after = (h, t) => { const w = surge(t, 0.35), v = LADO(t, 5) * 0.006; if (w <= 0) return; h.toHead('R', [-0.152 + v, -0.012, -0.005], [0.06, 1, 0.06], [0.42, 0, 1], [-0.95, -0.7, -0.05], w); h.dedos('R', 0.16, 0.18, 0.2, 0, w); };   // concha atrás da orelha, com a palma para a frente
MOODS.continencia = (t) => { const k = smooth(t / 0.5), b = LADO(t, 1.6) * 0.01, d = t > 0.6 ? Math.exp(-(t - 0.6) * 7) * Math.sin(clamp((t - 0.6) * 5) * Math.PI) : 0; return { p: mixPose(runPose(t * 9, 0.7), { hy: 0.952 - d * 0.05, spine: [-0.04, 0, 0], chest: [-0.12 + b, 0, 0], head: [-0.05, 0, 0], ...arms([0.02, 0, 0.09], [0, 0, -0.5], [-0.04, 0, 0], [-1, 0, 0]), thighL: [0, 0, 0.03], thighR: [0, 0, -0.03], shinL: [0.01, 0, 0], shinR: [0.01, 0, 0], footL: [0, 0.25, 0], footR: [0, -0.25, 0] }, k), f: freia(1.1)(t), turn: 0 }; };
MOODS.continencia.after = (h, t) => { const w = surge(t, 0.55, 0.22) * (1 - surge(t, 3.6, 0.2)); if (w > 0) { h.toHead('R', [-0.222, 0.125, 0.11], [1, 0.3, -0.16], [0, -1, 0.25], [-0.62, 0.02, 0.05], w); h.dedos('R', 0, 0, 0, 0.12, w); } };
MOODS.coracao = para(0.55, (t) => { const b = LADO(t, 5) * 0.5 + 0.5, g = LADO(t, 1.5); return { spine: [-0.02, 0, g * 0.06], chest: [-0.05 - b * 0.03, 0, g * 0.04], head: [0, 0, -g * 0.1], ...arms([-0.7, 0, 0.3], [-0.7, 0, -0.3], [-1, 0, 0], [-1, 0, 0]) }; });
MOODS.coracao.after = (h, t) => { const w = surge(t, 0.3), z = 0.33 + 0.04 * Math.max(0, LADO(t, 5)), y = 1.29; if (w <= 0) return; for (const [s, g] of [['L', 1], ['R', -1]]) { h.toPeito(s, [g * 0.093, y, z], [-g * 0.3, 1, 0], [-g, -0.3, 0], [g * 0.6, 1.02, 0.12], w); h.dedos(s, 0.5, 0.5, 0.52, 0.3, w, -1.55); } };   // os dedos fazem as duas curvas de cima e os polegares se encontram embaixo
MOODS.frio = para(0.5, (t) => { const v = LADO(t, 46) * 0.018, k = Math.abs(LADO(t, 5)) * 0.04; return { hy: 0.925 + v * 0.3, hips: [0, v, 0], spine: [0.14 + k, v * 1.5, 0], chest: [0.12, v, 0], head: [0.1, v * 2 + LADO(t, 1.5) * 0.25, v], ...arms([-0.6, 0, 0.1], [-0.6, 0, -0.1], [-1.5, 0, 0], [-1.5, 0, 0]), thighL: [-0.16, 0, 0.03], thighR: [-0.16, 0, -0.03], shinL: [0.3 + v, 0, 0], shinR: [0.3 - v, 0, 0] }; });
MOODS.frio.after = (h, t) => { const w = surge(t, 0.3, 0.35), e = LADO(t, 9) * 0.045; if (w <= 0) return; h.toPeito('L', [-0.075, 1.26 + e, 0.225], [-0.95, 0.42, -0.2], [-0.2, 0, -1], [0.4, 1.1, 0.24], w); h.toPeito('R', [0.105, 1.3 - e, 0.235], [0.9, 0.42, -0.5], [0.2, 0, -1], [-0.4, 1.12, 0.26], w); for (const s of ['L', 'R']) h.dedos(s, 0.22, 0.24, 0.26, 0, w); };
const ROBO = [ // braços em ângulo reto, um tranco de cada vez
  { ...arms([-0.1, 0, 0.2], [-0.1, 0, -0.2], [-1.57, 0, 0], [-1.57, 0, 0]) }, { spine: [0, 0.4, 0], head: [0, 0.4, 0], ...arms([-1.57, 0, 0.1], [-0.1, 0, -0.2], [0, 0, 0], [-1.57, 0, 0]) },
  { spine: [0, 0.4, 0], head: [0, -0.5, 0], ...arms([0, 0, 1.57], [0, 0, -1.57], [-1.57, 1.57, 0], [-1.57, 1.57, 0]) }, { spine: [0.1, -0.4, 0], head: [0.2, -0.3, 0], ...arms([0, 0, 1.57], [0, 0, -1.57], [-1.57, 0, 0], [1.57 - 3.14, 0, 0]), hy: 0.9, thighL: [-0.35, 0, 0.14], thighR: [-0.35, 0, -0.14], shinL: [0.68, 0, 0], shinR: [0.68, 0, 0] },
  { spine: [0, -0.4, 0], head: [0, 0.35, 0.25], ...arms([-0.1, 0, 0.2], [-1.57, 0, -0.1], [-1.57, 0, 0], [0, 0, 0]) }, { spine: [0.35, 0, 0], head: [-0.2, 0, 0], ...arms([-0.45, 0, 0.55], [-0.45, 0, -0.55], [-0.1, 0, 0], [-0.1, 0, 0]) },
].map((p) => ({ ...firme, ...p }));
MOODS.robo = (t) => { const u = Math.max(0, t - 0.4) / 0.42, i = Math.floor(u), q = clamp((u - i) * 3.2), k = smooth(q) + 0.09 * Math.sin(q * Math.PI) * (q < 1 ? 1 : 0), n = ROBO.length; return { p: mixPose(runPose(t * 9, 0.7), mixPose(ROBO[(i + n - 1) % n], ROBO[i % n], k), smooth(t / 0.4)), f: freia(0.9)(t), turn: 0 }; };
MOODS.passinho = (t) => { // pés cruzando rápido, um puxa o outro
  const q = t * 11, a = Math.sin(q), c = Math.cos(q), g = LADO(t, 2.1); return { p: mixPose(runPose(t * 9, 0.7), { hy: 0.885 + 0.025 * Math.abs(c), hips: [0, a * 0.42, a * 0.05], spine: [0.12, -a * 0.36, -a * 0.05], chest: [0.02, -a * 0.12, 0], head: [-0.02, a * 0.05 + g * 0.2, 0], ...arms([-0.45 + a * 0.35, 0, 0.55 + 0.18 * c], [-0.45 - a * 0.35, 0, -0.55 + 0.18 * c], [-1.15, 0, -0.3], [-1.15, 0, 0.3]), thighL: [-0.42 - 0.3 * clamp(c), 0, 0.06 + 0.27 * a], thighR: [-0.42 - 0.3 * clamp(-c), 0, -0.06 + 0.27 * a], shinL: [0.78 + 0.62 * clamp(c), 0, 0], shinR: [0.78 + 0.62 * clamp(-c), 0, 0], footL: [-0.3, 0.25 * a, 0], footR: [-0.3, 0.25 * a, 0], punho: 0.35 }, smooth(t / 0.4)), f: freia(0.8)(t), lado: g * 0.45, turn: 0 };
};
MOODS.lua = (t) => { // desliza de costas: um pé na ponta, o outro arrasta inteiro no chão
  const q = Math.max(0, t - 0.5) / 0.52, i = Math.floor(q), e = smooth((q - i) * 1.15), S = (x) => (i % 2 ? 1 - x : x), l = S(e), D = Math.min(q, 6), g = LADO(t, 3.8); return { p: mixPose(runPose(t * 9, 0.7), { hy: 0.93, spine: [0.14, 0, 0], chest: [0.06, g * 0.08, 0], head: [0.05 - 0.1 * e, 0, 0], ...arms([0.2 - 0.45 * (l - 0.5), 0, 0.22], [0.2 + 0.45 * (l - 0.5), 0, -0.22], [-0.5, 0, 0], [-0.5, 0, 0]), punho: 0.4, thighL: [0, 0, 0.05], thighR: [0, 0, -0.05] }, smooth(t / 0.45)), f: Math.min(t, 0.5) * 1.8 - D * 0.3, spin: Math.PI / 2 * smooth((t - 0.1) / 0.4), turn: 0, pes: t > 0.5 ? [l, i % 2] : null, lado: 0 };
};
MOODS.lua.after = (h, t) => { // o quadril recua 0,3 por passo; o pé inteiro escorrega e o da ponta fica
  const w = surge(t, 0.35, 0.25); if (w <= 0) return; const q = Math.max(0, t - 0.5) / 0.52, i = Math.floor(q), e = smooth((q - i) * 1.15), g = h.group, yaw = g.rotation.y, L = (x, y, z) => g.localToWorld(V(x, y, z)); for (const [s, k] of [['L', 1], ['R', -1]]) { const ponta = (i % 2 === 0) === (s === 'R'), z = ponta ? lerp(-0.2, 0.2, e) : lerp(0.2, -0.2, e), up = ponta ? 1 - e * 0.85 : smooth((e - 0.85) / 0.15) * 0.15; h.ik('leg', s, L(k * 0.095, 0.085 + 0.095 * up, z), L(k * 0.12, 0.5, z + 1.4), w); h.flat(s, yaw + k * 0.08, 0.75 * up); }
};
MOODS.flexao = (t) => { const v = smooth((t - 0.35) / 0.45), n = Math.max(0, t - 0.95), b = 0.5 - 0.5 * Math.cos(n * 5.2), D = v * (n > 0 ? b : 0); return { p: mixPose(runPose(t * 10, 0.8), { hy: 0.95, spine: [-0.05, 0, 0], chest: [-0.06, 0, 0], head: [-0.42, 0, 0], ...arms([-1.5, 0, 0.3], [-1.5, 0, -0.3], [-0.05, 0, 0], [-0.05, 0, 0]), thighL: [0.02, 0, 0.05], thighR: [0.02, 0, -0.05], shinL: [0.02, 0, 0], shinR: [0.02, 0, 0], footL: [0.1, 0, 0], footR: [0.1, 0, 0] }, smooth((t - 0.2) / 0.35)), y: Math.sin(clamp((t - 0.35) / 0.45) * Math.PI) * 0.12 - (0.52 + 0.17 * D) * v, flip: (1.24 + 0.17 * D) * v, f: Math.min(t, 0.7) * 1.6, turn: 0 }; };
MOODS.flexao.after = (h, t) => { const w = surge(t, 0.5, 0.25); if (w <= 0) return; const g = h.group, y0 = -g.position.y, c = h.bones.chest.getWorldPosition(V(0, 0, 0)); g.worldToLocal(c); for (const [s, k] of [['L', 1], ['R', -1]]) { h.ik('wrist', s, g.localToWorld(V(k * 0.25, y0 + 0.055, c.z + 0.16)), g.localToWorld(V(k * 0.75, y0 + 0.5, c.z - 0.5)), w); const m = h.bones['hand' + s]; m.parent.getWorldQuaternion(Q).invert(); E.set(-1.5, g.rotation.y, 0, 'YXZ'); Q2.setFromEuler(E); m.quaternion.slerp(Q.multiply(Q2), w); m.updateWorldMatrix(false, true); } };
MOODS.estrelinha = (t) => { // duas estrelinhas de lado e braços abertos
  const T1 = 0.95, u = clamp((t - 0.45) / T1, 0, 2), a = u % 1, k = u > 0 && u < 2 ? 1 : 0, r = u * Math.PI * 2, inv = Math.sin(a * Math.PI) ** 2 * k, fim = smooth((t - 0.45 - 2 * T1) / 0.25), ab = smooth((t - 0.2) / 0.25) * (1 - fim), P = { hy: 0.95, spine: [0, 0, 0], chest: [-0.06 * fim, 0, 0], head: [-0.25 * inv - 0.15 * fim, 0, 0], ...arms([0, 0, lerp(1.6, 2.75, ab)], [0, 0, -lerp(1.6, 2.75, ab)], [-0.03, 0, 0], [-0.03, 0, 0]), thighL: [0, 0, 0.12 + 0.62 * inv + 0.25 * ab], thighR: [0, 0, -0.12 - 0.62 * inv - 0.25 * ab], shinL: [0.04, 0, 0], shinR: [0.04, 0, 0], footL: [0.5 * inv, 0, 0], footR: [0.5 * inv, 0, 0] }; return { p: mixPose(runPose(t * 9, 0.7), P, smooth(t / 0.3)), y: 0.14 * inv - 0.045 * ab * (1 - inv), roll: k ? -r : 0, lado: 1.45 * u - 1.45 * smooth(t / 0.45), f: freia(0.8)(t), turn: 0 };
};

MOODS.taca = (t) => { const k = smooth((t - 0.5) / 0.7), b = Math.sin(t * 7) * (t > 1.3 ? 1 : 0); return { p: { hy: 0.945 + b * 0.008, spine: [-0.05 * k, b * 0.02, 0], chest: [-0.1 * k, 0, 0], head: [0.12 - 0.42 * k, 0, 0], armL: [-0.6, 0, 0.3], armR: [-0.6, 0, -0.3], foreL: [-1, 0, 0], foreR: [-1, 0, 0], thighL: [-0.05, 0, 0.14], thighR: [-0.05, 0, -0.14], shinL: [0.08, 0, 0], shinR: [0.08, 0, 0] }, turn: 0 }; };

// Mbappé: braços cruzados, queixo erguido
MOODS.cruzados = para(0.5, (t) => { const g = LADO(t, 1.05); return { hy: 0.945, spine: [-0.05, g * 0.1, 0], chest: [-0.1 + LADO(t, 1.9) * 0.01, 0, 0], head: [-0.14, g * 0.34, 0], ...arms([-0.6, 0, 0.1], [-0.6, 0, -0.1], [-1.5, 0, 0], [-1.5, 0, 0]), thighL: [-0.03, 0, 0.19], thighR: [-0.03, 0, -0.19] }; }, 1.5);
MOODS.cruzados.after = (h, t) => { const w = surge(t, 0.3, 0.35); if (w <= 0) return; h.toPeito('L', [-0.06, 1.225, 0.205], [-1, 0.3, -0.3], [0, 0, -1], [0.44, 1.12, 0.1], w); h.toPeito('R', [0.06, 1.275, 0.245], [1, 0.22, -0.45], [0, 0, -1], [-0.44, 1.14, 0.12], w); for (const s of ['L', 'R']) h.dedos(s, 0.2, 0.22, 0.24, -0.35, w); };
// ───── comemorações de jogadores ─────
// Enzo Fernández: cotovelos abertos na altura da boca, antebraço e mão numa linha só subindo por trás das orelhas, queixo erguido e bico. Quase parado, só a cabeça provoca
// Biquinho, refeito pelo vídeo do próprio gol: mãos na cabeça ainda de perfil, vira devagar para a câmera de queixo erguido, leva as mãos para o lado do rosto e as fecha em concha três vezes, como quem manda a torcida falar, volta com elas de olhos fechados, joga os braços para o alto e termina no bico.
// O tempo zero é a hora em que os braços sobem. Com a turma em campo a cena começa antes (ENTRA): vem sorrindo entre dois companheiros, aperta a mão de um, leva o tranco dele e é empurrado pelas costas pelo outro (abEnzo, em src/abraco.js)
export const ENTRA = { biquinho: -1.8 };
// O aperto de mão, no espaço de quem marcou: [punho, dedos, palma, cotovelo] da mão direita dele e da do companheiro. As palmas se encostam em [-0.36, 1.1, 0.3]
export const APERTO = { w: (t) => smooth((t + 1.72) / 0.3) * (1 - smooth((t + 0.98) / 0.2)), dele: (y) => [[-0.3, 1.1 + y, 0.246], [-0.8, 0.02, 0.45], [0.45, 0, 0.8], [-0.36, 0.95, -0.25]], outro: (y) => [[-0.428, 1.105 + y, 0.345], [0.85, 0.02, -0.35], [-0.35, 0, -0.85], [-0.75, 0.95, 0.55]], y: (t) => 0.04 * Math.sin(t * 15) * smooth((t + 1.5) / 0.1) * (1 - smooth((t + 1.05) / 0.1)) };
const BICO = (t) => { const j = (a, b) => surge(t, a, 0.3) * (1 - surge(t, b, 0.3)); return { vira: smooth((t + 0.5) / 0.5) * (1 - surge(t, 0.45, 1.2)), antes: 1 - surge(t, -0.2, 0.3), tranco: surge(t, -0.66, 0.12) * (1 - surge(t, -0.48, 0.3)), vai: surge(t, -0.38, 0.2) * (1 - surge(t, -0.02, 0.25)), abre: j(2.2, 3.72), lado: j(3.72, 4.45), alto: j(4.45, 5.1), concha: t > 2.48 && t < 3.74 ? 0.5 - 0.5 * Math.cos((t - 2.48) / 0.42 * Math.PI * 2) : 0 }; };
MOODS.biquinho = (t) => {
  const k = surge(t, -0.05, 0.4), { vira, antes, tranco: q, vai, abre, lado, alto } = BICO(t), g = LADO(t, 1.3), m = surge(t, 0.45, 0.2) * (1 - surge(t, 1.4, 0.25)), pL = Math.max(0, LADO(t, 8)) * m, pR = Math.max(0, -LADO(t, 8)) * m, a = lerp(1.25, 2.3, alto);
  // chega andando de braços abertos e baixos; no empurrão o corpo vai para a frente e os braços balançam antes de subir
  const maos = t < -0.7 ? APERTO.w(t) : 0, passo = runPose(t * 8.5 + 1, 0.42 + 0.3 * vai - 0.2 * maos), b = antes, solta = { ...passo, punho: 0.1, spine: [0.04 + 0.2 * vai, 0.1 * q, 0.1 * q], chest: [-0.06 - 0.16 * q, 0.34 * q, 0.1 * q], head: [-0.1 - 0.4 * q - 0.1 * vai, 0.12 * q - 0.55 * maos, 0.14 * q], ...arms([lerp(-1.25, -0.2, b) - 0.2 * q, 0, lerp(0.25, 0.62, b) + 0.2 * q], [lerp(-1.15, -0.1, b) + 0.35 * q, 0, -lerp(0.25, 0.62, b) - 0.25 * q], [lerp(-0.75, -0.4, b), 0, 0], [lerp(-0.6, -0.4, b), 0, 0]) };
  return { p: mixPose(solta, { punho: 0, hy: 0.94, spine: [-0.02, g * 0.04, 0], chest: [-0.1 - alto * 0.05, g * 0.05 + lado * 0.14, 0], head: [-0.17 - abre * 0.08 + lado * 0.2 + alto * 0.22, g * 0.08 - vira * 0.15 + abre * 0.2 + lado * 0.5 + alto * 0.25, 0.05 * (1 - abre - alto)], ...arms([0, 0, a], [0, 0, -a], [-1.6, 0, 0], [-1.6, 0, 0]), thighL: [-0.05 - pL * 0.42, 0, 0.14], thighR: [-0.05 - pR * 0.42, 0, -0.14], shinL: [0.1 + pL * 0.75, 0, 0], shinR: [0.1 + pR * 0.75, 0, 0] }, k), turn: 0, spin: 1.3 * vira, entra: { x: 0.55 * smooth((t + 0.5) / 0.6), f: 0.3 * smooth((t + 1.8) / 0.9) } };
};
MOODS.biquinho.after = (h, t) => { if (t < -0.7) { const w = APERTO.w(t); if (w > 0) { h.leva(h.group, 'R', ...APERTO.dele(APERTO.y(t)), w); h.dedos('R', 0.4, 0.45, 0.5, 0.1, w, -0.4); } return; } const w = surge(t, 0.02, 0.32), { abre, lado, alto, concha: c } = BICO(t), v = LADO(t, 2.6) * 0.004; if (w <= 0) return; h.olhos = Math.max(0.42 * surge(t, 0.9, 0.4) * (1 - abre), lado, 0.3 * alto); const tri = (c, a, b) => c.map((x, i) => lerp(lerp(x, a[i], abre), b[i], alto)); for (const [s, g] of [['L', 1], ['R', -1]]) { h.toHead(s, tri([g * (0.222 + v - lado * (0.012 + 0.006 * LADO(t, 11))), 0.082, -0.012], [g * 0.34, 0.06 + g * 0.025 - 0.012 * c, 0.14], [g * 0.47, 0.24, 0.05]), tri([-g * 0.78, 1, 0.42], [-g * 0.14, 1, 0.1 + 0.12 * c], [g * 0.3, 1, 0]), tri([-g * 0.75, -0.3, 0.6], [-g * 0.55, 0, 1], [-g * 0.25, 0, 1]), tri([g * 1.05, -0.42, 0], [g * 0.7, -0.7, 0.08], [g * 0.75, -0.1, 0]), w); const a = Math.max(abre, alto); h.dedos(s, 0.05 + 0.1 * a + 0.48 * c, 0.05 + 0.12 * a + 0.47 * c, 0.06 + 0.14 * a + 0.45 * c, 0.15 + 1.1 * c, w, -0.5 * (1 - a) + 0.3 * a - 1.1 * c); } };
// Gabigol: braços abertos, punhos para cima, e o bíceps pulsa
MOODS.muque = para(0.45, (t) => { const q = Math.max(0, LADO(Math.max(0, t - 0.6), 4.4)) ** 0.6, g = LADO(t, 1.2); return { punho: 1, hy: 0.915, spine: [-0.04, g * 0.16, 0], chest: [-0.1 - 0.05 * q, g * 0.1, 0], head: [-0.1, g * 0.36, 0], ...arms([-0.1, 0, 1.5 + 0.08 * q], [-0.1, 0, -1.5 - 0.08 * q], [-1.95 - 0.35 * q, 1.5, 0], [-1.95 - 0.35 * q, -1.5, 0]), thighL: [-0.2, 0, 0.24], thighR: [-0.2, 0, -0.24], shinL: [0.36, 0, 0], shinR: [0.36, 0, 0] }; }, 1.4);
// Cristiano Ronaldo: as palmas pedem calma e depois os dedos apontam para o próprio peito
const CALMA = (t) => { const c = Math.max(0, t - 0.4) % 2.7; return [c, smooth((c - 1.45) / 0.3) * (1 - smooth((c - 2.4) / 0.3))]; };
MOODS.calma = para(0.5, (t) => { const [c, e] = CALMA(t), q = (0.5 - 0.5 * Math.cos(c * 8.6)) * (1 - e); return { hy: 0.94 - 0.012 * q, spine: [0.05, 0, 0], chest: [0.02 - 0.09 * e, 0, 0], head: [0.05 * q - 0.1 * e, LADO(t, 1.3) * 0.2, 0], ...arms([-0.5, 0, 0.3], [-0.5, 0, -0.3], [-1, 0, 0], [-1, 0, 0]) }; }, 1.4);
MOODS.calma.after = (h, t) => { const w = surge(t, 0.28, 0.3), [c, e] = CALMA(t), q = (0.5 - 0.5 * Math.cos(c * 8.6)) * (1 - e); if (w <= 0) return; for (const [s, g] of [['L', 1], ['R', -1]]) { const m = (a, b) => a.map((x, i) => lerp(x, b[i], e)); h.toPeito(s, m([g * 0.23, 1.1 - 0.085 * q, 0.34], [g * 0.17, 1.24, 0.2]), m([-g * 0.1, 0.1, 1], [-g, 0.25, -0.35]), m([0, -1, 0.1], [0, -0.6, -1]), [g * 0.5, 1.02, 0.02], w); h.dedos(s, 0.05, lerp(0.05, 1, e), lerp(0.06, 1, e), 0.1, w, -0.6 * e); } };
// Rashford: o dedo na têmpora, de olhos fechados
MOODS.tempora = para(0.55, (t) => ({ spine: [-0.03, 0, 0], chest: [-0.07 + LADO(t, 1.6) * 0.01, 0, 0], head: [-0.04, LADO(t, 1.1) * 0.12, 0.05], ...arms([0.05, 0, 0.16], [0, 0, -0.5], [-0.2, 0, 0], [-1, 0, 0]) }));
MOODS.tempora.after = (h, t) => { const w = surge(t, 0.35); if (w <= 0) return; h.olhos = surge(t, 0.9, 0.35); h.toHead('R', [-0.238, 0.092 + LADO(t, 5) * 0.003, 0.125], [1, 0.12, -0.36], [0.1, -0.45, -1], [-0.6, -0.5, 0.12], w); h.dedos('R', 0, 1, 1, 0.2, w, -0.7); };

// Endrick: o gorila, socando o peito com um punho de cada vez
MOODS.gorila = para(0.4, (t) => { const a = LADO(t, 11), g = LADO(t, 1.3); return { punho: 1, hy: 0.87, spine: [0.12, a * 0.07 + g * 0.1, 0], chest: [-0.06, a * 0.05, 0], head: [-0.22, g * 0.2 - a * 0.05, 0], ...arms([-0.6, 0, 0.5], [-0.6, 0, -0.5], [-1.8, 0, 0], [-1.8, 0, 0]), thighL: [-0.42, 0, 0.32], thighR: [-0.42, 0, -0.32], shinL: [0.72, 0, 0], shinR: [0.72, 0, 0], footL: [-0.28, 0, 0], footR: [-0.28, 0, 0] }; }, 1.5);
MOODS.gorila.after = (h, t) => { const w = surge(t, 0.25, 0.25), a = LADO(t, 11); if (w <= 0) return; for (const [s, g] of [['L', 1], ['R', -1]]) { const b = 0.5 + 0.5 * a * g; h.toPeito(s, [g * (0.165 + 0.05 * b), 1.25 + 0.03 * b, 0.165 + 0.17 * b], [-g, 0.42, -0.22], [0, 0.1, -1], [g * 0.62, 1.2 + 0.05 * b, 0.12], w); } };
// Bellingham: para de braços abertos e deixa a torcida olhar
MOODS.aberto = para(0.55, (t) => { const b = LADO(t, 1.7), k = surge(t, 0.35, 0.5); return { hy: 0.94, spine: [-0.05, 0, 0], chest: [-0.13 + b * 0.012, 0, 0], head: [-0.16, LADO(t, 0.9) * 0.16, 0], ...arms([0.06, 0, lerp(0.5, 1.33, k) + b * 0.02], [0.06, 0, -lerp(0.5, 1.33, k) - b * 0.02], [-0.2, 1.2, 0], [-0.2, -1.2, 0]), thighL: [-0.03, 0, 0.17], thighR: [-0.03, 0, -0.17] }; }, 1.7);
// Gyökeres: os dedos entrelaçados tapam a boca, com os cotovelos altos
MOODS.trava = para(0.55, (t) => ({ spine: [0, 0, 0], chest: [-0.06 + LADO(t, 1.7) * 0.01, 0, 0], head: [0.04, LADO(t, 1.1) * 0.16, 0], ...arms([-0.6, 0, 0.6], [-0.6, 0, -0.6], [-1.7, 0, 0], [-1.7, 0, 0]) }));
MOODS.trava.after = (h, t) => { const w = surge(t, 0.32); if (w <= 0) return; for (const [s, g] of [['L', 1], ['R', -1]]) { h.toHead(s, [g * 0.112, 0.008 + g * 0.006, 0.142 + g * 0.006], [-g, 0.26, 0.1], [0, 0, -1], [g * 0.7, -0.12, 0.1], w); h.dedos(s, 0.2, 0.22, 0.24, 0.1, w); } };
// Son: a câmera, com indicadores e polegares fazendo o quadro da foto
MOODS.foto = para(0.5, (t) => { const c = Math.max(0, t - 1) % 1.5, f = Math.exp(-c * 7) * (t > 1 ? 1 : 0); return { hy: 0.94 - 0.015 * f, spine: [0.05, LADO(t, 1.2) * 0.12, 0], chest: [0.02, 0, 0], head: [0.02, 0, 0.06], ...arms([-0.9, 0, 0.3], [-0.9, 0, -0.3], [-1.5, 0, 0], [-1.5, 0, 0]), olhos: 0.25 }; });
MOODS.foto.after = (h, t) => { const w = surge(t, 0.3); if (w <= 0) return; h.toHead('R', [-0.13, 0.155, 0.255], [1, 0, 0], [0, 0, 1], [-0.62, -0.1, 0.1], w); h.toHead('L', [0.13, 0.015, 0.255], [-1, 0, 0], [0, 0, -1], [0.55, -0.4, 0.1], w); const c = Math.max(0, t - 1) % 1.5, k = t > 1 ? 0.35 * Math.exp(-((c - 0.1) ** 2) * 160) : 0; h.dedos('R', k, 1, 1, -1.05, w); h.dedos('L', 0, 1, 1, -1.05, w); };

// Comemorações do goleiro depois da defesa. Começam no chão: quem ergue o corpo é a mistura em KeeperRig
MOODS.kahn = (t) => { const b = Math.max(0, Math.sin(t * 9)), v = Math.sin(t * 37) * 0.012; return { p: { punho: 1, hy: 0.885 + 0.025 * b, spine: [0.24 - 0.06 * b, v, 0], chest: [0.12, v, 0], head: [-0.3 + v, 0, 0], ...arms([-0.95 - 0.22 * b, 0, 0.3], [-0.95 - 0.22 * b, 0, -0.3], [-1.55 + 0.3 * b, 0, 0], [-1.55 + 0.3 * b, 0, 0]), thighL: [-0.42, 0, 0.26], thighR: [-0.42, 0, -0.26], shinL: [0.68 - 0.08 * b, 0, 0], shinR: [0.68 - 0.08 * b, 0, 0] } }; };
MOODS.urro = (t) => { const g = Math.sin(t * 2.1), k = surge(t, 0.7, 0.4), v = Math.sin(t * 31) * 0.014 * k; return { p: { punho: 1, hy: 0.925, spine: [0.1 - 0.16 * k, g * 0.3, 0], chest: [-0.12 * k + v, g * 0.24, 0], head: [-0.18 * k + v, g * 0.3, 0], ...arms([0.38 * k, 0, 0.5 + v], [0.38 * k, 0, -0.5 - v], [-0.62, 0, 0], [-0.62, 0, 0]), thighL: [-0.2, 0, 0.24], thighR: [-0.2, 0, -0.24], shinL: [0.34, 0, 0], shinR: [0.34, 0, 0] } }; };
const AJOELHA = (a) => ({ thighL: [a, 0, 0.2], thighR: [a, 0, -0.2], shinL: [2.0, 0, 0], shinR: [2.0, 0, 0], footL: [0.6, 0, 0], footR: [0.6, 0, 0], hy: 0.44 });
MOODS.taffa = (t) => { const k = surge(t, 0.8, 0.45), b = LADO(t, 2.2) * 0.05; return { p: { ...AJOELHA(-0.4), punho: 0.9, spine: [-0.04 * k, 0, 0], chest: [-0.14 * k + b * 0.4, 0, 0], head: [-0.42 * k, 0, 0], ...arms([-2.75 * k, 0, 0.42 + b], [-2.75 * k, 0, -0.42 - b], [-0.22, 0, 0], [-0.22, 0, 0]) } }; };
MOODS.desliza = (t) => { const k = surge(t, 0.8, 0.35), b = Math.sin(t * 7) * 0.05 * k; return { p: { ...AJOELHA(-0.28), punho: 1, spine: [-0.14 * k, 0, 0], chest: [-0.2 * k, 0, 0], head: [-0.24 * k, 0, 0], ...arms([-0.35 - 0.2 * k, 0, 1.15 * k + b], [-0.35 - 0.2 * k, 0, -1.15 * k - b], [-0.85, 0, 0], [-0.85, 0, 0]) }, f: 1.1 * (1 - Math.exp(-2.6 * Math.max(0, t - 0.55))) }; };
// braços caídos e abertos, e um ombro sobe quando o outro desce
MOODS.dibu = (t) => { const s = LADO(t, 7.4), c = LADO(t, 3.7); return { p: { punho: 0.12, hy: 0.9 + 0.012 * Math.abs(s), hx: 0.035 * c, hips: [0, 0, -0.07 * c], spine: [0.05, 0.1 * c, 0.07 * c + 0.05 * s], chest: [-0.02, 0, 0.13 * s], head: [-0.06, 0.12 * c, -0.16 * s], ...arms([0.02, 0, 0.62 + 0.24 * s], [0.02, 0, -0.62 + 0.24 * s], [-0.35, 0, 0.1], [-0.35, 0, -0.1]), thighL: [-0.3 - 0.06 * c, 0, 0.24], thighR: [-0.3 + 0.06 * c, 0, -0.24], shinL: [0.55 + 0.1 * c, 0, 0], shinR: [0.55 - 0.1 * c, 0, 0] } }; };

// Rosto de cada comemoração: [boca aberta, sorriso, sobrancelha brava(-) ou aflita(+), sobrancelha erguida]. Quem já traz `cara` na pose fica como está
const grito = (t) => [0.8 + 0.2 * Math.sin(t * 9), 0.45, -0.55, 0.15], riso = (t) => [0.3 + 0.12 * Math.sin(t * 5), 0.95, 0, 0.35], ROSTO = {
  bracos: riso, soco: grito, joelhos: grito, samba: riso, mortal: riso, aviao: riso, giro: grito, peixinho: riso, estrelinha: riso, passinho: riso, erguer: grito, coracao: () => [0.1, 1, 0.1, 0.3], ceu: () => [0.08, 0.7, 0.3, 0.2], nana: () => [0, 0.85, 0.15, 0.25],
  escudo: (t) => [0.45 + 0.35 * Math.sin(t * 7), 0.3, -0.6, 0], silencio: () => [0, 0.35, -0.45, 0.1], orelha: () => [0.12, 0.6, -0.15, 0.7], frio: (t) => [0.22 + 0.12 * Math.sin(t * 46), -0.25, 0.75, 0.2], continencia: () => [0, 0.1, -0.35, 0], medita: () => [0, 0.45, 0, 0.15], cruzados: () => [0, 0.4, -0.45, 0.05], robo: () => [0, 0, -0.1, 0.3], lua: () => [0, 0.6, -0.1, 0.3], flexao: (t) => [0.35, 0.1, -0.6, 0], biquinho: (t) => { const { antes, abre, lado, alto } = BICO(t), b = Math.max(abre, lado * 0.75, alto * 0.7); return [0.12 * abre + 0.4 * antes, antes, -0.3 * (1 - abre) * (1 - antes), 0.45 * (1 - lado), 1.3 * surge(t, 0.05, 0.3) * (1 - 0.8 * b)]; }, gorila: grito, kahn: () => [0.55, 0.1, -1, 0], urro: (t) => [0.7 + 0.3 * surge(t, 0.7, 0.3), 0.1, -1, 0.05], taffa: grito, desliza: grito, dibu: () => [0.06, 0.8, -0.25, 0.45, 0.35], aberto: () => [0, 0.45, -0.35, 0.05], trava: () => [0, 0, -0.6, 0], foto: () => [0.05, 1, 0, 0.35], muque: grito, calma: () => [0.08, 0.7, -0.1, 0.35], tempora: () => [0, 0.55, 0, 0.15],
};
for (const [id, f] of Object.entries(ROSTO)) { const m = MOODS[id], a = m.after; MOODS[id] = (t, c) => { const r = m(t, c); r.p.cara ||= f(t); return r; }; if (a) MOODS[id].after = a; }

// Goleiro visual: segue a cinemática calculada em keeper.js
export class KeeperRig {
  constructor(look, kit) { this.h = new Human(look, { ...kit, long: true }, 1.05); this.group = this.h.group; }
  update(K, clock, mood) {
    const h = this.h, H = K.hip, phi = K.phi, dv = K.state === 'dive', k = dv ? smooth(K.dive.t / 0.18) : 0, q = (dv && K.vi) || K, est = q.est, g0 = q.s || 1, arco = q.arco || 0, est2 = arco * ({ uma: 1, troca: -1, chao: 0.6, cima: 1.3 }[est] || 0) * g0;   // est2: ombro da mão que defende sobe em direção à bola
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0);
    const up = mood ? smooth((mood.t - 0.5) * 1.6) : 0;
    const rosto = dv ? [0.5 * k, -0.2, -0.75, 0.25] : [0, -0.15, -0.6, 0];   // concentrado na espera; no pulo, faz força
    const crouch = dv ? 0.4 * (1 - Math.abs(phi)) * (1 - k * 0.6) : 0.34, tw = dv ? clamp(phi, -1, 1) * 0.25 : 0;
    h.set({ cara: rosto, punho: dv ? 0.03 : 0.2, hy: 0.95, spine: [crouch * 0.5 - arco * 0.12, tw, -phi * 0.08 + est2 * 0.06], chest: [crouch * 0.5 - arco * 0.16, tw + est2 * 0.12, -phi * 0.1 + est2 * 0.14], head: [-crouch * 0.6 - arco * 0.3, 0, phi * 0.25 * (1 - arco * 0.8)] });
    const hb = h.bones.hips; hb.position.set(H.x / 1.05, H.y / 1.05, H.z / 1.05); hb.rotation.set(dv ? 0 : 0.18, 0, -phi); h.root.updateWorldMatrix(true, true);
    const ux = Math.sin(phi), uy = Math.cos(phi);
    for (const [s, g, hand, foot] of [['L', 1, q.hl, q.fl], ['R', -1, q.hr, q.fr]]) {
      h.ik('arm', s, V(hand.x, hand.y, hand.z), V(H.x + ux * 0.2 + uy * g * 0.75, H.y - uy * 0.1 - ux * g * 0.6, H.z - 0.45));
      h.ik('leg', s, V(foot.x, foot.y + 0.05, foot.z), V(H.x + g * 0.35 - ux * 0.2, H.y - 0.3, H.z + 1.4));
      if (Math.abs(phi) < 0.5) h.flat(s, g * 0.3);
      h.bones['hand' + s].rotation.set(dv ? -0.35 + ((g === g0) !== (est === 'troca') ? (q.m || 0) * 0.75 : 0) : -0.5, 0, 0);
    }
    if (mood?.id === 'segura') h.cara([0, 0.8, -0.2, 0.15], up);   // com a bola na mão: só o rosto muda
    else if (up > 0) { const m = MOODS[mood.id](mood.t, clock); if (mood.id === 'triste') m.p.head = [0.42, Math.sin(mood.t * 2) * 0.08, 0]; const px = H.x / 1.05; m.p.hx = px + (m.p.hx || 0); m.p.hz = H.z / 1.05 + (m.f || 0); h.set(m.p, up); for (const l of ['L', 'R']) { const m = h.bones['hand' + l].rotation; m.x *= 1 - up; m.y = up * (l === 'L' ? 1.4 : -1.4) * (mood.id === 'kahn' || mood.id === 'vibra'); } /* na espera a mão fica virada para trás; de punho fechado ela parecia mole. Com os braços erguidos, as palmas se viram para dentro */ if (mood.id === 'ceu') MOODS.ceu.after(h, mood.t); if (mood.id === 'triste') for (const [s, g] of [['L', 1], ['R', -1]]) h.toHead(s, [g * 0.142, 0.165, 0.005], [-g, 0.42, -0.1], [0, 0, -1], [g * 0.55, 0.12, 0.16], up); }   // mãos na cabeça, de luva: quem aponta para trás é o polegar
  }
}
// Jogador da barreira
export class WallMan {
  constructor(look, kit) { this.h = new Human(look, kit, 1); this.group = this.h.group; this.ph = Math.random() * 6; }
  update(m, clock) {
    const h = this.h, j = m.y || 0, k = clamp(j * 5);
    this.group.position.set(m.x, j, m.z); this.group.rotation.set(0, m.yaw || 0, 0); this.group.scale.setScalar(m.h || 1);
    if (m.corre) return h.set(runPose(clock * 10 + this.ph));
    if (m.ginga != null) { const g = Math.sin(m.ginga), q = Math.abs(Math.cos(m.ginga)); return h.set({ hy: 0.92 + q * 0.03, spine: [0.05, 0, g * 0.12], chest: [0.05, g * 0.18, 0], head: [0, 0, -g * 0.12], armL: [-0.3, 0, 0.5 + g * 0.3], armR: [-0.3, 0, -0.5 + g * 0.3], foreL: [-1, 0, 0], foreR: [-1, 0, 0] }); }   // samba no Carnaval
    if (m.marca) { h.set({ ...idlePose(clock, this.ph), hy: 0.92, spine: [0.14, 0, 0], head: [-0.1 - k * 0.2, 0, 0], armL: [-0.25 - k * 0.5, 0, 0.45 + k * 0.4], armR: [-0.25 - k * 0.5, 0, -0.45 - k * 0.4], foreL: [-0.8, 0, 0], foreR: [-0.8, 0, 0], thighL: [-0.2 - k * 0.1, 0, 0.14], thighR: [-0.1, 0, -0.14], shinL: [0.28 + k * 0.7, 0, 0], shinR: [0.24 + k * 0.6, 0, 0] }); if (!j) { const f = m.yaw || 0; h.flat('L', f + 0.2); h.flat('R', f - 0.2); } return; }
    h.set(peso({ hy: 0.945 + Math.sin(clock * 1.7 + this.ph) * 0.004, spine: [0.06, 0, 0], chest: [0.05, 0, 0], head: [0.05 + k * 0.15, Math.sin(clock * 0.8 + this.ph) * 0.1, 0], armL: [-0.32, 0, -0.02], armR: [-0.32, 0, 0.02], foreL: [-0.62, 0, -0.72], foreR: [-0.62, 0, 0.72], thighL: [-0.04 - k * 0.12, 0, 0.05], thighR: [-0.04 - k * 0.12, 0, -0.05], shinL: [0.08 + k * 0.5, 0, 0], shinR: [0.08 + k * 0.5, 0, 0], footL: [k * 0.5, 0, 0], footR: [k * 0.5, 0, 0] }, clock * 1.2, this.ph, 1 - k));
  }
}
