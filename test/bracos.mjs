// aba Acessórios: a câmera acompanha a parte do corpo ao rolar ou ao escolher uma peça. bracos.mjs [WxH]
import { open } from './lib.mjs'; const [w, h] = (process.argv[2] || '393x704').split('x').map(Number), T = await open({ w, h, touch: w < 700, quality: process.argv[3] || 'med' }), { p } = T, cam = () => p.evaluate(() => game.menuCam), ok = (n, c, x = '') => console.log(c ? 'ok  ' : 'FALHA', n, c ? '' : x);
const rola = async (sel) => { await p.evaluate((s) => { const b = document.querySelector('.pb'); if (s === 'fim') b.scrollTop = b.scrollHeight; else if (s === 'topo') b.scrollTop = 0; else { const e = document.querySelector(s); b.scrollTop += e.getBoundingClientRect().top - b.getBoundingClientRect().top - 20; } }, sel); await p.waitForTimeout(300); };
await T.click('#nav button:has-text("Vestiário")'); await T.click('[data-v=acess]'); ok('começa na cabeça', await cam() === 'head', await cam());
await rola('fim'); ok('o fim mostra as pernas', await cam() === 'legs', await cam()); await rola('.cena[data-cam=arms]'); ok('rolar mostra os braços', ['arms', 'legs'].includes(await cam()), await cam());
await p.evaluate(() => { Object.assign(store.s.owned, { extra: ['wrist', 'captain', 'sleeves', 'pulseiras', 'dedos'], colar: ['ouro'], perna: ['joelheira'], acc: ['band'] }); });
for (const v of ['wrist', 'captain', 'sleeves']) { await T.click(`[data-c=extra][data-v=${v}]`); await p.waitForTimeout(1500); ok(v, await cam() === 'arms', await cam()); await T.shot(`br_${w}_${v}`); }
await T.click('[data-k=armC] >> nth=2'); ok('cor mantém os braços', await cam() === 'arms', await cam());
await T.click('[data-c=colar][data-v=ouro]'); ok('colar mostra o pescoço', await cam() === 'neck', await cam()); await p.waitForTimeout(1500); await T.shot(`br_${w}_colar`);
await T.click('[data-c=perna][data-v=joelheira]'); ok('joelheira mostra as pernas', await cam() === 'legs', await cam()); await p.waitForTimeout(1500); await T.shot(`br_${w}_perna`);
await rola('topo'); ok('voltar mostra a cabeça', await cam() === 'head', await cam()); await T.click('[data-c=acc][data-v=band]'); ok('faixa mostra o rosto', await cam() === 'head', await cam()); await p.waitForTimeout(1200); await T.shot(`br_${w}_rosto`);
await T.click('[data-v=corpo]'); await T.click('[data-act=setBuild][data-v=forte]'); ok('porte mostra o corpo', await cam() === 'body', await cam());
await T.click('[data-v=bola]'); ok('troca de aba', await cam() === 'ball', await cam()); console.log('erros', T.errs.length); await T.b.close();
