// Telas do álbum: páginas, figurinha de perto e abertura do pacotinho. Entra na interface por Object.assign em ui.js.
import { album, FIGS, PAGINAS, TOTAL, RARO, CUSTO, POR_PACOTE } from './album.js';
import { FOLHA } from './album-fotos.js';
import { store } from './store.js';
import { trocas } from './trocas.js';
import { gente } from './gente.js';
import { nuvem } from './nuvem.js';
import { escudoImg } from './temporada-tela.js';
import { sfx } from './audio.js';
import { vibra } from './vibra.js';
import { $, $$, esc, fmt } from './util.js';

const num = (n) => String(n + 1).padStart(2, '0'), conta = (n, um, mais) => `${n} ${n === 1 ? um : mais}`, pac = (n) => conta(n, 'pacotinho', 'pacotinhos');
const TACA = '<svg viewBox="0 0 60 74" aria-hidden="true"><path d="M17 8h26v20a13 13 0 0 1-26 0zM17 13H8c0 11 4 16 11 17M43 13h9c0 11-4 16-11 17" fill="#ffd84d" stroke="#8a5a00" stroke-width="3" stroke-linejoin="round"/><path d="M26 40h8v10h-8zM18 50h24v6H18zM14 56h32v9H14z" fill="#e9a90c" stroke="#8a5a00" stroke-width="3" stroke-linejoin="round"/><path d="M23 12v15" stroke="#fff6d0" stroke-width="4" stroke-linecap="round"/></svg>';
// as fotos vêm numa folha só, na ordem das quatro primeiras páginas do álbum
let folha = false; const poeFolha = () => { if (folha) return; folha = true; const e = document.createElement('style'); e.textContent = `.fgf{background-image:url(${FOLHA.src});background-size:${FOLHA.col * 100}% ${FOLHA.lin * 100}%}`; document.head.append(e); };
const lugar = (n) => `background-position:${(n % FOLHA.col) / (FOLHA.col - 1) * 100}% ${Math.floor(n / FOLHA.col) / (FOLHA.lin - 1) * 100}%`;

