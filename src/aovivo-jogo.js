// Andamento da disputa ao vivo em campo. Entra no motor por Object.assign em game.js.
// Na minha cobrança: solto o chute, espero o outro aparelho receber e assisto ao que ele simulou. Na dele: o chute chega, eu defendo com o motor de sempre e mando a cena.
import { aovivo, RELOGIO } from './aovivo.js';
import { R } from './physics.js';
import { store } from './store.js';
import { sfx } from './audio.js';
import { clamp, lerp, smooth } from './util.js';

const agora = () => performance.now() / 1000, c3 = (v) => Math.round(v * 1000) / 1000 || 0, EST = ['duas', 'uma', 'troca', 'chao', 'cima'], PARTES = ['hl', 'hr', 'fl', 'fr'], TAM = 29, PEN = { x: 0, z: 11 };
const CONTA = { hit: 1, x: 1, y: 1, z: 1, speed: 1 }, NOMES = ['post', 'bounce', 'wall', 'net', 'save', 'spill', 'goal', 'out'], FINS = ['goal', 'save', 'post', 'wall', 'out'];

export const jogoAoVivo = {
  get aoVivo() { return this.ses?.kind === 'vivo'; },
  vvN() { const { me, op } = this.ses.so; return me.length + op.length; },
  vvMinha(n = this.vvN()) { return (n % 2 === 0) === this.ses.vv.primeiro; },
  // resultados na ordem das cobranças: os dois aparelhos escrevem a mesma linha
  vvHist() { const s = this.ses; if (s?.kind !== 'vivo') return ''; let h = ''; for (let i = 0, n = this.vvN(); i < n; i++) h += (this.vvMinha(i) ? s.so.me : s.so.op)[i >> 1] ? '1' : '0'; return h; },
  vvComeca(s) { Object.assign(s, { so: { me: [], op: [] }, rival: s.vv.visual, gk: '@' + s.vv.a, level: 1, nivDef: 3, tiros: {}, passou: {} }); this.rivais = { [s.gk]: s.rival }; s.team = this.time(s.rival); this.okId = null; },
  vvZera(minha) { this.vv = { n: this.vvN(), q: [], e: [], i: 0, ack: 0, env: 0, adi: 0, ult: -1, foi: 0, k0: null }; if (minha) this.ses.tempo = RELOGIO; },

  // ───── minha cobrança ─────
  vvSolta() { const h = this.sh, a = this.vv; a.meu = { e: 'chute', n: a.n, id: h.id, v: h.v, w: h.w, kn: h.kn, qu: h.q, pe: this.pe }; a.env = agora(); aovivo.manda(a.meu); },
  // o batedor só corre depois que o chute chegou lá, com uma folga para a cena vir na frente
  vvSegura() { const a = this.vv, t = agora(); if (a.ack) return t - a.ack < 0.22; if (t - a.env > 0.8) { a.env = t; aovivo.manda(a.meu); } return true; },
  vvTempo() { const s = this.ses, n = this.vvN(); s.so.me.push(false); s.over = null; aovivo.manda({ e: 'passou', n }); this.ui.splash('Acabou o tempo', 'Esta cobrança foi perdida', 'bad'); sfx.groan(); },
  // passa a cena que veio do goleiro. Se a rede engasga, a imagem espera em vez de inventar
  vvToca(dt) {
    const a = this.vv, F = a.q, K = this.keeper, b = this.ball; if (!F.length) return; a.k0 ??= K.hip.x; const t = Math.max(this.ft, Math.min(this.ft + dt, F[F.length - 1][0])); this.kt += t - this.ft; this.ft = t;
    while (a.i < F.length - 2 && F[a.i + 1][0] <= t) a.i++; const A = F[a.i], B = F[a.i + 1] || A, k = B === A ? 0 : clamp((t - A[0]) / (B[0] - A[0] || 1)), v = (i) => lerp(A[i], B[i], k), off = (a.k0 - F[0][9]) * (1 - smooth(t / 0.2)), pt = (i) => ({ x: v(i) + off, y: v(i + 1), z: v(i + 2) });
    b.p.x = v(1); b.p.y = v(2); b.p.z = v(3); b.maxY = Math.max(b.maxY, b.p.y); b.scored = A[8] === 1 || A[8] === 3; b.held = A[8] >= 2; this.bq.set(v(4), v(5), v(6), v(7)).normalize();
    K.hip = { ...pt(9) }; K.phi = v(12); const P = {}; PARTES.forEach((n, j) => { P[n] = pt(13 + j * 3); }); Object.assign(K, P); const m = A[25]; K.state = m < 0 ? 'ready' : 'dive'; if (m < 0) { K.dive = null; K.vi = null; } else { K.dive = { t: m }; const e = A[26]; K.vi = { ...P, est: EST[Math.abs(e) - 1] || 'duas', s: e < 0 ? -1 : 1, arco: v(27), m: v(28) }; }
    if (!this.done && b.p.z > -0.1) this.path.push([b.p.x, b.p.y, b.p.z]);
    while (a.e.length && a.e[0][0] <= t + 0.002) { const [, n, d] = a.e.shift(); if (n === 'fim') { if (!this.done) this.finish(d); } else this.event(n, d); }
  },

  // ───── cobrança dele ─────
  vvDefAim() {
    const s = this.ses, a = this.vv, n = a.n; if (s.passou[n]) { s.so.op.push(false); this.ui.splash(`${s.vv.nome} perdeu a vez`, 'Demorou demais para bater', 'good'); this.go('sim'); this.simT = 1.6; this.ui.hud(this); this.telao(); return; }
    const x = s.tiros[n]; if (!x || this.ui.busy || this.t < 0.5) return; delete s.tiros[n]; aovivo.manda({ e: 'vi', n }); if (x.pe !== this.opPe) { this.opPe = x.pe; this.opp.reset(this.bp, x.pe, this.aimYaw()); } this.fire(x.sh, 0); sfx.whistle(1);
  },
  vvEvento(e, d) { if (this.defTurn && this.vv) this.vv.e.push([c3(this.ft), e, typeof d === 'string' ? d : { ...Object.fromEntries(Object.entries(d || {}).filter(([k, v]) => CONTA[k] && Number.isFinite(v)).map(([k, v]) => [k, c3(v)])), ...(d?.bar && { bar: true }) }]); },
  // chamado a cada quadro da defesa: guarda a cena e manda em pacotes
  vvGrava() {
    const a = this.vv, r = this.rec[this.rec.length - 1], t = agora(); if (this.phase === 'defRun' || !a) return;
    if (r && r.t >= 0 && r.t - a.ult > 0.011) { const k = r.k, q = r.q; a.ult = r.t; a.q.push([r.t, r.b.x, r.b.y, r.b.z, q.x, q.y, q.z, q.w, (r.s ? 1 : 0) + (this.ball.held ? 2 : 0), k.hip.x, k.hip.y, k.hip.z, k.phi, ...PARTES.flatMap((n) => [k[n].x, k[n].y, k[n].z]), k.dive && k.state === 'dive' ? k.dive.t : -1, (EST.indexOf(k.est) + 1) * (k.s || 1), k.arco || 0, k.m || 0].map(c3)); }
    if (t - a.foi > 0.09) this.vvDespacha();
  },
  vvDespacha() { const a = this.vv; if (!a || !this.defTurn || (!a.q.length && !a.e.length)) return; if (aovivo.manda({ e: 'q', n: a.n, f: a.q, x: a.e })) { a.q = []; a.e = []; a.foi = agora(); } else if (a.q.length > 700) a.q.splice(0, 200); },

  // ───── o que chega ─────
  vvChega(m) {
    const s = this.ses, a = this.vv; if (!this.aoVivo || !a || s.over) return; const n = m.n | 0;
    if (m.e === 'chute') { const x = aovivo.chute(m); if (!x || this.vvMinha(x.n)) return; if (x.n < this.vvN() || (x.n === a.n && this.defTurn && this.phase !== 'defAim')) aovivo.manda({ e: 'vi', n: x.n }); else if (x.n < 200) s.tiros[x.n] ||= x; }   // só confirma quando a bola vai mesmo rolar aqui: até lá, o batedor espera parado
    if (m.e === 'vi' && n === a.n && !a.ack) a.ack = agora();
    if (m.e === 'passou' && !this.vvMinha(n) && n >= this.vvN() && n < 200) s.passou[n] = 1;
    if (m.e === 'q' && n === a.n && this.vvMinha(n)) {
      a.ack ||= agora(); let u = a.q.length ? a.q[a.q.length - 1][0] : -1; for (const f of Array.isArray(m.f) ? m.f.slice(0, 400) : []) if (Array.isArray(f) && f.length === TAM && f.every((v) => Number.isFinite(v) && Math.abs(v) < 200) && f[0] > u && a.q.length < 3000) { a.q.push(f); u = f[0]; }
      for (const x of Array.isArray(m.x) ? m.x.slice(0, 40) : []) if (Array.isArray(x) && Number.isFinite(x[0])) { if (x[1] === 'fim' ? FINS.includes(x[2]) : NOMES.includes(x[1]) && x[2] && typeof x[2] === 'object') a.e.push([x[0], x[1], x[1] === 'fim' ? x[2] : { hit: 1, x: 0, y: 0, z: 0, speed: 10, ...Object.fromEntries(Object.entries(x[2]).filter(([k, v]) => (CONTA[k] && Number.isFinite(v)) || (k === 'bar' && v === true))) }]); }
    }
  },
  // o placar do outro está adiantado e nada mais vai chegar: alguma mensagem se perdeu na queda. Acerta e segue
  vvConfere(h) {
    const a = this.vv; if (!this.aoVivo || !a || this.ses.over || this.phase === 'over') return; const eu = this.vvHist(), tem = a.q.length && this.vvMinha(a.n) && a.q[a.q.length - 1][0] > this.ft + 0.02;
    if (h.length <= eu.length || !h.startsWith(eu) || tem) { a.adi = 0; return; } a.adi ||= agora(); if (agora() - a.adi < 4) return; a.adi = 0;
    let gol = false; for (let i = eu.length; i < h.length; i++) { gol = h[i] === '1'; (this.vvMinha(i) ? this.ses.so.me : this.ses.so.op).push(gol); } this.cancel(); this.done = null; this.scale = 1; this.slow = 0; this.ui.splash(gol ? 'Gol' : 'Não entrou', 'A conexão falhou no meio do lance', 'bad'); this.go('sim'); this.simT = 1.4; this.ui.hud(this); this.telao();
  },
  // terminou sem todas as cobranças: 'ele' saiu, 'eu' fiquei fora ou caiu a 'rede'
  vvWO(quem) { const s = this.ses; if (!this.aoVivo || s.over || this.phase === 'over') return; s.wo = quem; s.over = quem === 'ele' ? 'win' : quem === 'eu' ? 'lose' : 'caiu'; this.cancel(); this.scale = 1; this.slow = 0; this.done = null; this.defTurn = false; this.bp = { x: PEN.x, y: R, z: PEN.z }; this.me.reset(this.bp, this.pe, this.aimYaw()); this.warnOff(); this.fx.setLock(null); this.setWall([]); this.aimCam(true); this.ui.vvSolto(); this.end(); },
  // vale para a estatística e para a bola "Olho no olho". Vitória por abandono logo no começo não conta
  vvConta(over) { const s = this.ses, v = (store.s.vivo ||= { n: 0, v: 0, d: 0 }); if (s.contou || over === 'caiu') return; s.contou = true; if (over === 'win' && s.wo && this.vvN() < 4) return; v.n++; over === 'win' ? v.v++ : v.d++; store.save(); },
  vvSai() { const s = this.ses; if (s && !s.over && this.vvN()) this.vvConta('lose'); aovivo.sai(); },
};
