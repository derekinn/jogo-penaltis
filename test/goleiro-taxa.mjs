// Dificuldade do modo goleiro: partidas inteiras com gente rápida, comum e lenta. node test/goleiro-taxa.mjs [partidas]
import { build } from 'esbuild'; import { mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const o = await build({ stdin: { contents: "export * from './src/goleiro.js'; export * from './src/physics.js'; export * from './src/keeper.js';", resolveDir: process.cwd() }, bundle: true, format: 'esm', write: false }), f = join(mkdtempSync(join(tmpdir(), 'gk-')), 'm.mjs'); writeFileSync(f, o.outputFiles[0].text); globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.location = { origin: '', protocol: '', hash: '' }; globalThis.window = globalThis;
const { cobranca, chute, makeBall, step, Keeper, arrival, R, DT, VIDAS, VOLTA } = await import(f), N = +(process.argv[2] || 40), G = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random()), cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// react: segundos de verdade entre ver o aro e tocar; aim: erro do dedo em metros
function defende(c, att, react, aim) {
  const D = c.D, p0 = { x: c.ball.x, y: R, z: c.ball.z }, s = chute(c, p0, c.wall), b = makeBall(p0), K = new Keeper(att, 1); b.v = { ...s.v }; b.w = { ...s.w }; b.kn = s.kn; K.reset({ mode: 'pen', ball: { x: 0, z: 11 } }); K.manual = true; K.kick(0, false);
  let r = '', t = 0, foi = false, viu = 0; const lado = [Math.sin(s.v.x * 90), Math.cos(s.v.y * 70)], W = { wall: c.wall, keeper: K, emit: (e) => { if (!r && (e === 'goal' || e === 'out')) r = e; } }, reage = Math.max(0.2, react + G() * 0.08) * D.slow;
  while (t < 3 && !r && !b.held) {
    t += DT * 2; for (const m of c.wall) { const j = t - m.delay; m.y = j > 0 ? Math.max(0, 3.05 * j - 4.9 * j * j) : 0; } K.update(DT * 2, b); step(b, DT, W); step(b, DT, W); const e = arrival(b); if (!viu && t > D.see && e) viu = t;
    if (!foi && viu && t > Math.max(viu + reage, c.falta ? 0.45 * (p0.z / 20) : 0) && e) { foi = true; const u = cl(e.tt / 0.5); K.diveTo(e.x + lado[0] * D.noise * u + G() * aim, Math.max(0.12, e.y + lado[1] * D.noise * u + G() * aim), b, D); }
    if (b.touchT && (b.v.z > 0.3 || t - b.touchT > 0.8)) break;
  } return r !== 'goal';
}
const bom = { reflex: 58, reach: 62, pos: 62 };
for (const [nome, re, a] of [['rápida', 0.36, 0.2], ['comum', 0.52, 0.3], ['lenta', 0.72, 0.4]]) {
  const T = [], F = {}; for (let i = 0; i < N; i++) { let v = VIDAS, n = 1, q = 0, sq = 0, tipo; while (v > 0 && q < 90) { const c = cobranca(n, tipo), ok = defende(c, bom, re, a), k = Math.min(41, Math.floor((n - 1) / 8) * 8 + 1); tipo = c.tipo; (F[k] ||= [0, 0])[1]++; if (c.falta) (F.falta ||= [0, 0])[1]++; if (ok) { F[k][0]++; if (c.falta) F.falta[0]++; q++; n++; if (++sq % VOLTA === 0 && v < VIDAS) v++; } else { v--; sq = 0; } } T.push(q); }
  T.sort((x, y) => x - y); console.log(`pessoa ${nome.padEnd(7)} defesas: ${T[N * 0.1 | 0]} / ${T[N >> 1]} / ${T[N * 0.9 | 0]} (10%, meio, 90%)  por fase ${Object.entries(F).map(([k, [x, y]]) => `${k}:${Math.round(x / y * 100)}%`).join(' ')}`);
}
