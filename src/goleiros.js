// O goleiro de cada time: nome, rosto e uniforme de quem marcou época ali. O jeito de jogar e a força vêm de um dos seis goleiros do jogo (`k` do time em clubes.js),
// então a dificuldade não muda e o caderno continua valendo: um time com `k` do Neuer tem um goleiro que joga como ele.
// Time que não está aqui usa o próprio goleiro do jogo: é de verdade o caso de Bayern, Alemanha, Real Madrid, Espanha, Juventus, Itália, Milan, Brasil.
import { TEAMS, keeperById } from './data.js';
const PRETO = '#17100d', ESC = '#2a1a12', CAST = '#5a3a20', LOIRO = '#cfa75c';
// nome, pele, cabelo, cor do cabelo, o resto do rosto, camisa, detalhe, estampa, calção
const G = (name, skin, hair, hairC, mais, a, b, pat = 'solid', shorts = '#17171c') => ({ name, look: { skin, hair, hairC, beard: 'none', acc: 'none', ...mais }, kit: { a, b, pat, shorts, socks: a } });
export const GOLS = {
  fla: G('Júlio César', 1, 'short', ESC, { face: 'oval', build: 'forte' }, '#d9d23a', '#17171c'),
  pal: G('Marcos', 0, 'none', ESC, { face: 'redondo', build: 'forte' }, '#2f7fd6', '#ffffff', 'chevron'),
  cru: G('Fábio', 1, 'short', PRETO, { face: 'quad', build: 'forte' }, '#f0a21c', '#17171c'),
  flu: G('Castilho', 1, 'topete', PRETO, { face: 'comprido' }, '#8a9099', '#17171c', 'solid', '#ffffff'),
  cam: G('Victor', 0, 'short', CAST, { beard: 'goatee', face: 'oval' }, '#e8d21c', '#17171c'),
  sao: G('Rogério Ceni', 0, 'short', ESC, { face: 'comprido', nose: 'fino' }, '#17171c', '#e30613', 'chevron'),
  cor: G('Cássio', 1, 'bun', ESC, { beard: 'full', build: 'robusto' }, '#f07a1c', '#17171c'),
  san: G('Gylmar', 0, 'topete', PRETO, { face: 'oval' }, '#17171c', '#ffffff'),
  vas: G('Carlos Germano', 2, 'short', PRETO, { face: 'quad' }, '#8b93a0', '#17171c', 'pin'),
  gre: G('Danrlei', 0, 'mullet', ESC, { face: 'quad', brow: 'grossa' }, '#e0c21c', '#0d80bf', 'gradient'),
  bah: G('Ronaldo Passos', 3, 'short', PRETO, { beard: 'mustache' }, '#7d8590', '#17171c'),
  mir: G('Walter', 2, 'buzz', PRETO, { beard: 'goatee', build: 'robusto' }, '#6a3fb0', '#17171c'),
  rbb: G('Cleiton', 1, 'degrade', PRETO, { build: 'forte' }, '#2fae62', '#17171c'),
  for: G('Marcelo Boeck', 0, 'short', CAST, { beard: 'full' }, '#e8a21c', '#17171c'),
  cap: G('Weverton', 2, 'buzz', PRETO, { beard: 'goatee', build: 'forte' }, '#c9d64a', '#17171c'),
  cfc: G('Rafael Cammarota', 0, 'anos70', ESC, { beard: 'mustache' }, '#8b93a0', '#0b6b3a'),
  vit: G('Viáfara', 4, 'none', PRETO, { build: 'forte' }, '#e8d21c', '#17171c'),
  jve: G('Gabriel', 1, 'degrade', PRETO, { beard: 'goatee' }, '#e8622c', '#17171c'), nov: G('Jordi', 1, 'short', PRETO, { beard: 'full' }, '#28b9b0', '#17171c'), vil: G('Georgemy', 2, 'buzz', PRETO, {}, '#17171c', '#d2122e'),
  arg: G('Dibu Martínez', 0, 'degrade', ESC, { beard: 'full', face: 'comprido', build: 'forte' }, '#2fae62', '#17171c'),
  fra: G('Barthez', 0, 'none', ESC, { face: 'oval', brow: 'grossa' }, '#c9ced6', '#1b2a5e'),
  ing: G('Gordon Banks', 0, 'short', ESC, { face: 'comprido' }, '#e8d21c', '#17171c', 'solid', '#ffffff'),
  prt: G('Vítor Baía', 1, 'short', PRETO, { face: 'quad', brow: 'grossa' }, '#c9a21c', '#17171c', 'gradient'),
  hol: G('Van der Sar', 0, 'short', CAST, { face: 'comprido', nose: 'fino', build: 'magro' }, '#7bc62d', '#17171c'),
  bel: G('Courtois', 0, 'short', ESC, { face: 'comprido', build: 'magro' }, '#28b9b0', '#17171c'),
  cro: G('Livaković', 0, 'short', ESC, { beard: 'full', face: 'comprido' }, '#e8d21c', '#17171c'),
  uru: G('Muslera', 0, 'short', PRETO, { beard: 'full' }, '#2fae62', '#17171c'),
  mar: G('Bounou', 1, 'short', PRETO, { beard: 'full', build: 'forte' }, '#e0701c', '#17171c'),
  col: G('Higuita', 2, 'cachos', PRETO, { beard: 'mustache' }, '#1c86d1', '#ffd21f', 'bolt'),
  jap: G('Kawashima', 1, 'buzz', PRETO, { beard: 'goatee' }, '#2fae62', '#17171c'),
  sen: G('Mendy', 5, 'short', PRETO, { beard: 'goatee', build: 'magro' }, '#e8d21c', '#17171c'),
  mex: G('Ochoa', 1, 'cachos', ESC, { acc: 'fita', accC: '#17171c' }, '#28b9b0', '#17171c', 'gradient'),
  eua: G('Tim Howard', 2, 'none', PRETO, { beard: 'full', build: 'forte' }, '#c9d64a', '#17171c'),
  equ: G('Cevallos', 3, 'short', PRETO, {}, '#17171c', '#ffd100'), kor: G('Lee Woon-jae', 1, 'short', PRETO, { face: 'redondo' }, '#e8d21c', '#17171c'),
  nga: G('Enyeama', 5, 'buzz', PRETO, {}, '#f07a1c', '#17171c'), cmr: G("N'Kono", 5, 'short', PRETO, { beard: 'mustache' }, '#5d6773', '#17171c'),
  prg: G('Chilavert', 2, 'short', PRETO, { build: 'robusto', face: 'redondo' }, '#17171c', '#d9a520', 'chevron'), chi: G('Claudio Bravo', 1, 'short', PRETO, { beard: 'full' }, '#2fae62', '#17171c'),
  bar: G('Ter Stegen', 0, 'degrade', LOIRO, { build: 'forte' }, '#2fae62', '#17171c', 'gradient'),
  psg: G('Donnarumma', 0, 'short', ESC, { beard: 'goatee', build: 'robusto' }, '#e8d21c', '#17171c'),
  mci: G('Ederson', 2, 'buzz', PRETO, { beard: 'goatee' }, '#e8622c', '#17171c'),
  liv: G('Alisson', 1, 'short', ESC, { beard: 'full', build: 'forte' }, '#6a3fb0', '#17171c'),
  ars: G('David Seaman', 0, 'pony', ESC, { beard: 'mustache', build: 'robusto' }, '#d9a520', '#17171c', 'bolt'),
  int: G('Zenga', 1, 'cachos', PRETO, { face: 'quad' }, '#8b93a0', '#17171c'),
  bvb: G('Weidenfeller', 0, 'short', LOIRO, { build: 'forte' }, '#28b9b0', '#17171c'),
  boc: G('Óscar Córdoba', 3, 'short', PRETO, { build: 'forte' }, '#8b93a0', '#103f8c', 'chevron'),
  riv: G('Fillol', 0, 'anos70', ESC, { build: 'forte' }, '#2fae62', '#ffffff', 'solid', '#17171c'),
  aja: G('Van der Sar', 0, 'short', CAST, { face: 'comprido', nose: 'fino', build: 'magro' }, '#e8d21c', '#17171c'),
  ben: G("Preud'homme", 0, 'cachos', CAST, { face: 'comprido' }, '#8b93a0', '#e20613', 'pin'),
};
// Quem está no gol: o do time, quando o jogo é contra ele com o goleiro que é dele; senão, o do jogo. A chave é "goleiro|time" e vai junto para o replay.
export const chaveGol = (s) => (!s.puro && (s.kind === 'pen' || s.kind === 'carr' || s.kind === 'livre') && !s.lance && s.aula == null && s.team?.k === s.keeper && GOLS[s.team.id] ? s.keeper + '|' + s.team.id : s.keeper);
export function goleiroPor(chave) { const [id, t] = String(chave).split('|'), k = keeperById(id), g = GOLS[t]; return g ? { ...k, ...g } : k; }
export const goleiroDaSes = (s) => goleiroPor(chaveGol(s));
export const goleiroDoTime = (t) => goleiroPor(t.k + '|' + t.id);
// os que jogam como este, para o caderno
export const iguais = (id) => [...new Set(TEAMS.filter((t) => t.k === id && GOLS[t.id]).map((t) => GOLS[t.id].name))];
export const timeDe = (id) => TEAMS.find((t) => t.id === id);
