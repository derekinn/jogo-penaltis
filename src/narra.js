// Narração curta em texto. Só fala quando há algo a dizer, e não repete a última frase.
import { GOAL } from './physics.js';
import { goleiroDaSes } from './goleiros.js';
import { textoDe } from './estudo.js';
import { JEITOS } from './jeito.js';
const F = {
  ganha: ['Se fizer, acabou!', 'Um gol e a vitória é sua.', 'A torcida já está de pé.'],
  perde: ['Não pode errar agora.', 'Se errar, acabou.', 'Silêncio no estádio.'],
  dGanha: ['Pegou, ganhou!', 'Uma defesa e a vitória é sua.'], dPerde: ['Só uma defesa salva.', 'Precisa pegar essa.'],
  recorde: ['Mais um e é a sua melhor marca.', 'Esta vale recorde!'], ultima: ['Última cobrança.', 'Esta é a saideira.'], falta1: ['Só falta uma para fechar.', 'Mais uma e o desafio é seu.'],
  quente: ['Pé quente hoje!', 'Ninguém segura.', 'O goleiro já nem dorme.', 'Quem vai parar?', 'Está com toda a confiança.'],
  embalo: ['Mais um! Já virou rotina!', 'E não para de fazer!', 'Assim fica fácil demais!', 'De novo na rede!', 'Esse aí não perdoa!', 'Está impossível hoje!', 'Pode contar mais um!', 'Que fase é essa!'],
  embaloD: ['Mais uma! Que muralha!', 'De novo ele!', 'Assim ninguém faz gol!', 'Que jogo do goleiro!', 'Pode chutar que ele pega!', 'Outra defesa! Impressionante!', 'Trancou o gol e jogou a chave fora!', 'Já perdi a conta!'],
  embaloT: ['No travessão outra vez!', 'Parece fácil, mas não é!', 'Mais uma no ferro!', 'Que mira é essa!'], seco: ['A torcida está impaciente.', 'Está devendo um gol.', 'Respira e capriche nesta.'],
  longe: ['De longe! Tem que pegar em cheio.', 'Daqui, só com um chutaço.'], chuva: ['Gramado molhado, a bola corre mais.'],
  ventoD: ['O vento empurra para a direita.'], ventoE: ['O vento empurra para a esquerda.'],
  gaveta: ['Onde a coruja dorme!', 'No ângulo, sem chance.', 'O goleiro só olhou.'], cavadinha: ['Teve coragem!', 'Que categoria!'], folha: ['A bola caiu de repente!', 'Dançou no ar e entrou.'],
  porBaixo: ['A barreira pulou e a bola passou.'], travGol: ['Beijou a trave e entrou!'], curva: ['Que curva foi essa!', 'Fez a volta e morreu na rede.'], distante: ['Lá do meio da rua!', 'Que distância!'], forte: ['Um foguete!', 'Nem deu para ver.'], gol: ['Bola na rede!', 'Bateu com vontade.', 'É festa na arquibancada.', 'Que batida!', 'Guardou!', 'Que frieza!', 'Sem chance para o goleiro!'],
  encaixou: ['Nas mãos do goleiro.', 'Essa foi fácil para o goleiro.'], pegou: ['O goleiro buscou!', 'Voou e pegou.', 'Que reflexo!'], barreira: ['A barreira fez o serviço.', 'Parou na barreira.'], trave: ['Caprichosa!', 'Faltou um dedo.', 'O poste salvou.'],
  raspou: ['Passou raspando!', 'Por muito pouco!'], isolou: ['Essa foi parar na arquibancada.', 'Subiu demais.'], fora: ['Faltou direção.', 'Quis tirar demais do goleiro.'],
  tQuente: ['Achou a altura!', 'Está calibrado hoje.', 'Pode dar aula disso.'], tAcerto: ['Que barulho bonito!', 'Bem no travessão!', 'Balançou a trave toda!'], tCheio: ['Em cheio! Nem ele acredita.', 'No meio do travessão!'], tQuase: ['Por um triz!', 'O travessão sentiu o vento.', 'Faltou um dedo.'], tCima: ['Soltou no alto demais.', 'Espere a mira descer.'], tBaixo: ['Entrou, mas aqui não vale.', 'Solte com a mira mais alta.'], tLonge: ['Essa foi longe.', 'Respire e tente de novo.'],
  craque: ['Olha quem vai bater: é o craque deles.', 'Esse não costuma errar.'], dFalta: ['Falta! A barreira ajuda, mas a bola faz curva.', 'De falta agora. Olho na bola.'],
  cabeca: ['Subiu mais que todo mundo!', 'Testada firme, sem defesa.', 'Parou no ar!'], ensaiada: ['Jogada de treino!', 'A barreira ficou olhando.', 'Enganou todo mundo.'],
  peguei: ['Cresceu na hora certa!', 'Fechou o gol!', 'Leu tudo!', 'Hoje não passa nada!', 'Esticou tudo e pegou!', 'Foi buscar!', 'Que mão firme!'], levei: ['Não deu para chegar.', 'Bateram bem essa.', 'Indefensável.'],
  rasteira: ['Buscou rente à grama!', 'No cantinho, e ele chegou!', 'Raspou o chão e pegou!'], alta: ['Voou para tirar do ângulo!', 'Que ponte!'], bomba: ['Segurou um foguete!', 'Bola a mais de cem, e ele pegou!'], craqueParado: ['O craque saiu de cabeça baixa!', 'Nem o craque passa!'], craqueGol: ['O craque não perdoa.'],
  virada: ['Virou! Que disputa!', 'Estava perdendo, agora está na frente!'], viradaT: ['{t} vira o jogo!', 'Virada! {t} na frente!'], empata: ['Tudo igual!', 'Buscou o empate!'], frente: ['Saiu na frente!'], frenteT: ['{t} na frente!'],
  acabou: ['Acabou! A vitória é sua!', 'Fim de papo! Você venceu!'], acabouT: ['Acabou! Vitória: {t}!', 'Fim de papo! {t} venceu!'], pegouAcabou: ['Pegou e acabou!', 'A defesa da vitória!'], vivo: ['Ainda está vivo!', 'Salvou na hora H!'], vivoGol: ['Aguentou a pressão!', 'Sangue frio! Continua vivo!'],
  porUmFio: ['Na última vida, e pegou!', 'Por um fio, mas continua!'], porUmFioGol: ['Na última vida, e entrou!', 'Por um fio, mas continua!'], caiu: ['Não deu desta vez.', 'Acabou para você.'], caiuT: ['{r} leva a melhor.', 'Vitória: {r}.'], delesFrente: ['{r} na frente.', 'Eles passaram na frente.'], delesEmpata: ['{r} empata.', 'Eles buscaram o empate.'],
  subita: ['Morte súbita! Quem piscar, perde.', 'Agora é um de cada vez.'], abre: ['{t} contra {r}!', 'Bola na marca. Começou!'], abreFora: ['Estádio cheio contra você.', 'Casa do adversário. Cale essa torcida!'], perderam: ['Tremeram na hora!', 'Sentiram a pressão.'],
};
// Sorteia só na metade que está há mais tempo sem sair: a mesma frase nunca vem duas vezes seguidas quando existe outra
// O narrador não gravou nome de time: essas frases têm uma irmã sem nome, que é a que ele fala
const IRMA = { viradaT: F.virada, frenteT: F.frente, acabouT: F.acabou, caiuT: F.caiu, delesFrente: ['Eles passaram na frente.'], delesEmpata: ['Eles buscaram o empate.'], abre: ['Bola na marca. Começou!'] }, irmas = new Map();
export const vozDe = (t) => irmas.get(t) || t;
const ditas = new Map(); let vez = 0; const diz = (k, nomes = {}) => { const L = F[k].filter((t) => !/\{t\}/.test(t) || nomes.t), u = L.map((t) => [ditas.get(t) || -Math.random(), t]).sort((a, b) => a[0] - b[0]).slice(0, Math.ceil(L.length / 2)), f = u[(Math.random() * u.length) | 0][1]; ditas.set(f, ++vez); if (!f.includes('{')) return f; const t = f.replace(/\{(\w)\}/g, (_, c) => nomes[c]), i = IRMA[k]; if (i) { if (irmas.size > 40) irmas.clear(); irmas.set(t, i[(Math.random() * i.length) | 0]); } return t; };
// só diz o nome do time se a pessoa escolheu um
const nomes = (g) => g.ses.J ? { t: g.ses.J[g.ses.vez].n, r: g.ses.J[1 - g.ses.vez].n } : ({ t: g.time().name || '', r: g.ses.vv?.nome || g.ses.team?.name || 'Adversário' }), disputam = (s) => ['pen', 'vivo', 'dois'].includes(s.kind), comNome = (k, N) => diz(N.t ? k + 'T' : k, N);
// O número só aparece no quinto e no décimo: dito a cada acerto, cansava. No meio do caminho, metade das vezes fala do embalo e metade do lance
const POR = { 5: 'Cinco', 10: 'Dez' }, embalado = (seq) => seq >= 3 && Math.random() < 0.5;
// tudo o que o narrador pode dizer: usado para montar o pacote de voz (voz/monta.mjs)
export const frases = () => [...new Set([...Object.values(F).flat().filter((t) => !t.includes('{')), ...Object.values(POR).flatMap((n) => [`${n} gols seguidos!`, `${n} defesas seguidas!`, `${n} seguidas no travessão!`])])];

