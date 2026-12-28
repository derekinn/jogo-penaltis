// Tela do evento da vez. Entra na interface por Object.assign em ui.js.
import { eventos, EVENTOS, rivalDe } from './eventos.js';
import { store } from './store.js';
import { dia } from './dia.js';
import { $, fmt } from './util.js';

const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], data = (d) => `${+d.slice(8)} de ${MES[+d.slice(5, 7) - 1]}`, CAT = { ball: 'Bola', trail: 'Rastro', boots: 'Chuteira', gloves: 'Luva' };
const resta = (x) => { const n = eventos.dias(dia.hoje(), x.ate); return n < 1 ? 'Último dia' : n === 1 ? 'Acaba amanhã' : `Acaba em ${n} dias`; };

export const telaEventos = {
  tpDiz() { const x = eventos.agora(); if (!x) { const p = eventos.proximo(); return `${p.e.nome} começa em ${data(p.de)}`; } const n = eventos.meu(x).s.filter(Boolean).length; return n === 3 ? `Completo. ${resta(x)}` : `${resta(x)}. ${n} de 3 fases`; },
  // faixa colorida no alto da tela Jogar, só enquanto dura
  tpFaixa() { const x = eventos.agora(); return x ? `<button class="tpf" data-act="open" data-v="evento" style="--a:${x.e.cores[0]};--b:${x.e.cores[1]};--c:${x.e.cores[2]}"><span><b>${x.e.nome}</b><small>${this.tpDiz()}</small></span><i>Ver</i></button>` : ''; },
  tpMenu() { const x = eventos.agora(), e = $('#jogar small'); if (e) e.textContent = x && eventos.meu(x).s.some((n) => !n) ? `Evento: ${x.e.nome}. ${resta(x)}` : 'Pênaltis, faltas, carreira, copa e mais'; },
  tpRival() { return rivalDe(store.s.equip.clube); },
  tpPeca(x) { const [c, id] = x.e.peca, i = store.item(c, id), tem = store.has(c, id); return `<div class="teams"><button data-act="verPeca" data-v="${c}:${id}"><i class="av" style="background:linear-gradient(120deg,${x.e.cores[0]} 50%,${x.e.cores[2]} 50%)"></i><span>${CAT[c]} ${i.name}<small>${tem ? 'Já é sua. Toque para usar.' : `Complete as três fases até ${data(x.ate)}. Só sai neste evento.`}</small></span></button></div>`; },
  eventoScreen() {
    this.g.menu('stadium'); const x = eventos.agora(), d = dia.hoje(), ja = new Set(x ? [x.e.id] : []), prox = eventos.lista(+d.slice(0, 4)).filter((y) => y.de > d && !ja.has(y.e.id) && ja.add(y.e.id)).slice(0, 4), agenda = `<div><h3>${x ? 'Depois deste' : 'Próximos eventos'}</h3><div class="kv">${prox.map((y) => `<div><span>${y.e.nome}</span><b>${data(y.de)}</b></div>`).join('')}</div></div>`;
    if (!x) return this.panel('Eventos', `<p style="margin:0">Nenhum evento agora. Cada um dura poucos dias, tem regra própria e dá uma peça que não sai em nenhum outro lugar.</p>${agenda}`);
    const m = eventos.meu(x), r = x.e.rival && this.tpRival(), i = m.s.findIndex((n) => !n);
    this.panel(x.e.nome, `<div class="tpt" style="--a:${x.e.cores[0]};--b:${x.e.cores[1]};--c:${x.e.cores[2]}"><b>${resta(x)}</b><p>${x.e.regra}${r ? ` Desta vez: ${r.name}.` : ''}</p></div>
      <div class="chs">${x.e.fases.map((c, j) => { const lock = !eventos.aberta(x, j), ok = m.s[j]; return `<button data-act="tpJoga" data-v="${j}" ${lock ? 'disabled' : ''} class="${j === i ? 'next' : ''}"><strong>${c.name}</strong><span>${lock ? 'Complete a fase anterior para liberar.' : c.desc}</span><small>${ok ? this.estrelas(ok) : `<span>${c.tempo ? `${c.tempo} segundos` : `${c.tries} tentativas`}</span>`}<span style="display:flex;gap:5px;align-items:center;font-size:15px"><i class="coin" style="width:15px;height:15px"></i>${fmt(c.prize)}</span></small></button>`; }).join('')}</div>
      <div><h3>Peça do evento</h3>${this.tpPeca(x)}</div>${agenda}`, { full: true });
  },
  tpJoga(j) {
    const x = eventos.agora(); if (!x || !eventos.aberta(x, +j)) return this.eventoScreen(); const c = { ...x.e.fases[+j] }, r = x.e.rival ? this.tpRival() : null; if (r) c.k = r.k;
    this.play({ kind: 'desafio', ch: c, edicao: x.de, team: r || this.outro() });
  },
  // fim de uma fase: [texto, botão]
  tpFim(s, win) {
    const c = s.ch, e = EVENTOS.find((x) => x.id === c.ev), x = eventos.agora(), vale = x?.de === s.edicao, n = store.s.evs?.[c.ev]?.s.filter(Boolean).length || 0, segue = win && vale && e.fases[c.i + 1];
    return [`<h2>${win ? (n === 3 && c.i === 2 ? `${e.nome}: completo!` : 'Fase completa') : 'Não foi dessa vez'}</h2>${win ? this.estrelas(s.stars) : `<p>${c.desc} Você fez ${s.got} de ${c.need}.</p>`}${this.premioFim(s)}`, segue ? `<button class="btn" data-act="tpSegue" data-v="${c.i + 1}">Próxima fase: ${segue.name}</button>` : '<button class="btn blue" data-act="tpVolta">Ver o evento</button>'];
  },
  tpSegue(j) { this.tpJoga(j); }, tpVolta() { this.sai(() => this.open('evento')); },
};
