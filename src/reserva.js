// Uniforme reserva: entra quando as camisas dos dois times se confundem de longe.
const V = '#c8102e', P = '#16161a', B = '#ffffff', N = '#14234f';
// id: [estampa, cor 1, cor 2, cor 3, calção, meião]. Quem não está aqui usa uma camisa feita com as próprias cores.
const RES = {
  fla: ['solid', B, V, V, P, B], pal: ['solid', B, '#0b6b3a', '#0b6b3a', '#0b6b3a', B], cru: ['solid', B, '#1846a3', '#1846a3', '#1846a3', B], flu: ['solid', B, '#7d1a35', '#0f7a45', B, B], cam: ['solid', B, P, P, P, B], sao: ['tri', V, P, B, P, P], cor: ['solid', P, B, B, B, P],
  san: ['stripes', B, P, P, P, B], vas: ['sash', B, P, V, B, B], gre: ['solid', B, '#0d80bf', P, B, B], bah: ['tri', '#0a4fa3', '#e2001a', B, '#0a4fa3', '#0a4fa3'], for: ['solid', B, '#0b3f94', '#d8102f', B, B], cap: ['solid', B, '#c4161c', P, B, B],
  rma: ['solid', '#1f2f6b', '#c9a23a', '#c9a23a', '#1f2f6b', '#1f2f6b'], bar: ['solid', '#f2c21a', '#154284', '#a5123f', '#154284', '#f2c21a'], bay: ['solid', B, '#dc052d', '#dc052d', B, B], psg: ['solid', B, '#0b2350', '#d8102f', B, B], mci: ['solid', P, '#6cabdd', B, P, P], liv: ['solid', B, V, V, P, B], ars: ['solid', '#f5d90a', '#12305c', '#12305c', '#12305c', '#f5d90a'],
  juv: ['solid', '#1c4fa8', '#f5c400', B, '#1c4fa8', '#1c4fa8'], mil: ['solid', B, '#c4122f', P, B, B], int: ['solid', B, '#0b56a4', P, B, B], bvb: ['solid', P, '#fde100', '#fde100', P, P], boc: ['solid', '#f5c400', '#103f8c', '#103f8c', '#103f8c', '#f5c400'], riv: ['stripes', P, '#e2001a', B, P, P], ben: ['solid', P, '#e20613', B, P, P],
  bra: ['solid', '#1d3fa0', B, '#fedd00', B, '#1d3fa0'], arg: ['solid', '#1b2550', '#75aadb', B, '#1b2550', '#1b2550'], fra: ['solid', B, '#1b2a5e', '#d8102f', B, B], esp: ['solid', B, '#c60b1e', '#ffc400', B, B], ing: ['solid', '#cf142b', B, B, B, '#cf142b'], prt: ['solid', B, V, '#046a38', B, B], ale: ['solid', '#0d6b45', B, B, B, '#0d6b45'], hol: ['solid', '#1b2f7a', '#f36c21', B, '#1b2f7a', '#1b2f7a'],
  ita: ['solid', B, '#0b5cb5', '#0b5cb5', '#0b5cb5', B], cro: ['solid', N, '#e2001a', B, N, N], uru: ['solid', B, '#5cb8e6', P, B, B], mar: ['solid', B, '#c1272d', '#006233', B, B], jap: ['solid', B, '#cf142b', '#14286b', B, B], eua: ['solid', N, '#cf142b', B, N, N], mex: ['solid', B, '#006847', '#ce1126', B, B], prg: ['solid', '#1c4fa8', B, B, '#1c4fa8', '#1c4fa8'], sen: ['solid', '#00853f', B, B, '#00853f', '#00853f'],
};
// quanto cada cor aparece na camisa
const PESO = { solid: [1], pin: [0.92, 0.08], sash: [0.78, 0.22], chevron: [0.85, 0.15], bolt: [0.82, 0.18], tri: [0.46, 0.46, 0.08], tri3: [0.6, 0.3, 0.1], peito: [0.85, 0.08, 0.07], faixaH: [0.76, 0.24], centro: [0.72, 0.2, 0.08] };
const lab = (h) => {
  const n = parseInt(h.slice(1), 16), [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; }), f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const cores = (t) => (PESO[t.pat] || [0.5, 0.5]).map((w, i) => ({ w, c: lab([t.a, t.b, t.c || t.b][i]) }));
// 0 é a mesma camisa. Cada cor procura a mais próxima do outro lado; detalhe pequeno não conta como disfarce
export function distancia(t, o) {
  const A = cores(t), C = cores(o), lado = (X, Y) => X.reduce((s, { w, c }) => s + w * Math.min(...Y.filter((y) => y.w >= 0.18).map((y) => Math.hypot(...c.map((v, i) => v - y.c[i])))), 0); return (lado(A, C) + lado(C, A)) / 2;
}
export const parecem = (t, o) => distancia(t, o) < 30;
const monta = (t, [pat, a, b, c, shorts, socks]) => ({ ...t, pat, slvP: 'a', a, b, c, shorts, socks, sockB: a === socks ? b : a, res: true });
export function reserva(t, o) {
  const cor = [t.a, t.b, t.c].filter((x) => x && distancia({ pat: 'solid', a: x }, { pat: 'solid', a: B }) > 25), x = cor[0] || P, y = cor[1] || x;
  const L = [RES[t.id], ['solid', B, x, y, B, B], ['solid', P, x === P ? B : x, B, P, P], ['solid', y, B, B, y, y], ['solid', '#f5d90a', P, P, P, '#f5d90a'], ['solid', '#1c4fa8', B, B, '#1c4fa8', '#1c4fa8']].filter(Boolean).map((k) => monta(t, k));
  return L.find((k, i) => !parecem(k, o) && ((!i && RES[t.id]) || !parecem(k, t))) || L.sort((a, b) => distancia(b, o) - distancia(a, o))[0];
}
