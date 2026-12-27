// Modo carreira: um jogador, dos 17 anos à aposentadoria. Aqui ficam as regras e as contas; as telas estão em carreira-tela.js.
// A partida tem 90 minutos: o roteiro sai da semente (nada para guardar) e quem joga entra só nos lances que passam pelos pés, ou pelas mãos, dele.
import { store } from './store.js';
import { SEL, clubePor, daDiv } from './clubes.js';
import { jogos, RODADAS } from './temporada.js';
import { EVO, geral, efeitoB, efeitoG, BASE, TETO } from './evolucao.js';
import { autoWall, foraDaArea } from './physics.js';
import { mulberry, clamp, lerp } from './util.js';

export const ANO0 = 2027, IDADE0 = 17, PENDURA = 33, FIM = 40, TITULAR = 35;
// l: liga; c: copa; m: Mundial de Clubes; s: seleção. As que não valem no ano são puladas.
export const VAGAS = [...'lllclllclllcmssss'];
const NA = (t) => VAGAS.map((x, i) => (x === t ? i : -1)).filter((i) => i >= 0), LIGA = NA('l'), COPA = NA('c'), SELE = NA('s');
export const COMP = {
  lg: 'Liga', cb: 'Copa do Brasil', li: 'Libertadores', ch: 'Liga dos Campeões', mu: 'Mundial de Clubes', cm: 'Copa do Mundo', ca: 'Copa América', eu: 'Eurocopa', cn: 'Copa das Nações',
};
export const LIGAS = { 1: 'Série A', 0: 'Superliga' };
export const FASES = ['Oitavas de final', 'Quartas de final', 'Semifinal', 'Final'];
export const PREMIOS = { art: 'Artilheiro da liga', cra: 'Craque da liga', luv: 'Luva de Ouro', rev: 'Revelação do ano', bol: 'Bola de Ouro' };
const SUL = ['arg', 'bra', 'uru', 'col', 'equ', 'prg', 'chi'], EUR = ['esp', 'fra', 'ing', 'prt', 'ale', 'hol', 'ita', 'bel', 'cro'], PLATA = ['boc', 'riv'];
// ───── investimentos: valem por uma temporada, custam semanas de salário ─────
export const INV = {
  pf: { nome: 'Preparador físico', sem: 22, faz: 'O treino da semana rende 30% mais' },
  an: { nome: 'Analista de vídeo', sem: 18, faz: { b: 'Você acha um lance a mais por jogo', g: 'Mais 5 de Posicionamento nos jogos' } },
  em: { nome: 'Empresário', sem: 20, faz: 'Clubes mais fortes procuram você, com salário 20% maior' },
  fi: { nome: 'Fisioterapeuta', sem: 16, faz: 'A idade pesa metade no fim da temporada', de: 30 },
};
// ───── entrevistas: q é a pergunta, cada resposta mexe na confiança do técnico e na fama ─────
export const ENTREV = [
  { se: (m) => m[4] > 1, q: 'Dois gols ou mais hoje. Já dá para pensar em Bola de Ouro?', r: [['O mérito é do grupo.', 4, 0], ['É para isso que eu trabalho.', -1, 5]] },
  { se: (m) => m[0] > m[1], q: 'A vitória muda o tamanho do sonho do time?', r: [['Um jogo de cada vez.', 3, 0], ['A gente vai brigar pelo título.', 0, 3]] },
  { se: (m) => m[0] < m[1], q: 'O que faltou para o resultado vir hoje?', r: [['A culpa foi minha, vou treinar mais.', 4, -1], ['Faltou o time chegar junto.', -4, 3]] },
  { se: (m) => m[0] === m[1], q: 'O empate ficou de bom tamanho?', r: [['Ponto conquistado fora do plano, mas serve.', 2, 0], ['Empate para mim é derrota.', 0, 3]] },
  { se: (m) => m[3] >= 85, q: 'Atuação de gala. O que você diz para a torcida?', r: [['Esta foi para vocês.', 0, 4], ['Agradeço ao técnico pela confiança.', 4, 0]] },
  { se: (m) => m[3] < 60, q: 'As críticas depois de hoje incomodam?', r: [['Fazem parte. Respondo no campo.', 3, 0], ['Quem critica nunca chutou uma bola.', -3, 4]] },
  { se: () => true, q: 'Falam do seu nome em outros clubes. Você sai?', r: [['Minha cabeça está aqui.', 4, -1], ['Vamos ver o que aparece.', -3, 4]] },
];

const venceu = (m) => !!m && (m[0] > m[1] || m[2] === 1), sorteia = (q, l, n) => { const p = [...l], o = []; while (o.length < n && p.length) o.push(...p.splice((q() * p.length) | 0, 1)); return o; };
const poisson = (q, l) => { let n = 0, p = Math.exp(-l), s = p; const u = q(); while (u > s && n < 9) { n++; p *= l / n; s += p; } return n; };
// placar dos jogos em que não estou
export function outro(sem, r, i, fa, fb) { const q = mulberry(sem + r * 977 + i * 131 + 7), d = (fa - fb + 2) * 0.028; return [poisson(q, 1.35 * Math.exp(d)), poisson(q, 1.35 * Math.exp(-d))]; }
// que nível de jogador um clube, ou uma seleção, procura
export const exige = (f) => 62 + (f - 74) * 1.2, exigeSel = (f) => Math.round(68 + (f - 80) * 0.7);
export const salario = (g, f) => Math.max(10, Math.round((Math.pow(Math.max(4, g - 48), 2.2) / 12) * lerp(0.7, 1.3, clamp((f - 74) / 22)) / 5) * 5);
export const status = (c) => (c.q === 'b' && c.conf < TITULAR ? 'Reserva' : c.conf < TITULAR ? 'Em teste' : c.conf < 62 ? 'Titular' : c.conf < 85 ? 'Peça-chave' : 'Ídolo');
const juventude = (id) => (id < 20 ? 1.3 : id < 23 ? 1.1 : id < 26 ? 0.9 : id < 29 ? 0.65 : id < 32 ? 0.4 : 0.2);

