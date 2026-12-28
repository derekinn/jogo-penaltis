// Telas do ranking entre amigos. Entram na interface por Object.assign em ui.js. Ficam em Amigos, na aba Turma.
import { turma, MAX } from './turma.js';
import { gols, N } from './amigo.js';
import { nuvem } from './nuvem.js';
import { store } from './store.js';
import { dia } from './dia.js';
import { $, esc, fmt } from './util.js';

const cor = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#1533b5'), pessoas = (n) => (n === 1 ? '1 pessoa' : n + ' pessoas');
const bolas = (l) => `<span class="dots">${Array.from({ length: N }, (_, i) => `<i class="${l[i] === '1' ? 'g' : 'x'}"></i>`).join('')}</span>`;
const UNI = { trave: ['acerto', 'acertos'], sobre: ['rodada', 'rodadas'], gol: ['defesa', 'defesas'], jog: ['gol', 'gols'] };
const recusa = (e) => ({ nao_achei: 'Esta turma não existe mais. Peça um convite novo.', cheia: 'Esta turma está cheia: são 50 pessoas no máximo.', muitas: `Você já está em ${MAX} turmas. Saia de uma para entrar em outra.`, devagar: 'Muitos pedidos seguidos. Espere alguns minutos.', invalido: 'Esse nome não serviu. Tente outro.' }[e.message] || 'Não deu para falar com a nuvem. Confira a internet e tente de novo.');

