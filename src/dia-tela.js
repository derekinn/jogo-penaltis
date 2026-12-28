// Telas do desafio do dia. Entram na interface por Object.assign em ui.js.
import { dia, doDia, somaDias, semana, MARCOS, marco } from './dia.js';
import { gols, N } from './amigo.js';
import { keeperById, SHOP, WEATHERS } from './data.js';
import { LEVELS } from './keeper.js';
import { store } from './store.js';
import { $, fmt } from './util.js';

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], curta = (d) => d.slice(8) + '/' + d.slice(5, 7);
const bolas = (l) => `<span class="dots">${Array.from({ length: N }, (_, i) => `<i class="${l[i] === '1' ? 'g' : l[i] === '0' ? 'x' : ''}"></i>`).join('')}</span>`;
const dias = (n) => (n === 1 ? '1 dia' : n + ' dias'), hora = (m) => (m >= 60 ? `${(m / 60) | 0} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);

const peca = (m) => (m?.i ? store.item(...m.i) : null), oque = (m) => { const i = peca(m); return `${i ? `${m.i[0] === 'ball' ? 'a bola' : 'a chuteira'} ${i.name} e ` : ''}${fmt(m.c)} moedas`; };
export const telaDia = {
  diaInicia() {
    const ve = () => { if (!/[#&]dia\b/.test(location.hash)) return; history.replaceState(null, '', location.pathname + location.search + (location.hash.startsWith('#debug') ? '#debug' : '')); if (!this.g.ses && $('#modal').hidden) { this.stack = []; this.open('dia'); } };
    addEventListener('hashchange', ve); ve(); document.addEventListener('visibilitychange', () => { if (document.hidden || this.g.ses) return; this.diaCartao(); if (this.stack[this.stack.length - 1] === 'dia' && $('#modal').hidden) this.diaScreen(); });
  },
  // cartão do menu
  diaCartao() {
    const d = dia.hoje(), f = dia.feito(d), m = dia.meio(d), q = dia.seq(d), t = f ? `Você fez ${gols(f.l)} de ${N}` : m ? `Volte à cobrança ${m.l.length + 1} de ${N}` : doDia(d).nome;
    const b = $('#hoje'); b.className = f ? 'feito' : ''; b.innerHTML = `<span><b>Desafio do dia</b><small>${t}</small></span>${q > 1 ? `<em aria-label="${dias(q)} seguidos">${q}<i>dias</i></em>` : ''}`;
  },
  diaScreen() {
    const d = dia.hoje(), c = doDia(d), f = dia.feito(d), m = dia.meio(d), q = dia.seq(d), o = dia.s(), am = doDia(somaDias(d, 1)), px = dia.proximo(d); c.d = d;
    const ult = Array.from({ length: 7 }, (_, i) => somaDias(d, i - 6)), pens = c.spots.filter((s) => s.z === 11).length, fal = N - pens, tipo = [pens && `${pens} pênalti${pens > 1 ? 's' : ''}`, fal && `${fal} falta${fal > 1 ? 's' : ''}`].filter(Boolean).join(' e ');
    this.g.menu('stadium'); this.panel('Desafio do dia', `<div class="dd"><h3>${c.nome}</h3><p class="sub">Nº ${c.n}, ${DIAS[semana(d)]}, ${curta(d)}</p>${f ? `<div class="res"><b>${gols(f.l)} de ${N}</b>${bolas(f.l)}<span>${fmt(f.p)} pontos</span></div>` : `<p>${c.desc}</p>${m ? `<div class="res">${bolas(m.l)}<span>Você parou na cobrança ${m.l.length + 1}.</span></div>` : ''}`}</div>
      <div><h3>Últimos sete dias</h3><ol class="sem">${ult.map((x) => { const h = dia.feito(x); return `<li class="${h ? 'sim' : ''} ${x === d ? 'hj' : ''}" aria-label="${DIAS[semana(x)]}: ${h ? `${gols(h.l)} de ${N}` : 'não jogou'}"><b>${h ? gols(h.l) : ''}</b><small>${x === d ? 'hoje' : DIAS[semana(x)].slice(0, 3)}</small></li>`; }).join('')}</ol></div>
      ${this.rsCartao()}<div><h3>Prêmios da sequência</h3><ol class="marcos">${MARCOS.map((m) => { const i = peca(m), ok = i ? store.has(...m.i) : q >= m.q; return `<li class="${ok ? 'sim' : ''} ${m.q === px.q ? 'vez' : ''}"><b>${m.q}<small>dias</small></b><span>${i ? `${m.i[0] === 'ball' ? 'Bola' : 'Chuteira'} ${i.name}<br>` : ''}${fmt(m.c)} moedas</span></li>`; }).join('')}</ol><p class="sub" style="margin:8px 0 0">${q ? `Você está há ${dias(q)}${q > 1 ? ' seguidos' : ''}. ` : ''}${px.falta === 1 ? `${f ? 'Amanhã' : 'Hoje'} você ganha` : `Faltam ${dias(px.falta)} para ganhar`} ${oque(px)}.</p></div>
      <div class="kv"><div><span>Cobranças</span><b>${tipo}</b></div><div><span>Goleiro</span><b>${keeperById(c.keeper).name}, ${LEVELS[c.nivel].name.toLowerCase()}</b></div><div><span>Estádio</span><b>${SHOP.stadium.find((s) => s.id === c.env.stadium).name}</b></div><div><span>Tempo</span><b>${WEATHERS.find((w) => w.id === c.env.weather).name}</b></div></div>
      <div class="kv"><div><span>Dias seguidos</span><b>${q}</b></div><div><span>Melhor sequência</span><b>${o.rec}</b></div></div>
      <p class="sub" style="margin:0">${f ? `Amanhã: ${am.nome}. Sai em ${hora(dia.falta())}.` : 'As cobranças são as mesmas para todo mundo e só vale a primeira tentativa. Quem joga todo dia ganha mais moedas.'}</p>`, { foot: f ? `<button class="btn" data-act="diaManda" data-v="${d}">Mandar o resultado</button>` : `<button class="btn" data-act="diaBate">${m ? 'Continuar' : `Bater as ${N} cobranças`}</button>` });
  },
  diaBate() { const d = dia.hoje(); if (dia.feito(d)) return this.diaScreen(); this.play({ kind: 'dia', dd: doDia(d) }); },
  diaOver(g, ganho) {
    if (g.ses.dd.ct) return this.cmOver(g, ganho);
    const s = g.ses, d = s.dd.d, q = dia.seq(d), am = doDia(somaDias(d, 1)), M = marco(q), px = dia.proximo(d);
    this.modal(`<h2>${['Hoje não entrou', 'Um para contar', 'Dois na conta', 'Bom resultado', 'Que dia!', 'Dia perfeito!'][s.goals]}</h2><div class="res"><b>${s.goals} de ${N}</b>${bolas(s.eu)}<span>${fmt(s.points)} pontos</span></div>${ganho}${M ? `<p><strong>${dias(q)} seguidos! Você ganhou ${oque(M)}.</strong></p>` : ''}<p>${q > 1 && !M ? `${dias(q)} seguidos. ` : ''}Amanhã: ${am.nome}. ${px.falta === 1 ? 'Volte e ganhe' : `Faltam ${dias(px.falta)} para ganhar`} ${oque(px)}.</p>${this.tuDia()}${this.rsDia()}<div class="acts"><button class="btn" data-act="diaManda" data-v="${d}">Mandar o resultado</button>${this.vdBotao()}<button class="btn alt" data-act="amSai">Voltar ao menu</button></div>`, () => this.amSai(), true); this.tuDepois(); this.rsDepois();
  },
  diaManda(d, b) {
    const f = dia.feito(d), q = dia.seq(d); if (!f) return;
    return this.compartilha(`Na gaveta, desafio do dia ${curta(d)}: ${doDia(d).nome}\n${[...f.l].map((c) => (c === '1' ? '🟢' : '🔴')).join('')} ${gols(f.l)} de ${N}, ${fmt(f.p)} pontos${q > 1 ? `\n${dias(q)} seguidos` : ''}\n`, 'https://golnagaveta.vercel.app/#dia', b);
  },
};
