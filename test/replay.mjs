// O replay não pode sobrar para a cobrança seguinte: uma vez por lance, e a cena nova começa limpa. Tempo de verdade, com a troca de cena de verdade. node test/replay.mjs [pula|inteiro|gol]
import { open } from './lib.mjs'; const modo = process.argv[2] || 'pula'; let ruim = 0; const ok = (n, c, x = '') => { if (!c) ruim++; console.log(c ? 'ok   ' : 'FALHA', n, c ? '' : JSON.stringify(x)); };
const T = await open({ w: 393, h: 852, touch: true }), { p } = T;
await p.evaluate(() => { store.s.tut = store.s.tutD = 9; store.s.tutC = 1; nuvem.ligada = false; game.r.render = () => {}; store.s.set.replay = 'always'; window.L = []; window.V = 0; for (const m of ['startReplay', 'setup']) { const f = game[m]; game[m] = function (...a) { const sujo = m === 'setup' && !!this.rep; const r = f.apply(this, a); if (window.valendo) { L.push({ m, sujo, def: m === 'startReplay' && !!this.rep?.def }); } return r; }; } ui.sel.level = 0; ui.playPen(); });
await p.waitForFunction(() => game.phase === 'aim' && !ui.busy);
await p.evaluate((modo) => { const gol = modo === 'gol', poe = () => { window.valendo = false; game.ses.over = null; game.ses.so = { me: gol ? [] : [true], op: [] }; game.setup(); window.valendo = true; }; poe();
  setInterval(() => { const g = game; if (ui.busy) return; if (g.phase === 'defFly' && g.keeper.state === 'ready') { const e = g.defGuess(); if (e) { const c = g.proj({ x: e.x, y: e.y, z: 0 }); g.down(c.x, c.y, 1); } }
    if (modo !== 'inteiro' && g.phase === 'replay' && g.rep?.t > 0.05) g.endReplay();
    if (gol && g.phase === 'aim') { if (g.intro > 0) return g.down(1, 1, 1); g.fire({ ...g.sh, id: 'colocado', v: { x: 5.4, y: 5.2, z: -21 }, w: { x: 0, y: 0, z: 0 }, q: 1, target: { x: 1, y: 1.2 } }, 0); } if (gol ? g.phase === 'defAim' : g.phase === 'aim') { V++; poe(); } }, 8); }, modo);
await p.waitForFunction((n) => V >= n && L.filter((x) => x.m === 'startReplay').length >= 2, modo === 'inteiro' ? 2 : 3, { timeout: 80000 }).catch(() => {});
const r = await p.evaluate(() => ({ V, L, fase: game.phase })), R = r.L.filter((x) => x.m === 'startReplay').length, S = r.L.filter((x) => x.m === 'setup').length;
ok('passou por vários lances com replay', r.V >= 2 && R >= 2, r); ok('no máximo um replay por lance', R <= r.V + 1, [R, r.V]); ok('a cena é montada uma vez só', S <= r.V + 1, [S, r.V]); ok('nenhum replay sobra para a cobrança seguinte', !r.L.some((x) => x.sujo), r.L);
ok('sem erros', !T.errs.length, T.errs[0]); console.log(ruim ? ruim + ' falhas' : 'tudo certo'); await T.b.close(); process.exit(ruim ? 1 : 0);
