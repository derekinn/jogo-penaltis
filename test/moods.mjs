// folha de quadros das comemorações: moods.mjs <saída> id:t1,t2,t3...
import { open } from './lib.mjs'; const [out, ...L] = process.argv.slice(2); const T = await open({ w: 300, h: 340, quality: 'low' }), { p } = T;
await p.evaluate(async (L) => {
  store.s.equip.clube = 'fla'; game.dress(); game.applyEnv(); for (const e of document.querySelectorAll('body > *:not(canvas)')) if (e !== game.canvas) e.style.visibility = 'hidden'; game.canvas.style.visibility = 'visible';
  const C = document.createElement('canvas'), n = Math.max(...L.map((x) => x.split(':')[1].split(',').length)); C.width = 300 * n; C.height = 340 * L.length; C.id = 'folha'; const g = C.getContext('2d'); game.paused = true; const fr = game.frame; game.frame = () => {};
  for (const [j, x] of L.entries()) { const [id, ts] = x.split(':'); for (const [i, t] of ts.split(',').entries()) { game.me.reset({ x: 0, y: 0.11, z: 14 }, 'R', 0); game.me.update(3 + +t, 0.9 + +t, { id, t: +t }); game.me.group.visible = true; const m = game.me.group.position; game.cut(m.clone().add({ x: 1.5, y: 1.3 - m.y, z: -4.4 }), m.clone().add({ x: 0, y: 0.95 - m.y, z: 0 }), 32); game.cam && (game.cam.position.copy(game.cs.p), game.cam.fov = 32, game.cam.lookAt(game.cs.l), game.cam.updateProjectionMatrix()); game.render(0.016); g.drawImage(game.canvas, i * 300, j * 340, 300, 340); g.fillStyle = '#fff'; g.font = '20px sans-serif'; g.fillText(id + ' ' + t, i * 300 + 6, j * 340 + 20); } }
  document.body.append(C); C.style.cssText = 'position:fixed;left:0;top:0;z-index:99999';
}, L);
const d = await p.evaluate(() => document.querySelector('#folha').toDataURL('image/png')); (await import('node:fs')).writeFileSync(`shots/${out}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log(out, 'erros', T.errs.length); await T.b.close();
