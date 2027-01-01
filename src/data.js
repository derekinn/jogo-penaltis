// Catálogo: goleiros, times, itens da loja, desafios, missões e conquistas.
import { MAIS } from './desafios.js';
import { GRUPOS, daDiv } from './clubes.js';
// Homenagem a goleiros históricos. Os ids são os da primeira versão: os salvos dependem deles.
export const KEEPERS = [
  { id: 'tiao', jeito: 'calmo', name: 'Taffarel', reflex: 58, reach: 62, pos: 62, price: 0, bio: 'Brasil. Frio na hora dos pênaltis.', look: { skin: 0, hair: 'short', hairC: '#8a6236', beard: 'none', acc: 'none' }, kit: { a: '#2f8f6b', b: '#ffd21f', pat: 'chevron', shorts: '#17171c', socks: '#17171c' } },
  { id: 'iara', jeito: 'apressado', name: 'Casillas', reflex: 88, reach: 54, pos: 60, price: 2000, bio: 'Espanha. Reage antes de todo mundo.', look: { skin: 1, hair: 'short', hairC: '#2a1a12', beard: 'goatee', acc: 'none' }, kit: { a: '#e6d21c', b: '#17171c', pat: 'solid', shorts: '#17171c', socks: '#e6d21c' } },
  { id: 'beto', jeito: 'braco', name: 'Dida', reflex: 60, reach: 92, pos: 52, price: 3000, bio: 'Brasil. Braço comprido que chega na gaveta.', look: { skin: 4, hair: 'none', hairC: '#17100d', beard: 'none', acc: 'none' }, kit: { a: '#5d6773', b: '#17171c', pat: 'gradient', shorts: '#17171c', socks: '#5d6773' } },
  { id: 'valdir', jeito: 'leitor', name: 'Buffon', reflex: 56, reach: 66, pos: 95, price: 5000, bio: 'Itália. Já sabe onde a bola vai.', look: { skin: 1, hair: 'short', hairC: '#1c1310', beard: 'full', acc: 'none' }, kit: { a: '#d9a520', b: '#17171c', pat: 'pin', shorts: '#17171c', socks: '#d9a520' } },
  { id: 'polvo', jeito: 'adiantado', name: 'Neuer', reflex: 82, reach: 86, pos: 74, price: 10000, level: 6, bio: 'Alemanha. Sai do gol e fecha o ângulo.', look: { skin: 0, hair: 'short', hairC: '#cfa75c', beard: 'none', acc: 'none' }, kit: { a: '#28b9b0', b: '#0d3b4f', pat: 'bolt', shorts: '#0d3b4f', socks: '#28b9b0' } },
  { id: 'aurea', jeito: 'isca', name: 'Lev Yashin', reflex: 95, reach: 90, pos: 95, price: 25000, level: 12, bio: 'União Soviética. O Aranha Negra, o maior de todos.', look: { skin: 0, hair: 'short', hairC: '#3a2618', beard: 'none', acc: 'cap', accC: '#17171c' }, kit: { a: '#17171c', b: '#3a3d46', pat: 'solid', shorts: '#17171c', socks: '#17171c' } },
];
export const keeperById = (id) => KEEPERS.find((k) => k.id === id) || KEEPERS[0];

// Adversários: Série A, seleções e os gigantes de fora
export const TEAMS = GRUPOS.flatMap(daDiv);
export const CUP = ['Oitavas de final', 'Quartas de final', 'Semifinal', 'Final'];

export const SKINS = ['#f3cfb3', '#e0ac85', '#c48a5f', '#96613c', '#6b4228', '#452a1b'];
export const EYEC = ['#2c180c', '#5a3a1e', '#8a5a24', '#6d7a3a', '#3d7a55', '#5b7d8f', '#2f6fb0', '#7a8088'];
export const HAIRC = ['#17100d', '#3a2114', '#6b3d1e', '#b07a3a', '#e6c66e', '#b9b7b2', '#c43a2b', '#2e6bd6', '#e85aa0', '#2fae62'];
// tinta de cabelo: platinado e cores vivas primeiro
export const TINTAC = ['#efe3c0', '#e6c66e', '#d98a32', '#d8342c', '#ff5fa2', '#8a3fd1', '#2f7bff', '#19c3cf', '#39c26a', '#c6f032', '#ffffff', '#17100d'];
export const COLORS = ['#ffd21f', '#ff8a1f', '#e8402f', '#a3152f', '#ff6fa8', '#7a2bbd', '#1d3fc4', '#1c86d1', '#19b3c4', '#0f8a56', '#7bc62d', '#ffffff', '#c9ced6', '#5b6b78', '#17171c', '#7a4a24'];

