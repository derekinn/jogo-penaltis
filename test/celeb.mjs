// escolhe a comemoração na loja, faz um gol e fotografa: celeb.mjs <id> [WxH]
import { open } from './lib.mjs'; const [id, wh = '393x704'] = process.argv.slice(2), [w, h] = wh.split('x').map(Number);
const T = await open({ w, h, quality: 'low', touch: w < 700 }), { p, wait } = T;
await T.click('#nav button:has-text("Vestiário")'); await T.click('[data-v=festa]'); await p.waitForTimeout(500);
const b = p.locator(`[data-c="celeb"][data-v="${id}"]`).first(), n = await b.count();
if (n) { await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(2200); await p.screenshot({ path: `shots/cel_loja_${w}.png` }); }
console.log('botão', n, 'equipado', await p.evaluate(() => store.s.equip.celeb));
await p.evaluate(() => { store.s.tut = 5; store.s.set.replay = 'never'; ui.playPen(); }); await wait('aim', 30000);
for (let i = 0; i < 4; i++) { await T.drag((w < h ? 2.7 : 3.1) * (i % 2 ? -1 : 1), w < h ? 1.7 : 2.1); await p.waitForFunction(() => game.k, null, { timeout: 20000 }); const r = await p.evaluate(() => game.done || new Promise((ok) => { const q = setInterval(() => { if (game.phase === 'result') { clearInterval(q); ok(game.done); } }, 50); })); if (await p.evaluate(() => game.k?.goal)) { await p.waitForFunction(() => game.mood?.t > 1.3 && game.phase === 'result', null, { timeout: 15000 }); await p.screenshot({ path: `shots/cel_gol_${w}.png` }); console.log('gol', await p.evaluate(() => game.mood.id)); break; } console.log(r, await p.evaluate(() => game.phase)); await wait('aim', 30000); }
console.log('erros', T.errs.length); await T.b.close();
