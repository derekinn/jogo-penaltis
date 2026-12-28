// Fotos das figurinhas do álbum: bonecos e estádios do próprio jogo, numa folha só. node build.mjs && node arte/album.mjs  -> src/album-fotos.js
// A ordem das casas é a de FOTOS em src/album.js. Precisa do Playwright.
import { open } from '../test/lib.mjs'; import { writeFileSync } from 'node:fs'; import { LANCES, timeDe } from '../src/lances.js'; import { DEFESAS } from '../src/defesas.js'; import { CRAQUES, chuteira } from '../src/craques.js'; import { KEEPERS, SKINS, SHOP } from '../src/data.js';
const W = 208, H = 256, COL = 8, T = await open({ w: 800, h: 985, quality: 'high' }), { p } = T;
await p.evaluate(() => { store.s.tut = 9; ui.wipe = (f) => f(); game.adapt = () => {}; });
await p.evaluate(([W, H]) => {
  window.pinta = (f) => { const c = document.createElement('canvas'), d = game.r.domElement, k = Math.min(d.width / W, d.height / H), w = W * k, h = H * k; c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; f(); g.drawImage(d, (d.width - w) / 2, (d.height - h) / 2, w, h, 0, 0, W, H); return c.toDataURL('image/png'); };
  // meio corpo, de braços cruzados na cintura, sobre as duas cores da camisa
  window.busto = (k, a, b, luva) => pinta(() => {
    const sc = game.scene, g = k.group, vis = sc.children.map((o) => [o, o.visible]), fundo = sc.background, nevoa = sc.fog; g.visible = true; for (const o of sc.children) if (!o.isLight) o.visible = o === g; sc.fog = null; g.rotation.set(0, 0, 0);
    const q = document.createElement('canvas'); q.width = 416; q.height = 512; const x = q.getContext('2d'), n = x.createLinearGradient(0, 0, 0, 512); n.addColorStop(0, a); n.addColorStop(1, b); x.fillStyle = n; x.fillRect(0, 0, 416, 512); x.globalAlpha = 0.16; x.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(208, 190); x.arc(208, 190, 600, (i + 0.2) / 14 * 6.2832, (i + 0.7) / 14 * 6.2832); x.fill(); }
    const T = new THREELIB.CanvasTexture(q); T.colorSpace = 'srgb'; sc.background = T;
    k.h.set(luva ? { hy: 0.95, armL: [-0.7, 0, 0.12], armR: [-0.7, 0, -0.12], foreL: [-1.75, 0, 0.1], foreR: [-1.75, 0, -0.1] } : { hy: 0.95, armL: [0.05, 0, 0.3], armR: [0.05, 0, -0.3], foreL: [-0.35, 0, 0], foreR: [-0.35, 0, 0] }); g.updateMatrixWorld(true);
    const h = k.h.bones.head.matrixWorld.elements, cam = game.cam.clone(); cam.clearViewOffset?.(); cam.fov = 22; cam.aspect = game.w / game.h; cam.updateProjectionMatrix(); cam.position.set(h[12] + 0.55, h[13] + 0.02, h[14] + 1.95); cam.lookAt(h[12] + 0.01, h[13] - 0.1, h[14]); cam.updateMatrixWorld(); game.r.render(sc, cam);
    for (const [o, v] of vis) o.visible = v; sc.background = fundo; sc.fog = nevoa;
  });
}, [W, H]);
const kitDe = (t, cores) => { const { slvP, esc, pat, a, b, c, shorts, socks, sockB } = { ...t, ...cores }; return { slvP, crest: esc, pat, a, b, c, shorts, socks, sockB, collar: 'redonda', slv: 'curta' }; }, luva = SHOP.gloves[0], fotos = [];
const tira = async (tipo, look, kit, a, b) => fotos.push(await p.evaluate(([tipo, look, kit, a, b]) => { const k = new (tipo === 'b' ? game.eu : game.myK).constructor(look, kit); game.scene.add(k.group); const u = busto(k, a, b, tipo === 'g'); game.scene.remove(k.group); return u; }, [tipo, look, kit, a, b]));
const escura = (h) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.45).toString(16).padStart(2, '0')).join('');
for (const k of KEEPERS) await tira('g', { ...k.look, skinC: SKINS[k.look.skin], accC: k.look.accC || '#ffffff', extra: 'none' }, { ...k.kit, number: 1, name: '', gloves: luva, boots: { a: '#18181b', b: '#ffffff' } }, '#3a63e0', '#0b1445');
const CEU = { dia: ['dia', 'limpo'], noite: ['noite', 'limpo'], poente: ['poente', 'limpo'] };
for (const [id, h] of process.env.SO === 'g' ? [] : [['maraca', 'dia'], ['vila', 'poente'], ['varzea', 'poente'], ['bombonera', 'noite'], ['arena', 'noite'], ['orla', 'dia'], ['wembley', 'dia']]) {
  await p.evaluate(([id, [time, weather]]) => { Object.assign(store.s.equip, { stadium: id, time, weather }); game.applyEnv(); game.menu('stadium'); }, [id, CEU[h]]); await p.waitForTimeout(2500);
  fotos.push(await p.evaluate(() => pinta(() => { const cam = game.cam.clone(), some = [game.eu, game.myK, game.keeper, game.opp].map((k) => k?.group || k?.g || k?.h?.group).filter(Boolean).map((g) => [g, g.visible]); some.forEach(([g]) => (g.visible = false)); cam.fov = 66; cam.updateProjectionMatrix(); cam.position.set(20, 17, 34); cam.lookAt(-4, 9, -22); cam.updateMatrixWorld(); game.r.render(game.scene, cam); some.forEach(([g, v]) => (g.visible = v)); })));
}
for (const l of process.env.SO ? [] : LANCES) { const c = CRAQUES[l.id], t = timeDe(l.eu); await tira('b', c.eu, { ...kitDe(t, l.cores), boots: chuteira(c), number: l.num, name: '' }, t.a === '#ffffff' ? '#e9b93a' : '#ffe08a', '#b8791a'); }
for (const d of process.env.SO ? [] : DEFESAS) { const c = CRAQUES[d.id], t = timeDe(d.eu); await tira('g', { ...c.gol }, { ...c.kit, crest: t.esc, number: 1, name: '', gloves: luva, boots: { a: '#18181b', b: '#ffffff' } }, '#39c0b4', escura('#1d8f86')); }
const url = await p.evaluate(async ([F, W, H, COL]) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W * COL; c.height = H * Math.ceil(F.length / COL); for (const [i, u] of F.entries()) { const m = new Image(); m.src = u; await m.decode(); g.drawImage(m, i % COL * W, Math.floor(i / COL) * H); } return c.toDataURL('image/webp', 0.76); }, [fotos, W, H, COL]);
process.env.SO || writeFileSync('src/album-fotos.js', `// Gerado por arte/album.mjs. Não editar à mão.\nexport const FOLHA = { col: ${COL}, lin: ${Math.ceil(fotos.length / COL)}, src: '${url}' };\n`); writeFileSync('shots/album-folha.webp', Buffer.from(url.split(',')[1], 'base64')); console.log(fotos.length, 'fotos,', Math.round(url.length / 1024), 'KB'); await T.b.close(); process.exit(0);
