// Telas do desafio entre amigos. Entram na interface por Object.assign em ui.js.
import { copaTurma } from './copa-turma.js';
import { amigo, gols, compara, goleiroDe, N } from './amigo.js';
import { nuvem } from './nuvem.js';
import { turma } from './turma.js';
import { gente } from './gente.js';
import { estado } from './conversa-tela.js';
import { store } from './store.js';
import { doAmigo } from './visual.js';
import { escudoImg } from './temporada-tela.js';
import { sfx } from './audio.js';
import { keeperById } from './data.js';
import { LEVELS, LEVELS_AMIGO } from './keeper.js';
import { $, esc, fmt } from './util.js';

const MODO = { pen: ['nos pênaltis', 'Pênaltis'], falta: ['nas faltas', 'Faltas'], trave: ['no travessão', 'Travessão'] };
const de5 = (l) => `${gols(l)} de ${N}`, bolas = (l) => `<span class="dots">${Array.from({ length: N }, (_, i) => `<i class="${l[i] === '1' ? 'g' : l[i] === '0' ? 'x' : ''}"></i>`).join('')}</span>`;
const contra = (d) => d.modo === 'trave' ? 'Travessão, sem goleiro' : `${MODO[d.modo][1]} contra ${keeperById(goleiroDe(d.nivel)).name}, ${LEVELS[d.nivel].name.toLowerCase()}`;
const cor = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#1533b5');
const NOMEPADRAO = 'Craque';
const quem = (d, ini = 'Seu amigo') => (d.nome === NOMEPADRAO ? ini : esc(d.nome));   // quem não pôs nome
const campoNome = () => `<label class="opt"><h3>Seu nome</h3><input id="amNome" type="text" maxlength="12" autocomplete="off" enterkeyhint="done" placeholder="Como seus amigos chamam você" value="${esc(store.s.equip.name === NOMEPADRAO ? '' : store.s.equip.name)}"></label>`;
// todo mundo do desafio, do melhor para o pior
const placar = (d) => `<ol class="rk">${[{ ...d, dono: true, eu: d.meu }, ...d.respostas].sort((a, b) => compara(b, a)).map((r) => `<li class="${r.eu ? 'eu' : ''}"><i style="background:${cor(r.cor)}"></i><b>${esc(r.nome)}${r.eu ? ' (você)' : ''}</b>${bolas(r.lances)}<span>${fmt(r.pts)} pts</span></li>`).join('')}</ol>${d.total > d.respostas.length ? `<p class="sub" style="margin:0">E mais ${d.total - d.respostas.length}.</p>` : ''}`;
const recusa = (e) => (e.message === 'nao_achei' ? 'Este desafio não existe mais. Eles valem por 60 dias.' : e.message === 'devagar' ? 'Muitos pedidos seguidos. Espere alguns minutos.' : 'Não deu para falar com a nuvem. Confira a internet e tente de novo.');

