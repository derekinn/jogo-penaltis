// Goleiro: percepção com atraso e ruído, decisão e cinemática do salto.
// Ele só enxerga posição, velocidade e (em parte) rotação da bola após o seu tempo de reação;
// antes do chute, apenas a linguagem corporal do batedor e o histórico de cantos.
import { clamp, lerp, smooth, gauss, rand, v3 } from './util.js';
import { GOAL, KM } from './physics.js';
import { voo } from './voo.js';

export const LEVELS = [
  { id: 0, name: 'Fácil', react: 0.42, noise: 0.95, speed: 3.5, guess: 0.4, read: 0.36, spin: 0, err: 0.17, late: 0.16, posErr: 0.55, mult: 1 },
  { id: 1, name: 'Normal', react: 0.32, noise: 0.55, speed: 4.2, guess: 0.58, read: 0.5, spin: 0.25, err: 0.09, late: 0.08, posErr: 0.3, mult: 1.4 },
  { id: 2, name: 'Difícil', react: 0.255, noise: 0.32, speed: 4.75, guess: 0.68, read: 0.6, spin: 0.55, err: 0.045, late: 0.03, posErr: 0.14, mult: 1.9 },
  { id: 3, name: 'Profissional', react: 0.205, noise: 0.19, speed: 5.25, guess: 0.74, read: 0.7, spin: 0.85, err: 0.02, late: 0, posErr: 0.05, mult: 2.6 },
  { id: 4, name: 'Lendário', react: 0.18, noise: 0.2, speed: 5.45, guess: 0.6, read: 0.95, spin: 0.6, err: 0.012, late: 0, posErr: 0.02, mult: 3.4 },
];
// o desafio entre amigos fica nos quatro primeiros: é o que o banco aceita, e quem recebe o link pode estar com o jogo antigo
export const LEVELS_AMIGO = LEVELS.slice(0, 4);

// nível quebrado (1,4) fica entre os dois vizinhos: na temporada e na Copa, a dificuldade sobe aos poucos
export const entre = (L, n) => { const i = Math.min(L.length - 2, Math.max(0, Math.floor(n))), k = n - i, a = L[i], b = L[i + 1]; if (Number.isInteger(n)) return L[n]; return Object.fromEntries(Object.keys(a).map((c) => [c, typeof a[c] === 'number' ? lerp(a[c], b[c], k) : a[c]])); };
// Quando a pessoa controla o goleiro. slow: câmera lenta; pace: rapidez do salto;
// help: quanto o salto se corrige rumo à bola; rad: distância (m) até onde essa ajuda vale; noise: erro do círculo de aviso
export const DEFEND = [
  { slow: 0.3, pace: 1.7, help: 0.75, rad: 1.7, noise: 0.08, see: 0.015 },
  { slow: 0.33, pace: 1.55, help: 0.62, rad: 1.5, noise: 0.14, see: 0.03 },
  { slow: 0.36, pace: 1.45, help: 0.52, rad: 1.3, noise: 0.22, see: 0.045 },
  { slow: 0.4, pace: 1.38, help: 0.44, rad: 1.15, noise: 0.3, see: 0.06 },
  { slow: 0.42, pace: 1.35, help: 0.4, rad: 1.08, noise: 0.34, see: 0.068 },
];
// Ponto em que a bola cruza a linha do goleiro, já contando o efeito
export function arrival(b, z = 0.3) {
  const dz = b.p.z - z; if (dz <= 0 || b.v.z > -1) return null;
  const tt = (dz / -b.v.z) * (1 + 0.00625 * dz), ax = KM * b.w.y * b.v.z, ay = -9.81 - KM * b.w.x * b.v.z;
  let y = b.p.y + b.v.y * tt + 0.5 * ay * tt * tt; if (y < 0.12) y = 0.12;
  return { x: b.p.x + b.v.x * tt + 0.5 * ax * tt * tt, y, tt };
}

// 1 na bola rente ao chão, 0 acima da altura do joelho
export const rente = (y) => 1 - smooth((y - 0.3) / 0.45);
const SHO = 0.5, ARM = 0.72;

