// Atalhos: missões, conquistas e prêmios levam direto ao jogo em que contam. Entram na interface por Object.assign em ui.js.
import { store } from './store.js';
import { ACHIEVEMENTS, CHALLENGES, SHOP } from './data.js';
import { SEL, clubePor } from './clubes.js';
import { temporada } from './temporada.js';
import { copa } from './copa.js';
import { LANCES } from './lances.js';
import { DEFESAS } from './defesas.js';
import { autoWall } from './physics.js';
import { dec } from './util.js';

// o que cada missão conta -> para onde ir
const DA_MISSAO = {
  goal: 'serie', goalFk: 'serie', gaveta: 'serie', kick: 'serie', goalPen: 'pen', win: 'pen', 'type:cavadinha': 'cavadinha', 'type:curva': 'curva', 'type:folha': 'folha', longe: 'longe', veneno: 'veneno', over: 'cima', target: 'alvos',
  cab: 'jogada', trave: 'trave', mySave: 'gol', rasteira: 'gol', defFalta: 'gol', craque: 'gol', agarrou: 'gol', winLig: 'liga', winCopa: 'copa', winSel: 'selecao', chs: 'chs',
};
const FALTAS = { curva: ['curva', -4, 19, 3], folha: ['folha', 2, 25, 4], longe: ['forte', -3, 26, 3], veneno: ['curva', -5, 21, 4], cima: ['curva', 3, 20, 4], rua: ['forte', -3, 31, 3], forte: ['forte', 2, 24, 3], arco: ['curva', -6, 24, 4], colocado: ['colocado', 3, 19, 3] };
const est = (m, i) => m?.[i.id] || 0, falta = (L, m, n) => (L.find((i) => est(m, i) < n) || L[0]).id;
const premioDe = (v) => { const [c, id] = v.split(':'); return id && SHOP[c]?.find((i) => i.id === id); };

export const telaAtalhos = {
  misJoga(id) { const d = store.mission({ id }); if (!d) return; this.alvo = { t: d.t, aba: 'missoes', ok: 'Missão cumprida', f: () => { const m = [...store.s.daily.list, ...store.s.sem.list].find((x) => x.id === id); return m ? [m.n, d.n] : null; } }; this.ir(DA_MISSAO[d.ev]); },
  // v: conquista (a1) ou prêmio (categoria:id)
  cqJoga(v) { const i = premioDe(v) || ACHIEVEMENTS.find((a) => a.id === v); if (!i) return; this.alvo = { t: i.premio || i.desc, aba: 'conquistas', ok: i.premio ? 'Prêmio ganho' : 'Conquista feita', f: () => i.p(store.s.st, store.s) }; this.ir(i.vai); },
  ir(v) {
    const t = this.outro(), F = FALTAS[v]; if (F) { const [tipo, x, z, n] = F, ball = { x, z }; this.shot(tipo, null, true); return this.play({ kind: 'livre', team: t, cfg: { ball, wall: autoWall(ball, n), n, dist: 9.15, jump: 'pula', level: 1, keeper: t.k, keeperOn: true, targets: false, wind: 0 } }); }
    const pen = (tipo) => { if (tipo) this.shot(tipo, null, true); this.play({ kind: 'pen', team: t, keeper: t.k, level: this.sel.level }); };
    const liga = (L, comp) => { if (L.t && !L.acabou) return this.play(L.sessao()); this.sel.comp = comp; this.open('temp'); };   // sem competição em andamento: a tela de começar uma
    const C = store.s.challenges, novo = CHALLENGES.findIndex((c) => !C[c.id]), tres = CHALLENGES.findIndex((c) => est(C, c) < 3);
    ({
      serie: () => this.playSerie(), pen: () => pen(), cavadinha: () => pen('cavadinha'), rasteiro: () => pen('rasteiro'), gol: () => this.gkJoga(), jogada: () => this.jogJoga(), trave: () => this.trJoga(), sobre: () => this.sbJoga(), emba: () => this.open('emba'), vivo: () => this.open('amigo'),
      alvos: () => this.play({ kind: 'treino', team: t, cfg: { ball: { x: 0, z: 18 }, wall: [], n: 0, dist: 9.15, jump: 'parada', level: 1, keeper: 'tiao', keeperOn: false, targets: true, wind: 0 } }),
      tipos: () => this.ir(['colocado', 'forte', 'curva', 'cavadinha', 'rasteiro', 'folha'].find((k) => !store.s.st.byType[k].g) || 'pen'),
      liga: () => liga(temporada, 'temp'), copa: () => liga(copa, 'copa'), selecao: () => (clubePor(store.s.equip.clube)?.div === SEL ? pen() : liga(copa, 'copa')), mata: () => { this.sel.mode = 'copa'; this.playPen(); },
      chs: () => this.playCh(novo >= 0 ? novo : Math.max(0, tres)), chs3: () => this.playCh(Math.max(0, tres)),   // nunca passa do próximo da lista, que está sempre aberto
      dia: () => this.open('dia'), caderno: () => this.open('caderno'), rank: () => this.open('rank'), evento: () => this.open('evento'), album: () => this.open('album'), lendario: () => { this.sel.level = 4; this.sel.mode = 'amistoso'; pen(); },
      lances: () => this.lcJoga(falta(LANCES, store.s.lances, 1)), lances3: () => this.lcJoga(falta(LANCES, store.s.lances, 3)), defesas: () => this.dfJoga(falta(DEFESAS, store.s.defesas, 1)), defesas3: () => this.dfJoga(falta(DEFESAS, store.s.defesas, 3)),
    })[v]();
  },
  // no fim do jogo, quanto falta para o que trouxe a pessoa até ali
  alvoFim() { const A = this.alvo, r = A?.f(); if (!r) return ''; const [v, n] = [Math.min(r[0], r[1]), r[1]]; return `<button class="mfim" data-act="alvoVe"><span>${A.t}</span><b>${v >= n ? A.ok : `${dec(v, v % 1 ? 1 : 0)} de ${dec(n, 0)}`}</b><div class="bar"><i style="width:${v / n * 100}%"></i></div></button>`; },
  alvoVe() { const a = this.alvo?.aba || 'missoes'; this.sai(() => { this.ctab = a; this.open('career'); }); },
  chLista() { this.sai(() => { this.sel.cap = 0; this.open('chs'); }); },
  sai(f) { this.resume(); this.wipe(() => { this.g.quit(); this.home(); f(); }); },
};
