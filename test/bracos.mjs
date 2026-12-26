// aba Corpo: a câmera mostra os braços ao rolar ou escolher um acessório de braço, e volta ao corpo. bracos.mjs [WxH]
import { open } from './lib.mjs'; const [w, h] = (process.argv[2] || '393x704').split('x').map(Number), T = await open({ w, h, touch: w < 700, quality: process.argv[3] || 'med' }), { p } = T, cam = () => p.evaluate(() => game.menuCam), ok = (n, c) => console.log(c ? 'ok  ' : 'FALHA', n);
await T.click('#nav button:has-text("Vestiário")'); await T.click('[data-v=corpo]'); ok('começa no corpo', await cam() === 'body');
await p.evaluate(() => { const b = document.querySelector('.pb'); b.scrollTop = b.scrollHeight; }); await p.waitForTimeout(300); ok('rolar mostra os braços', await cam() === 'arms');
await p.evaluate(() => { store.s.owned.extra = ['wrist', 'captain', 'sleeves']; });
for (const v of ['wrist', 'captain', 'sleeves']) { await T.click(`[data-c=extra][data-v=${v}]`); await p.waitForTimeout(2300); ok(v, await cam() === 'arms'); await T.shot(`br_${w}_${v}`); }
await T.click('[data-k=armC] >> nth=2'); ok('cor mantém os braços', await cam() === 'arms');
await p.evaluate(() => { document.querySelector('.pb').scrollTop = 0; }); await p.waitForTimeout(300); ok('voltar mostra o corpo', await cam() === 'body'); await T.click('[data-c=extra][data-v=none]'); await T.click('[data-act=setBuild][data-v=forte]'); ok('porte mostra o corpo', await cam() === 'body');
await T.click('[data-v=cabelo]'); await T.click('[data-c=acc][data-v=band]'); ok('faixa mostra o rosto', await cam() === 'head'); await p.waitForTimeout(1500); await T.shot(`br_${w}_rosto`);
await T.click('[data-v=bola]'); ok('troca de aba', await cam() === 'ball'); console.log('erros', T.errs.length); await T.b.close();
