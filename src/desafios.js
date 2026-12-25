// Desafios dos capítulos 2 e 3. Além do que os 18 primeiros usam (ball, wall, lv, k, wind, env, row), a cobrança aceita:
// spots: um lugar por acerto · alvos: um alvo por acerto, [x, y, raio, vaivém, segundos] · tempo: segundos de mira, sem limite de chutes
// sobe: goleiro melhora a cada acerto · rajada: vento sorteado a cada chute · bal: a mira balança · cego: sem linha de mira · tipos: não vale repetir o chute · barra: vale o travessão
const pen = { x: 0, z: 11 }, gol = (k) => k.goal, alvo = (k) => k.target, tipo = (t) => (k) => k.goal && k.type === t, novo = (k, s) => k.goal && !s.tipos.includes(k.type);
const noite = (weather = 'limpo') => ({ time: 'noite', weather }), tarde = { time: 'poente', weather: 'limpo' };
export const CAPITULOS = [
  { id: 1, nome: 'Base', de: 0, ate: 18 },
  { id: 2, nome: 'Profissional', de: 18, ate: 33, premio: ['boots', 'meteoro'], oque: 'chuteira Meteoro' },
  { id: 3, nome: 'Lenda', de: 33, ate: 48, premio: ['ball', 'lenda'], oque: 'bola Lenda' },
];
export const MAIS = [
  { id: 'c19', name: 'Contra o relógio', desc: 'Faça 5 gols. O relógio corre enquanto você mira.', ball: pen, lv: 1, k: 'tiao', tempo: 14, need: 5, ok: gol, prize: 200 },
  { id: 'c20', name: 'Alvo fujão', desc: 'Acerte 3 vezes o alvo que se mexe.', ball: pen, lv: -1, alvos: [[0, 1.2, 0.5, 2.2, 4.2], [0, 1.8, 0.45, 2.4, 3.8], [0, 0.8, 0.45, 2.6, 3.4]], tries: 8, need: 3, ok: alvo, prize: 210 },
  { id: 'c21', name: 'Dois lados', desc: 'Faça 1 gol de falta da esquerda e 1 da direita.', spots: [{ x: -6, z: 19 }, { x: 6, z: 19 }], wall: 4, lv: 2, k: 'iara', tries: 5, need: 2, ok: gol, prize: 220 },
  { id: 'c22', name: 'Repertório', desc: 'Faça 4 gols, cada um com um tipo de chute.', ball: pen, lv: 2, k: 'beto', tipos: true, tries: 6, need: 4, ok: novo, prize: 230 },
  { id: 'c23', name: 'De cor', desc: 'Faça 3 gols de falta sem a linha de mira.', ball: { x: 2, z: 20 }, wall: 3, lv: 2, k: 'tiao', cego: true, tries: 7, need: 3, ok: gol, prize: 240 },
  { id: 'c24', name: 'Escada', desc: 'Faça 5 gols. A cada gol, o goleiro melhora.', ball: pen, lv: 0, sobe: true, k: 'iara', tries: 7, need: 5, ok: gol, prize: 260 },
  { id: 'c25', name: 'No ferro', desc: 'Acerte o travessão 3 vezes. Gol não vale.', ball: { x: -1, z: 18 }, lv: -1, barra: true, tries: 6, need: 3, ok: (k) => k.barra, prize: 260 },
  { id: 'c26', name: 'Quatro cantos', desc: 'Acerte os 4 cantos do gol, um de cada vez.', ball: pen, lv: -1, alvos: [[-3.05, 0.5, 0.3], [3.05, 1.95, 0.3], [3.05, 0.5, 0.3], [-3.05, 1.95, 0.3]], tries: 6, need: 4, ok: alvo, prize: 280 },
  { id: 'c27', name: 'Muralha', desc: 'Faça 2 gols por cima de seis na barreira.', ball: { x: 2.5, z: 21 }, wall: 6, lv: 2, k: 'tiao', env: tarde, tries: 7, need: 2, ok: (k) => k.goal && k.over, prize: 300 },
  { id: 'c28', name: 'Perna bamba', desc: 'A mira balança. Faça 3 gols de falta.', ball: { x: -3, z: 20 }, wall: 4, lv: 2, k: 'valdir', bal: { amp: 0.55, per: 2.2 }, tries: 7, need: 3, ok: gol, prize: 320 },
  { id: 'c29', name: 'Rajadas', desc: 'O vento muda a cada chute. Faça 3 gols.', ball: { x: 0, z: 21 }, wall: 3, lv: 1, k: 'iara', rajada: 10, tries: 8, need: 3, ok: gol, prize: 340 },
  { id: 'c30', name: 'Abusado', desc: 'Faça 2 gols seguidos de cavadinha.', ball: pen, lv: 1, k: 'beto', tries: 9, need: 2, row: true, ok: tipo('cavadinha'), prize: 360 },
  { id: 'c31', name: 'Banana', desc: 'Faça 2 gols com mais de 1,2 metro de curva.', ball: { x: 5, z: 22 }, wall: 4, lv: 2, k: 'tiao', tries: 8, need: 2, ok: (k) => k.goal && k.bend >= 1.2, prize: 380 },
  { id: 'c32', name: 'Míssil', desc: 'Faça 1 gol de 28 metros a mais de 105 km/h.', ball: { x: -1.5, z: 28 }, wall: 2, lv: 2, k: 'valdir', tries: 8, need: 1, ok: (k) => k.goal && k.kmh >= 105, prize: 420 },
  { id: 'c33', name: 'Chefe: O Polvo', desc: 'Faça 4 gols em 6 pênaltis no Polvo profissional.', ball: pen, lv: 3, k: 'polvo', env: noite(), tries: 6, need: 4, ok: gol, prize: 700 },

  { id: 'c34', name: 'Encolheu', desc: 'Acerte 4 alvos. Cada um é menor que o anterior.', ball: pen, lv: -1, alvos: [[2.6, 1.6, 0.4], [-2.4, 1.2, 0.3], [1.4, 1.9, 0.22], [-3, 0.6, 0.15]], tries: 6, need: 4, ok: alvo, prize: 420 },
  { id: 'c35', name: 'Pressa', desc: 'Faça 5 gols de lugares diferentes. O relógio corre enquanto você mira.', spots: [{ x: -5, z: 15 }, { x: 4, z: 17 }, { x: 0, z: 19 }, { x: -7, z: 17 }, { x: 6, z: 20 }], lv: 2, k: 'iara', tempo: 17, need: 5, ok: gol, prize: 440 },
  { id: 'c36', name: 'Só no ângulo', desc: 'Coloque 3 bolas no ângulo contra goleiro profissional.', ball: pen, lv: 3, k: 'iara', tries: 7, need: 3, ok: (k) => k.goal && k.gaveta, prize: 460 },
  { id: 'c37', name: 'Mão cheia', desc: 'Faça 5 gols seguidos no Seu Valdir.', ball: pen, lv: 3, k: 'valdir', env: tarde, tries: 12, need: 5, row: true, ok: gol, prize: 480 },
  { id: 'c38', name: 'Noite cega', desc: 'Neblina e sem linha de mira. Faça 3 gols de falta.', ball: { x: -4, z: 20 }, wall: 4, lv: 2, k: 'tiao', cego: true, env: noite('neblina'), tries: 8, need: 3, ok: gol, prize: 500 },
  { id: 'c39', name: 'Mosca', desc: 'Acerte 3 vezes o alvo que se mexe, de longe.', ball: { x: 0, z: 20 }, lv: -1, alvos: [[0, 1.5, 0.38, 2.6, 3.4], [0, 1, 0.34, 2.8, 3], [0, 1.9, 0.34, 2.8, 2.6]], tries: 8, need: 3, ok: alvo, prize: 520 },
  { id: 'c40', name: 'Ferro e distância', desc: 'Acerte o travessão 4 vezes, cada vez de mais longe, com a mira balançando.', spots: [{ x: 2, z: 18 }, { x: -4, z: 21 }, { x: 5, z: 24 }, { x: 0, z: 28 }], lv: -1, barra: true, bal: { amp: 0.4, per: 2.2 }, tries: 8, need: 4, ok: (k) => k.barra, prize: 540 },
  { id: 'c41', name: 'Por baixo deles', desc: 'Faça 2 gols rasteiros por baixo da barreira que pula.', ball: { x: 2, z: 20 }, wall: 5, lv: 2, k: 'tiao', tries: 8, need: 2, ok: (k) => k.goal && k.under, prize: 560 },
  { id: 'c42', name: 'Os seis chutes', desc: 'Faça 6 gols, um com cada tipo de chute.', ball: pen, lv: 3, k: 'iara', tipos: true, tries: 9, need: 6, ok: novo, prize: 600 },
  { id: 'c43', name: 'Volta no campo', desc: 'Faça 5 gols de falta, de 5 lugares.', spots: [{ x: -8, z: 17 }, { x: -4, z: 21 }, { x: 0, z: 24 }, { x: 4, z: 21 }, { x: 8, z: 17 }], wall: 3, lv: 2, k: 'beto', env: tarde, tries: 12, need: 5, ok: gol, prize: 640 },
  { id: 'c44', name: 'Do meio-campo', desc: 'Faça 2 gols a 40 metros.', ball: { x: 0, z: 40 }, wall: 0, lv: 3, k: 'tiao', tries: 7, need: 2, ok: gol, prize: 680 },
  { id: 'c45', name: 'Tempestade', desc: 'Chuva e vento que muda. Faça 3 gols de falta.', ball: { x: 3, z: 21 }, wall: 3, lv: 2, k: 'iara', rajada: 11, env: noite('chuva'), tries: 10, need: 3, ok: gol, prize: 720 },
  { id: 'c46', name: 'Final da copa', desc: 'Mira balançando e goleiro profissional. Faça 5 gols de pênalti.', ball: pen, lv: 3, k: 'valdir', bal: { amp: 0.5, per: 1.9 }, env: noite(), tries: 7, need: 5, ok: gol, prize: 760 },
  { id: 'c47', name: 'Subindo a serra', desc: 'Faça 4 gols de falta. O goleiro melhora e a bola vai para mais longe.', spots: [{ x: 2, z: 17 }, { x: -3, z: 20 }, { x: 4, z: 23 }, { x: -1, z: 27 }], wall: 3, lv: 0, sobe: true, k: 'polvo', tries: 11, need: 4, ok: gol, prize: 850 },
  { id: 'c48', name: 'Chefe: Áurea Redoma', desc: 'Faça 3 gols de falta, de 3 lugares, na Áurea profissional.', spots: [{ x: -4, z: 19 }, { x: 3, z: 21 }, { x: 0, z: 24 }], wall: 4, lv: 3, k: 'aurea', env: noite(), tries: 12, need: 3, ok: gol, prize: 2000 },
].map((c) => ({ ...c, tries: c.tries || 99, targets: c.alvos ? 1 : 0 }));
// estrelas: sobra de tentativas ou de tempo
export const estrelas = (c, sobra) => { const k = c.tempo ? sobra / c.tempo : sobra / Math.max(1, c.tries - c.need); return k >= (c.tempo ? 0.45 : 0.6) ? 3 : (c.tempo ? k >= 0.2 : sobra >= 1) ? 2 : 1; };