const SEMANA = 'Complete as missões da semana';
// Itens compráveis por categoria. price 0 = já liberado.
// contas das peças que só se ganham. t é o progresso inteiro
const tres = (o) => Object.values(o || {}).filter((n) => n === 3).length, feitos = (t, de, ate) => [CHALLENGES.slice(de, ate).filter((c) => t.challenges[c.id]).length, ate - de], copas = (t) => (t.copa?.hist || []).filter((h) => h.f === 5).length, PESSOAIS = ['art', 'luv', 'cra', 'rev'];
export const titulos = (s, t) => (s.cups || 0) + copas(t) + (t.temp?.hist || []).filter((h) => h.pos === 1).length + Object.entries(t.carr?.tit || {}).reduce((a, [k, n]) => a + (PESSOAIS.includes(k) ? 0 : n), 0);
const pagsAlbum = (t) => (t.alb?.pg || 0).toString(2).split('1').length - 1;   // páginas completas do álbum: um bit para cada
export const SHOP = {
  // rosto e corpo: tudo liberado
  face: [{ id: 'oval', name: 'Oval', price: 0 }, { id: 'quad', name: 'Quadrado', price: 0 }, { id: 'redondo', name: 'Redondo', price: 0 }, { id: 'comprido', name: 'Comprido', price: 0 }, { id: 'triangulo', name: 'Queixo fino', price: 0 }],
  traco: [{ id: 'natural', name: 'Natural', price: 0 }, { id: 'suave', name: 'Suave', price: 0 }, { id: 'marcado', name: 'Marcado', price: 0 }],
  nose: [{ id: 'medio', name: 'Médio', price: 0 }, { id: 'fino', name: 'Fino', price: 0 }, { id: 'largo', name: 'Largo', price: 0 }, { id: 'arrebitado', name: 'Arrebitado', price: 0 }, { id: 'adunco', name: 'Osso alto', price: 0 }],
  mouth: [{ id: 'fino', name: 'Finos', price: 0 }, { id: 'medio', name: 'Médios', price: 0 }, { id: 'cheio', name: 'Cheios', price: 0 }],
  brow: [{ id: 'normal', name: 'Normal', price: 0 }, { id: 'fina', name: 'Fina', price: 0 }, { id: 'grossa', name: 'Grossa', price: 0 }, { id: 'reta', name: 'Reta', price: 0 }, { id: 'arqueada', name: 'Arqueada', price: 0 }, { id: 'curta', name: 'Curta', price: 0 }, { id: 'unida', name: 'Emendada', price: 0 }, { id: 'risco', name: 'Um risco', price: 0 }, { id: 'risco2', name: 'Dois riscos', price: 0 }, { id: 'risco3', name: 'Três riscos', price: 0 }, { id: 'riscoD', name: 'Risco nas duas', price: 0 }, { id: 'falha', name: 'Falha', price: 0 }],
  size: [{ id: 'baixo', name: '1,64 m', price: 0, k: 0.93 }, { id: 'mbaixo', name: '1,70 m', price: 0, k: 0.965 }, { id: 'medio', name: '1,76 m', price: 0, k: 1 }, { id: 'malto', name: '1,83 m', price: 0, k: 1.04 }, { id: 'alto', name: '1,90 m', price: 0, k: 1.08 }],
  build: [{ id: 'magro', name: 'Magro', price: 0 }, { id: 'medio', name: 'Médio', price: 0 }, { id: 'forte', name: 'Forte', price: 0 }, { id: 'robusto', name: 'Robusto', price: 0 }],
  stance: [{ id: 'cintura', name: 'Mãos na cintura', price: 0 }, { id: 'relaxada', name: 'Relaxada', price: 0 }, { id: 'quicando', name: 'Quicando', price: 600 }, { id: 'aberta', name: 'Pernas abertas', price: 1200 }, { id: 'cruzados', name: 'Braços cruzados', price: 400 }, { id: 'respira', name: 'Respira fundo', price: 600 }, { id: 'aquece', name: 'Aquecendo', price: 800 }],
  corrida: [{ id: 'normal', name: 'Direta', price: 0 }, { id: 'curtos', name: 'Passos curtos', price: 400 }, { id: 'saltos', name: 'Saltitante', price: 1000 }, { id: 'paradinha', name: 'Paradinha', price: 2000 }, { id: 'zigue', name: 'Zigue-zague', price: 1500 }, { id: 'giro', name: 'Com giro', price: 2200, level: 3 }],
  tat: [{ id: 'none', name: 'Nenhuma', price: 0 }, { id: 'nome', name: 'Nome e número', price: 400 }, { id: 'estrelas', name: 'Estrelas', price: 600 }, { id: 'tribal', name: 'Tribal', price: 1000 }, { id: 'ondas', name: 'Ondas', price: 1500 }, { id: 'geometrica', name: 'Mandala', price: 2000 }, { id: 'flores', name: 'Rosas', price: 2000 }],
  ear: [{ id: 'none', name: 'Nenhum', price: 0 }, { id: 'brilhante', name: 'Brilhante', price: 400, lugar: ['furo'] }, { id: 'diamante', name: 'Brinco de diamante', price: 15000, luxo: true, lugar: ['furo'] }, { id: 'argola', name: 'Argola', price: 400 }],
  // uniforme e escudo
  collar: [{ id: 'redonda', name: 'Redonda', price: 0 }, { id: 'v', name: 'Gola V', price: 0 }, { id: 'padre', name: 'Padre', price: 300 }, { id: 'polo', name: 'Polo', price: 600 }],
  slv: [{ id: 'curta', name: 'Curta', price: 0 }, { id: 'longa', name: 'Comprida', price: 0 }],
  cForma: [{ id: 'classico', name: 'Clássico', price: 0 }, { id: 'suico', name: 'Recortado', price: 0 }, { id: 'redondo', name: 'Redondo', price: 0 }, { id: 'losango', name: 'Losango', price: 0 }, { id: 'flamula', name: 'Flâmula', price: 0 }, { id: 'hexagono', name: 'Hexágono', price: 0 }],
  cDiv: [{ id: 'liso', name: 'Liso', price: 0 }, { id: 'metade', name: 'Metade', price: 0 }, { id: 'faixa', name: 'Faixa', price: 0 }, { id: 'listras', name: 'Listras', price: 0 }, { id: 'topo', name: 'Topo', price: 0 }, { id: 'cruz', name: 'Cruz', price: 0 }, { id: 'quartos', name: 'Quartos', price: 0 }],
  cSimb: [{ id: 'bola', name: 'Bola', price: 0 }, { id: 'sigla', name: 'Sigla', price: 0 }, { id: 'estrela', name: 'Estrela', price: 0 }, { id: 'raio', name: 'Raio', price: 0 }, { id: 'coroa', name: 'Coroa', price: 0 }, { id: 'sol', name: 'Sol', price: 0 }, { id: 'coracao', name: 'Coração', price: 0 }, { id: 'ancora', name: 'Âncora', price: 0 }, { id: 'nenhum', name: 'Nenhum', price: 0 }],
  pat: [
    { id: 'solid', name: 'Lisa', price: 0 }, { id: 'stripes', name: 'Listras', price: 0 }, { id: 'sash', name: 'Faixa diagonal', price: 400 },
    { id: 'hoops', name: 'Aros', price: 400 }, { id: 'half', name: 'Meio a meio', price: 600 }, { id: 'pin', name: 'Risca de giz', price: 800 },
    { id: 'chevron', name: 'Flecha', price: 1000 }, { id: 'gradient', name: 'Degradê', price: 1500 }, { id: 'check', name: 'Xadrez', price: 2000 },
    { id: 'wave', name: 'Calçadão', price: 2800, level: 4 }, { id: 'bolt', name: 'Relâmpago', price: 4000, level: 7 },
  ],
  boots: [
    { id: 'preta', name: 'Preta clássica', price: 0, a: '#18181b', b: '#ffffff' }, { id: 'branca', name: 'Branca', price: 250, a: '#f4f4f2', b: '#1d3fc4' },
    { id: 'canario', name: 'Canário', price: 800, a: '#ffd21f', b: '#0f8a56' }, { id: 'vulcao', name: 'Vulcão', price: 1200, a: '#ff4a1f', b: '#ffd21f' },
    { id: 'chiclete', name: 'Chiclete', price: 1700, a: '#ff6fa8', b: '#19b3c4' },
    { id: 'mata', name: 'Mata', price: 1000, a: '#0f6b45', b: '#c6f032' }, { id: 'praia', name: 'Praia', price: 1000, a: '#19b3c4', b: '#ffffff' }, { id: 'medida', name: 'Sob medida', price: 2200, livre: true, a: '#1d3fc4', b: '#ffd21f' }, { id: 'ouro', name: 'Pé de ouro', price: 5000, level: 8, a: '#d9a520', b: '#fff3c9' },
    { id: 'onix', name: 'Ônix e ouro', price: 30000, luxo: true, a: '#14151b', b: '#f2b632', lustro: true },
    { id: 'cromo', name: 'Cromada', price: 32000, luxo: true, a: '#74829a', b: '#1a1f28', lustro: true },
    { id: 'relampago', name: 'Relâmpago', premio: SEMANA, a: '#f7e017', b: '#5b1fd6' }, { id: 'esmeralda', name: 'Esmeralda', premio: SEMANA, a: '#00a878', b: '#e9c46a' },
    { id: 'derbi', name: 'Dérbi', premio: 'Complete as 3 fases do evento Semana do clássico', vai: 'evento', a: '#c8102e', b: '#ffffff', lustro: true, p: (s, t) => [t.evs?.classico?.f || 0, 3] },
    { id: 'figurinha', name: 'Figurinha', premio: 'Complete 3 páginas do álbum', vai: 'album', a: '#14b8a6', b: '#ffd21f', lustro: true, p: (s, t) => [pagsAlbum(t), 3] },
    { id: 'meteoro', name: 'Meteoro', premio: 'Complete o capítulo Profissional', vai: 'chs', a: '#4b1fa8', b: '#ff8a1f', p: (s, t) => feitos(t, 18, 33) },
    { id: 'dourada', name: 'Chuteira dourada', premio: 'Tire 3 estrelas em 18 gols dos Lances especiais', vai: 'lances3', a: '#eba312', b: '#fff0bd', lustro: true, p: (s, t) => [tres(t.lances), 18] },
    { id: 'quente', name: 'Pé quente', premio: 'Jogue o desafio do dia 30 dias seguidos', vai: 'dia', a: '#d8260f', b: '#ffc21f', lustro: true, p: (s, t) => [t.dia?.rec || 0, 30] },
    { id: 'elite', name: 'Elite', premio: 'Vença 10 disputas no Profissional ou no Lendário', vai: 'pen', a: '#101018', b: '#d9b24a', lustro: true, p: (s) => [s.duras, 10] },
    { id: 'alada', name: 'Alada', premio: 'Faça 15 gols seguidos', vai: 'pen', a: '#f4f6fb', b: '#2f6bff', asa: true, p: (s) => [s.bestStreak, 15] },
  ],
  // g: grupo na loja; pren: prende enfeites; raspa: tem lateral baixa, onde cabe desenho
  hair: [
    { id: 'short', name: 'Curto', price: 0, g: 'c', raspa: 1 }, { id: 'buzz', name: 'Raspado', price: 0, g: 'c', raspa: 1 }, { id: 'none', name: 'Careca', price: 0, g: 'c' }, { id: 'calvo', name: 'Calvo', price: 0, g: 'c' },
    { id: 'degrade', name: 'Degradê na régua', price: 250, g: 'c', raspa: 1 }, { id: 'topete', name: 'Topete', price: 400, g: 'c', raspa: 1 }, { id: 'franja', name: 'Franja', price: 250, g: 'c' }, { id: 'flat', name: 'Topo reto', price: 800, g: 'c', raspa: 1 },
    { id: 'mohawk', name: 'Moicano', price: 1000, g: 'c' }, { id: 'triangle', name: 'Cascão 2002', price: 2200, level: 5, g: 'c' },
    { id: 'afro', name: 'Black power', price: 0, g: 'k' }, { id: 'cachos', name: 'Cacheado', price: 0, g: 'k' }, { id: 'cachosD', name: 'Cachos com degradê', price: 600, g: 'k', raspa: 1 }, { id: 'twists', name: 'Twists', price: 800, g: 'k', pren: 1, raspa: 1 },
    { id: 'dreads', name: 'Dreads', price: 600, g: 'd', pren: 1 }, { id: 'dreadsC', name: 'Dreads curtos', price: 600, g: 'd', pren: 1 }, { id: 'dreadsG', name: 'Dreads grossos', price: 1000, g: 'd', pren: 1 }, { id: 'dreadsP', name: 'Dreads presos', price: 1000, g: 'd', pren: 1 },
    { id: 'dreadsD', name: 'Dreads de lado', price: 1500, g: 'd', pren: 1, raspa: 1 }, { id: 'dreadsM', name: 'Moicano de dreads', price: 2000, level: 4, g: 'd', pren: 1, raspa: 1 },
    { id: 'trancas', name: 'Tranças nagô', price: 800, g: 't', pren: 1 }, { id: 'trancasZ', name: 'Nagô zigue-zague', price: 1200, g: 't', pren: 1 }, { id: 'trancasP', name: 'Nagô com rabo', price: 1200, g: 't', pren: 1 },
    { id: 'boxeadora', name: 'Boxeadora', price: 1000, g: 't', pren: 1 }, { id: 'box', name: 'Box braids', price: 1500, g: 't', pren: 1 },
    { id: 'long', name: 'Comprido', price: 250, g: 'l' }, { id: 'solto', name: 'Ondulado', price: 400, g: 'l' }, { id: 'pony', name: 'Rabo de cavalo', price: 0, g: 'l' }, { id: 'bun', name: 'Coque', price: 250, g: 'l' }, { id: 'mullet', name: 'Mullet', price: 600, g: 'l', raspa: 1 }, { id: 'anos70', name: 'Anos 70', price: 600, g: 'l' },
  ],
  tinta: [
    { id: 'none', name: 'Uma cor só', price: 0 }, { id: 'pontas', name: 'Pontas', price: 250 }, { id: 'luzes', name: 'Luzes', price: 400 }, { id: 'mechas', name: 'Mechas largas', price: 400 }, { id: 'degrade', name: 'Degradê', price: 600 }, { id: 'raiz', name: 'Raiz escura', price: 400 },
    { id: 'frente', name: 'Só a frente', price: 400 }, { id: 'metade', name: 'Meio a meio', price: 800 }, { id: 'reflexo', name: 'Reflexo alinhado', price: 1000 }, { id: 'onca', name: 'Oncinha', price: 2000, level: 3 }, { id: 'arco', name: 'Arco-íris', price: 4000, level: 6 },
  ],
  enf: [{ id: 'none', name: 'Nada', price: 0 }, { id: 'aneis', name: 'Anéis de metal', price: 400 }, { id: 'contas', name: 'Miçangas', price: 400 }, { id: 'fio', name: 'Linha colorida', price: 250 }],
  risco: [{ id: 'none', name: 'Nenhum', price: 0 }, { id: 'um', name: 'Um risco', price: 100 }, { id: 'dois', name: 'Dois riscos', price: 150 }, { id: 'raio', name: 'Raio', price: 400 }, { id: 'onda', name: 'Onda', price: 400 }, { id: 'tribal', name: 'Tribal', price: 600 }, { id: 'estrela', name: 'Estrela', price: 600 }],
  pint: [
    { id: 'none', name: 'Nada', price: 0 }, { id: 'sardas', name: 'Sardas', price: 0 }, { id: 'guerra', name: 'Faixa no olho', price: 150 }, { id: 'listras', name: 'Listras', price: 250 }, { id: 'raio', name: 'Raio', price: 600 },
    { id: 'estrela', name: 'Estrela', price: 400 }, { id: 'coracao', name: 'Coração', price: 400 }, { id: 'metade', name: 'Torcida', price: 1000 },
  ],
  beard: [{ id: 'none', name: 'Sem barba', price: 0 }, { id: 'goatee', name: 'Cavanhaque', price: 0 }, { id: 'mustache', name: 'Bigode', price: 100 }, { id: 'full', name: 'Barba cheia', price: 100 }],
  acc: [
    { id: 'none', name: 'Nada', price: 0 }, { id: 'band', name: 'Faixa na testa', price: 300, lugar: ['testa'] }, { id: 'glasses', name: 'Óculos esportivos', price: 800, lugar: ['rosto'] }, { id: 'lupa', name: 'Óculos espelhados', price: 2000, lugar: ['rosto'] },
    { id: 'mask', name: 'Máscara de proteção', price: 1500, lugar: ['rosto'] }, { id: 'fita', name: 'Fita no nariz', price: 120 }, { id: 'tiara', name: 'Tiara', price: 150, lugar: ['testa', 'topo'] }, { id: 'cap', name: 'Boné', price: 600, lugar: ['testa', 'topo'] }, { id: 'bucket', name: 'Chapéu de pescador', price: 800, lugar: ['testa', 'topo'] }, { id: 'durag', name: 'Durag', price: 600, lugar: ['testa', 'topo'] }, { id: 'crown', name: 'Coroa', price: 12000, level: 10, lugar: ['topo'] },
    { id: 'coroaR', name: 'Coroa cravejada', price: 75000, luxo: true, lugar: ['topo'] },
    { id: 'louros', name: 'Coroa de louros', premio: 'Ganhe a Copa do Mundo', vai: 'copa', lugar: ['testa', 'topo'], p: (s, t) => [copas(t), 1] }, { id: 'aureola', name: 'Auréola', premio: 'Faça 8 defesas históricas', vai: 'defesas', p: (s, t) => [Object.values(t.defesas || {}).filter((n) => n > 0).length, 8] },
  ],
  extra: [{ id: 'none', name: 'Nada', price: 0 }, { id: 'wrist', name: 'Munhequeiras', price: 150 }, { id: 'captain', name: 'Braçadeira de capitão', price: 600, lugar: ['braco'] }, { id: 'sleeves', name: 'Manga térmica', price: 800 }, { id: 'pulseiras', name: 'Pulseiras', price: 250 }, { id: 'dedos', name: 'Fita nos dedos', price: 120 }, { id: 'relogio', name: 'Relógio de ouro', price: 38000, luxo: true }, { id: 'dourada', name: 'Braçadeira de ouro', premio: 'Vença 25 disputas de pênaltis', vai: 'pen', lugar: ['braco'], p: (s) => [s.wins, 25] }],
  perna: [{ id: 'none', name: 'Nada', price: 0 }, { id: 'fitas', name: 'Fita no meião', price: 120 }, { id: 'termica', name: 'Short térmico', price: 400 }, { id: 'joelheira', name: 'Joelheira', price: 400 }],
  // Meião: o tamanho é meiaH, o desenho é meia (entra por cima, na segunda cor) e a marca é marca
  meiaH: [{ id: 'baixo', name: 'Baixo', price: 0 }, { id: 'medio', name: 'Médio', price: 0 }, { id: 'alto', name: 'Alto', price: 0 }],
  meia: [{ id: 'lisa', name: 'Liso', price: 0 }, { id: 'faixas', name: 'Duas faixas', price: 0 }, { id: 'argolas', name: 'Listrado', price: 120 }, { id: 'lateral', name: 'Risca lateral', price: 120 }, { id: 'metade', name: 'Duas cores', price: 150 }, { id: 'degrade', name: 'Degradê', price: 250 }, { id: 'pontos', name: 'Bolinhas', price: 300 }, { id: 'zigue', name: 'Zigue-zague', price: 300 }, { id: 'losangos', name: 'Losangos', price: 400 }],
  marca: [{ id: 'none', name: 'Sem marca', price: 0 }, { id: 'adidas', name: 'adidas', price: 0 }, { id: 'nike', name: 'Nike', price: 0 }, { id: 'puma', name: 'Puma', price: 0 }],
  colar: [{ id: 'none', name: 'Nada', price: 0 }, { id: 'ouro', name: 'Corrente de ouro', price: 1500 }, { id: 'prata', name: 'Corrente de prata', price: 800 }, { id: 'cruz', name: 'Crucifixo', price: 1200 }, { id: 'bola', name: 'Pingente de bola', price: 2000 }, { id: 'contas', name: 'Colar de contas', price: 250 }, { id: 'diamante', name: 'Corrente de diamantes', price: 48000, luxo: true }, { id: 'medalha', name: 'Medalha de campeão', premio: 'Ganhe um título: copa, liga ou carreira', vai: 'mata', p: (s, t) => [titulos(s, t), 1] }],
  ball: [
    { id: 'classica', name: 'Clássica 70', price: 0 }, { id: 'capotao', name: 'Capotão', price: 600 }, { id: 'canarinho', name: 'Canarinho', price: 1000 },
    { id: 'espiral', name: 'Espiral', price: 1200 }, { id: 'cobogo', name: 'Cobogó', price: 1700 }, { id: 'melancia', name: 'Melancia', price: 2000 },
    { id: 'neon', name: 'Vaga-lume', price: 3200, level: 5 }, { id: 'galaxia', name: 'Galáxia', price: 4000, level: 7 }, { id: 'ouro', name: 'Bola de ouro', price: 15000, level: 11 },
    { id: 'diamante', name: 'Diamante', price: 50000, luxo: true },
    { id: 'magma', name: 'Magma', price: 45000, luxo: true },
    { id: 'vitral', name: 'Vitral', premio: SEMANA }, { id: 'onca', name: 'Onça-pintada', premio: SEMANA },
    { id: 'lenda', name: 'Lenda', premio: 'Complete o capítulo Lenda', vai: 'chs', p: (s, t) => feitos(t, 33, 48) },
    { id: 'praia', name: 'Bola de praia', premio: 'Faça 40 embaixadinhas sem deixar cair', vai: 'emba', p: (s, t) => [t.emba?.v === 2 ? t.emba.rec : 0, 40] }, { id: 'lata', name: 'Lataria', premio: 'Acerte 12 no mesmo desafio do travessão', vai: 'trave', p: (s, t) => [t.trave?.rec || 0, 12] },
    { id: 'confete', name: 'Confete', premio: 'Complete as 3 fases do evento Carnaval', vai: 'evento', p: (s, t) => [t.evs?.carnaval?.f || 0, 3] }, { id: 'retalhos', name: 'Retalhos', premio: 'Complete as 3 fases do evento Arraiá', vai: 'evento', p: (s, t) => [t.evs?.arraia?.f || 0, 3] },
    { id: 'poliglota', name: 'Poliglota', premio: 'Faça 10 gols com cada um dos 6 chutes', vai: 'tipos', p: (s) => [Object.values(s.byType).reduce((a, t) => a + Math.min(10, t.g), 0), 60] },
    { id: 'colecao', name: 'Colecionador', premio: 'Complete as 8 páginas do álbum', vai: 'album', p: (s, t) => [pagsAlbum(t), 8] },
    { id: 'realeza', name: 'Realeza', premio: 'Chegue à divisão Craque no Ranking da semana', vai: 'rank', p: (s, t) => [t.rank?.max || 0, 3] },
    { id: 'duelo', name: 'Olho no olho', premio: 'Vença 5 disputas ao vivo contra amigos', vai: 'vivo', p: (s, t) => [t.vivo?.v || 0, 5] }, { id: 'chamas', name: 'Em chamas', premio: 'Jogue o desafio do dia 7 dias seguidos', vai: 'dia', p: (s, t) => [t.dia?.rec || 0, 7] }, { id: 'milesimo', name: 'Milésimo', premio: 'Faça 1.000 gols', vai: 'serie', p: (s) => [s.goals, 1000] },
  ],
  trail: [
    { id: 'none', name: 'Sem rastro', price: 0 }, { id: 'vento', name: 'Vento', price: 0, c: ['#ffffff', '#cfe6ff'] }, { id: 'fogo', name: 'Fogo', price: 1500, c: ['#ffd21f', '#ff3a12'] },
    { id: 'gelo', name: 'Gelo', price: 1500, c: ['#e6fbff', '#28b7ff'] }, { id: 'bandeira', name: 'Verde e amarelo', price: 1700, c: ['#ffdf20', '#11a04f'] }, { id: 'arco', name: 'Arco-íris', price: 5000, level: 8, c: ['rainbow', 'rainbow'] },
    { id: 'cometa', name: 'Cometa', price: 25000, luxo: true, c: ['#ffffff', '#2fb4ff'], brilha: true, cauda: 1.9 },
    { id: 'prisma', name: 'Prisma', price: 42000, luxo: true, c: ['rainbow', 'rainbow'], brilha: true, cauda: 2.2 },
    { id: 'aurora', name: 'Aurora', premio: SEMANA, c: ['#b6ffd9', '#e0359b'] }, { id: 'ouropo', name: 'Ouro em pó', premio: SEMANA, c: ['#fff6c8', '#e09a00'] },
    { id: 'fogos', name: 'Fogos de artifício', premio: 'Complete as 3 fases do evento Virada na gaveta', vai: 'evento', c: ['#ffe27a', '#ff4fa0'], brilha: true, p: (s, t) => [t.evs?.virada?.f || 0, 3] },
    { id: 'miragem', name: 'Miragem', premio: 'Engane 15 vezes o goleiro que esperava outro chute', vai: 'pen', c: ['#c9fff4', '#ff4f9a'], brilha: true, p: (s) => [s.engana, 15] },
    { id: 'raio', name: 'Raio roxo', premio: 'Passe da rodada 10 na Sobrevivência', vai: 'sobre', c: ['#f3e2ff', '#8a2bff'], p: (s, t) => [t.sobre?.rec || 0, 10] },
    { id: 'estrelas', name: 'Poeira de estrelas', premio: 'Junte 60 estrelas nos Desafios', vai: 'chs3', c: ['#ffffff', '#ffcf4a'], brilha: true, p: (s, t) => [Object.values(t.challenges).reduce((a, v) => a + v, 0), 60] },
  ],
  grass: [
    { id: 'listrado', name: 'Listrado', price: 0 }, { id: 'xadrez', name: 'Xadrez', price: 600 }, { id: 'diagonal', name: 'Diagonal', price: 800 },
    { id: 'circulos', name: 'Círculos', price: 1500 }, { id: 'terrao', name: 'Terrão', price: 2000 }, { id: 'azul', name: 'Sintético azul', price: 3200, level: 6 }, { id: 'raios', name: 'Raios de sol', price: 28000, luxo: true },
  ],
  rede: [ // a rede dos dois gols que aparecem é a mesma malha: muda só a cor de cada ponto
    { id: 'branca', name: 'Branca', price: 0 }, { id: 'preta', name: 'Preta', price: 2000 }, { id: 'time', name: 'Cores do time', price: 12000, luxo: true }, { id: 'ouro', name: 'Rede de ouro', price: 35000, luxo: true }, { id: 'led', name: 'Rede de LED', price: 90000, luxo: true },
  ],
  gol: [ // festa do gol (efeitos.js)
    { id: 'papel', name: 'Papel picado', price: 0 }, { id: 'ouro', name: 'Chuva de ouro', price: 18000, luxo: true }, { id: 'sinal', name: 'Sinalizadores', price: 40000, luxo: true }, { id: 'show', name: 'Show de fogos', price: 65000, luxo: true },
    { id: 'labareda', name: 'Labaredas', price: 55000, luxo: true }, { id: 'titulo', name: 'Noite de título', price: 150000, luxo: true },
  ],
  stadium: [
    { id: 'maraca', name: 'Maracanã', price: 0, bio: 'Rio de Janeiro. Casa do Flamengo, redondo e com a cobertura branca.' },
    { id: 'vila', name: 'Vila Belmiro', price: 0, bio: 'Santos. Arquibancada colada no campo e refletor em torre.' },
    { id: 'varzea', name: 'Campão do Morro', price: 2000, bio: 'Várzea raiz, com as casas do morro olhando o jogo.' },
    { id: 'bombonera', name: 'La Bombonera', price: 4000, bio: 'Buenos Aires. Arquibancada quase em pé, que treme quando a torcida pula.' },
    { id: 'arena', name: 'Santiago Bernabéu', price: 5000, level: 4, bio: 'Madri. Casa do Real Madrid, todo coberto e com telão.' },
    { id: 'orla', name: 'Camp Nou', price: 8000, level: 7, bio: 'Barcelona. Um dos maiores do mundo, aberto para a cidade e o mar.' },
    { id: 'wembley', name: 'Wembley', price: 12000, level: 9, bio: 'Londres. Cadeiras vermelhas e o arco que se vê de longe.' },
  ],
  defesa: [ // o que o meu goleiro faz depois de pegar. O id é o nome do movimento em MOODS; `jeito` varia sozinho, como sempre foi
    { id: 'jeito', name: 'Do jeito dele', price: 0 }, { id: 'kahn', name: 'Punhos cerrados', de: 'Oliver Kahn', price: 0 }, { id: 'urro', name: 'Grito para a torcida', de: 'Pickford', price: 600 },
    { id: 'ceu', name: 'Aponta para o céu', de: 'Alisson', price: 800 }, { id: 'taffa', name: 'Ajoelha e ergue os braços', de: 'Taffarel', price: 1000 }, { id: 'desliza', name: 'Escorrega de joelhos', price: 1200 }, { id: 'dibu', name: 'Dancinha dos ombros', de: 'Dibu Martínez', price: 2000 },
  ],
  gloves: [
    { id: 'classica', name: 'Branca', price: 0, a: '#f2f2ee', b: '#1d3fc4' }, { id: 'laranja', name: 'Laranja', price: 300, a: '#ff7a1f', b: '#17171c' },
    { id: 'limao', name: 'Limão', price: 600, a: '#c6f032', b: '#17171c' }, { id: 'couro', name: 'Couro antigo', price: 1200, a: '#8a5a30', b: '#3b2413' }, { id: 'rosa', name: 'Rosa-choque', price: 1200, a: '#ff4f9a', b: '#ffffff' },
    { id: 'onix', name: 'Ônix e ouro', price: 20000, luxo: true, a: '#14151b', b: '#f2b632', lustro: true },
    { id: 'rubi', name: 'Rubi', price: 24000, luxo: true, a: '#b00f2c', b: '#ffc7d2', lustro: true },
    { id: 'brasa', name: 'Brasa', premio: SEMANA, a: '#e8331c', b: '#ffc21f' }, { id: 'cristal', name: 'Cristal', premio: SEMANA, a: '#9be8f5', b: '#6a2fd0' },
    { id: 'finalissima', name: 'Finalíssima', premio: 'Complete as 3 fases do evento Final de campeonato', vai: 'evento', a: '#1533b5', b: '#ffcf4a', p: (s, t) => [t.evs?.final?.f || 0, 3] },
    { id: 'zerada', name: 'Rede limpa', premio: 'Vença 5 disputas sem sofrer gol', vai: 'pen', a: '#dff3ff', b: '#0d3b8a', p: (s) => [s.limpas, 5] },
    { id: 'muralha', name: 'Muralha', premio: 'Faça 100 defesas', vai: 'gol', a: '#b9502c', b: '#e9dcc6', tijolo: true, p: (s) => [s.mySaves, 100] }, { id: 'aranha', name: 'Aranha Negra', premio: 'Tire 3 estrelas em 8 defesas históricas', vai: 'defesas3', a: '#141419', b: '#e8e8ee', teia: true, p: (s, t) => [tres(t.defesas), 8] },
  ],
  celeb: [ // `de`: o jogador que deixou a comemoração famosa
    { id: 'bracos', name: 'Braços abertos', price: 0 }, { id: 'soco', name: 'Soco no ar', price: 0 },
    { id: 'biquinho', name: 'Biquinho', de: 'Enzo Fernández', price: 0 }, { id: 'aberto', name: 'Olha pra mim', de: 'Bellingham', price: 0 },
    { id: 'silencio', name: 'Pedindo silêncio', price: 0 }, { id: 'protesto', name: 'Protesto', price: 0 }, { id: 'ceu', name: 'Aponta para o céu', de: 'Messi', price: 0 },
    { id: 'escudo', name: 'Bate no escudo', price: 250 }, { id: 'tempora', name: 'Dedo na têmpora', de: 'Rashford', price: 600 }, { id: 'aviao', name: 'Aviãozinho', price: 600 }, { id: 'orelha', name: 'Não estou ouvindo', price: 600 }, { id: 'continencia', name: 'Continência', price: 600 },
    { id: 'muque', name: 'Muque', de: 'Gabigol', price: 800 }, { id: 'coracao', name: 'Coração com as mãos', price: 800 }, { id: 'nana', name: 'Embala o bebê', de: 'Bebeto', price: 1000 }, { id: 'cruzados', name: 'Braços cruzados', de: 'Mbappé', price: 1000 }, { id: 'calma', name: 'Calma, tô aqui', de: 'Cristiano Ronaldo', price: 1000 },
    { id: 'joelhos', name: 'De joelhos', price: 1000 }, { id: 'frio', name: 'Que frio', de: 'Cole Palmer', price: 1000 }, { id: 'trava', name: 'Boca fechada', de: 'Gyökeres', price: 1200 }, { id: 'foto', name: 'Câmera', de: 'Son', price: 1200 },
    { id: 'medita', name: 'Meditação', de: 'Haaland', price: 1500 }, { id: 'gorila', name: 'Gorila', de: 'Endrick', price: 1700 }, { id: 'samba', name: 'Samba no pé', price: 2000 }, { id: 'robo', name: 'Robô', de: 'Peter Crouch', price: 2000 }, { id: 'passinho', name: 'Passinho', price: 2000 }, { id: 'flexao', name: 'Flexões', price: 2000 },
    { id: 'giro', name: 'Siuu', de: 'Cristiano Ronaldo', price: 2200 }, { id: 'lua', name: 'Passo da lua', price: 2200, level: 3 }, { id: 'peixinho', name: 'Peixinho', de: 'Klinsmann', price: 2800 }, { id: 'estrelinha', name: 'Estrelinha', price: 3200, level: 4 }, { id: 'mortal', name: 'Mortal para trás', price: 4000, level: 6 },
    { id: 'erguer', name: 'Ergue a taça', premio: 'Ganhe 3 títulos: copas, ligas ou carreira', vai: 'mata', p: (s, t) => [titulos(s, t), 3] },
  ],
};
// Coleção de luxo: para quem já tem quase tudo e não tinha no que gastar
export const LUXO = Object.entries(SHOP).flatMap(([c, l]) => l.filter((i) => i.luxo).map((i) => [c, i.id]));
// Saíram da loja por ficarem feias. Quem tinha comprado recebe as moedas de volta (store.limpo)
export const APOSENTADAS = { celeb: { mascara: 350, dab: 300, arqueiro: 500 } };
export const TIMES = [{ id: 'dia', name: 'Tarde de sol' }, { id: 'poente', name: 'Fim de tarde' }, { id: 'noite', name: 'Noite' }];
export const WEATHERS = [{ id: 'limpo', name: 'Céu limpo' }, { id: 'nublado', name: 'Nublado' }, { id: 'chuva', name: 'Chuva' }, { id: 'neblina', name: 'Neblina' }];
export const WINDS = [{ id: 'nenhum', name: 'Sem vento', v: 0 }, { id: 'fraco', name: 'Fraco', v: 4 }, { id: 'forte', name: 'Forte', v: 9 }];

