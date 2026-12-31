// Física da bola: gravidade, arrasto, efeito Magnus, quiques, trave, rede, barreira e goleiro.
// Módulo puro (sem Three.js) para que possa ser simulado em lote e reutilizado na prévia da mira.
import { clamp, len, v3 } from './util.js';

export const R = 0.11;
export const GOAL = { hw: 3.66, h: 2.44, pr: 0.06, top: 1.05, bot: 2.15 };
export const PX = GOAL.hw + GOAL.pr;          // centro do poste
export const BY = GOAL.h + GOAL.pr;           // centro do travessão
const PZ = -GOAL.pr;
const G = 9.81;
const KD = 0.0125;                            // arrasto do ar
export const KM = 0.0064;                     // Magnus
export const DT = 1 / 480;

// Plano inclinado do fundo da rede (normal apontando para fora do gol)
const slope = Math.hypot(GOAL.h, GOAL.bot - GOAL.top);
export const NB = { y: (GOAL.bot - GOAL.top) / slope, z: -GOAL.h / slope };
export const backDist = (y, z) => (y - GOAL.h) * NB.y + (z + GOAL.top) * NB.z;

export function makeBall(p) {
  return { p: { ...p }, v: v3(), w: v3(), t: 0, kn: null, scored: false, out: false, held: false, dead: false, ground: true, passedWall: false, touch: 0, ignoreK: 0, maxY: p.y };
}

function air(b, dt, W) {
  const { v, w } = b;
  const rx = v.x - (W.wind ? W.wind.x : 0), ry = v.y, rz = v.z - (W.wind ? W.wind.z : 0);
  const sp = Math.hypot(rx, ry, rz);
  let ax = -KD * sp * rx + KM * (w.y * rz - w.z * ry);
  let ay = -KD * sp * ry + KM * (w.z * rx - w.x * rz) - G;
  const az = -KD * sp * rz + KM * (w.x * ry - w.y * rx);
  if (b.kn && !b.scored) {                    // folha seca: instabilidade aerodinâmica
    const k = b.kn, r = clamp((b.t - 0.12) * 4) * clamp(sp / 18);
    ax += r * k.amp * (Math.sin(k.f1 * b.t + k.a) + 0.6 * Math.sin(k.f2 * b.t + k.b));
    ay += r * k.amp * 0.45 * Math.sin(k.f2 * 0.8 * b.t + k.a);
  }
  v.x += ax * dt; v.y += ay * dt; v.z += az * dt;
  b.p.x += v.x * dt; b.p.y += v.y * dt; b.p.z += v.z * dt;
  const d = Math.exp(-0.18 * dt);
  w.x *= d; w.y *= d; w.z *= d;
  b.t += dt;
}

function ground(b, dt, W) {
  const { p, v, w } = b;
  if (p.y >= R) { b.ground = false; return; }
  p.y = R;
  if (v.y < -0.55) {
    const hit = -v.y;
    v.y = hit * (W.wet ? 0.46 : 0.58);
    const f = W.wet ? 0.95 : 0.88;
    v.x = v.x * f - w.y * 0.004 * hit * Math.sign(v.z || -1) * -1;
    v.z = v.z * f + w.x * 0.006 * hit;
    w.x *= 0.7; w.y *= 0.7;
    W.emit && W.emit('bounce', { x: p.x, z: p.z, hit });
  } else {
    v.y = 0; b.ground = true;
    const s = Math.hypot(v.x, v.z), dec = (W.wet ? 0.9 : 1.5) * dt;
    const k = s > dec ? (s - dec) / s : 0;
    v.x *= k; v.z *= k;
    w.y *= 1 - 1.6 * dt;
    w.x = v.z / R; w.z = -v.x / R;            // rolamento puro
  }
}

