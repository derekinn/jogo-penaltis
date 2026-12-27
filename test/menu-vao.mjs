// Menu inicial em pé: as duas colunas não encostam e a da direita respeita a margem. node test/menu-vao.mjs
import { open } from './lib.mjs'; const T = await open({ w: 393, h: 852, touch: true }), { p } = T; let ruim = 0;
await p.evaluate(() => { store.s.lvl = 26; ui.home(); });
for (const [w, h] of [[320, 568], [360, 640], [360, 800], [375, 667], [375, 812], [390, 780], [393, 852], [402, 874], [412, 915], [430, 932], [440, 956], [768, 1024]]) {
  await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
  // o selo do Perfil e o dos Amigos aparecem só às vezes: aqui estão sempre
  const r = await p.evaluate(() => { for (const v of ['career', 'amigo']) { const b = document.querySelector(`#nav [data-v=${v}]`); if (!b.querySelector('em')) b.insertAdjacentHTML('beforeend', '<em>2</em>'); } const X = [...document.querySelectorAll('#nav button')].map((b) => { const g = document.createRange(); g.selectNodeContents(b); const q = g.getBoundingClientRect(); return [q.left, q.right, q.bottom]; }), E = X.filter((_, i) => i % 2 === 0), D = X.filter((_, i) => i % 2); return { vao: Math.round(Math.min(...D.map((x) => x[0])) - Math.max(...E.map((x) => x[1]))), dir: Math.round(innerWidth - Math.max(...D.map((x) => x[1]))), baixo: Math.round(innerHeight - Math.max(...X.map((x) => x[2]))), letra: getComputedStyle(document.querySelector('#nav button')).fontSize }; });
  const ok = r.vao >= 14 && r.dir >= 14 && r.baixo >= 0; if (!ok) ruim++; console.log(ok ? 'ok   ' : 'FALHA', `${w}x${h}`, JSON.stringify(r)); if ([320, 393, 430].includes(w)) await T.shot(`vao_${w}`);
}
console.log(ruim ? `${ruim} falhas` : 'tudo certo', T.errs.length); await T.b.close(); process.exit(ruim ? 1 : 0);
