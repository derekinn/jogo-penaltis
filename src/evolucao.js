// Evolução do batedor e do goleiro: seis atributos cada, de 60 a 99, comprados com os pontos que os níveis dão.
// A experiência sai das estatísticas (nada novo para guardar) e o progresso salvo só tem quanto foi gasto em cada atributo.
// As contas recebem os atributos como argumento: o modo carreira usa as mesmas com o jogador dele.
import { store } from './store.js';
import { clamp } from './util.js';

export const BASE = 60, TETO = 99, POR_NIVEL = 4, ESTILO = 80, ESTILO2 = 90;
const pc = (v) => `${Math.round(v * 100)}%`;
// faz: para que serve; diz: o que o valor muda, em números. estilo: nome do bônus que aparece no 80 e dobra no 90
export const EVO = {
  b: { nome: 'Batedor', pos: 'BAT', at: [
    { id: 'forca', s: 'FOR', nome: 'Força do chute', peso: 0.2, estilo: 'Bomba', faz: 'A bola sai mais rápida e dá menos tempo ao goleiro', diz: (e) => `A bola sai ${pc(e.v - 1)} mais rápida` },
    { id: 'penalti', s: 'PEN', nome: 'Pênaltis', peso: 0.2, estilo: 'Da marca', faz: 'A bola vai mais perto de onde você mirou, da marca do pênalti', diz: (e) => `Desvia ${pc(1 - e.pen)} menos nos pênaltis` },
    { id: 'falta', s: 'FAL', nome: 'Faltas', peso: 0.2, estilo: 'Bola parada', faz: 'A bola vai mais perto de onde você mirou, nas faltas', diz: (e) => `Desvia ${pc(1 - e.fal)} menos nas faltas` },
    { id: 'efeito', s: 'EFE', nome: 'Efeito', peso: 0.15, estilo: 'Venenoso', faz: 'O mesmo traço faz mais curva', diz: (e) => `O mesmo traço faz ${pc(e.efe - 1)} mais curva` },
    { id: 'tecnica', s: 'TEC', nome: 'Técnica', peso: 0.1, estilo: 'Abusado', faz: 'Cavadinha, rasteiro e folha seca mais certeiros', diz: (e) => `Cavadinha, rasteiro e folha seca desviam ${pc(1 - e.tec)} menos` },
    { id: 'frieza', s: 'FRI', nome: 'Frieza', peso: 0.15, estilo: 'Sangue frio', faz: 'Dedo tremido e força demais atrapalham menos', diz: (e) => `Dedo tremido e força demais pesam ${pc(1 - e.fri)} menos` },
  ] },
  g: { nome: 'Goleiro', pos: 'GOL', at: [
    { id: 'elas', s: 'ELA', nome: 'Elasticidade', peso: 0.2, estilo: 'Mola', faz: 'O salto fica mais rápido', diz: (e) => `O salto é ${pc(e.pace - 1)} mais rápido` },
    { id: 'reflexo', s: 'REF', nome: 'Reflexos', peso: 0.22, estilo: 'Gato', faz: 'Você ganha mais tempo para reagir', diz: (e) => `Você tem ${pc(1 / e.slow - 1)} mais tempo para reagir` },
    { id: 'posicao', s: 'POS', nome: 'Posicionamento', peso: 0.18, estilo: 'Leitor', faz: 'O aro mostra melhor onde a bola vai chegar', diz: (e) => `O aro erra ${pc(1 - e.noise)} menos o lugar da bola` },
    { id: 'alcance', s: 'ALC', nome: 'Alcance', peso: 0.16, estilo: 'Muralha', faz: 'Chega em bolas mais longe', diz: (e) => `Chega ${pc(e.alc - 1)} mais longe` },
    { id: 'manejo', s: 'MAN', nome: 'Manejo', peso: 0.14, estilo: 'Mão firme', faz: 'A bola escapa menos das mãos', diz: (e) => `A bola escapa ${pc(1 - e.err)} menos das mãos` },
    { id: 'baixa', s: 'BAI', nome: 'Bolas baixas', peso: 0.1, estilo: 'Rente à grama', faz: 'Desce mais rápido na bola rasteira', diz: (e) => `Desce ${pc(e.ras - 1)} mais rápido na bola rasteira` },
  ] },
};
export const QUEM = Object.keys(EVO);
// 0 no 60 e 1 no 99, com um degrau em cada estilo
const k = (v) => clamp((v - BASE) / (TETO - BASE)) * 0.8 + (v >= ESTILO ? 0.1 : 0) + (v >= ESTILO2 ? 0.1 : 0);
export const estiloDe = (v) => (v >= ESTILO2 ? 2 : v >= ESTILO ? 1 : 0);
export const efeitoB = ([f, p, l, e, t, c]) => ({ v: 1 + 0.16 * k(f), pen: 1 - 0.4 * k(p), fal: 1 - 0.45 * k(l), efe: 1 + 0.3 * k(e), tec: 1 - 0.35 * k(t), fri: 1 - 0.55 * k(c) });
export const efeitoG = ([e, r, p, a, m, b]) => ({ pace: 1 + 0.09 * k(e), slow: 1 - 0.11 * k(r), noise: 1 - 0.45 * k(p), alc: 1 + 0.05 * k(a), err: 1 - 0.7 * k(m), ras: 1 + 0.3 * k(b) });
export const geral = (q, v) => Math.round(EVO[q].at.reduce((s, a, i) => s + a.peso * v[i], 0));
export const faixa = (n) => (n >= 90 ? 'lenda' : n >= 75 ? 'ouro' : n >= 65 ? 'prata' : 'bronze');
// quanto custa sair de v para v + 1
export const custo = (v) => (v < 70 ? 1 : v < 80 ? 2 : v < 90 ? 3 : 5);
const SOMA = Array.from({ length: TETO - BASE + 1 }, (_, n) => { let c = 0; for (let v = BASE; v < BASE + n; v++) c += custo(v); return c; });
const precisa = (n) => 100 + (n - 1) * 6;
export const nivelDe = (xp) => { let n = 1; while (n < 999 && xp >= precisa(n)) { xp -= precisa(n); n++; } return { n, x: xp, falta: precisa(n) }; };