// Esfera contra cápsula: devolve a normal do contato ou null.
function touch(p, ax, ay, az, bx, by, bz, rad) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const l2 = dx * dx + dy * dy + dz * dz;
  const t = l2 ? clamp(((p.x - ax) * dx + (p.y - ay) * dy + (p.z - az) * dz) / l2) : 0;
  const nx = p.x - ax - dx * t, ny = p.y - ay - dy * t, nz = p.z - az - dz * t;
  const d = Math.hypot(nx, ny, nz), m = rad + R;
  if (d >= m || d < 1e-6) return null;
  return { x: nx / d, y: ny / d, z: nz / d, pen: m - d };
}
function bounce(b, n, e, keep, vel) {
  const { v, p } = b;
  const ux = vel ? vel.x : 0, uy = vel ? vel.y : 0, uz = vel ? vel.z : 0;
  const vn = (v.x - ux) * n.x + (v.y - uy) * n.y + (v.z - uz) * n.z;
  p.x += n.x * n.pen; p.y += n.y * n.pen; p.z += n.z * n.pen;
  if (vn >= 0) return 0;
  v.x = (v.x - (1 + e) * vn * n.x) * keep; v.y = (v.y - (1 + e) * vn * n.y) * keep; v.z = (v.z - (1 + e) * vn * n.z) * keep;
  return -vn;
}

function frame(b, W) {
  const { p } = b;
  if (p.z > 0.4 || p.z < -0.6 || Math.abs(p.x) > PX + 0.4 || p.y > BY + 0.4) return;
  for (const s of [-1, 1]) {
    const n = touch(p, s * PX, 0, PZ, s * PX, BY, PZ, GOAL.pr);
    if (n) { const h = bounce(b, n, 0.66, 0.94); if (h > 0.8) W.emit && W.emit('post', { hit: h, x: p.x, y: p.y, z: p.z, n }); b.kn = null; b.w.y *= 0.4; }
  }
  const n = touch(p, -PX, BY, PZ, PX, BY, PZ, GOAL.pr);
  if (n) { const h = bounce(b, n, 0.66, 0.94); if (h > 0.8) W.emit && W.emit('post', { hit: h, bar: true, x: p.x, y: p.y, z: p.z, n }); b.kn = null; b.w.x *= 0.4; }
}

function netPlane(b, nx, ny, nz, pen, dt) {
  const { v } = b, vn = v.x * nx + v.y * ny + v.z * nz;
  const a = -620 * Math.min(pen, 0.6) - 17 * vn;
  v.x += nx * a * dt; v.y += ny * a * dt; v.z += nz * a * dt;
  const f = Math.exp(-4.5 * dt);
  v.x *= f; v.z *= f; if (v.y > 0) v.y *= f;
  b.w.x *= f; b.w.y *= f;
}
function net(b, dt, W) {
  const { p, v } = b;
  if (p.z > 0) return;
  const sd = Math.abs(p.x) - PX, sg = Math.sign(p.x), bd = backDist(p.y, p.z), td = p.y - BY;
  let hit = 0;
  if (b.scored) {
    const sp = len(v);
    if (bd + R > 0) { netPlane(b, 0, NB.y, NB.z, bd + R, dt); hit = sp; }
    if (sd + R > 0 && p.z < -0.15) { netPlane(b, sg, 0, 0, sd + R, dt); hit = sp; }
    if (td + R > 0 && p.z < -0.2) { netPlane(b, 0, 1, 0, td + R, dt); hit = sp; }
  } else if (p.z > -R && sd < 0 && td < 0) return;   // cruzando a linha por dentro da boca do gol: ainda não há rede ali
  else if (sd < R && bd < R && td < R) {    // bateu na rede pelo lado de fora
    const m = Math.max(sd, bd, td); hit = len(v);
    if (m === sd) netPlane(b, -sg, 0, 0, R - sd, dt);
    else if (m === td) netPlane(b, 0, -1, 0, R - td, dt);
    else netPlane(b, 0, -NB.y, -NB.z, R - bd, dt);
  }
  if (hit > 1.5 && !b.netHit) { b.netHit = true; W.emit && W.emit('net', { hit, outside: !b.scored }); }
}

function goalLine(b, prev, W) {
  if (b.scored || b.out || !(prev.z > -R && b.p.z <= -R)) return;
  const k = (prev.z + R) / (prev.z - b.p.z || 1e-6);
  const x = prev.x + (b.p.x - prev.x) * k, y = prev.y + (b.p.y - prev.y) * k;
  const speed = len(b.v);
  if (Math.abs(x) < GOAL.hw + 0.04 && y < GOAL.h + 0.04) { b.scored = true; W.emit && W.emit('goal', { x, y, speed }); }
  else { b.out = true; W.emit && W.emit('out', { x, y, speed }); }
}