// Desafios: setup descreve a cobrança; ok(k) recebe o resumo do chute. Os capítulos 2 e 3 estão em desafios.js.
const pen = { x: 0, z: 11 };
export const CHALLENGES = [
  { id: 'c1', name: 'Quebrando o gelo', desc: 'Faça 1 gol de pênalti.', ball: pen, lv: 0, k: 'tiao', tries: 3, need: 1, ok: (k) => k.goal, prize: 60 },
  { id: 'c2', name: 'Alvo na mira', desc: 'Acerte 3 alvos. Sem goleiro.', ball: pen, lv: -1, targets: 1, tries: 8, need: 3, ok: (k) => k.target, prize: 80 },
  { id: 'c3', name: 'Rente à grama', desc: 'Faça 2 gols rasteiros no canto.', ball: pen, lv: 0, k: 'tiao', tries: 5, need: 2, ok: (k) => k.goal && k.y < 0.6 && Math.abs(k.x) > 2.2, prize: 90 },
  { id: 'c4', name: 'Na gaveta', desc: 'Coloque 1 bola no ângulo superior.', ball: pen, lv: 1, k: 'tiao', tries: 5, need: 1, ok: (k) => k.goal && k.gaveta, prize: 100 },
  { id: 'c5', name: 'Por cima deles', desc: 'Faça 1 gol passando a bola por cima da barreira.', ball: { x: -2.5, z: 20 }, wall: 3, lv: 0, k: 'tiao', tries: 5, need: 1, ok: (k) => k.goal && k.over, prize: 120 },
  { id: 'c6', name: 'Três na conta', desc: 'Faça 3 gols seguidos.', ball: pen, lv: 1, k: 'iara', tries: 7, need: 3, row: true, ok: (k) => k.goal, prize: 140 },
  { id: 'c7', name: 'Com veneno', desc: 'Faça 2 gols com pelo menos 70 cm de curva.', ball: { x: 3, z: 20 }, wall: 3, lv: 1, k: 'tiao', tries: 6, need: 2, ok: (k) => k.goal && k.bend >= 0.7, prize: 160 },
  { id: 'c8', name: 'Sangue frio', desc: 'Marque 1 gol de cavadinha.', ball: pen, lv: 2, k: 'iara', tries: 5, need: 1, ok: (k) => k.goal && k.type === 'cavadinha', prize: 160 },
  { id: 'c9', name: 'Por baixo', desc: 'A barreira pula. Faça 1 gol rasteiro por baixo dela.', ball: { x: -1.5, z: 19 }, wall: 5, lv: 1, k: 'beto', tries: 6, need: 1, ok: (k) => k.goal && k.under, prize: 180 },
  { id: 'c10', name: 'Bomba', desc: 'Faça 2 gols acima de 110 km/h.', ball: { x: 1.5, z: 22 }, wall: 2, lv: 1, k: 'tiao', tries: 6, need: 2, ok: (k) => k.goal && k.kmh >= 110, prize: 200 },
  { id: 'c11', name: 'Contorno', desc: 'Faça 1 gol dando a volta por fora da barreira.', ball: { x: -5, z: 22 }, wall: 4, jump: true, lv: 1, k: 'tiao', tries: 6, need: 1, ok: (k) => k.goal && k.around, prize: 220 },
  { id: 'c12', name: 'Folha seca', desc: 'Faça 2 gols de folha seca.', ball: { x: -2, z: 24 }, wall: 4, lv: 2, k: 'beto', tries: 7, need: 2, ok: (k) => k.goal && k.type === 'folha', prize: 260 },
  { id: 'c13', name: 'Noite de chuva', desc: 'Faça 2 gols de falta no gramado molhado.', ball: { x: 5, z: 21 }, wall: 4, lv: 2, k: 'iara', env: { time: 'noite', weather: 'chuva' }, tries: 6, need: 2, ok: (k) => k.goal, prize: 280 },
  { id: 'c14', name: 'O Paredão', desc: 'Vença o Neuer 3 vezes em 5 pênaltis.', ball: pen, lv: 2, k: 'polvo', tries: 5, need: 3, ok: (k) => k.goal, prize: 320 },
  { id: 'c15', name: 'Do meio da rua', desc: 'Faça 1 gol a 32 metros.', ball: { x: 0, z: 32 }, wall: 3, lv: 2, k: 'tiao', tries: 6, need: 1, ok: (k) => k.goal, prize: 340 },
  { id: 'c16', name: 'Vento contra', desc: 'Faça 2 gols com vento forte de lado.', ball: { x: 0, z: 23 }, wall: 4, lv: 2, k: 'valdir', wind: 9, tries: 7, need: 2, ok: (k) => k.goal, prize: 380 },
  { id: 'c17', name: 'Duas gavetas', desc: 'Coloque 2 bolas no ângulo contra goleiro profissional.', ball: pen, lv: 3, k: 'beto', tries: 7, need: 2, ok: (k) => k.goal && k.gaveta, prize: 450 },
  { id: 'c18', name: 'O Aranha Negra', desc: 'Faça 2 gols de falta no Lev Yashin.', ball: { x: -3, z: 21 }, wall: 5, lv: 2, k: 'aurea', env: { time: 'noite', weather: 'limpo' }, tries: 8, need: 2, ok: (k) => k.goal, prize: 800 },
  ...MAIS,
];