// O que esta cobrança mudou na disputa de pênaltis: virada, empate, fim. `forte` é o que merece tela e torcida especiais.
export function disputa(g, def, marcou) {
  const s = g.ses; if (!disputam(s)) return null; const so = { me: [...s.so.me], op: [...s.so.op] }; so[def ? 'op' : 'me'].push(marcou); const fim = g.soOver(so), a = so.me.filter(Boolean).length, b = so.op.filter(Boolean).length, N = nomes(g);
  if (fim === 'win') return { fala: def && g.done === 'save' ? diz('pegouAcabou', N) : comNome('acabou', N), forte: true, som: 'decide', titulo: def && g.done === 'save' ? 'Pegou e acabou!' : 'Acabou!', telao: 'VITÓRIA!' }; if (fim === 'lose') return { fala: comNome('caiu', { ...N, t: 'r' }) };
  if (def) { if (!marcou) return s.mom === 'dPerde' ? { fala: g.done === 'save' ? diz('vivo', N) : F.vivo[0], forte: true, som: 'paredao', titulo: g.done === 'save' ? 'Salvou!' : 'Ainda vivo!' } : null; if (b > a) s.atras = true; return b === a + 1 ? { fala: diz('delesFrente', N) } : b === a ? { fala: diz('delesEmpata', N) } : null; }
  if (!marcou) return null; if (a > b && s.atras) { s.atras = false; return { fala: comNome('virada', N), forte: true, som: 'virada', titulo: 'Virada!', telao: 'VIRADA!' }; } if (s.mom === 'perde') return { fala: diz('vivoGol', N), forte: true }; if (a === b && b) return { fala: diz('empata', N) }; return a === 1 && !b && so.me.length > 1 ? { fala: comNome('frente', N) } : null;
}
// modos de três vidas: acertar com uma vida só
export const porUmFio = (s, bom, def, pegou = true) => (bom && pegou && s.lives === 1 && ['perde', 'dPerde'].includes(s.mom) ? { fala: diz(def ? 'porUmFio' : 'porUmFioGol'), forte: true } : null);

