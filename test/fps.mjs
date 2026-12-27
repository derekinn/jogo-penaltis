// Peso do desenho no celular e a nitidez que se ajusta sozinha. node test/fps.mjs
import { open } from './lib.mjs'; const T = await open({ w: 393, h: 852, quality: 'med', touch: true }), { p } = T; let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok   ' : 'FALHA', n, c ? '' : x); };
await p.evaluate(() => { store.s.tut = 9; ui.play({ kind: 'serie', team: { name: 'Serra Alta', pat: 'stripes', a: '#0f7a4a', b: '#ffffff' } }); }); await T.wait('aim');
const peso = await p.evaluate(() => { game.adapt = () => {}; const i = game.r.info; i.autoReset = false; i.reset(); game.frame(1 / 60); i.autoReset = true; return [i.render.calls, i.render.triangles]; }); console.log('chamadas e triângulos por quadro', peso); ok('leve o bastante para o celular', peso[0] < 110 && peso[1] < 760000, peso);
// aparelhos de mentira: quanto cada quadro demora conforme a nitidez
const r = await p.evaluate(() => {
  delete game.adapt; store.s.set.quality = 'auto'; const rs = game.resize.bind(game), out = {}; let n = 0; game.resize = () => { n++; };
  const roda = (nome, custo, seg) => { game.setTier('med'); game.fps = { n: 0, t: 0 }; game.pr = 1; game.next = null; n = 0; let t = 0; while (t < seg) { const c = Math.max(1 / 60, Math.ceil(custo(game.pr, t) * 60 - 0.01) / 60); game.adapt(c); if (game.next) { game.tier = game.next; game.next = null; game.pr = 1; } t += c; } out[nome] = { pr: +game.pr.toFixed(2), tier: game.tier, mudou: n, fps: Math.round(1 / Math.max(1 / 60, custo(game.pr, t))) }; };
  roda('folgado', () => 0.009, 60); roda('no limite', (q) => 0.0125 + 0.009 * (q * q - 0.45), 60); roda('pouca energia', () => 1 / 30, 60); roda('esquenta', (q, t) => (t > 30 && t < 45 ? 0.022 : 0.012) * q * q, 180);
  game.resize = rs; game.setTier('med'); game.frame(1 / 60); const c = game.comp, pg = game.r.info.programs.length; game.pr = 0.8; game.resize(); game.frame(1 / 60); out.mesmo = c === game.comp && pg === game.r.info.programs.length; return out;
});
console.log(JSON.stringify(r)); ok('com folga não mexe em nada', r.folgado.pr === 1 && r.folgado.tier === 'med' && !r.folgado.mudou, r.folgado); ok('no limite, baixa um pouco e fica em 60', r['no limite'].fps >= 58 && r['no limite'].pr > 0.6 && r['no limite'].tier === 'med' && r['no limite'].mudou < 12, r['no limite']);
ok('preso em 30 pelo aparelho: devolve a nitidez', r['pouca energia'].pr === 1 && r['pouca energia'].tier === 'med', r['pouca energia']); ok('esfriou: a nitidez volta', r.esquenta.pr > 0.9 && r.esquenta.tier === 'med', r.esquenta); ok('mudar a nitidez não recompila nada', r.mesmo);
ok('sem erros', !T.errs.length, T.errs); console.log(bad ? `${bad} RUIM` : 'tudo certo'); await T.b.close(); process.exit(bad ? 1 : 0);
