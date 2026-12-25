import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/')(process.env.PW || 'playwright');
import { readFileSync } from 'node:fs';
const jobs = JSON.parse(readFileSync(process.argv[2])); const [W, H] = (process.argv[3] || '960x540').split('x').map(Number);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 900))); p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 900)));
await p.goto(`file://${process.cwd()}/test/visual.html`); await p.waitForFunction('window.ready', null, { timeout: 30000 });
for (const [n, o] of Object.entries(jobs)) { const t = Date.now(); const s = await p.evaluate((o) => window.shot(o), o); await p.screenshot({ path: `shots/${n}.png` }); console.log(n, s, Date.now() - t, 'ms'); }
await b.close();
