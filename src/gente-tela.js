// Aba Amigos: apelido, pedidos, tabela dos amigos, cartão de cada um e desafio direto. Entram na interface por Object.assign em ui.js.
import { gente, arroba, serve } from './gente.js';
import { amigo, gols, N } from './amigo.js';
import { nuvem } from './nuvem.js';
import { store } from './store.js';
import { dia } from './dia.js';
import { turma } from './turma.js';
import { doAmigo } from './visual.js';
import { campoApelido, erroConta } from './conta-tela.js';
import { estado } from './conversa-tela.js';
import { $, esc, fmt } from './util.js';

const cor = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#1533b5'), quem = (x) => `<b>${esc(x.nome)}<small>@${esc(x.apelido)}</small></b>`;
const ONDE = { pen: 'nos pênaltis', falta: 'nas faltas', trave: 'no travessão' };
const recusa = (e) => ({ voce: 'Esse apelido é o seu.', nao_existe: 'Ninguém usa esse apelido. Confira com seu amigo.', muitos: 'Você já tem 50 pedidos esperando resposta.', cheio: 'Sua lista está cheia: são 100 amigos no máximo.', cheio_dele: 'A lista dessa pessoa está cheia.' }[e.message] || erroConta(e));
const linha = (x, bot) => `<li><i style="background:${cor(x.cor)}"></i>${quem(x)}<span>${bot}</span></li>`;
// o que se compara no cartão
const COMP = [['nv', 'Nível'], ['bat', 'Nota de batedor'], ['def', 'Nota de goleiro'], ['gols', 'Gols'], ['copas', 'Copas'], ['trave', 'Travessão'], ['gol', 'Defesas seguidas'], ['jog', 'Jogadas seguidas'], ['sobre', 'Sobrevivência'], ['emba', 'Embaixadinhas']];

