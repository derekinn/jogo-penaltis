// escolhe a comemoração na loja, faz um gol e fotografa: celeb.mjs <id> [WxH]
import { open } from './lib.mjs'; const [id, wh = '393x704'] = process.argv.slice(2), [w, h] = wh.split('x').map(Number);
const T = await open({ w, h, quality: 'low', touch: w < 700 }), { p, wait } = T;
await T.click('#nav button:has-text("Vestiário")'); await T.click('[data-v=festa]'); await p.waitForTimeout(500);
const b = p.locator(`[data-c="celeb"][data-v="${id}"]`).first(), n = await b.count();
if (n) { await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(2200); await p.screenshot({ path: `shots/cel_loja_${w}.png` }); }
console.log('botão', n, 'equipado', await p.evaluate(() => store.s.equip.celeb));
await p.evaluate((id) => { (store.s.owned.celeb ||= []).push(id); store.s.equip.celeb = id; ui.trying = null; store.s.tut = 5; store.s.set.replay = 'never'; ui.sel.level = 0; ui.playPen(); }, id); await wait('aim', 30000);
// o gol é forçado: o teste é da comemoração, não da pontaria
await p.evaluate(() => { game.go('fly'); game.rec = []; game.kt = 0; game.path = []; game.ev = { goal: { x: 3, y: 2, px: 3, py: 2 } }; game.sh = { id: 'colocado', v: { x: 3, y: 5, z: -24 }, q: 0.9 }; game.done = null; game.aimX = 3; game.finish('goal'); });
await p.waitForFunction(() => game.mood?.t > 1.3, null, { timeout: 25000 }); await p.screenshot({ path: `shots/cel_gol_${w}.png` }); console.log('gol', await p.evaluate(() => game.mood.id));
console.log('erros', T.errs.length); await T.b.close();