export const telaAmigo = {
  amInicia() {
    if (!nuvem.ligada) return; amigo.mudou = () => { if (this.g?.ses) return; if (this.stack[this.stack.length - 1] === 'amigo') { if (this.sel.aba === 'desafio' && document.activeElement?.id !== 'amNome' && $('#modal').hidden) this.amScreen(); } else this.amAvisa(); };
    const ve = () => { const c = amigo.doLink(); if (!c) return; history.replaceState(null, '', location.pathname + location.search + (location.hash.startsWith('#debug') ? '#debug' : '')); if (this.g.ses) { this.linkD = c; this.toasts([{ kind: 'info', t: 'O desafio abre quando você sair deste jogo' }]); } else this.amAbre(c); };
    addEventListener('hashchange', ve); amigo.iniciar(); ve();
  },
  amSelo() { const n = amigo.novos() + gente.novos() + copaTurma.vezes(); return n ? `<em>${n}</em>` : ''; },
  amAvisa() {
    const n = amigo.novos(), b = !this.stack.length && $('#nav [data-v=amigo]'); if (b) b.innerHTML = 'Amigos' + this.amSelo(); if (!n || n === this.amDito || this.stack.length || !$('#modal').hidden) return; this.amDito = n;
    const d = amigo.lista.find((x) => x.total === 1 && n === 1 && !amigo.d.meus.find((m) => m.c === x.codigo)?.visto), r = d?.respostas[0]; this.toasts([{ kind: 'info', t: r ? `${quem(r)} respondeu ao seu desafio: fez ${de5(r.lances)}` : n === 1 ? 'Seu desafio tem uma resposta nova' : `Seus desafios têm ${n} respostas novas` }]);
  },

  // ───── criar e acompanhar ─────
  amScreen() {
    this.g.menu('stadium'); const s = (this.sel.am ||= { modo: 'pen', nivel: 1 });
    if (!nuvem.ligada) return this.panel('Amigos', '<p>O desafio por link funciona em <strong>golnagaveta.vercel.app</strong>.</p>');
    this.sel.aba ||= gente.novos() ? 'gente' : amigo.novos() ? 'desafio' : gente.d.apelido || !turma.lista.length ? 'gente' : 'turma'; if (this.sel.aba === 'turma') return this.tuScreen(); if (this.sel.aba === 'gente') return this.geScreen();
    const L = gente.ordem(), P = s.para && gente.amigo(s.para); if (s.para && !P) s.para = '';
    const m = amigo.d.meio, novo = (d) => { const v = amigo.d.meus.find((x) => x.c === d.codigo); return v && d.total > v.visto; };
    this.panel('Amigos', `${this.amAbas('desafio')}${m ? `<div class="am"><h3>Desafio de ${quem(m.d, 'um amigo')}</h3><p class="sub">Você parou na cobrança ${m.lances.length + 1} de ${N}.</p><button class="btn blue" data-act="amSegue">Continuar</button></div>` : ''}
      ${L.length ? `<div><h3>Para quem</h3><div class="pq"><button data-act="amPara" data-v="" aria-pressed="${!P}">Mandar link</button>${L.map((x) => `<button data-act="amPara" data-v="${x.apelido}" aria-pressed="${x === P}"><i style="background:${cor(x.cor)}"></i><span>${esc(x.nome)}${estado(x.apelido)}</span></button>`).join('')}</div></div>` : ''}<p style="margin:0">${P ? `Bata ${N} cobranças. Elas chegam para ${esc(P.nome)} dentro do jogo, para bater as mesmas` : `Bata ${N} cobranças e mande o link. Quem abrir bate as mesmas`}${s.modo === 'trave' ? '' : ', contra o mesmo goleiro'}, e o jogo diz quem ganhou.</p>${campoNome()}
      <div><h3>Cobranças</h3>${this.seg('amModo', s.modo, [['pen', 'Pênaltis'], ['falta', 'Faltas'], ['trave', 'Travessão']])}${s.modo === 'trave' ? '<p class="sub" style="margin:8px 0 0">Sem goleiro. Vale acertar o travessão, e gol não conta. A mira sobe e desce: solte na hora certa.</p>' : ''}</div>
      ${s.modo === 'trave' ? '' : `<div><h3>Goleiro</h3>${this.seg('amNivel', s.nivel, LEVELS_AMIGO.map((l) => [l.id, l.name]))}<p class="sub" style="margin:8px 0 0">${keeperById(goleiroDe(s.nivel)).name} no gol.</p></div>`}
      ${amigo.d.pend.some((i) => i.f === 'criar') ? '<p class="sub" role="status" style="margin:0">Um desafio seu ainda não subiu. Ele aparece aqui quando a internet voltar.</p>' : ''}
      ${amigo.d.meus.length ? `<div><h3>Seus desafios</h3>${amigo.lista.length ? amigo.lista.map((d) => `<div class="am ${novo(d) ? 'novo' : ''}"><h4>${contra(d)}${amigo.d.meus.find((x) => x.c === d.codigo)?.para ? `. Para ${esc(amigo.d.meus.find((x) => x.c === d.codigo).para)}` : ''}</h4>${d.total ? placar(d) : `<p class="sub">Você fez ${de5(d.lances)}. Ninguém respondeu ainda.</p>`}<div class="two"><button class="btn blue" data-act="amManda" data-v="${d.codigo}">Mandar link</button><button class="btn alt" data-act="amApaga" data-v="${d.codigo}">Apagar</button></div></div>`).join('') : `<p class="sub" role="status">${amigo.falhou ? 'Não deu para buscar as respostas agora.' : 'Buscando as respostas…'}</p>`}</div>` : ''}
      <p class="sub" style="margin:0">Quem tiver o link vê os nomes, os resultados e o seu craque. O desafio vale por 60 dias.</p>`, { foot: `<button class="btn" data-act="amBate">Bater as ${N} cobranças</button>` });
    this.amLiga(); if (amigo.lista.length) { amigo.vistos(); this.amDito = 0; } if (Date.now() - (amigo.ult || 0) > 15000) amigo.novas();
  },
  amAbas(v) { return this.seg('amAba', v, [['gente', 'Amigos'], ['turma', 'Turmas'], ['desafio', 'Desafiar']]); }, amPara(v) { this.amNomeia(); this.sel.am.para = v; this.amScreen(); },
  amLiga() { const i = $('#amNome'); if (i) i.onchange = () => this.amNomeia(); },
  amNomeia() { const i = $('#amNome'), n = i?.value.trim() || NOMEPADRAO; if (i && n !== store.s.equip.name) { store.s.equip.name = n; store.save(); this.g.dress(); } },
  amModo(v) { this.amNomeia(); this.sel.am.modo = v; this.amScreen(); }, amNivel(v) { this.amNomeia(); this.sel.am.nivel = +v; this.amScreen(); },
  amBate() { this.amNomeia(); this.amJoga({ ...this.sel.am, nomePara: gente.amigo(this.sel.am.para)?.nome }); },
  amJoga(a) { this.play({ kind: 'amigo', am: { modo: a.modo, nivel: a.modo === 'trave' ? 1 : a.nivel, semente: a.d ? a.d.semente : (Math.random() * 2147483647) | 0, d: a.d || null, para: a.para, nomePara: a.nomePara } }); },
  amSegue() { const m = amigo.d.meio; if (m) this.amJoga({ ...m.d, d: m.d }); },
  amApaga(c) { this.modal('<h2>Apagar o desafio?</h2><p>O link para de funcionar e as respostas somem para todos.</p><div class="acts"><button class="btn blue" data-act="closeModal">Manter</button><button class="btn alt" data-act="amApagaSim" data-v="' + esc(c) + '">Apagar</button></div>', () => this.closeModal()); },
  async amApagaSim(c, b) { b.disabled = true; try { await amigo.apagar(c); this.closeModal(); this.amScreen(); } catch (e) { if (b.isConnected) { b.disabled = false; b.textContent = 'Não deu. Tentar de novo'; } } },

  // ───── abrir o link ─────
  async amAbre(c) {
    this.linkD = this.amGanho = ''; this.modal('<h2>Desafio</h2><p role="status">Buscando o desafio…</p><div class="acts"><button class="btn alt" data-act="closeModal">Cancelar</button></div>', () => this.closeModal()); const box = $('.box'); let d;
    try { d = await amigo.abrir(c); } catch (e) { if (!box.isConnected || $('#modal').hidden) return; const some = e.message === 'nao_achei'; return this.modal(`<h2>${some ? 'Desafio encerrado' : 'Não abriu'}</h2><p>${recusa(e)}</p><div class="acts">${some ? '<button class="btn" data-act="amNovo">Criar um desafio</button>' : `<button class="btn" data-act="amTenta" data-v="${c}">Tentar de novo</button>`}<button class="btn alt" data-act="closeModal">Fechar</button></div>`, () => this.closeModal()); }
    if (!box.isConnected || $('#modal').hidden) return; this.amD = d; if (d.meu) { this.closeModal(); return this.amNovo(); }
    const eu = d.respostas.find((r) => r.eu); if (eu) return this.amMostra(d, eu);
    const m = amigo.meio(c), e = !this.stack.length && !this.g.ses && doAmigo(d.visual); this.modal(`<h2>${quem(d)} desafiou você</h2><div class="res"><b>${de5(d.lances)}</b><span>é a marca a bater</span></div><p>${e && d.modo !== 'trave' ? `${MODO[d.modo][1]} contra o craque ${d.nome === NOMEPADRAO ? 'do seu amigo' : `de ${esc(d.nome)}`}, ${LEVELS[d.nivel].name.toLowerCase()}` : contra(d)}. Você bate as mesmas ${N} cobranças, e vale a primeira tentativa. ${d.modo === 'trave' ? 'Vale acertar o travessão, e no empate decidem os pontos.' : 'No empate em gols, decidem os pontos.'}</p>${campoNome()}<div class="acts"><button class="btn" data-act="amAceita">${m ? `Continuar na cobrança ${m.lances.length + 1}` : 'Aceitar desafio'}</button><button class="btn alt" data-act="closeModal">Agora não</button></div><p class="sub" style="margin:0">Quem tiver o link vê seu nome e seu resultado.</p>`, () => this.closeModal(), !!e); if (e) this.visita(e);
    this.amLiga(); $('[data-act=amAceita]').focus({ preventScroll: true });
  },
  // o craque de quem desafiou aparece ao lado do convite
  visita(e) { this.vis = true; $('#modal').classList.add('visita'); $('#menu').classList.add('off'); $('#wallet').hidden = true; this.panelOpen = true; this.g.visita(e); },
  visFim() { if (!this.vis) return; this.vis = false; this.panelOpen = false; this.g.visita(null); },
  amTenta(c) { this.amAbre(c); }, amNovo() { this.closeModal(); this.sel.aba = 'desafio'; this.stack = []; this.open('amigo'); },
  amAceita() { this.amNomeia(); const d = this.amD; this.amJoga({ ...d, d }); },

  // ───── fim ─────
  amMostra(d, eu, aviso = '', falhou = false) {
    const v = compara(eu, d), g = gols(eu.lances), h = gols(d.lances); this.amD = d; this.amEu = eu;
    this.modal(`<h2>${v > 0 ? 'Você ganhou' : v < 0 ? `${quem(d)} ganhou` : 'Empate'}</h2>${this.amPlacar(d, g, h)}${g === h ? `<p>${v ? `${d.modo === 'trave' ? 'Os acertos' : 'Os gols'} empataram e os pontos decidiram` : 'Empate até nos pontos'}: ${fmt(eu.pts)} a ${fmt(d.pts)}.</p>` : ''}${d.total || d.respostas.length ? placar(d) : ''}${this.amGanho || ''}${aviso ? `<p role="status">${aviso}</p>` : ''}<div class="acts">${falhou ? '<button class="btn" data-act="amReenvia">Tentar de novo</button>' : ''}<button class="btn ${falhou ? 'alt' : ''}" data-act="amConta">Mandar o resultado</button><button class="btn alt" data-act="amVolta">Desafiar de volta</button>${this.vdBotao()}<button class="btn alt" data-act="amSai">Voltar ao menu</button></div>`, () => this.amSai(), !!this.g.ses);
  },
  amPlacar(d, g, h) { const e = !d.meu && doAmigo(d.visual); return e ? `<div class="vs p"><img src="${escudoImg(this.g.time(), 132)}" alt=""><b>${g} a ${h}</b><img src="${escudoImg(this.g.time(e), 132)}" alt=""></div>` : `<div class="res"><b>${g} a ${h}</b><span>contra ${quem(d, 'seu amigo')}</span></div>`; },
  amFeito(s, d, erro) {
    const P = s.am.para && esc(s.am.nomePara || ''), foi = P && d?.foi; this.amD = d; this.modal(`<h2>Você fez ${de5(s.eu)}</h2><div class="res">${bolas(s.eu)}<span>${fmt(s.points)} pontos</span></div>${this.amGanho || ''}<p role="status">${foi ? `O desafio já chegou para ${P}. A resposta aparece em Amigos, no menu.` : d ? `${P ? `Não deu para mandar direto para ${P}. ` : ''}Agora mande o link. Quem responder aparece em Amigos, no menu.` : erro || (P ? `Mandando para ${P}…` : 'Criando o link…')}</p><div class="acts">${d ? `<button class="btn ${foi ? 'alt' : ''}" data-act="amManda" data-v="${d.codigo}">${foi ? 'Mandar também por link' : 'Mandar para um amigo'}</button>${foi ? '' : `<button class="btn blue" data-act="amCopia" data-v="${d.codigo}">Copiar link</button>`}` : erro ? '<button class="btn" data-act="amReenvia">Tentar de novo</button>' : ''}${this.vdBotao()}<button class="btn alt" data-act="amSai">Voltar ao menu</button></div>`, () => this.amSai(), true);
  },
  amOver(g, ganho) { this.amGanho = ganho; this.amS = g.ses; this.amEspera(); },
  async amEspera() {
    const s = this.amS, aqui = () => this.g.ses === s && this.g.phase === 'over', eu = { nome: store.s.equip.name, cor: this.g.time().a, lances: s.eu, pts: Math.min(6000, Math.round(s.points)), eu: true };
    const local = s.am.d && { ...s.am.d, total: s.am.d.total + 1, respostas: [...s.am.d.respostas.filter((r) => !r.eu), eu] }; s.am.d ? this.amMostra(local, eu, 'Enviando o resultado…') : this.amFeito(s);
    try { const d = await s.envio; if (!aqui()) return; s.am.d ? this.amMostra(d, d.respostas.find((r) => r.eu) || eu) : this.amFeito(s, d); }
    catch (e) { if (!aqui()) return; const t = e.message === 'nao_achei' ? recusa(e) : navigator.onLine === false ? 'Sem internet. O resultado está guardado e sobe quando a conexão voltar.' : 'A nuvem não respondeu. O resultado está guardado e o jogo tenta de novo depois.', fim = ['nao_achei', 'invalido'].includes(e.message); s.am.d ? this.amMostra(local, eu, t, !fim) : this.amFeito(s, null, t); }
  },
  amReenvia() { const s = this.amS; s.envio = amigo.envia(s.item); this.amEspera(); },
  amSai() { if (this.g.ses) this.quit(); else this.closeModal(); },
  amVolta() { const d = this.amD, a = gente.amigo(amigo.de[d.codigo]); this.amJoga({ modo: d.modo, nivel: d.nivel, ...(a && { para: a.apelido, nomePara: a.nome }) }); },

  // ───── mandar ─────
  amManda(c, b) { const d = amigo.lista.find((x) => x.codigo === c) || this.amD; return this.compartilha(`Fiz ${de5(d.lances)} ${MODO[d.modo][0]} do Na gaveta. Duvido você fazer mais!`, amigo.link(c), b); },
  amConta(_, b) { const d = this.amD, v = compara(this.amEu, d), p = `${gols(this.amEu.lances)} a ${gols(d.lances)}`; return this.compartilha(v > 0 ? `Ganhei o seu desafio no Na gaveta: ${p}!` : v < 0 ? `Perdi o seu desafio no Na gaveta: ${p}. Quero revanche!` : `Empatamos no Na gaveta: ${p}!`, amigo.link(d.codigo), b); },
  amCopia(c, b) { return this.copia(amigo.link(c), b); },
  async compartilha(text, url, b) { if (navigator.share) { try { return await navigator.share({ text, url }); } catch (e) { if (e.name === 'AbortError') return; } } return this.copia(text + ' ' + url, b); },
  async copia(t, b) {
    const era = b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = 'Copiado. É só colar'; setTimeout(() => { if (b.isConnected) b.textContent = era; }, 2200); }
    catch { const i = document.createElement('input'); i.type = 'text'; i.readOnly = true; i.value = t; i.setAttribute('aria-label', 'Link do desafio'); b.after(i); i.select(); sfx.deny(); }
  },
};
