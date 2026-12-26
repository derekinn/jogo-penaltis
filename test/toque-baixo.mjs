// Defesa de bola rasteira com o dedo: toca no aro, na bola ou no meio do caminho. node test/toque-baixo.mjs [LxA]
import { open } from './lib.mjs'; const [w, h] = (process.argv[2] || '390x780').split('x').map(Number), T = await open({ w, h, touch: true }), { p } = T;
await p.evaluate(() => { store.s.tut = store.s.tutD = store.s.tutC = 9; store.s.set.replay = 'never'; ui.play({ kind: 'gol' }); }); await T.wait('defAim');
const r = await p.evaluate(async () => {
  game.frame0 = game.frame; game.frame = () => {}; const out = [], DT = 1 / 120, rnd = (a) => (Math.random() + Math.random() + Math.random() - 1.5) * a;
  for (const n of [5, 20]) for (const onde of ['aro', 'bola', 'meio']) for (const v of [21, 26]) for (const x of [0.6, 2, 2.9]) { let d = 0, ex = null; const N = 24;
    for (let i = 0; i < N; i++) {
      const s = game.ses; s.cob = { ...s.cob, n: s.stage, D: null, falta: false, wall: [], ball: { x: 0, z: 11 }, pe: 'R' }; s.lives = 3; s.over = null; game.done = null; game.ev = {}; game.phase = 'defRun'; game.bp = { x: 0, y: 0.11, z: 11 }; game.keeper.reset({ mode: 'pen', ball: { x: 0, z: 11 } }); game.keeper.manual = true; game.wall = []; const L = i % 2 ? 1 : -1; game.sh = { id: 'rasteiro', v: { x: L * x / 11 * v * 1.02, y: -0.4, z: -v }, w: { x: 0, y: 0, z: 0 }, q: 0.9 }; s.cob.D = dureza(n); game.pre = null; game.launch();
      let t = 0, foi = false, res = ''; const save = game.finish; game.finish = (a) => { res ||= a; game.done = a; }; const re = Math.max(0.2, 0.5 + rnd(0.1)) * s.cob.D.slow; while (t < 1.6 && !res) { t += DT; game.ft = t; game.simulate(DT, true); if (!foi && t > re) { const e = game.defGuess(); if (e) { foi = true; const A = game.proj({ x: e.x, y: e.y, z: 0 }), B = game.proj(game.ball.p), k = { aro: 0, bola: 1, meio: 0.5 }[onde], X = A.x + (B.x - A.x) * k + rnd(16), Y = A.y + (B.y - A.y) * k + rnd(16); if (!ex) { const { o, d: dd } = game.ray(X, Y); ex = (o.y - dd.y * o.z / dd.z).toFixed(2); } game.guideDive(X, Y, true); } } } game.finish = save; d += res !== 'goal'; }
    out.push(`fase ${n} ${onde.padEnd(4)} ${v * 3.6 | 0} km/h x ${x}: ${Math.round(d / N * 100)}% (altura lida ${ex} m)`); }
  return out;
}); console.log(r.join('\n'), '\nerros', T.errs.length); await T.b.close();
