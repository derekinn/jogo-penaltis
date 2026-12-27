// Interface: telas, HUD, vestiário e loja, editor de falta e navegação por teclado.
import { $, $$, esc, fmt, dec, pct, clamp, lerp } from './util.js';
import { store } from './store.js';
import { nuvem } from './nuvem.js';
import { SHOP, KEEPERS, keeperById, TEAMS, CUP, SKINS, EYEC, SOMA, lista, alterna, HAIRC, COLORS, TIMES, WEATHERS, WINDS, CHALLENGES, ACHIEVEMENTS } from './data.js';
import { SHOTS, SHOT_IDS } from './shots.js';
import { LEVELS } from './keeper.js';
import { autoWall, ehPen, naArea, foraDaArea, regraArea, comGoleiro, GOAL } from './physics.js';
import { drawPattern, ballThumb, ballCanvas, tatThumb } from './tex.js';
import { escudoURL, siglaDe } from './escudo.js';
import { sfx, setVol, music, unlock } from './audio.js';
import { vibra, ehIOS } from './vibra.js';
import { instala } from './instala.js';
import { amigo, gols, N } from './amigo.js';
import { telaAmigo } from './amigo-tela.js';
import { telaDia } from './dia-tela.js';
import { telaVideo } from './video-tela.js';
import { telaEmba } from './emba-tela.js';
import { telaTurma } from './turma-tela.js';
import { turma } from './turma.js';
import { gente } from './gente.js';
import { telaGente } from './gente-tela.js';
import { telaConversa } from './conversa-tela.js';
import { telaConta } from './conta-tela.js';
import { telaDesafios } from './desafios-tela.js';
import { telaTravessao } from './travessao-tela.js';
import { telaGoleiro } from './goleiro-tela.js';
import { telaJogadas } from './jogadas-tela.js';
import { telaTemporada, escudoImg } from './temporada-tela.js';
import { telaCopa } from './copa-tela.js';
import { copa } from './copa.js';
import { telaLances } from './lances-tela.js';
import { telaEvolucao } from './evolucao-tela.js';
import { telaCarreira } from './carreira-tela.js';
import { SEL, ABAS, clubePor, daDiv } from './clubes.js';

const STAR = '<path d="M12 2l3 6.6 7 .8-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.8z"/>';
const stars = (n) => `<span class="stars" role="img" aria-label="${n} de 3 estrelas">${[1, 2, 3].map((i) => `<svg viewBox="0 0 24 24" class="${i <= n ? 'on' : ''}">${STAR}</svg>`).join('')}</span>`;
const BACK = '<button class="ib" data-act="back" aria-label="Voltar"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
const PATHS = { colocado: 'M4 26Q22 2 42 8', forte: 'M4 24L42 9M4 29l14-5M8 19l10-4', curva: 'M4 26C22 26 40 22 30 5', cavadinha: 'M4 27C10 -4 34 -4 42 20', rasteiro: 'M4 26H42M10 21l4 5M20 21l4 5M30 21l4 5', folha: 'M4 27C12 6 24 2 30 5s2 8 6 9-1 8 6 13' };
const icon = (k) => `<svg viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${PATHS[k]}"/></svg>`;
const AMPL = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" aria-hidden="true"><path d="M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6M4 20l6.5-6.5"/></svg>';
const CATCAM = { uniforme: 'body', escudo: 'crest', rosto: 'head', cabelo: 'head', corpo: 'body', chuteira: 'boots', bola: 'ball', goleiro: 'keeper', estadio: 'stadium', festa: 'acao' };
const LABEL = { gol: 'Gol', defesa: 'Defendida', barreira: 'Barreira', trave: 'Trave', fora: 'Fora' };