function wall(b, prev, W) {
  if (!W.wall || !W.wall.length || b.scored) return;
  for (const m of W.wall) {
    if (Math.abs(b.p.x - m.x) > 0.6 || Math.abs(b.p.z - m.z) > 0.6) continue;
    const y = m.y || 0, h = m.h || 1;
    const n = touch(b.p, m.x, y + 0.2, m.z, m.x, y + 1.38 * h, m.z, 0.2) || touch(b.p, m.x, y + 1.7 * h, m.z, m.x, y + 1.72 * h, m.z, 0.115);
    if (n) {
      const s = bounce(b, n, 0.32, 0.62);
      b.w.x *= 0.3; b.w.y *= 0.3; b.kn = null;
      if (s > 1) { b.hitWall = true; W.emit && W.emit('wall', { hit: s, m }); }
    }
  }
}

function keeper(b, dt, W) {
  const K = W.keeper;
  if (!K || b.scored || b.out) return;
  if (b.ignoreK > 0) { b.ignoreK -= dt; return; }
  if (Math.abs(b.p.z - K.hip.z) > 1.4) return;
  for (const c of K.caps()) {
    const n = touch(b.p, c.a.x, c.a.y, c.a.z, c.b.x, c.b.y, c.b.z, c.r);
    if (!n) continue;
    const speed = len(b.v), v = b.v;
    if (c.hand) {
      const how = K.handle(speed, b);
      if (how === 'catch') {
        b.held = true; v.x = v.y = v.z = 0; b.w = v3();
        W.emit && W.emit('save', { how, speed, hand: true }); return;
      }
      if (how === 'spill') {                   // erro: a bola escapa das mãos
        v.x = v.x * 0.7 + n.x * 1.5; v.y = v.y * 0.6 + 0.5; v.z *= 0.62; b.ignoreK = 0.5; b.kn = null;
        W.emit && W.emit('spill', { speed }); return;
      }
      bounce(b, n, 0.35, 0.6, K.vel);
      const push = clamp(n.z + 0.35);          // só espalma para fora se estiver atrás da bola
      v.z += push * 4; v.x += Math.sign(b.p.x - K.hip.x || 1) * push * 3.2; v.y += push * 1.2;
      const d = push > 0.2 && K.dive, e = d && d.est;   // com uma mão só, a bola é espalmada para o lado (ou por cima), longe do corpo
      if (e && e !== 'duas') { v.x = e === 'cima' ? v.x * 0.5 : d.s * Math.max(d.s * v.x, 5.5); v.z = Math.max(v.z, 2.2); v.y = e === 'cima' ? Math.max(v.y, 4.2) : b.p.y > 1.4 ? Math.max(v.y, 2.6) : e === 'chao' ? Math.min(v.y, 1.2) : v.y; }
    } else bounce(b, n, 0.3, 0.58, K.vel);
    b.kn = null; b.w.x *= 0.3; b.w.y *= 0.3;
    if (!b.touchT || b.t - b.touchT > 0.15) W.emit && W.emit('save', { how: 'parry', speed, hand: !!c.hand });
    b.touchT = b.t;
    return;
  }
}

export function step(b, dt, W) {
  if (b.held || b.dead) return;
  const prev = { x: b.p.x, y: b.p.y, z: b.p.z };
  air(b, dt, W);
  ground(b, dt, W);
  if (W.solids !== false) {
    frame(b, W); wall(b, prev, W); keeper(b, dt, W);
    goalLine(b, prev, W); net(b, dt, W);
  }
  if (b.p.y > b.maxY) b.maxY = b.p.y;
}

