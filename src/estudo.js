// O goleiro estuda o batedor: quem repete o mesmo chute no mesmo canto passa a ser esperado ali, e trocar vira vantagem.
// s.hab são os chutes deste jogo, cada um "tipo:lado". No Fácil ele não aprende. No Normal, só com o jogo de agora. Do Difícil para cima, já entra em campo sabendo o costume dos últimos pênaltis.
import { SHOTS } from './shots.js';
import { ladoDe, comJeito } from './jeito.js';
const LADO = { '-1': 'à esquerda', 0: 'no meio', 1: 'à direita' }, NOJOGO = 4, OLHA = 10, CASA = 6;
export const estuda = (s) => (s.kind === 'pen' || s.kind === 'carr' || s.kind === 'serie') && comJeito(s) && !s.est && s.keeperOn !== false && (s.nivel ?? s.level) >= 1;
const conta = (L) => { const n = {}; let m = null; for (const c of L) { n[c] = (n[c] || 0) + 1; if (!m || n[c] > n[m]) m = c; } return m && [m, n[m]]; };
// o que ele espera do próximo chute: { id, l, f }. f 1 é desconfiança (nada aparece na tela), f 2 é certeza
export function espera(s, historia = [], fk = false) {
  if (!estuda(s)) return null; const m = conta((s.hab || []).slice(-NOJOGO)); let r = m && m[1] >= 2 ? [m[0], m[1] >= 3 ? 2 : 1] : null;
  if (!r && !(s.hab || []).length && (s.nivel ?? s.level) >= 2) { const c = conta(historia.filter((h) => !h.fk === !fk).slice(0, OLHA).map((h) => `${h.t}:${ladoDe(h.x)}`)); if (c && c[1] >= CASA) r = [c[0], 2]; }
  if (!r) return null; const [id, l] = r[0].split(':'); return { id, l: +l, f: r[1], casa: !(s.hab || []).length };
}
export const anota = (s, id, aimX) => { const c = `${id}:${ladoDe(aimX)}`; (s.hab ||= []).push(c); return c; };
export const textoDe = (e) => `${SHOTS[e.id].name.toLowerCase()} ${LADO[e.l]}`;
// marcou onde ele não esperava, com ele já certo do chute
export const enganou = (e, id, aimX, gol) => !!(gol && e?.f === 2 && (e.id !== id || e.l !== ladoDe(aimX)));
