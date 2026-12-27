// Telas do modo carreira: começo, agenda, treino, tabela, jogador, trajetória, fim de temporada e o relógio da partida. Entram na interface por Object.assign em ui.js.
import { carreira, sessaoJogo, sessaoTreino, INV, ENTREV, COMP, LIGAS, FASES, PREMIOS, TIPO, PRESSA, VAGAS, ANO0, IDADE0, TITULAR, status, exige, exigeSel, salario } from './carreira.js';
import { EVO, estiloDe } from './evolucao.js';
import { DIVS, ABAS, SEL, clubePor, daDiv } from './clubes.js';
import { RODADAS } from './temporada.js';
import { store } from './store.js';
import { sfx } from './audio.js';
import { vibra } from './vibra.js';
import { escudoImg } from './temporada-tela.js';
import { est } from './copa-tela.js';
import { $, esc, fmt, dec, clamp } from './util.js';

const ABA = [['agenda', 'Agenda'], ['treino', 'Treino'], ['tabela', 'Tabela'], ['jogador', 'Jogador'], ['historia', 'Trajetória']];
export const grana = (n) => (n >= 1000 ? `R$ ${dec(n / 1000, n < 1e5 ? 1 : 0)} mi` : `R$ ${fmt(n)} mil`);
const n1 = (n) => dec(n / 10), nome = (id) => clubePor(id).name, img = (id, n = 52) => escudoImg(carreira.time(id), n), pl = (n, um, uns) => `${n} ${n === 1 ? um : uns}`, anos = (n) => pl(n, 'ano', 'anos').replace(' ', '&nbsp;');
const prova = (m) => (m.t === 'l' ? `${LIGAS[m.eu.div]}, rodada ${m.r + 1} de ${RODADAS}` : m.comp === 'mu' ? 'Final do Mundial de Clubes' : `${COMP[m.comp]}, ${FASES[m.fase].toLowerCase()}`);
const barra = (t, v, d, c = '') => `<div class="crb ${c}"><span>${t}</span><b>${d}</b><div class="bar"><i style="width:${clamp(v, 2, 100)}%"></i></div></div>`;
const META = { pos: (n) => (n === 1 ? 'Ser campeão da liga' : `Terminar a liga até o ${n}º lugar`), gol: (n) => `Fazer ${n} gols`, def: (n) => `Fazer ${n} defesas`, nota: (n) => `Nota média de ${n1(n)}`, copa: (n) => (n === 3 ? 'Ganhar a copa' : 'Chegar à final da copa') };
const metaVal = ([t], v) => (t === 'pos' ? (v ? `${v}º` : '–') : t === 'nota' ? (v ? n1(v) : '–') : t === 'copa' ? ['Quartas', 'Semifinal', 'Final', 'Campeão'][v] : v);
const titulo = (k) => COMP[k] && k !== 'lg' ? COMP[k] : PREMIOS[k] || 'Liga';
const NACS = () => daDiv(SEL).sort((a, b) => (b.id === 'bra') - (a.id === 'bra') || a.name.localeCompare(b.name, 'pt-BR'));

