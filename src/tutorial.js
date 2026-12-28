// Tutorial: uma aula curta em cada modo, com o jogo de verdade por baixo. Entra na interface por Object.assign em ui.js.
// Cada aula é uma sessão comum com `aula` preenchido. Em game.js, after() devolve a vez para cá: nada de placar final, recorde ou fim de vidas.
import { store } from './store.js';
import { nuvem } from './nuvem.js';
import { TEAMS } from './data.js';
import { autoWall } from './physics.js';
import { sfx } from './audio.js';
import { vibra } from './vibra.js';
import { $, fmt } from './util.js';

export const PREMIO_TUTORIAL = 200, TENTA = 3;
const PEN = (o) => ({ kind: 'pen', keeper: 'tiao', level: 0, nivDef: 0, ...o }), FALTA = { x: -3.5, z: 19 }, defendeu = (g) => g.done === 'save';
const svg = (d) => `<svg viewBox="0 0 84 62" aria-hidden="true">${d}</svg>`, GOL = '<path d="M14 24V8h56v16" fill="none" stroke="#fff" stroke-width="3"/>', LINHA = (d) => `<path d="${d}" fill="none" stroke="#ffd21f" stroke-width="3.500" stroke-linecap="round"/>`, BOLA = '<circle cx="42" cy="54" r="5" fill="#fff"/>';
export const AULAS = [
  { modo: 'Pênaltis', nome: 'Chutar', fig: svg(GOL + LINHA('M42 48L60 15') + BOLA), txt: 'Arraste a bola até o canto do gol e solte. Quanto mais longe você arrasta, mais força e mais altura.', faz: 'Arraste a bola até o gol', bom: 'É assim que se bate.', cfg: () => PEN(), ok: (g) => g.k.goal },
  { modo: 'Pênaltis', nome: 'Defender', fig: svg('<path d="M14 56V12h56v44" fill="none" stroke="#fff" stroke-width="3"/><circle cx="58" cy="24" r="8" fill="none" stroke="#e23b2e" stroke-width="4"/>'), txt: 'Agora eles batem. Espere o chute: um círculo vermelho mostra onde a bola vai chegar. Toque nele e o goleiro voa.', faz: 'Toque no círculo vermelho para defender', bom: 'Defendeu! Numa disputa são cinco para cada lado.', cfg: () => PEN({ so: { me: [true], op: [] } }), ok: defendeu },
  { modo: 'Faltas', nome: 'Fazer curva', fig: svg(GOL + '<path d="M30 38V26M37 38V26M44 38V26" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' + LINHA('M42 48C8 40 14 18 58 15') + BOLA), txt: 'Aqui tem barreira. Desenhe um arco com o dedo e a bola segue o desenho, por cima ou por fora dela.', faz: 'Desenhe um arco até o gol', bom: 'Com curva, nenhuma barreira segura.', chute: 'curva', arco: -0.16, cfg: () => ({ kind: 'livre', cfg: { ball: { ...FALTA }, wall: autoWall(FALTA, 2), n: 2, dist: 9.15, jump: 'parada', level: 0, keeper: 'tiao', keeperOn: true, targets: false, wind: 0 } }), ok: (g) => g.k.goal },
  { modo: 'Goleiro', nome: 'Só defesa', fig: svg('<path d="M14 56V12h56v44" fill="none" stroke="#fff" stroke-width="3"/><path d="M22 24h10M27 19v10" stroke="#ffd21f" stroke-width="3.500" stroke-linecap="round"/><circle cx="57" cy="40" r="8" fill="none" stroke="#e23b2e" stroke-width="4"/>'), txt: 'Neste modo você só defende, uma bola atrás da outra. Dá para esperar o círculo ou arriscar: toque num canto antes do chute e, se acertar o palpite, vale mais.', faz: 'Espere o círculo ou marque um canto antes', bom: 'No jogo são três vidas, e a cada defesa fica mais difícil.', cfg: () => ({ kind: 'gol' }), ok: defendeu },
  { modo: 'Travessão', nome: 'Acertar a trave', fig: svg('<path d="M14 48V16h56v32" fill="none" stroke="#fff" stroke-width="5"/><path d="M54 6v20M49 11l5-5 5 5M49 21l5 5 5-5" fill="none" stroke="#ffd21f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'), txt: 'O gol não vale nada: só conta a bola na trave de cima. A mira sobe e desce sozinha. Arraste, espere e solte quando ela passar no travessão.', faz: 'Solte com a mira na trave', bom: 'Cada acerto leva a bola para mais longe.', cfg: () => ({ kind: 'trave' }), ok: (g) => g.k.goal },
  { modo: 'Jogadas de falta', nome: 'Cabecear', fig: svg('<circle cx="42" cy="31" r="19" fill="none" stroke="#fff" stroke-width="3"/><circle cx="42" cy="31" r="9" fill="none" stroke="#36e07c" stroke-width="4"/>' + LINHA('M8 52C14 34 24 28 34 30')), txt: 'Toque em Cruzar em cima de um companheiro. A bola vem pelo alto e um aro vai fechando: quando ele fechar, toque no canto do gol.', faz: 'Toque no gol quando o aro fechar', bom: 'Também dá para rolar a bola e chutar de fora.', cfg: () => ({ kind: 'jogada' }), ok: (g) => g.k.goal },
];
// os modos que não têm um controle novo para ensinar
const OUTROS = [['carr', 'Modo carreira', 'Comece num clube, evolua o jogador e receba propostas.'], ['temp', 'Copa e liga', 'Escolha um time e jogue rodada por rodada, ou a Copa do Mundo.'], ['chs', 'Desafios', 'Fases com objetivo, gols históricos e a Sobrevivência.'], ['dia', 'Desafio do dia', 'Cinco cobranças iguais para todo mundo. Jogar todo dia dá prêmio.'], ['amigo', 'Amigos', 'Dispute ao vivo ou mande um desafio por link.'], ['train', 'Treino', 'Bata quantas quiser, de onde quiser.']];