export class Keeper {
  constructor(attr = { reflex: 60, reach: 60, pos: 60 }, level = 1) {
    this.setup(attr, level);
    this.reset({ mode: 'pen', ball: { x: 0, z: 11 } });
  }
  // ev: atributos do meu goleiro (evolucao.js)
  setup(attr, level, ev) {
    this.lv = level; this.ev = ev; const alc = ev?.alc || 1;
    const L = entre(LEVELS, level), q = (a) => (a - 60) / 40;     // -1..1 em torno da média
    this.level = L; this.attr = attr; this.jt = attr.jeito || '';   // jeito de jogar (jeito.js); vazio para quem é controlado por uma pessoa
    this.react = L.react * (1 - 0.16 * q(attr.reflex));
    this.speed = L.speed * (1 + 0.07 * q(attr.reflex));
    this.L = 1.2 * alc * (1 + 0.075 * q(attr.reach));
    this.arm = ARM * alc * (1 + 0.09 * q(attr.reach));
    this.hipMax = 1.32 + 0.12 * q(attr.reach);
    this.noise = L.noise * (1 - 0.22 * q(attr.pos));
    this.posErr = L.posErr * (1 - 0.3 * q(attr.pos));
    this.handR = 0.135 * (1 + 0.1 * q(attr.reach));
  }
  // Posiciona o goleiro antes da cobrança.
  // memo: lado do último chute, -1, 0 ou 1
  reset({ mode, ball, wall, tendency, memo = 0, espera = null }) {
    this.esp = espera;   // o chute que ele aprendeu a esperar (estudo.js)
    this.mode = mode; this.tendency = tendency || [1, 1, 1];
    let x = 0, z = 0.28; const J = this.jt; this.memo = memo; this.isca = J === 'isca' ? (Math.random() < 0.5 ? -1 : 1) : 0; this.bs = 0;
    if (mode === 'fk') {
      // fica no lado que a barreira deixa aberto, na bissetriz do ângulo da bola
      const side = wall && wall.length ? Math.sign(wall.reduce((s, m) => s + (m.x - ball.x * (m.z / ball.z)), 0)) : 0;
      this.bs = side; x = clamp(ball.x * 0.06 - side * 0.55, -1.3, 1.3) + gauss() * this.posErr; z = 0.55;
    } else x = gauss() * this.posErr * 0.25;
    if (J === 'leitor') x += memo * 0.34; if (J === 'isca') x += this.isca * (mode === 'fk' ? 0.5 : 0.62); if (J === 'adiantado') z = mode === 'fk' ? 1.45 - 0.2 * this.lv : 0.45;
    this.home = x; this.x = x;
    this.hip = v3(x, 0.84, z); this.vel = v3(); this.z = z;
    this.phi = 0; this.state = 'ready'; this.t = 0; this.k = -1; this.dive = null; this.est = null; this.tr = 0;
    this.hl = v3(x + 0.5, 0.92, z + 0.36); this.hr = v3(x - 0.5, 0.92, z + 0.36);
    this.fl = v3(x + 0.3, 0.06, z); this.fr = v3(x - 0.3, 0.06, z);
    this.touched = false; this.toque = this.vi = null; this.manual = false; this.cai = 0; this.atraso = 0; this.shuffleV = 0;
    return this;
  }
  // Momento do contato com a bola. cue = leitura (ruidosa) do corpo do batedor.
  kick(cueX, slow, id = '') {
    this.k = 0;
    const fk = this.mode === 'fk', cab = this.mode === 'cab', n = this.noise * (fk ? 1.55 : cab ? 1.2 : 1);
    this.err = { x: gauss() * n, y: gauss() * n * 0.7 };
    // na falta a barreira encobre a bola nos primeiros instantes
    this.tr = Math.max(0.12, this.react + rand(-0.03, 0.04) + Math.random() * this.level.late + (fk ? 0.16 : 0) + this.atraso);
    this.pace = fk ? 0.77 : cab ? 1.38 - 0.06 * this.lv : 1.06 + 0.05 * this.lv;
    this.tim = fk ? gauss() * 0.085 * (1.15 - 0.2 * this.lv) : 0;
    this.guess = null; const J = this.manual || cab ? '' : this.jt; let g = this.level.guess, vai = 0; this.pende = 0;   // vai: lado em que o hábito manda pular. pende: na falta, o lado para onde ele já saiu
    const alto = Math.max(0, this.lv - 1);   // esperar e ver a bola é a melhor escolha de um goleiro rápido: nos níveis altos, o calmo paga com o tempo
    const w = 1 - 0.22 * Math.max(0, this.lv - 2);   // quanto o hábito manda: os melhores se controlam mais
    if (J === 'calmo') { g *= 0.12; this.tr += slow ? 0 : fk ? 0.05 + 0.02 * alto : 0.005 + 0.036 * alto; this.tim -= fk ? 0.05 : 0.02; }
    if (J === 'apressado') { g = lerp(g, 1, 0.55 * w); this.pace *= 1.08; if (fk && this.bs) { this.home += this.bs * 1.1; this.pende = this.bs; } }
    if (J === 'leitor' && this.memo) { if (fk) { this.home += this.memo * 0.35; this.pende = this.memo; } else { g = lerp(g, 1, 0.45 * w); vai = this.memo; } }
    if (J === 'isca') { if (fk) { this.home -= this.isca * 0.9; this.pende = -this.isca; } else { g = lerp(g, 1, 0.5 * w); vai = -this.isca; } if (slow) g *= 0.45; }
    if (J === 'leitor' && slow) g *= 0.45; this.firme = 1;
    const E = this.manual || cab || this.cai ? null : this.esp;
    if (E) {   // reconheceu o chute: lê melhor e reage antes, sem se jogar no escuro. Era do outro lado: às vezes cai na troca
      const forca = E.f > 1 ? 1 : 0.5, la = E.l === (Math.abs(cueX) < 0.9 ? 0 : Math.sign(cueX)), k = forca * (E.id === id ? 1 : 0.5);
      if (la) { this.err.x *= 1 - 0.32 * k; this.err.y *= 1 - 0.32 * k; this.tr = Math.max(0.1, this.tr - (id === 'forte' ? 0.075 : 0.035) * k); g *= 1 - 0.35 * k; vai = 0; }
      else if (E.l && !fk) { if (Math.random() < 0.14 * forca) { g = 1; vai = E.l; } } else this.tr += 0.02 * forca;
      if (fk && E.l) this.home += E.l * 0.3 * forca;
    }
    if (this.mode === 'pen' && !this.manual && (this.cai || Math.random() < g)) {
      const w = this.tendency, sum = w[0] + w[1] + w[2];
      let side;
      if (this.cai) side = this.cai === true ? (Math.random() < 0.5 ? -1 : 1) : this.cai;   // lances especiais: ele sempre escolhe um canto
      else if (vai && Math.random() < 0.88) { side = vai; this.firme = 2.4; }   // sabia aonde ir: ajusta o voo com calma
      else if (Math.random() < this.level.read * (J === 'apressado' ? 0.9 : 1) && Math.abs(cueX) > 0.9) side = Math.sign(cueX);
      else { const r = Math.random() * sum; side = r < w[0] ? -1 : r < w[0] + w[1] * 0.5 ? 0 : 1; }
      this.guess = { t: rand(0.0, 0.12), side, y: rand(0.35, 1.7), x: rand(2.1, 3.1) };
      if (this.firme > 1) { this.guess.y = rand(0.75, 1.15); this.guess.x = rand(2.4, 2.8); } if (J === 'braco') this.guess.y = rand(1.3, 1.9); if (J === 'adiantado') this.guess.y = rand(0.3, 1);
      if (slow) this.guess.t *= 0.5;
    }
  }
  // Estima o ponto de chegada com base no que está vendo agora.
  look(b) {
    const dz = b.p.z - this.z;
    if (dz <= 0 || b.v.z > -1) return null;
    const vz = -b.v.z, tt = (dz / vz) * (1 + 0.0125 * dz * 0.5), s = this.level.spin;
    const ax = KM * (b.w.y * b.v.z) * s, ay = -9.81 + KM * (-b.w.x * b.v.z) * s;
    let x = b.p.x + b.v.x * tt + 0.5 * ax * tt * tt, y = b.p.y + b.v.y * tt + 0.5 * ay * tt * tt;
    if (y < 0.11) y = 0.11 + Math.min(0.5, Math.abs(y - 0.11) * 0.15);
    const u = clamp(tt / 0.7, 0.15, 1.3);
    return { x: x + this.err.x * u, y: Math.max(0.1, y + this.err.y * u), tt };
  }
  plan(tx, ty) {
    tx = clamp(tx, -3.85, 3.85); ty = clamp(ty, 0.12, 2.65);
    const x0 = this.hip.x, dx = Math.abs(tx - x0), s = Math.sign(tx - x0) || 1, L = this.L;
    let phi = (Math.PI / 2) * smooth(dx / 1.75), yh = ty - Math.cos(phi) * L;
    if (yh > this.hipMax) { phi = Math.min(phi, Math.acos(clamp((ty - this.hipMax) / L))); yh = this.hipMax; }
    const lo = this.manual ? rente(ty) : 0;   // quem defende com o dedo se joga no chão: desce mais perto do corpo e sai mais rápido
    yh = Math.max(yh, dx < 0.6 ? 0.5 - 0.14 * lo : 0.3 - 0.06 * lo);
    const reach = Math.sin(phi) * L, xh = dx > reach ? tx - s * reach : x0;
    const travel = Math.hypot(xh - x0, (yh - 0.84) * 0.7 * (1 - lo)), jb = this.manual ? 1 : this.jt === 'braco' ? lerp(0.86, 1.75, rente(ty)) : this.jt === 'adiantado' ? lerp(0.86, this.mode === 'fk' ? 1.6 - 0.09 * this.lv : 1.6, smooth((ty - 1.25) / 0.45)) : 1;   // braços lá em cima: rápido no alto, atrasado no chão. Quem saiu da linha é o contrário
    return { tx, ty, s, phi: phi * s, xh, yh, x0, y0: this.hip.y, dur: 0.11 - 0.025 * lo + jb * travel / (this.speed * (this.pace || 1) * (1 + 0.24 * lo) * (1 + ((this.ev?.ras || 1) - 1) * lo)), t: 0 };
  }
  commit(tx, ty) {
    if (this.state === 'dive') return;
    this.dive = this.plan(tx, ty);
    this.state = 'dive'; this.h0 = [{ ...this.hl }, { ...this.hr }];
  }
  // Salto pedido pela pessoa: aproxima do ponto real quando o toque foi perto
  diveTo(tx, ty, b, D) {
    const e = b && arrival(b, this.z);
    if (e) { const lo = rente(e.y), dx = Math.abs(e.x - tx), d = Math.hypot(dx, (e.y - ty) * (1 - 0.6 * lo)), h = D.help * clamp((D.rad - d) / D.rad * 2); tx = lerp(tx, e.x, h); ty = lerp(ty, e.y, Math.max(h, lo * clamp((D.rad - dx) / D.rad * 3))); }   // no chão o que conta é acertar o lado
    this.pace = D.pace; this.commit(tx, ty); if (e && this.dive) this.dive.dur = Math.max(this.dive.dur, e.tt * 0.88);   // não chega cedo demais
  }
  steer(tx, ty, rate) {
    const d = this.dive; if (!d || d.t > d.dur * 1.4) return;
    d.tx += clamp(tx - d.tx, -rate, rate); d.ty += clamp(ty - d.ty, -rate, rate);
  }
  update(dt, b) {
    this.t += dt;
    if (this.k >= 0) this.k += dt;
    const px = this.hip.x, py = this.hip.y;
    if (this.state === 'ready') this.ready(dt, b); else { this.fly(dt, b); this.vi = voo(this, b); }
    this.vel.x = (this.hip.x - px) / dt; this.vel.y = (this.hip.y - py) / dt;
  }
  ready(dt, b) {
    const live = b && this.k >= 0 && !b.scored && !b.out && !b.held;
    let want = this.home + (this.k < 0 ? Math.sin(this.t * 1.7) * 0.12 : 0);
    if (live && !this.manual) {
      if (this.guess && this.k > this.guess.t) {
        if (this.guess.side) { this.commit(this.guess.side * this.guess.x, this.guess.y); return; }
        this.guess = null; this.tr += 0.02;
      }
      if (this.k > this.tr) {
        const e = this.look(b);
        if (e) {
          this.est = e;
          if (this.pende) { if (Math.sign(e.x) === -this.pende && Math.abs(e.x) > 0.8) { this.tr = this.k + 0.12 + 0.012 * this.lv; this.pende = 0; return; } this.pende = 0; }   // pego no contrapé: demora a virar
          const wide = Math.abs(e.x) > GOAL.hw + 0.45 || e.y > GOAL.h + 0.5;
          if (!wide) {
            const p = this.plan(e.x, e.y);
            if (e.tt <= p.dur + 0.05 + this.tim) { this.commit(e.x, e.y); return; }
            want = clamp(e.x, -3, 3);
          }
        }
      }
    }
    if (this.jt === 'adiantado' && this.mode === 'pen' && this.k >= 0 && !this.manual) this.z = this.hip.z = Math.min(1.15, this.z + dt * 3.2);   // o passo à frente na hora do chute
    const mv = this.k >= 0 ? (this.mode === 'fk' ? 1.25 : 2.2) : 1.2;
    this.shuffleV = lerp(this.shuffleV, clamp((want - this.hip.x) * 8, -mv, mv), 1 - Math.exp(-14 * dt));
    this.hip.x += this.shuffleV * dt;
    const J = this.manual || this.mode === 'cab' ? '' : this.jt, x = this.hip.x, bob = this.k < 0 ? (J === 'apressado' ? Math.abs(Math.sin(this.t * 9)) * 0.075 : J === 'calmo' ? 0 : Math.sin(this.t * 6) * 0.018) : -0.03;
    this.hip.y = lerp(this.hip.y, 0.84 + bob, 1 - Math.exp(-12 * dt));
    const st = Math.sin(this.t * 13) * clamp(Math.abs(this.shuffleV) / 1.5) * 0.12;
    const z = this.z, sw = Math.sin(this.t * 3) * 0.02;
    Object.assign(this.hl, { x: x + 0.5, y: 0.92 + sw + bob, z: z + 0.36 });
    Object.assign(this.hr, { x: x - 0.5, y: 0.92 - sw + bob, z: z + 0.36 });
    // o hábito aparece nos braços
    if (J === 'calmo') { this.hl.x -= 0.14; this.hr.x += 0.14; this.hl.y = this.hr.y = 0.68; }
    if (J === 'braco') { this.hl.x += 0.3; this.hr.x -= 0.3; this.hl.y = this.hr.y = 1.62 + sw; this.hl.z = this.hr.z = z + 0.12; }
    if (J === 'adiantado') { this.hl.x += 0.16; this.hr.x -= 0.16; this.hl.y = this.hr.y = 1.12 + bob; }
    const mostra = this.k < 0 ? (J === 'leitor' ? this.memo : J === 'isca' ? -this.isca : 0) : 0; if (mostra) { const h = mostra > 0 ? this.hl : this.hr; h.x = x + mostra * 0.86; h.y = 1.28 + sw; h.z = z + 0.16; }
    Object.assign(this.fl, { x: x + 0.3 + st * 0.4, y: 0.06 + Math.max(0, st), z });
    Object.assign(this.fr, { x: x - 0.3 + st * 0.4, y: 0.06 + Math.max(0, -st), z });
    this.phi = lerp(this.phi, 0, 1 - Math.exp(-10 * dt));
  }
  fly(dt, b) {
    const d = this.dive, H = this.hip; d.t += dt;
    if (b && !this.manual && this.k > this.tr && !b.scored && !b.out && !b.touchT) {
      const e = this.look(b);
      if (e) this.steer(e.x, e.y, (this.mode === 'fk' ? 0.4 + this.lv * 0.22 : 0.7 + this.lv * 0.55) * (this.firme || 1) * dt);
    }
    const s = d.t / d.dur;
    if (s < 1) {
      H.x = lerp(d.x0, d.xh, Math.pow(s, 1.25));
      H.y = lerp(d.y0, d.yh, Math.sin((s * Math.PI) / 2));
      this.phi = d.phi * smooth(s * 1.12);
      d.vx = (1.25 * (d.xh - d.x0)) / d.dur; d.vy = 0;
    } else {
      d.vy -= 9.81 * dt; H.y += d.vy * dt; H.x += d.vx * dt;
      const low = Math.abs(d.phi) > 0.5 ? 0.2 : 0.5;
      if (H.y < low) { H.y = low; d.vy = 0; d.vx *= Math.exp((this.touched ? -8 : -5) * dt); } else d.vx *= Math.exp((this.touched ? -3 : -1.2) * dt);
      if (Math.abs(d.phi) > 0.5) this.phi = lerp(this.phi, d.s * 1.5, 1 - Math.exp(-6 * dt));
    }
    const u = { x: Math.sin(this.phi), y: Math.cos(this.phi) };
    const sx = H.x + u.x * SHO, sy = H.y + u.y * SHO, k = smooth(s * 1.15);
    const lead = d.s > 0 ? this.hl : this.hr, trail = d.s > 0 ? this.hr : this.hl;
    const h0 = this.h0, a0 = d.s > 0 ? h0[0] : h0[1], b0 = d.s > 0 ? h0[1] : h0[0];
    const far = Math.abs(d.tx - d.x0) > 2.6;
    const post = smooth((s - 1.15) * 2);                 // depois da defesa, recolhe os braços
    const place = (h, o, ox, oy, z) => {
      let tx = lerp(o.x, d.tx + ox, k), ty = lerp(o.y, d.ty + oy, k);
      tx = lerp(tx, sx + u.x * 0.55 + ox, post); ty = lerp(ty, sy + u.y * 0.55 + oy, post);
      const dx = tx - sx, dy = ty - sy, l = Math.hypot(dx, dy), m = this.arm;
      if (l > m) { tx = sx + (dx / l) * m; ty = sy + (dy / l) * m; }
      h.x = tx; h.y = Math.max(0.08, ty); h.z = this.z + z;
    };
    place(lead, a0, 0, far ? 0 : -0.05, 0.22);
    place(trail, b0, far ? -d.s * 0.2 : -d.s * 0.16, far ? 0.12 : 0.1, 0.24);
    const fx = H.x - u.x * 0.82, fy = H.y - u.y * 0.8, sp = 0.17;
    const grounded = Math.abs(d.phi) < 0.5;
    const foot = (f, sg) => {
      if (grounded) { f.x = lerp(f.x, H.x + sg * 0.26, 0.2); f.y = Math.max(0.06, H.y - 0.86); f.z = this.z; return; }
      const kk = smooth(s * 1.6 - (sg === d.s ? 0.5 : 0));
      f.x = lerp(f.x, fx + u.y * sg * sp, kk); f.y = Math.max(0.07, lerp(f.y, fy - u.x * sg * sp, kk)); f.z = this.z - 0.05;
    };
    foot(this.fl, 1); foot(this.fr, -1);
  }
  caps() {
    const H = this.hip, ux = Math.sin(this.phi), uy = Math.cos(this.phi), z = H.z;
    const P = (k) => ({ x: H.x + ux * k, y: H.y + uy * k, z });
    const s = P(SHO), hd = P(0.76);
    return [
      { a: this.hl, b: this.hl, r: this.handR, hand: true },
      { a: this.hr, b: this.hr, r: this.handR, hand: true },
      { a: P(0), b: P(0.42), r: 0.18 },
      { a: hd, b: hd, r: 0.125 },
      { a: s, b: this.hl, r: 0.06 }, { a: s, b: this.hr, r: 0.06 },
      { a: H, b: this.fl, r: 0.085 }, { a: H, b: this.fr, r: 0.085 },
    ];
  }
  handle(speed, b) {
    this.touched = true; if (b && !this.toque) this.toque = { t: this.t, x: b.p.x, y: b.p.y, hx: this.hip.x, hy: this.hip.y };
    const firme = this.manual ? 1 - 0.75 * rente(Math.min(this.hl.y, this.hr.y)) : 1;   // mergulho rasteiro certo raramente deixa a bola escapar
    if (Math.random() < this.level.err * firme * (this.ev?.err ?? 1) * (speed > 24 ? 1.5 : 1)) return 'spill';
    const two = Math.hypot(this.hl.x - this.hr.x, this.hl.y - this.hr.y) < 0.75;
    const p = (1.15 - speed / 27) * (two ? 1 : 0.4) * (0.7 + 0.15 * this.level.id);
    return Math.random() < p ? 'catch' : 'parry';
  }
}