// ───── lances ─────
export const TIPO = { penalti: 'Pênalti', falta: 'Falta', cara: 'Cara a cara', longe: 'De fora da área' };
export const PRESSA = { cara: 7, longe: 8 };   // segundos para bater com a bola rolando
// clube sem estádio próprio no jogo manda as partidas num que combina com o lugar; a tela só diz o nome de quem tem
const casaDe = (x) => (x.casa ? x.est : x.div === 1 ? (x.f < 80 ? 'vila' : 'maraca') : x.div === 0 ? 'wembley' : 'arena');
const marcador = (b, d, lado) => { const l = Math.hypot(b.x, b.z), ux = -b.x / l, uz = -b.z / l; return { x: b.x + ux * d - uz * lado, z: b.z + uz * d + ux * lado, y: 0, h: 1, delay: 9, marca: true }; };
export function cena(tipo, sem) {
  const q = mulberry(sem); if (tipo === 'penalti') return { tipo, ball: { x: 0, z: 11 }, wall: [] };
  const no = (a, b, ab) => { const d = lerp(a, b, q()), t = (q() - 0.5) * 2 * ab; return { x: Math.sin(t) * d, z: Math.cos(t) * d }; };
  if (tipo === 'falta') { const ball = foraDaArea(no(17.5, 26, 0.45)), n = 3 + ((q() * 3) | 0); return { tipo, ball, n, wall: autoWall(ball, n) }; }
  if (tipo === 'cara') { const ball = no(12, 16, 0.55); return { tipo, ball, wall: q() < 0.7 ? [marcador(ball, lerp(2.6, 4, q()), (q() < 0.5 ? -1 : 1) * lerp(0.55, 1, q()))] : [] }; }
  const ball = no(17, 22, 0.42), s = q() < 0.5 ? -1 : 1, wall = [marcador(ball, lerp(3.4, 4.6, q()), s * lerp(0.35, 0.75, q()))]; if (q() < 0.45) wall.push(marcador(ball, lerp(5.5, 7, q()), -s * lerp(0.9, 1.6, q()))); return { tipo, ball, wall };
}