export const telaAlbum = {
  alSelo() { const n = album.pacotes() + trocas.chegaram().length; return n ? `<em>${n}</em>` : ''; },
  // o desenho da figurinha, sem botão
  alArte(f, ok = true) {
    poeFolha(); let m = ''; if (!ok) m = `<i class="fgv">${num(f.n)}</i>`; else if (f.k === 'time') { const c = f.clube; m = `<i class="fge" style="background:linear-gradient(118deg,${c.a} 0 52%,${c.b} 52%)"><img alt="" src="${escudoImg(c, 132)}"></i>`; } else if (f.k === 'eu') m = `<i class="fge" style="background:#ffd21f"><img class="fgr" alt="" src="${this.g.retrato('b', '#ffd21f')}"></i>`; else if (f.k === 'taca') m = `<i class="fge" style="background:radial-gradient(circle at 50% 40%,#5b7bff,#0b1445)">${TACA}</i>`; else m = `<i class="fgf" style="${lugar(f.n)}"></i>`;
    return `<span class="fg r${f.r}${ok ? '' : ' falta'}">${m}<b>${ok ? esc(f.k === 'eu' ? store.s.equip.name || f.nome : f.nome) : esc(f.nome)}</b></span>`;
  },
  alPagina(i) { return PAGINAS[i].L.map((f) => { const q = album.tem(f.n); return `<button class="fgb" data-act="alVe" data-v="${f.n}" aria-label="${num(f.n)}, ${esc(f.nome)}, ${q ? (q > 1 ? `colada, ${conta(q - 1, 'repetida', 'repetidas')}` : 'colada') : 'falta'}">${this.alArte(f, q > 0)}${q > 1 ? `<em>+${q - 1}</em>` : ''}</button>`; }).join(''); },
  albumScreen() {
    this.g.menu('stadium'); const i = Math.min(this.alP ??= 0, PAGINAS.length - 1), P = PAGINAS[i], c = album.coladas(), n = album.pacotes(), d = album.daPagina(i), r = album.sobras(), paga = !!(album.s().pg & (1 << i)), k = album.faltaPartidas();
    const proximo = album.primeiraHoje() ? 'A primeira partida de hoje dá um pacotinho.' : `${k === 1 ? 'Falta 1 partida' : `Faltam ${k} partidas`} para o próximo pacotinho.`;
    this.panel('Álbum', `<div class="altop"><div><b>${c}<small> de ${TOTAL}</small></b><span>${r ? conta(r, 'repetida', 'repetidas') : 'figurinhas coladas'}</span></div><div class="bar"><i style="width:${c / TOTAL * 100}%"></i></div></div>
      ${this.alPedidos()}<button class="alp" data-act="alAbre" ${n ? '' : 'disabled'}><i class="pct" aria-hidden="true"></i><span><b>${n ? `Abrir ${n === 1 ? 'pacotinho' : `pacotinho (${n})`}` : 'Nenhum pacotinho'}</b><small>${n ? `${POR_PACOTE} figurinhas em cada um` : proximo}</small></span></button>
      <div class="alh"><h3>${P.nome}</h3><span>${d} de ${P.L.length}</span></div><div class="figs">${this.alPagina(i)}</div>
      <p class="sub" style="margin:0">${paga ? `Página completa. Você ganhou ${fmt(P.c)} moedas.` : `Complete a página e ganhe ${fmt(P.c)} moedas.`} ${n ? proximo : ''}</p>${this.alPremios()}
      <div><h3>Como ganhar pacotinhos</h3><div class="kv"><div><span>Primeira partida do dia</span><b>1</b></div><div><span>A cada 3 partidas</span><b>1</b></div><div><span>Desafio do dia</span><b>1</b></div><div><span>Fase nova de um evento</span><b>1</b></div></div></div>`,
    { full: true, tabs: `<div class="tabs" role="tablist">${PAGINAS.map((p) => `<button role="tab" data-act="alAba" data-v="${p.i}" aria-selected="${p.i === i}">${p.curto}${album.daPagina(p.i) === p.L.length ? '<i class="pt" title="Completa"></i>' : ''}</button>`).join('')}</div>` });
    if (Date.now() - trocas.ult > 8000) trocas.sobe(); $('.tabs [aria-selected=true]', $('#panel'))?.scrollIntoView({ block: 'nearest', inline: 'center' });
  },
  // ───── trocas com amigos ─────
  alInicia() {
    trocas.mudou = () => {
      if (this.g?.ses) return; for (const t of trocas.novas.splice(0).slice(-3)) this.toasts([{ kind: 'info', t: `Troca feita com ${esc(t.nome)}: chegou ${esc(FIGS[t.recebo]?.nome || 'uma figurinha')}` }]); if (trocas.fechou) { const r = trocas.fechou; trocas.fechou = null; this.alFesta(r); if (r.ev.length) this.toasts(r.ev); }
      if (!this.stack.length) { const b = $('#nav [data-v=album]'); if (b) b.innerHTML = 'Álbum' + this.alSelo(); } else if (this.stack[this.stack.length - 1] === 'album' && $('#modal').hidden && $('#pacote').hidden) { const y = $('.pb')?.scrollTop; this.render(); $('.pb').scrollTop = y; }
    }; trocas.iniciar();
  },
  alGuarda() { return trocas.guarda(); },
  alMini(n) { const f = FIGS[n]; return f ? `<span class="mini">${this.alArte(f)}</span>` : ''; },
  alPedidos() {
    const c = trocas.chegaram().filter((t) => FIGS[t.dou] && FIGS[t.recebo]), m = trocas.mandei().filter((t) => FIGS[t.dou] && FIGS[t.recebo]);
    return c.map((t) => `<div class="am novo trc"><h4>${esc(t.nome)} quer trocar</h4><div class="trf"><span>${this.alMini(t.recebo)}<small>Você recebe${album.tem(t.recebo) ? '' : ' (falta!)'}</small></span><b aria-hidden="true">⇄</b><span>${this.alMini(t.dou)}<small>Você dá</small></span></div><div class="two"><button class="btn" data-act="alSim" data-v="${t.id}" ${album.sobra(t.dou) ? '' : 'disabled'}>Trocar</button><button class="btn alt" data-act="alNao" data-v="${t.id}">Recusar</button></div></div>`).join('') + (m.length ? `<details class="grs"><summary>${m.length === 1 ? '1 pedido esperando' : m.length + ' pedidos esperando'}</summary><ol class="rk ge">${m.map((t) => `<li><b>${esc(FIGS[t.recebo].nome)}<small>de ${esc(t.nome)}, por ${esc(FIGS[t.dou].nome)}</small></b><span><button data-act="alNao" data-v="${t.id}">Cancelar</button></span></li>`).join('')}</ol></details>` : '');
  },
  alErro(e) { return { sem_repetida: 'Essa repetida já está prometida ou não existe mais.', ele_nao_tem: 'Seu amigo não tem mais essa repetida.', sumiu: 'Esse pedido não vale mais.', muitas: 'Você já tem 20 pedidos esperando.', nao_amigo: 'Vocês não são mais amigos no jogo.', devagar: 'Muitos pedidos seguidos. Espere alguns minutos.' }[e.message] || 'Não deu para falar com a nuvem. Confira a internet e tente de novo.'; },
  async alResp(id, sim, b) { b.disabled = true; try { await trocas.responde(+id, sim); if (sim) sfx.coin(3); } catch (e) { this.toasts([{ kind: 'info', t: this.alErro(e) }]); } if (b.isConnected) trocas.mudou(); },
  alSim(id, b) { return this.alResp(id, true, b); }, alNao(id, b) { return this.alResp(id, false, b); },
  // na figurinha que falta: quem tem repetida
  alAmigos(f) {
    const e = $('#alAmigos'); if (!e || album.tem(f.n) || !nuvem.ligada) return; if (!gente.d.apelido) { e.innerHTML = '<p class="sub">Com um apelido, em Amigos, dá para trocar com os seus amigos.</p>'; return; }
    const L = trocas.quemTem(f.n), ja = trocas.mandei().filter((t) => t.recebo === f.n).map((t) => t.com); e.innerHTML = L.length ? `<h3>Quem tem repetida</h3><ol class="rk ge">${L.slice(0, 6).map((x) => `<li><i style="background:${/^#[0-9a-f]{6}$/i.test(x.cor) ? x.cor : '#1533b5'}"></i><b>${esc(x.nome)}</b><span>${ja.includes(x.apelido) ? 'Pedido mandado' : `<button class="sim" data-act="alPede" data-v="${x.apelido}">Pedir</button>`}</span></li>`).join('')}</ol>` : gente.amigos().length ? '<p class="sub">Nenhum amigo tem esta repetida agora.</p>' : '';
  },
  alPede(a) {
    const n = this.alN, x = gente.amigo(a), L = trocas.oferta(a).filter((o) => FIGS[o.n] && o.n !== n).slice(0, 24); if (!x) return; this.alA = a;
    this.modal(`<h2>O que você dá?</h2><p>${L.length ? `Escolha uma repetida sua para trocar por <strong>${esc(FIGS[n].nome)}</strong> com ${esc(x.nome)}.` : 'Você ainda não tem repetidas livres para oferecer.'}</p><div class="figs esc">${L.map((o) => `<button class="fgb" data-act="alManda" data-v="${o.n}" aria-label="${esc(FIGS[o.n].nome)}${o.falta ? ', falta no álbum dele' : ''}">${this.alArte(FIGS[o.n])}${o.falta ? '<em>falta</em>' : ''}</button>`).join('')}</div>${L.some((o) => o.falta) ? `<p class="sub">As marcadas faltam no álbum de ${esc(x.nome)}.</p>` : ''}<div class="acts"><button class="btn alt" data-act="alVe" data-v="${n}">Voltar</button></div>`, () => this.alVe(n));
  },
  async alManda(v, b) { const n = this.alN, x = gente.amigo(this.alA); b.disabled = true; try { await trocas.propoe(this.alA, +v, n); if (!b.isConnected) return; this.closeModal(); this.toasts([{ kind: 'info', t: `Pedido mandado para ${esc(x?.nome || '')}` }]); this.render(); } catch (e) { b.disabled = false; this.toasts([{ kind: 'info', t: this.alErro(e) }]); } },

  alAba(v) { this.alP = +v; this.lastT = ''; this.render(); },
  alPremios() { return `<div><h3>Prêmios do álbum</h3><div class="teams">${[['boots', 'figurinha'], ['ball', 'colecao']].map(([c, id]) => { const i = store.item(c, id), [v, n] = store.anda(i), ok = store.has(c, id); return `<button data-act="verPeca" data-v="${c}:${id}"><i class="av" style="background:linear-gradient(120deg,${i.a || '#ffd21f'} 50%,${i.b || '#1533b5'} 50%)"></i><span>${c === 'ball' ? 'Bola' : 'Chuteira'} ${i.name}<small>${ok ? 'Já é sua. Toque para usar.' : `${i.premio}: ${v} de ${n}`}</small></span></button>`; }).join('')}</div></div>`; },
  // uma figurinha de perto
  alVe(v) {
    const f = FIGS[+v], q = album.tem(f.n), g = this.alGuarda(), L = !q && album.paga(f.n, g), livre = album.sobras() - Object.values(g || {}).reduce((a, b) => a + b, 0); this.alN = f.n;
    this.modal(`<div class="alv">${this.alArte(f, q > 0)}<div><h2>${esc(f.k === 'eu' && q ? store.s.equip.name || f.nome : f.nome)}</h2><p class="sub">Nº ${num(f.n)}, ${RARO[f.r].toLowerCase()}</p>${f.sub ? `<p><strong>${esc(f.sub)}</strong></p>` : ''}</div></div>${q && f.txt ? `<p>${esc(f.txt)}</p>` : ''}
      ${q ? `<p>${q > 1 ? `Você tem ${conta(q - 1, 'repetida', 'repetidas')}.` : 'Colada no álbum. Nenhuma repetida.'}</p>` : `<p>${L ? `Troque ${CUSTO[f.r]} repetidas por ela.` : `Falta no seu álbum. Com ${CUSTO[f.r]} repetidas você troca por ela. Livres: ${Math.max(0, livre)}.`}</p>`}
      <div id="alAmigos"></div><div class="acts">${L ? `<button class="btn" data-act="alTroca" data-v="${f.n}">Trocar ${CUSTO[f.r]} repetidas</button>` : ''}<button class="btn alt" data-act="closeModal">Fechar</button></div>`, () => this.closeModal()); this.alAmigos(f);
  },
  alTroca(v) { const r = album.troca(+v, this.alGuarda()); if (!r) return this.alVe(v); sfx.level(); trocas.ult = 0; this.closeModal(); this.render(); this.alFesta(r); this.toasts([{ kind: 'info', t: `${FIGS[+v].nome} no álbum` }, ...r.ev]); },
  alFesta(r) { if (r.paginas.length) { sfx.cheer(0.9); vibra.faz('vitoria'); this.toasts(r.paginas.map((p) => ({ kind: 'coin', c: p.c, t: `Página completa: ${p.nome}` }))); } },

  // ───── pacotinho ─────
  // no fim da partida: quem ganhou pacotinho já pode abrir ali mesmo
  alFim(s) { const n = album.pacotes(); return n && s.pacotes ? `<button class="alp fim" data-act="alAbre"><i class="pct" aria-hidden="true"></i><span><b>Você ganhou ${s.pacotes === 1 ? 'um pacotinho' : pac(s.pacotes)}</b><small>${n > s.pacotes ? `${n} para abrir` : 'Toque para abrir'}</small></span></button>` : ''; },
  // a camada do pacotinho fica por cima de tudo: o resultado da partida continua intacto embaixo
  alAbre() {
    const r = album.abre(); if (!r) return this.alSai(); const e = $('#pacote'), n = album.pacotes(); this.alR = r; clearTimeout(this.alT); e.hidden = false; sfx.kick(0.5, true); vibra.faz('toque');
    e.innerHTML = `<div class="pcx" role="dialog" aria-modal="true" aria-label="Pacotinho aberto"><div class="pfgs">${r.figs.map(({ n: k, nova }, i) => { const f = FIGS[k]; return `<div class="pfg r${f.r}" style="--i:${i}"><div class="pcv"><i class="pcc"></i>${this.alArte(f)}</div><small>${nova ? '<b>Nova!</b>' : `Repetida${album.tem(k) > 2 ? ` (${album.tem(k) - 1})` : ''}`}</small></div>`; }).join('')}</div><p role="status">${r.paginas.length ? `Página completa: ${r.paginas.map((p) => p.nome).join(' e ')}!` : `${album.coladas()} de ${TOTAL} no álbum`}</p><div class="acts">${n ? `<button class="btn" data-act="alAbre">Abrir outro (${n})</button>` : ''}<button class="btn ${n ? 'alt' : ''}" data-act="alSai">${n ? 'Agora não' : 'Continuar'}</button></div></div>`;
    r.figs.forEach(({ n: k, nova }, i) => setTimeout(() => { if (this.alR !== r || e.hidden) return; FIGS[k].r === 2 ? sfx.level() : nova ? sfx.coin(2) : sfx.tick(0.5); }, 420 + i * 380));
    this.alT = setTimeout(() => { this.alFesta(r); if (r.ev.length) this.toasts(r.ev); }, 1700); $('.acts button', e).focus({ preventScroll: true });
  },
  alSai() { const e = $('#pacote'); e.hidden = true; e.innerHTML = ''; this.alR = null; trocas.ult = 0; const n = album.pacotes(); for (const b of $$('.alp.fim')) n ? ($('b', b).textContent = `Você ainda tem ${pac(n)}`, $('small', b).textContent = 'Toque para abrir') : b.remove(); this.wallet(); if (this.stack[this.stack.length - 1] === 'album' && $('#modal').hidden) this.render(); },
};