export const telaGente = {
  geInicia() {
    if (!nuvem.ligada) return; gente.livre = () => !this.g?.ses; gente.mudou = () => {
      if (this.stack[0] === 'settings') this.nuvemPinta(); if (this.g?.ses) return; for (const [t, x] of gente.avisos.splice(0).slice(0, 3)) this.toasts([{ kind: 'info', t: `${esc(x.nome)}${t[0] === ':' ? '' : ' '}${esc(t)}` }]);
      if (!this.stack.length) { const b = $('#nav [data-v=amigo]'); if (b) b.innerHTML = 'Amigos' + this.amSelo(); } else if (this.stack[this.stack.length - 1] === 'amigo' && this.sel.aba === 'gente' && $('#modal').hidden && !/INPUT/.test(document.activeElement?.tagName) && !$('#geR')?.children.length) this.geScreen(true);
    };
    this.cvInicia(); const ve = () => { const a = gente.doLink(); if (!a) return; if (this.busy) return void setTimeout(ve, 450); this.emPausa(); history.replaceState(null, '', location.pathname + location.search + (location.hash.startsWith('#debug') ? '#debug' : '')); if (this.g.ses) { this.linkA = a; this.toasts([{ kind: 'info', t: 'O convite abre quando você sair deste jogo' }]); } else this.geConvite(a); };
    addEventListener('hashchange', ve); gente.iniciar(); ve();
  },
  geScreen(vindo) {
    this.g.menu('stadium'); const aba = this.amAbas('gente'), a = gente.d.apelido, l = gente.d.lista, rol = vindo ? $('.pb')?.scrollTop : 0;
    if (!a) {
      this.panel('Amigos', `${aba}<p style="margin:0">Escolha um apelido para adicionar amigos, ver quem está na frente e desafiar direto, sem link.</p>${nuvem.d.saiu ? '' : `<form id="fge" class="opt">${campoApelido()}<p class="sub" style="margin:0">De 3 a 15 caracteres: letras sem acento, números e _.</p>${this.tuCampo()}<p class="erro" id="ctE" role="alert"></p><button class="btn" type="submit">Criar apelido</button></form>`}<button class="btn alt" data-act="ctEntra">Já tenho conta</button><p class="sub" style="margin:0">Quem procurar o seu apelido vê o seu nome, o nível e o time. Só amigos veem os resultados e se você está online.</p>`); this.amLiga(); const f = $('#fge');
      if (f) f.onsubmit = (e) => { e.preventDefault(); this.amNomeia(); this.geApelida(arroba($('#ctA').value), $('button[type=submit]', f)); }; return;
    }
    const t = gente.tabela(), q = this.sel.gq || 'dia', R = q === 'rec', am = gente.amigos(), todos = gente.ordem(), c = l?.campeao, lug = t && !R && am.length ? turma.lugar(t, q) : 0;
    this.panel('Amigos', `${aba}
      ${l?.chegaram.length ? `<div class="am novo"><h3>${l.chegaram.length === 1 ? 'Pedido de amizade' : 'Pedidos de amizade'}</h3><ol class="rk ge">${l.chegaram.map((x) => linha(x, `<button class="sim" data-act="geAceita" data-v="${x.apelido}">Aceitar</button><button data-act="geRecusa" data-v="${x.apelido}">Recusar</button>`)).join('')}</ol></div>` : ''}
      ${l?.desafios.map((x) => `<div class="am novo"><h4>${esc(x.nome)} desafiou você: fez ${gols(x.lances)} de ${N} ${ONDE[x.modo] || ''}</h4><div class="two"><button class="btn" data-act="geJoga" data-v="${x.codigo}">Jogar</button><button class="btn alt" data-act="geDispensa" data-v="${x.codigo}">Dispensar</button></div></div>`).join('') || ''}
      ${am.length ? `<div class="am"><h3>Seus amigos</h3><ol class="rk ge">${todos.slice(0, this.sel.gt ? 100 : 5).map((x) => `<li><i style="background:${cor(x.cor)}"></i><b><button data-act="geVe" data-v="${x.apelido}">${esc(x.nome)}</button>${estado(x.apelido)}</b><span><button class="sim" data-act="vvChama" data-v="${x.apelido}" data-vivo ${/on|jogo/.test(gente.estado(x.apelido)?.s) ? '' : 'hidden'}>Ao vivo</button><button data-act="cvAbre" data-v="${x.apelido}">Conversar${gente.agora[x.apelido]?.n ? `<em>${Math.min(99, gente.agora[x.apelido].n)}</em>` : ''}</button></span></li>`).join('')}</ol>${todos.length > 5 ? `<button class="lk" data-act="geTodos">${this.sel.gt ? 'Mostrar menos' : `Ver os ${todos.length} amigos`}</button>` : ''}</div>
      <div class="am"><h3>Quem está na frente</h3>${this.seg('geQual', q, [['dia', 'Hoje'], ['sem', 'Semana'], ['rec', 'Recordes']])}${R ? this.seg('geRec', this.sel.gr || 'trave', [['trave', 'Travessão'], ['gol', 'Goleiro'], ['jog', 'Jogadas'], ['sobre', 'Sobrevivência'], ['emba', 'Embaixadinhas']], 'cinco') + this.tuLinhas(t, this.sel.gr || 'trave') : `<p class="sub">${lug ? `Você está em ${lug}º de ${t.membros.length}.` : q === 'dia' ? 'Bata as cinco cobranças de hoje para entrar na tabela.' : 'A semana vai de segunda a domingo. Jogue o desafio do dia para somar.'}</p>${this.tuLinhas(t, q)}`}
        ${q === 'sem' && c ? `<p><strong>${c.eu ? 'Você ganhou' : `${esc(c.nome)} ganhou`} a semana passada</strong>, com ${c.g} ${c.g === 1 ? 'gol' : 'gols'}.</p>` : ''}<p class="sub">Toque num nome para ver o craque e desafiar.</p></div>` : ''}
      <div class="am"><h3>Adicionar amigo</h3><form id="fgb" class="bu"><span class="ar"><i>@</i><input id="geB" type="text" maxlength="24" aria-label="Apelido do amigo" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="search" placeholder="apelido"></span><button class="btn blue" type="submit">Buscar</button></form><div id="geR" role="status"></div>
        <p class="sub">O seu é <strong class="cod">@${a}</strong>. Mande para quem você quer aqui.</p><button class="btn alt" data-act="geManda">Mandar meu convite</button></div>
      ${l?.mandei.length ? `<div><h3>Esperando resposta</h3><ol class="rk ge">${l.mandei.map((x) => linha(x, `<button data-act="geTira" data-v="${x.apelido}">Cancelar</button>`)).join('')}</ol></div>` : ''}
      ${l?.bloqueei.length ? `<details class="grs"><summary>Bloqueados</summary><ol class="rk ge">${l.bloqueei.map((x) => linha(x, `<button data-act="geSolta" data-v="${x.apelido}">Desbloquear</button>`)).join('')}</ol></details>` : ''}
      ${gente.falhou ? '<p class="sub" role="status" style="margin:0">Sem conexão. Esta é a última lista que chegou aqui.</p>' : ''}${gente.d.senha ? '' : '<p class="sub" style="margin:0">Sua conta ainda não tem senha. Crie em Ajustes para não perder os amigos se trocar de aparelho.</p>'}`, am.length && !dia.feito() ? { foot: `<button class="btn" data-act="open" data-v="dia">${dia.meio() ? 'Continuar o desafio do dia' : 'Jogar o desafio do dia'}</button>` } : {});
    $('#fgb').onsubmit = (e) => { e.preventDefault(); this.geBusca(); }; if (vindo) $('.pb').scrollTop = rol; else if (Date.now() - gente.ult > 10000) gente.atualiza();
  },
  geTodos() { this.sel.gt = !this.sel.gt; this.geScreen(true); },
  geQual(v) { this.sel.gq = v; this.geScreen(); }, geRec(v) { this.sel.gr = v; this.geScreen(); },
  geDiz(t) { const e = $('#ctE'); if (e) e.textContent = t; },
  async geApelida(a, b) { if (!serve(a)) return this.geDiz(erroConta({ message: 'invalido' })); b.disabled = true; this.geDiz(''); try { await gente.apelida(a); if (b.isConnected) this.geScreen(); } catch (e) { b.disabled = false; this.geDiz(erroConta(e)); } },
  // faz e redesenha; se der errado, conta no próprio botão
  async geFaz(p, b) { b.disabled = true; try { await p; if (b.isConnected) this.geScreen(true); } catch (e) { if (b.isConnected) { b.disabled = false; this.toasts([{ kind: 'info', t: recusa(e) }]); } } },
  geAceita(a, b) { return this.geFaz(gente.responde(a, true), b); }, geRecusa(a, b) { return this.geFaz(gente.responde(a, false), b); }, geTira(a, b) { return this.geFaz(gente.tira(a, 'tira'), b); }, geSolta(a, b) { return this.geFaz(gente.tira(a, 'solta'), b); }, geDispensa(c, b) { return this.geFaz(gente.dispensa(c), b); },

  // ───── procurar ─────
  async geBusca() {
    const t = arroba($('#geB').value), r = $('#geR'); if (!serve(t)) { r.innerHTML = '<p class="sub">Digite pelo menos 3 letras do apelido.</p>'; return; } r.innerHTML = '<p class="sub">Buscando…</p>';
    try { const l = await gente.busca(t); if (!r.isConnected) return; const B = { '': (x) => `<button class="sim" data-act="gePede" data-v="${x.apelido}">Adicionar</button>`, chegou: (x) => `<button class="sim" data-act="gePede" data-v="${x.apelido}">Aceitar</button>`, mandei: () => 'Pedido enviado', amigo: () => 'Na sua lista', eu: () => 'É você' }; r.innerHTML = l.length ? `<ol class="rk ge">${l.map((x) => linha(x, (B[x.estado] || B[''])(x))).join('')}</ol>` : `<p class="sub">Ninguém com @${esc(t)}. Confira o apelido com seu amigo.</p>`; }
    catch (e) { if (r.isConnected) r.innerHTML = `<p class="sub">${recusa(e)}</p>`; }
  },
  async gePede(a, b) { b.disabled = true; try { await gente.pede(a); if (b.isConnected) { if (gente.amigo(a)) return this.geScreen(true); b.parentElement.textContent = 'Pedido enviado'; } } catch (e) { b.disabled = false; this.toasts([{ kind: 'info', t: recusa(e) }]); } },
  geManda(_, b) { return this.compartilha(`Me adiciona no Na gaveta! Meu apelido é @${gente.d.apelido}.`, gente.link(gente.d.apelido), b); },

  // ───── convite por link ─────
  async geConvite(a) {
    this.linkA = ''; this.modal('<h2>Convite</h2><p role="status">Procurando o seu amigo…</p><div class="acts"><button class="btn alt" data-act="closeModal">Cancelar</button></div>', () => this.closeModal()); const box = $('.box'); let x;
    try { x = (await gente.busca(a)).find((y) => y.apelido === a); if (!x) throw new Error('nao_existe'); } catch (e) { if (!box.isConnected || $('#modal').hidden) return; return this.modal(`<h2>Não abriu</h2><p>${recusa(e)}</p><div class="acts">${e.message === 'nao_existe' ? '' : `<button class="btn" data-act="geTenta" data-v="${a}">Tentar de novo</button>`}<button class="btn alt" data-act="closeModal">Fechar</button></div>`, () => this.closeModal()); }
    if (!box.isConnected || $('#modal').hidden) return; if (x.estado === 'eu' || x.estado === 'amigo') { this.closeModal(); return this.geVai(); } const sem = !gente.d.apelido;
    this.modal(`<h2>Adicionar ${esc(x.nome)}</h2><p><strong>@${x.apelido}</strong>, nível ${+x.nv || 1}${x.clube ? `, ${esc(x.clube)}` : ''}.</p><form id="fgc" class="opt">${sem ? `<p class="sub" style="margin:0">Escolha o seu apelido, para vocês se acharem.</p>${campoApelido()}${this.tuCampo()}` : ''}<p class="erro" id="ctE" role="alert"></p><button class="btn" type="submit">${x.estado === 'chegou' ? 'Aceitar o pedido' : 'Mandar pedido'}</button></form><div class="acts">${sem ? '<button class="btn alt" data-act="ctEntra">Já tenho conta</button>' : ''}<button class="btn alt" data-act="closeModal">Agora não</button></div>`, () => this.closeModal()); this.amLiga();
    const f = $('#fgc'), b = $('button[type=submit]', f); f.onsubmit = async (e) => { e.preventDefault(); this.amNomeia(); const v = sem && !gente.d.apelido && arroba($('#ctA').value); if (v !== false && !serve(v)) return this.geDiz(erroConta({ message: 'invalido' })); b.disabled = true; this.geDiz(''); try { if (v) await gente.apelida(v); await gente.pede(a); if (b.isConnected) { this.closeModal(); this.geVai(); this.toasts([{ kind: 'info', t: gente.amigo(a) ? `Você e ${esc(x.nome)} são amigos` : `Pedido mandado para ${esc(x.nome)}` }]); } } catch (r) { b.disabled = false; this.geDiz(recusa(r)); } };
  },
  geTenta(a) { this.geConvite(a); }, geVai() { this.sel.aba = 'gente'; this.stack = []; this.open('amigo'); },

  // ───── cartão do amigo ─────
  async geVe(a) {
    const t = gente.tabela(), m = t?.membros.find((x) => x.apelido === a), eu = { ...t?.membros.find((x) => x.eu), ...gente.resumo() }; if (!m) return; const k = m.carr, h = dia.hoje(), T = (n) => `${n} ${n === 1 ? 'título' : 'títulos'}`;
    const L = COMP.filter(([c]) => m[c] || eu[c]).map(([c, n]) => `<tr><th scope="row">${n}</th><td class="${(eu[c] || 0) > (m[c] || 0) ? 'g' : ''}">${fmt(eu[c] || 0)}</td><td class="${(m[c] || 0) > (eu[c] || 0) ? 'g' : ''}">${fmt(m[c] || 0)}</td></tr>`).join('');
    this.geA = a; const corpo = () => this.modal(`<h2>${esc(m.nome)}</h2><p>@${m.apelido}${m.clube ? `, ${esc(m.clube)}` : ''}. ${gente.estado(a) ? '' : m.visto === h ? 'Jogou hoje.' : `Jogou pela última vez em ${m.visto.split('-').reverse().slice(0, 2).join('/')}.`}</p><p class="cve">${estado(a)}</p>${k?.clube ? `<p>Na carreira, ${k.q === 'g' ? 'goleiro' : 'atacante'} do ${esc(k.clube)} em ${k.ano}${k.t ? `, com ${T(k.t)}` : ''}.</p>` : ''}<button class="btn" data-act="vvChama" data-v="${a}">Jogar ao vivo</button><div class="two"><button class="btn alt" data-act="geDesafia" data-v="${a}">Desafiar</button><button class="btn alt" data-act="cvAbre" data-v="${a}">Conversar</button></div><table class="cmp"><thead><tr><td></td><th scope="col">Você</th><th scope="col">${esc(m.nome)}</th></tr></thead><tbody>${L}</tbody></table><div class="two"><button class="btn alt" data-act="geDesfaz" data-v="tira">Desfazer amizade</button><button class="btn alt" data-act="geDesfaz" data-v="bloqueia">Bloquear</button></div><p class="sub" id="geX" role="status"></p><div class="acts"><button class="btn blue" data-act="closeModal">Fechar</button></div>`, () => this.closeModal(), !!this.vis);
    corpo(); const box = $('.box'); try { const e = doAmigo(await gente.visual(a)); if (!e || !box.isConnected || $('#modal').hidden || $('[data-sim]', box)) return; $('#panel').hidden = true; this.visVolta = true; this.vis = true; corpo(); this.visita(e); } catch { /* sem o craque, o cartão basta */ }
  },
  // o primeiro toque pergunta, o segundo faz
  async geDesfaz(como, b) { if (!b.dataset.sim) { b.dataset.sim = 1; b.textContent = como === 'tira' ? 'Desfazer mesmo' : 'Bloquear mesmo'; $('#geX').textContent = 'A conversa de vocês também é apagada.'; return; } b.disabled = true; try { await gente.tira(this.geA, como); if (b.isConnected) { this.closeModal(); this.geScreen(); } } catch (e) { b.disabled = false; this.toasts([{ kind: 'info', t: recusa(e) }]); } },
  geDesafia(a) { this.closeModal(); if (this.stack[this.stack.length - 1] === 'conversa') this.stack.pop(); (this.sel.am ||= { modo: 'pen', nivel: 1 }).para = a; this.sel.aba = 'desafio'; this.amScreen(); $('.pb').scrollTop = 0; },
  geJoga(c) { const x = gente.d.lista?.desafios.find((y) => y.codigo === c); if (x) amigo.de[c] = x.apelido; this.stack = []; this.home(); this.amAbre(c); },
};
