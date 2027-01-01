// Economia: quantas moedas cada modo rende por minuto e quanto tempo de jogo compra a loja. Uso: node test/economia.mjs [segundos de jogo por modo]
// Quem joga aqui erra como gente: a mira e o traço tremem. A cada cobrança somamos o tempo que uma pessoa leva para mirar.
import { open } from './lib.mjs'; import { readFileSync } from 'node:fs';
const SEG = +(process.argv[2] || 420), MIRA = 3, SO = process.argv[3]?.split(',');
const MODOS = { 'pen normal': `{kind:'pen',level:1}`, 'pen difícil': `{kind:'pen',level:2}`, 'série de faltas': `{kind:'serie'}`, goleiro: `{kind:'gol'}`, travessão: `{kind:'trave'}`, sobrevivência: `{kind:'sobre'}` };
const mede = async (nome, cfg) => {
  const T = await open(), { p } = T; await p.addScriptTag({ content: readFileSync('test/bot.js', 'utf8') });
  const r = await p.evaluate(async ([cfg, SEG, MIRA]) => {
    fast(); let t = 0, n = 0; const F = game._f; game._f = (d) => { t += d; F(d); }; const c0 = store.s.coins, x0 = store.s.xp, G = () => Math.random() + Math.random() - 1; let jogos = 0, trava = 0;
    store.s.daily.list.forEach((m) => (m.got = true)); let premios = 0, dentro = 0; /* o que se ganha uma vez só: conquista, ponto fraco e subida de nível */
    const conta = (k) => { const f = store[k].bind(store); store[k] = (...v) => { const c = store.s.coins; dentro++; const r = f(...v); dentro--; if (!dentro) premios += store.s.coins - c; return r; }; }; conta('achieve'); conta('achouFraco'); const add = store.add.bind(store); store.add = (m, x) => { const c = store.s.coins, r = add(m, x); if (!dentro) premios += store.s.coins - c - Math.round(m); return r; };
    while (t + n * MIRA < SEG && trava < 4) {
      ui.play({ team: ui.outro(), ...(0, eval)('(' + cfg + ')') }); await sleep(900); jogos++; const a = n;
      const log = await play(() => { n++; if (game.ses.ch?.tipo) { /* a rodada manda */ } const l = Math.random() < 0.5 ? -1 : 1, fk = game.fk, trave = game.ses.trave; return trave ? { x: G() * 0.5, y: 2.44 + G() * 0.5, shot: 'colocado' } : { x: l * (2.1 + Math.random() * 0.9) + G() * 0.6, y: (fk ? 1.5 : 1.1) + G() * 0.8, bow: fk ? -l * 0.12 : G() * 0.04, shot: fk ? 'curva' : 'colocado' }; }, 60);
      if (log.some((x) => /TRAVOU|SEM CHUTE/.test(x)) || n === a && !log.some((x) => x[0] === 'D')) trava++; game.quit(); ui.home();
    }
    const l1 = store.level().l;
    return { min: (t + n * MIRA) / 60, moedas: store.s.coins - c0, premios, jogos, trava, nivel: l1 };
  }, [cfg, SEG, MIRA]); await T.b.close(); const s = Math.round(r.moedas / r.min), base = Math.round((r.moedas - r.premios) / r.min); return `${nome.padEnd(17)} ${String(s).padStart(4)} moedas/min (${base} sem conquistas e níveis), ${r.jogos} jogos em ${r.min.toFixed(1)} min, nível ${r.nivel}${r.trava ? `, travou ${r.trava}x` : ''}${T.errs.length ? ', ERROS ' + T.errs.length : ''}`;
};
if (!process.argv[3] || process.argv[3] === 'loja') { const T = await open(); console.log(await T.p.evaluate(() => { const L = Object.entries(store.catalogo()).flatMap(([c, l]) => l.map((i) => [c, i.price || 0])).filter(([, v]) => v), v = L.map((x) => x[1]).sort((a, b) => a - b); return `loja: ${v.length} peças à venda, ${v.reduce((a, b) => a + b, 0)} moedas ao todo, a do meio custa ${v[v.length >> 1]}, até 200: ${v.filter((x) => x <= 200).length}, acima de 1000: ${v.filter((x) => x > 1000).length}`; })); await T.b.close(); }
if (process.argv[3] !== 'loja') console.log((await Promise.all(Object.entries(MODOS).filter(([k]) => !SO || SO.some((s) => k.includes(s))).map(([k, v]) => mede(k, v)))).join('\n'));