// onde os atributos valem: o que vai para o ranking e os lances históricos são iguais para todo mundo
const IGUAIS = ['amigo', 'dia', 'trave', 'sobre', 'gol', 'jogada', 'lance', 'defesa', 'vivo', 'dois'];
export const evoVale = (ses) => !!ses && !IGUAIS.includes(ses.kind);
const NEUTRO = { b: efeitoB(Array(6).fill(BASE)), g: efeitoG(Array(6).fill(BASE)) };

export const evolucao = {
  xp(q, S = store.s.st) { return Math.floor(q === 'b' ? S.kicks * 3 + S.goals * 6 + S.gaveta * 6 + S.fkG * 4 + S.wins * 40 : S.mySaves * 16 + S.conceded * 4 + S.wins * 25); },
  nivel(q) { return nivelDe(this.xp(q)); },
  gasto(q) { return store.s.evo?.[q] || Array(6).fill(0); },
  valores(q) { return this.gasto(q).map((n) => BASE + n); },
  geral(q) { return geral(q, this.valores(q)); },
  // quem já jogava começa com os pontos do que jogou, porque o nível sai das estatísticas
  pontos(q) { return (this.nivel(q).n - 1) * POR_NIVEL - this.gasto(q).reduce((s, n) => s + SOMA[n], 0); },
  // alguma coisa dá para comprar agora
  pode(q) { const p = this.pontos(q); return this.valores(q).some((v) => v < TETO && custo(v) <= p); },
  sobe(q, i, n = 1) { let d = 0; while (d < n) { const v = this.valores(q)[i]; if (v >= TETO || custo(v) > this.pontos(q)) break; const g = [...this.gasto(q)]; g[i]++; (store.s.evo ||= {})[q] = g; d++; } if (d) store.save(); return d; },
  // tira um ponto do atributo e devolve o que ele custou
  desce(q, i) { const g = [...this.gasto(q)]; if (!g[i]) return false; g[i]--; if (g.some((n) => n)) store.s.evo[q] = g; else delete store.s.evo[q]; store.save(); return true; },
  // sobe sempre o atributo mais baixo; no empate, o que pesa mais
  sozinho(q) { let d = 0; for (;;) { const v = this.valores(q), p = this.pontos(q), i = v.map((_, i) => i).filter((i) => v[i] < TETO && custo(v[i]) <= p).sort((a, b) => v[a] - v[b] || EVO[q].at[b].peso - EVO[q].at[a].peso)[0]; if (i == null) return d; d += this.sobe(q, i); } },
  zera(q) { if (store.s.evo) { delete store.s.evo[q]; store.save(); } },
  // na carreira valem os atributos do jogador dela, e só na posição dele
  efeito(q, ses) { if (ses?.kind === 'carr') return q === ses.q ? ses.efe : NEUTRO[q]; return !evoVale(ses) ? NEUTRO[q] : (q === 'b' ? efeitoB : efeitoG)(this.valores(q)); },
  // o que veio de fora só vale se os pontos pagam
  limpa(x, st) { const o = {}; for (const q of QUEM) { const l = x?.[q]; if (!Array.isArray(l) || l.length !== 6 || !l.every((n) => Number.isInteger(n) && n >= 0 && n <= TETO - BASE)) continue; if (l.reduce((s, n) => s + SOMA[n], 0) <= (nivelDe(this.xp(q, st)).n - 1) * POR_NIVEL && l.some(Boolean)) o[q] = [...l]; } return Object.keys(o).length ? o : undefined; },
};