export class UI {
  constructor() {
    this.stack = []; this.panelOpen = false; this.sel = { opp: 0, level: 1, mode: 'amistoso', fmode: 'serie' }; this.tab = 'uniforme'; this.ctab = 'evolucao'; this.busy = false;
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; unlock(); const a = b.dataset.act; if (!['buy', 'claim', 'shot'].includes(a)) a === 'back' ? sfx.back() : sfx.click(); vibra.faz('toque'); this[a]?.(b.dataset.v, b); });
    document.addEventListener('keydown', (e) => this.key(e));
    $('#shots').innerHTML = SHOT_IDS.map((k, i) => `<button role="radio" data-act="shot" data-v="${k}" title="Tecla ${i + 1}">${icon(k)}${SHOTS[k].name}</button>`).join('');
    this.contactInit();
  }
  attach(g) { this.g = g; this.shot(g.shot, null, true); this.home(); }
  touch() { unlock(); }
  // ───── navegação ─────
  home() {
    this.emFecha(); this.stack = []; this.revert(); this.g.vestir(null); $('#cr').hidden = true; this.panelOpen = false; $('#panel').hidden = true; $('#modal').hidden = true; $('#hud').hidden = true; $('#menu').classList.remove('off'); $('#wallet').hidden = false; $('#splash').innerHTML = ''; this.g.menu('home'); this.wallet(); this.edSes = null;
    store.daily(); store.semanal(); const n = [...store.s.daily.list, ...store.s.sem.list].filter((m) => !m.got && m.n >= store.mission(m).n).length + (store.semProntas() === 3 && !store.s.sem.got && store.s.sem.list.every((m) => m.got) ? 1 : 0);
    this.diaCartao(); this.trCartao(); this.emCartao(); $('#nav').innerHTML = [['carr', 'Modo carreira'], ['temp', 'Copa e liga'], ['pen', 'Pênaltis'], ['fk', 'Faltas'], ['gol', 'Goleiro'], ['amigo', 'Amigos'], ['chs', 'Desafios'], ['shop', 'Vestiário e loja'], ['train', 'Treino'], ['career', 'Perfil'], ['settings', 'Ajustes']].map(([v, t]) => `<button data-act="open" data-v="${v}">${t}${v === 'career' && n + this.evSelo() ? `<em>${n + this.evSelo()}</em>` : v === 'amigo' ? this.amSelo() : v === 'chs' ? this.chSelo() : ''}</button>`).join('');
    $('#mInfo').innerHTML = `<h2>Missões de hoje</h2>${this.missions()}<button class="sm1" data-act="missoes">${this.semResumo()}</button>`; $('#misAbre').innerHTML = `${this.semResumo()}${n ? `<em>${n}</em>` : ''}`; $('#wball').innerHTML = `<image href="${ballThumb(store.has('ball', store.s.equip.ball) ? store.s.equip.ball : 'classica')}" x="-30" y="-30" width="60" height="60"/>`; this.nuvemCasa();
  }
  open(v) { this.stack.push(v); this.render(); }
  back() { if (!$('#modal').hidden && this.mBack) return this.mBack(); if (this.ajP) return this.ajFecha(); if (this.edSes) return this.applyEdit(); this.revert(); this.stack.pop(); this.stack.length ? this.render() : this.home(); }
  panel(title, body, { foot = '', tabs = '', full = false } = {}) {
    this.emFecha(); this.amp = false; const p = $('#panel'), y = this.lastT === title ? $('.pb', p)?.scrollTop : 0; p.className = full ? 'full' : ''; p.innerHTML = `<header class="ph">${BACK}<h2>${title}</h2></header>${tabs}<div class="pb">${body}</div>${foot ? `<footer class="pf">${foot}</footer>` : ''}`; if (p.hidden) p.hidden = false; $('#menu').classList.add('off'); this.panelOpen = !full; if (y) $('.pb', p).scrollTop = y; this.lastT = title; this.wallet(); $('#wallet').hidden = !!this.ajP || (full && innerWidth < 1100);
  }
  render() { const v = this.stack[this.stack.length - 1]; if (v !== 'carr') this.g.vestir(null); ({ carr: () => this.carrScreen(), temp: () => this.tempScreen(), times: () => this.timesScreen(), pen: () => this.penScreen(), gol: () => this.gkScreen(), fk: () => this.fkScreen(), chs: () => this.chScreen(), amigo: () => this.amScreen(), conversa: () => this.cvScreen(), dia: () => this.diaScreen(), trave: () => this.trScreen(), sobre: () => this.sbScreen(), lances: () => this.lcScreen(), lance: () => this.lcUm(), emba: () => this.emScreen(), train: () => this.editScreen('treino'), livre: () => this.editScreen('livre'), shop: () => this.shopScreen(), career: () => this.careerScreen(), settings: () => this.setScreen() })[v]?.(); }
  wallet() { const l = store.level(); $('#wallet').innerHTML = `<span><i class="coin"></i>${fmt(store.s.coins)}</span><span class="lv">Nível ${l.l}<i style="width:${l.x / l.need * 100}%"></i></span>`; }
  missoes() { this.ctab = 'missoes'; this.open('career'); }
  semResumo() { const S = store.s.sem, k = store.semProntas(); return `<b>Missões da semana</b><small>${S.got ? 'Prêmio recebido' : k === 3 ? 'Pegue o prêmio' : `${k} de 3 prontas`}</small>`; }
  // o prêmio, as três missões e quanto tempo falta
  semMissoes() {
    const S = store.s.sem, i = S.p && store.item(...S.p), d = store.diasSemana(), k = store.semProntas(), pic = !i ? '<i class="coin"></i>' : S.p[0] === 'ball' ? `<img alt="" src="${ballThumb(i.id)}">` : `<i style="background:linear-gradient(110deg,${i.c ? `${i.c[1]},${i.c[0]}` : `${i.a} 62%,${i.b} 62%`})"></i>`, tipo = { ball: 'Bola', boots: 'Chuteira', gloves: 'Luva', trail: 'Rastro' }[S.p?.[0]];
    return `<div class="smn"><h3>Missões da semana</h3><div class="smp"><span class="${S.p?.[0] || ''}">${pic}</span><div><b>${i ? `${tipo} ${i.name}` : `${fmt(1500)} moedas`}</b><small>${S.got ? (i ? 'Liberado no Vestiário e loja.' : 'Recebidas.') : i ? 'Só sai aqui. Complete as três.' : 'Você já tem todos os prêmios. Complete as três.'}</small></div></div>${this.missions(S.list)}${k === 3 && !S.got ? `<button class="btn" data-act="semPega">Pegar o prêmio</button>` : ''}<p class="sub" style="margin:0">Missões novas ${d === 1 ? 'amanhã' : `em ${d} dias`}.</p></div>`;
  }
  semPega() { const r = store.premioSemana(); if (!r) return; sfx.coin(5); sfx.level(); this.toasts([{ kind: 'coin', c: r.c, t: r.item ? `${r.item.name} é seu prêmio` : 'Prêmio da semana' }, ...r.ev]); this.render(); }
  missions(L = store.s.daily.list) { return `<div class="mis">${L.map((m) => { const d = store.mission(m), ok = m.n >= d.n; return `<div><span>${d.t}</span>${m.got ? '<span class="got">Recebida</span>' : ok ? `<button data-act="claim" data-v="${m.id}">Receber ${d.c}</button>` : `<span>${m.n}/${d.n}</span>`}<div class="bar"><i style="width:${m.n / d.n * 100}%"></i></div></div>`; }).join('')}</div>`; }
  claim(id) { const r = store.claim(id); if (!r) return; sfx.coin(5); this.toasts([{ kind: 'coin', c: r.c, t: 'Missão recebida' }, ...r.ev]); this.stack.length ? this.render() : this.home(); }
  seg(act, cur, list, c = '') { return `<div class="seg ${c}">${list.map(([v, t]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`; }
  crest(t) { return escudoImg(t); }

  // ───── pênaltis ─────
  outro() { const l = TEAMS.filter((x) => x.id !== store.s.equip.clube); return l[(Math.random() * l.length) | 0]; }
  penScreen() {
    if (TEAMS[this.sel.opp].id === store.s.equip.clube) this.sel.opp = TEAMS.findIndex((x) => x.div === (this.sel.odiv ?? 1) && x.id !== store.s.equip.clube);
    const s = this.sel, cup = store.s.cup || { r: 0 }; this.g.menu('stadium'); const t = TEAMS[s.opp];
    const lv = `<div><h3>Nível do goleiro</h3>${this.seg('setLevel', s.level, LEVELS.map((l) => [l.id, l.name]))}</div>`;
    const body = `${this.seg('setMode', s.mode, [['amistoso', 'Amistoso'], ['copa', 'Mata-mata']])}` + (s.mode === 'copa'
      ? `<div><h3>Caminho até a taça</h3><p class="sub">Quatro disputas seguidas, cada uma mais difícil. ${clubePor(store.s.equip.clube)?.div === SEL ? 'Só com seleções, e as melhores ficam para o fim.' : 'Começa com times da Série A e termina contra os gigantes de fora.'} Perdeu, volta para as oitavas.</p><div class="cup">${CUP.map((c, i) => `<div class="${i < cup.r ? 'ok' : i === cup.r ? 'on' : ''}">${c}</div>`).join('')}</div></div><div><h3>Próximo adversário</h3><div class="teams"><button aria-pressed="true"><img src="${this.crest(this.cupTeam())}" alt=""><span>${this.cupTeam().name}<small>${LEVELS[cup.r].name}, ${keeperById(this.cupTeam().k).name} no gol</small></span></button></div></div>`
      : `${lv}<div><h3>Adversário</h3>${this.seg('setOdiv', s.odiv ??= 1, ABAS)}<div class="teams" style="margin-top:8px">${TEAMS.map((x, i) => (x.div === s.odiv && x.id !== store.s.equip.clube ? `<button data-act="setOpp" data-v="${i}" aria-pressed="${i === s.opp}"><img src="${this.crest(x)}" alt=""><span>${x.name}<small>${keeperById(x.k).name} no gol</small></span></button>` : '')).join('')}</div></div>`)
      + `<div><h3>Quando eles cobram</h3>${this.seg('setDef', store.s.set.defend ? 1 : 0, [[1, 'Eu defendo'], [0, 'Só ver o resultado']])}</div><p class="sub" style="margin:0">Cinco cobranças para cada lado. Se empatar, morte súbita.</p>`;
    this.panel('Pênaltis', body, { foot: `<button class="btn" data-act="playPen">${s.mode === 'copa' ? `Jogar ${CUP[cup.r].toLowerCase()}` : `Enfrentar ${t.name}`}</button>` });
  }
  // quem joga por uma seleção só pega seleções; os outros, a Série A e depois os de fora, do mais fraco para o mais forte
  cupTeam() {
    const r = (store.s.cup || { r: 0 }).r, eu = store.s.equip.clube, fila = (d) => daDiv(d).filter((x) => x.id !== eu).sort((a, b) => a.f - b.f), F = clubePor(eu)?.div === SEL ? fila(SEL) : null, q = F || fila(r < 2 ? 1 : 0), m = F ? 4 : 2, i = F ? r : r % 2, l = q.slice(Math.floor(i * q.length / m), Math.floor((i + 1) * q.length / m)), n = store.s.st.cups; return l[(n * 5 + r * 3 + 1) % l.length];
  }
  setLevel(v) { this.sel.level = +v; if (this.cfg) { this.cfg.level = +v; this.saveCfg(); } this.render(); } setMode(v) { this.sel.mode = v; this.render(); } setOpp(v) { this.sel.opp = +v; this.render(); } setOdiv(v) { this.sel.odiv = +v; this.sel.opp = TEAMS.findIndex((x) => x.div === +v && x.id !== store.s.equip.clube); this.render(); } setDef(v) { store.s.set.defend = !!+v; store.save(); this.render(); }
  playPen() { const s = this.sel; if (s.mode === 'copa') { const r = (store.s.cup ||= { r: 0 }).r, t = this.cupTeam(); this.play({ kind: 'pen', team: t, keeper: t.k, level: r, cup: r }); } else this.play({ kind: 'pen', team: TEAMS[s.opp], keeper: TEAMS[s.opp].k, level: s.level }); }
  play(cfg) { this.emFecha(); this.revert(); this.wipe(() => { this.visFim(); $('#panel').hidden = true; $('#menu').classList.add('off'); $('#wallet').hidden = true; $('#modal').hidden = true; $('#hud').hidden = false; $('#splash').innerHTML = ''; this.panelOpen = false; this.g.fresh = true; this.g.start(cfg); }); }

  // ───── faltas ─────
  fkScreen() {
    const s = this.sel; this.g.menu('stadium'); const st = store.s.st;
    this.panel('Faltas', `${this.seg('setFk', s.fmode, [['serie', 'Série'], ['jogada', 'Jogadas'], ['livre', 'Falta livre']])}` + (s.fmode === 'jogada' ? this.jogCorpo() : s.fmode === 'serie'
      ? `<div><h3>Cada gol leva você para mais longe</h3><p class="sub">Você tem três vidas. A distância, a barreira, o vento e o goleiro apertam a cada fase.</p><div class="big"><div><b>${st.bestSeries || 0}</b><span>melhor fase</span></div><div><b>${fmt(st.bestScore)}</b><span>melhor pontuação</span></div><div><b>${dec(st.farGoal, 0)} m</b><span>gol mais longe</span></div></div></div>`
      : `<div><h3>Monte a sua cobrança</h3><p class="sub">Escolha o ponto da falta, o tamanho da barreira, quem pula e quem está no gol. São cinco chutes valendo pontos.</p></div>`), { foot: s.fmode === 'jogada' ? '<button class="btn" data-act="jogJoga">Começar</button>' : s.fmode === 'serie' ? '<button class="btn" data-act="playSerie">Começar série</button>' : '<button class="btn" data-act="open" data-v="livre">Montar cobrança</button>' });
  }
  setFk(v) { this.sel.fmode = v; this.render(); } playSerie() { this.play({ kind: 'serie', team: this.outro() }); }

  // ───── editor de falta e treino ─────
  loadCfg(kind) { const d = { ball: { x: -4, z: 21 }, wall: null, n: 4, dist: 9.15, jump: 'pula', level: 1, keeper: 'tiao', keeperOn: kind !== 'treino', targets: kind === 'treino', wind: 0 }; const c = { ...d, ...((store.s.cfg ||= {})[kind] || {}) }; if (!c.wall) c.wall = autoWall(c.ball, c.n, c.dist); return regraArea(c); }
  saveCfg() { (store.s.cfg ||= {})[this.ek] = JSON.parse(JSON.stringify(this.cfg)); store.save(); this.g.showCfg(this.cfg); }
  editScreen(kind) {
    this.ek = kind; this.cfg = this.cfg && this.ck === kind ? this.cfg : this.loadCfg(kind); this.ck = kind; const c = regraArea(this.cfg), tr = kind === 'treino', pen = ehPen(c.ball), gol = comGoleiro(c), m = this.man != null ? c.wall[this.man] : null; this.g.menu('cfg'); this.g.showCfg(c);
    const h = m ? m.h : c.wall[0]?.h || 1;
    this.panel(tr ? 'Treino' : 'Falta livre', `${tr ? this.seg('edTipo', pen ? 'pen' : 'falta', [['pen', 'Pênalti'], ['falta', 'Falta']]) + `<div class="edq">${pen ? '' : `<div class="row"><span>Goleiro</span>${this.sw('edKeeper', c.keeperOn, 'Goleiro no gol')}</div>`}<div class="row"><span>${pen ? 'Alvos dentro do gol' : 'Alvos'}</span>${this.sw('edTargets', c.targets, 'Alvos dentro do gol')}</div></div>` : ''}<div><canvas id="ed" aria-label="Vista de cima: arraste a bola e os jogadores"></canvas><p class="sub" style="margin:8px 0 0">${pen ? 'Dentro da área é pênalti: bola na marca e sem barreira. Arraste a bola para fora da área para bater falta.' : 'Arraste a bola e os jogadores, aqui ou direto no campo. Se a bola entrar na área, vira pênalti.'}</p></div>
      ${tr ? (pen ? '' : '<button class="btn alt" data-act="edRand">Sortear posição</button>') : pen ? '<button class="btn alt" data-act="edTipo" data-v="falta">Voltar para a falta</button>' : ''}
      ${pen ? '' : `<div><h3>Barreira</h3><canvas id="ed2" aria-label="Visão do batedor com as aberturas da barreira"></canvas>
      <div class="row"><span>Jogadores</span><div class="step"><button data-act="edN" data-v="-1" aria-label="Menos">−</button><b>${c.wall.length}</b><button data-act="edN" data-v="1" aria-label="Mais">+</button></div></div>
      ${c.wall.length ? `<div class="row"><label for="edD">Distância da bola</label><input id="edD" type="range" min="6" max="${Math.min(16, Math.max(7, Math.hypot(c.ball.x, c.ball.z) - 3)).toFixed(1)}" step="0.05" value="${c.dist}"><output>${dec(c.dist, 2)} m</output></div>
      <div class="row"><label for="edH">${m ? `Altura do jogador ${this.man + 1}` : 'Altura de todos'}</label><input id="edH" type="range" min="0.88" max="1.12" step="0.01" value="${h}"><output>${dec(h * 1.82, 2)} m</output></div>
      <div class="opt">${this.seg('edJump', c.jump, [['pula', 'Pulam'], ['parada', 'Ficam no chão'], ['sorteio', 'Imprevisível']])}<button class="btn alt" data-act="edAuto">Deixar o goleiro arrumar</button></div>` : ''}</div>`}
      ${gol ? `<div><h3>${tr ? 'Quem está no gol' : 'Goleiro'}</h3>${this.seg('setLevel', c.level, LEVELS.map((l) => [l.id, l.name]))}<div class="teams k" style="margin-top:8px">${KEEPERS.map((k) => `<button data-act="edWho" data-v="${k.id}" aria-pressed="${k.id === c.keeper}"><i class="av" style="background:linear-gradient(${k.kit.a} 55%,${k.kit.b} 55%)"></i><span>${k.name}<small>Reflexo ${k.reflex}, alcance ${k.reach}, posição ${k.pos}</small></span></button>`).join('')}</div></div>` : ''}
      <div><h3>Vento</h3>${this.seg('edWind', c.wind, [[-9, 'Forte ←'], [-4, 'Fraco ←'], [0, 'Sem vento'], [4, 'Fraco →'], [9, 'Forte →']])}</div>`, { foot: `<button class="btn" data-act="edPlay">${this.edSes ? 'Voltar ao campo' : tr ? 'Começar treino' : 'Bater cinco cobranças'}</button>` });
    this.edBind(); this.edDraw();
  }
  sw(act, on, nome = 'Ligar ou desligar') { return `<button class="sw" role="switch" aria-checked="${!!on}" data-act="${act}" aria-label="${nome}"></button>`; }
  edWall(n = this.cfg.wall.length) { const c = this.cfg, old = c.wall; c.wall = autoWall(c.ball, n, Math.min(c.dist, Math.hypot(c.ball.x, c.ball.z) - 2.2)); c.wall.forEach((m, i) => { if (old[i]) m.h = old[i].h; }); }
  edN(v) { const n = clamp(this.cfg.wall.length + +v, 0, 7); this.man = null; this.edWall(n); this.saveCfg(); this.render(); }
  edJump(v) { this.cfg.jump = v; this.saveCfg(); this.render(); } edAuto() { this.man = null; this.cfg.dist = 9.15; this.edWall(); this.cfg.wall.forEach((m) => { m.h = 1; }); this.saveCfg(); this.render(); }
  edKeeper() { this.cfg.keeperOn = !this.cfg.keeperOn; this.saveCfg(); this.render(); } edTargets() { this.cfg.targets = !this.cfg.targets; this.saveCfg(); this.render(); } edWho(v) { this.cfg.keeper = v; this.saveCfg(); this.render(); } edWind(v) { this.cfg.wind = +v; this.saveCfg(); this.render(); }
  // a única porta para mudar a bola de lugar: na área vira pênalti; ao sair dela, a barreira volta como era
  edBola(b) { const c = this.cfg, era = ehPen(c.ball); if (naArea(b)) { if (!era) { c.fora = { x: c.ball.x, z: c.ball.z, h: c.wall.map((m) => m.h) }; this.man = null; } c.ball = { x: 0, z: 11 }; c.wall = []; return; } c.ball = b; if (!era) return this.edWall(); const h = c.fora?.h || Array(c.n).fill(1); this.edWall(h.length); c.wall.forEach((m, i) => { m.h = h[i]; }); }
  edTipo(v) { const f = this.cfg.fora; this.edBola(v === 'pen' ? { x: 0, z: 11 } : !ehPen(this.cfg.ball) ? this.cfg.ball : f ? { x: f.x, z: f.z } : { x: -4, z: 21 }); this.saveCfg(); this.render(); } edRand() { const a = (Math.random() - 0.5) * 1.3, d = 17 + Math.random() * 14; this.man = null; this.edBola(foraDaArea({ x: +(Math.sin(a) * d).toFixed(2), z: +(Math.cos(a) * d).toFixed(2) })); this.saveCfg(); this.render(); }
  edPlay() { if (this.edSes) return this.applyEdit(); this.play({ kind: this.ek, cfg: JSON.parse(JSON.stringify(this.cfg)), team: TEAMS[2] }); }
  edBind() {
    const c = $('#ed'), D = $('#edD'), H = $('#edH'); if (D) D.oninput = () => { this.cfg.dist = +D.value; D.nextElementSibling.textContent = dec(+D.value, 2) + ' m'; this.edWall(); this.saveCfg(); this.edDraw(); };
    if (H) H.oninput = () => { const v = +H.value; H.nextElementSibling.textContent = dec(v * 1.82, 2) + ' m'; this.cfg.wall.forEach((m, i) => { if (this.man == null || i === this.man) m.h = v; }); this.saveCfg(); this.edDraw(); };
    let drag = null; const pos = (e) => { const r = c.getBoundingClientRect(); return this.edInv(e.clientX - r.left, e.clientY - r.top); };
    c.onpointerdown = (e) => { const p = pos(e), cfg = this.cfg; let best = 1.5; drag = null; cfg.wall.forEach((m, i) => { const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < best) { best = d; drag = i; } }); if (Math.hypot(cfg.ball.x - p.x, cfg.ball.z - p.z) < Math.max(best, 1.8)) drag = 'b'; c.setPointerCapture(e.pointerId); if (drag !== 'b' && this.man !== drag) { this.man = drag; this.moved = false; } if (drag == null) { this.moveBall(p); drag = 'b'; } };
    c.onpointermove = (e) => { if (drag == null || !e.buttons) return; const p = pos(e); if (drag === 'b') this.moveBall(p); else this.moveMan(drag, p); this.edDraw(); }; c.onpointerup = () => { if (drag != null) { this.saveCfg(); this.render(); } drag = null; };
  }
  moveBall(p) { this.edBola({ x: clamp(p.x, -22, 22), z: clamp(p.z, 9, 36) }); this.g.showCfg(this.cfg); }
  moveMan(i, p) { const m = this.cfg.wall[i]; if (!m) return; m.x = clamp(p.x, -20, 20); m.z = clamp(p.z, 1.2, this.cfg.ball.z - 1.5); this.g.showCfg(this.cfg); }
  cfgMoved(done) { this.edDraw(); if (done) { this.saveCfg(); this.render(); } }
  edXY(x, z) { const c = $('#ed'), w = c.clientWidth, h = c.clientHeight, s = Math.min(w / 46, h / 38); return [w / 2 + x * s, 2.5 * s + z * s, s]; } edInv(px, py) { const [ox, oy, s] = this.edXY(0, 0); return { x: (px - ox) / s, z: (py - oy) / s }; }
  edDraw() {
    const c = $('#ed'); if (!c) return; const d = Math.min(2, devicePixelRatio || 1), fit = (k) => { k.width = k.clientWidth * d; k.height = k.clientHeight * d; const g = k.getContext('2d'); g.scale(d, d); return g; }; const g = fit(c), W = c.clientWidth, H = c.clientHeight, P = (x, z) => this.edXY(x, z), s = P(0, 0)[2], q = this.cfg;
    for (let i = -1; i < 9; i++) { g.fillStyle = i % 2 ? '#3f8a35' : '#4a9a3d'; g.fillRect(0, P(0, i * 5.5)[1], W, 5.5 * s + 1); } g.strokeStyle = '#ffffffd0'; g.lineWidth = 1.6; const rect = (x, z, w, h) => { const [a, b] = P(x, z); g.strokeRect(a, b, w * s, h * s); }; g.beginPath(); g.moveTo(0, P(0, 0)[1]); g.lineTo(W, P(0, 0)[1]); g.stroke(); rect(-20.16, 0, 40.32, 16.5); rect(-9.16, 0, 18.32, 5.5); rect(-3.66, -2, 7.32, 2); g.beginPath(); const [ax, ay] = P(0, 11); g.arc(ax, ay, 9.15 * s, 0.93, Math.PI - 0.93); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ax, ay, 2, 0, 7); g.fill();
    const [bx, by] = P(q.ball.x, q.ball.z); g.fillStyle = '#ffd21f30'; g.beginPath(); g.moveTo(bx, by); g.lineTo(...P(-3.66, 0).slice(0, 2)); g.lineTo(...P(3.66, 0).slice(0, 2)); g.fill();
    if (comGoleiro(q)) { const [kx, ky] = P(0, 0.4); g.fillStyle = keeperById(q.keeper).kit.a; g.beginPath(); g.arc(kx, ky, 5, 0, 7); g.fill(); g.strokeStyle = '#0b1445'; g.stroke(); }
    q.wall.forEach((m, i) => { const [x, y] = P(m.x, m.z); g.fillStyle = i === this.man ? '#ffd21f' : '#e23b2e'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, i === this.man ? 8 : 6, 0, 7); g.fill(); g.stroke(); });
    g.fillStyle = '#fff'; g.strokeStyle = '#0b1445'; g.lineWidth = 3; g.beginPath(); g.arc(bx, by, 7, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#0b1445'; g.font = '700 15px Saira'; const dd = Math.hypot(q.ball.x, q.ball.z), tx = `${dec(dd)} m do gol`, tw = g.measureText(tx).width + 16, lx = clamp(bx + 14, 4, W - tw - 4), ly = clamp(by - 12, 4, H - 28); g.fillStyle = '#fff'; g.fillRect(lx, ly, tw, 24); g.fillStyle = '#0b1445'; g.fillText(tx, lx + 8, ly + 17);
    // visão do batedor
    const e = $('#ed2'); if (!e) return; const f = fit(e), w = e.clientWidth, h = e.clientHeight; f.fillStyle = '#7db7e8'; f.fillRect(0, 0, w, h); f.fillStyle = '#3f8a35'; f.fillRect(0, h * 0.72, w, h); const u = { x: -q.ball.x / dd, z: -q.ball.z / dd }, eye = 1.55, pr = (x, y, z) => { const dx = x - q.ball.x, dz = z - q.ball.z, fw = Math.max(0.5, dx * u.x + dz * u.z), rt = dx * -u.z + dz * u.x; const k = w * dd / 13.5; return [w / 2 + rt / fw * k * -1 * -1, h * 0.6 - (y - eye) / fw * Math.min(k, h * dd / 3.6)]; };
    const A = pr(-GOAL.hw, 0, 0), B = pr(-GOAL.hw, GOAL.h, 0), C = pr(GOAL.hw, GOAL.h, 0), E = pr(GOAL.hw, 0, 0); f.strokeStyle = '#fff'; f.lineWidth = 3; f.beginPath(); f.moveTo(...A); f.lineTo(...B); f.lineTo(...C); f.lineTo(...E); f.stroke();
    const R = q.wall.map((m, i) => { const hh = 1.82 * (m.h || 1), rx = -u.z * 0.24, rz = u.x * 0.24, a = pr(m.x - rx, 0, m.z - rz), b = pr(m.x + rx, hh, m.z + rz); return { a, b, m, i, x: (a[0] + b[0]) / 2 }; }).sort((p, o) => p.x - o.x); f.font = '700 13px Saira'; f.textAlign = 'center';
    R.forEach((r, i) => { f.fillStyle = r.i === this.man ? '#ffd21f' : '#0b1445'; f.fillRect(Math.min(r.a[0], r.b[0]), r.b[1], Math.abs(r.b[0] - r.a[0]), h * 0.93 - r.b[1]); const o = R[i + 1]; if (o) { const gap = Math.hypot(r.m.x - o.m.x, r.m.z - o.m.z) - 0.44; if (gap > 0.12) { const mx = (r.x + o.x) / 2; f.fillStyle = gap > 0.24 ? '#ffd21f' : '#fff'; const t = `${Math.round(gap * 100)} cm`, tw2 = f.measureText(t).width + 8; f.fillRect(mx - tw2 / 2, h - 22, tw2, 18); f.fillStyle = '#0b1445'; f.fillText(t, mx, h - 8); } } });
  }
  // Ajuste durante a partida livre ou o treino
  edit() { const s = this.g.ses; if (!s || !s.cfg || this.g.phase !== 'aim') return; this.edSes = true; this.ck = s.kind; this.cfg = s.cfg; this.stack = [s.kind === 'treino' ? 'train' : 'livre']; $('#hud').hidden = true; this.g.phase = 'menu'; this.g.fx.setLock(null); this.render(); }
  applyEdit() { this.edSes = null; this.stack = []; const g = this.g; g.ses.cfg = JSON.parse(JSON.stringify(this.cfg)); this.wipe(() => { $('#panel').hidden = true; $('#wallet').hidden = true; this.panelOpen = false; $('#hud').hidden = false; g.setup(); }); }

  // ───── desafios ─────
  estrelas(n) { return stars(n); }

  // ───── vestiário e loja ─────
  shopScreen() {
    const e = store.s.equip, T = this.tab; this.g.menu((T === 'corpo' && this.vcam) || CATCAM[T]);
    const tabs = `<div class="tabs" role="tablist">${[['uniforme', 'Uniforme'], ['escudo', 'Escudo'], ['rosto', 'Rosto'], ['cabelo', 'Cabelo'], ['corpo', 'Corpo'], ['chuteira', 'Chuteiras'], ['festa', 'Em campo'], ['bola', 'Bola'], ['goleiro', 'Goleiro'], ['estadio', 'Estádio']].map(([v, t]) => `<button role="tab" data-act="setTab" data-v="${v}" aria-selected="${v === T}">${t}</button>`).join('')}</div>`;
    // auto: rótulo do botão que devolve a cor ao padrão; a última bolinha abre a paleta livre do aparelho
    const S = (t, k, list = COLORS, auto) => `<div><h3>${t}</h3><div class="sws">${auto ? `<button class="auto" data-act="color" data-k="${k}" data-v="" aria-pressed="${!e[k]}">${auto}</button>` : ''}${list.map((c, i) => { const v = k === 'skin' ? i : c; return `<button data-act="color" data-k="${k}" data-v="${v}" style="background:${c}" aria-pressed="${String(e[k]) === String(v)}" aria-label="${t} ${i + 1}"></button>`; }).join('')}${k === 'skin' ? '' : `<label class="livre" data-on="${!!e[k] && !list.includes(e[k])}" style="--c:${e[k] && !list.includes(e[k]) ? e[k] : 'transparent'}"><input type="color" data-livre="${k}" value="${e[k] || list[0]}" aria-label="${t}: escolher outra cor"></label>`}</div></div>`;
    const I = (t, cat, dica = '') => `<div><h3>${t}</h3>${dica && `<p class="sub">${dica}</p>`}<div class="items">${SHOP[cat].map((i) => this.itemBtn(cat, i)).join('')}</div></div>`;
    const nomeNum = `<div class="two"><label><h3>Nome</h3><input id="inName" type="text" maxlength="12" value="${esc(e.name)}" autocomplete="off"></label><label><h3>Número</h3><input id="inNum" type="number" min="1" max="99" value="${e.number}" inputmode="numeric"></label></div>`;
    const B = {
      escudoReal: () => `<div class="clube"><img alt="" src="${escudoURL(this.g.meuEscudo(), 224)}"><div><h3>${this.g.time().name}</h3><p class="sub" style="margin:0">Você está jogando por este clube. Para criar o seu escudo, volte ao time que você montou.</p></div></div><button class="btn alt" data-act="setMeu">Usar o meu time</button>`,
      uniforme: () => `<div><h3>Time</h3>${this.timeCartao(this.g.time())}</div>` + I('Gola', 'collar') + `<div><h3>Manga</h3>${this.seg('setSlv', e.slv, SHOP.slv.map((x) => [x.id, x.name]))}</div>` + nomeNum,
      uniformeMeu: () => `<div><h3>Time</h3>${this.timeCartao(this.g.time())}</div>` + I('Estampa da camisa', 'pat') + S('Cor principal', 'a') + S('Segunda cor', 'b') + I('Gola', 'collar') + `<div><h3>Manga</h3>${this.seg('setSlv', e.slv, SHOP.slv.map((x) => [x.id, x.name]))}</div><div><h3>Cor da manga</h3>${this.seg('setSlvP', e.slvP, [['auto', 'Da estampa'], ['a', 'Principal'], ['b', 'Segunda']])}</div>` + nomeNum + S('Calção', 'shorts') + S('Meião', 'socks'),
      escudo: () => `<div class="clube"><img alt="Escudo do clube" data-esc="" src="${escudoURL(this.g.meuEscudo(), 224)}"><div class="opt"><label><h3>Nome do clube</h3><input id="inClub" type="text" maxlength="18" value="${esc(e.club)}" placeholder="Ex.: Unidos da Vila" autocomplete="off" enterkeyhint="done"></label><label><h3>Sigla</h3><input id="inSig" type="text" maxlength="3" value="${esc(e.sig)}" placeholder="${esc(siglaDe({ club: e.club, sig: '' }) || 'ABC')}" autocomplete="off" autocapitalize="characters" enterkeyhint="done"></label></div></div><p class="sub">O escudo vai na camisa e no placar. Com nome, o clube ganha uma placa no estádio. Cada Copa vencida vira uma estrela.</p>` + I('Formato', 'cForma') + I('Fundo', 'cDiv') + I('Símbolo', 'cSimb') + S('Cor do fundo', 'cA') + S('Segunda cor', 'cB') + S('Cor do símbolo', 'cS'),
      chuteira: () => I('Modelo', 'boots') + (e.boots === 'medida' ? S('Cor da chuteira', 'bootA') + S('Cor dos detalhes', 'bootB') : '') + S('Cadarço', 'lace', COLORS, 'Do modelo') + `<div><h3>Pé preferido</h3>${this.seg('setFoot', e.foot, [['R', 'Direito'], ['L', 'Esquerdo']])}</div>`,
      rosto: () => S('Pele', 'skin', SKINS) + I('Formato', 'face') + S('Olhos', 'eye', EYEC, 'Natural') + I('Sobrancelha', 'brow') + I('Nariz', 'nose') + I('Lábios', 'mouth') + I('Barba', 'beard'),
      cabelo: () => I('Cabelo', 'hair') + S('Cor do cabelo e da barba', 'hairC', HAIRC) + I('Na cabeça', 'acc', 'Pode usar mais de um. Boné não cabe com faixa nem coroa, e óculos não cabem com máscara.') + (/band|cap/.test(e.acc) ? S(e.acc.includes('cap') ? 'Cor do boné' : 'Cor da faixa', 'accC') : '') + I('Brincos', 'ear', 'Pode usar os dois.'),
      corpo: () => `<div><h3>Altura</h3>${this.seg('setSize', e.size, SHOP.size.map((x) => [x.id, x.name]), 'alt')}</div><div><h3>Porte</h3>${this.seg('setBuild', e.build, SHOP.build.map((x) => [x.id, x.name]))}</div>` + `<div id="secArms"><h3>Tatuagem</h3><p class="sub">${e.slv === 'longa' || e.extra.includes('sleeves') ? 'A manga comprida cobre a tatuagem.' : 'Cada braço pode ter a sua.'}</p>${this.seg('setBraco', this.braco, [['R', 'Braço direito'], ['L', 'Braço esquerdo'], ['LR', 'Os dois']])}<div class="items" style="margin-top:9px">${SHOP.tat.map((i) => this.itemBtn('tat', i)).join('')}</div></div>` + I('Nos braços', 'extra', 'Pode usar todos ao mesmo tempo.') + (e.extra.includes('wrist') ? S('Cor da munhequeira', 'armC', COLORS, /band|cap/.test(e.acc) ? 'Igual à da cabeça' : 'Padrão') : ''),
      bola: () => I('Modelo', 'ball') + I('Rastro do chute', 'trail'),
      goleiro: () => { const k = keeperById(e.keeper); return `<div><h3>Seu goleiro nas disputas</h3><div class="teams">${KEEPERS.map((x) => { const has = store.has('keeper', x.id); return `<button data-act="pickK" data-v="${x.id}" aria-pressed="${x.id === e.keeper}"><i class="av" style="background:linear-gradient(${x.kit.a} 55%,${x.kit.b} 55%)"></i><span>${x.name}<small>${x.bio}</small></span>${has ? '' : `<small style="display:flex;gap:5px;align-items:center"><i class="coin"></i>${fmt(x.price)}</small>`}</button>`; }).join('')}</div></div><div class="attr">${[['Reflexo', k.reflex], ['Alcance', k.reach], ['Posicionamento', k.pos]].map(([t, v]) => `<span>${t}</span><div><i style="width:${v}%"></i></div><b>${v}</b>`).join('')}</div>` + I('Luvas', 'gloves') + `<div><h3>Estampa do uniforme</h3>${this.gkPats()}</div>` + S('Cor principal', 'gkA') + S('Segunda cor', 'gkB'); },
      estadio: () => `<div><h3>Estádio</h3><div class="teams">${SHOP.stadium.map((x) => { const has = store.has('stadium', x.id); return `<button data-act="pick" data-c="stadium" data-v="${x.id}" aria-pressed="${x.id === e.stadium}"><i class="av" style="background:${{ maraca: 'linear-gradient(#f4f6f8 45%,#f2c230 45% 72%,#2f6fc4 72%)', vila: 'linear-gradient(#c9c1b0 50%,#1f4fb8 50%)', varzea: 'linear-gradient(120deg,#e9775a 33%,#f3cf6a 33% 66%,#7cc0c9 66%)', bombonera: 'linear-gradient(#103f8c 38%,#f5c400 38% 66%,#103f8c 66%)', arena: 'linear-gradient(#dfe5ee 45%,#1f3f8f 45%)', orla: 'linear-gradient(90deg,#1d3f8f 50%,#a3123f 50%)', wembley: 'radial-gradient(circle at 50% 78%,#c8102e 48%,#fff 50% 56%,#7fc4ee 58%)' }[x.id]}"></i><span>${x.name}<small>${x.bio}</small></span>${has ? '' : `<small style="display:flex;gap:5px;align-items:center"><i class="coin"></i>${fmt(x.price)}</small>`}</button>`; }).join('')}</div></div><div><h3>Horário</h3>${this.seg('setTime', e.time, TIMES.map((t) => [t.id, t.name]))}</div><div><h3>Clima</h3>${this.seg('setWx', e.weather, WEATHERS.map((t) => [t.id, t.name]))}</div>` + I('Gramado', 'grass'),
      festa: () => I('Antes do chute', 'stance') + I('Corrida até a bola', 'corrida') + `<p class="sub">Só muda o jeito: o chute sai igual em todos.</p>` + I('Depois do gol', 'celeb'),
    };
    let foot = ''; const t = this.trying; if (t) { const i = store.item(t.cat, t.id), low = i.level && store.level().l < i.level; foot = `<p>${i.name}</p>${i.premio ? `<button class="btn" disabled>${i.premio}</button>` : low ? `<button class="btn" disabled>Libera no nível ${i.level}</button>` : `<button class="btn" data-act="buy" ${store.s.coins < i.price ? 'disabled' : ''}>${store.s.coins < i.price ? `Faltam ${fmt(i.price - store.s.coins)} moedas` : `Comprar por ${fmt(i.price)}`}</button>`}`; }
    this.panel('Vestiário e loja', B[T === 'uniforme' && !e.clube ? 'uniformeMeu' : T === 'escudo' && e.clube ? 'escudoReal' : T](), { tabs, foot }); $('.tabs [aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (T !== 'estadio') $('#panel').insertAdjacentHTML('beforeend', `<button class="amp" data-act="amplia" aria-label="Ver na tela inteira">${AMPL}</button>`); if (T === 'corpo') this.watchArms(); this.paletas();
    const cl = $('#inClub'), sg = $('#inSig'); if (cl) { cl.onchange = () => { e.club = cl.value.replace(/[<>]/g, '').trim().slice(0, 18); this.dressed('club'); this.shopScreen(); }; sg.onchange = () => { e.sig = siglaDe({ sig: sg.value }); this.dressed('sig'); this.shopScreen(); }; }
    const n = $('#inName'), u = $('#inNum'); if (n) { n.onchange = () => { e.name = n.value.trim().slice(0, 12); this.dressed(); }; u.onchange = () => { e.number = clamp(parseInt(u.value, 10) || 10, 1, 99); u.value = e.number; this.dressed(); }; }
  }
  gkPats() { const e = store.s.equip; return `<div class="items">${SHOP.pat.filter((p) => store.has('pat', p.id)).map((p) => `<button data-act="color" data-k="gkPat" data-v="${p.id}" aria-pressed="${e.gkPat === p.id}"><img class="pic f" alt="" src="${this.patThumb(p.id, e.gkA, e.gkB)}">${p.name}</button>`).join('')}</div>`; }
  patThumb(p, a, b) { const c = document.createElement('canvas'); c.width = 120; c.height = 72; const g = c.getContext('2d'); g.translate(-60, 0); drawPattern(g, 240, 72, p, a, b); return c.toDataURL(); }
  itemBtn(cat, i) {
    const e = store.s.equip, has = store.has(cat, i.id), on = this.veste(cat, i.id), tr = this.trying?.cat === cat && this.trying.id === i.id; let pic = '';
    if (cat === 'pat') pic = `<img class="pic f" alt="" src="${this.patThumb(i.id, e.a, e.b)}">`; if (cat === 'ball') pic = `<img class="pic" alt="" src="${ballThumb(i.id)}">`; if (cat === 'boots' || cat === 'gloves') pic = `<i class="pic" style="background:linear-gradient(110deg,${i.livre ? e.bootA : i.a} 68%,${i.livre ? e.bootB : i.b} 68%)"></i>`;
    if (cat[0] === 'c' && /^c(Forma|Div|Simb)$/.test(cat)) pic = `<img class="pic" alt="" data-esc="${cat}:${i.id}" src="${this.escPic(cat, i.id)}">`; if (cat === 'tat' && i.id !== 'none') pic = `<img class="pic f" alt="" src="${tatThumb(i.id, e)}">`;
    if (cat === 'trail') pic = `<i class="pic" style="background:${i.c ? i.c[0] === 'rainbow' ? 'linear-gradient(90deg,#e23b2e,#ffd21f,#12934f,#1c86d1,#7a2bbd)' : `linear-gradient(90deg,${i.c[1]},${i.c[0]})` : '#dfe5e0'};height:22px"></i>`;
    if (cat === 'grass') pic = `<i class="pic" style="background:${{ listrado: 'repeating-linear-gradient(#4b8f2e 0 12px,#3a7a26 12px 24px)', xadrez: 'repeating-conic-gradient(#4c9130 0 25%,#3a7826 0 50%) 0 0/24px 24px', diagonal: 'repeating-linear-gradient(45deg,#50932f 0 10px,#3b7a28 10px 20px)', circulos: 'repeating-radial-gradient(#4a9034 0 9px,#387829 9px 18px)', terrao: 'radial-gradient(circle at 35% 40%,#a9774a 35%,#6d8a3c 75%)', azul: 'repeating-linear-gradient(#2a6fc4 0 12px,#1f5caa 12px 24px)' }[i.id]}"></i>`;
    return `<button data-act="pick" data-c="${cat}" data-v="${i.id}" aria-pressed="${on}" class="${tr ? 'try' : ''}${pic ? '' : ' np'}">${pic}<span>${i.name}</span>${has ? '' : i.premio ? '<small>Prêmio</small>' : `<small><i class="coin"></i>${fmt(i.price)}</small>`}</button>`;
  }
  escPic(cat, id) { const c = { ...this.g.meuEscudo(), est: 0 }; if (cat) c[{ cForma: 'forma', cDiv: 'div', cSimb: 'simb' }[cat]] = id; if (cat === 'cDiv') c.simb = 'nenhum'; return escudoURL(c, 116); }
  // Paleta livre: o jogador muda na hora, sem refazer a tela (senão a paleta do celular fecharia)
  paletas() {
    for (const i of $$('.livre input')) { const k = i.dataset.livre, L = i.parentElement, e = store.s.equip; let t = 0; const veste = () => { t = 0; this.g.dress(); }, muda = () => { if (e[k] === i.value) return false; e[k] = i.value; L.style.setProperty('--c', i.value); L.dataset.on = true; for (const b of $$('button', L.parentElement)) b.setAttribute('aria-pressed', false); return true; };
      i.oninput = () => { if (muda()) t ||= setTimeout(veste, 90); }; i.onchange = () => { muda(); clearTimeout(t); t = 0; this.dressed(k); this.pinta(); }; }
  }
  // refaz só as miniaturas que dependem das cores
  pinta() { const e = store.s.equip; for (const m of $$('img[data-esc]')) { const [c, id] = m.dataset.esc.split(':'); m.src = c ? this.escPic(c, id) : escudoURL(this.g.meuEscudo(), 224); } for (const m of $$('[data-c=pat] img')) m.src = this.patThumb(m.parentElement.dataset.v, e.a, e.b); for (const m of $$('[data-k=gkPat] img')) m.src = this.patThumb(m.parentElement.dataset.v, e.gkA, e.gkB); const b = $('[data-c=boots][data-v=medida] .pic'); if (b) b.style.background = `linear-gradient(110deg,${e.bootA} 68%,${e.bootB} 68%)`; }
  // Braço em que a tatuagem entra: 'R', 'L' ou 'LR'
  get braco() { const e = store.s.equip; return this.brc || (e.tat === e.tatE && e.tat !== 'none' ? 'LR' : e.tat === 'none' && e.tatE !== 'none' ? 'L' : 'R'); }
  setBraco(v) { this.revert(); this.brc = v; this.vcam = 'arms'; this.shopScreen(); this.g.menu('arms'); }
  // o que uma escolha na loja muda em equip
  troca(cat, id) { const e = store.s.equip; if (cat === 'tat') return { ...(this.braco !== 'L' && { tat: id }), ...(this.braco !== 'R' && { tatE: id }) }; return { [cat]: SOMA.includes(cat) ? alterna(cat, e[cat], id) : id }; }
  veste(cat, id) { const e = store.s.equip; if (cat === 'tat') return Object.keys(this.troca(cat, id)).every((k) => e[k] === id); if (!SOMA.includes(cat)) return e[cat] === id; const l = lista(e[cat]); return id === 'none' ? !l.length : l.includes(id); }
  setSlv(v) { this.poe('slv', v); } setSlvP(v) { this.poe('slvP', v); } setSize(v) { this.poe('size', v, 'body'); } setBuild(v) { this.poe('build', v, 'body'); }
  poe(k, v, cam) { store.s.equip[k] = v; if (cam) this.vcam = cam; this.dressed(k); this.shopScreen(); }
  // Na aba Corpo a câmera acompanha a lista: corpo inteiro em cima, braços quando a parte deles aparece
  watchArms() { const pb = $('.pb'), s = $('#secArms'); if (!pb || !s) return; const see = () => { if (pb.scrollTop < 12) return false; const r = pb.getBoundingClientRect(), q = s.getBoundingClientRect(); return (q.top + q.height * 0.5 < r.bottom && q.top < r.top + r.height * 0.6) || pb.scrollTop + pb.clientHeight > pb.scrollHeight - 6; }; let was = see(); pb.onscroll = () => { const n = see(); if (n === was) return; was = n; this.vcam = n ? 'arms' : 'body'; this.g.menu(this.vcam); }; }
  setMeu() { store.s.equip.clube = ''; this.dressed('clube'); this.shopScreen(); }
  setTab(v) { this.revert(); this.vcam = this.brc = this.g.demoT = null; this.tab = v; this.g.spinY = 0; this.shopScreen(); $('.pb').scrollTop = 0; }
  revert() { const t = this.trying; if (!t) return; this.trying = null; if (t.cat === 'keeper') Object.assign(store.s.equip, t.old); else Object.assign(store.s.equip, t.old); this.dressed(t.cat); }
  pick(id, b) { const cat = b.dataset.c; const again = this.trying?.id === id && this.trying.cat === cat; if (again && !SOMA.includes(cat)) return; this.revert(); if (again) return this.shopScreen(); /* tocar de novo no que se soma tira */ const e = store.s.equip, novo = this.troca(cat, id), old = Object.fromEntries(Object.keys(novo).map((k) => [k, e[k]])); if (!store.has(cat, id)) this.trying = { cat, id, old }; Object.assign(e, novo); this.dressed(cat); if (cat === 'extra' || cat === 'tat') this.vcam = 'arms'; if (cat === 'celeb' || cat === 'stance' || cat === 'corrida') this.g.demo(cat, id); this.shopScreen(); }
  // tira o painel da frente para ver o jogador na tela inteira
  amplia() { this.amp = !this.amp; $('#panel').classList.toggle('longe', this.amp); const b = $('.amp'); b.innerHTML = this.amp ? 'Voltar às opções' : AMPL; b.setAttribute('aria-label', this.amp ? 'Voltar às opções' : 'Ver na tela inteira'); }
  pickK(id) { if (this.trying?.id === id) return; this.revert(); const e = store.s.equip, { keeper, gkPat, gkA, gkB } = e; if (!store.has('keeper', id)) this.trying = { cat: 'keeper', id, old: { keeper, gkPat, gkA, gkB } }; store.setKeeper(id); this.dressed('keeper'); this.shopScreen(); }
  buy() { const t = this.trying; if (!t) return; if (store.buy(t.cat, t.id) === 'ok') { this.trying = null; sfx.coin(4); this.toasts([{ kind: 'coin', t: `${store.item(t.cat, t.id).name} é seu`, c: null }]); } else sfx.deny(); this.shopScreen(); }
  color(v, b) { const k = b.dataset.k; store.s.equip[k] = k === 'skin' ? +v : v; this.dressed(k); this.shopScreen(); }
  setFoot(v) { store.s.equip.foot = v; store.save(); this.shopScreen(); } setTime(v) { store.s.equip.time = v; this.dressed('time'); this.shopScreen(); } setWx(v) { store.s.equip.weather = v; this.dressed('weather'); this.shopScreen(); }
  dressed(k) { store.save(); const env = ['stadium', 'grass', 'time', 'weather'].includes(k); if (!env) this.g.dress(); if (env || ['a', 'b', 'clube', 'club', 'sig', 'cForma', 'cDiv', 'cSimb', 'cA', 'cB', 'cS'].includes(k)) this.g.applyEnv(); if (k === 'ball') this.contactBall(); }

  // ───── carreira ─────
  careerScreen() {
    this.g.menu('stadium'); const s = store.s.st, T = this.ctab, l = store.level();
    const tabs = `<div class="tabs" role="tablist">${[['evolucao', 'Evolução'], ['numeros', 'Números'], ['missoes', 'Missões'], ['conquistas', 'Conquistas'], ['historico', 'Histórico']].map(([v, t]) => `<button role="tab" data-act="setCtab" data-v="${v}" aria-selected="${v === T}">${t}</button>`).join('')}</div>`;
    const kv = (a) => `<div class="kv">${a.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
    const B = {
      evolucao: () => this.evolui(),
      numeros: () => !s.kicks ? '<div><h3>Nenhuma cobrança ainda</h3><p class="sub">Seus números aparecem aqui depois do primeiro chute.</p></div>' : `<div class="big"><div><b>${fmt(s.goals)}</b><span>gols</span></div><div><b>${pct(s.goals, s.kicks)}%</b><span>aproveitamento</span></div><div><b>${s.bestStreak}</b><span>gols seguidos</span></div></div><div><h3>Aproveitamento por chute</h3><div class="types">${SHOT_IDS.map((k) => { const t = s.byType[k]; return `<div><span>${SHOTS[k].name}</span><span class="t"><i style="width:${pct(t.g, t.n)}%"></i></span><em>${t.n ? `${pct(t.g, t.n)}% de ${t.n}` : 'sem chutes'}</em></div>`; }).join('')}</div></div><div><h3>Mapa das cobranças</h3><p class="sub">Amarelo é gol, vermelho não entrou.</p><canvas id="map"></canvas></div>`
        + kv([['Gols de pênalti', `${s.penG} de ${s.penN}`], ['Gols de falta', `${s.fkG} de ${s.fkN}`], ['Precisão média', `${s.kicks ? Math.round(s.qSum / s.kicks * 100) : 0}%`], ['Chutes defendidos', s.saved], ['Bolas na trave', s.posts], ['Bolas na barreira', s.walls], ['Bolas na gaveta', s.gaveta], ['Alvos acertados', s.targets], ['Gol mais longe', `${dec(s.farGoal)} m`], ['Gol mais forte', `${Math.round(s.topSpeed)} km/h`], ['Maior curva', `${dec(s.topBend)} m`], ['Suas defesas', s.mySaves], ['Disputas vencidas', `${s.wins} de ${s.wins + s.losses}`], ['Copas', s.cups], ['Melhor fase nas faltas', s.bestSeries], ['Pontos somados', fmt(s.points)]]),
      missoes: () => `${this.semMissoes()}<div><h3>Missões de hoje</h3>${this.missions()}</div><div><h3>Nível ${l.l}</h3><div class="bar" style="height:12px"><i style="width:${l.x / l.need * 100}%"></i></div><p class="sub" style="margin:8px 0 0">Faltam ${fmt(l.need - l.x)} de experiência para o nível ${l.l + 1}. Subir de nível rende moedas e libera itens na loja.</p></div>`,
      conquistas: () => `<div class="ach">${ACHIEVEMENTS.map((a) => { const [v, n] = a.p(s, store.s), on = store.s.done[a.id]; return `<div class="${on ? 'on' : ''}"><strong>${a.name}</strong><span>${a.desc}</span><em>${on ? 'Feita' : `${dec(Math.min(v, n), v % 1 ? 1 : 0)}/${n}`}</em></div>`; }).join('')}</div>`,
      historico: () => store.s.history.length ? `<div class="hist">${store.s.history.map((h) => `<div><b class="${h.r === 'gol' ? 'g' : ''}">${LABEL[h.r]}</b><span>${SHOTS[h.t]?.name || ''}, ${h.fk ? 'falta' : 'pênalti'}</span><span>${dec(h.m, 0)} m</span><span>${h.v} km/h</span></div>`).join('')}</div>` : '<div><h3>Nada por aqui</h3><p class="sub">As últimas 60 cobranças ficam guardadas nesta lista.</p></div>',
    };
    this.panel('Perfil', B[T](), { tabs, full: true }); const m = $('#map'); if (m) this.map(m);
  }
  setCtab(v) { this.ctab = v; this.careerScreen(); $('.pb').scrollTop = 0; }
  map(c) { const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; c.width = w * d; c.height = h * d; const g = c.getContext('2d'); g.scale(d, d); g.fillStyle = '#3f8a35'; g.fillRect(0, 0, w, h); const s = Math.min(w / 9.6, h / 3.3), X = (x) => w / 2 + x * s, Y = (y) => h - 14 - y * s; g.fillStyle = '#0b144530'; g.fillRect(X(-3.66), Y(2.44), 7.32 * s, 2.44 * s); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(X(-3.7), Y(0)); g.lineTo(X(-3.7), Y(2.48)); g.lineTo(X(3.7), Y(2.48)); g.lineTo(X(3.7), Y(0)); g.stroke(); for (const k of store.s.history) { if (k.r === 'barreira') continue; const x = clamp(k.x, -4.6, 4.6), y = clamp(k.y, 0.05, 3.1); g.fillStyle = k.r === 'gol' ? '#ffd21f' : '#e23b2e'; g.beginPath(); g.arc(X(x), Y(y), Math.max(4, s * 0.11), 0, 7); g.fill(); g.strokeStyle = '#0b1445'; g.lineWidth = 1.5; g.stroke(); } }

  // ───── ajustes ─────
  setScreen() {
    if (!this.g.ses) this.g.menu('stadium'); const s = store.s.set, R = (k, t) => `<div class="row"><label for="v_${k}">${t}</label><input id="v_${k}" type="range" min="0" max="1" step="0.05" value="${s[k]}"><output>${Math.round(s[k] * 100)}%</output></div>`;
    this.panel('Ajustes', `<div><h3>Som</h3><div class="row"><span>Silenciar tudo</span>${this.sw('tMute', s.mute)}</div>${R('master', 'Volume geral')}${R('sfx', 'Efeitos')}${R('crowd', 'Torcida')}<div class="row"><span>Música</span>${this.sw('tMusic', s.musicOn)}</div>${R('music', 'Volume da música')}${navigator.audioSession ? `<div class="row"><span>Som com o iPhone no silencioso</span>${this.sw('tSilent', s.silent)}</div><p class="sub" style="margin:0">Ligado, o jogo toca mesmo com o aparelho no silencioso, mas pausa a música de outros aplicativos.</p>` : ''}<button class="btn alt" data-act="testa">Testar som e vibração</button></div>
      <div><h3>Linha de mira</h3>${this.seg('setAssist', s.assist, [['full', 'Completa'], ['part', 'Parcial'], ['min', 'Mínima']])}<p class="sub" style="margin:8px 0 0">Mira parcial rende 15% mais pontos. Mínima, 30%.</p></div>
      <div><h3>Replay automático</h3>${this.seg('setReplay', s.replay, [['always', 'Sempre'], ['best', 'Só golaços'], ['never', 'Nunca']])}</div>
      <div><h3>Gráficos</h3>${this.seg('setQ', s.quality, [['auto', 'Automático'], ['low', 'Leve'], ['med', 'Médio'], ['high', 'Alto']])}</div>
      <div class="row"><span>Tremor de câmera</span>${this.sw('tShake', s.shake)}</div><div class="row"><span>Narração em texto</span>${this.sw('tNarra', s.narra)}</div>${vibra.existe ? `<div class="row"><span>Vibração</span>${this.sw('tVib', s.vib)}</div>${ehIOS ? '<p class="sub" style="margin:0">Do iOS 26.5 em diante, o iPhone não deixa sites vibrarem.</p>' : ''}` : ''}
      ${this.g.ses ? '' : this.contaBloco()}
      ${instala.da() && !this.g.ses ? '<button class="btn blue" data-act="instalar">Colocar na tela inicial</button>' : ''}
      <div class="opt"><button class="btn blue" data-act="help">Como jogar</button>${document.documentElement.requestFullscreen && !instala.app ? '<button class="btn alt" data-act="full">Tela cheia</button>' : ''}${this.g.ses ? '' : '<button class="btn alt" data-act="wipeSave">Apagar progresso</button>'}</div>${store.ok ? '' : '<p class="sub">Este navegador não deixou salvar. O progresso vale só até fechar a página.</p>'}`);
    for (const k of ['master', 'sfx', 'crowd', 'music']) { const i = $('#v_' + k); i.oninput = () => { s[k] = +i.value; i.nextElementSibling.textContent = Math.round(s[k] * 100) + '%'; setVol({ [k]: s[k] }); store.save(); }; if (k !== 'music') i.onchange = () => sfx.kick(0.5); }
  }
  tMute() { const s = store.s.set; s.mute = !s.mute; setVol({ mute: s.mute }); store.save(); this.setScreen(); } tMusic() { const s = store.s.set; s.musicOn = !s.musicOn; music.set(s.musicOn); store.save(); this.setScreen(); } tShake() { const s = store.s.set; s.shake = !s.shake; store.save(); this.setScreen(); }
  tSilent() { const s = store.s.set; s.silent = !s.silent; setVol({ silent: s.silent }); store.save(); this.setScreen(); } tNarra() { const s = store.s.set; s.narra = !s.narra; store.save(); this.setScreen(); } tVib() { const s = store.s.set; vibra.ligada = s.vib = !s.vib; store.save(); this.setScreen(); vibra.faz('gol'); }
  testa() { sfx.kick(0.8); setTimeout(() => { sfx.net(20); sfx.cheer(0.8); }, 350); vibra.faz('gol'); if (store.s.set.mute) this.toasts([{ kind: 'info', t: 'O som está silenciado aqui em cima.' }]); }
  setAssist(v) { store.s.set.assist = v; store.save(); this.setScreen(); } setReplay(v) { store.s.set.replay = v; store.save(); this.setScreen(); } setQ(v) { store.s.set.quality = v; store.save(); this.g.setTier(this.g.pickTier()); this.setScreen(); }
  full() { const d = document, e = d.documentElement; try { (d.fullscreenElement ? d.exitFullscreen() : e.requestFullscreen()).catch(() => this.toasts([{ kind: 'info', t: 'Tela cheia não está liberada neste navegador.' }])); } catch { this.toasts([{ kind: 'info', t: 'Tela cheia não está liberada neste navegador.' }]); } }
  wipeSave() {
    const c = nuvem.d.codigo, { apelido: a, senha } = gente.d;
    this.modal(c && senha ? `<h2>Apagar progresso?</h2><p>Se sair da conta, este aparelho volta ao zero e o progresso continua guardado em <strong>@${a}</strong>.</p><p>Se apagar a conta, o progresso, o apelido e os amigos somem de todos os aparelhos. Não dá para desfazer.</p><div class="acts"><button class="btn blue" data-act="closeModal">Manter progresso</button><button class="btn alt" data-act="ctSai">Só sair da conta</button><button class="btn alt" data-act="wipeYes" data-v="nuvem">Apagar a conta e tudo</button></div>`
      : c ? `<h2>Apagar tudo?</h2><p>Moedas, itens, recordes e desafios voltam ao zero, aqui e na nuvem.${a ? ` O apelido <strong>@${a}</strong> e os amigos também somem.` : ''} Não dá para desfazer.</p><div class="acts"><button class="btn blue" data-act="closeModal">Manter progresso</button><button class="btn alt" data-act="wipeYes" data-v="nuvem">Apagar tudo</button></div>`
      : `<h2>Apagar tudo?</h2><p>Moedas, itens, recordes e desafios voltam ao zero. Não dá para desfazer.</p><div class="acts"><button class="btn blue" data-act="closeModal">Manter progresso</button><button class="btn alt" data-act="wipeYes">Apagar progresso</button></div>`, () => this.closeModal());
  }
  wipeYes(v) { if (v === 'nuvem') { amigo.esquece(); turma.esquece(); } this.zera(v === 'nuvem'); }
  // o progresso inteiro mudou: refaz personagem, estádio e o que estiver na tela
  recarregar() { this.trying = null; this.cfg = null; this.g.dress(); this.g.applyEnv(); this.contactBall(); this.wallet(); }

  // ───── progresso na nuvem ─────
  nuvemInicia() {
    nuvem.livre = () => !this.trying && !this.g?.em; nuvem.mudou = () => { gente.confere(); this.nuvemPinta(); this.nuvemCasa(); };
    nuvem.trocou = (veio) => { if (veio && this.g.ses) this.refaz = true; else if (veio) { this.recarregar(); if ($('#modal').hidden) this.stack.length ? this.render() : this.home(); } else this.nuvemCasa(); };
    let c = nuvem.doLink(); if (/gol=/i.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + (location.hash.startsWith('#debug') ? '#debug' : ''));
    nuvem.iniciar(); if (instala.app && nuvem.ligada) { if (c && c === nuvem.d.link) c = ''; else if (c) { nuvem.d.link = c; nuvem.guardar(); } }   // o ícone do iPhone abre sempre com o mesmo código: vale só na primeira vez
    instala.mudou = () => { if (this.stack[this.stack.length - 1] === 'settings') this.setScreen(); if ($('#inst') && instala.app) this.instFecha(); }; if (!c) this.primeiraVez();
    if (c && nuvem.ligada && c !== nuvem.d.codigo) this.codigoAbre(c); else if (c && nuvem.ligada) this.toasts([{ kind: 'info', t: 'Este aparelho já usa esse progresso' }]);
    this.geInicia(); this.amInicia(); this.tuInicia(); this.diaInicia();
  }
  // ───── tela inicial ─────
  // No iPhone o aplicativo tem memória própria, separada do Safari: o progresso vai junto por uma chave no endereço.
  async instalar() {
    store.s.set.inst = true; store.save(); const S = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m-4 4l4-4 4 4M7 10H5v11h14V10h-2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>', fim = '<button class="btn alt" data-act="instFecha">Agora não</button>';
    const topo = `<div id="inst" class="inst"><img src="/icone-192.png" alt="" width="72" height="72"><div><h2>Na tela inicial</h2><p>Abre em tela cheia e joga até sem internet.</p></div></div>`, monta = (corpo, bot) => this.modal(`${topo}${corpo}<div class="acts">${bot}${fim}</div>`, () => this.instFecha());
    if (instala.embutido) return monta(`<p>Você está no navegador de outro aplicativo. Abra <strong>golnagaveta.vercel.app</strong> no ${ehIOS ? 'Safari' : 'Chrome'} para colocar o ícone.</p>`, '');
    if (!ehIOS) return monta(instala.pedido ? '' : '<ol class="passos"><li>Abra o menu do navegador, nos três pontinhos.</li><li>Toque em <strong>Adicionar à tela inicial</strong> ou <strong>Instalar aplicativo</strong>.</li></ol>', instala.pedido ? '<button class="btn" data-act="instPede">Instalar</button>' : '');
    monta(`<ol class="passos"><li>Toque em <strong>Compartilhar</strong> ${S}, na barra do navegador. Se não aparecer, está dentro dos três pontinhos.</li><li>Escolha <strong>Adicionar à Tela de Início</strong>.</li><li>Confirme em <strong>Adicionar</strong>.</li></ol><p id="instP" role="status"></p>`, '');
    const diz = (h) => { const p = $('#instP'); if (p) p.innerHTML = h; return !!p; }; if (!nuvem.ligada || !store.temProgresso()) return;
    if (!nuvem.d.codigo) { diz('Preparando o seu progresso. Espere um instante antes de adicionar.'); await nuvem.sincronizar(); } if (!$('#inst')) return;
    if (!nuvem.d.codigo) return diz('Não deu para enviar o progresso agora. Tente de novo com internet, ou o aplicativo começa do zero.');
    history.replaceState(null, '', '#gol=' + nuvem.d.codigo.replace(/^GOL-|-/g, '')); diz(`Seu progresso vai junto. Se o aplicativo abrir do zero, ${gente.d.senha ? `entre com <strong>@${gente.d.apelido}</strong> e a sua senha` : 'crie uma conta aqui, em Ajustes, e entre com ela lá'}.`);
  }
  async instPede() { const e = instala.pedido; if (!e) return; instala.pedido = null; e.prompt(); try { await e.userChoice; } catch { /* fechou */ } this.instFecha(); }
  instFecha() { if (/gol=/i.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); this.closeModal(); if (this.stack[this.stack.length - 1] === 'settings') this.setScreen(); }
  primeiraVez() {
    if (!instala.app || !ehIOS || !nuvem.ligada || store.s.set.inst || store.temProgresso()) return; store.s.set.inst = true; store.save();
    this.modal('<h2>Já jogava no Safari?</h2><p>O aplicativo guarda o progresso separado. Crie uma conta em Ajustes, no Safari, e entre com ela aqui para continuar de onde parou.</p><div class="acts"><button class="btn" data-act="ctEntra">Entrar</button><button class="btn alt" data-act="closeModal">Começar do zero</button></div>', () => this.closeModal());
  }
  // no menu e sem nada aberto: hora de avisar do código novo ou perguntar qual progresso fica
  nuvemCasa() {
    if (this.g?.ses || !$('#modal').hidden || (this.stack.length && this.stack[0] !== 'settings')) return;
    if (this.refaz) { this.refaz = false; this.recarregar(); }
    if (this.linkD) return this.amAbre(this.linkD); if (this.linkT) return this.tuAbre(this.linkT); if (this.linkA) return this.geConvite(this.linkA);
    if (nuvem.conflito && this.adiou !== nuvem.conflito) return this.escolha(nuvem.conflito, false);
    if (!this.stack.length && !store.s.set.inst && store.s.st.kicks >= 5 && instala.da() && matchMedia('(pointer:coarse)').matches) return this.instalar();
    if (nuvem.aviso && !this.stack.length) { const t = nuvem.aviso; nuvem.aviso = ''; this.toasts([{ kind: 'info', t }]); }
  }
  nuvemFrase() {
    const h = new Date(nuvem.hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return { indo: 'Enviando para a nuvem…', ok: `Salvo na nuvem às ${h}.`, offline: 'Sem internet. O progresso está salvo neste aparelho e sobe quando a conexão voltar.', falha: 'A nuvem não respondeu. O progresso está salvo neste aparelho e o jogo tenta de novo sozinho.', conflito: 'Há dois progressos diferentes. Escolha qual fica.', saiu: 'A conta pede a senha de novo. O progresso está salvo neste aparelho.' }[nuvem.estado] || '';
  }
  // atualiza só o bloco, para não atrapalhar quem está mexendo nos volumes
  nuvemPinta() { const n = $('.nuv'); if (!n) return; const t = document.createElement('div'); t.innerHTML = this.contaBloco(); if (n.innerHTML === t.firstElementChild.innerHTML) return; const a = n.contains(document.activeElement) && document.activeElement.dataset.act; n.replaceWith(t.firstElementChild); if (a) $(`.nuv [data-act=${a}]`)?.focus({ preventScroll: true }); }
  nuvemEscolhe() { if (nuvem.conflito) this.escolha(nuvem.conflito, false); }
  codigoTenho(v) {
    v ||= '';
    this.modal(`<h2>Código antigo</h2><p>Antes das contas, Ajustes mostrava um código que começa com GOL. Se você anotou o seu, ele ainda abre o progresso.</p><form id="fcod" class="opt"><input type="text" id="icod" value="${esc(v)}" placeholder="GOL-" aria-label="Código do progresso" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"><p class="erro" id="ecod" role="alert"></p><button class="btn" type="submit">Buscar progresso</button></form><div class="acts"><button class="btn alt" data-act="closeModal">Cancelar</button></div>`, () => this.closeModal());
    $('#icod').focus(); $('#fcod').onsubmit = (e) => { e.preventDefault(); const c = nuvem.arrumar($('#icod').value); if (!c) $('#ecod').textContent = 'O código tem 10 letras e números, como em GOL-7K2MQ-X9QPB. Confira se falta algum.'; else if (c === nuvem.d.codigo) $('#ecod').textContent = 'Este aparelho já usa esse código.'; else this.codigoAbre(c); };
  }
  async codigoAbre(c) {
    const f = $('#fcod'), b = f && $('button', f); if (b) { b.disabled = true; b.textContent = 'Buscando…'; $('#ecod').textContent = ''; } let r;
    try { r = await nuvem.buscar(c); } catch (e) {
      const t = e.message === 'nao_achei' ? 'Não achei esse código. Confira as letras e os números.' : e.message === 'devagar' ? 'Muitas tentativas seguidas. Espere alguns minutos.' : 'Não deu para falar com a nuvem. Confira a internet e tente de novo.';
      if (f && !f.isConnected) return; if (!f) this.codigoTenho(c); $('#ecod').textContent = t; const b2 = $('#fcod button'); b2.disabled = false; b2.textContent = 'Buscar progresso'; return;
    }
    if (f && !f.isConnected) return; if (!store.temProgresso()) return this.escolhido(r, true); this.escolha(r, true);
  }
  escolha(r, digitado) {
    this.escolhaDe = r; const l = (s) => `<dl><div><dt>Nível</dt><dd>${store.level(s.xp).l}</dd></div><div><dt>Moedas</dt><dd>${fmt(s.coins)}</dd></div><div><dt>Gols</dt><dd>${fmt(s.st.goals)}</dd></div><div><dt>Cobranças</dt><dd>${fmt(s.st.kicks)}</dd></div></dl>`;
    this.modal(`<h2>Qual progresso fica?</h2><p>${digitado ? `Este aparelho já tem um progresso diferente do que está ${r.apelido ? `em @${r.apelido}` : 'nesse código'}.` : 'Você jogou em outro aparelho e aqui também.'} O que você não escolher será substituído.${digitado && gente.d.apelido && !gente.d.senha && gente.d.apelido !== r.apelido ? ` O apelido @${gente.d.apelido} e os amigos dele deixam de existir.` : ''}</p><div class="two qual"><div><h3>Neste aparelho</h3>${l(store.s)}<button class="btn alt" data-act="ficaDaqui">Ficar com este</button></div><div><h3>${r.apelido ? 'Na conta' : digitado ? 'No código' : 'Na nuvem'}</h3>${l(r.dados)}<button class="btn alt" data-act="ficaNuvem">Ficar com este</button></div></div><div class="acts"><button class="btn blue" data-act="escolhaFecha">${digitado ? 'Cancelar' : 'Decidir depois'}</button></div>`, () => this.escolhaFecha()); $('.box').style.width = 'min(520px,100%)'; $('[data-act=escolhaFecha]').focus({ preventScroll: true });
  }
  escolhaFecha() { if (this.escolhaDe?.apelido) gente.larga(this.escolhaDe.codigo); this.escolhaDe = null; this.adiou = nuvem.conflito; this.closeModal(); }
  ficaNuvem() { this.escolhido(this.escolhaDe, true); } ficaDaqui() { this.escolhido(this.escolhaDe, false); }
  escolhido(r, nuv) { this.escolhaDe = null; const ses = this.g.ses, era = nuvem.d.codigo; this.closeModal(); if (r.codigo !== era && era && gente.d.apelido && !gente.d.senha) gente.solta(era);   // apelido sem senha não teria como ser aberto de novo
    if (nuv) nuvem.receber(r.codigo, r.rev, r.dados); else nuvem.manter(r); if (r.apelido) gente.assume(r); else gente.confere(); this.toasts([{ kind: 'info', t: r.apelido ? `Você entrou como @${r.apelido}` : nuv ? 'Progresso recuperado' : 'Ficou o progresso deste aparelho' }]); if (!ses) this.stack.length ? this.render() : this.home(); }
  help() { const f = (d, x) => `<svg viewBox="0 0 84 62"><path d="M14 24V8h56v16" fill="none" stroke="#fff" stroke-width="3"/>${x || ''}<path d="${d}" fill="none" stroke="#ffd21f" stroke-width="3.500" stroke-linecap="round"/><circle cx="42" cy="54" r="5" fill="#fff"/></svg>`; this.modal(`<h2>Como jogar</h2><div class="how"><div>${f('M42 48L60 15')}<p><strong>Arraste a bola até o gol</strong>A direção do arrasto é a direção do chute. Quanto mais longe, mais força e mais altura.</p></div><div>${f('M42 48C76 40 74 22 40 15')}<p><strong>Desenhe um arco para dar curva</strong>A bola segue o desenho. Traço limpo aumenta a precisão.</p></div><div>${f('M42 48V34', '<circle cx="61" cy="15" r="5" fill="none" stroke="#fff" stroke-width="2.500"/>')}<p><strong>Toque no gol para marcar um canto</strong>A mira trava ali e o arrasto passa a controlar só força e curva.</p></div><div><svg viewBox="0 0 84 62"><circle cx="42" cy="31" r="21" fill="#fff"/><circle cx="42" cy="42" r="6" fill="#e23b2e"/></svg><p><strong>Escolha onde bater na bola</strong>Embaixo ela sobe mais. Em cima, sai forte e rasante. De lado, ganha efeito.</p></div><div><svg viewBox="0 0 84 62"><path d="M14 24V8h56v16" fill="none" stroke="#fff" stroke-width="3"/><path d="M18 40c8 12 40 12 48 0M18 40l-2 9M18 40l9 1M66 40l2 9M66 40l-9 1" fill="none" stroke="#ffd21f" stroke-width="3.500" stroke-linecap="round"/></svg><p><strong>Arraste o campo para girar a câmera</strong>Para cima e para baixo muda a altura. Dois dedos, ou a roda do mouse, aproximam. A bola e o gol nunca saem da tela.</p></div><div><svg viewBox="0 0 84 62"><path d="M14 56V12h56v44" fill="none" stroke="#fff" stroke-width="3"/><circle cx="58" cy="24" r="8" fill="none" stroke="#e23b2e" stroke-width="4"/></svg><p><strong>Na defesa, toque onde quer voar</strong>Espere o chute e toque no círculo vermelho. Ou arrisque: marque um canto antes e o goleiro pula nele na hora do chute.</p></div></div><p class="kb">No teclado: 1 a 6 trocam o chute, W A S D movem o contato, as setas giram a câmera, C volta a câmera ao normal, R mostra o replay, Esc pausa.</p><button class="btn" data-act="closeModal">Entendi</button>`, () => this.closeModal()); $('.box').style.width = 'min(560px,100%)'; }

  // ───── modais ─────
  modal(html, back, side) { const m = $('#modal'); m.className = side ? 'side' : ''; m.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; this.mBack = back; $('button', m)?.focus({ preventScroll: true }); }
  modalAberto() { return !$('#modal').hidden; }
  closeModal() { if (this.vis && this.visVolta) { this.visVolta = false; this.visFim(); $('#modal').hidden = true; this.mBack = null; return this.render(); } if (this.vis) { this.visFim(); this.home(); } $('#modal').hidden = true; this.mBack = null; if (this.g.paused && !this.ajP) this.pauseMenu(); }
  // ajustes no meio do jogo: o jogo fica parado e voltar leva à pausa
  ajustesP() { $('#modal').hidden = true; this.mBack = null; this.ajP = true; $('#hud').hidden = true; this.setScreen(); $('#wallet').hidden = true; $('#panel button')?.focus({ preventScroll: true }); }
  ajFecha() { this.ajP = false; $('#panel').hidden = $('#wallet').hidden = true; this.panelOpen = false; $('#hud').hidden = false; this.hud(this.g); this.pauseMenu(); }
  pause() { const g = this.g; if (this.vd) { this.vdCancela(); if (this.vd || !g.rep) return; } if (!g.ses || g.phase === 'over' || this.busy) return; g.cancel(); g.paused = true; this.pauseMenu(); }
  pauseMenu() { const s = this.g.ses, st = store.s.set; this.modal(`<h2>Jogo pausado</h2><div class="acts"><button class="btn" data-act="resume">Continuar</button>${s.kind === 'amigo' || s.kind === 'dia' || s.lig || s.cr ? '' : '<button class="btn alt" data-act="restart">Recomeçar</button>'}<button class="btn alt" data-act="ajustesP">Ajustes</button><button class="btn alt" data-act="help">Como jogar</button><button class="btn alt" data-act="muteP">${st.mute ? 'Ligar o som' : 'Silenciar'}</button><button class="btn alt" data-act="quit">Sair para o menu</button></div>`, () => this.resume()); void s; }
  resume() { $('#modal').hidden = true; this.mBack = null; this.g.paused = false; } muteP() { const s = store.s.set; s.mute = !s.mute; setVol({ mute: s.mute }); store.save(); this.pauseMenu(); }
  restart() { this.resume(); this.wipe(() => { $('#splash').innerHTML = ''; this.hudOn(); this.g.restart(); }); } quit() { const c = this.g.ses?.cup != null; void c; this.resume(); this.wipe(() => { this.g.quit(); this.home(); }); }
  hudOn() { $('#hud').hidden = false; $('#modal').hidden = true; $('#wallet').hidden = true; }
  over(g, win) {
    const s = g.ses; if (s.kind === 'trave' || s.kind === 'sobre') turma.atualiza(); $('#hud').hidden = true; $('#splash').innerHTML = ''; $('#wallet').hidden = innerWidth < 700; this.wallet(); const gain = s.tr ? '' : `<div class="gain"><span><i class="coin"></i>+${fmt(s.coins)} moedas</span><span>+${fmt(store.s.xp - s.xp0)} de experiência</span></div>`; let h = '', next = '';
    if (s.kind === 'pen') { const a = s.so.me.filter(Boolean).length, b = s.so.op.filter(Boolean).length; h = `<h2>${win ? (s.cup === 3 ? 'Campeão da copa' : 'Vitória nos pênaltis') : 'Derrota nos pênaltis'}</h2><div class="res"><b>${a} a ${b}</b><span>contra ${s.team.name}</span></div>`; if (s.cup != null) { const c = (store.s.cup ||= { r: 0 }); if (win) { c.r = s.cup >= 3 ? 0 : s.cup + 1; if (s.cup < 3) next = `<button class="btn" data-act="nextCup">Jogar ${CUP[c.r].toLowerCase()}</button>`; } else c.r = 0; store.save(); if (!win) h += '<p>A copa recomeça nas oitavas.</p>'; } }
    if (s.lig) { h = s.copa ? this.copaFim(s, win) : this.tempFim(s, win); next = `<button class="btn" data-act="tempVolta">${s.copa ? (s.fimLig.fase || copa.t.r > 2 ? 'Ver o chaveamento' : 'Ver o grupo') : s.fimLig.fim ? 'Ver a classificação final' : 'Ver a tabela'}</button>`; }
    if (s.kind === 'serie') h = `<h2>${s.record ? 'Novo recorde' : 'Fim da série'}</h2><div class="res"><b>Fase ${s.stage}</b><span>${fmt(s.points)} pontos</span></div><p>${s.goals} ${s.goals === 1 ? 'gol' : 'gols'} em ${s.kicks} cobranças.</p>`;
    if (s.kind === 'jogada') h = this.jogFim(s); if (s.kind === 'gol') h = this.gkFim(s); if (s.kind === 'trave') [h, next] = this.trFim(s); if (s.kind === 'sobre') h = this.sbFim(s); if (s.lance) [h, next] = this.lcFim(s); if (s.kind === 'carr') [h, next] = this.crFim(s);
    if (s.kind === 'livre') h = `<h2>Cinco cobranças</h2><div class="res"><b>${s.goals} de 5</b><span>${fmt(s.points)} pontos</span></div>${s.best ? `<p>Melhor gol: ${SHOTS[s.best.type].name.toLowerCase()} a ${Math.round(s.best.kmh)} km/h.</p>` : ''}`;
    if (s.kind === 'desafio') { const i = CHALLENGES.indexOf(s.ch); h = `<h2>${win ? 'Desafio completo' : 'Não foi dessa vez'}</h2>${win ? stars(s.stars) : `<p>${s.ch.desc} Você fez ${s.got} de ${s.ch.need}.</p>`}`; h += this.premioFim(s); if (win && CHALLENGES[i + 1]) next = `<button class="btn" data-act="playCh" data-v="${i + 1}">Próximo: ${CHALLENGES[i + 1].name}</button>`; }
    if (s.kind === 'amigo') return setTimeout(() => { if (g.phase === 'over') this.amOver(g, gain); }, 900);
    if (s.kind === 'dia') return setTimeout(() => { if (g.phase === 'over') this.diaOver(g, gain); }, 900);
    const again = s.lig || s.kind === 'carr' ? '' : s.cup != null ? (win ? '' : '<button class="btn" data-act="nextCup">Tentar de novo</button>') : `<button class="btn ${next && s.kind !== 'trave' ? 'alt' : ''}" data-act="again">${s.kind === 'pen' ? 'Revanche' : 'Jogar de novo'}</button>`; setTimeout(() => { if (g.phase === 'over') this.modal(`${h}${gain}<div class="acts">${s.kind === 'trave' ? again + next : next + again}${this.vdBotao()}<button class="btn alt" data-act="quit">Voltar ao menu</button></div>`, () => this.quit(), true); }, s.fimLig?.campeao || s.campeao ? 5200 : 900);   // a festa aparece inteira antes do resultado
  }
  again() { this.wipe(() => { this.hudOn(); this.g.fresh = true; this.g.restart(); }); } nextCup() { this.sel.mode = 'copa'; this.playPen(); }

  // ───── HUD ─────
  hud(g) {
    const s = g.ses, e = store.s.equip; let h = ''; const nm = esc((e.name || 'Você').slice(0, 9)); const eu = g.time(), chip = eu.name ? `<img class="escp" alt="" src="${(this.escP = this.escK === (this.escK = JSON.stringify(g.meuEscudo())) ? this.escP : escudoURL({ ...g.meuEscudo(), est: 0 }, 72))}">` : `<i class="chip" style="background:${eu.a}"></i>`; if (!s) return;
    if (s.kind === 'pen') { const D = (a) => { const n = Math.max(5, s.so.me.length, s.so.op.length + (g.phase.startsWith('def') ? 1 : 0)), o = Math.max(0, n - 5); return `<span class="dots">${Array.from({ length: 5 }, (_, i) => { const v = a[i + o]; return `<i class="${v === true ? 'g' : v === false ? 'x' : ''}"></i>`; }).join('')}</span>`; }; h = `<div class="sb so op"><div>${chip}<span class="nm">${eu.name ? esc(eu.s) : nm}</span>${D(s.so.me)}</div><div class="n">${s.so.me.filter(Boolean).length}<i>x</i>${s.so.op.filter(Boolean).length}</div><div>${D(s.so.op)}${s.team.s}${s.team.esc ? `<img class="escp" alt="" src="${escudoImg(s.team, 72)}">` : `<i class="chip" style="background:${s.team.a}"></i>`}</div></div>`; }
    if (s.kind === 'trave') h = this.trPlacar(s); if (s.kind === 'gol') h = this.gkPlacar(s); if (s.kind === 'jogada') h = this.jogPlacar(s);
    if (s.kind === 'serie') h = `<div class="sb"><div class="n">Fase ${s.stage}</div><div><span class="dots">${[0, 1, 2].map((i) => `<i class="${i < s.lives ? 'g' : ''}"></i>`).join('')}</span></div><div>${fmt(s.points)}<small>pontos</small></div></div>`;
    if (s.kind === 'amigo' || s.kind === 'dia') { const D = (l) => `<span class="dots">${Array.from({ length: N }, (_, i) => `<i class="${l[i] === '1' ? 'g' : l[i] === '0' ? 'x' : ''}"></i>`).join('')}</span>`, d = s.am?.d; h = d ? `<div class="sb so op"><div>${chip}<span class="nm">${nm}</span>${D(s.eu)}</div><div class="n">${s.goals}<i>x</i>${gols(d.lances)}</div><div>${D(d.lances)}<span class="nm">${esc(d.nome.slice(0, 9))}</span>${s.rival ? `<img class="escp" alt="" src="${escudoImg(s.team, 72)}">` : `<i class="chip" style="background:${d.cor}"></i>`}</div></div>` : `<div class="sb so"><div>${chip}<span class="nm">${nm}</span>${D(s.eu)}</div><div class="n">${s.goals}<i>de</i>${N}</div><div>${fmt(s.points)}<small>pontos</small></div></div>`; }
    if (s.kind === 'livre') h = `<div class="sb"><div class="n">${s.goals}<i>de</i>${s.kicks}</div><div>${fmt(s.points)}<small>pontos</small></div><div><small>Faltam ${5 - s.kicks}</small></div></div>`;
    if (s.kind === 'treino') h = `<div class="sb"><div class="n">${s.goals}<i>de</i>${s.kicks}</div><div><small>gols</small></div>${s.targets ? `<div>${s.log.filter((k) => k.target).length}<small>${s.log.filter((k) => k.target).length === 1 ? 'alvo' : 'alvos'}</small></div>` : ''}</div>`;
    if (s.kind === 'desafio') h = `<div class="sb"><div class="n">${s.got}<i>de</i>${s.ch.need}</div><div class="task">${s.ch.desc}</div><div>${s.ch.tempo ? `<b id="relogio">${Math.max(0, Math.ceil(s.tempo))}</b><small>s</small>` : `<small>${s.left} ${s.left === 1 ? 'chute' : 'chutes'}</small>`}</div></div>`;
    if (s.kind === 'sobre') h = this.sbPlacar(s); if (s.lance) h = this.lcPlacar(s); if (s.kind === 'carr') h = this.crPlacar(s, g);
    $('#score').innerHTML = h; const w = s.windV || 0, def = g.phase.startsWith('def'), sd = s.kind === 'pen' && s.so.me.length >= 5 && s.so.op.length >= 5 && s.so.me.filter(Boolean).length === s.so.op.filter(Boolean).length;
    $('#chips').innerHTML = this.sbChips(s) + (sd ? '<span>Morte súbita</span>' : '') + (s.kind === 'carr' ? this.crChips(s, g) : def || s.kind === 'gol' ? this.gkChips(s, g) || `<span>${keeperById(e.keeper).name} no gol</span>` : `${g.fk ? `<span>${dec(g.dist)} m</span>` : ''}${s.keeperOn !== false ? `<span>${s.lance ? s.lance.gol : `${s.rival ? esc(s.am.d.nome) : keeperById(s.keeper).name}, ${LEVELS[s.level].name.toLowerCase()}`}</span>` : ''}${Math.abs(w) > 0.5 ? `<span><svg viewBox="0 0 24 24" style="transform:scaleX(${w > 0 ? 1 : -1})"><path d="M3 12h16m-6-6l6 6-6 6" fill="none" stroke="#ffd21f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>${dec(Math.abs(w))} m/s</span>` : ''}${g.wall.length && s.kind !== 'jogada' ? `<span>Barreira ${{ pula: 'pula', parada: 'no chão', sorteio: 'imprevisível' }[s.jump] || 'pula'}</span>` : ''}`);
    for (const b of $$('#shots button')) b.classList.toggle('usado', !!s.ch?.tipos && s.tipos.includes(b.dataset.v));
    this.footUI(); this.phase(g.phase);
  }
  phase(p) {
    const H = $('#hud'), aim = p === 'aim' && !this.g.ses?.demo && !(this.g.intro > 0); if (aim || p === 'defAim') $('#splash').innerHTML = ''; H.classList.toggle('busy', !aim); $('#rep').hidden = p !== 'replay'; $('#score').style.visibility = p === 'replay' ? 'hidden' : ''; $('#chips').style.visibility = p === 'replay' ? 'hidden' : ''; const s = this.g.ses; $('#bReplay').hidden = !(aim && this.g.last && !this.g.lastDef); $('#bEdit').hidden = !(aim && s?.cfg); if (!aim) $('#meter').hidden = true; this.camUI();
    if (aim) { this.camTip = !store.s.tutC && (store.s.tut || 0) >= 2; if (this.camTip) $('#tip').textContent = matchMedia('(pointer:coarse)').matches ? 'Arraste o campo para girar a câmera. Dois dedos aproximam.' : 'Arraste o campo para girar a câmera. A roda do mouse aproxima.'; else this.lock(this.g.lock); }
    const d = p === 'defAim' || p === 'defRun'; const hint = $('#hint'); this.hintOn = (aim && (store.s.tut || 0) < 2) || (d && (store.s.tutD || 0) < 4); hint.hidden = !this.hintOn; $('#tip').hidden = this.hintOn; if (d && p === 'defRun') store.s.tutD = (store.s.tutD || 0) + 1; this.crToque(p); this.hintDef = d; if (d) $('span', hint).textContent = 'Toque no círculo vermelho para defender'; else $('span', hint).textContent = s?.trave ? 'Arraste a bola até o travessão' : 'Arraste a bola até o gol'; this.jogFase(p);
  }
  tick(now) { // mão que ensina o gesto
    if (!this.hintOn || $('#hud').hidden) return; const g = this.g, h = $('#hint'), i = $('i', h), s = $('span', h); if (g.g) { h.style.opacity = 0; return; } h.style.opacity = 1;
    if (this.hintDef) { const p = g.proj({ x: 0, y: 1.2, z: 0 }); i.style.opacity = 0; s.style.left = g.w / 2 + 'px'; s.style.top = Math.min(g.h - 60, p.y + g.h * 0.2) + 'px'; return; }
    const a = g.proj(g.bp), b = g.proj({ x: 2.6, y: 1.5, z: 0 }), k = (now / 1900) % 1, e = k < 0.6 ? 1 - Math.pow(1 - k / 0.6, 2.5) : 1; i.style.left = lerp(a.x, b.x, e) + 'px'; i.style.top = lerp(a.y, b.y, e) + 'px'; i.style.opacity = k > 0.8 ? (1 - k) * 5 : 1; s.style.left = g.w / 2 + 'px'; s.style.top = (g.h < 480 ? a.y - g.h * 0.2 : a.y + Math.min(46, g.h * 0.07)) + 'px';
  }
  camUI() { $('#bCam').hidden = !(this.g.phase === 'aim' && this.g.view); if (this.camTip && this.g.view) { this.camTip = false; this.lock(this.g.lock); } }
  camBack() { this.g.resetView(); }
  foot() { const g = this.g; if (g.phase !== 'aim' || g.g || g.jgEscolhe) return; const v = g.pe === 'L' ? 'R' : 'L'; if (g.ses.pe) g.ses.pe = v; else { store.s.equip.foot = v; store.save(); } g.me.reset(g.bp, v, g.aimYaw()); if (g.view) g.seeKicker(); this.footUI(); sfx.click(); }
  hudBottom() { return $('#hud').hidden ? 0 : $('#tl').getBoundingClientRect().bottom; }
  footUI() { const L = this.g.pe === 'L', b = $('#foot'), t = L ? 'esquerdo' : 'direito'; b.className = L ? 'L' : 'R'; $('span', b).textContent = 'Pé ' + t; b.setAttribute('aria-label', `Batendo com o pé ${t}. Trocar de pé`); }
  shot(v, _b, quiet) { this.g.shot = v; $$('#shots button').forEach((b) => b.setAttribute('aria-checked', b.dataset.v === v)); $('#tip').textContent = this.dica(v); if (!quiet) sfx.click(); }
  drag(on) { $('#hud').classList.toggle('drag', on); if (!on) $('#meter').hidden = true; }
  lock(l) { $('#tip').textContent = l ? 'Canto marcado. O arrasto agora controla força e curva.' : this.dica(this.g.shot); }
  dica(v) { if (this.g?.ses?.lance) return this.lcDica(v); const c = this.g.ses?.ch; if (c?.cego) return 'Sem linha de mira. O dedo continua apontando para onde a bola vai.'; if (c && this.g.bal) return `A mira balança. Solte quando ela passar ${c.barra ? 'no travessão' : 'onde você quer'}.`; return !this.g.bal ? SHOTS[v].tip : SHOTS[v].ground ? 'A bola rasteira não chega ao travessão. Escolha outro chute.' : 'A mira sobe e desce. Solte quando ela passar no travessão.'; }
  meter(m) {
    const M = $('#meter'); if (!m) { M.hidden = true; return; } M.hidden = false; const h = innerWidth / innerHeight < 1.05, p = clamp(m.power) * 100, [a, b] = m.sweet; $('#mPow').style.cssText = h ? `width:${p}%;right:auto` : `height:${p}%`; $('#mSweet').style.cssText = h ? `left:${a * 100}%;width:${(b - a) * 100}%;right:auto` : `bottom:${a * 100}%;height:${(b - a) * 100}%`; $('#mPow').style.background = m.power > b ? 'var(--bad)' : m.power < a ? '#fff' : 'var(--can)';
    $('#mP').textContent = Math.round(p) + '%'; $('#mQ').textContent = Math.round(m.q * 100) + '%'; const c = Math.min(100, Math.round(Math.abs(m.spin) / 1.45 * 100)); $('#mC').textContent = c < 4 ? 'reta' : `${c}% ${m.spin > 0 ? 'dir.' : 'esq.'}`; $('#mW').textContent = m.why;
  }
  splash(t, sub, kind, r) { $('#splash').innerHTML = `<div class="sp ${kind}"><strong>${t}</strong><span>${sub}</span>${r ? `<em>${kind === 'good' ? r.parts.slice(0, 4).map(([n, v]) => `<b>${n} ${v}</b>`).join('') : ''}<b>${fmt(r.pts)} pontos${r.combo > 1 ? `, sequência x${dec(r.combo)}` : ''}</b></em>` : ''}</div>`; }
  toasts(list) { list.slice(0, 5).forEach((e, i) => setTimeout(() => { const d = document.createElement('div'), c = e.c ? `<span class="c"><i class="coin"></i>+${e.c}</span>` : ''; d.innerHTML = e.kind === 'level' ? `<strong>Nível ${e.l}</strong>${c}` : e.kind === 'ach' ? `<strong>${e.name}</strong><span>${e.desc}</span>${c}` : e.kind === 'mission' ? `<strong>${e.sem ? 'Missão da semana' : 'Missão cumprida'}</strong><span>${e.t}. Receba no menu.</span>` : `<strong>${e.t}</strong>${c}`; $('#toasts').append(d); e.kind === 'level' ? sfx.level() : e.kind !== 'info' && sfx.coin(2); setTimeout(() => d.remove(), 3600); }, i * 650)); this.wallet(); }
  // frase curta logo abaixo do placar
  narra(t, espera = 0, forte = false) {
    clearTimeout(this.nT); const n = $('#narra'); n.classList.remove('on'); if (!t || !store.s.set.narra) return;
    this.nT = setTimeout(() => { if ($('#hud').hidden || this.g.phase === 'replay') return; n.textContent = t; n.classList.toggle('forte', !!forte); n.style.top = this.hudBottom() + 8 + 'px'; n.classList.add('on'); this.nT = setTimeout(() => n.classList.remove('on'), forte ? 3400 : 2600); }, espera);
  }
  wipe(cb) { const w = $('#wipe'); if (this.busy) { this.busyQ = cb; return; } this.busy = true; w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); setTimeout(() => { cb(); const q = this.busyQ; this.busyQ = null; q?.(); }, 300); setTimeout(() => { w.classList.remove('go'); this.busy = false; const q = this.busyQ; this.busyQ = null; if (q) this.wipe(q); }, 700); }   // toque no fim da transição não se perde
  replay() { if (this.g.phase === 'aim' && this.g.last && !this.g.lastDef) this.g.startReplay(); }
  resized() { if ($('#ed')) this.edDraw(); const m = $('#map'); if (m) this.map(m); }

  // ───── ponto de contato ─────
  contactInit() {
    const c = $('#contact'); const set = (e) => { const r = c.getBoundingClientRect(); let x = ((e.clientX - r.left) / r.width * 2 - 1) / 0.72, y = -((e.clientY - r.top) / r.height * 2 - 1) / 0.72; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (l < 0.18) x = y = 0; this.contactSet(x, y); };
    c.addEventListener('pointerdown', (e) => { e.preventDefault(); c.setPointerCapture(e.pointerId); set(e); sfx.click(); }); c.addEventListener('pointermove', (e) => { if (e.buttons) set(e); }); c.addEventListener('dblclick', () => this.contactSet(0, 0)); this.contactSet(0, 0, true);
  }
  contactSet(x, y) { const p = { x, y }; if (this.g) this.g.contact = p; const i = $('#contact i'); i.style.left = 50 + x * 36 + '%'; i.style.top = 50 - y * 36 + '%'; $('#contact').setAttribute('aria-valuetext', Math.hypot(x, y) < 0.1 ? 'centro' : `${y > 0.2 ? 'em cima' : y < -0.2 ? 'embaixo' : ''} ${x > 0.2 ? 'à direita' : x < -0.2 ? 'à esquerda' : ''}`.trim()); }
  contactBall() { const c = $('#contact canvas'), g = c.getContext('2d'), im = new Image(), id = store.s.equip.ball; im.onload = () => { g.clearRect(0, 0, 152, 152); g.drawImage(im, 0, 0, 152, 152); }; im.src = ballThumb(id, 152); void ballCanvas; }

  // ───── teclado ─────
  key(e) {
    const g = this.g; if (!g) return; const typing = /INPUT/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range'; unlock();
    if (e.key === 'Escape') { e.preventDefault(); if (typing) document.activeElement.blur(); else if (!$('#modal').hidden) this.mBack?.(); else if (this.ajP) this.ajFecha(); else if (g.ses && !this.edSes) this.pause(); else if (this.stack.length) { sfx.back(); this.back(); } return; } if (typing) return;
    const play = g.ses && !this.edSes && !this.ajP && $('#modal').hidden, k = e.key.toLowerCase(); if (g.em && $('#modal').hidden && k === ' ') { e.preventDefault(); if (!e.repeat) this.emToca(); return; }
    if (play) {
      if (/^[1-6]$/.test(k) && g.phase === 'aim') this.shot(SHOT_IDS[+k - 1]); if (k === 'r') this.replay(); if (k === 'f') this.foot(); if (k === 'c') g.resetView(); if (k === 't' && !$('#bToca').hidden) g.crToca(); const A = { ArrowLeft: [-0.09, 0], ArrowRight: [0.09, 0], ArrowUp: [0, 0.07], ArrowDown: [0, -0.07], '+': [0, 0, 0.9], '=': [0, 0, 0.9], '-': [0, 0, 1.11] }[e.key]; if (A && g.phase === 'aim') { e.preventDefault(); g.turn(...A, ...(A.length < 3 ? [1] : []), 8); } if (k === ' ' || k === 'enter') { if (g.phase === 'replay' && !document.activeElement?.closest('#rep')) { e.preventDefault(); g.endReplay(); } else if (g.phase === 'result' && g.t > 0.5) { e.preventDefault(); g.after(true); } }
      const d = { w: [0, 0.2], s: [0, -0.2], a: [-0.2, 0], d: [0.2, 0] }[k]; if (d && g.phase === 'aim') { let x = g.contact.x + d[0], y = g.contact.y + d[1]; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.contactSet(Math.abs(x) < 0.05 ? 0 : x, Math.abs(y) < 0.05 ? 0 : y); } return;
    }
    const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!D || (document.activeElement?.type === 'range' && D[0])) return; e.preventDefault();
    const root = !$('#modal').hidden ? $('#modal') : !$('#panel').hidden ? $('#panel') : $('#menu'), all = $$('button:not(:disabled),input', root).filter((b) => b.offsetParent); const cur = all.includes(document.activeElement) ? document.activeElement : null; if (!cur) { all[root.id === 'panel' ? 1 : 0]?.focus(); return; }
    const c = cur.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2; let best = null, bd = 1e9; for (const b of all) { if (b === cur) continue; const r = b.getBoundingClientRect(), x = r.left + r.width / 2 - cx, y = r.top + r.height / 2 - cy, al = x * D[0] + y * D[1], gx = Math.max(0, r.left - c.right, c.left - r.right), gy = Math.max(0, r.top - c.bottom, c.top - r.bottom), cr = gx * Math.abs(D[1]) + gy * Math.abs(D[0]) + (Math.abs(x * D[1]) + Math.abs(y * D[0])) * 0.04; if (al < 6) continue; const s = al + cr * 2.2; if (s < bd) { bd = s; best = b; } } if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); sfx.tick(0.6); }
  }
}
Object.assign(UI.prototype, telaAmigo, telaDia, telaTravessao, telaGoleiro, telaJogadas, telaDesafios, telaTurma, telaConta, telaGente, telaConversa, telaEmba, telaVideo, telaTemporada, telaCopa, telaLances, telaEvolucao, telaCarreira);