// O que está em jogo nesta cobrança. `decisivo` cala os tambores e deixa a torcida tensa.
export function momento(g) {
  const s = g.ses, seq = s.seq || 0, seco = s.seco || 0; let t = '', decisivo = false;
  if (disputam(s)) {
    const def = g.defTurn, tenta = (v) => { const so = { me: [...s.so.me], op: [...s.so.op] }; so[def ? 'op' : 'me'].push(v); return g.soOver(so); };
    if (tenta(!def) === 'win') t = def ? 'dGanha' : 'ganha'; else if (tenta(def) === 'lose') t = def ? 'dPerde' : 'perde'; decisivo = !!t;
  }
  let pressao = false;   // só o lance que decide de verdade aperta a câmera e bate o coração; a última vida, que pode durar dez cobranças, fica nos tambores calados
  if (s.kind === 'serie' || g.vidas3) { const b = g.recorde(), n = g.vidas3 ? s.goals : s.stage; if (s.lives === 1) { t = s.kind === 'gol' ? 'dPerde' : 'perde'; decisivo = true; } else if (b > 1 && n === b) t = 'recorde'; }
  if (s.kind === 'sobre') { const b = g.recorde(); if (s.lives === 1) { t = 'perde'; decisivo = true; } else if (s.ch?.chefe) decisivo = true; else if (b > 1 && s.stage - 1 === b) t = 'recorde'; }
  if (s.kind === 'desafio' && !s.ch.tempo) { const f = s.ch.need - s.got; if (s.left === f) { t = f === 1 && s.left === 1 ? 'ultima' : 'perde'; decisivo = true; } else if (f === 1 && s.ch.need > 1) t = 'falta1'; }
  if (s.kind === 'amigo') {
    const resto = 5 - s.eu.length, a = s.am.d && s.am.d.lances.split('1').length - 1; if (resto === 1) t = 'ultima';
    if (s.am.d && s.goals + resto >= a && s.goals + resto - 1 < a) { t = 'perde'; decisivo = true; } else if (s.am.d && s.goals === a) { t = 'ganha'; decisivo = true; }
  }
  if (s.lan) { const J = s.cr, d = J && J.a - J.b; if (s.lan.dec) { t = g.defTurn ? 'dGanha' : 'ganha'; decisivo = true; } else if (J && s.lan.m >= 78 && Math.abs(d) < 2) decisivo = true; }
  if (s.kind === 'dia' && s.eu.length === 4) t = 'ultima';
  if (s.kind === 'livre' && s.kicks === 4) t = 'ultima';
  if (['pen', 'vivo', 'dois', 'amigo'].includes(s.kind) || s.lan) pressao = decisivo; else if (s.kind === 'desafio') pressao = decisivo && s.left === 1;
  return { t, decisivo, pressao, seq, seco };
}
export function antes(g, m) {
  const s = g.ses, w = s.windV || 0, novo = s.falado !== g.spot; s.falado = g.spot; if (s.est) return ''; if (s.lance || (s.lan && s.lan.tipo !== 'falta' && !m.t)) return ''; if (m.t) return diz(m.t); const E = !g.defTurn && s.esp?.f === 2 && textoDe(s.esp); if (E && s.manjou !== E) { s.manjou = E; const n = goleiroDaSes(s).name; return s.esp.casa ? `${n} estudou você: espera ${E}.` : `${n} já manjou: ${E}.`; }   // antes da abertura: é o aviso que muda o chute
  if (disputam(s)) { const N = nomes(g), n = s.so.me.length; if (!n && !s.so.op.length) return diz(s.fora ? 'abreFora' : 'abre', N); if (n === 5 && s.so.op.length === 5) return diz('subita'); } if (s.cob?.craque) return diz('craque'); if (s.kind === 'jogada') return m.seq >= 3 && m.seq % 3 === 0 ? diz('quente') : ''; if (g.defTurn) return s.cob?.falta && novo ? diz('dFalta') : ''; if (s.trave) return m.seq >= 3 && m.seq % 3 === 0 ? diz('tQuente') : novo && g.dist > 27 ? diz('longe') : '';
  if (g.keeper?.jt && s.keeperOn !== false && s.visto !== s.keeper && !g.defTurn) { s.visto = s.keeper; const k = goleiroDaSes(s); return `${k.name}: ${JEITOS[k.jeito].nome.toLowerCase()}.`; }   // apresenta o hábito do goleiro uma vez por jogo
  if (novo && Math.abs(w) > 3) return diz(w > 0 ? 'ventoD' : 'ventoE'); if (m.seq >= 3 && m.seq % 3 === 0) return diz('quente'); if (m.seco >= 3 && m.seco % 2) return diz('seco');
  if (novo && g.dist > 27) return diz('longe'); if (novo && !s.kicks && g.world.wet) return diz('chuva'); return '';
}
export function raspou(k) { return !k.goal && !k.saved && !k.wall && !k.post && Math.hypot(Math.max(0, Math.abs(k.x) - GOAL.hw), Math.max(0, k.y - GOAL.h)) < 0.6; }
export function depois(k, { seq = 0, held = false } = {}) {
  const m = k.trave; if (m) { if (m.acertou && POR[seq]) return `${POR[seq]} seguidas no travessão!`; if (m.acertou && embalado(seq)) return diz('embaloT'); return diz(m.acertou ? (m.cheio ? 'tCheio' : 'tAcerto') : m.falta < 0.35 ? 'tQuase' : m.curta || m.lado || m.falta > 1.6 ? 'tLonge' : m.acima ? 'tCima' : 'tBaixo'); }
  if (k.serve && !k.goal) return diz('tAcerto');
  if (k.goal) { if (POR[seq]) return `${POR[seq]} gols seguidos!`; if (!k.gaveta && !k.jog && k.type !== 'cavadinha' && embalado(seq)) return diz('embalo'); return diz(k.jog === 'cruza' ? 'cabeca' : k.jog && !k.gaveta ? 'ensaiada' : k.gaveta ? 'gaveta' : k.type === 'cavadinha' ? 'cavadinha' : k.under ? 'porBaixo' : k.viaPost ? 'travGol' : k.dist > 27 ? 'distante' : k.type === 'folha' ? 'folha' : k.bend > 1 ? 'curva' : k.kmh > 108 ? 'forte' : 'gol'); }
  return diz(k.saved ? (held ? 'encaixou' : 'pegou') : k.wall ? 'barreira' : k.post ? 'trave' : raspou(k) ? 'raspou' : k.y > GOAL.h + 1 ? 'isolou' : 'fora');
}
export function defesa(res, goal, seq = 0, k, c) {
  if (goal) return diz(c?.craque ? 'craqueGol' : 'levei'); if (POR[seq]) return `${POR[seq]} defesas seguidas!`; if (res !== 'save') return diz('perderam'); if (!c?.craque && embalado(seq)) return diz('embaloD');
  return diz(c?.craque ? 'craqueParado' : k?.kmh > 100 ? 'bomba' : k?.y < 0.5 ? 'rasteira' : k?.y > 1.7 ? 'alta' : 'peguei');
}