export const telaCarreira = {
  carrScreen() {
    const c = carreira.c; this.g.vestir(c ? { q: c.q, eu: carreira.time(c.clube) } : null); this.g.menu('stadium'); if (!c) return this.crFicha ? this.crResumo(this.crFicha) : this.crComeco(); if (c.res) return this.crBalanco(c);
    const T = (this.crAba ||= 'agenda'), corpo = { agenda: () => this.crAgenda(c), treino: () => this.crTreinoTela(c), tabela: () => this.crTabela(c), jogador: () => this.crJogador(c), historia: () => this.crHistoria(c) }[T](), aberto = c.jogo?.r;
    const tabs = `<div class="tabs" role="tablist">${ABA.map(([v, t]) => `<button role="tab" data-act="crTab" data-v="${v}" aria-selected="${v === T}">${t}${v === 'treino' && !c.tr && !aberto ? '<i class="pt"></i>' : ''}</button>`).join('')}</div>`;
    const foot = T === 'treino' ? (c.tr || aberto ? `<button class="btn" data-act="crTab" data-v="agenda">Ir para o jogo</button>${carreira.podeTreinar(c) ? '<button class="btn alt" data-act="crTreinar">Repetir o treino</button>' : ''}` : '<button class="btn" data-act="crTreinar">Treinar</button><button class="btn alt" data-act="crLeve">Treino leve</button>') : T === 'agenda' ? `<button class="btn" data-act="crJoga">${aberto ? 'Continuar' : 'Jogar'}</button><button class="btn alt" data-act="crSimula">Simular</button>` : '';
    this.panel('Modo carreira', corpo, { tabs, full: true, foot });
  },
  crTab(v) { this.crAba = v; this.carrScreen(); $('.pb').scrollTop = 0; },

  // ───── começo ─────
  crComeco() {
    const S = (this.crN ||= { q: 'b', nac: 'bra', clube: [0, 1].includes(clubePor(store.s.equip.clube)?.div) ? store.s.equip.clube : 'for' }), d = (this.crD ??= clubePor(S.clube).div), x = clubePor(S.clube), ant = store.s.carr?.ant || [], banco = S.q === 'b' && 52 + (62 - exige(x.f)) * 2.4 < TITULAR;
    this.panel('Modo carreira', `<p style="margin:0">Você tem ${IDADE0} anos e acaba de virar profissional. Jogue os lances que passam por você, treine, ganhe a confiança do técnico, troque de clube e chegue à seleção.</p>
      <div><h3>Posição</h3>${this.seg('crQ', S.q, [['b', 'Atacante'], ['g', 'Goleiro']])}<p class="sub" style="margin:8px 0 0">${S.q === 'b' ? 'Finaliza com a bola rolando, bate falta e pênalti.' : 'Defende chute de fora, cara a cara, falta e pênalti.'}</p></div>
      <div><h3>Nome na camisa</h3><input type="text" id="crNome" maxlength="12" value="${esc(store.s.equip.name || '')}" placeholder="Seu nome" autocomplete="off" aria-label="Nome na camisa"><p class="sub" style="margin:8px 0 0">O rosto é o do vestiário. Dá para mudar quando quiser.</p></div>
      <div><h3>Seleção</h3><div class="crn">${NACS().map((n) => `<button data-act="crNac" data-v="${n.id}" aria-pressed="${n.id === S.nac}" aria-label="${n.name}"><img src="${img(n.id)}" alt=""><span>${n.s}</span></button>`).join('')}</div><p class="sub" style="margin:8px 0 0">${nome(S.nac)} chama quem tem geral ${exigeSel(clubePor(S.nac).f)} ou mais.</p></div>
      <div><h3>Primeiro clube</h3>${this.seg('crDiv', d, ABAS.filter(([v]) => v !== SEL).map(([v]) => [v, LIGAS[v]]))}<div class="teams g" style="margin-top:8px">${daDiv(d).sort((a, b) => a.f - b.f).map((t) => `<button data-act="crClube" data-v="${t.id}" aria-pressed="${t.id === S.clube}"><img src="${escudoImg(t)}" alt=""><span>${t.name}</span></button>`).join('')}</div><p class="sub" style="margin:8px 0 0">${banco ? `No ${x.name} a concorrência é grande: você começa no banco.` : S.q === 'b' ? `No ${x.name} você começa como titular.` : `No ${x.name} o técnico ${exige(x.f) > 70 ? 'ainda desconfia de você' : 'aposta em você'}.`}</p></div>
      ${ant.length ? `<div><h3>Carreiras encerradas</h3>${ant.map((r) => this.crLinhaAnt(r)).join('')}</div>` : ''}`, { full: true, foot: `<button class="btn" data-act="crCria">Assinar com ${this.artigo(x)}</button>` });
    $('#crNome').oninput = (e) => { store.s.equip.name = e.target.value.slice(0, 12); store.save(); };
  },
  artigo: (x) => x.name,
  crLinhaAnt: (r) => `<div class="cra"><img src="${img(r.cl[r.cl.length - 1] || r.nac)}" alt=""><div><b>${esc(r.nome)}</b><span>${r.de} a ${r.ate}, geral máximo ${r.m}</span></div><div><b>${r.g}</b><span>${r.q === 'b' ? 'gols' : 'defesas'}</span></div><div><b>${r.t}</b><span>${r.t === 1 ? 'título' : 'títulos'}</span></div></div>`,
  crMexe(o) { Object.assign(this.crN, o); const y = $('.pb').scrollTop; this.crComeco(); $('.pb').scrollTop = y; },
  crQ(v) { this.crMexe({ q: v }); }, crNac(v) { this.crMexe({ nac: v }); }, crClube(v) { this.crMexe({ clube: v }); }, crDiv(v) { this.crD = +v; this.crMexe({}); },
  crCria() { carreira.cria(this.crN); this.g.dress(); sfx.level(); this.crAba = 'agenda'; this.crD = null; this.crNt = null; this.carrScreen(); $('.pb').scrollTop = 0; },

  // ───── agenda ─────
  crAgenda(c) {
    const m = carreira.partida(c), lado = (x) => `<div><img src="${escudoImg(carreira.time(x.id), 132)}" alt=""><b>${x.name}</b></div>`, J = c.jogo?.r ? carreira.abre(c) : null, banco = c.q === 'b' && c.conf < TITULAR && m.t !== 's';
    const ult = [...c.meus.keys()].filter((i) => c.meus[i]).pop(), U = ult != null && c.meus[ult], mu = U && carreira.partida(c, ult), S = VAGAS.map((v, i) => { const x = c.meus[i]; return i < c.i ? (x ? `<i class="${x[0] > x[1] || x[2] === 1 ? 'g' : x[0] < x[1] || x[2] === 2 ? 'x' : 'e'}">${x[0] > x[1] || x[2] === 1 ? 'V' : x[0] < x[1] || x[2] === 2 ? 'D' : 'E'}</i>` : '') : i === c.i ? '<i class="h"></i>' : v === 'l' ? '<i></i>' : ''; }).join('');
    return `<div class="jogo"><p>${prova(m)}</p><div class="vs">${lado(m.casa ? m.eu : m.c)}<i>x</i>${lado(m.casa ? m.c : m.eu)}</div><p>${m.final || m.t === 's' ? 'Campo neutro' : m.casa ? 'Em casa' : 'Fora de casa'}${m.sabe ? `, ${est(m.env.stadium)}` : ''}. ${J ? '' : banco ? 'Você começa no banco.' : 'Você é titular.'}</p>${J ? `<p><strong>Parou em ${J.a} a ${J.b}.</strong> Continua daí.</p>` : ''}</div>
      ${this.crNt ? `<p class="crv" role="status">${this.crNt}</p>` : ''}${c.ent != null && !J ? `<div class="cre"><h3>${ENTREV[c.ent].q}</h3>${ENTREV[c.ent].r.map((r, i) => `<button data-act="crFala" data-v="${i}"><span>${r[0]}</span><small>${[r[1] && `Técnico ${r[1] > 0 ? '+' : ''}${r[1]}`, r[2] && `Fama ${r[2] > 0 ? '+' : ''}${r[2]}`].filter(Boolean).join(', ')}</small></button>`).join('')}</div>` : ''}
      <div>${barra('Confiança do técnico', c.conf, status(c))}${barra('Fama', c.fama, c.fama < 20 ? 'Promessa' : c.fama < 45 ? 'Conhecido' : c.fama < 70 ? 'Astro' : 'Estrela mundial', 'fa')}${banco ? `<p class="sub" style="margin:6px 0 0">Com boas atuações você vira titular. Falta ${TITULAR - c.conf} de confiança.</p>` : ''}</div>
      <div><h3>Metas do técnico em ${c.ano}</h3><div class="crm">${c.obj.map((o) => { const [v, ok] = carreira.meta(c, o); return `<div class="${ok ? 'ok' : ''}"><span>${META[o[0]](o[1])}</span><b>${metaVal(o, v)}</b></div>`; }).join('')}</div></div>
      <div><h3>Temporada</h3><div class="crs">${S}</div>${U ? `<p class="sub" style="margin:8px 0 0">Último jogo: ${mu.eu.name} ${U[0]} x ${U[1]} ${mu.c.name}. Sua nota foi ${n1(U[3])}.</p>` : ''}</div>`;
  },
  crFala(v) { const r = carreira.responde(+v); if (!r) return; sfx.click(); this.crNt = `Você disse: “${r[0]}”`; this.carrScreen(); },
  crJoga() { this.crNt = null; this.play(sessaoJogo()); },
  crSimula() {
    const c = carreira.c; this.crNt = null; if (c.jogo?.r) return this.crSimulaSim();
    this.modal('<h2>Simular a partida?</h2><p>Seus atributos decidem os lances. Em campo você costuma render mais.</p><div class="acts"><button class="btn" data-act="crSimulaSim">Simular</button><button class="btn alt" data-act="closeModal">Voltar</button></div>', () => this.closeModal());
  },
  crSimulaSim() { const J = carreira.simula(carreira.abre()), f = carreira.conclui(J); this.closeModal(); store.add(Math.round(f.moedas / 2), 0); store.save(); this.wallet(); f.win ? sfx.cheer(0.8) : sfx.whistle(1); this.modal(`${this.crFimCorpo(J, f)}<div class="acts"><button class="btn" data-act="crSegue">${f.fim ? 'Ver o balanço da temporada' : 'Continuar'}</button>${this.crBotaoR()}</div>`, () => this.crSegue()); },
  crSegue() { this.closeModal(); this.crAba = 'agenda'; this.carrScreen(); $('.pb').scrollTop = 0; },

  // ───── treino ─────
  crTreinoTela(c) {
    const v = carreira.valores(c), E = EVO[c.q].at, ab = c.jogo?.r, r = this.crTr;
    return `${r && c.tr ? `<div class="crg ${carreira.NOTAS[r.ok]}"><b>${carreira.NOTAS[r.ok]}</b><div><strong>${E[c.foco].nome}${r.para > r.de ? ` de ${r.de} para ${r.para}` : ''}</strong><span>${r.para > r.de ? 'Subiu nesta semana.' : 'Avançou um pouco. O número sobe quando a barra enche.'}</span></div></div>` : `<p style="margin:0">${ab ? 'Termine a partida que ficou no meio antes de treinar.' : c.tr ? `O treino desta semana já foi${c.tn ? `, com nota ${carreira.NOTAS[c.tn[0]]}` : ''}. Depois do próximo jogo tem outro.` : 'Um treino por semana. Em campo são três bolas: quanto mais você acertar, mais o atributo sobe. O treino leve vale nota C.'}</p>`}${c.tr && carreira.podeTreinar(c) ? '<p class="sub" style="margin:0">Dá para repetir antes do jogo. Vale a melhor nota.</p>' : ''}
      <div class="crt">${E.map((a, i) => `<button data-act="crFoco" data-v="${i}" aria-pressed="${i === c.foco}" ${c.tr ? 'disabled' : ''}><span>${a.nome}</span><b>${v[i]}</b><div class="bar"><i style="width:${v[i] >= 99 ? 100 : (c.at[i] % 10) * 10}%"></i></div><small>${a.faz}</small></button>`).join('')}</div>`;
  },
  crFoco(v) { const c = carreira.c; if (c.tr) return; c.foco = +v; store.save(); sfx.tick(0.8); this.carrScreen(); $(`[data-act=crFoco][data-v="${v}"]`)?.focus({ preventScroll: true }); },
  crTreinar() { this.g.ses?.tr ? this.again() : this.play(sessaoTreino()); },
  crLeve() { this.crTr = carreira.treina(1); sfx.level(); this.carrScreen(); $('.pb').scrollTop = 0; },

  // ───── tabela ─────
  crTabela(c) {
    const T = carreira.tabela(c), m = c.meus, linhas = (idx) => idx.filter((i) => i <= c.i && (i < c.i ? m[i] : true)).map((i) => { const p = carreira.partida(c, i), x = m[i]; return `<div class="eu"><span>${p.eu.name}</span><img src="${img(p.eu.id)}" alt=""><b>${x ? `${x[0]} x ${x[1]}` : 'x'}</b><img src="${img(p.c.id)}" alt=""><span>${p.c.name}</span></div><p class="crp">${FASES[p.fase]}${x?.[2] ? `, ${x[2] === 1 ? 'vitória' : 'derrota'} nos pênaltis` : ''}</p>`; }).join('');
    const I = (t) => VAGAS.map((x, i) => (x === t ? i : -1)).filter((i) => i >= 0), copa = linhas(I('c')), n = carreira.naCopa(c), jogou = I('c').filter((i) => i < c.i).length, tor = carreira.torneio(c), g = carreira.geral(c), ex = exigeSel(clubePor(c.nac).f), prox = c.ano + (c.ano % 2 ? 1 : 2), r = carreira.feitas(c);
    return `<div><h3>${LIGAS[clubePor(c.clube).div]}</h3>${this.tempTabela(T, { div: 1 }).replaceAll('sobe', '')}</div>${r ? `<div><h3>Rodada ${r}</h3><div class="jgs">${carreira.rodada(r - 1, c).map((j) => { const [a, b] = [j.a, j.b].map((i) => carreira.clubeDe(c, i)); return `<div class="${j.a && j.b ? '' : 'eu'}"><span>${a.name}</span><img src="${img(a.id)}" alt=""><b>${j.g[0]} x ${j.g[1]}</b><img src="${img(b.id)}" alt=""><span>${b.name}</span></div>`; }).join('')}</div></div>` : ''}
      <div><h3>${COMP[c.comp]}</h3>${copa ? `<div class="jgs">${copa}</div>` : ''}<p class="sub" style="margin:8px 0 0">${!jogou && !copa ? 'Começa depois da terceira rodada da liga.' : n === 3 ? 'Campeão!' : jogou > (n || 0) ? 'Fim da linha neste ano.' : ''}${!clubePor(c.clube).div || c.comp === 'li' ? '' : ' Os quatro primeiros da Série A jogam a Libertadores no ano seguinte.'}</p></div>
      <div><h3>${nome(c.nac)}</h3><p class="sub" style="margin:0">${c.conv ? `Você foi convocado para a ${COMP[tor]}.` : c.conv === 0 ? `Você ficou fora da ${COMP[tor]} deste ano.` : `${tor ? `A ${COMP[tor]} é no fim deste ano.` : `O próximo torneio é em ${prox}.`} ${g >= ex ? `Com geral ${g}, você está na lista.` : `Para ser chamado falta chegar ao geral ${ex}. O seu é ${g}.`}`}</p>${c.conv ? `<div class="jgs" style="margin-top:8px">${linhas(I('s'))}</div>` : ''}</div>`;
  },

  // ───── jogador ─────
  crJogador(c) {
    const v = carreira.valores(c), N = carreira.numeros(c), E = EVO[c.q].at;
    return `<div class="evh">${this.evCarta(c.q, v, store.s.equip.name)}<div class="evp crj"><div><span>Idade</span><b>${c.id} anos</b></div><div><span>Clube</span><b>${nome(c.clube)}</b></div><div><span>Contrato</span><b>até ${c.ano + c.cont - 1}</b></div><div><span>Salário</span><b>${grana(c.sal)}/semana</b></div><div><span>Guardado</span><b>${grana(c.din)}</b></div></div></div>
      <div><h3>Em ${c.ano}</h3><div class="big q4">${[[N.j, N.j === 1 ? 'jogo' : 'jogos'], [N.g, c.q === 'b' ? 'gols' : 'defesas'], c.q === 'b' ? [N.a, 'passes para gol'] : [N.zero, 'sem sofrer gol'], [N.n ? n1(N.n) : '–', 'nota média']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div></div>
      <div><h3>Atributos</h3><div class="crt fixo">${E.map((a, i) => `<div><span>${a.nome}${estiloDe(v[i]) ? ` <mark>${a.estilo}${estiloDe(v[i]) === 2 ? '+' : ''}</mark>` : ''}</span><b>${v[i]}</b><div class="bar"><i style="width:${(v[i] - 60) / 39 * 100}%"></i></div></div>`).join('')}</div></div>
      <div><h3>Investir em você</h3><p class="sub">Vale até o fim da temporada.</p><div class="cri">${Object.entries(INV).filter(([, x]) => c.id >= (x.de || 0)).map(([k, x]) => { const tem = c.inv.includes(k), p = carreira.preco(k); return `<div class="${tem ? 'ok' : ''}"><b>${x.nome}</b><span>${typeof x.faz === 'string' ? x.faz : x.faz[c.q]}</span>${tem ? '<em>Contratado</em>' : `<button data-act="crCompra" data-v="${k}" ${c.din < p ? 'disabled' : ''}>${grana(p)}</button>`}</div>`; }).join('')}</div></div>`;
  },
  crCompra(v) { if (!carreira.compra(v)) return; sfx.coin(4); vibra.faz('toque'); this.carrScreen(); },

  // ───── trajetória ─────
  crTacas(c) { const T = Object.entries(c.tit).filter(([, n]) => n); return T.length ? `<div class="crq">${T.map(([k, n]) => `<div class="${PREMIOS[k] ? 'pr' : ''}"><b>${n}</b><span>${titulo(k)}</span></div>`).join('')}</div>` : '<p class="sub" style="margin:0">A estante ainda está vazia.</p>'; },
  crAnos(c) { return `<table class="tab crh"><thead><tr><th>Ano</th><th>Clube</th><th>J</th><th>${c.q === 'b' ? 'G' : 'D'}</th><th>Nota</th><th>Geral</th></tr></thead><tbody>${[...c.hist].reverse().map((h) => `<tr><td>${h.a}</td><td><img src="${img(h.c)}" alt=""><span>${nome(h.c)}</span></td><td>${h.j}</td><td>${h.g}</td><td>${h.n ? n1(h.n) : '–'}</td><td>${h.o}</td></tr>${h.t.length ? `<tr class="t"><td></td><td colspan="5">${h.t.map(titulo).join(', ')}</td></tr>` : ''}`).join('')}</tbody></table>`; },
  crHistoria(c) {
    const T = carreira.totais(c); return `<div class="big q4">${[[T.j, 'jogos'], [T.g, c.q === 'b' ? 'gols' : 'defesas'], [T.t, T.t === 1 ? 'título' : 'títulos'], [c.max, 'maior geral']].map(([a, b]) => `<div><b>${fmt(a)}</b><span>${b}</span></div>`).join('')}</div>
      <div><h3>Estante</h3>${this.crTacas(c)}</div>${c.hist.length ? `<div><h3>Ano a ano</h3>${this.crAnos(c)}</div>` : '<p class="sub" style="margin:0">Cada temporada terminada entra nesta página.</p>'}${(c.ant || []).length ? `<div><h3>Carreiras encerradas</h3>${c.ant.map((r) => this.crLinhaAnt(r)).join('')}</div>` : ''}
      <button class="btn alt" data-act="crFimC">Encerrar esta carreira</button>`;
  },
  crFimC() { const c = carreira.c, n = carreira.totais(c).j; this.modal(`<h2>Encerrar a carreira?</h2><p>${n ? 'O resumo fica guardado e você pode começar outra do zero.' : 'Você ainda não jogou, então nada fica guardado.'} Não dá para voltar atrás.</p><div class="acts"><button class="btn" data-act="closeModal">Continuar jogando</button><button class="btn alt" data-act="crPara">Encerrar</button></div>`, () => this.closeModal()); },
  crPara() { const c = carreira.c, n = carreira.totais(c).j, foto = { c: JSON.parse(JSON.stringify(c)) }; if (n) { foto.r = carreira.para(store.s.equip.name); this.crFicha = foto; sfx.canto(0.3); } else carreira.larga(); this.crNt = this.crTr = null; this.closeModal(); this.carrScreen(); $('.pb').scrollTop = 0; },
  crResumo({ r, c }) {
    const n = r.b * 4 + r.t * 1.2 + (r.m - 70) * 0.25, F = n > 45 ? 'Um dos maiores de todos os tempos' : n > 24 ? 'Lenda do futebol' : n > 10 ? 'Craque de uma geração' : r.j > 60 ? 'Uma carreira de respeito' : 'Uma história curta';
    this.panel('Fim de carreira', `<div class="jogo fim"><img src="${img(r.cl[r.cl.length - 1], 200)}" alt=""><h3>${esc(r.nome)}</h3><p>${F}. ${r.de} a ${r.ate}, ${r.cl.map(nome).join(', ')}.</p></div><div class="big q4">${[[r.j, r.j === 1 ? 'jogo' : 'jogos'], [r.g, r.q === 'b' ? 'gols' : 'defesas'], [r.t, r.t === 1 ? 'título' : 'títulos'], [r.m, 'maior geral']].map(([a, b]) => `<div><b>${fmt(a)}</b><span>${b}</span></div>`).join('')}</div><div><h3>Estante</h3>${this.crTacas(c)}</div>${c.hist.length ? `<div><h3>Ano a ano</h3>${this.crAnos(c)}</div>` : ''}`, { full: true, foot: '<button class="btn" data-act="crOutra">Começar outra carreira</button>' });
  },
  crOutra() { this.crFicha = null; this.carrScreen(); $('.pb').scrollTop = 0; },

  // ───── fim da temporada e mercado ─────
  crBalanco(c) {
    const R = c.res, H = c.hist[c.hist.length - 1], g = [...R.t, ...R.p], so = carreira.obrigado(c), o = c.of[(this.crO = Math.min(this.crO ?? 0, c.of.length - 1))];
    this.panel(`Temporada ${c.ano}`, `<div class="jogo fim"><img src="${img(c.clube, 200)}" alt=""><h3>${R.t.length ? (R.t.length > 1 ? `${R.t.length} títulos no ano` : `Campeão: ${R.t[0] === 'lg' ? LIGAS[clubePor(c.clube).div] : COMP[R.t[0]]}`) : `${R.pos}º lugar na liga`}</h3>${g.length ? `<p>${g.map((k) => (k === 'lg' ? LIGAS[clubePor(c.clube).div] : titulo(k))).join(', ')}</p>` : ''}</div>
      <div class="big q4">${[[H.j, 'jogos'], [H.g, c.q === 'b' ? 'gols' : 'defesas'], [H.n ? n1(H.n) : '–', 'nota média'], [H.o, 'geral']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>
      <div><h3>Metas do técnico</h3><div class="crm">${c.obj.map((x, i) => `<div class="${R.o[i] ? 'ok' : 'nao'}"><span>${META[x[0]](x[1])}</span><b>${R.o[i] ? 'Cumprida' : 'Não deu'}</b></div>`).join('')}</div></div>
      ${so ? `<p style="margin:0">Aos ${c.id} anos, chegou a hora de pendurar as chuteiras.</p>` : `<div><h3>${c.cont > 0 && c.of[0]?.t ? 'Seu contrato e as propostas' : 'Propostas'}</h3><p class="sub">${c.of[0]?.t ? 'Escolha onde jogar na próxima temporada.' : `${nome(c.clube)} não conta mais com você. Escolha seu próximo clube.`}</p><div class="teams crof">${c.of.map((x, i) => `<button data-act="crEsc" data-v="${i}" aria-pressed="${i === this.crO}"><img src="${img(x.c, 88)}" alt=""><span>${nome(x.c)}<small>${x.t === 1 ? 'Continuar' : x.t === 2 ? 'Renovar' : LIGAS[clubePor(x.c).div]}, ${grana(x.s)} por semana, ${anos(x.n)}</small></span><em>${x.t ? status(c) : this.crVaga(c, x)}</em></button>`).join('')}</div></div>`}
      ${carreira.podeParar(c) && !so ? `<button class="btn alt" data-act="crFimC">Pendurar as chuteiras</button>` : ''}`, { full: true, foot: so ? '<button class="btn" data-act="crPara">Encerrar a carreira</button>' : `<button class="btn" data-act="crAssina">${o.t === 1 ? 'Ficar no' : o.t ? 'Renovar com' : 'Assinar com'} ${nome(o.c)}</button>` });
  },
  crVaga(c, x) { const f = Math.max(carreira.chegada(c, clubePor(x.c).f), Math.min(55, c.fama)); return c.q === 'b' && f < TITULAR ? 'Reserva' : f < 62 ? 'Titular' : 'Peça-chave'; },
  crEsc(v) { this.crO = +v; const y = $('.pb').scrollTop; this.carrScreen(); $('.pb').scrollTop = y; },
  crAssina() { const era = carreira.c.clube; carreira.assina(this.crO); const c = carreira.c; this.crO = 0; this.crTr = null; this.crAba = 'agenda'; this.crNt = c.clube !== era ? `Apresentado no ${nome(c.clube)}. Contrato até ${c.ano + c.cont - 1}.` : `Começa a temporada ${c.ano}. Você tem ${c.id} anos.`; if (c.clube !== era) sfx.level(); this.carrScreen(); $('.pb').scrollTop = 0; },

  // ───── em campo ─────
  crPlacar(s, g) {
    if (s.tr) return `<div class="sb"><div class="n">${s.tr.ok}<i>de</i>3</div><div class="task">${EVO[s.q].at[carreira.c.foco].nome}</div><div><span class="dots">${[0, 1, 2].map((i) => `<i class="${s.tr.l[i] === '1' ? 'g' : s.tr.l[i] === '0' ? 'x' : ''}"></i>`).join('')}</span></div></div>`;
    const J = s.cr; return `<div class="sb so op cr"><div><img class="escp" alt="" src="${escudoImg(s.eu, 72)}">${s.eu.s}</div><div class="n">${J.a}<i>x</i>${J.b}</div><div>${s.team.s}<img class="escp" alt="" src="${escudoImg(s.team, 72)}"></div></div>`;
  },
  crChips(s, g) { const L = s.lan; if (!L) return ''; return `${s.tr ? '' : `<span>${L.dec ? 'Pênalti decisivo' : `${L.m} min`}</span>`}<span>${L.dec ? 'Quem acertar, vence' : `${TIPO[L.tipo]}${L.tipo === 'penalti' ? '' : `, ${dec(g.dist, 0)} m`}`}</span>${s.q === 'b' && PRESSA[L.tipo] ? `<span class="rel"><b id="relogio">${Math.ceil(s.tempo || 0)}</b> s</span>` : ''}`; },
  crToque(p) { const s = this.g.ses, b = $('#bToca'), on = p === 'aim' && s?.kind === 'carr' && !s.tr && s.q === 'b' && !!PRESSA[s.lan?.tipo]; b.hidden = !on; if (on) b.innerHTML = `Tocar<small>${Math.round(carreira.passe(s.cr.c, s.cr.m) * 100)}% de virar gol</small>`; $('#cr').hidden = !(p === 'sim' && this.g.entre); $('#hud').classList.toggle('entre', !$('#cr').hidden); },
  crToca() { this.g.crToca(); },
  crLinha(e, s) {
    const J = s.cr, eu = J.q === 'b', o = { cara: 'cara a cara', longe: 'de fora da área', falta: 'de falta', penalti: 'de pênalti' }[e.tipo];
    if (e.t === 'entra') return ['Você entra em campo', '']; if (e.t === 'eles') return [`Gol: ${s.team.name}`, 'x']; if (e.t === 'nos') return [e.p ? `Gol: ${s.eu.name}, passe seu` : `Gol: ${s.eu.name}`, 'g'];
    if (e.dec) return [J.pen === 1 ? 'Vitória nos pênaltis' : 'Derrota nos pênaltis', J.pen === 1 ? 'g' : 'x']; if (eu) return { g: [`Gol seu, ${o}`, 'g'], a: ['Gol! Seu passe deixou o companheiro livre', 'g'], p: ['Seu passe foi cortado', ''], d: [`O goleiro pegou, ${o}`, ''], f: [`Chute seu para fora, ${o}`, ''] }[e.r];
    return { g: [`Gol: ${s.team.name}, ${o}`, 'x'], d: [`Defesa sua, ${o}`, 'd'], f: [`Chute deles para fora, ${o}`, ''] }[e.r];
  },
  crAbre(g) {
    const s = g.ses, J = s.cr, u = J.log[J.log.length - 1]; this.crR = { min: u ? Math.min(90, u.m) : 0, esp: u ? 0.7 : 0.9, v: 1 }; $('#cr').innerHTML = `<p>${prova(J.m)}</p><div class="vs"><div><img src="${escudoImg(s.eu, 132)}" alt=""><b>${s.eu.name}</b></div><strong id="crP"></strong><div><img src="${escudoImg(s.team, 132)}" alt=""><b>${s.team.name}</b></div></div><div class="crc"><b id="crM"></b><div class="bar"><i></i></div></div><ol></ol><small>Toque para acelerar</small>`; this.crPinta(); this.crToque('sim');
  },
  crPinta(vez) { const s = this.g.ses, J = s.cr, R = this.crR; $('#crP').textContent = `${J.a} x ${J.b}`; $('#cr ol').innerHTML = `${vez ? `<li class="vez">${vez}</li>` : ''}${J.log.slice(vez ? -3 : -4).reverse().map((e) => { const [t, c] = this.crLinha(e, s); return `<li class="${c}"><b>${e.dec ? '' : `${e.m}'`}</b>${t}</li>`; }).join('')}`; this.crMin(R); },
  crMin(R) { $('#crM').textContent = R.fim ? 'Fim' : R.dec ? 'Pênaltis' : `${Math.floor(R.min)}'`; $('#cr .bar i').style.width = R.min / 0.9 + '%'; },
  crRapido() { if (this.crR) { this.crR.v = 5; } },
  // anda o relógio até o próximo acontecimento
  crTick(dt) {
    const g = this.g, s = g.ses, R = this.crR, J = s?.cr; if (!J || !R || R.foi) return; dt *= R.v; if ((R.esp -= dt) > 0) return; const e = carreira.vez(J), lim = e ? Math.min(90, e.m) : 90; if (R.min < lim) { R.min = Math.min(lim, R.min + dt * 13); return this.crMin(R); }
    if (!e) { if (!R.fim) { R.fim = true; R.esp = 1; sfx.whistle(3); return this.crMin(R); } R.foi = true; $('#cr').hidden = true; return g.end(); }
    if (e.t === 'meu') { if (!R.vez) { R.vez = true; R.dec = e.dec; R.esp = 1.15; sfx.tick(1); vibra.faz('toque'); this.crPinta(e.dec ? (J.q === 'b' ? 'Empate. O pênalti que decide é seu' : 'Empate. Pegue este pênalti e a vaga é sua') : J.q === 'b' ? { penalti: 'Pênalti! A bola é sua', falta: 'Falta boa. Você vai bater', cara: 'Você recebeu na área', longe: 'A bola sobrou na entrada da área' }[e.tipo] : { penalti: 'Pênalti para eles', falta: 'Falta perigosa para eles', cara: 'Eles entraram na sua área', longe: 'Vem chute de fora' }[e.tipo]); return; } R.foi = true; return g.crVez(e); }
    carreira.passa(J); R.esp = 1; if (e.t === 'nos') { s.fora ? sfx.cheer(0.5) : sfx.cheer(0.9); g.world.excite(0.8); vibra.faz('gol'); } else if (e.t === 'eles') s.fora ? sfx.cheer(0.9) : sfx.groan(); g.telao(); this.crPinta();
  },

  // ───── fim da partida e do treino ─────
  crFimCorpo(J, f) {
    const c = J.c, E = EVO[c.q].at, sub = f.sobe.map((d, i) => (d > 0 ? `${E[i].nome} +${d}` : '')).filter(Boolean), sg = (v) => `${v > 0 ? '+' : ''}${v}`, m = J.m, num = c.q === 'b' ? (J.g || J.as ? [J.g && pl(J.g, 'gol', 'gols'), J.as && pl(J.as, 'passe para gol', 'passes para gol')].filter(Boolean) : ['Nenhum gol seu']) : [J.g ? pl(J.g, 'defesa', 'defesas') : 'nenhuma defesa', J.b ? pl(J.b, 'gol sofrido', 'gols sofridos') : 'nenhum gol sofrido'];
    return `<h2>${f.tit || f.liga ? `Campeão: ${f.tit ? COMP[f.tit] : LIGAS[m.eu.div]}` : f.win ? 'Vitória' : f.lose ? 'Derrota' : 'Empate'}</h2><div class="vs p"><img src="${img(m.eu.id, 132)}" alt=""><b>${J.a} a ${J.b}</b><img src="${img(m.c.id, 132)}" alt=""></div>${J.pen ? `<p>${J.pen === 1 ? 'Vitória' : 'Derrota'} nos pênaltis.</p>` : ''}
      <div class="crx"><div class="${f.nota >= 80 ? 'oa' : f.nota >= 65 ? 'ob' : 'oc'}"><b>${n1(f.nota)}</b><span>nota</span></div><p>${(num.join(' e ')).replace(/^n/, 'N')}. ${grana(f.din)} recebidos.${m.t === 's' ? '' : ` Confiança&nbsp;${sg(f.conf)}.`}${f.fama ? ` Fama&nbsp;${sg(f.fama)}.` : ''}</p></div>${sub.length ? `<p><strong>${sub.join(', ')}</strong>${f.g > f.g0 ? `. Geral ${f.g}` : ''}.</p>` : ''}${f.convocado ? `<p><strong>Você foi convocado para a ${COMP[carreira.torneio(c)]}!</strong></p>` : ''}${m.mata && !f.win ? `<p>${COMP[m.comp]}: fim da linha neste ano.</p>` : ''}`;
  },
  crFim(s) {
    const f = s.fimCr; if (!s.tr) return [this.crFimCorpo(s.cr, f), `<button class="btn" data-act="crVolta">${f.fim ? 'Ver o balanço da temporada' : 'Continuar a carreira'}</button>${this.crBotaoR()}`]; if (f.vale == null) this.crTr = f; const a = EVO[s.q].at[carreira.c.foco];
    return [`<h2>Treino nota ${carreira.NOTAS[f.ok]}</h2><p>${s.tr.ok} de 3 ${s.q === 'b' ? 'no gol' : 'defendidas'}. ${f.vale != null ? `Continua valendo a nota ${carreira.NOTAS[f.vale]}, a melhor da semana.` : f.para > f.de ? `<strong>${a.nome} de ${f.de} para ${f.para}.</strong>` : `${a.nome} avançou, e continua em ${f.para}.`}</p>`, `<button class="btn" data-act="crVolta">Ir para o jogo</button>${carreira.podeTreinar(carreira.c) ? '<button class="btn alt" data-act="crTreinar">Repetir o treino</button>' : ''}`];
  },
  // ───── repetir: a partida que não foi vencida e o treino abaixo de A ─────
  crBotaoR: () => (carreira.podeRepetir() ? '<button class="btn alt" data-act="crRepete">Repetir o jogo</button>' : ''),
  // quem jogou volta direto para o campo; quem simulou volta para a agenda e escolhe
  crRepete() { if (!carreira.repete()) return; if (this.g.ses?.cr) return this.again(); this.closeModal(); this.crAba = 'agenda'; this.crNt = 'O resultado foi desfeito. Jogue ou simule a partida de novo.'; this.carrScreen(); $('.pb').scrollTop = 0; },
  crVolta() { this.resume(); this.crAba = 'agenda'; this.wipe(() => { this.g.quit(); this.home(); this.open('carr'); }); },
};
