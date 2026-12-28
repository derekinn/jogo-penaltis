// Desafios e Sobrevivência jogados por um robô com mão de gente. node test/desafios.mjs taxa DE ATE [partidas] | sobre [partidas]
// O robô erra a mira (ERRO, em metros), leva tempo para mirar e aprende qual chute funciona em cada desafio, como quem joga de novo.
import { open } from './lib.mjs'; const [, , PARTE = 'taxa', A = '18', B = '48', N = '12'] = process.argv, ERRO = +(process.env.ERRO || 0.22);
const T = await open({ w: 900, h: 520 }), { p } = T;
await p.evaluate((ERRO) => {
  game.comp = null; game.r.render = () => {}; const f = game.frame.bind(game); game.frame = () => {}; ui.wipe = (cb) => cb(); ui.modal = () => {}; store.s.tut = 9; store.s.set.replay = 'never'; store.s.set.assist = 'full';
  const g = () => { let u = 0; for (let i = 0; i < 6; i++) u += Math.random(); return (u - 3) * 1.414; }, rnd = (a, b) => a + Math.random() * (b - a);
  const L = []; for (const x of [-2.7, 2.7]) { for (const y of [0.4, 1.3, 1.95]) L.push({ x, y, s: 'colocado' }, { x, y, s: 'forte' }, { x, y, s: 'folha' }); for (const b of [-0.18, 0.18]) for (const y of [1.2, 1.9]) L.push({ x, y, s: 'curva', b }); L.push({ x, y: 0.1, s: 'rasteiro' }, { x: x * 1.12, y: 2.08, s: 'colocado' }); } for (const x of [0, -1.8, 1.8]) for (const y of [1.2, 1.7]) L.push({ x, y, s: 'cavadinha' }); for (const y of [2.42, 2.5, 2.6]) L.push({ x: 0, y, s: 'colocado', b: 0, ferro: 1 });
  window.mem = {}; window.voo = {};
  const escolhe = (key, S) => { const M = (mem[key] ||= {}); let best = null, bv = -1; for (let i = 0; i < L.length; i++) { const o = L[i], c = S.ch; if (!!o.ferro !== !!c.barra) continue; if (c.tipos && S.tipos.includes(o.s)) continue; if (c.tipo && o.s !== c.tipo) continue; if (c.fam === 'canto' && (o.y > 0.5 || o.s === 'cavadinha')) continue; if (c.fam === 'gaveta' && (Math.abs(o.x) < 3 || o.y < 2)) continue; if (c.fam === 'curva' && o.s !== 'curva') continue; const m = M[i] || [0, 0], a = (m[0] + 1) / (m[0] + m[1] + 2) + g() * 0.5 / Math.sqrt(m[0] + m[1] + 2); if (a > bv) { bv = a; best = i; } } return best; };
  // espera a vez, mira, chuta e devolve o resultado. null = acabou
  window.bate = (key) => {
    let n = 0; while (game.phase !== 'aim' && game.phase !== 'over' && n++ < 4000) f(0.033); if (game.phase === 'over') return null; if (game.phase !== 'aim') throw Error('travou em ' + game.phase);
    const s = game.ses; key ||= s.ch.fam; const i = escolhe(key, s), o = L[i], t = game.fx.targets.find((q) => !q.hit), pensa = rnd(1.1, 2.1); game.shot = t ? 'colocado' : o.s; game.aimCam(true); for (let k = 0; k < pensa / 0.033 && game.phase === 'aim'; k++) f(0.033); if (game.phase !== 'aim') return { t: 1 };
    let x = o.x, y = o.y; if (t) { voo[Math.round(game.dist)] ??= 1.2; x = t.amp ? t.x0 + Math.sin((game.clock + 0.42 + (window.voo ||= {})[Math.round(game.dist)] + g() * 0.1) * Math.PI * 2 / t.per) * t.amp : t.x; y = t.y; } const far = 1 + Math.max(0, game.dist - 14) * 0.03; x += g() * ERRO * far * (s.ch.cego ? 1.7 : 1); y = Math.max(0.12, y + g() * ERRO * 0.8 * far * (s.ch.cego ? 1.7 : 1));
    const a = game.proj(game.bp), b = game.proj({ x, y, z: 0 }), w = t ? 0 : o.b || 0; game.down(a.x, a.y, 1); if (!game.g) throw Error('não pegou a bola'); for (let j = 1; j <= 14; j++) { const k = j / 14, c = Math.sin(k * Math.PI) * w; game.g.add(a.x + (b.x - a.x) * k - (b.y - a.y) * c, a.y + (b.y - a.y) * k + (b.x - a.x) * c); }
    for (let j = 0; j < 12; j++) f(0.033); if (game.bal) { let j = 0; while (game.in && Math.abs(game.in.target.y - y) > 0.14 && j++ < 120) f(0.033); f(rnd(0, 0.09)); } if (game.phase !== 'aim') return { t: 1 };
    game.done = null; const d0 = Math.round(game.dist), c0 = game.clock; game.release(); n = 0; while (!game.done && n++ < 1500) f(0.016); if (t && game.k?.goal) voo[d0] = voo[d0] * 0.4 + (game.clock - c0) * 0.6; if (!game.done) throw Error('bola não parou'); const k = game.k, m = (mem[key][i] ||= [0, 0]); if (!t) m[k.serve ? 0 : 1]++; return { fam: key, serve: k.serve, goal: k.goal, o: (t ? 'alvo' : o.s), kmh: k.kmh, bend: k.bend, under: k.under, over: k.over, wall: k.wall, saved: k.saved };
  };
}, ERRO);
if (PARTE === 'taxa') {
  await p.evaluate(() => { let t = 1; performance.now = () => (t += 0.02); });
  for (let i = +A; i < +B; i++) {
    const r = await p.evaluate(([i, N]) => { const c = ui.constructor && window.CH?.[i]; void c; const S = []; let ks = 0, sv = 0, est = 0, erro = ''; const w = {}; try { for (let j = 0; j < N; j++) { ui.playCh(i); const s = game.ses; let r; while ((r = bate('c' + i))) { ks++; if (r.serve) { sv++; w[r.o] = (w[r.o] || 0) + 1; } } S.push(s.over === 'win' ? 1 : 0); est += s.stars || 0; } } catch (e) { erro = e.message; } const ch = game.ses.ch, m = S.length >> 1, q = (a) => a.length ? Math.round(100 * a.reduce((x, y) => x + y, 0) / a.length) : 0; const o = { id: ch.id, nome: ch.name, ganha: q(S), depois: q(S.slice(m)), acerto: Math.round(100 * sv / ks), estrelas: +(est / Math.max(1, S.reduce((a, b) => a + b, 0))).toFixed(1), w, erro }; game.quit(); return o; }, [i, +N]);
    console.log(r.id.padEnd(4), r.nome.padEnd(24), `ganha ${String(r.ganha).padStart(3)}%  (2ª metade ${String(r.depois).padStart(3)}%)  acerto ${String(r.acerto).padStart(3)}%  estrelas ${r.estrelas}`, JSON.stringify(r.w), r.erro);
  }
}
// eventos por tempo limitado, uma fase por vez: node test/desafios.mjs eventos [id] [partidas]
if (PARTE === 'eventos') {
  await p.evaluate(() => { let t = 1; performance.now = () => (t += 0.02); }); const so = process.argv[3], n = +(process.argv[4] || 12), E = await p.evaluate(() => eventos.EVENTOS.map((e) => e.id));
  for (const id of E.filter((e) => !so || e === so)) for (let i = 0; i < 3; i++) {
    const r = await p.evaluate(([id, i, n]) => { const e = eventos.EVENTOS.find((x) => x.id === id), c = { ...e.fases[i] }, t = e.rival ? ui.tpRival() : ui.outro(); if (e.rival) c.k = t.k; const S = []; let ks = 0, sv = 0, est = 0, erro = ''; try { for (let j = 0; j < n; j++) { ui.play({ kind: 'desafio', ch: c, edicao: '2027-01-01', team: t }); const s = game.ses; let r; while ((r = bate(c.id))) { ks++; if (r.serve) sv++; } S.push(s.over === 'win' ? 1 : 0); est += s.stars || 0; } } catch (x) { erro = x.message; } game.quit(); const q = (a) => Math.round(100 * a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)); return `${c.id.padEnd(10)} ${c.name.padEnd(24)} ganha ${q(S)}%  (2ª metade ${q(S.slice(S.length >> 1))}%)  acerto ${Math.round(100 * sv / ks)}%  estrelas ${(est / Math.max(1, S.reduce((a, b) => a + b, 0))).toFixed(1)} ${erro}`; }, [id, i, n]); console.log(r);
  }
}
if (PARTE === 'sobre') {
  const n = +A || 10; const r = await p.evaluate((n) => { const out = [], fam = {}; let erro = ''; let esc = null; ui.sbEscolhe = (s, cb) => { esc = [s, cb]; }; try { for (let j = 0; j < n; j++) { ui.play({ kind: 'sobre' }); const s = game.ses; let r, k = 0; while (k++ < 600) { const c0 = game.ses.ch; r = bate(''); if (esc) { const [q, cb] = esc; esc = null; cb(q.escolha[0]); continue; } if (!r) break; const F = (fam[r.fam || 'tempo'] ||= [0, 0]); F[r.serve ? 0 : 1]++; } out.push(s.stage - 1); } } catch (e) { erro = e.stack.slice(0, 400); } return { out, fam, erro }; }, n);
  r.out.sort((a, b) => a - b); console.log('rodadas', r.out.join(' '), 'mediana', r.out[r.out.length >> 1]); for (const [f, [a, b]] of Object.entries(r.fam)) console.log(f.padEnd(9), Math.round(100 * a / (a + b)) + '%', a + b); console.log(r.erro);
}
console.log('erros:', T.errs.length, T.errs.join(' ').slice(0, 300)); await T.b.close();
