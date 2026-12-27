// Defesas históricas: a pessoa vai para o gol e refaz o lance. Cada estrela é a mesma defesa, com menos ajuda.
// Quem bateu, quem defendeu, o jogo e a história são de verdade; o canto exato e a roupa do goleiro são aproximados.
import { buildShot, applyError } from './shots.js';
import { makeBall, step, DT, R } from './physics.js';
import { timeDe } from './lances.js';
import { CRAQUES } from './craques.js';
import { DEFEND } from './keeper.js';
import { voo } from './jogadas.js';
import { store } from './store.js';
import { rand } from './util.js';

export const TENTA = 5;
// eu, adv: times; quem: o goleiro; bate, num: quem chutou; bola: posição, com altura quando é de cabeça; de: de onde veio o cruzamento; casa: onde o goleiro espera; calma: [câmera, salto], ver ajudaDe; ref: [chute, x, y, força, efeito, z do quique]; so: o lance não tem outro canto
export const DEFESAS = [
  { id: 'banks', nome: 'A defesa do século', quem: 'Gordon Banks', ano: 1970, eu: 'ing', adv: 'bra', bate: 'Pelé', num: 10, pe: 'R', jogo: 'Brasil 1 x 0 Inglaterra, Copa do Mundo', txt: 'Jairzinho cruzou da direita e Pelé cabeceou para o chão, no canto. Ele já gritava gol. Banks saiu da outra trave e, com uma mão, mandou a bola por cima.', dica: 'Você começa longe: voe para o outro canto', bola: [-2.2, 6.6, 2.35], de: [13, 5.5], casa: 0.7, so: true, calma: [0.5, 1.45], env: { stadium: 'arena', time: 'dia', weather: 'limpo' }, ref: ['cabeca', -3, 0.1, 0.7, 0, 1.3] },
  { id: 'taffarel', nome: 'Sai que é sua', quem: 'Taffarel', ano: 1998, eu: 'bra', adv: 'hol', bate: 'Cocu', num: 11, pe: 'L', jogo: 'Brasil 1 (4) x (2) 1 Holanda, semifinal da Copa', txt: 'Nos pênaltis, em Marselha, Taffarel voou no canto e parou Cocu. Depois parou Ronald de Boer também, e o Brasil foi à final.', dica: 'Espere o chute e voe', env: { stadium: 'arena', time: 'noite', weather: 'limpo' }, ref: ['colocado', 2.45, 0.75, 0.62, 0] },
  { id: 'marcos', nome: 'São Marcos', quem: 'Marcos', ano: 2000, eu: 'pal', adv: 'cor', bate: 'Marcelinho', num: 7, pe: 'R', jogo: 'Palmeiras 3 (5) x (4) 2 Corinthians, semifinal da Libertadores', txt: 'Marcelinho Carioca quase não errava. Na última cobrança, Marcos foi no lado que tinha combinado com a comissão e pegou. O Palmeiras estava na final.', dica: 'Bola forte, no canto', env: { stadium: 'arena', time: 'noite', weather: 'limpo' }, ref: ['colocado', -2.35, 0.95, 0.75, 0] },
  { id: 'victor', nome: 'O pé de Victor', quem: 'Victor', ano: 2013, eu: 'cam', adv: 'tij', bate: 'Riascos', num: '', pe: 'R', jogo: 'Atlético-MG 1 x 1 Tijuana, quartas da Libertadores', txt: 'Pênalti nos acréscimos: se entrasse, o Galo estava fora. A bola veio no meio, Victor já caía para o lado e salvou com o pé esquerdo. O time foi campeão daquela Libertadores.', dica: 'Ela vem perto do meio: não se jogue cedo', env: { stadium: 'bombonera', time: 'noite', weather: 'limpo' }, ref: ['forte', 0.45, 0.6, 0.5, 0] },
  { id: 'weverton', nome: 'Antes do ouro', quem: 'Weverton', ano: 2016, eu: 'bra', adv: 'ale', bate: 'Petersen', num: '', pe: 'R', jogo: 'Brasil 1 (5) x (4) 1 Alemanha, final da Olimpíada', txt: 'As quatro primeiras cobranças da Alemanha entraram. Na quinta, Weverton pegou a de Petersen. Aí Neymar bateu, e o Brasil ganhou o ouro que faltava.', dica: 'Meia altura, no canto', env: { stadium: 'maraca', time: 'noite', weather: 'limpo' }, ref: ['colocado', 2.3, 0.7, 0.66, 0] },
  { id: 'courtois', nome: 'O muro de Paris', quem: 'Courtois', ano: 2022, eu: 'rma', adv: 'liv', bate: 'Salah', num: 11, pe: 'L', jogo: 'Liverpool 0 x 1 Real Madrid, final da Liga dos Campeões', txt: 'Salah dominou dentro da área e soltou a bomba, já perto do fim. Courtois esticou o braço. Foi uma das nove defesas dele naquela final.', dica: 'Chute de perto, com a bola rolando', bola: [4.6, 8.2], casa: 0.7, calma: [0.64, 1.15], env: { stadium: 'arena', time: 'noite', weather: 'limpo' }, ref: ['forte', 2.2, 1.1, 0.42, 0] },
  { id: 'dibu', nome: 'O último segundo da Copa', quem: 'Emiliano Martínez', ano: 2022, eu: 'arg', adv: 'fra', bate: 'Kolo Muani', num: 12, pe: 'R', jogo: 'Argentina 3 (4) x (2) 3 França, final da Copa do Mundo', txt: 'Aos 123 minutos, Kolo Muani ficou sozinho na frente do gol. Martínez abriu as pernas e tirou com o pé esquerdo. Nos pênaltis, a Argentina foi campeã.', dica: 'Quase em cima de você, e forte', bola: [0.9, 9.6], casa: 0.2, calma: [0.85, 1.05], env: { stadium: 'arena', time: 'noite', weather: 'limpo' }, ref: ['forte', 1.35, 0.45, 0.42, 0] },
  { id: 'rossi', nome: 'De vilão a herói', quem: 'Rossi', ano: 2025, eu: 'fla', adv: 'edl', bate: 'Ascacíbar', num: 5, pe: 'R', jogo: 'Estudiantes 1 (2) x (4) 0 Flamengo, quartas da Libertadores', txt: 'Rossi tinha falhado no gol que levou o jogo para os pênaltis. Na disputa, pegou duas cobranças, a de Benedetti e a de Ascacíbar, e o Flamengo passou.', dica: 'Bola no canto, sem muita força', env: { stadium: 'bombonera', time: 'noite', weather: 'limpo' }, ref: ['colocado', -2.5, 0.55, 0.45, 0] },
];
export const defesaPor = (id) => DEFESAS.find((d) => d.id === id);
export const bolaD = (d) => (d.bola ? { x: d.bola[0], y: d.bola[2] || R, z: d.bola[1] } : { x: 0, y: R, z: 11 });
export const cruza = (d) => (d.de ? voo({ x: d.de[0], y: R, z: d.de[1] }, bolaD(d)) : null);
// uma ajuda por estrela: aro cedo e câmera lenta; mais rápido e com menos correção; sem aro nenhum
const AJUDA = [{ slow: 0.27, pace: 1.85, help: 0.85, rad: 1.9, noise: 0.08, see: 0.015 }, { slow: 0.38, pace: 1.62, help: 0.62, rad: 1.6, noise: 0.2, see: 0.05 }, { slow: 0.4, pace: 1.7, help: 0.66, rad: 1.6, noise: 0, see: 99 }];
export const NIVEL = ['Com o aro, sem pressa', 'Mais rápido', 'Sem o aro'];
// `calma`: lances de muito perto ganham mais câmera lenta e um salto mais rápido
export const ajudaDe = (nv, d) => { const a = { ...DEFEND[0], ...AJUDA[nv - 1] }, [l, p] = d?.calma || [1, 1]; return { ...a, slow: a.slow * l, pace: a.pace * p }; };
const entra = (s, p0) => { const b = makeBall(p0); b.v = { ...s.v }; b.w = { ...s.w }; b.kn = s.kn; let r = ''; const W = { wall: [], emit: (e) => { if (!r && ['goal', 'out', 'post'].includes(e)) r = e; } }; for (let t = 0; t < 2.5 && !r; t += DT * 2) step(b, DT * 2, W); return r === 'goal'; };
// o chute da história; `solto`: com a variação de quem repete, e na última estrela a bola pode ir para o outro lado
export function chuteD(d, solto, nv = 1) {
  const p0 = bolaD(d), [id, x, y, f, e, z = 0] = d.ref, faz = (dx, dy, l) => buildShot(id, p0, { x: (x + dx * Math.sign(x)) * l, y: Math.max(z ? 0.1 : 0.16, y + dy), z }, f, e, { x: 0, y: 0 });
  if (solto) for (let i = 0; i < 30; i++) { const l = nv === 3 && !d.so && Math.random() < 0.4 ? -1 : 1, s = applyError(faz(rand(-0.35, 0.2), z ? 0 : rand(-0.2, 0.3), l), 0.93, Math.hypot(p0.x, p0.z)); if (entra(s, p0)) return s; }
  return faz(0, 0, 1);
}
export const feitas = () => store.s.defesas || {};
// recomeça da primeira estrela que falta; quem já tem as três joga a mais difícil
export const sessaoDefesa = (d, demo) => ({ kind: 'defesa', dh: d, team: timeDe(d.adv), eu: timeDe(d.eu), craque: { eu: CRAQUES[d.id].bate, boots: CRAQUES[d.id].boots }, keeperOn: false, level: 1, env: d.env, left: TENTA, est0: feitas()[d.id] || 0, est: 0, nv: demo ? 1 : Math.min(3, (feitas()[d.id] || 0) + 1), demo: !!demo });
