// Como o voo do goleiro aparece. O alcance de verdade (mãos e pés que tocam a bola) continua em keeper.js: aqui o corpo ganha um jeito para cada bola, e a mão que defende vai até ela.
// uma: um braço esticado, o outro abre para trás · troca: mão trocada, o braço de cima passa por sobre a cabeça · chao: rente à grama · cima: tapinha por cima do travessão · duas: bola lenta ou no corpo, com as duas mãos
import { clamp, lerp, smooth } from './util.js';

export function estilo(d, v) {
  const dx = Math.abs(d.tx - d.x0), y = d.ty, sorte = Math.abs(Math.sin(d.tx * 91.7 + y * 47.3));   // varia de um chute para outro, mas é sempre o mesmo para o mesmo voo
  if (v < 17) return 'duas'; if (dx > 1.3 && y > 1.45) return sorte < 0.62 ? 'troca' : 'uma'; if (dx > 1.2) return y < 0.5 ? 'chao' : 'uma'; if (y > 2.05) return 'cima'; return dx > 0.75 && y > 0.6 && sorte < 0.6 ? 'uma' : 'duas';
}
const P = (o, u, a, n, b, z) => ({ x: o.x + u.x * a + n.x * b, y: Math.max(0.09, o.y + u.y * a + n.y * b), z });
const mix = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) });

// Devolve as mãos e os pés para desenhar, o arco do corpo e a munheca de cada mão
export function voo(K, b) {
  const d = K.dive, H = K.hip, e = (d.est ||= estilo(d, b ? Math.hypot(b.v.x, b.v.y, b.v.z) : 24)), g = d.s, q = d.t / d.dur, k = smooth(q * 1.15), u = { x: Math.sin(K.phi), y: Math.cos(K.phi) }, n = { x: -u.y * g, y: u.x * g }, z = K.z;   // u: do quadril para a cabeça; n: para o lado de cima do corpo deitado
  const S = { x: H.x + u.x * 0.5, y: H.y + u.y * 0.5 }, lead = g > 0 ? K.hl : K.hr, trail = g > 0 ? K.hr : K.hl, h0 = g > 0 ? K.h0 : [K.h0[1], K.h0[0]], T = K.toque, dt = T ? K.t - T.t : 0, fim = T ? smooth((dt - 0.16) * 3) : smooth((q - 1.25) * 1.6);
  const pe = Math.abs(K.phi) < 0.6, cedo = e === 'duas' && T ? Math.max(fim, smooth((dt - 0.03) * 7)) : fim, peito = (q) => P(S, u, -0.14, n, q, z + 0.44);   // em pé, depois da bola, as mãos voltam para a frente do peito
  if (e === 'duas') return { est: e, s: g, hl: pe ? mix(K.hl, peito(-0.16 * g), cedo) : { ...K.hl }, hr: pe ? mix(K.hr, peito(0.16 * g), cedo) : { ...K.hr }, fl: { ...K.fl }, fr: { ...K.fr }, arco: 0, m: 0, ...(b?.held ? agarra(K, n, g) : {}) };
  // a mão que defende: segue o alcance de verdade e, no fim, encontra a bola
  let C = { x: lead.x, y: lead.y, z: z + 0.24 }; const A = Math.min(1, q * 1.15);
  if (!T && b && !b.scored && b.v.z < -1) { const tt = (b.p.z - z - 0.4) / -b.v.z; if (tt > -0.02 && tt < 0.22) { const X = b.p.x + b.v.x * tt, Y = b.p.y + b.v.y * tt - 4.9 * tt * Math.abs(tt), l = Math.hypot(X - C.x, Y - C.y); if (l < 0.55) C = mix(C, { x: X, y: Y, z: z + 0.27 }, smooth(1 - tt / 0.2) * smooth((0.55 - l) * 5)); } }
  if (T) { const f = Math.sin(clamp(dt / 0.22) * Math.PI), D = { x: T.x - T.hx + H.x, y: T.y - T.hy + H.y }; C = { x: D.x + (u.x * 0.1 + g * 0.05) * f, y: D.y + u.y * 0.1 * f, z: z + 0.27 - 0.1 * Math.sin(clamp(dt / 0.1) * Math.PI) + 0.12 * f }; }   // cede com a pancada e empurra
  const casa = { uma: P(S, u, -0.22, n, 0.36, z - 0.06), troca: P(S, u, 0.26, n, -0.2, z + 0.3), chao: P(S, u, 0.44, n, 0.16, z + 0.26), cima: P(S, u, -0.12, n, 0.42, z + 0.16) }[e];
  C = mix(C, pe ? peito(-0.17) : P(S, u, 0.5, n, -0.06, z + 0.3), fim); let F = mix(h0[1], casa, k); F = mix(F, pe ? peito(0.17) : P(S, u, 0.2, n, 0.04, z + 0.42), fim); C = mix(h0[e === 'troca' ? 1 : 0], C, T ? 1 : smooth(A)); if (e === 'troca') F = mix(h0[0], mix(casa, P(S, u, 0.2, n, -0.04, z + 0.42), fim), k);
  // pernas: a de baixo estica no impulso, a de cima dobra e abre
  const pb = g > 0 ? K.fl : K.fr, pc = g > 0 ? K.fr : K.fl, kp = smooth(q * 1.5 - 0.25) * (e === 'cima' ? 0 : 1), baixo = mix(pb, P(H, u, -0.86, n, -0.06, z - 0.1), kp), alto = mix(pc, { chao: P(H, u, -0.62, n, 0.26, z - 0.2), troca: P(H, u, -0.52, n, 0.2, z - 0.42) }[e] || P(H, u, -0.58, n, 0.3, z - 0.34), kp * (1 - fim * 0.4));
  if (e === 'cima') { alto.y += 0.24 * k * (1 - fim); alto.z -= 0.22 * k * (1 - fim); }
  const mao = e === 'troca' ? [F, C] : [C, F], v = { est: e, s: g, hl: g > 0 ? mao[0] : mao[1], hr: g > 0 ? mao[1] : mao[0], fl: g > 0 ? baixo : alto, fr: g > 0 ? alto : baixo, arco: k * (1 - fim), m: T ? Math.sin(clamp(dt / 0.16) * Math.PI) : -0.35 * k };
  return b?.held ? { ...v, ...agarra(K, n, g, v, dt) } : v;
}
// bola agarrada: as duas mãos fecham nela
function agarra(K, n, g, v, dt = 1) { const c = { x: (K.hl.x + K.hr.x) / 2, y: Math.max(0.11, (K.hl.y + K.hr.y) / 2), z: (K.hl.z + K.hr.z) / 2 + 0.05 }, w = smooth(dt / 0.12), a = { x: c.x - n.x * 0.1, y: c.y - n.y * 0.1, z: c.z }, o = { x: c.x + n.x * 0.1, y: c.y + n.y * 0.1, z: c.z }, L = g > 0 ? a : o, R = g > 0 ? o : a; return { hl: v ? mix(v.hl, L, w) : L, hr: v ? mix(v.hr, R, w) : R, m: 0 }; }
