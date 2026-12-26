// Clubes reais: nome, cores e desenho da camisa. O escudo é do jogo, no estilo do vestiário, e não o oficial.
import { escudoDe, siglaDe } from './escudo.js';

// Divisões da temporada, da mais alta para a mais baixa. Elencos de 2027.
export const DIVS = [
  { nome: 'Mundial de Clubes', curto: 'Mundial', nivel: [2, 3], cob: 26, vit: 140, taca: 3000 },
  { nome: 'Série A', curto: 'Série A', nivel: [1, 2], cob: 16, vit: 100, taca: 2000 },
  { nome: 'Série B', curto: 'Série B', nivel: [1, 1], cob: 9, vit: 75, taca: 1000 },
  { nome: 'Série C', curto: 'Série C', nivel: [0, 1], cob: 4, vit: 55, taca: 600 },
];
const V = '#c8102e', P = '#16161a', B = '#ffffff';
// id, nome, sigla, força, estampa, cor 1, cor 2, cor 3, calção, meião, forma do escudo, fundo do escudo, cores do escudo, goleiro, estádio
const L = [[
  ['rma', 'Real Madrid', 'RMA', 96, 'solid', B, '#c9a23a', B, B, B, 'redondo', 'faixa', B, '#c9a23a', '#1f2f6b', 'iara', 'arena'],
  ['bar', 'Barcelona', 'BAR', 95, 'stripes', '#154284', '#a5123f', '#edbb00', '#154284', '#154284', 'suico', 'listras', '#154284', '#a5123f', '#ffd21f', 'aurea', 'orla'],
  ['bay', 'Bayern de Munique', 'BAY', 93, 'solid', '#dc052d', B, B, '#dc052d', '#dc052d', 'redondo', 'liso', '#dc052d', B, B, 'polvo'],
  ['psg', 'Paris Saint-Germain', 'PSG', 94, 'centro', '#0b2350', '#d8102f', B, '#0b2350', '#0b2350', 'redondo', 'liso', '#0b2350', '#d8102f', B, 'polvo'],
  ['mci', 'Manchester City', 'MCI', 94, 'solid', '#6cabdd', B, B, B, '#6cabdd', 'redondo', 'metade', '#6cabdd', '#8fc3ea', '#10204a', 'aurea', 'wembley'],
  ['liv', 'Liverpool', 'LIV', 93, 'solid', '#c8102e', B, B, '#c8102e', '#c8102e', 'classico', 'liso', '#c8102e', B, '#ffd21f', 'polvo', 'wembley'],
  ['ars', 'Arsenal', 'ARS', 93, 'mangas', '#db0f23', B, B, B, '#db0f23', 'classico', 'topo', '#db0f23', '#12305c', B, 'valdir', 'wembley'],
  ['juv', 'Juventus', 'JUV', 89, 'stripes', B, P, P, B, B, 'flamula', 'listras', B, P, '#c9a23a', 'valdir'],
  ['mil', 'Milan', 'MIL', 89, 'stripes', '#c4122f', P, B, B, P, 'suico', 'listras', '#c4122f', P, B, 'beto'],
  ['int', 'Inter de Milão', 'INT', 91, 'stripes', '#0b56a4', P, B, P, P, 'redondo', 'liso', '#0b56a4', P, B, 'valdir'],
  ['bvb', 'Borussia Dortmund', 'BVB', 89, 'solid', '#fde100', P, P, P, '#fde100', 'redondo', 'liso', '#fde100', P, P, 'polvo'],
  ['boc', 'Boca Juniors', 'BOC', 86, 'faixaH', '#103f8c', '#f5c400', B, '#103f8c', '#103f8c', 'classico', 'topo', '#103f8c', '#f5c400', '#f5c400', 'beto', 'bombonera'],
  ['riv', 'River Plate', 'RIV', 86, 'sash', B, '#e2001a', P, P, B, 'flamula', 'faixa', B, '#e2001a', P, 'iara'],
  ['aja', 'Ajax', 'AJA', 85, 'centro', B, '#d2122e', '#d2122e', B, B, 'redondo', 'metade', B, '#d2122e', P, 'beto'],
  ['ben', 'Benfica', 'BEN', 87, 'solid', '#e20613', B, B, B, '#e20613', 'suico', 'faixa', '#e20613', B, '#ffd21f', 'valdir'],
], [
  ['fla', 'Flamengo', 'FLA', 93, 'hoops', '#c4161c', P, B, B, '#c4161c', 'classico', 'topo', '#c4161c', P, B, 'aurea', 'maraca'],
  ['pal', 'Palmeiras', 'PAL', 91, 'solid', '#0b6b3a', B, B, B, '#0b6b3a', 'redondo', 'liso', '#0b6b3a', B, B, 'polvo'],
  ['cru', 'Cruzeiro', 'CRU', 86, 'solid', '#1846a3', B, B, B, B, 'redondo', 'liso', '#1846a3', B, B, 'beto'],
  ['flu', 'Fluminense', 'FLU', 84, 'tri', '#7d1a35', '#0f7a45', B, B, B, 'classico', 'listras', '#7d1a35', '#0f7a45', B, 'valdir', 'maraca'],
  ['cam', 'Atlético-MG', 'CAM', 82, 'stripes', P, B, B, P, B, 'classico', 'listras', P, B, '#ffcf33', 'tiao'],
  ['sao', 'São Paulo', 'SAO', 82, 'peito', B, '#e30613', P, B, B, 'losango', 'topo', B, '#e30613', P, 'valdir'],
  ['cor', 'Corinthians', 'COR', 82, 'solid', B, P, P, P, B, 'redondo', 'liso', B, P, P, 'beto'],
  ['san', 'Santos', 'SAN', 80, 'solid', B, P, P, B, B, 'suico', 'listras', B, P, '#ffcf33', 'tiao', 'vila'],
  ['vas', 'Vasco da Gama', 'VAS', 80, 'sash', P, B, '#c4161c', P, P, 'classico', 'faixa', P, B, '#e2001a', 'iara'],
  ['gre', 'Grêmio', 'GRE', 81, 'tri', '#0d80bf', P, B, P, B, 'redondo', 'listras', '#0d80bf', P, B, 'polvo'],
  ['bah', 'Bahia', 'BAH', 82, 'peito', B, '#0a4fa3', '#e2001a', '#0a4fa3', '#e2001a', 'redondo', 'metade', '#0a4fa3', '#e2001a', B, 'iara'],
  ['mir', 'Mirassol', 'MIR', 81, 'solid', '#fbd116', '#0b7a3c', '#0b7a3c', '#fbd116', '#fbd116', 'classico', 'topo', '#fbd116', '#0b7a3c', '#0b5a2c', 'beto'],
  ['rbb', 'Bragantino', 'RBB', 79, 'solid', B, '#d2122e', P, B, B, 'suico', 'topo', B, '#d2122e', P, 'iara'],
  ['for', 'Fortaleza', 'FOR', 78, 'tri3', '#0b3f94', '#d8102f', B, '#0b3f94', '#0b3f94', 'classico', 'topo', '#0b3f94', '#d8102f', B, 'beto'],
  ['cap', 'Athletico-PR', 'CAP', 79, 'stripes', '#c4161c', P, B, P, P, 'losango', 'listras', '#c4161c', P, B, 'polvo'],
  ['cfc', 'Coritiba', 'CFC', 76, 'peito', B, '#00623b', '#00623b', P, B, 'redondo', 'liso', '#00623b', B, B, 'tiao'],
  ['vit', 'Vitória', 'VIT', 76, 'hoops', '#d2122e', P, B, P, P, 'classico', 'listras', '#d2122e', P, B, 'iara'],
  ['jve', 'Juventude', 'JVE', 75, 'stripes', '#0b7a3c', B, B, B, '#0b7a3c', 'suico', 'listras', '#0b7a3c', B, P, 'valdir'],
  ['nov', 'Novorizontino', 'NOV', 75, 'stripes', '#fbd116', P, B, P, '#fbd116', 'classico', 'listras', '#fbd116', P, B, 'tiao'],
  ['vil', 'Vila Nova', 'VIL', 74, 'solid', '#d2122e', B, B, B, '#d2122e', 'suico', 'topo', '#d2122e', B, P, 'beto'],
], [
  ['bot', 'Botafogo', 'BOT', 79, 'stripes', P, B, B, P, '#8a8f98', 'classico', 'liso', P, B, B, 'valdir'],
  ['sci', 'Internacional', 'INT', 79, 'solid', '#d2091b', B, B, B, B, 'redondo', 'liso', '#d2091b', B, B, 'tiao'],
  ['rem', 'Remo', 'REM', 72, 'solid', '#12254d', B, B, B, '#12254d', 'classico', 'liso', '#12254d', B, B, 'iara'],
  ['cha', 'Chapecoense', 'CHA', 72, 'solid', '#00853f', B, B, '#00853f', '#00853f', 'redondo', 'topo', '#00853f', B, B, 'beto'],
  ['cea', 'Ceará', 'CEA', 74, 'stripes', P, B, B, P, P, 'suico', 'listras', P, B, '#ffcf33', 'valdir'],
  ['spt', 'Sport', 'SPT', 74, 'hoops', '#d2091b', P, '#ffcf33', P, P, 'classico', 'topo', P, '#d2091b', '#ffcf33', 'iara'],
  ['cri', 'Criciúma', 'CRI', 72, 'solid', '#ffd400', P, B, P, '#ffd400', 'suico', 'listras', '#ffd400', P, B, 'tiao'],
  ['goi', 'Goiás', 'GOI', 73, 'solid', '#00693c', B, B, B, '#00693c', 'redondo', 'faixa', '#00693c', B, P, 'beto'],
  ['crb', 'CRB', 'CRB', 70, 'stripes', '#d2091b', B, B, '#d2091b', B, 'classico', 'metade', '#d2091b', B, P, 'tiao'],
  ['cui', 'Cuiabá', 'CUI', 71, 'solid', '#006c3b', '#ffd400', '#ffd400', '#006c3b', '#006c3b', 'hexagono', 'metade', '#006c3b', '#ffd400', B, 'valdir'],
  ['acg', 'Atlético-GO', 'ACG', 72, 'hoops', '#d2091b', P, B, B, P, 'suico', 'topo', '#d2091b', P, B, 'iara'],
  ['ope', 'Operário-PR', 'OPE', 69, 'stripes', B, P, P, P, B, 'redondo', 'listras', B, P, '#d2091b', 'tiao'],
  ['ath', 'Athletic', 'ATH', 68, 'stripes', P, B, B, P, P, 'losango', 'metade', P, B, '#ffcf33', 'beto'],
  ['bsp', 'Botafogo-SP', 'BSP', 68, 'peito', B, '#d2091b', P, P, B, 'classico', 'topo', B, '#d2091b', P, 'tiao'],
  ['nau', 'Náutico', 'NAU', 70, 'stripes', '#d2091b', B, B, B, '#d2091b', 'suico', 'listras', '#d2091b', B, P, 'iara'],
  ['sbe', 'São Bernardo', 'SBE', 68, 'solid', '#ffd400', P, P, P, '#ffd400', 'hexagono', 'topo', '#ffd400', P, P, 'tiao'],
], [
  ['ava', 'Avaí', 'AVA', 68, 'stripes', '#0072bc', B, B, '#0072bc', B, 'suico', 'listras', '#0072bc', B, P, 'beto'],
  ['lon', 'Londrina', 'LON', 65, 'solid', '#5fb7e6', B, B, B, '#5fb7e6', 'redondo', 'metade', '#5fb7e6', B, P, 'tiao'],
  ['ame', 'América-MG', 'AME', 68, 'stripes', '#0b7a3c', P, B, P, P, 'classico', 'listras', '#0b7a3c', P, B, 'iara'],
  ['pon', 'Ponte Preta', 'PON', 67, 'sash', B, P, P, P, B, 'classico', 'faixa', B, P, '#d2091b', 'tiao'],
  ['pay', 'Paysandu', 'PAY', 68, 'stripes', '#4aa3df', B, B, '#4aa3df', B, 'suico', 'topo', '#4aa3df', B, P, 'beto'],
  ['gua', 'Guarani', 'GUA', 66, 'solid', '#00693c', B, B, B, '#00693c', 'losango', 'liso', '#00693c', B, B, 'tiao'],
  ['fig', 'Figueirense', 'FIG', 64, 'stripes', P, B, B, P, P, 'redondo', 'metade', P, B, '#0b7a3c', 'tiao'],
  ['bpb', 'Botafogo-PB', 'BPB', 63, 'stripes', P, B, '#d2091b', P, B, 'classico', 'liso', P, B, '#e2001a', 'iara'],
  ['bru', 'Brusque', 'BRU', 63, 'half', '#ffd400', '#d2091b', '#0b7a3c', '#0b7a3c', '#ffd400', 'hexagono', 'quartos', '#ffd400', '#d2091b', B, 'tiao'],
  ['ypi', 'Ypiranga', 'YPI', 62, 'solid', '#ffd400', '#0b7a3c', '#0b7a3c', '#0b7a3c', '#ffd400', 'suico', 'faixa', '#ffd400', '#0b7a3c', P, 'beto'],
  ['flo', 'Floresta', 'FLO', 60, 'solid', '#0b7a3c', B, B, B, '#0b7a3c', 'hexagono', 'liso', '#0b7a3c', B, B, 'tiao'],
  ['abc', 'ABC', 'ABC', 63, 'solid', B, P, P, P, B, 'redondo', 'topo', B, P, P, 'tiao'],
  ['asa', 'ASA', 'ASA', 61, 'stripes', P, B, B, P, P, 'flamula', 'listras', P, B, '#ffcf33', 'iara'],
  ['gam', 'Gama', 'GAM', 60, 'solid', '#00853f', B, B, B, '#00853f', 'classico', 'metade', '#00853f', B, P, 'tiao'],
  ['ube', 'Uberlândia', 'UBE', 60, 'solid', '#0a7d42', B, B, '#0a7d42', B, 'losango', 'topo', '#0a7d42', B, B, 'beto'],
]];
const GERAL = ['arena', 'arena', 'vila', 'varzea'];   // sem estádio próprio no jogo, um parecido com o tamanho da divisão
export const CLUBES = L.flatMap((l, div) => l.map(([id, name, s, f, pat, a, b, c, shorts, socks, forma, dv, A, D, S, k, est]) => ({ id, name, s, div, f, pat: pat === 'mangas' ? 'solid' : pat, slvP: ['mangas', 'hoops', 'tri3'].includes(pat) ? 'b' : 'a', a, b, c, shorts, socks, sockB: a === socks ? b : a, esc: { forma, div: dv, simb: ['bot', 'cru'].includes(id) ? 'estrela' : 'sigla', A, B: D, S, sig: s, est: 0 }, k, est: est || GERAL[div], casa: !!est, lv: 3 - div })));
export const clubePor = (id) => CLUBES.find((c) => c.id === id);
export const daDiv = (d) => CLUBES.filter((c) => c.div === d);
// O time de quem joga: um clube real ou o que a pessoa montou no vestiário
export function meuTime(e, est = 0) {
  const c = clubePor(e.clube); if (c) return { ...c, esc: { ...c.esc, est } };
  return { id: 'eu', name: e.club, s: siglaDe(e), pat: e.pat, slvP: e.slvP, a: e.a, b: e.b, c: e.b, shorts: e.shorts, socks: e.socks, sockB: e.a === e.socks ? e.b : e.a, esc: escudoDe(e, est), est: e.stadium };
}
