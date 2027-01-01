// Companheiros na comemoração: depois do gol que merece festa, eles vêm correndo de trás e abraçam quem marcou.
// São os mesmos três das jogadas de falta (jgPar). A câmera olha de frente para o batedor, então o gol e a arquibancada do fundo ficam fora da imagem, e cabem mais bonecos na conta.
// Entra no Game por Object.assign em game.js.
import { MOODS, runPose } from './human.js';
import { clamp, lerp, smooth } from './util.js';
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), VEL = 5.6;
// lugar de cada um em volta de quem marcou, no espaço dele: [para o lado esquerdo, para a frente], giro, atraso e de onde vem
const LUGAR = [{ r: 0.5, f: 0.03, g: -0.4, at: 0, v: [0.16, -1] }, { r: -0.5, f: 0.05, g: 0.4, at: 0.14, v: [-0.2, -1] }, { r: -0.14, f: -0.34, g: 0, at: 0.34, v: [0.05, -1] }];
// quando a comemoração deixa abraçar: em pé, parado e sem girar, pelo tempo que o abraço dura. Peixinho, flexão e meditação nunca deixam, e aí a turma festeja em volta
const QUANDO = {};
export const abracaEm = (id) => {
  if (id in QUANDO) return QUANDO[id]; const em = (t) => { const m = MOODS[id](t, t); return [m.f || 0, m.y || 0, (m.flip || 0) % (Math.PI * 2), (m.roll || 0) % (Math.PI * 2), m.spin || 0, m.lado || 0, m.p.hy ?? 0.95]; };
  for (let t = 1.1; t < 2.7; t += 0.1) { let bom = true, a = em(t); for (let q = t + 0.1; q < t + 1.3 && bom; q += 0.1) { const b = em(q); bom = Math.abs(b[0] - a[0]) < 0.06 && b[1] < 0.03 && Math.abs(b[2]) < 0.05 && Math.abs(b[3]) < 0.05 && Math.abs(b[4] - a[4]) < 0.06 && Math.abs(b[5] - a[5]) < 0.05 && b[6] > 0.84; a = b; } if (bom) return (QUANDO[id] = t); }
  return (QUANDO[id] = null);
};
const pulo = (t) => Math.abs(Math.sin(t * 5.4));
// pernas que dobram ao tocar o chão
const perna = (j) => { const d = 1 - j; return { hy: 0.93 - d * 0.03, thighL: [-0.12 - d * 0.3, 0, 0.09], thighR: [-0.12 - d * 0.3, 0, -0.09], shinL: [0.24 + d * 0.5, 0, 0], shinR: [0.24 + d * 0.5, 0, 0], footL: [0.35 * j, 0, 0], footR: [0.35 * j, 0, 0] }; };
const GRITO = [0.8, 0.75, -0.1, 0.35];

