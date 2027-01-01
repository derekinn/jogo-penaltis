// Andamento das jogadas de falta. Entra no motor por Object.assign em game.js.
// jg.p: escolhe (para quem tocar) → vai (corrida de quem cobra) → rola → bate (o companheiro chuta, com o arrasto de sempre), ou → cruza → cabeçada.
// Durante a jogada, `me` passa a ser quem finaliza e `eu` continua sendo o batedor da falta.
import * as THREE from 'three';
import { Kicker, RUN } from './human.js';
import { R, GOAL, makeBall } from './physics.js';
import { buildShot, applyError, SHOTS } from './shots.js';
import { jogadas, posta, voo, julga, folgaDe, HORA, MINIMO, ROLA, SALTO, VIDAS, VOLTA } from './jogadas.js';
import { depois } from './narra.js';
import { store } from './store.js';
import { sfx } from './audio.js';
import { vibra } from './vibra.js';
import { clamp, lerp, mulberry } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = new THREE.PerspectiveCamera(), P = new THREE.Vector3();
export const jogoJogadas = {
  get jgEscolhe() { return this.jg?.p === 'escolhe' && this.phase === 'aim'; },
  // ───── elenco ─────
  jgPar(i) {
    const kit = this.myKit(), chave = JSON.stringify(kit); if (this.parK !== chave) { this.parK = chave; (this.par || []).forEach((k) => k.h.dispose()); this.par = []; if (this.meta?.jg) this.last = this.meta = null; }
    return (this.par[i] ||= (() => { const n = [9, 7, 11, 8][i], k = new Kicker(this.randLook(mulberry(i * 911 + 41)), { ...kit, number: n === kit.number ? 10 : n, name: '' }); this.scene.add(k.group); return k; })());
  },
  // põe cada companheiro no lugar de esperar a bola
  jgVeste(jg) {
    jg.op.forEach((o) => { const l = Math.hypot(o.x * 0.7, o.z), yaw = Math.atan2(-o.x * 0.8, o.z); o.k.reset({ x: o.x, y: o.y, z: o.z }, jg.pe, yaw); if (o.tipo === 'cruza') o.k.cab = { x: -o.x * 0.7 / l, z: -o.z / l, de: jg.bp0 }; });
    this.eu.reset(jg.bp0, jg.pe, jg.yaw0); this.eu.yaw0 = jg.yaw0; if (jg.yaw != null) this.eu.yaw = jg.yaw;
  },
  jgMonta() {
    const s = this.ses, j = s.jog; this.jg = { p: 'escolhe', j, op: j.op.map((o, i) => ({ ...o, k: this.jgPar(i) })), sel: -1, pe: store.s.equip.foot, bp0: { ...this.bp }, yaw0: this.aimYaw() }; this.jgVeste(this.jg); this.view = null; this.jgMarca();
    // o marcador espera colado em quem vai cabecear e corre junto
    for (const o of this.jg.op) { o.k.update(this.clock, null); if (!o.marcado) continue; const m = this.wall[o.m]; o.off = { x: m.x - o.x, z: m.z - o.z }; m.x = o.k.group.position.x + o.off.x; m.z = o.k.group.position.z + o.off.z; }
  },
  jgLimpa() { this.jgFx(); if (this.me !== this.eu) this.me = this.eu; if (this.eu) { this.eu.yaw0 = null; this.eu.cab = null; } this.jg = null; this.par?.forEach((k) => { k.group.visible = false; }); this.ui.jogFora?.(); },
  jgFx() { const f = this.fx; f.marcas.forEach((m) => { m.visible = false; }); f.hora.visible = f.hora2.visible = false; },
  jgMostra(menu) { this.par?.forEach((k) => { k.group.visible = !menu && (!!this.fest?.on || (!!this.ab && ['result', 'over'].includes(this.phase)) || (!!this.jg && this.jg.op.some((o) => o.k === k))); }); if (this.jg && !menu) this.eu.group.visible = true; },
  jgMarca() { const g = this.jg; this.fx.marcas.forEach((m, i) => { const o = g.op[i]; m.visible = !!o; if (!o) return; const on = i === g.sel; m.position.set(o.x, 0.03, o.z); m.scale.setScalar(on ? 1.35 + Math.sin(this.clock * 9) * 0.1 : 1); m.material.color.set(on ? '#ffd21f' : '#ffffff'); }); },
  jgDesenha(dt, kt) {
    const g = this.jg, gol = this.mood && this.k?.goal ? this.mood : null, rep = this.phase === 'replay', c = g.o?.tipo === 'cruza';
    if (c && this.me === g.o.k && g.o.marcado && kt <= 0) { const m = this.wall[g.o.m], p = this.me.group.position; m.x = p.x + g.o.off.x; m.z = p.z + g.o.off.z; m.corre = kt > -0.95 && kt < -SALTO; m.yaw = Math.atan2(g.bp0.x - m.x, g.bp0.z - m.z); }
 for (const o of g.op) if (o.k !== this.me) o.k.update(this.clock, null); if (this.me !== this.eu) { g.euT = rep ? (c ? kt + g.v.T : 9) : (g.euT ?? 9) + dt; this.eu.update(this.clock, g.euT, gol && g.euT > 0.6 ? { id: 'bracos', t: gol.t } : null); }
  },

  // ───── câmera ─────
  // acha a menor abertura em que todos os pontos cabem entre top e bot (frações da tela)
  enquadra(p, pts, top = 0.14, bot = 0.86) {
    const m = pts.reduce((a, q) => a.add(q), V(0, 0, 0)).divideScalar(pts.length).sub(p); let yaw = Math.atan2(m.x, -m.z), pit = Math.atan2(m.y, Math.hypot(m.x, m.z)), t = 0.5; C.aspect = this.w / this.h; C.position.copy(p); const olha = () => V(p.x + Math.sin(yaw) * Math.cos(pit) * 10, p.y + Math.sin(pit) * 10, p.z - Math.cos(yaw) * Math.cos(pit) * 10);
    for (let i = 0; i < 14; i++) {
      C.fov = Math.atan(t) * 360 / Math.PI; C.lookAt(olha()); C.updateProjectionMatrix(); C.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of pts) { P.copy(q).project(C); x0 = Math.min(x0, P.x); x1 = Math.max(x1, P.x); const y = (1 - P.y) / 2; y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      yaw += Math.atan((x0 + x1) / 2 * t * C.aspect) * 0.9; pit -= Math.atan((y0 + y1 - top - bot) * t) * 0.9; t = clamp(t * Math.max((x1 - x0) / 1.82, (y1 - y0) / (bot - top)), 0.12, 1.25);
    }
    return { p, l: olha(), f: Math.atan(t) * 360 / Math.PI };
  },
  jgPose() {
    const g = this.jg, b = g.bp0, n = g.op.length + 1; let cx = 0, cz = 0; for (const o of g.op) { cx += o.x / n; cz += o.z / n; } // na falta de lado, a câmera vem mais para a frente do gol, senão os companheiros ficam um atrás do outro
    const deita = this.w > this.h, az = Math.atan2(b.x - cx, b.z - cz) * (g.j.frente ? 1 : deita ? 0.42 : 0.36), ux = Math.sin(az), uz = Math.cos(az), L = (b.x - cx) * ux + (b.z - cz) * uz + (deita ? 7.5 : 9);
    const pts = [V(b.x, 0, b.z), V(-GOAL.hw, 0, 0), V(GOAL.hw, 0, 0), V(-GOAL.hw, GOAL.h, 0), V(GOAL.hw, GOAL.h, 0)]; for (const o of g.op) { const q = o.k.group.position, e = o.tipo === 'cruza' ? 0.9 : 0.4; pts.push(V(o.x, 0, o.z), V(q.x - e, 0, q.z), V(q.x + e, 0, q.z), V(q.x, 1.9, q.z)); } return this.enquadra(V(cx + ux * L, deita ? 5.4 : 8, cz + uz * L), pts, (this.ui.hudBottom() + 26) / this.h, deita ? 0.86 : 0.8);
  },
  // de trás de quem cabeceia, com o gol inteiro na tela
  jgPoseCab(o) { const deita = this.w > this.h; return this.enquadra(V(o.x * 0.55 + (deita ? (o.x > 0 ? -1 : 1) : 0), 2.9, o.z + 7.2), [V(-GOAL.hw - 0.2, 0, 0), V(GOAL.hw + 0.2, 0, 0), V(-GOAL.hw - 0.2, GOAL.h, 0), V(GOAL.hw + 0.2, GOAL.h, 0), V(o.x - 1.3, 0.2, o.z + 1), V(o.x + 1.3, 0.2, o.z + 1), V(o.x, 3, o.z)], (this.ui.hudBottom() + 20) / this.h, 0.86); },

  // ───── toque ─────
  jgDown(x, y, id) {
    if (this.phase === 'passa') { this.jgTesta(x, y); return true; } if (!this.jgEscolhe) return false;
    this.jg.id = id; this.jgMira(x, y); return true;
  },
  jgArrasta(id, x, y) { if (!this.jgEscolhe || this.jg.id !== id) return false; this.jgMira(x, y); return true; },
  jgSobe(e) { if (!this.jgEscolhe || this.jg.id !== e.pointerId) return false; const i = this.jg.sel; this.jg.id = null; this.jg.sel = -1; this.fx.hideAim(); if (e.type === 'pointerup' && i >= 0 && !this.paused) this.jgToca(i); return true; },
  jgMira(x, y) {
    let m = 74, s = -1; this.jg.op.forEach((o, i) => { const p = o.k.group.position; for (const q of [{ x: p.x, y: 1, z: p.z }, { x: o.x, y: 0, z: o.z }]) { const a = this.proj(q), d = Math.hypot(a.x - x, a.y - y); if (d < m) { m = d; s = i; } } }); if (s !== this.jg.sel) { this.jg.sel = s; if (s >= 0) sfx.tick(0.5); }
  },
  jgLinha() {
    const g = this.jg, o = g.op[g.sel]; if (!o) return this.fx.hideAim(); const v = o.tipo === 'cruza' && voo(g.bp0, o), pts = Array.from({ length: 40 }, (_, i) => (v ? v.em(v.T * i / 39) : { x: lerp(g.bp0.x, o.x, i / 39), y: R, z: lerp(g.bp0.z, o.z, i / 39) })); this.fx.showAim(pts, 1, 39, 1, this.cam, this.clock, null, 0);
  },
  // toca para o companheiro i
  jgToca(i) {
    const g = this.jg, o = g?.op[i]; if (!o || !this.jgEscolhe) return; g.o = o; g.p = 'vai'; this.jgFx(); this.fx.hideAim(); this.ui.jogFora(); this.eu.yaw = g.yaw = Math.atan2(o.x - this.bp.x, this.bp.z - o.z); this.eu.pw = o.tipo === 'rola' ? 0.35 : 0.95; this.go('passa'); this.kt = -RUN; this.rec = []; this.stepT = 0; this.ui.phase('passa');
  },
  // escolhe o canto da cabeçada. Vale o primeiro toque
  jgTesta(x, y) {
    const g = this.jg; if (g.p !== 'cruza' || g.toque || this.kt < -g.v.T + 0.2) return; const { o, d } = this.ray(x, y); if (d.z > -1e-3) return; const t = -o.z / d.z; g.toque = { x: clamp(o.x + d.x * t, -3.45, 3.45), y: clamp(o.y + d.y * t, 0.2, 2.24), e: this.kt + HORA }; this.fx.setLock(g.toque); sfx.click(); vibra.faz('toque');
  },

  // ───── andamento ─────
  jgPassa(dt) {
    const g = this.jg; this.keeper.update(dt, null);
    if (g.p === 'vai') { this.kt += dt; this.stepT -= dt; if (this.stepT < 0) { this.stepT = 0.19; sfx.step(); } this.drawActors(dt, this.kt); if (this.kt >= 0) this.jgSai(); return; }
    if (g.p === 'rola') {
      g.t += dt; const s = clamp(g.t / ROLA), e = 1 - Math.pow(1 - s, 1.5), b = this.ball, vx = (this.bp.x - g.bp0.x) / ROLA, vz = (this.bp.z - g.bp0.z) / ROLA; b.p = { x: lerp(g.bp0.x, this.bp.x, e), y: R, z: lerp(g.bp0.z, this.bp.z, e) }; b.w = { x: vz / R * (1 - s), y: 0, z: -vx / R * (1 - s) }; this.spin(dt); this.jgCorre(dt); this.drawActors(dt, null); if (s < 1) return;
      this.ball = makeBall(this.bp); g.p = 'bate'; this.go('aim'); this.ui.hud(this); return;
    }
    const era = this.kt; this.kt = Math.min(0, this.kt + dt); const b = this.ball; b.p = g.v.em(g.v.T + this.kt); b.w = { x: 4, y: 26, z: 0 }; this.spin(dt); const m = this.wall[g.o.m]; if (m) { const t = this.kt + SALTO; m.y = t > 0 ? Math.max(0, 3.05 * t - 4.9 * t * t) : 0; }
    for (const w of this.wall) if (!w.marca) { const t = g.v.T + this.kt - w.delay; w.y = t > 0 ? Math.max(0, 3.05 * t - 4.9 * t * t) : 0; } if (era < -0.3 && this.kt >= -0.3) sfx.step(); this.drawActors(dt, this.kt); if (this.kt > -0.95) this.snap();
    const f = this.fx, e = this.kt + HORA, ok = Math.abs(e) <= folgaDe(g.j, g.o); for (const r of [f.hora, f.hora2]) { r.visible = !g.toque; r.position.set(g.o.x, g.o.y, g.o.z); r.quaternion.copy(this.cam.quaternion); r.material.color.set(ok ? '#36e07c' : '#ffffff'); } f.hora2.scale.setScalar(0.3); f.hora.scale.setScalar(0.3 + Math.max(0, -e) * 1.7);
    if (this.kt >= 0) this.jgCabeceia();
  },
  // a bola saiu do pé de quem cobrou
  jgSai() {
    const g = this.jg, o = g.o, K = this.keeper, c = o.tipo === 'cruza'; g.euT = 0; g.t = 0; this.ball = makeBall(g.bp0); sfx.kick(c ? 0.55 : 0.12, !c); vibra.faz('chute', c ? 0.5 : 0.2); if (c) this.fx.turf(g.bp0, V(o.x - g.bp0.x, 0, o.z - g.bp0.z).normalize(), 9); this.me = o.k; this.bp = { x: o.x, y: o.y, z: o.z }; this.dist = Math.hypot(o.x, o.z); this.view = null; this.show();
    if (c) this.men.forEach((m, i) => { const w = this.wall[i]; if (w && !w.marca && w.z > o.z + 1.5) m.group.visible = false; });   // a barreira ficaria na frente da câmera
    if (c) { g.p = 'cruza'; g.v = voo(g.bp0, o); this.kt = -g.v.T; g.toque = null; this.scale = 0.62; posta(K, g.j, o); this.sideX = 0; this.aimP = this.jgPoseCab(o); this.move(this.aimP.p, this.aimP.l, this.aimP.f, 3.4); this.wall.forEach((m) => { if (m.marca) m.para = m !== this.wall[o.m]; }); }
    else { g.p = 'rola'; let m = null, d = 99; for (const w of this.wall) if (!w.marca) { const q = Math.hypot(w.x - o.x, w.z - o.z); if (q < d) { d = q; m = w; } } if (m) { m.para = m.corre = true; g.c = { m, x: m.x, z: m.z, t: 0, T: ROLA + g.j.tempo, d }; } posta(K, g.j, o); this.aimCam(); }
    this.ui.phase('passa');
  },
  // um da barreira corre para tomar a bola
  jgCorre(dt) {
    const c = this.jg?.c; if (!c) return; c.t += dt; const s = clamp(c.t / c.T), k = s * (1 - 0.45 / c.d), m = c.m, q = this.jg.o; m.x = lerp(c.x, q.x, k); m.z = lerp(c.z, q.z, k); m.yaw = Math.atan2(q.x - c.x, q.z - c.z);
    m.corre = s < 1; if (s >= 1 && this.phase === 'aim' && this.jg.p === 'bate') { this.cancel(); this.jgPerde('A zaga chegou', 'Chute mais rápido', { x: m.x > 0 ? -5 : 5, y: 2.4, z: 7 }, 'wall'); }
  },
  jgPerde(t, sub, v, res) { const g = this.jg; g.motivo = [t, sub]; g.parado = g.o.tipo === 'rola'; this.sh = { id: g.o.tipo === 'cruza' ? 'cabeca' : this.shot, v, w: { x: 0, y: 0, z: 0 }, q: 0 }; this.kq = { q: 0, why: sub, spin: 0 }; if (g.parado) { this.rec = []; this.kt = 0; this.aimP = this.aimPose(); this.sideX = 0; } this.launch(); this.finish(res); },
  jgCabeceia() {
    const g = this.jg, o = g.o, T = g.toque, q = T ? julga(T.e, folgaDe(g.j, o)) : 0, solta = g.v.vel(g.v.T), cedo = T?.e < 0; this.kt = 0; this.jgFx(); this.wall.forEach((m) => { if (!m.marca) m.para = true; });
    if (q < MINIMO) { const zaga = o.marcado; if (zaga) sfx.body(5); return this.jgPerde(zaga ? 'A zaga tirou' : 'Passou da bola', !T ? 'Toque no gol quando o aro fechar' : cedo ? 'Subiu cedo demais' : 'Subiu tarde demais', zaga ? { x: Math.sign(o.x || 1) * 5, y: 3.5, z: 8 } : { x: solta.x * 0.9, y: solta.y, z: solta.z * 0.9 }, zaga ? 'wall' : 'out'); }
    const sh = buildShot('cabeca', this.bp, { x: T.x, y: T.y }, lerp(0.35, 1, q), 0, { x: 0, y: 0 }, { wet: this.world.wet }); this.sh = applyError(sh, lerp(0.3, 1, q), this.dist); this.kq = { q, why: cedo ? 'Subiu cedo demais' : 'Subiu tarde demais', spin: 0 }; this.aimX = T.x; this.ui.phase('fly'); this.launch(); sfx.body(6);
  },
  finishJog(k) {
    const s = this.ses, g = this.jg, o = g.o, ok = k.goal, c = o.tipo === 'cruza', q = c ? this.kq.q : k.q; if (c || g.motivo) s.kicks++; /* no chute, release() já contou */ k.over = k.under = k.around = false; k.jog = o.tipo; s.seq = ok ? (s.seq || 0) + 1 : 0; s.seco = ok ? 0 : (s.seco || 0) + 1; if (ok) s.goals++; k.big = ok && (k.gaveta || (c && o.marcado) || k.bend > 1.2);
    const r = jogadas.conta(k, { tipo: o.tipo, marcado: o.marcado, seq: s.seq, q, n: s.stage }), vida = ok && s.seq % VOLTA === 0 && s.lives < VIDAS; if (vida) s.lives++; k.pts = r.pts; k.coins = r.coins; s.points += r.pts; s.coins += r.coins; s.log.push(k); sfx.tenso = false; this.fx.setLock(null); if (!g.motivo) this.ui.narra(depois(k, { seq: s.seq, held: this.ball.held }), 450);
    if (ok) { this.world.excite(1); this.impGol(); sfx.cheer(k.big ? 1.15 : 0.95); if (s.seq >= 2) sfx.palmas(2.2); this.naRede(() => vibra.faz('gol')); this.soltaFesta([this.time().a, this.time().b, '#ffffff'], k.big, false); this.world.board({ big: 'GOOOL!', flash: true }); } else { if (k.saved) this.world.excite(0.35); sfx.groan(); }
    const v = `${Math.round(k.kmh)} km/h`; let t, sub;
    if (ok) { t = k.gaveta ? 'Na gaveta!' : c ? (q > 0.95 ? 'Que testada!' : 'De cabeça!') : 'Jogada ensaiada!'; sub = vida ? 'Uma vida voltou!' : c ? `${v}${o.marcado ? ', subiu mais que o marcador' : ''}` : `${v}, ${SHOTS[k.type].name.toLowerCase()}`; }
    else if (g.motivo) [t, sub] = g.motivo; else { t = k.saved ? (this.ball.held ? 'Encaixou' : 'Defendeu') : k.wall ? 'Na zaga' : k.post ? 'Na trave!' : k.y > GOAL.h ? 'Por cima' : 'Para fora'; sub = `${v}. ${q < 0.75 ? this.kq.why : k.saved ? 'O goleiro leu a jogada' : k.wall ? 'O marcador tapou o chute' : 'Faltou ajustar a mira'}`; }
    this.naRede(() => this.ui.splash(t, sub, ok ? 'good' : 'bad', r)); this.advance(k); this.ui.hud(this); this.telaoLater = 2.2; if (r.ev.length) setTimeout(() => this.ui.toasts(r.ev), 1200);
  },
};