export const carreira = {
  get c() { return store.s.carr?.q ? store.s.carr : null; },
  valores(c = this.c) { return c.at.map((v) => Math.floor(v / 10)); },
  geral(c = this.c) { return geral(c.q, this.valores(c)); },
  // o que os atributos fazem em campo
  efeito(c = this.c) { const v = this.valores(c); if (c.q === 'g' && c.inv.includes('an')) v[2] = Math.min(TETO, v[2] + 5); return (c.q === 'b' ? efeitoB : efeitoG)(v); },
  tem: (c, i) => c.inv.includes(i),
  // ───── começo ─────
  cria({ q, nac, clube }) {
    const sem = (Math.random() * 1e9) | 0, R = mulberry(sem), f = clubePor(clube).f, ant = store.s.carr?.ant || [];
    const c = { q, nac, ano: ANO0, id: IDADE0, clube, cont: 3, sal: 0, at: Array.from({ length: 6 }, () => 600 + ((R() * 45) | 0)), conf: 0, fama: Math.round(clamp((f - 74) * 0.5, 0, 12)), din: 0, foco: 0, inv: [], hist: [], tit: {}, max: 0, ant };
    c.max = this.geral(c); c.sal = salario(c.max, f); c.conf = this.chegada(c, f); store.s.carr = c; this.abreAno(c, f >= 84); store.save(); return c;
  },
  chegada: (c, f) => Math.round(clamp(52 + (carreira.geral(c) - exige(f)) * 2.4, 14, 75)),
  // sorteia adversários, copa e metas de um ano
  abreAno(c, liberta) {
    const eu = clubePor(c.clube); Object.assign(c, { sem: (Math.random() * 1e9) | 0, i: 0, meus: [], conv: null, jogo: null, tr: 0, tn: null, rep: 0, ent: null, res: null, of: null }); const q = mulberry(c.sem);
    const F = ['fla', 'rma', 'bar'].filter((id) => id !== c.clube && clubePor(id).div === eu.div), L = sorteia(q, daDiv(eu.div).map((x) => x.id).filter((id) => id !== c.clube && !F.includes(id)), RODADAS - F.length); c.adv = sorteia(q, [...F, ...L], RODADAS);
    c.comp = eu.div === 0 ? (PLATA.includes(eu.id) ? 'li' : 'ch') : liberta ? 'li' : 'cb'; c.obj = this.metas(c, q); this.avanca(c);
  },
  metas(c, q) {
    const eu = clubePor(c.clube), pos = clamp(c.adv.filter((id) => clubePor(id).f > eu.f).length + 1, 1, 7), g = this.geral(c), o = [['pos', pos]];
    o.push(c.q === 'b' ? ['gol', c.conf < TITULAR ? 7 : Math.round(lerp(13, 22, clamp((g - 60) / 32)))] : ['def', Math.round(lerp(28, 38, clamp((g - 60) / 32)))]);
    o.push(q() < 0.5 ? ['nota', 70] : ['copa', eu.f >= 90 ? 3 : 2]); return o;
  },
  // ───── calendário ─────
  torneio: (c) => (c.ano % 4 === 2 ? 'cm' : c.ano % 4 === 0 ? (SUL.includes(c.nac) ? 'ca' : EUR.includes(c.nac) ? 'eu' : 'cn') : null),
  jogosSel: (c) => (carreira.torneio(c) === 'cm' ? 4 : 3),
  vale(c, i) {
    const t = VAGAS[i], m = c.meus; if (t === 'l') return true; if (t === 'c') return COPA.filter((x) => x < i).every((x) => venceu(m[x]));
    if (t === 'm') return ['li', 'ch'].includes(c.comp) && COPA.every((x) => venceu(m[x]));
    const T = this.torneio(c); if (!T) return false; if (c.conv == null) c.conv = +(this.geral(c) >= exigeSel(clubePor(c.nac).f)); const n = i - SELE[0]; return !!c.conv && n < this.jogosSel(c) && SELE.slice(0, n).every((x) => venceu(m[x]));
  },
  avanca(c = this.c) { while (c.i < VAGAS.length && !this.vale(c, c.i)) { c.meus.push(null); c.i++; } if (c.i >= VAGAS.length && !c.res) this.fecha(c); },
  // adversários de mata-mata, do mais fraco ao mais forte
  rivais(c, t) {
    const q = mulberry(c.sem + 71 + t.charCodeAt(0) * 13 + t.charCodeAt(1)), eu = ['cm', 'ca', 'eu', 'cn'].includes(t) ? c.nac : c.clube, meu = clubePor(c.clube); let P, n = 3;
    if (t === 'cb') P = daDiv(1); else if (t === 'li') P = [...daDiv(1).filter((x) => x.f >= 80), ...PLATA.map(clubePor)]; else if (t === 'ch') P = daDiv(0).filter((x) => !PLATA.includes(x.id));
    else if (t === 'mu') { P = meu.div === 0 && !PLATA.includes(meu.id) ? ['fla', 'pal', 'riv', 'boc'].map(clubePor) : daDiv(0).filter((x) => x.f >= 93); n = 1; }
    else { const S = daDiv(SEL); if (t === 'cm') { P = S; n = 4; } else if (t === 'ca') P = S.filter((x) => SUL.includes(x.id) || ['mex', 'eua'].includes(x.id)); else if (t === 'eu') P = S.filter((x) => EUR.includes(x.id)); else P = S.filter((x) => !SUL.includes(x.id) && !EUR.includes(x.id)); }
    return sorteia(q, P.filter((x) => x.id !== eu), n).sort((a, b) => a.f - b.f);
  },
  time: (id, selecao) => { const x = clubePor(id); return { ...x, esc: { ...x.esc, est: 0 }, ...(selecao && { selecao }) }; },
  clubeDe(c, i) { return i ? clubePor(c.adv[i - 1]) : clubePor(c.clube); },
  partida(c = this.c, i = c.i) {
    if (i >= VAGAS.length) return null; const t = VAGAS[i], q = mulberry(c.sem + i * 53), h = q(), w = q(); let eu = clubePor(c.clube), op, casa = true, comp = 'lg', fase = 0, r = 0, final = false;
    if (t === 'l') { r = LIGA.indexOf(i); const [a, b] = jogos(r).find((p) => p.includes(0)); casa = !a; op = this.clubeDe(c, a || b); }
    else if (t === 'c') { const k = COPA.indexOf(i); comp = c.comp; fase = k + 1; op = this.rivais(c, comp)[k]; final = k === 2; casa = final || q() < 0.5; }
    else if (t === 'm') { comp = 'mu'; fase = 3; op = this.rivais(c, 'mu')[0]; final = true; }
    else { comp = this.torneio(c); const k = i - SELE[0], n = this.jogosSel(c); eu = clubePor(c.nac); op = this.rivais(c, comp)[k]; fase = 4 - n + k; final = k === n - 1; }
    // a dificuldade vem da força do adversário: quanto maior o clube, melhores os adversários
    const k = clamp((op.f - 74) / 22), neutro = final || t === 's', dono = casa ? eu : op, est = neutro ? ['maraca', 'wembley', 'arena'][(q() * 3) | 0] : casaDe(dono), d = (eu.f - op.f + (final || t === 's' ? 0 : casa ? 2 : -2)) * 0.026;
    return { i, t, comp, fase, sabe: neutro || dono.casa, r, final, mata: t !== 'l', c: op, eu, casa, d, k, gk: { penalti: lerp(1.3, 2.7, k), falta: lerp(1, 1.8, k), cara: lerp(1.9, 3, k), longe: lerp(0.9, 2.2, k) }, def: { penalti: lerp(2, 2.9, k), falta: Math.round(lerp(15, 36, k)), cara: Math.round(lerp(10, 26, k)), longe: Math.round(lerp(16, 38, k)) }, env: { stadium: est, time: final || h > 0.62 ? 'noite' : h < 0.4 ? 'dia' : 'poente', weather: final || w < 0.78 ? 'limpo' : w < 0.9 ? 'nublado' : 'chuva' } };
  },
  // ───── a partida: lista de acontecimentos por minuto. t: 'meu' (lance meu), 'nos', 'eles' (gols de que não participo) ─────
  roteiro(c = this.c, m = this.partida(c)) {
    const q = mulberry(c.sem + m.i * 7919 + 11 + (c.rep || 0) * 104729), sel = m.t === 's', banco = c.q === 'b' && c.conf < TITULAR && !sel, entra = banco ? 56 + ((q() * 10) | 0) : 0, ev = [], minuto = (de) => { let v; do v = de + 2 + ((q() * (89 - de)) | 0); while (ev.some((e) => e.m === v)); return v; };
    const tipos = (T) => { let u = q() * T.reduce((s, [, p]) => s + p, 0); return T.find(([, p]) => (u -= p) < 0)?.[0] || T[0][0]; };
    if (c.q === 'b') {
      const n = (banco ? 2 : 3 + (q() < 0.5 + m.d)) + (this.tem(c, 'an') ? 1 : 0); for (let i = 0; i < n; i++) ev.push({ m: minuto(entra), t: 'meu', tipo: tipos([['cara', 0.34], ['longe', 0.24], ['falta', 0.25], ['penalti', 0.17]]), s: (q() * 1e9) | 0 });
      for (let i = poisson(q, (banco ? 0.85 : 0.5) * Math.exp(m.d)); i > 0; i--) { const v = minuto(0); ev.push({ m: v, t: 'nos', p: v > entra && q() < 0.22 + (this.valores(c)[4] - BASE) * 0.004 }); }
      for (let i = poisson(q, 1.95 * Math.exp(-m.d)); i > 0; i--) ev.push({ m: minuto(0), t: 'eles' });
    } else {
      const n = clamp(Math.round(4.1 * Math.exp(-m.d * 0.7) + (q() - 0.5) * 2), 3, 6); for (let i = 0; i < n; i++) ev.push({ m: minuto(0), t: 'meu', tipo: tipos([['longe', 0.34], ['cara', 0.28], ['falta', 0.22], ['penalti', 0.16]]), s: (q() * 1e9) | 0 });
      for (let i = poisson(q, 1.75 * Math.exp(m.d)); i > 0; i--) ev.push({ m: minuto(0), t: 'nos' });
    }
    if (banco) ev.push({ m: entra, t: 'entra' }); return ev.sort((a, b) => a.m - b.m || (a.t === 'entra' ? -1 : 1));
  },
  // abre a partida, ou retoma a que ficou no meio: o que já aconteceu vem do roteiro e das letras guardadas
  abre(c = this.c) {
    const m = this.partida(c), J = { m, q: c.q, ev: this.roteiro(c, m), k: 0, a: 0, b: 0, g: 0, as: 0, n: 0, sof: 0, nota: 60, pen: 0, log: [], c }; for (const r of c.jogo?.r || '') { while (this.vez(J)?.t !== 'meu') if (!this.passa(J)) break; if (this.vez(J)?.t === 'meu') this.resolve(J, r, true); } return J;
  },
  vez(J) { const e = J.ev[J.k]; if (e) return e; if (!J.dec && J.m.mata && J.a === J.b) { J.dec = { m: 120, t: 'meu', tipo: 'penalti', dec: true, s: 1 }; J.ev.push(J.dec); return J.dec; } return null; },
  passa(J) { const e = this.vez(J); if (!e || e.t === 'meu') return null; J.k++; if (e.t === 'nos') { J.a++; if (e.p) { J.as++; J.nota += 8; } } if (e.t === 'eles') J.b++; J.log.push(e); return e; },
  // r: g gol (meu ou, no gol, sofrido), a passe para gol, p passe errado, d defendido, f para fora
  resolve(J, r, quieto) {
    const e = J.ev[J.k], c = J.c; e.r = r; J.k++; J.n++; J.log.push(e); if (!quieto) { c.jogo = { r: (c.jogo?.r || '') + r }; }
    if (e.dec) { // disputa de pênaltis: quem acerta aqui vence; quem erra vai para as alternadas, meio a meio
      const bom = J.q === 'b' ? r === 'g' : r !== 'g'; J.pen = bom || mulberry(c.sem + J.m.i * 31 + 5 + (c.rep || 0) * 104729)() < 0.4 ? 1 : 2; J.nota += bom ? 10 : -6; if (!quieto) store.save(); return e;
    }
    if (J.q === 'b') { if (r === 'g') { J.a++; J.nota += J.g ? 8 : 11; J.g++; } else if (r === 'a') { J.a++; J.as++; J.nota += 8; } else J.nota -= r === 'd' ? 1 : r === 'p' ? 2 : 3; }
    else if (r === 'g') { J.b++; J.sof++; J.nota -= e.tipo === 'penalti' ? 2 : 4; } else { J.g += r === 'd'; J.nota += r === 'd' ? (e.tipo === 'penalti' ? 10 : 6) : 2; }
    if (!quieto) store.save(); return e;
  },
  notaDe(J) { const w = J.a > J.b || J.pen === 1, l = J.a < J.b || J.pen === 2; return clamp(Math.round(J.nota + (w ? 4 : l ? -3 : 0) + (J.q === 'g' && !J.b ? 7 : 0)), 30, 100); },
  // chance de o passe virar gol
  passe(c = this.c, m = this.partida(c)) { return clamp(0.26 + (this.valores(c)[4] - BASE) * 0.007 + m.d * 0.25, 0.15, 0.7); },
  // chance de acerto quando a partida é simulada; os números saíram de test/carreira-taxa.mjs
  chance(c, m, tipo) {
    const x = (this.geral(c) - 60) / 39; if (c.q === 'b') return clamp({ penalti: 0.78 - 0.27 * m.k, falta: 0.54 - 0.22 * m.k, cara: 0.76 - 0.2 * m.k, longe: 0.65 - 0.4 * m.k }[tipo] + x * 0.12, 0.1, 0.95);
    return clamp({ penalti: 0.56 - 0.18 * m.k, falta: 0.64 - 0.07 * m.k, cara: 0.74 - 0.14 * m.k, longe: 0.68 - 0.1 * m.k }[tipo] + x * 0.14, 0.1, 0.95);
  },
  simula(J) { while (this.vez(J)) { const e = this.vez(J); if (e.t !== 'meu') { this.passa(J); continue; } const ok = Math.random() < this.chance(J.c, J.m, e.tipo); this.resolve(J, J.q === 'b' ? (ok ? 'g' : Math.random() < 0.5 ? 'd' : 'f') : ok ? 'd' : 'g', true); } return J; },
  // ───── fim da partida ─────
  conclui(J) {
    const c = J.c, m = J.m, foto = JSON.stringify(c), chave = `${c.sem}:${m.i}`, nota = this.notaDe(J), g0 = this.geral(c), v0 = this.valores(c), conf0 = c.conf, fama0 = c.fama, win = J.a > J.b || J.pen === 1, lose = J.a < J.b || J.pen === 2; c.meus.push([J.a, J.b, J.pen, nota, J.g, J.as]); c.i++; c.jogo = null; c.tr = c.rep = 0; c.tn = null;
    const ganho = Math.max(0.6, (nota - 52) / 10) * 0.8; for (let i = 0; i < 6; i++) this.cresce(c, i, ganho);
    if (m.t !== 's') c.conf = Math.round(clamp(c.conf + clamp((nota - 66 - (m.eu.f - 80) * 0.2) * 0.34, -7, 7) + (win ? 1 : lose ? -1 : 0), 0, 100));
    c.fama = Math.round(clamp(c.fama + (nota - 66) * 0.06 * (m.t === 'l' ? 1 : 1.6) * lerp(0.7, 1.3, clamp((m.eu.f - 74) / 22)) + (win && m.final ? 5 : 0), 0, 100)); const din = c.sal * 4 + (c.q === 'b' ? J.g : J.b ? 0 : 1) * Math.round(c.sal * 0.4); c.din += din;
    let tit = null; if (win && m.final) { tit = m.comp; c.tit[tit] = (c.tit[tit] || 0) + 1; }
    const R = mulberry(c.sem + m.i * 97 + 3), E = ENTREV.map((e, i) => i).filter((i) => ENTREV[i].se(c.meus[m.i]) && (c.q === 'b' || i)); c.ent = R() < 0.4 ? E[(R() * E.length) | 0] : null;
    c.max = Math.max(c.max, this.geral(c)); const seg = c.conv; this.avanca(c); store.save();
    const vale = Math.round((win ? 60 : 20) + Math.max(0, nota - 60) + (tit ? 600 : 0)), pago = this.pago?.chave === chave ? this.pago.n : 0; this.pago = { chave, n: Math.max(vale, pago) }; this.volta = win ? null : { c, foto };
    return { nota, win, lose, din, tit, conf: c.conf - conf0, fama: c.fama - fama0, g0, g: this.geral(c), sobe: this.valores(c).map((v, i) => v - v0[i]), liga: m.t === 'l' && m.r === RODADAS - 1 && this.posicao(c) === 1, convocado: seg == null && c.conv === 1, fim: !!c.res, moedas: Math.max(0, vale - pago) };
  },
  // Repetir a partida que não foi vencida: a carreira volta ao que era antes do apito e o roteiro é sorteado de novo (rep entra na semente).
  // Só dá na tela do resultado, por isso a foto fica na memória. As moedas já pagas por esta partida são descontadas da próxima vez.
  podeRepetir() { return !!this.volta && this.volta.c === this.c; },
  repete() { if (!this.podeRepetir()) return false; const c = JSON.parse(this.volta.foto); c.jogo = null; c.rep = (c.rep || 0) + 1; this.volta = null; store.s.carr = c; store.save(); return true; },
  // ganho em décimos de ponto: a idade e o quanto falta para o teto freiam
  cresce(c, i, base) { const v = c.at[i], d = Math.max(0, Math.round(base * juventude(c.id) * clamp((1000 - v) / 210, 0.1, 1) + (mulberry(c.sem + c.i * 17 + i)() - 0.5) * 0.98)); c.at[i] = Math.min(TETO * 10, v + d); return d; },
  // ───── treino da semana: três bolas, nota de A a D ─────
  NOTAS: ['D', 'C', 'B', 'A'],
  // Repetindo, vale a melhor nota: tn guarda [nota, quanto subiu] e o ganho antigo sai antes de o novo entrar.
  podeTreinar: (c) => !c.jogo?.r && (!c.tr || (!!c.tn && c.tn[0] < 3)),
  treina(ok, c = this.c) {
    const f = c.foco, era = c.tr ? c.tn || [3, 0] : null; if (era && ok <= era[0]) { const v = this.valores(c)[f], g = this.geral(c); return { ok, d: 0, vale: era[0], de: v, para: v, g0: g, g }; }
    if (era) c.at[f] -= era[1]; const v0 = this.valores(c)[f], g0 = this.geral(c), d = this.cresce(c, f, [3, 6, 9, 12][ok] * (this.tem(c, 'pf') ? 1.3 : 1)); c.tr = 1; c.tn = [ok, d]; c.max = Math.max(c.max, this.geral(c)); store.save(); return { ok, d, de: v0, para: this.valores(c)[f], g0, g: this.geral(c) };
  },
  // o exercício de cada atributo
  exercicio(c, n) {
    const id = EVO[c.q].at[c.foco].id, s = (c.sem + c.i * 811 + n * 37) >>> 0, k = clamp((this.geral(c) - 60) / 36), t = { forca: 'longe', penalti: 'penalti', falta: 'falta', efeito: 'falta', tecnica: 'cara', frieza: 'penalti', elas: 'longe', reflexo: 'cara', posicao: 'falta', alcance: 'longe', manejo: 'cara', baixa: 'penalti' }[id];
    return { ...cena(t, s), gk: { penalti: lerp(1.2, 2.6, k) + (id === 'frieza' ? 0.3 : 0), falta: lerp(0.8, 1.7, k), cara: lerp(1.8, 2.9, k), longe: lerp(0.8, 2.1, k) }[t], cob: { falta: 14 + 20 * k, cara: 6 + 18 * k, longe: 15 + 21 * k, penalti: 0 }[t] | 0, def: lerp(1.6, 2.8, k) };
  },
  compra(id, c = this.c) { const p = this.preco(id, c); if (!INV[id] || c.inv.includes(id) || c.din < p || c.id < (INV[id].de || 0)) return false; c.din -= p; c.inv.push(id); store.save(); return true; },
  preco: (id, c = carreira.c) => c.sal * INV[id].sem,
  responde(i, c = this.c) { const r = ENTREV[c.ent]?.r[i]; if (!r) return null; c.conf = clamp(c.conf + r[1], 0, 100); c.fama = clamp(c.fama + r[2], 0, 100); c.ent = null; store.save(); return r; },
  // ───── tabela e números ─────
  rodada(r, c = this.c) { const m = c.meus[LIGA[r]]; return jogos(r).map(([a, b], i) => ({ a, b, g: !a || !b ? m && (a ? [m[1], m[0]] : [m[0], m[1]]) : c.i > LIGA[r] ? outro(c.sem, r, i, this.clubeDe(c, a).f, this.clubeDe(c, b).f) : null })); },
  feitas(c = this.c) { return LIGA.filter((i) => i < c.i).length; },
  tabela(c = this.c) {
    const T = Array.from({ length: RODADAS + 1 }, (_, i) => ({ i, c: this.clubeDe(c, i), p: 0, j: 0, v: 0, gp: 0, gc: 0 }));
    for (let r = 0; r < this.feitas(c); r++) for (const { a, b, g } of this.rodada(r, c)) for (const [x, f, s] of [[T[a], g[0], g[1]], [T[b], g[1], g[0]]]) { x.j++; x.gp += f; x.gc += s; x.p += f > s ? 3 : f === s ? 1 : 0; x.v += f > s; }
    return T.sort((x, y) => y.p - x.p || y.v - x.v || y.gp - y.gc - x.gp + x.gc || y.gp - x.gp || x.i - y.i);
  },
  posicao(c = this.c) { return this.tabela(c).findIndex((x) => !x.i) + 1; },
  numeros(c = this.c, so) { const M = c.meus.filter((m, i) => m && (!so || VAGAS[i] === so)), s = (i) => M.reduce((t, m) => t + m[i], 0); return { j: M.length, g: s(4), a: s(5), n: M.length ? Math.round(s(3) / M.length) : 0, zero: M.filter((m) => !m[1]).length, v: M.filter(venceu).length }; },
  // onde parei na copa: 0 fora na primeira, 1 semifinal, 2 vice, 3 campeão; null se ainda não jogou
  naCopa(c = this.c) { const J = COPA.map((i) => c.meus[i]).filter(Boolean); return J.length ? J.filter(venceu).length : null; },
  meta(c, [t, n]) { const N = this.numeros(c); return { pos: () => [this.feitas(c) ? this.posicao(c) : 0, this.feitas(c) > 0 && this.posicao(c) <= n], gol: () => [N.g, N.g >= n], def: () => [N.g, N.g >= n], nota: () => [N.n, N.j > 0 && N.n >= n], copa: () => [this.naCopa(c) || 0, (this.naCopa(c) || 0) >= n] }[t](); },
  // artilheiro dos outros times, para o prêmio
  rivalGols: (c) => 13 + ((mulberry(c.sem + 5)() * 11) | 0),
  // ───── fim da temporada ─────
  fecha(c) {
    const pos = this.posicao(c), N = this.numeros(c), L = this.numeros(c, 'l'), T = [], P = []; if (pos === 1) { T.push('lg'); c.tit.lg = (c.tit.lg || 0) + 1; } if (this.naCopa(c) === 3) T.push(c.comp); if (venceu(c.meus[NA('m')[0]])) T.push('mu'); if (c.conv && SELE.slice(0, this.jogosSel(c)).every((i) => venceu(c.meus[i]))) T.push(this.torneio(c));
    if (c.q === 'b' && L.g > this.rivalGols(c)) P.push('art'); if (c.q === 'g' && L.zero >= 4) P.push('luv'); if (L.n >= 78 && pos <= 3) P.push('cra'); if (c.id <= 20 && N.n >= 74 && !c.tit.rev) P.push('rev');
    if (N.n >= 76 + mulberry(c.sem + 9)() * 9 && c.fama >= 70 && this.geral(c) >= 84 && T.some((t) => ['li', 'ch', 'mu', 'cm'].includes(t) || (t === 'lg' && !clubePor(c.clube).div))) P.push('bol');
    for (const p of P) c.tit[p] = (c.tit[p] || 0) + 1; const obj = c.obj.map((o) => this.meta(c, o)[1]), ok = obj.filter(Boolean).length; c.conf = Math.round(clamp(c.conf + ok * 7 - (3 - ok) * 5 + T.length * 6, 0, 100)); c.fama = Math.round(clamp(c.fama + T.length * 4 + P.length * 3 + (P.includes('bol') ? 8 : 0), 0, 100)); c.din += c.sal * (ok * 4 + T.length * 8); c.cont--;
    c.res = { pos, t: T, p: P, o: obj.map(Number) }; c.hist.push({ a: c.ano, c: c.clube, j: N.j, g: N.g, s: N.a, n: N.n, p: pos, t: [...T, ...P], o: this.geral(c) }); c.of = this.propostas(c, N);
  },
  // Propostas: clubes que procuram um jogador do meu nível. O atual renova se o técnico confia; com contrato, fico se não for dispensado.
  propostas(c, N) {
    const q = mulberry(c.sem + 991), f = clubePor(c.clube).f, g = this.geral(c), em = this.tem(c, 'em'), nivel = g + clamp((N.n - 70) * 0.25, -3, 4) + (c.fama - 30) * 0.05 + (em ? 3 : 0), O = [], poe = (x, tipo) => O.push({ c: x.id, s: Math.round(salario(g, x.f) * (em ? 1.2 : 1) * (tipo ? 1.05 : lerp(0.95, 1.2, q())) / 5) * 5, n: 2 + ((q() * 3) | 0), t: tipo });
    if (c.conf >= (c.cont > 0 ? 15 : 30) && g >= exige(f) - 9 - (c.id < 21 ? 20 : 0)) c.cont > 0 ? O.push({ c: c.clube, s: c.sal, n: c.cont, t: 1 }) : poe(clubePor(c.clube), 2);
    const S = [...daDiv(0), ...daDiv(1)].filter((x) => x.id !== c.clube), bons = S.filter((x) => exige(x.f) <= nivel + 1.5 && x.f >= Math.min(f - 5, 90)), peso = (x) => x.f + q() * 7; bons.sort((a, b) => peso(b) - peso(a)); for (const x of bons.slice(0, 3)) poe(x, 0);
    if (O.length < 2) for (const x of sorteia(q, S.filter((x) => x.f < Math.max(78, f) && !O.some((o) => o.c === x.id)), 2)) poe(x, 0); return O;
  },
  obrigado: (c) => c.id >= FIM, podeParar: (c) => c.id >= PENDURA,
  // assina com a proposta i e começa a temporada seguinte, um ano mais velho
  assina(i, c = this.c) {
    const o = c.of[i], mudou = o.c !== c.clube, f = clubePor(o.c).f, foi4 = c.res.pos <= 4 && clubePor(c.clube).div === 1; c.id++; c.ano++; const fi = this.tem(c, 'fi') ? 0.5 : 1, R = mulberry(c.sem + 404); if (c.id >= 32) for (let k = 0; k < 6; k++) c.at[k] = Math.max(BASE * 10, Math.round(c.at[k] - (c.id - 30) * 5 * fi * (0.7 + R() * 0.6)));
    c.clube = o.c; c.sal = o.s; c.cont = o.n; if (mudou) c.conf = Math.max(this.chegada(c, f), Math.min(55, c.fama)); else c.conf = Math.round(lerp(c.conf, 55, 0.25)); c.inv = []; this.abreAno(c, mudou ? f >= 84 : foi4); store.save(); return c;
  },
  // ───── aposentadoria: fica o resumo ─────
  totais(c = this.c) { const H = c.hist, s = (k) => H.reduce((t, h) => t + h[k], 0), N = c.res ? { j: 0, g: 0, a: 0, n: 0 } : this.numeros(c), j = s('j') + N.j; return { j, g: s('g') + N.g, a: s('s') + N.a, n: j ? Math.round((H.reduce((t, h) => t + h.n * h.j, 0) + N.n * N.j) / j) : 0, t: Object.entries(c.tit).reduce((t, [k, n]) => t + (COMP[k] ? n : 0), 0), clubes: [...new Set([...H.map((h) => h.c), c.clube])] }; },
  para(nome, c = this.c) { const T = this.totais(c), r = { nome: String(nome || 'Craque').slice(0, 12), q: c.q, nac: c.nac, de: ANO0, ate: c.ano, j: T.j, g: T.g, a: T.a, n: T.n, t: T.t, b: c.tit.bol || 0, m: c.max, cl: T.clubes.slice(-6) }; store.s.carr = { ant: [r, ...(c.ant || [])].slice(0, 6) }; store.save(); return r; },
  larga() { const ant = store.s.carr?.ant || []; store.s.carr = ant.length ? { ant } : undefined; store.save(); },
  // o que veio da nuvem é conferido campo a campo
  limpa(x) {
    const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, clube = (id) => typeof id === 'string' && [0, 1].includes(clubePor(id)?.div), sel = (id) => typeof id === 'string' && clubePor(id)?.div === SEL, lista = (l) => (Array.isArray(l) ? l : []), T = (k) => COMP[k] || PREMIOS[k]; if (!x || typeof x !== 'object') return null;
    const ant = lista(x.ant).filter((r) => r && typeof r.nome === 'string' && EVO[r.q] && sel(r.nac) && ['de', 'ate', 'j', 'g', 'a', 'n', 't', 'b', 'm'].every((k) => int(r[k], 0, 1e5)) && lista(r.cl).every(clube)).slice(0, 6).map(({ nome, q, nac, de, ate, j, g, a, n, t, b, m, cl }) => ({ nome: nome.slice(0, 12), q, nac, de, ate, j, g, a, n, t, b, m, cl: lista(cl).slice(0, 6) })), so = ant.length ? { ant } : null;
    const jogo = (m) => m === null || (Array.isArray(m) && m.length === 6 && int(m[0], 0, 30) && int(m[1], 0, 30) && int(m[2], 0, 2) && int(m[3], 30, 100) && int(m[4], 0, 30) && int(m[5], 0, 30));
    const vale = EVO[x.q] && sel(x.nac) && clube(x.clube) && int(x.id, IDADE0, FIM) && x.ano === ANO0 + x.id - IDADE0 && int(x.cont, 0, 5) && int(x.sal, 1, 1e5) && Array.isArray(x.at) && x.at.length === 6 && x.at.every((v) => int(v, BASE * 10, TETO * 10)) && int(x.conf, 0, 100) && int(x.fama, 0, 100) && int(x.din, 0, 1e8) && int(x.foco, 0, 5) && int(x.sem, 0, 1e9) && int(x.i, 0, VAGAS.length) && Array.isArray(x.meus) && x.meus.length === x.i && x.meus.every(jogo) && LIGA.every((i) => i >= x.i || x.meus[i])
      && Array.isArray(x.adv) && x.adv.length === RODADAS && new Set(x.adv).size === RODADAS && x.adv.every((i) => clube(i) && i !== x.clube) && ['cb', 'li', 'ch'].includes(x.comp) && [null, 0, 1].includes(x.conv) && Array.isArray(x.obj) && x.obj.length === 3 && x.obj.every((o) => Array.isArray(o) && ['pos', 'gol', 'def', 'nota', 'copa'].includes(o[0]) && int(o[1], 1, 100)) && Array.isArray(x.hist) && x.hist.length <= 30;
    if (!vale) return so; const hist = x.hist.filter((h) => h && int(h.a, ANO0, 2100) && clube(h.c) && ['j', 'g', 's', 'n', 'p', 'o'].every((k) => int(h[k], 0, 999))).map((h) => ({ a: h.a, c: h.c, j: h.j, g: h.g, s: h.s, n: h.n, p: h.p, t: lista(h.t).filter(T).slice(0, 12), o: h.o })), tit = {}; for (const k of [...Object.keys(COMP), ...Object.keys(PREMIOS)]) if (int(x.tit?.[k], 1, 99)) tit[k] = x.tit[k];
    const c = { q: x.q, nac: x.nac, ano: x.ano, id: x.id, clube: x.clube, cont: x.cont, sal: x.sal, at: [...x.at], conf: x.conf, fama: x.fama, din: x.din, foco: x.foco, inv: Object.keys(INV).filter((i) => lista(x.inv).includes(i)), hist, tit, max: int(x.max, 60, 99) ? x.max : 60, ant, sem: x.sem, i: x.i, meus: x.meus.map((m) => m && [...m]), conv: x.conv, jogo: typeof x.jogo?.r === 'string' && /^[gapdf]{0,9}$/.test(x.jogo.r) ? { r: x.jogo.r } : null, tr: x.tr ? 1 : 0, tn: x.tr && Array.isArray(x.tn) && int(x.tn[0], 0, 3) && int(x.tn[1], 0, 60) ? [x.tn[0], x.tn[1]] : null, rep: int(x.rep, 0, 999) ? x.rep : 0, ent: int(x.ent, 0, ENTREV.length - 1) ? x.ent : null, res: null, of: null, adv: [...x.adv], comp: x.comp, obj: x.obj.map((o) => [o[0], o[1]]) };
    // temporada encerrada: precisa do resumo e de pelo menos uma proposta
    if (c.i >= VAGAS.length) { const r = x.res, of = lista(x.of).filter((o) => o && clube(o.c) && int(o.s, 1, 1e5) && int(o.n, 1, 5)).map((o) => ({ c: o.c, s: o.s, n: o.n, t: int(o.t, 0, 2) ? o.t : 0 })); if (!r || !int(r.pos, 1, 10) || !of.length) return so; c.res = { pos: r.pos, t: lista(r.t).filter((k) => COMP[k]), p: lista(r.p).filter((k) => PREMIOS[k]), o: [0, 1, 2].map((i) => (lista(r.o)[i] ? 1 : 0)) }; c.of = of; } return c;
  },
};
// o que game.start recebe
export function sessaoJogo(c = carreira.c) { const J = carreira.abre(c), m = J.m, sel = m.t === 's'; return { kind: 'carr', cr: J, q: c.q, eu: carreira.time(m.eu.id), team: m.c, fora: !m.casa && !sel, keeper: m.c.k, env: m.env, efe: carreira.efeito(c) }; }
export function sessaoTreino(c = carreira.c) { const eu = clubePor(c.clube), op = clubePor(c.adv[c.i % RODADAS]); return { kind: 'carr', tr: { n: 0, ok: 0, l: '' }, q: c.q, eu: carreira.time(eu.id), team: op, keeper: op.k, env: { stadium: casaDe(eu), time: 'dia', weather: 'limpo' }, efe: carreira.efeito(c) }; }