export const abraco = {
  // só o gol meu que já tinha a festa inteira. Ao vivo os dois aparelhos contam juntos, e nas jogadas de falta a turma já está em campo
  abVale() { const s = this.ses; return !!s && !this.aoVivo && !this.jg && !this.fest && s.kind !== 'dois' && s.est == null && s.aula == null && !s.demo && !this.soGol; },
  abQuantos() { return this.tier === 'high' && this.pr > 0.7 ? 3 : 2; },
  // monta um por vez enquanto a pessoa mira, para nada travar na hora do gol
  abPrepara(dt) { if (this.g || this.t < 0.4 || !this.abVale() || (this.abEspera = (this.abEspera || 0) - dt) > 0) return; this.abEspera = 0.3; const n = this.abQuantos(); for (let i = 0; i < n; i++) if (!this.par?.[i] || this.parK !== JSON.stringify(this.myKit())) { const k = this.jgPar(i); k.group.visible = false; return; } },
  abComeca() { this.ab = null; if (!this.abVale() || !this.me.group.visible) return; const n = this.abQuantos(); this.ab = { k: Array.from({ length: n }, (_, i) => this.jgPar(i)), w: 0, yaw: null }; },
  abFim() { if (!this.ab) return; this.ab.k.forEach((k) => { k.group.visible = false; }); this.ab = null; },
  // a hora do abraço: a comemoração escolhida no botão dura mais antes de ser interrompida
  abHora(id) { const q = abracaEm(id); return [Math.max(q || 1.3, this.festaId ? 2.3 : 1.35), q != null]; },
  // roda depois de o batedor já estar na pose da comemoração dele
  abAnda() {
    const A = this.ab, M = this.mood; if (!A || !M || !MOODS[M.id]) return; const [hora, pode] = this.abHora(M.id), t = M.t, me = this.me, h = me.h, g = me.group, sc = h.scale, w = pode ? smooth((t - hora) / 0.32) : 0; A.w = w; A.abre = pode ? w : 1.6 * smooth((t - hora + 0.5) / 0.6);   // a câmera abre para caber a turma
    const fim = MOODS[M.id](hora, this.clock), ja = MOODS[M.id](t, this.clock), yaw = g.rotation.y + (t < hora ? (fim.spin || 0) - (ja.spin || 0) + (fim.turn || 0) * (1 - smooth(t * 2)) : 0), c = Math.cos(yaw), s = Math.sin(yaw), x = g.position.x, z = g.position.z, at = (r, f, y) => V(x + c * r + s * f, y, z - s * r + c * f), T = Math.max(0, t - hora), j = pulo(T) * w;
    if (w > 0) { // quem marcou larga a comemoração e passa os braços por trás dos dois
      const antes = w < 1 && h.guarda(), y0 = g.position.y, y = lerp(y0, j * 0.13, w); g.position.y = y; g.updateMatrixWorld(true); const u = pulo(T);
      h.set({ ...perna(u), cara: GRITO, punho: 0.25, spine: [0.02, 0, 0.03 * Math.sin(T * 5.4)], chest: [-0.06, 0, 0], head: [-0.16, 0.12 * Math.sin(T * 2.7), 0], armL: [0, 0, 1.2], armR: [0, 0, -1.2], foreL: [-0.3, 0, 0], foreR: [-0.3, 0, 0] });
      for (const [l, k] of [['L', 1], ['R', -1]]) h.ik('arm', l, at(k * 0.6, -0.1, y + 1.44 * sc), at(k * 0.5, -0.9, y + 1.5 * sc)); if (antes) h.mistura(antes, w);
    }
    A.k.forEach((k, i) => {
      const L = LUGAR[i], hk = k.h, longe = pode ? 1 : 1.6, r = L.r * longe, f = pode ? L.f : L.f - 0.35 - (i > 1 ? 0.5 : 0), chega = hora + L.at, falta = Math.max(0, chega - t), d = Math.min(8.5, VEL * falta * falta / (falta + 0.22)), nv = Math.hypot(...L.v), a = at(r + L.v[0] / nv * d, f + L.v[1] / nv * d, 0), anda = d > 0.02 && d < 8.5, q = Math.max(0, t - chega), ww = smooth(q / 0.25), jj = pulo(T - i * 0.07), jy = d >= 8.5 ? pulo(t + i) * 0.16 : ww * jj * (i > 1 ? 0.3 : 0.13);
      k.group.visible = true; k.cab = null; k.flip = k.roll = 0; hk.root.position.set(0, 0, 0); hk.root.rotation.set(0, 0, 0); const vira = pode ? L.g : Math.atan2(-r, -f); k.group.position.set(a.x, jy, a.z); k.group.rotation.set(0, yaw + lerp(-L.v[0] * 0.9, vira, smooth(1 - d / 1.4)), 0); k.group.updateMatrixWorld(true); const ks = hk.scale;
      if (d >= 8.5) return hk.set({ ...perna(jy / 0.16), cara: GRITO, punho: 0.9, chest: [-0.1, 0, 0], head: [-0.2, 0, 0], armL: [-0.3, 0, 2.5], armR: [-0.3, 0, -2.5], foreL: [-0.3, 0, 0], foreR: [-0.3, 0, 0] });
      const corre = anda ? { ...runPose(d * 2.1 + i * 2, clamp(d * 1.6)), cara: GRITO } : null, aberto = smooth(1 - d / 2.2);   // chega de braços abertos
      if (corre && ww <= 0) { const p = { ...corre, punho: 0.2 }; for (const [l, m] of [['L', 1], ['R', -1]]) { p['arm' + l] = corre['arm' + l].map((v, e) => lerp(v, [-0.9, 0, 0.75 * m][e], aberto)); p['fore' + l] = corre['fore' + l].map((v, e) => lerp(v, [-0.35, 0, 0][e], aberto)); } return hk.set(p); }
      const p = { ...perna(jj), cara: GRITO, punho: 0.2, chest: [-0.02, 0, 0], head: [-0.12, 0, 0], armL: [-0.9, 0, 0.75], armR: [-0.9, 0, -0.75], foreL: [-0.35, 0, 0], foreR: [-0.35, 0, 0] };
      if (!pode) { const b = Math.sin(q * 8 + i); Object.assign(p, { punho: 0.9, armL: [-0.4, 0, 2.3 + b * 0.25], armR: [-0.4, 0, -2.3 - b * 0.25], foreL: [-0.5 - b * 0.25, 0, 0], foreR: [-0.5 - b * 0.25, 0, 0] }); return hk.set(p); }
      const dentro = i ? 'L' : 'R', fora = i ? 'R' : 'L', m = i ? 1 : -1, yk = jy;
      if (i < 2) { Object.assign(p, { spine: [0.1, 0, 0.05 * m], head: [-0.06, 0.34 * m, 0.1 * m] }); p['arm' + fora] = [-0.5, 0, -m * (2.35 + 0.25 * Math.sin(q * 8))]; p['fore' + fora] = [-0.55, 0, 0]; p['arm' + dentro] = [0.55, 0, m * 1.15]; /* o braço de dentro já vem por trás, para não atravessar o peito de quem marcou */ }
      hk.set(p); const P = g.position.y;
      if (i < 2) hk.ik('arm', dentro, at(-Math.sign(L.r) * 0.12, -0.15, P + 1.36 * sc), at(L.r * 0.5, -0.9, P + 1.3), ww); else for (const [l, e] of [['L', 1], ['R', -1]]) hk.ik('arm', l, at(e * 0.2, -0.02, P + 1.47 * sc), at(e * 0.75, -0.3, yk + 1.3 * ks), ww);
    });
  },
};
