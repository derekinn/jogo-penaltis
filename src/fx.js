// Partículas, confete, rastro da bola, linha de mira e alvos.
import * as THREE from 'three';
import { glowTex, targetTex, caraTex } from './tex.js';
import { GOAL, BY, PX } from './physics.js';
import { rand, pick, clamp, lerp } from './util.js';

const N = 760, NC = 420, ARCO = ['#ff4d5a', '#ff9a2b', '#ffe03a', '#35e07a', '#2fa8ff', '#b45cff'];
export class FX {
  constructor(scene) {
    this.scene = scene; this.p = []; this.c = [];
    // faíscas e poeira
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.siz = new Float32Array(N);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('aS', new THREE.BufferAttribute(this.siz, 1));
    // luz que soma. Com o tamanho negativo (`cobre`), o ponto tapa o fundo: fogo somado a uma placa branca some
    const mk = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { m: { value: glowTex() }, h: { value: 720 } }, vertexShader: 'attribute vec4 aC;attribute float aS;uniform float h;varying vec4 c;varying float k;void main(){c=aC;k=step(aS,0.);vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=abs(aS)*h/-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform sampler2D m;varying vec4 c;varying float k;void main(){float a=texture2D(m,gl_PointCoord).r*c.a;gl_FragColor=vec4(c.rgb*a,a*k);}' });
    this.pts = new THREE.Points(g, mk()); this.pts.frustumCulled = false; this.pts.renderOrder = 5; scene.add(this.pts); this.pg = g;
    // confete e torrões de grama
    this.cm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), NC); this.cm.frustumCulled = false; this.cm.count = 0; this.cm.setColorAt(0, new THREE.Color('#fff')); scene.add(this.cm);
    // rastro
    this.TL = 34; const tg = new THREE.BufferGeometry(); this.tp = new Float32Array(this.TL * 6); this.tc = new Float32Array(this.TL * 8); tg.setAttribute('position', new THREE.BufferAttribute(this.tp, 3)); tg.setAttribute('color', new THREE.BufferAttribute(this.tc, 4)); const ix = []; for (let i = 0; i < this.TL - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } tg.setIndex(ix);
    this.trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.trail.frustumCulled = false; this.trail.renderOrder = 4; scene.add(this.trail); this.hist = [];
    // linha de mira
    this.AN = 64; const ag = new THREE.BufferGeometry(); this.ap = new Float32Array(this.AN * 6); this.ac = new Float32Array(this.AN * 8); ag.setAttribute('position', new THREE.BufferAttribute(this.ap, 3)); ag.setAttribute('color', new THREE.BufferAttribute(this.ac, 4)); const ai = []; for (let i = 0; i < this.AN - 1; i++) { const a = i * 2; ai.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } ag.setIndex(ai);
    this.aim = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, depthTest: false, fog: false })); this.aim.frustumCulled = false; this.aim.renderOrder = 8; this.aim.visible = false; scene.add(this.aim);
    // caminho do lance original, em traços azuis
    this.GN = 220; const gg = new THREE.BufferGeometry(); this.gp = new Float32Array(this.GN * 6); this.gc = new Float32Array(this.GN * 8); gg.setAttribute('position', new THREE.BufferAttribute(this.gp, 3)); gg.setAttribute('color', new THREE.BufferAttribute(this.gc, 4)); const gi = []; for (let i = 0; i < this.GN - 1; i++) { const a = i * 2; gi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } gg.setIndex(gi); this.guiaM = new THREE.Mesh(gg, this.aim.material); this.guiaM.frustumCulled = false; this.guiaM.renderOrder = 7; this.guiaM.visible = false; scene.add(this.guiaM);
    const ring = (r0, r1, c, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.renderOrder = 9; m.visible = false; scene.add(m); return m; };
    this.ret = ring(0.86, 1, '#ffd21f', 0.95); this.dot = ring(0, 0.05, '#ffffff', 0.95); this.lock = ring(0.27, 0.32, '#ffffff', 0.9); this.guiaR = ring(0.24, 0.32, '#2f7dff', 1); this.lock2 = ring(0, 0.05, '#ffffff', 0.9); this.warn = ring(0.8, 1, '#e8402f', 0.9); this.hora = ring(0.86, 1, '#ffffff', 0.95); this.hora2 = ring(0.8, 1, '#ffffff', 0.55);
    // onde cada companheiro espera a bola, nas jogadas de falta
    this.marcas = [0, 1, 2, 3].map(() => { const m = ring(0.3, 0.38, '#ffffff', 0.85); m.rotation.x = -Math.PI / 2; m.material.depthTest = true; m.renderOrder = 2; return m; });
    this.tt = targetTex(); this.caras = {}; this.targets = [];
    // brilho em volta do travessão, no desafio do travessão
    this.bar = new THREE.Mesh(new THREE.CylinderGeometry(GOAL.pr * 1.25, GOAL.pr * 1.25, PX * 2, 12), new THREE.MeshBasicMaterial({ color: '#ffc400', transparent: true, depthWrite: false, fog: false })); this.bar.rotation.z = Math.PI / 2; this.bar.position.set(0, BY, -GOAL.pr); this.bar.renderOrder = 3; this.bar.visible = false; this.barF = 0; scene.add(this.bar);
  }
  spawn(o) { if (this.p.length >= N) this.p.shift(); this.p.push({ g: 0, dr: 0, a: 1, ...o, l0: o.l }); }
  sparks(p, n = 26, c = '#ffe9a8') { const k = new THREE.Color(c); for (let i = 0; i < n; i++) this.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-3, 3), vy: rand(-1, 4), vz: rand(-1, 5), l: rand(0.25, 0.6), s: rand(0.05, 0.12), c: k, g: 9 }); this.spawn({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, l: 0.16, s: 1.4, c: k, g: 0 }); }
  puff(p, n = 12, c = '#9fb07c', s = 0.3) { const k = new THREE.Color(c); for (let i = 0; i < n; i++) this.spawn({ x: p.x, y: p.y + 0.05, z: p.z, vx: rand(-0.9, 0.9), vy: rand(0.2, 1), vz: rand(-0.4, 1.2), l: rand(0.3, 0.7), s: rand(0.4, 1) * s, c: k, a: 0.16, dr: 2.5 }); }
  firework(p, c) { const k = new THREE.Color(c); for (let i = 0; i < 70; i++) { const a = rand(0, 6.28), b = Math.acos(rand(-1, 1)), v = rand(7, 10); this.spawn({ x: p.x, y: p.y, z: p.z, vx: Math.sin(b) * Math.cos(a) * v, vy: Math.cos(b) * v, vz: Math.sin(b) * Math.sin(a) * v, l: rand(0.8, 1.5), s: 0.75, c: k, g: 4, dr: 1.2 }); } }
  bit(o) { if (this.c.length >= NC) this.c.shift(); this.c.push({ q: rand(0, 6), w: rand(-9, 9), ax: rand(0, 6), aw: rand(-9, 9), ...o, col: new THREE.Color(o.c) }); }
  // poeira do chute: sai rente ao chão, atrás da bola, e se espalha. Parada no lugar, virava uma bolha branca
  poeira(p, d, f, c) { const k = new THREE.Color(c), n = 5 + Math.round(f * 6); for (let i = 0; i < n; i++) { const v = rand(0.6, 2.6) * (0.5 + f), a = rand(-0.9, 0.9), x = d.x * Math.cos(a) - d.z * Math.sin(a), z = d.z * Math.cos(a) + d.x * Math.sin(a); this.spawn({ x: p.x + rand(-0.1, 0.1), y: 0.05, z: p.z + rand(-0.1, 0.1), vx: x * v, vy: rand(0.15, 0.7), vz: z * v, l: rand(0.25, 0.6), s: rand(0.1, 0.24), c: k, a: 0.12, dr: 3 }); } }
  turf(p, dir, n = 14, dirt) { for (let i = 0; i < n; i++) this.bit({ x: p.x + rand(-0.08, 0.08), y: 0.03, z: p.z, vx: dir.x * rand(0.5, 3) + rand(-1, 1), vy: rand(1, 3.4), vz: dir.z * rand(0.5, 3) + rand(-0.6, 0.6), l: rand(0.5, 0.9), s: rand(0.015, 0.045), g: 9.8, dr: 0.5, c: Math.random() < 0.35 || dirt ? '#5a4226' : pick(['#4b8f2e', '#5da33a', '#3a7a26']) }); }
  confetti(cols, n = 260, z0 = 0, dx = 13, k = 1) { for (let i = 0; i < n; i++) this.bit({ x: rand(-dx, dx), y: rand(6, 13), z: z0 + rand(-7, 6), vx: rand(-1, 1), vy: rand(-0.5, 1), vz: rand(-0.6, 1), l: rand(3, 6.5), s: rand(0.06, 0.13) * k, g: 1.8, dr: 1.1, flutter: 1, c: pick(cols) }); }
  setTrail(c, brilha, cauda = 1) { this.trailC = c; this.brilha = brilha; this.cauda = cauda; }
  cor(c) { return ((this.cores ||= {})[c] ||= new THREE.Color(c)); }   // uma cor só por nome: as festas soltam centenas de pontos
  clear() { this.hist = []; this.trail.visible = false; }
  update(dt, cam, ball, live, clock) {
    // partículas
    let i = 0; for (let k = this.p.length - 1; k >= 0; k--) { const o = this.p[k]; o.l -= dt; if (o.l <= 0) { this.p.splice(k, 1); continue; } const d = Math.exp(-o.dr * dt); o.vx *= d; o.vy = o.vy * d - o.g * dt; o.vz *= d; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < 0.02) { o.y = 0.02; o.vy *= -0.4; } }
    for (const o of this.p) { this.pos[i * 3] = o.x; this.pos[i * 3 + 1] = o.y; this.pos[i * 3 + 2] = o.z; const a = clamp(o.l / o.l0) * o.a; this.col[i * 4] = o.c.r; this.col[i * 4 + 1] = o.c.g; this.col[i * 4 + 2] = o.c.b; this.col[i * 4 + 3] = a; this.siz[i] = o.cobre ? -o.s : o.s; i++; }
    this.pg.setDrawRange(0, i); for (const n of ['position', 'aC', 'aS']) this.pg.attributes[n].needsUpdate = true;
    i = 0; for (let k = this.c.length - 1; k >= 0; k--) { const o = this.c[k]; o.l -= dt; if (o.l <= 0) { this.c.splice(k, 1); continue; } const d = Math.exp(-o.dr * dt); o.vx *= d; o.vy = o.vy * d - o.g * dt; o.vz *= d; if (o.flutter) o.vx += Math.sin(clock * 5 + o.q) * dt * 2; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < 0.015) { o.y = 0.015; o.vy = o.vx = o.vz = 0; o.w = o.aw = 0; o.ax = -Math.PI / 2; } o.q += o.w * dt; o.ax += o.aw * dt; }
    for (const o of this.c) { E.set(o.ax, o.q, 0); Q.setFromEuler(E); const s = o.s * clamp(o.l * 3); M.compose(P.set(o.x, o.y, o.z), Q, S.set(s, s * 0.7, s)); this.cm.setMatrixAt(i, M); this.cm.setColorAt(i, o.col); i++; }
    this.cm.count = i; if (i) { this.cm.instanceMatrix.needsUpdate = true; this.cm.instanceColor.needsUpdate = true; }
    // rastro
    const H = this.hist, col = this.trailC; if (live && col) { const l = H[0]; if (!l || Math.hypot(l.x - ball.x, l.y - ball.y, l.z - ball.z) > 0.12) { H.unshift({ x: ball.x, y: ball.y, z: ball.z }); if (this.brilha) for (let k = 0; k < 2; k++) this.spawn({ x: ball.x + rand(-0.1, 0.1), y: ball.y + rand(-0.1, 0.1), z: ball.z + rand(-0.1, 0.1), vx: rand(-0.5, 0.5), vy: rand(-0.2, 0.7), vz: rand(-0.5, 0.5), l: rand(0.4, 0.95), s: rand(0.05, 0.15), c: new THREE.Color(pick(col[0] === 'rainbow' ? ARCO : col)), g: 1.2 }); } if (H.length > this.TL) H.pop(); } else if (H.length) { for (this.some = Math.min(6, (this.some || 0) + dt * 120); this.some >= 1; this.some--) H.pop(); }
    this.trail.visible = H.length > 2 && !!col; if (this.trail.visible) this.ribbon(H, this.TL, this.tp, this.tc, this.trail, cam, (u) => 0.095 * (this.cauda || 1) * (1 - u), (u, o) => { if (col[0] === 'rainbow') C.setHSL((u * 1.2 + clock) % 1, 1, 0.55); else C.copy(A.set(col[0])).lerp(B.set(col[1]), clamp(u * 1.5)); o[0] = C.r; o[1] = C.g; o[2] = C.b; o[3] = 0.62 * Math.pow(1 - u, 1.4); });
    if (this.bar.visible) { this.barF = Math.max(0, this.barF - dt * 1.6); this.bar.material.opacity = 0.62 + 0.2 * Math.sin(clock * 3.4) + 0.2 * this.barF; const s = 1 + this.barF * 1.3; this.bar.scale.set(s, 1, s); }
    for (const t of this.targets) { if (t.amp && !t.hit) t.m.position.x = t.x = t.x0 + Math.sin(clock * Math.PI * 2 / t.per) * t.amp; if (t.cara === 'peixe') t.m.rotation.y = Math.cos(clock * Math.PI * 2 / t.per) < 0 ? Math.PI : 0; /* nada para onde vai */ else if (t.cara === 'balao') t.m.rotation.z = Math.sin(clock * 1.7) * 0.12; else t.m.rotation.z += dt * 0.5; const s = t.r * (t.hit ? Math.max(0, 1 - (t.hit += dt * 4) + 1) : 1 + Math.sin(clock * 3 + t.x) * 0.03); t.m.scale.setScalar(Math.max(0.001, s)); }
  }
  ribbon(H, L, pos, col, mesh, cam, wf, cf) {
    const o = [0, 0, 0, 0], n = H.length;
    for (let k = 0; k < L; k++) {
      const h = H[Math.min(k, n - 1)], a = H[Math.max(0, Math.min(k, n - 1) - 1)], b = H[Math.min(n - 1, k + 1)], u = Math.min(1, k / (n - 1));
      D.set(b.x - a.x, b.y - a.y, b.z - a.z); P.set(h.x, h.y, h.z).sub(cam.position); D.cross(P); if (D.lengthSq() < 1e-10) D.set(1, 0, 0); D.normalize().multiplyScalar(wf(u, P.length()));
      pos.set([h.x + D.x, h.y + D.y, h.z + D.z, h.x - D.x, h.y - D.y, h.z - D.z], k * 6); cf(u, o); if (k >= n) o[3] = 0; col.set(o, k * 8); col.set(o, k * 8 + 4);
    }
    mesh.geometry.attributes.position.needsUpdate = true; mesh.geometry.attributes.color.needsUpdate = true;
  }
  // Linha prevista: pts em coordenadas do mundo, frac = quanto mostrar, q = qualidade (cor)
  showAim(pts, frac, land, q, cam, clock, target, rad) {
    const n = this.AN, out = []; const all = pts.length - 1, tot = frac < 1 ? land * frac : all, uL = frac < 1 ? 1 : land / all;   // uL: onde a linha encontra o dedo
    for (let i = 0; i < n; i++) { const f = i / (n - 1) * tot, a = pts[Math.floor(f)], b = pts[Math.min(pts.length - 1, Math.floor(f) + 1)], t = f % 1; out.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) }); }
    A.set('#e8402f'); B.set('#ffd21f'); C.set('#ffffff'); const cc = q < 0.6 ? A.lerp(B, clamp(q / 0.6)) : B.lerp(C, clamp((q - 0.6) / 0.35)); const r = cc.r, g = cc.g, b = cc.b;
    this.ribbon(out, n, this.ap, this.ac, this.aim, cam, (u, d) => d * 0.0042, (u, o) => { o[0] = r; o[1] = g; o[2] = b; const dash = Math.sin((u * 26 - clock * 5)) > -0.35 ? 1 : 0.18; o[3] = frac < 1 ? dash * (0.95 - u * 0.75) * clamp(u * 12) : u <= uL ? dash * (0.95 - u / uL * 0.3) * clamp(u * 12) : dash * 0.3 * (1 - (u - uL) / (1 - uL)); }); this.aim.visible = true;
    const vis = target && rad; this.ret.visible = this.dot.visible = !!vis; if (vis) { const ch = target.z > 0.05; this.ret.position.set(target.x, ch ? 0.03 : target.y, ch ? target.z : 0.02); this.ret.rotation.x = this.dot.rotation.x = ch ? -Math.PI / 2 : 0; this.ret.scale.setScalar(ch ? Math.max(0.18, rad * 0.6) : rad); this.dot.position.copy(this.ret.position); this.dot.scale.setScalar(1.1); this.ret.material.color.setRGB(r, g, b); }
  }
  // pts nulo esconde. O anel marca onde a bola original entrou.
  showGuia(pts, cam) {
    this.guiaM.visible = this.guiaR.visible = !!pts; if (!pts) return; const n = this.GN, out = [], all = pts.length - 1; for (let i = 0; i < n; i++) { const f = i / (n - 1) * all, a = pts[Math.floor(f)], b = pts[Math.min(all, Math.floor(f) + 1)], t = f % 1; out.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) }); }
    let k = 0; this.ribbon(out, n, this.gp, this.gc, this.guiaM, cam, (u, d) => d * 0.0036, (u, o) => { o[0] = 0.02; o[1] = 0.3; o[2] = 1; o[3] = k++ % 6 < 4 ? 0.95 * clamp(u * 30) : 0; }); const e = pts[all]; this.guiaR.position.set(e.x, e.y, 0.03);
  }
  setBar(on) { this.bar.visible = !!on; this.barF = 0; } flashBar() { this.barF = 1; }
  hideAim() { this.aim.visible = this.ret.visible = this.dot.visible = false; }
  setLock(p) { this.lock.visible = this.lock2.visible = !!p; if (p) { this.lock.position.set(p.x, p.y, 0.03); this.lock2.position.copy(this.lock.position); } }
  addTarget(x, y, r, amp = 0, per = 4, cara = '') { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshBasicMaterial({ map: cara ? (this.caras[cara] ||= caraTex(cara)) : this.tt, transparent: true, side: THREE.DoubleSide, opacity: 0.94 })); m.position.set(x, y, -0.02); m.renderOrder = 4; this.scene.add(m); this.targets.push({ x, y, r, m, x0: x, amp, per, cara }); }
  clearTargets() { for (const t of this.targets) { t.m.removeFromParent(); t.m.geometry.dispose(); t.m.material.dispose(); } this.targets = []; }
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), D = new THREE.Vector3(), A = new THREE.Color(), B = new THREE.Color(), C = new THREE.Color();
