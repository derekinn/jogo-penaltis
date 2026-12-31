// O jeito de cada goleiro: um hábito que aparece no corpo antes do chute, e o ponto fraco que vem com ele.
// Aqui ficam os textos e a conta do ponto fraco; o que muda no movimento está em keeper.js, procurando por `jt`.
// k é a cobrança já terminada (ver finish em game.js), fk diz se foi falta, G é o goleiro daquela cobrança
const lado = (x) => (Math.abs(x) < 0.8 ? 0 : Math.sign(x));
export const JEITOS = {
  calmo: { nome: 'Espera até o fim', sinal: 'Fica parado, com os braços baixos, e só pula depois do chute.', forte: 'Cavadinha e chute fraco não enganam ele.', fraco: 'Chute forte no canto', curto: 'forte no canto', dica: 'Ele espera demais. Falta força', perde: 'cintura', mood: 'calmo', ok: (k) => k.type === 'forte' && Math.abs(k.x) > 1.4 },
  apressado: { nome: 'Sai antes', sinal: 'Quica no lugar e pula antes de ver a bola.', forte: 'Quando acerta o canto, chega em tudo.', fraco: 'Bola no meio. Na falta, o canto que a barreira não cobre', curto: 'bola no meio', curtoF: 'canto sem barreira', dica: 'Ele pula cedo. E se a bola for no meio?', dicaF: 'Ele corre cedo para trás da barreira', perde: 'chao', mood: 'vibra', ok: (k, fk, G) => (fk ? !!G.bs && lado(k.x) === -G.bs : Math.abs(k.x) < 1.3) },
  braco: { nome: 'Braços abertos', sinal: 'Abre os braços lá no alto e fecha a gaveta.', forte: 'Pelo alto, quase nada passa.', fraco: 'Bola rasteira', curto: 'rasteira', dica: 'Pelo alto ele chega. E rente ao chão?', perde: 'triste', mood: 'ruge', ok: (k) => k.y < 0.6 },
  leitor: { nome: 'Decora seu canto', sinal: 'Dá um passo para o lado do seu último chute e aponta para lá.', forte: 'Repetir o canto é dar a bola para ele.', fraco: 'Trocar de canto', curto: 'troque o canto', dica: 'Ele lembra onde você bateu por último', perde: 'cintura', mood: 'calmo', ok: (k, fk, G) => !!G.memo && lado(k.x) === -G.memo },
  adiantado: { nome: 'Sai da linha', sinal: 'Dá um passo à frente e deixa o gol pequeno.', forte: 'Fecha os cantos rasteiros.', fraco: 'Bola por cima dele', curto: 'por cima', dica: 'Ele deixa espaço nas costas, lá no alto', perde: 'bronca', mood: 'vibra', ok: (k) => k.y > 1.55 || k.type === 'cavadinha' },
  isca: { nome: 'Oferece um canto', sinal: 'Fica mais para um lado e deixa o outro aberto, de propósito.', forte: 'O canto aberto é a armadilha: ele pula para lá.', fraco: 'O canto em que ele está', curto: 'o canto fechado', dica: 'O canto aberto é uma armadilha', perde: 'bronca', mood: 'provoca', ok: (k, fk, G) => lado(k.x) === G.isca },
};
export const ladoDe = lado;
export const PROVAS = 2, PREMIO_FRACO = 100;   // gols no ponto fraco até ele ir para o caderno, e as moedas da descoberta
export const curtoDe = (J, fk) => (fk && J.curtoF) || J.curto;
// Onde o jeito não entra: quem está no gol é uma pessoa ou o craque dela, o lance é ensaiado (históricos e jogadas) ou é a hora de aprender
export const comJeito = (s) => s.kind !== 'amigo' && s.kind !== 'vivo' && s.kind !== 'dois' && s.kind !== 'jogada' && !s.lance && s.aula == null;