export const MISSIONS = [
  { id: 'gols', ev: 'goal', n: 8, t: 'Faça 8 gols', c: 180 }, { id: 'pen', ev: 'goalPen', n: 5, t: 'Faça 5 gols de pênalti', c: 150 },
  { id: 'fk', ev: 'goalFk', n: 4, t: 'Faça 4 gols de falta', c: 210 }, { id: 'gav', ev: 'gaveta', n: 2, t: 'Coloque 2 bolas na gaveta', c: 220 },
  { id: 'curva', ev: 'type:curva', n: 3, t: 'Marque 3 vezes com chute de curva', c: 210 }, { id: 'folha', ev: 'type:folha', n: 2, t: 'Marque 2 vezes de folha seca', c: 220 },
  { id: 'cava', ev: 'type:cavadinha', n: 1, t: 'Marque de cavadinha', c: 210 }, { id: 'def', ev: 'mySave', n: 3, t: 'Defenda 3 cobranças', c: 180 },
  { id: 'vit', ev: 'win', n: 1, t: 'Vença uma disputa de pênaltis', c: 220 }, { id: 'alvo', ev: 'target', n: 6, t: 'Acerte 6 alvos', c: 150 },
  { id: 'over', ev: 'over', n: 2, t: 'Faça 2 gols por cima da barreira', c: 220 }, { id: 'chutes', ev: 'kick', n: 20, t: 'Bata 20 cobranças', c: 140 },
];
// Missões da semana: uma de cada grupo (bater, defender, disputar), iguais para todo mundo. A última coluna é o grupo.
export const SEMANAIS = [
  ['gols', 'goal', 30, 'Faça 30 gols', 300, 0], ['gav', 'gaveta', 8, 'Coloque 8 bolas na gaveta', 360, 0], ['fk', 'goalFk', 15, 'Faça 15 gols de falta', 340, 0], ['longe', 'longe', 5, 'Faça 5 gols a mais de 25 metros', 360, 0],
  ['veneno', 'veneno', 5, 'Faça 5 gols com 1 metro de curva', 360, 0], ['cab', 'cab', 8, 'Faça 8 gols de cabeça', 350, 0], ['trave', 'trave', 10, 'Acerte o travessão 10 vezes', 350, 0], ['over', 'over', 8, 'Faça 8 gols por cima da barreira', 360, 0],
  ['def', 'mySave', 20, 'Defenda 20 cobranças', 320, 1], ['rast', 'rasteira', 12, 'Defenda 12 bolas rasteiras', 340, 1], ['dfk', 'defFalta', 6, 'Defenda 6 cobranças de falta', 340, 1], ['cra', 'craque', 2, 'Pare o craque 2 vezes no modo goleiro', 360, 1], ['agar', 'agarrou', 8, 'Agarre 8 bolas sem dar rebote', 340, 1],
  ['vit', 'win', 4, 'Vença 4 disputas', 340, 2], ['sel', 'winSel', 2, 'Vença 2 disputas por uma seleção', 340, 2], ['lig', 'winLig', 3, 'Vença 3 partidas da temporada', 360, 2], ['copa', 'winCopa', 3, 'Vença 3 fases da copa', 360, 2], ['chs', 'chs', 3, 'Complete 3 desafios', 320, 2],
].map(([id, ev, n, t, c, g]) => ({ id: 's_' + id, ev, n, t, c, g }));
// Como cumprir cada missão, pelo que ela conta. O caminho até o jogo está em atalhos.js
export const COMO = {
  goal: 'Vale em qualquer modo. O botão abre a série de faltas.', goalPen: 'Numa disputa de pênaltis.', goalFk: 'Na série de faltas.', gaveta: 'No canto de cima do gol, em qualquer modo.', longe: 'Cinco faltas de longe, uma atrás da outra.',
  veneno: 'Falta com o chute de curva. Desenhe um arco bem aberto.', cab: 'Cruze a bola na área e toque na hora certa para cabecear.', trave: 'No desafio do travessão.', over: 'Falta com barreira. Passe a bola por cima dela.',
  'type:curva': 'Falta com o chute de curva.', 'type:folha': 'Falta com a folha seca.', 'type:cavadinha': 'Pênalti com a cavadinha.', kick: 'Toda cobrança conta, com gol ou sem gol.', target: 'No treino, com alvos no gol e sem goleiro.',
  mySave: 'No modo goleiro.', rasteira: 'No modo goleiro, as bolas que vêm no chão.', defFalta: 'No modo goleiro. As faltas aparecem a partir da sexta bola.', craque: 'No modo goleiro. O craque bate a 10ª bola, a 20ª e assim por diante.', agarrou: 'No modo goleiro. Chegue cedo e com as mãos na bola.',
  win: 'Numa disputa de pênaltis.', winSel: 'Na Copa do Mundo você joga com uma seleção.', winLig: 'Na temporada, com o seu time.', winCopa: 'Na Copa do Mundo. Cada vitória conta.', chs: 'São os da tela Desafios. Jogar abre o próximo, e repetir um que você já venceu também conta.',
};
// Prêmios exclusivos, um por semana, nesta ordem
export const DA_SEMANA = [['ball', 'vitral'], ['trail', 'aurora'], ['boots', 'relampago'], ['gloves', 'brasa'], ['ball', 'onca'], ['trail', 'ouropo'], ['boots', 'esmeralda'], ['gloves', 'cristal']];
export const ACHIEVEMENTS = [
  { id: 'a1', vai: 'pen', name: 'Primeiro grito', desc: 'Faça seu primeiro gol', p: (s) => [s.goals, 1], c: 30 },
  { id: 'a2', vai: 'serie', name: 'Artilheiro', desc: 'Faça 50 gols', p: (s) => [s.goals, 50], c: 200 },
  { id: 'a3', vai: 'serie', name: 'Centurião', desc: 'Faça 200 gols', p: (s) => [s.goals, 200], c: 600 },
  { id: 'a4', vai: 'serie', name: 'Onde a coruja dorme', desc: 'Coloque 10 bolas na gaveta', p: (s) => [s.gaveta, 10], c: 200 },
  { id: 'a5', vai: 'pen', name: 'Embalado', desc: 'Faça 5 gols seguidos', p: (s) => [s.bestStreak, 5], c: 120 },
  { id: 'a6', vai: 'pen', name: 'Imparável', desc: 'Faça 10 gols seguidos', p: (s) => [s.bestStreak, 10], c: 350 },
  { id: 'a7', vai: 'serie', name: 'Cobrador oficial', desc: 'Faça 25 gols de falta', p: (s) => [s.fkGoals, 25], c: 300 },
  { id: 'a8', vai: 'rua', name: 'Do meio da rua', desc: 'Faça um gol a mais de 30 metros', p: (s) => [Math.floor(s.farGoal), 30], c: 200 },
  { id: 'a9', vai: 'forte', name: 'Radar quebrado', desc: 'Faça um gol a mais de 120 km/h', p: (s) => [Math.floor(s.topSpeed), 120], c: 200 },
  { id: 'a10', vai: 'arco', name: 'Veneno puro', desc: 'Faça um gol com 2 metros de curva', p: (s) => [Math.floor(s.topBend * 10) / 10, 2], c: 250 },
  { id: 'a11', vai: 'cavadinha', name: 'Abusado', desc: 'Faça 5 gols de cavadinha', p: (s) => [s.byType.cavadinha.g, 5], c: 200 },
  { id: 'a12', vai: 'folha', name: 'Herdeiro da folha seca', desc: 'Faça 15 gols de folha seca', p: (s) => [s.byType.folha.g, 15], c: 400 },
  { id: 'a13', vai: 'tipos', name: 'Repertório completo', desc: 'Marque com os 6 tipos de chute', p: (s) => [Object.values(s.byType).filter((t) => t.g).length, 6], c: 250 },
  { id: 'a14', vai: 'gol', name: 'Paredão', desc: 'Defenda 15 cobranças', p: (s) => [s.mySaves, 15], c: 200 },
  { id: 'a15', vai: 'pen', name: 'Mata-mata', desc: 'Vença 5 disputas de pênaltis', p: (s) => [s.wins, 5], c: 250 },
  { id: 'a16', vai: 'mata', name: 'Taça na mão', desc: 'Conquiste a copa', p: (s) => [s.cups, 1], c: 600 },
  { id: 'a17', vai: 'chs', name: 'Mestre dos desafios', desc: 'Complete os 18 desafios da Base', p: (s, st) => [Object.keys(st.challenges).length, 18], c: 1000 },
  { id: 'a18', vai: 'serie', name: 'Resistente', desc: 'Chegue à fase 10 na série de faltas', p: (s) => [s.bestSeries, 10], c: 400 },
  { id: 'a19', vai: 'trave', name: 'Metalúrgico', desc: 'Acerte o travessão 30 vezes no desafio', p: (s, st) => [st.trave?.n || 0, 30], c: 250 },
  { id: 'a20', vai: 'trave', name: 'Régua no pé', desc: 'Acerte 10 no mesmo desafio do travessão', p: (s, st) => [st.trave?.rec || 0, 10], c: 400 },
  { id: 'a21', vai: 'chs', name: 'Lenda da gaveta', desc: 'Complete os 48 desafios', p: (s, st) => [Object.keys(st.challenges).length, 48], c: 2500 },
  { id: 'a22', vai: 'chs3', name: 'Caçador de estrelas', desc: 'Junte 100 estrelas nos desafios', p: (s, st) => [Object.values(st.challenges).reduce((a, v) => a + v, 0), 100], c: 1200 },
  { id: 'a23', vai: 'sobre', name: 'Casca grossa', desc: 'Passe da rodada 15 na Sobrevivência', p: (s, st) => [st.sobre?.rec || 0, 15], c: 800 },
  { id: 'a24', vai: 'emba', name: 'Dono da bola', desc: 'Faça 50 embaixadinhas sem deixar cair', p: (s, st) => [st.emba?.v === 2 ? st.emba.rec : 0, 50], c: 500 },
  { id: 'a25', vai: 'gol', name: 'Fechou o gol', desc: 'Faça 10 defesas no mesmo jogo do modo goleiro', p: (s, st) => [st.gol?.rec || 0, 10], c: 300 },
  { id: 'a26', vai: 'gol', name: 'Muralha', desc: 'Faça 25 defesas no mesmo jogo do modo goleiro', p: (s, st) => [st.gol?.rec || 0, 25], c: 900 },
  { id: 'a27', vai: 'jogada', name: 'Jogada ensaiada', desc: 'Faça 8 gols no mesmo jogo das jogadas de falta', p: (s, st) => [st.jog?.rec || 0, 8], c: 300 },
  { id: 'a28', vai: 'jogada', name: 'Testa de ferro', desc: 'Faça 25 gols de cabeça', p: (s, st) => [st.jog?.cab || 0, 25], c: 500 },
  { id: 'a29', vai: 'liga', name: 'Subiu', desc: 'Suba para o Mundial na temporada', p: (s, st) => [(st.temp?.hist || []).some((h) => h.div > 0 && h.div < 4 && h.pos <= 2) ? 1 : 0, 1], c: 400 },
  { id: 'a30', vai: 'liga', name: 'Campeão brasileiro', desc: 'Ganhe a Série A na temporada', p: (s, st) => [(st.temp?.hist || []).some((h) => h.div === 1 && h.pos === 1) ? 1 : 0, 1], c: 1200 },
  { id: 'a32', vai: 'liga', so: (st) => st.temp?.div === 4, name: 'Dono da seleção', desc: 'Ganhe a Copa das Seleções na temporada', p: (s, st) => [(st.temp?.hist || []).some((h) => h.div === 4 && h.pos === 1) ? 1 : 0, 1], c: 1800 },
  { id: 'a33', vai: 'copa', name: 'Mata-mata', desc: 'Chegue às quartas da Copa do Mundo', p: (s, st) => [(st.copa?.hist || []).some((h) => h.f >= 2) || (st.copa?.r || 0) > 3 ? 1 : 0, 1], c: 500 },
  { id: 'a35', vai: 'lances', name: 'De almanaque', desc: 'Faça o gol em 18 lances especiais', p: (s, st) => [Object.values(st.lances || {}).filter((n) => n > 0).length, 18], c: 800 },
  { id: 'a36', vai: 'lances3', name: 'Peça de museu', desc: 'Tire 3 estrelas em 18 lances especiais', p: (s, st) => [Object.values(st.lances || {}).filter((n) => n === 3).length, 18], c: 3000 },
  { id: 'a37', vai: 'defesas', name: 'Milagreiro', desc: 'Faça 8 defesas históricas', p: (s, st) => [Object.values(st.defesas || {}).filter((n) => n > 0).length, 8], c: 800 },
  { id: 'a38', vai: 'defesas3', name: 'Santo do gol', desc: 'Tire 3 estrelas em 8 defesas históricas', p: (s, st) => [Object.values(st.defesas || {}).filter((n) => n === 3).length, 8], c: 2500 },
  { id: 'a34', vai: 'copa', name: 'A taça é nossa', desc: 'Ganhe a Copa do Mundo', p: (s, st) => [(st.copa?.hist || []).some((h) => h.f === 5) ? 1 : 0, 1], c: 3000 },
  { id: 'a40', vai: 'caderno', name: 'Olheiro', desc: 'Descubra o ponto fraco dos seis goleiros', p: (s, st) => [Object.values(st.fracos || {}).filter((n) => n > 1).length, 6], c: 600 },
  { id: 'a39', vai: 'lendario', name: 'Derrubou a lenda', desc: 'Vença uma disputa no nível Lendário', p: (s) => [s.lenda || 0, 1], c: 800 },
  { id: 'a31', vai: 'liga', name: 'Campeão do mundo', desc: 'Ganhe o Mundial de Clubes na temporada', p: (s, st) => [(st.temp?.hist || []).some((h) => !h.div && h.pos === 1) ? 1 : 0, 1], c: 2500 },
];

