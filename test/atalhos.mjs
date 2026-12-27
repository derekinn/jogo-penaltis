// Botão de jogar nas conquistas e nos prêmios: atalhos.mjs tela|conquistas|premios [WxH]
import { open } from './lib.mjs'; const [q = 'tela', wh = '390x780'] = process.argv.slice(2), [w, h] = wh.split('x').map(Number); let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok   ' : 'FALHA', n, c ? '' : JSON.stringify(x)); };
const T = await open({ w, h, touch: w < 900 }), { p } = T; await p.evaluate(() => { store.s.tut = store.s.tutD = store.s.tutC = 9; store.s.set.replay = 'never'; store.s.done = { a1: 1 }; store.s.st.goals = 3; });
if (q === 'tela') {
  await p.evaluate(() => { ui.setCtab('conquistas'); ui.open('career'); }); await p.waitForTimeout(400); await T.shot(`cq_${w}_1`); await p.evaluate(() => document.querySelector('.ach').scrollIntoView()); await p.waitForTimeout(200); await T.shot(`cq_${w}_2`);
  ok('nada passa da tela', await p.evaluate(() => [...document.querySelectorAll('.ach *, .pcs *')].every((x) => { const r = x.getBoundingClientRect(); return !r.width || (r.left >= 0 && r.right <= innerWidth); }) && document.querySelector('.pb').scrollWidth <= document.querySelector('.pb').clientWidth));
  ok('feita não tem botão', await p.evaluate(() => document.querySelector('.ach').firstElementChild.tagName === 'DIV' && !document.querySelector('.ach').textContent.includes('Copa das Seleções')));
  ok('botões com altura de toque', await p.evaluate(() => [...document.querySelectorAll('.ach button, .pcs button')].every((x) => x.offsetHeight >= 44)));
  await T.click('.ach [data-v=a18]'); await T.wait('aim'); await p.evaluate(() => { game.ses.stage = 4; store.s.st.bestSeries = 4; game.ses.over = true; game.end(); }); await p.waitForSelector('.mfim', { timeout: 15000 }); await p.waitForTimeout(500); await T.shot(`cq_${w}_3`); ok('conta no fim', (await p.textContent('.mfim')).includes('4 de 10'), await p.textContent('.mfim'));
  await T.click('.mfim'); await p.waitForSelector('.ach'); await p.waitForTimeout(400); ok('volta para as conquistas', await p.evaluate(() => !game.ses && ui.ctab === 'conquistas')); await T.click('.pcs [data-act=cqJoga][data-v="ball:praia"]'); await p.waitForTimeout(700); ok('embaixadinhas', await p.evaluate(() => !document.querySelector('#emba').hidden && !!game.em)); await T.click('#emba [data-act=back]'); await p.waitForSelector('.pcs'); ok('volta da embaixadinha', await p.evaluate(() => !game.em && !document.querySelector('#panel').hidden));
} else {
  const R = await p.evaluate(async (q) => {
    const o = [], L = q === 'conquistas' ? data.ACHIEVEMENTS.map((a) => [a.id, a.vai]) : data.PREMIOS.map(([c, i]) => [c + ':' + i, store.item(c, i).vai]), K = { serie: 'serie', pen: 'pen', cavadinha: 'pen', mata: 'pen', gol: 'gol', jogada: 'jogada', trave: 'trave', sobre: 'sobre', chs: 'desafio', chs3: 'desafio', rua: 'livre', forte: 'livre', arco: 'livre', folha: 'livre' };
    for (const [id, v] of L) {
      if (game.ses) game.quit(); ui.home(); ui.cqJoga(id); await new Promise((r) => setTimeout(r, 850)); const s = game.ses, t = document.querySelector('#panel').hidden ? '' : document.querySelector('.ph h2')?.textContent;
      const c = K[v] ? s?.kind === K[v] && (v !== 'mata' || s.cup === 0) && (v !== 'rua' || game.dist > 30) : v === 'tipos' ? !!s : v.startsWith('lances') ? !!s?.lance : v.startsWith('defesas') ? !!s?.dh : v === 'emba' ? !!game.em : v === 'liga' ? t === 'Temporada' : v === 'copa' ? t === 'Copa do Mundo' : v === 'vivo' ? t === 'Amigos' : false; o.push([id, v, s?.kind || t, c && !!ui.alvo && ui.alvoFim().includes(' de ') !== (id === 'a1')]);
    } return o;
  }, q); for (const r of R) ok(r.slice(0, 3).join(' '), r[3], r);
}
console.log(bad ? bad + ' falhas' : 'tudo certo', 'erros', T.errs.length); await T.b.close(); process.exit(bad || T.errs.length ? 1 : 0);
