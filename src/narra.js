// Narração curta em texto. Só fala quando há algo a dizer, e não repete a última frase.
import { GOAL } from './physics.js';
const F = {
  ganha: ['Se fizer, acabou!', 'Um gol e a vitória é sua.', 'A torcida já está de pé.'],
  perde: ['Não pode errar agora.', 'Se errar, acabou.', 'Silêncio no estádio.'],
  dGanha: ['Pegou, ganhou!', 'Uma defesa e a vitória é sua.'], dPerde: ['Só uma defesa salva.', 'Precisa pegar essa.'],
  recorde: ['Mais um e é a sua melhor marca.', 'Esta vale recorde!'], ultima: ['Última cobrança.', 'Esta é a saideira.'], falta1: ['Só falta uma para fechar.', 'Mais uma e o desafio é seu.'],
  quente: ['Pé quente hoje!', 'Ninguém segura.', 'O goleiro já nem dorme.'], seco: ['A torcida está impaciente.', 'Está devendo um gol.', 'Respira e capriche nesta.'],
  longe: ['De longe! Tem que pegar em cheio.', 'Daqui, só com um chutaço.'], chuva: ['Gramado molhado, a bola corre mais.'],
  ventoD: ['O vento empurra para a direita.'], ventoE: ['O vento empurra para a esquerda.'],
  gaveta: ['Onde a coruja dorme!', 'No ângulo, sem chance.', 'O goleiro só olhou.'], cavadinha: ['Teve coragem!', 'Que categoria!'], folha: ['A bola caiu de repente!', 'Dançou no ar e entrou.'],
  porBaixo: ['A barreira pulou e a bola passou.'], travGol: ['Beijou a trave e entrou!'], curva: ['Que curva foi essa!', 'Fez a volta e morreu na rede.'], distante: ['Lá do meio da rua!', 'Que distância!'], forte: ['Um foguete!', 'Nem deu para ver.'], gol: ['Bola na rede!', 'Bateu com vontade.', 'É festa na arquibancada.'],
  encaixou: ['Nas mãos do goleiro.', 'Essa foi fácil para o goleiro.'], pegou: ['O goleiro buscou!', 'Voou e pegou.', 'Que reflexo!'], barreira: ['A barreira fez o serviço.', 'Parou na barreira.'], trave: ['Caprichosa!', 'Faltou um dedo.', 'O poste salvou.'],
  raspou: ['Passou raspando!', 'Por muito pouco!'], isolou: ['Essa foi parar na arquibancada.', 'Subiu demais.'], fora: ['Faltou direção.', 'Quis tirar demais do goleiro.'],
  tQuente: ['Achou a altura!', 'Está calibrado hoje.', 'Pode dar aula disso.'], tAcerto: ['Que barulho bonito!', 'Bem no travessão!', 'Balançou a trave toda!'], tCheio: ['Em cheio! Nem ele acredita.', 'No meio do travessão!'], tQuase: ['Por um triz!', 'O travessão sentiu o vento.', 'Faltou um dedo.'], tCima: ['Soltou no alto demais.', 'Espere a mira descer.'], tBaixo: ['Entrou, mas aqui não vale.', 'Solte com a mira mais alta.'], tLonge: ['Essa foi longe.', 'Respire e tente de novo.'],
  craque: ['Olha quem vai bater: é o craque deles.', 'Esse não costuma errar.'], dFalta: ['Falta! A barreira ajuda, mas a bola faz curva.', 'De falta agora. Olho na bola.'],
  cabeca: ['Subiu mais que todo mundo!', 'Testada firme, sem defesa.', 'Parou no ar!'], ensaiada: ['Jogada de treino!', 'A barreira ficou olhando.', 'Enganou todo mundo.'],
  peguei: ['Cresceu na hora certa!', 'Fechou o gol!', 'Leu tudo!'], levei: ['Não deu para chegar.', 'Bateram bem essa.'], perderam: ['Tremeram na hora!', 'Sentiram a pressão.'],
};
let ult = ''; const diz = (k) => { const l = F[k].filter((t) => t !== ult || F[k].length < 2); return (ult = l[(Math.random() * l.length) | 0]); };
const POR = ['', '', '', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove', 'Dez'];

// O que está em jogo nesta cobrança. `decisivo` cala os tambores e deixa a torcida tensa.
export function momento(g) {
  const s = g.ses, seq = s.seq || 0, seco = s.seco || 0; let t = '', decisivo = false;
  if (s.kind === 'pen') {
    const def = g.defTurn, tenta = (v) => { const so = { me: [...s.so.me], op: [...s.so.op] }; so[def ? 'op' : 'me'].push(v); return g.soOver(so); };
    if (tenta(!def) === 'win') t = def ? 'dGanha' : 'ganha'; else if (tenta(def) === 'lose') t = def ? 'dPerde' : 'perde'; decisivo = !!t;
  }
  if (s.kind === 'serie' || g.vidas3) { const b = g.recorde(), n = g.vidas3 ? s.goals : s.stage; if (s.lives === 1) { t = s.kind === 'gol' ? 'dPerde' : 'perde'; decisivo = true; } else if (b > 1 && n === b) t = 'recorde'; }
  if (s.kind === 'sobre') { const b = g.recorde(); if (s.lives === 1) { t = 'perde'; decisivo = true; } else if (s.ch?.chefe) decisivo = true; else if (b > 1 && s.stage - 1 === b) t = 'recorde'; }
  if (s.kind === 'desafio' && !s.ch.tempo) { const f = s.ch.need - s.got; if (s.left === f) { t = f === 1 && s.left === 1 ? 'ultima' : 'perde'; decisivo = true; } else if (f === 1 && s.ch.need > 1) t = 'falta1'; }
  if (s.kind === 'amigo') {
    const resto = 5 - s.eu.length, a = s.am.d && s.am.d.lances.split('1').length - 1; if (resto === 1) t = 'ultima';
    if (s.am.d && s.goals + resto >= a && s.goals + resto - 1 < a) { t = 'perde'; decisivo = true; } else if (s.am.d && s.goals === a) { t = 'ganha'; decisivo = true; }
  }
  if (s.kind === 'dia' && s.eu.length === 4) t = 'ultima';
  if (s.kind === 'livre' && s.kicks === 4) t = 'ultima';
  return { t, decisivo, seq, seco };
}
export function antes(g, m) {
  const s = g.ses, w = s.windV || 0, novo = s.falado !== g.spot; s.falado = g.spot; if (m.t) return diz(m.t); if (s.cob?.craque) return diz('craque'); if (s.kind === 'jogada') return m.seq >= 3 && m.seq % 2 ? diz('quente') : ''; if (g.defTurn) return s.cob?.falta && novo ? diz('dFalta') : ''; if (s.trave) return m.seq >= 3 && m.seq % 2 ? diz('tQuente') : novo && g.dist > 27 ? diz('longe') : '';
  if (novo && Math.abs(w) > 3) return diz(w > 0 ? 'ventoD' : 'ventoE'); if (m.seq >= 3 && m.seq % 2) return diz('quente'); if (m.seco >= 3 && m.seco % 2) return diz('seco');
  if (novo && g.dist > 27) return diz('longe'); if (novo && !s.kicks && g.world.wet) return diz('chuva'); return '';
}
export function raspou(k) { return !k.goal && !k.saved && !k.wall && !k.post && Math.hypot(Math.max(0, Math.abs(k.x) - GOAL.hw), Math.max(0, k.y - GOAL.h)) < 0.6; }
export function depois(k, { seq = 0, held = false } = {}) {
  const m = k.trave; if (m) { if (m.acertou && seq >= 3 && seq <= 10) return `${POR[seq]} seguidas no travessão!`; return diz(m.acertou ? (m.cheio ? 'tCheio' : 'tAcerto') : m.falta < 0.35 ? 'tQuase' : m.curta || m.lado || m.falta > 1.6 ? 'tLonge' : m.acima ? 'tCima' : 'tBaixo'); }
  if (k.serve && !k.goal) return diz('tAcerto');
  if (k.goal) { if (seq >= 3 && seq <= 10 && seq !== 4) return `${POR[seq]} gols seguidos!`; return diz(k.jog === 'cruza' ? 'cabeca' : k.jog && !k.gaveta ? 'ensaiada' : k.gaveta ? 'gaveta' : k.type === 'cavadinha' ? 'cavadinha' : k.under ? 'porBaixo' : k.viaPost ? 'travGol' : k.dist > 27 ? 'distante' : k.type === 'folha' ? 'folha' : k.bend > 1 ? 'curva' : k.kmh > 108 ? 'forte' : 'gol'); }
  return diz(k.saved ? (held ? 'encaixou' : 'pegou') : k.wall ? 'barreira' : k.post ? 'trave' : raspou(k) ? 'raspou' : k.y > GOAL.h + 1 ? 'isolou' : 'fora');
}
export const defesa = (res, goal, seq = 0) => !goal && seq >= 3 && seq <= 10 && seq !== 4 ? `${POR[seq]} defesas seguidas!` : diz(goal ? 'levei' : res === 'save' ? 'peguei' : 'perderam');