// Resolve a velocidade inicial para que a bola chegue ao alvo com a velocidade horizontal pedida.
export function solve(p0, target, vh, spin, opt = {}) {
  const zt = target.z || 0, d = Math.hypot(target.x - p0.x, p0.z - zt);   // z > 0: a bola quica antes do gol
  let az = Math.atan2(target.x - p0.x, p0.z - zt), vy = opt.ground ? 0.25 : (target.y - p0.y) * vh / d + 4.9 * d / vh;
  const W = { solids: false, wet: opt.wet };
  const cap = vh * (opt.loft || 0.75);
  for (let i = 0; i < 14; i++) {
    vy = opt.ground ? 0.25 : clamp(vy, opt.min ?? 0.1, cap);
    const b = makeBall(p0);
    b.v = { x: Math.sin(az) * vh, y: vy, z: -Math.cos(az) * vh };
    b.w = { ...spin };
    let n = 0, px = 0, py = 0, pz = 0;
    while (b.p.z > zt && n++ < 480) {
      px = b.p.x; py = b.p.y; pz = b.p.z;
      air(b, 1 / 120, W);
      if (opt.ground) ground(b, 1 / 120, W);
      if (b.v.z > -0.5) break;
    }
    const k = b.p.z < zt ? (pz - zt) / (pz - b.p.z) : 1;
    const ex = target.x - (px + (b.p.x - px) * k), ey = target.y - (py + (b.p.y - py) * k);
    if (Math.abs(ex) < 0.01 && (opt.ground || Math.abs(ey) < 0.01)) break;
    az += clamp(ex / d, -0.2, 0.2) * 0.9; vy += clamp(ey / Math.max(b.t, 0.2), -4, 4) * 0.9;
  }
  vy = opt.ground ? 0.25 : clamp(vy, opt.min ?? 0.1, cap);
  return { x: Math.sin(az) * vh, y: vy, z: -Math.cos(az) * vh };
}

// Pontos previstos para a linha de mira (sem colisões, vento parcial ou instabilidade).
export function preview(p0, v, spin, opt = {}) {
  const b = makeBall(p0), pts = [];
  b.v = { ...v }; b.w = { ...spin };
  const W = { solids: false, wet: opt.wet, wind: opt.wind };
  let n = 0;
  while (b.p.z > -0.2 && n < 420) {
    if (n % 4 === 0) pts.push({ x: b.p.x, y: b.p.y, z: b.p.z });
    air(b, 1 / 120, W); ground(b, 1 / 120, W); n++;
    if (len(b.v) < 1) break;
  }
  pts.push({ x: b.p.x, y: b.p.y, z: b.p.z });
  return pts;
}

// Regra da área: dentro dela a falta vira pênalti, na marca e sem barreira. A linha faz parte da área.
export const ehPen = (b) => b.x === 0 && b.z === 11, naArea = (b) => Math.abs(b.x) <= 20.16 + R && b.z <= 16.5 + R;
// para quem sorteia faltas: o ponto que cairia dentro da área recua até ficar fora
export const foraDaArea = (b) => (naArea(b) ? { ...b, z: 17 } : b);
// para a cobrança montada à mão; `fora` lembra a falta para quando a bola sair da área
export function regraArea(c) { if (naArea(c.ball) && (!ehPen(c.ball) || c.wall.length)) { if (!ehPen(c.ball)) c.fora = { ...foraDaArea(c.ball), h: c.wall.map((m) => m.h || 1) }; c.ball = { x: 0, z: 11 }; c.wall = []; } return c; }
export const comGoleiro = (c) => ehPen(c.ball) || c.keeperOn;   // pênalti é sempre com goleiro

// Barreira automática: cobre o poste mais próximo, como o goleiro pediria.
export function autoWall(ball, n, distance = 9.15, opt = {}) {
  const side = Math.abs(ball.x) < 1.5 ? (opt.side || -1) : Math.sign(ball.x);
  const post = { x: side * (GOAL.hw + 0.12), z: 0 };
  const dx = post.x - ball.x, dz = -ball.z, l = Math.hypot(dx, dz);
  const ux = dx / l, uz = dz / l;
  const cx = ball.x + ux * distance, cz = ball.z + uz * distance;
  let qx = -uz, qz = ux;                       // perpendicular apontando para o centro do gol
  if (Math.sign(qx) === side) { qx = -qx; qz = -qz; }
  const gap = opt.gap ?? 0.47, off = opt.off || 0, out = [];
  for (let i = 0; i < n; i++) {
    const s = (i - 0.35) * gap + off;
    out.push({ x: cx + qx * s, z: cz + qz * s, y: 0, h: opt.h || 1, delay: 0.04 + Math.random() * 0.09 });
  }
  return out;
}
