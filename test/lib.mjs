import { createRequire } from "node:module"; import { execSync } from "node:child_process"; const { chromium } = createRequire("/opt/")(process.env.PW || execSync("npm root -g").toString().trim() + "/playwright");
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs';
// serve por http: aberto por file://, o Chromium às vezes lê o localStorage vazio ao recarregar
const srv = createServer((q, r) => { try { const f = readFileSync(process.cwd() + '/' + decodeURIComponent(q.url.split('?')[0]).replace(/\.\./g, '')); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(f); } catch { r.writeHead(204); r.end(); } });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); srv.unref(); const base = `http://127.0.0.1:${srv.address().port}/`;
export async function open({ w = 1100, h = 620, touch = false, seed = '', quality = 'low', file = 'na-gaveta.html', antes } = {}) {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }); const p = await ctx.newPage(); const errs = [];
  p.on('console', (m) => { const t = m.text(); if (['error', 'warning'].includes(m.type()) && !/ReadPixels|swiftshader|GPU stall/i.test(t)) { errs.push(t); console.log(m.type(), t.slice(0, 500)); } }); p.on('pageerror', (e) => { errs.push(e.message); console.log('ERR', e.stack.slice(0, 700)); });
  if (antes) await p.addInitScript(antes); await p.addInitScript(([q, s]) => { if (!localStorage.getItem('folha-seca-v1') || s) { const o = JSON.parse(s || '{}'); localStorage.setItem('__seed', JSON.stringify(o)); } window.__q = q; }, [quality, seed]);
  await p.goto(base + file + '#debug'); await p.waitForFunction('window.game && !document.querySelector("#load")', null, { timeout: 60000 }); await p.evaluate((q) => { store.s.set.quality = q; game.setTier(game.pickTier()); }, quality);
  const shot = (n) => p.screenshot({ path: `shots/${n}.png` }); const st = () => p.evaluate(() => game.phase); const wait = (ph, t = 40000) => p.waitForFunction((x) => x.split('|').includes(game.phase) && !ui.busy, ph, { timeout: t });
  const click = async (sel) => { await p.locator(sel).first().click({ timeout: 8000 }); await p.waitForTimeout(250); };
  // arrasto da bola até um ponto do gol, com arco opcional
  const drag = async (x, y, { bow = 0, hold = false } = {}) => { const c = await p.evaluate(([x, y]) => { const a = game.proj(game.bp), b = game.proj({ x, y, z: 0 }); return [a.x, a.y, b.x, b.y]; }, [x, y]); const [ax, ay, bx, by] = c, n = 14; await p.mouse.move(ax, ay); await p.mouse.down(); for (let i = 1; i <= n; i++) { const k = i / n, s = Math.sin(k * Math.PI) * bow; await p.mouse.move(ax + (bx - ax) * k - (by - ay) * s, ay + (by - ay) * k + (bx - ax) * s); await p.waitForTimeout(16); } if (!hold) await p.mouse.up(); };
  return { b, p, errs, shot, st, wait, click, drag };
}