export const telaTurma = {
  tuInicia() {
    if (!nuvem.ligada) return; turma.mudou = () => {
      if (this.g?.ses) return; for (const p of turma.passou.splice(0).slice(0, 2)) this.toasts([{ kind: 'info', t: `${esc(p.nome)} passou você hoje em ${esc(p.turma)}` }]);
      if (this.stack[this.stack.length - 1] === 'amigo' && this.sel.aba === 'turma' && $('#modal').hidden && document.activeElement?.tagName !== 'INPUT') this.tuScreen(true);
    };
    const ve = () => { const c = turma.doLink(); if (!c) return; if (this.busy) return void setTimeout(ve, 450); this.emPausa(); history.replaceState(null, '', location.pathname + location.search + (location.hash.startsWith('#debug') ? '#debug' : '')); if (this.g.ses) { this.linkT = c; this.toasts([{ kind: 'info', t: 'O convite abre quando você sair deste jogo' }]); } else this.tuAbre(c); };
    addEventListener('hashchange', ve); turma.iniciar(); ve();
  },
  amAba(v) { this.sel.aba = v; this.amScreen(); $('.pb').scrollTop = 0; },
  tuLinhas(t, q) {
    const L = turma.tabela(t, q), tem = L.filter((m) => turma.nota(m, q) >= 0), sem = L.filter((m) => turma.nota(m, q) < 0);
    const val = (m) => q === 'dia' ? `${bolas(m.dia.l)}<span>${fmt(m.dia.p)} pts</span>` : q === 'sem' ? `<small>${m.sem.n === 1 ? '1 dia' : m.sem.n + ' dias'}</small><span>${m.sem.g} ${m.sem.g === 1 ? 'gol' : 'gols'}</span>` : `<small></small><span>${fmt(m[q])}${UNI[q] ? ' ' + UNI[q][m[q] === 1 ? 0 : 1] : ''}</span>`;
    const nome = (m) => (m.apelido && !m.eu ? `<b><button data-act="geVe" data-v="${m.apelido}">${esc(m.nome)}</button></b>` : `<b>${esc(m.nome)}${m.eu ? ' (você)' : ''}</b>`);
    return `<ol class="rk tu">${[...tem, ...sem].map((m, i) => `<li class="${m.eu ? 'eu' : ''} ${i >= tem.length ? 'nada' : ''}"${m.apelido && !m.eu ? ` data-act="geVe" data-v="${m.apelido}"` : ''}><em>${i < tem.length ? i + 1 : ''}</em><i style="background:${cor(m.cor)}"></i>${nome(m)}${i < tem.length ? val(m) : `<small></small><span>${q === 'dia' ? 'não jogou' : 'nada ainda'}</span>`}</li>`).join('')}</ol>`;
  },
  tuScreen(vindo) {
    this.g.menu('stadium'); const aba = this.amAbas('turma'), rol = vindo ? $('.pb')?.scrollTop : 0;
    if (!turma.lista.length) return this.tuNova(aba);
    const t = turma.lista.find((x) => x.codigo === this.sel.tu) || turma.lista[0], q = this.sel.tq || 'dia', f = dia.feito(), c = t.campeao, R = q === 'rec', lug = R ? 0 : turma.lugar(t, q); this.sel.tu = t.codigo;
    const topo = lug ? `Você está em ${lug}º de ${t.membros.length}.` : q === 'dia' ? 'Bata as cinco cobranças de hoje para entrar na tabela.' : 'A semana vai de segunda a domingo. Jogue o desafio do dia para somar.';
    this.panel('Amigos', `${aba}${turma.lista.length > 1 ? this.seg('tuVer', t.codigo, turma.lista.map((x) => [x.codigo, esc(x.nome)])) : ''}
      ${this.cmCartao(t)}<div class="am"><h3>${esc(t.nome)}</h3>${this.seg('tuQual', q, [['dia', 'Hoje'], ['sem', 'Semana'], ['rec', 'Recordes']])}
      ${R ? this.seg('tuRec', this.sel.tr || 'trave', [['trave', 'Travessão'], ['gol', 'Goleiro'], ['jog', 'Jogadas'], ['sobre', 'Sobrevivência'], ['emba', 'Embaixadinhas']], 'cinco') + this.tuLinhas(t, this.sel.tr || 'trave') : `<p class="sub">${topo}</p>${this.tuLinhas(t, q)}`}
      ${q === 'sem' && c ? `<p><strong>${c.eu ? 'Você ganhou' : `${esc(c.nome)} ganhou`} a semana passada</strong>, com ${c.g} ${c.g === 1 ? 'gol' : 'gols'}.</p>` : ''}${turma.falhou ? '<p class="sub" role="status">Sem conexão. Esta é a última tabela que chegou aqui.</p>' : ''}
      <div class="two"><button class="btn blue" data-act="tuChama" data-v="${t.codigo}">Chamar amigos</button><button class="btn alt" data-act="tuCuida" data-v="${t.codigo}">Ver a turma</button></div></div>
      ${turma.lista.length < MAX ? '<button class="btn alt" data-act="tuOutra">Criar ou entrar em outra turma</button>' : ''}`, f ? {} : { foot: `<button class="btn" data-act="open" data-v="dia">${dia.meio() ? 'Continuar o desafio do dia' : 'Jogar o desafio do dia'}</button>` });
    if (vindo) $('.pb').scrollTop = rol; else if (Date.now() - turma.ult > 10000) turma.atualiza();
  },
  tuNova(aba, voltar) {
    this.panel('Amigos', `${aba}<p style="margin:0">Junte os amigos numa turma e veja quem manda no desafio do dia, na semana e nos recordes.</p>${this.tuCampo()}
      <label class="opt"><h3>Nome da turma</h3><input id="tuNome" type="text" maxlength="20" autocomplete="off" enterkeyhint="done" placeholder="Turma do trabalho"></label><button class="btn" data-act="tuCria">Criar turma</button><p id="tuErro" class="sub" role="status" style="margin:0" hidden></p>
      <label class="opt"><h3>Recebeu um código?</h3><input id="tuCod" type="text" maxlength="60" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="ABCD-2345"></label><button class="btn blue" data-act="tuCodigo">Ver a turma</button><p id="tuErro2" class="sub" role="status" style="margin:0" hidden></p>
      ${voltar ? '<button class="btn alt" data-act="amAba" data-v="turma">Voltar para a minha turma</button>' : ''}<p class="sub" style="margin:0">Quem estiver na turma vê seu nome e seus resultados. Os resultados ficam guardados por 30 dias.</p>`); this.amLiga();
  },
  tuCampo() { return `<label class="opt"><h3>Seu nome</h3><input id="amNome" type="text" maxlength="12" autocomplete="off" enterkeyhint="done" placeholder="Como seus amigos chamam você" value="${esc(store.s.equip.name === 'Craque' ? '' : store.s.equip.name)}"></label>`; },
  tuOutra() { this.tuNova(this.amAbas('turma'), true); $('.pb').scrollTop = 0; },
  tuVer(v) { this.sel.tu = v; this.tuScreen(); }, tuQual(v) { this.sel.tq = v; this.tuScreen(); }, tuRec(v) { this.sel.tr = v; this.tuScreen(); },
  tuDiz(id, t) { const e = $(id); if (e) { e.hidden = !t; e.textContent = t; } },
  async tuCria(_, b) {
    this.amNomeia(); const n = $('#tuNome').value.trim(); if (!n) { this.tuDiz('#tuErro', 'Dê um nome para a turma.'); return $('#tuNome').focus(); }
    b.disabled = true; this.tuDiz('#tuErro', 'Criando a turma…'); try { const t = await turma.criar(n); if (this.sel.aba !== 'turma' || this.stack[this.stack.length - 1] !== 'amigo' || !$('#modal').hidden) return; this.sel.tu = t.codigo; this.sel.tq = 'dia'; this.tuScreen(); this.tuChama(t.codigo); } catch (e) { b.disabled = false; this.tuDiz('#tuErro', recusa(e)); }
  },
  tuCodigo() { this.amNomeia(); const c = turma.arruma($('#tuCod').value); if (!c) { this.tuDiz('#tuErro2', 'O código tem 8 letras e números, como ABCD-2345.'); return $('#tuCod').focus(); } this.tuDiz('#tuErro2', ''); this.tuAbre(c); },

  // ───── convite ─────
  tuChama(c) {
    const t = turma.lista.find((x) => x.codigo === c); this.modal(`<h2>Chame os amigos</h2><p>Mande o link. Quem abrir entra em <strong>${esc(t.nome)}</strong>.</p><div class="res"><b class="cod">${turma.mostra(c)}</b><span>é o código da turma</span></div><p class="sub">Quem joga pelo ícone na tela de início do iPhone deve digitar o código em Amigos, na aba Turmas.</p><div class="acts"><button class="btn" data-act="tuManda" data-v="${c}">Mandar convite</button><button class="btn blue" data-act="tuCopia" data-v="${c}">Copiar link</button><button class="btn alt" data-act="closeModal">Fechar</button></div>`, () => this.closeModal());
  },
  tuManda(c, b) { const t = turma.lista.find((x) => x.codigo === c); return this.compartilha(`Entre na nossa turma do Na gaveta, ${t.nome}. Todo dia tem cinco cobranças iguais para todo mundo. Código: ${turma.mostra(c)}`, turma.link(c), b); },
  tuCopia(c, b) { return this.copia(turma.link(c), b); },
  async tuAbre(c) {
    this.linkT = ''; this.modal('<h2>Convite</h2><p role="status">Buscando a turma…</p><div class="acts"><button class="btn alt" data-act="closeModal">Cancelar</button></div>', () => this.closeModal()); const box = $('.box'); let t;
    try { t = await turma.espiar(c); } catch (e) { if (!box.isConnected || $('#modal').hidden) return; return this.modal(`<h2>Não abriu</h2><p>${recusa(e)}</p><div class="acts">${e.message === 'nao_achei' ? '' : `<button class="btn" data-act="tuTenta" data-v="${c}">Tentar de novo</button>`}<button class="btn alt" data-act="closeModal">Fechar</button></div>`, () => this.closeModal()); }
    if (!box.isConnected || $('#modal').hidden) return; if (t.dentro && turma.lista.some((x) => x.codigo === c)) return this.tuVai(c);
    const n = t.nomes.map(esc), mais = t.total - n.length, quem = n.length ? `${n.join(', ')}${mais > 0 ? ` e mais ${mais}` : ''}` : '';
    this.modal(`<h2>${esc(t.nome)}</h2><p>${pessoas(t.total)}${quem ? `: ${quem}` : ''}.</p><p>Todo dia são cinco cobranças iguais para todo mundo. A tabela mostra quem foi melhor.</p>${this.tuCampo()}<p id="tuErro" role="status" hidden></p><div class="acts"><button class="btn" data-act="tuEntra" data-v="${c}">Entrar na turma</button><button class="btn alt" data-act="closeModal">Agora não</button></div><p class="sub" style="margin:0">A turma vê seu nome e seus resultados.</p>`, () => this.closeModal()); this.amLiga(); $('[data-act=tuEntra]').focus({ preventScroll: true });
  },
  tuTenta(c) { this.tuAbre(c); },
  async tuEntra(c, b) { this.amNomeia(); b.disabled = true; this.tuDiz('#tuErro', 'Entrando…'); try { await turma.entrar(c); if (b.isConnected) this.tuVai(c); } catch (e) { b.disabled = false; this.tuDiz('#tuErro', recusa(e)); } },
  tuVai(c) { if (c) { this.sel.tu = c; this.sel.tq = 'dia'; } this.sel.aba = 'turma'; const m = () => { this.closeModal(); this.stack = []; this.open('amigo'); }; if (this.g.ses) { this.quit(); setTimeout(m, 420); } else m(); },

  // ───── gente da turma ─────
  tuCuida(c) {
    const t = turma.lista.find((x) => x.codigo === c); this.modal(`<h2>${esc(t.nome)}</h2><p>${pessoas(t.membros.length)}, código ${turma.mostra(c)}.</p><ol class="rk ge">${t.membros.map((m) => `<li class="${m.eu ? 'eu' : ''}"><i style="background:${cor(m.cor)}"></i><b>${esc(m.nome)}${m.eu ? ' (você)' : ''}</b>${t.minha && !m.eu ? `<button data-act="tuTira" data-v="${c}" data-id="${esc(m.id)}">Tirar</button>` : ''}</li>`).join('')}</ol><p id="tuErro" role="status" hidden></p><div class="acts"><button class="btn blue" data-act="closeModal">Fechar</button><button class="btn alt" data-act="tuSai" data-v="${c}">Sair da turma</button></div>`, () => this.closeModal());
  },
  // o primeiro toque pergunta, o segundo faz
  async tuTira(c, b) { if (!b.dataset.sim) { b.dataset.sim = 1; b.textContent = 'Tirar mesmo'; return; } b.disabled = true; try { await turma.tirar(c, b.dataset.id); if (b.isConnected) this.tuCuida(c); } catch (e) { b.disabled = false; this.tuDiz('#tuErro', recusa(e)); } },
  async tuSai(c, b) { if (!b.dataset.sim) { b.dataset.sim = 1; b.textContent = 'Sair mesmo'; return; } b.disabled = true; try { await turma.sair(c); if (!b.isConnected) return; this.closeModal(); this.sel.tu = ''; this.tuScreen(); } catch (e) { b.disabled = false; this.tuDiz('#tuErro', recusa(e)); } },

  // ───── depois do desafio do dia ─────
  tuDia() {
    if (!nuvem.ligada) return ''; if (!turma.lista.length) return '<div id="tuDia"><button class="btn blue" data-act="tuVai" data-v="">Disputar com os amigos</button></div>';
    return `<div id="tuDia">${turma.lista.map((t) => { const L = turma.tabela(t, 'dia'), i = L.findIndex((m) => m.eu), a = L[i - 1]; return `<p><strong>${esc(t.nome)}:</strong> você está em ${i + 1}º de ${L.length} hoje${a ? `, atrás de ${esc(a.nome)}` : L.length > 1 ? ', na frente de todo mundo' : ''}.</p>`; }).join('')}<button class="btn blue" data-act="tuVai" data-v="${turma.lista[0].codigo}">Ver a tabela</button></div>`;
  },
  tuDepois() { if (turma.lista.length) turma.atualiza().then(() => { const e = $('#tuDia'); if (e && !$('#modal').hidden) e.outerHTML = this.tuDia(); }); },
};
