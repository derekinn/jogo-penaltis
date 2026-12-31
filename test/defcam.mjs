// Câmera da defesa: em todo estádio e em qualquer cobrança, gol, bola e batedor na tela, sem torcedor na frente, e o toque cai no ponto certo do gol. node test/defcam.mjs [393x852]
import { open } from './lib.mjs'; const [w, h] = (process.argv[2] || '393x852').split('x').map(Number), T = await open({ w, h, touch: true }), { p } = T; let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok   ' : 'FALHA', n, typeof x === 'string' ? x : JSON.stringify(x)); };
await p.evaluate(() => { store.s.tutD = 9; store.s.equip.clube = 'fla'; ui.play({ kind: 'gol' }); }); await T.wait('defAim');
const r = await p.evaluate(() => { const g = game, V = g.cam.position.constructor, o = {}; g.frame = () => {}; const poe = () => { const c = g.cs; g.cam.position.copy(c.p); g.cam.fov = c.f; g.cam.aspect = g.w / g.h; g.cam.lookAt(c.l); g.cam.updateProjectionMatrix(); g.cam.updateMatrixWorld(); g.cam.matrixWorldInverse.copy(g.cam.matrixWorld).invert(); };
  for (const s of ['maraca', 'vila', 'varzea', 'bombonera', 'arena', 'orla', 'wembley']) { store.s.equip.stadium = s; g.applyEnv(); const e = o[s] = { fora: 0, tapa: 0, erro: 0, n: 0, faltas: 0 };
    // cabeças e braços erguidos do fundo: ninguém pode passar entre a câmera e o gol
    const gente = []; g.world.st.traverse((m) => { if (m.isInstancedMesh && m.geometry.attributes.aK) { const M = new g.cam.matrixWorld.constructor(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const q = M.elements; if (q[14] < 0 && Math.abs(q[12]) < 20) gente.push([q[12], q[13] + 1.75, q[14]]); } } });
    for (let i = 1; i < 26; i++) { g.ses.stage = i; g.ses.cob = null; g.setup(); poe(); e.n++; if (g.fk) e.faltas++; const C = g.cam.position;
      const P = [[g.bp.x, 0, g.bp.z], [g.bp.x, 1.8, g.bp.z], [-3.7, 0, 0], [3.7, 0, 0], [-3.7, 2.5, 0], [3.7, 2.5, 0]].map(([x, y, z]) => g.proj({ x, y, z })); if (P.some((q) => q.x < 0 || q.x > g.w || q.y < (g.w < g.h ? 60 : 0) || q.y > g.h - (g.w < g.h ? 40 : 0))) e.fora++;
      for (const [x, y, z] of gente) { if (z < C.z) continue; const k = (z - C.z) / -C.z, gx = C.x + (x - C.x) / k, gy = C.y + (y - C.y) / k; if (Math.abs(gx) < 3.7 && gy > 0) { e.tapa++; break; } }
      for (const [x, y] of [[-3, 0.3], [3, 2.2], [0, 1.2]]) { const q = g.proj({ x, y, z: 0 }), { o: a, d } = g.ray(q.x, q.y), t = -a.z / d.z; e.erro = Math.max(e.erro, Math.hypot(a.x + d.x * t - x, a.y + d.y * t - y)); } } }
  return o; });
for (const [s, e] of Object.entries(r)) ok(s, !e.fora && !e.tapa && e.erro < 0.03 && e.faltas > 2, e);
ok('sem erro no console', !T.errs.length, T.errs); console.log(bad ? `${bad} falhas` : 'tudo certo'); await T.b.close(); process.exit(bad ? 1 : 0);