// Peças com `p` não se vendem: saem sozinhas quando a conta fecha. A ordem é a da lista em Conquistas, da mais fácil para a mais difícil.
export const PREMIOS = [['ball', 'chamas'], ['boots', 'quente'], ['colar', 'medalha'], ['trail', 'raio'], ['ball', 'duelo'], ['ball', 'realeza'], ['boots', 'figurinha'], ['trail', 'fogos'], ['ball', 'confete'], ['boots', 'derbi'], ['ball', 'retalhos'], ['gloves', 'finalissima'], ['boots', 'meteoro'], ['acc', 'aureola'], ['boots', 'alada'], ['ball', 'lata'], ['ball', 'praia'], ['celeb', 'erguer'], ['extra', 'dourada'], ['gloves', 'muralha'], ['trail', 'estrelas'], ['acc', 'louros'], ['gloves', 'aranha'], ['ball', 'lenda'], ['boots', 'dourada'], ['ball', 'milesimo'], ['ball', 'colecao'], ['gloves', 'zerada'], ['trail', 'miragem'], ['ball', 'poliglota'], ['boots', 'elite']];

// Acessórios que se somam. O que está vestido fica num texto só, como 'wrist+captain'; 'none' é nada.
// Dois itens com o mesmo `lugar` não cabem juntos: o que entra tira o outro.
export const SOMA = ['extra', 'acc', 'ear', 'enf', 'perna'];
export const lista = (v) => (!v || v === 'none' ? [] : String(v).split('+'));
const junta = (cat, ids) => SHOP[cat].filter((i) => i.id !== 'none' && ids.includes(i.id)).map((i) => i.id).join('+') || 'none';   // sempre na ordem da loja
const cabe = (cat, a, b) => { const L = (id) => SHOP[cat].find((i) => i.id === id)?.lugar || []; return !L(a).some((x) => L(b).includes(x)); };
export const alterna = (cat, v, id) => { const l = lista(v); return id === 'none' ? 'none' : junta(cat, l.includes(id) ? l.filter((x) => x !== id) : [...l.filter((x) => cabe(cat, x, id)), id]); };
export const confere = (cat, v, pode = () => true) => junta(cat, lista(v).filter(pode).reduce((l, id) => (l.every((x) => cabe(cat, x, id)) ? [...l, id] : l), []));
