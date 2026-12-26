// Clubes e seleções reais: nome, cores e desenho da camisa. O escudo é do jogo, no estilo do vestiário, e não o oficial.
import { escudoDe, siglaDe } from './escudo.js';

// Grupos de times. Na temporada, Série A e Mundial se ligam por acesso e queda; a Copa das Seleções é à parte.
// 2 e 3 eram as Séries B e C: ficam só com o nome, para o histórico de quem já jogou lá.
export const SEL = 4;
// Dificuldade: do adversário mais fraco ao mais forte do grupo. gk: goleiro deles no pênalti e na falta; def: quanto é difícil defender o pênalti; cob: idem a falta (fase do modo goleiro).
// Os números saíram de test/temporada-taxa.mjs.
export const DIVS = {
  0: { nome: 'Mundial de Clubes', curto: 'Mundial', gk: [2, 3], gkF: [1.4, 2], def: [2.4, 3], cob: [28, 40], vit: 140, taca: 3000 },
  1: { nome: 'Série A', curto: 'Série A', gk: [1.6, 2.6], gkF: [1.2, 1.9], def: [2.1, 2.8], cob: [20, 34], vit: 90, taca: 1800 },
  2: { curto: 'Série B' }, 3: { curto: 'Série C' },
  [SEL]: { nome: 'Copa das Seleções', curto: 'Seleções', gk: [1.5, 2.5], gkF: [1.2, 1.9], def: [1.8, 2.5], cob: [18, 32], vit: 120, taca: 2600 },
};
export const GRUPOS = [1, SEL, 0], ABAS = GRUPOS.map((d) => [d, DIVS[d].curto]);   // na ordem em que aparecem nas telas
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
  ['arg', 'Argentina', 'ARG', 96, 'stripes', '#75aadb', B, P, B, B, 'classico', 'listras', '#75aadb', B, '#c9a23a', 'aurea', 'bombonera'],
  ['esp', 'Espanha', 'ESP', 96, 'solid', '#c60b1e', '#ffc400', '#ffc400', '#14234f', '#14234f', 'suico', 'topo', '#c60b1e', '#ffc400', B, 'iara', 'arena'],
  ['fra', 'França', 'FRA', 96, 'solid', '#1b2a5e', B, B, B, '#d8102f', 'redondo', 'metade', '#1b2a5e', '#d8102f', B, 'aurea'],
  ['bra', 'Brasil', 'BRA', 94, 'solid', '#fedd00', '#009739', '#009739', '#1d3fa0', B, 'classico', 'topo', '#fedd00', '#009739', '#1d3fa0', 'tiao', 'maraca'],
  ['ing', 'Inglaterra', 'ING', 94, 'solid', B, '#14284b', '#14284b', '#14284b', B, 'suico', 'cruz', B, '#cf142b', '#14284b', 'valdir', 'wembley'],
  ['prt', 'Portugal', 'POR', 93, 'solid', '#c8102e', '#046a38', '#ffd21f', '#046a38', '#c8102e', 'classico', 'metade', '#046a38', '#c8102e', '#ffd21f', 'iara'],
  ['ale', 'Alemanha', 'ALE', 91, 'solid', B, P, P, P, B, 'redondo', 'topo', '#d8102f', P, '#ffce00', 'polvo'],
  ['hol', 'Holanda', 'HOL', 91, 'solid', '#f36c21', '#16244f', B, '#f36c21', '#f36c21', 'suico', 'topo', '#f36c21', '#16244f', B, 'polvo'],
  ['ita', 'Itália', 'ITA', 89, 'solid', '#0b5cb5', B, B, B, '#0b5cb5', 'classico', 'metade', '#0b8a4a', '#cf142b', B, 'valdir'],
  ['bel', 'Bélgica', 'BEL', 88, 'solid', '#c8102e', '#ffcd00', '#ffcd00', '#c8102e', '#c8102e', 'redondo', 'metade', P, '#c8102e', '#ffcd00', 'polvo'],
  ['cro', 'Croácia', 'CRO', 88, 'check', B, '#e2001a', '#0b3a82', B, '#0b3a82', 'classico', 'quartos', B, '#e2001a', '#0b3a82', 'beto'],
  ['uru', 'Uruguai', 'URU', 88, 'solid', '#5cb8e6', B, P, P, P, 'suico', 'listras', '#5cb8e6', B, P, 'beto'],
  ['mar', 'Marrocos', 'MAR', 89, 'solid', '#c1272d', '#006233', B, '#006233', '#c1272d', 'redondo', 'liso', '#c1272d', B, '#0b8a4a', 'valdir'],
  ['col', 'Colômbia', 'COL', 88, 'solid', '#fcd116', '#003893', '#003893', '#003893', '#ce1126', 'classico', 'topo', '#fcd116', '#003893', '#ce1126', 'beto'],
  ['jap', 'Japão', 'JAP', 86, 'solid', '#14286b', B, B, '#14286b', '#14286b', 'redondo', 'liso', B, B, '#cf142b', 'iara'],
  ['sen', 'Senegal', 'SEN', 86, 'solid', B, '#00853f', '#00853f', B, B, 'classico', 'metade', '#00853f', '#e31b23', '#fdef42', 'tiao'],
  ['mex', 'México', 'MEX', 85, 'solid', '#006847', B, B, B, '#ce1126', 'suico', 'metade', '#006847', '#ce1126', B, 'beto'],
  ['eua', 'Estados Unidos', 'EUA', 85, 'solid', B, '#14284b', '#14284b', '#14284b', B, 'classico', 'listras', B, '#cf142b', '#14284b', 'tiao'],
  ['equ', 'Equador', 'EQU', 85, 'solid', '#ffd100', '#034ea2', '#034ea2', '#034ea2', '#ce1126', 'suico', 'topo', '#ffd100', '#034ea2', '#ce1126', 'iara'],
  ['kor', 'Coreia do Sul', 'COR', 84, 'solid', '#d8232f', B, B, P, '#d8232f', 'redondo', 'metade', '#cd2e3a', '#0f64cd', B, 'tiao'],
  ['nga', 'Nigéria', 'NGA', 84, 'solid', '#008751', B, B, '#008751', '#008751', 'classico', 'listras', B, '#008751', P, 'tiao'],
  ['cmr', 'Camarões', 'CAM', 82, 'solid', '#007a5e', '#ce1126', '#fcd116', '#ce1126', '#fcd116', 'suico', 'metade', '#007a5e', '#ce1126', '#fcd116', 'beto'],
  ['prg', 'Paraguai', 'PAR', 82, 'stripes', '#d52b1e', B, '#0038a8', '#0038a8', '#0038a8', 'redondo', 'topo', B, '#d52b1e', '#0038a8', 'tiao'],
  ['chi', 'Chile', 'CHI', 80, 'solid', '#d52b1e', B, B, '#0039a6', B, 'classico', 'topo', '#d52b1e', '#0039a6', B, 'iara'],
]];
export const CLUBES = L.flatMap((l, i) => l.map(([id, name, s, f, pat, a, b, c, shorts, socks, forma, dv, A, D, S, k, est]) => ({ id, name, s, div: [0, 1, SEL][i], f, pat: pat === 'mangas' ? 'solid' : pat, slvP: ['mangas', 'hoops', 'tri3'].includes(pat) ? 'b' : 'a', a, b, c, shorts, socks, sockB: a === socks ? b : a, esc: { forma, div: dv, simb: id === 'cru' || id === 'mar' ? 'estrela' : 'sigla', A, B: D, S, sig: s, est: 0 }, k, est: est || 'arena', casa: !!est })));
export const clubePor = (id) => CLUBES.find((c) => c.id === id);
export const daDiv = (d) => CLUBES.filter((c) => c.div === d);
// O time de quem joga: um clube real ou o que a pessoa montou no vestiário
export function meuTime(e, est = 0) {
  const c = clubePor(e.clube); if (c) return { ...c, esc: { ...c.esc, est } };
  return { id: 'eu', name: e.club, s: siglaDe(e), pat: e.pat, slvP: e.slvP, a: e.a, b: e.b, c: e.b, shorts: e.shorts, socks: e.socks, sockB: e.a === e.socks ? e.b : e.a, esc: escudoDe(e, est), est: e.stadium };
}
