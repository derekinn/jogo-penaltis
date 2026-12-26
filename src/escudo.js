// Escudo do clube, desenhado em canvas. Vai na camisa, no vestiário e no placar da disputa.
// c: { forma, div, simb, A, B, S, sig, est } — cores do fundo, da divisão e do símbolo; est: estrelas de títulos
const TAU = Math.PI * 2;
const FORMA = {   // contorno numa caixa de -1 a 1
  classico: (g) => { g.moveTo(-0.82, -0.9); g.lineTo(0.82, -0.9); g.lineTo(0.82, 0.1); g.quadraticCurveTo(0.78, 0.66, 0, 1); g.quadraticCurveTo(-0.78, 0.66, -0.82, 0.1); },
  suico: (g) => { g.moveTo(0, -0.98); g.quadraticCurveTo(-0.42, -0.72, -0.78, -0.9); g.quadraticCurveTo(-0.98, -0.3, -0.8, 0.24); g.quadraticCurveTo(-0.6, 0.72, 0, 1); g.quadraticCurveTo(0.6, 0.72, 0.8, 0.24); g.quadraticCurveTo(0.98, -0.3, 0.78, -0.9); g.quadraticCurveTo(0.42, -0.72, 0, -0.98); },
  redondo: (g) => g.arc(0, 0, 0.93, 0, TAU),
  losango: (g) => { g.moveTo(0, -1); g.lineTo(0.84, 0); g.lineTo(0, 1); g.lineTo(-0.84, 0); },
  flamula: (g) => { g.moveTo(-0.74, -0.94); g.lineTo(0.74, -0.94); g.lineTo(0.74, 0.94); g.lineTo(0, 0.5); g.lineTo(-0.74, 0.94); },
  hexagono: (g) => { for (let i = 0; i < 6; i++) g[i ? 'lineTo' : 'moveTo'](Math.sin(i / 6 * TAU) * 0.96, -Math.cos(i / 6 * TAU) * 0.96); },
};
const DIV = {
  liso: () => {}, metade: (g) => g.fillRect(0, -1.1, 1.2, 2.2), faixa: (g) => { g.save(); g.rotate(-0.7); g.fillRect(-2, -0.27, 4, 0.54); g.restore(); },
  listras: (g) => { for (const x of [-0.62, 0, 0.62]) g.fillRect(x - 0.155, -1.1, 0.31, 2.2); }, topo: (g) => g.fillRect(-1.2, -1.1, 2.4, 0.68),
  cruz: (g) => { g.fillRect(-0.17, -1.1, 0.34, 2.2); g.fillRect(-1.2, -0.3, 2.4, 0.34); }, quartos: (g) => { g.fillRect(0, -1.1, 1.2, 1.1); g.fillRect(-1.2, 0, 1.2, 1.2); },
};
const estrela = (g, x, y, r, n = 5, k = 0.42) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, q = i % 2 ? r * k : r; g[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * q, y - Math.cos(a) * q); } g.closePath(); };
const SIMB = {
  nenhum: () => {}, estrela: (g) => { estrela(g, 0, 0.02, 0.5); g.fill(); g.stroke(); },
  bola: (g, c) => { g.beginPath(); g.arc(0, 0, 0.44, 0, TAU); g.fill(); g.stroke(); g.save(); g.fillStyle = g.strokeStyle = c.out; g.beginPath(); for (let i = 0; i < 5; i++) g[i ? 'lineTo' : 'moveTo'](Math.sin(i / 5 * TAU) * 0.17, -Math.cos(i / 5 * TAU) * 0.17); g.fill(); g.lineWidth = 0.045; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, x = Math.sin(a), y = -Math.cos(a); g.beginPath(); g.moveTo(x * 0.17, y * 0.17); g.lineTo(x * 0.31, y * 0.31); g.stroke(); g.beginPath(); g.moveTo(Math.sin(a - 0.3) * 0.43, -Math.cos(a - 0.3) * 0.43); g.lineTo(x * 0.31, y * 0.31); g.lineTo(Math.sin(a + 0.3) * 0.43, -Math.cos(a + 0.3) * 0.43); g.fill(); } g.restore(); },
  raio: (g) => { g.beginPath(); for (const [i, [x, y]] of [[0.14, -0.62], [-0.32, 0.1], [-0.04, 0.1], [-0.16, 0.62], [0.34, -0.14], [0.06, -0.14], [0.3, -0.62]].entries()) g[i ? 'lineTo' : 'moveTo'](x, y); g.closePath(); g.fill(); g.stroke(); },
  coroa: (g) => { g.beginPath(); for (const [i, [x, y]] of [[-0.46, 0.32], [-0.52, -0.26], [-0.24, 0.02], [0, -0.4], [0.24, 0.02], [0.52, -0.26], [0.46, 0.32]].entries()) g[i ? 'lineTo' : 'moveTo'](x, y); g.closePath(); g.fill(); g.stroke(); for (const [x, y] of [[-0.52, -0.3], [0, -0.45], [0.52, -0.3]]) { g.beginPath(); g.arc(x, y, 0.08, 0, TAU); g.fill(); } },
  coracao: (g) => { g.beginPath(); g.moveTo(0, 0.5); g.bezierCurveTo(-0.72, 0.02, -0.52, -0.5, -0.22, -0.42); g.quadraticCurveTo(-0.05, -0.38, 0, -0.18); g.quadraticCurveTo(0.05, -0.38, 0.22, -0.42); g.bezierCurveTo(0.52, -0.5, 0.72, 0.02, 0, 0.5); g.fill(); g.stroke(); },
  sol: (g, c) => { estrela(g, 0, 0, 0.56, 12, 0.66); g.fill(); g.stroke(); g.beginPath(); g.arc(0, 0, 0.27, 0, TAU); g.save(); g.strokeStyle = c.out; g.lineWidth = 0.05; g.stroke(); g.restore(); },
  ancora: (g) => { g.save(); g.strokeStyle = g.fillStyle; g.lineWidth = 0.13; g.lineCap = 'round'; g.beginPath(); g.arc(0, -0.4, 0.12, 0, TAU); g.moveTo(0, -0.27); g.lineTo(0, 0.48); g.moveTo(-0.25, -0.12); g.lineTo(0.25, -0.12); g.moveTo(-0.44, 0.12); g.quadraticCurveTo(-0.36, 0.5, 0, 0.5); g.quadraticCurveTo(0.36, 0.5, 0.44, 0.12); g.stroke(); g.restore(); },
  sigla: (g, c) => { const t = (c.sig || 'NG').toUpperCase(); g.save(); g.scale(0.01, 0.01); g.font = `900 ${t.length > 2 ? 72 : 92}px Saira, Arial Narrow, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 15; g.scale(Math.min(1, 118 / g.measureText(t).width), 1); g.strokeText(t, 0, 5); g.fillText(t, 0, 5); g.restore(); },
};
const claro = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
export function escudo(g, x, y, r, c) {
  const out = claro(c.S) > 0.5 ? '#10142a' : '#ffffff', f = FORMA[c.forma] || FORMA.classico; g.save(); g.translate(x, y); g.scale(r, r); g.lineJoin = 'round';
  g.beginPath(); f(g); g.closePath(); g.save(); g.clip(); g.fillStyle = c.A; g.fillRect(-1.2, -1.2, 2.4, 2.4); g.fillStyle = c.B; (DIV[c.div] || DIV.liso)(g); g.restore();
  g.lineWidth = 0.15; g.strokeStyle = claro(c.A) > 0.62 ? '#10142a' : '#ffffff'; g.stroke(); g.lineWidth = 0.055; g.strokeStyle = claro(c.A) > 0.62 ? '#ffffff' : '#10142a'; g.stroke();
  g.fillStyle = c.S; g.strokeStyle = out; g.lineWidth = 0.075; const k = c.forma === 'losango' ? 0.84 : 1; g.scale(k, k); g.translate(0, c.forma === 'flamula' ? -0.16 : c.forma === 'classico' || c.forma === 'suico' ? -0.06 : 0); (SIMB[c.simb] || SIMB.nenhum)(g, { ...c, out }); g.restore();
  for (let i = 0, n = Math.min(5, c.est || 0); i < n; i++) { g.fillStyle = '#ffcf33'; g.strokeStyle = '#10142a'; g.lineWidth = r * 0.05; estrela(g, x + (i - (n - 1) / 2) * r * 0.44, y - r * 1.28 + Math.abs(i - (n - 1) / 2) * r * 0.05, r * 0.2); g.stroke(); g.fill(); }
}
export function escudoURL(c, S = 128) { const k = document.createElement('canvas'); k.width = k.height = S; const e = c.est ? 0.1 : 0; escudo(k.getContext('2d'), S / 2, S * (0.5 + e), S * (0.47 - e), c); return k.toDataURL(); }
// sigla do clube: a que a pessoa escolheu ou as primeiras letras do nome
export const siglaDe = (e) => { const s = (v) => String(v || '').normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').trim(); const a = s(e.sig).replace(/ /g, '').slice(0, 3), p = s(e.club).split(/ +/).filter((w) => w.length > 2 || /\d/.test(w)); return (a || (p.length > 2 ? p.map((w) => w[0]).join('') : p.length ? p[0] : s(e.club)).slice(0, 3)).toUpperCase(); };
export const escudoDe = (e, est = 0) => ({ forma: e.cForma, div: e.cDiv, simb: e.cSimb, A: e.cA, B: e.cB, S: e.cS, sig: siglaDe(e), est });