export const telaTutorial = {
  // só para quem nunca jogou e abriu o jogo direto, sem ser por um link de desafio
  aulaNovato() { return !store.s.tutI && !store.temProgresso() && !store.s.carr && !this.g.ses && /^(#debug&novo)?$/.test(location.hash) && $('#modal').hidden; },
  aulaPergunta() {
    if (!this.aulaNovato()) return;
    this.modal(`<h2>Primeira vez no jogo?</h2><p>Em uns três minutos você aprende a chutar, a defender e passa por cada modo. No fim, ganha ${fmt(PREMIO_TUTORIAL)} moedas.</p><div class="acts"><button class="btn" data-act="aulaComeca">Sim, quero aprender</button><button class="btn alt" data-act="aulaNao">Já sei jogar</button>${nuvem.ligada ? '<button class="btn alt" data-act="aulaConta">Já tenho conta</button>' : ''}</div>`, () => this.aulaNao());
  },
  aulaVisto(n = 1) { store.s.tutI = Math.max(store.s.tutI || 0, n); store.save(); },
  aulaNao() { this.aulaVisto(); this.closeModal(); this.toasts([{ kind: 'info', t: 'O tutorial fica em Jogar, se precisar' }]); },
  aulaConta() { this.aulaVisto(); this.closeModal(); this.ctEntra(); },
  aulaComeca() { this.aulaVisto(); this.aulaAbre(0); },
  // entra na aula i com o jogo parado e o cartão por cima
  aulaAbre(i) {
    const A = AULAS[i]; if (!A) return this.aulaFim(); this.revert(); this.stack = []; this.alvo = null; $('#modal').hidden = true; this.mBack = null;
    this.play({ team: TEAMS.find((t) => t.id !== store.s.equip.clube), ...A.cfg(), aula: i });
  },
  // chamado por start(): a sessão da aula acabou de ser montada
  aulaCartao(g) {
    const s = g.ses, A = AULAS[s.aula]; s.errou = 0; this.shot(A.chute || 'colocado', null, true); this.contactSet(0, 0, true); this.phase(g.phase);
    setTimeout(() => { if (g.ses !== s || g.paused) return; g.paused = true; this.modal(`<p class="aula">Aula ${s.aula + 1} de ${AULAS.length} · ${A.modo}</p><h2>${A.nome}</h2><div class="how um"><div>${A.fig}<p>${A.txt}</p></div></div><div class="acts"><button class="btn" data-act="aulaVai">Vamos lá</button><button class="btn alt" data-act="aulaPula">Pular esta aula</button><button class="btn alt" data-act="aulaSai">Sair do tutorial</button></div>`, () => this.aulaVai()); }, 420);
  },
  aulaVai() { this.resume(); },
  aulaPula() { const s = this.g.ses; if (s?.aula == null) return; this.resume(); this.aulaAbre(s.aula + 1); },
  aulaSai() { this.quit(); },
  // terminou uma cobrança da aula
  aulaPassa(g) {
    const s = g.ses, A = AULAS[s.aula], ok = A.ok(g); if (s.virando) return; s.virando = true;   // o motor chama a cada quadro enquanto a tela troca: uma cobrança só conta uma vez
    s.over = null; s.lives = 3; if (g.done === 'out' && g.defTurn) s.errou--;   // chute deles para fora não é erro de quem defende
    if (ok) { sfx.level(); vibra.faz('vitoria'); g.paused = true; const n = s.aula + 1, P = AULAS[n]; return this.modal(`<h2>${['Boa!', 'Isso!', 'Que curva!', 'Fechou o gol!', 'Na trave!', 'De cabeça!'][s.aula]}</h2><p>${A.bom}</p><div class="acts"><button class="btn" data-act="aulaPula">${P ? `Próxima: ${P.nome.toLowerCase()}` : 'Terminar'}</button><button class="btn alt" data-act="aulaDeNovo">Fazer mais uma</button></div>`, () => this.aulaPula()); }
    if (++s.errou >= TENTA) { g.paused = true; return this.modal(`<h2>Isso pega com o treino</h2><p>${A.txt}</p><div class="acts"><button class="btn" data-act="aulaDeNovo">Tentar de novo</button><button class="btn alt" data-act="aulaPula">Seguir em frente</button></div>`, () => this.aulaDeNovo()); }
    this.wipe(() => this.aulaRepete());
  },
  aulaDeNovo() { this.g.ses.errou = 0; this.resume(); this.wipe(() => this.aulaRepete()); },
  aulaRepete() { const g = this.g, s = g.ses; if (s?.aula == null) return; s.over = null; s.virando = false; if (s.so) s.so = AULAS[s.aula].cfg().so || { me: [], op: [] }; s.stage = 1; s.cob = null; if (AULAS[s.aula].chute) this.shot(AULAS[s.aula].chute, null, true); g.setup(); },
  aulaFim() {
    const novo = (store.s.tutI || 0) < 2; this.aulaVisto(2); const ev = novo ? store.add(PREMIO_TUTORIAL, 60) : [], G = this.g;
    this.wipe(() => {
      G.quit(); this.home(); sfx.cheer(1); if (novo) { sfx.coin(5); if (ev.length) this.toasts(ev); }
      this.modal(`<h2>Pronto, você já sabe jogar</h2><p>${novo ? `Você ganhou <strong>${fmt(PREMIO_TUTORIAL)} moedas</strong>. ` : ''}O resto dos modos usa o que você aprendeu:</p><div class="outros">${OUTROS.map(([v, n, t]) => `<button data-act="aulaModo" data-v="${v}"><b>${n}</b><small>${t}</small></button>`).join('')}</div><div class="acts"><button class="btn" data-act="aulaModo" data-v="pen">Jogar pênaltis</button><button class="btn alt" data-act="closeModal">Ir para o menu</button></div>`, () => this.closeModal());
    });
  },
  aulaModo(v) { this.closeModal(); this.stack = ['jogar']; this.open(v); },
};
