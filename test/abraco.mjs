// Companheiros na comemoração. abraco.mjs regras | abraco.mjs fotos <prefixo> <comemorações,...> <segundos,...> [LxA]
import { open } from './lib.mjs'; const [, , Q = 'regras', pre = 'ab', ids = 'bracos', ts = '0.6,1.2,1.7,2.4', tam = '393x852'] = process.argv, [w, h] = tam.split('x').map(Number); let ruim = 0; const ok = (n, v, x = '') => { if (!v) ruim++; console.log(v ? 'ok   ' : 'FALHA', n, v ? '' : JSON.stringify(x)); };
const T = await open({ w, h, touch: w < 900, quality: process.env.Q || 'high' }), { p } = T;
await p.evaluate(() => { store.s.tut = 9; store.s.tutD = 9; store.s.set.replay = 'never'; store.s.equip.clube = 'fla'; game.dress(); ui.sel.level = 1; ui.playPen(); }); await T.wait('aim');
// o relógio passa para a mão do teste: gol pronto, e só desenha quando pedem foto
await p.evaluate(() => {
  const f = game.frame.bind(game), D = game.pinta.bind(game); game.frame = () => {}; game.pinta = () => {}; window.anda = (s) => { for (let i = 0; i < Math.round(s * 60); i++) f(1 / 60); }; window.foto = () => { D(); };
  window.gol = (id, k = {}, x = {}) => { game.abFim(); game.setup(); ui.busy = false; game.intro = 0; anda(3); store.s.equip.celeb = id; (store.s.owned.celeb ||= []).push(id); Object.assign(game.ses, { goals: 3, mom: '' }, x); game.grande = false; game.defTurn = false; game.done = 'goal'; game.k = { goal: true, big: true, x: 1, y: 1, kmh: 80, type: 'colocado', corner: 0, pts: 1, ...k }; game.ball.p = { x: 1, y: 0.11, z: -1.5 }; game.ball.v = { x: 0, y: 0, z: 0 }; game.ball.scored = true; game.rec = []; game.aimP ||= { p: game.cam.position.clone(), f: 40 }; game.kt = 1.3; game.phase = 'fly'; game.endT = 9; game.kmood = null; anda(1 / 60); };
});
if (Q === 'fotos') { for (const id of ids.split(',')) { await p.evaluate((id) => gol(id), id); let a = 1 / 60; for (const t of ts.split(',').map(Number)) { await p.evaluate((s) => { anda(s); foto(); }, t - a); a = t; await T.shot(`${pre}_${id}_${t}`); } } }
else {
  const r = await p.evaluate(() => {
    const o = { maus: [], tab: {} }; const todas = store.catalogo().celeb.map((i) => i.id);
    for (const id of todas) { gol(id); const A = game.ab; if (!A) { o.maus.push(id + ' sem turma'); continue; } o.n = A.k.length; let max = 0, ant = null; for (let t = 0; t < 2.9; t += 0.1) { anda(0.1); if (game.phase !== 'result') { o.maus.push(id + ' acabou cedo ' + t.toFixed(1)); break; } for (const k of [game.me, ...A.k]) { const e = k.group.position; if (!Number.isFinite(e.x + e.y + e.z) || k.h.list.some((b) => !Number.isFinite(b.quaternion.x + b.position.y))) o.maus.push(id + ' nan'); } const q = A.k[0].group.position; if (ant) max = Math.max(max, Math.hypot(q.x - ant.x, q.z - ant.z)); ant = { x: q.x, z: q.z }; } const m = game.me.group.position, perto = A.k.map((k) => Math.hypot(k.group.position.x - m.x, k.group.position.z - m.z)); o.tab[id] = [+A.w.toFixed(2), +Math.max(...perto).toFixed(2), +(max * 10).toFixed(1)]; }
    gol('bracos', { big: false }); o.comum = !!game.ab; gol('bracos', { big: false }, { goals: 1 }); o.primeiro = !!game.ab; anda(1.5); game.setup(); o.some = !game.ab && game.par.every((k) => !k.group.visible);
    gol('bracos'); anda(1); game.startReplay(true); o.replay = !game.ab && game.par.every((k) => !k.group.visible); game.endReplay(); game.quit(); o.menu = !game.ab && game.par.every((k) => !k.group.visible); return o;
  });
  console.log('     ', JSON.stringify(r.tab)); ok('todas as comemorações, sem quebrar', !r.maus.length, r.maus); ok('três companheiros no Alto', r.n === 3, r.n); ok('todo mundo chega perto', Object.values(r.tab).every((v) => v[1] < 1.6), r.tab); ok('ninguém se teleporta', Object.values(r.tab).every((v) => v[2] < 11), r.tab); ok('a maioria abraça', Object.values(r.tab).filter((v) => v[0] === 1).length > 15, r.tab);
  ok('gol comum: sem turma', !r.comum); ok('primeiro gol: com turma', r.primeiro); ok('somem na próxima cobrança', r.some); ok('fora do replay', r.replay); ok('fora do menu', r.menu);
}
ok('sem erros', !T.errs.length, T.errs); console.log(ruim ? ruim + ' falhas' : 'tudo certo'); await T.b.close(); process.exit(ruim ? 1 : 0);
