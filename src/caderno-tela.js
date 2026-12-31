// Caderno dos goleiros: o hábito de cada um está sempre à vista; o ponto fraco só aparece depois de descoberto em campo. Entra na interface por Object.assign em ui.js.
import { store } from './store.js';
import { KEEPERS, TEAMS, keeperById } from './data.js';
import { goleiroDaSes, iguais } from './goleiros.js';
import { JEITOS, PROVAS, PREMIO_FRACO } from './jeito.js';

export const telaCaderno = {
  cadBotao() { const n = store.fracos(); return `<div class="teams"><button data-act="open" data-v="caderno"><i class="av cad">${n}</i><span>Caderno dos goleiros<small>${n < KEEPERS.length ? `Cada um tem um ponto fraco. Você achou ${n} de ${KEEPERS.length}` : 'Você achou o ponto fraco de todos'}</small></span></button></div>`; },
  cadernoScreen() {
    this.g.menu('stadium'); const n = store.fracos();
    this.panel('Goleiros', `<p class="sub">Repare no corpo dele antes de chutar: o hábito entrega o ponto fraco. Faça ${PROVAS} gols ali para anotar e ganhar ${PREMIO_FRACO} moedas.</p><div class="cads">${KEEPERS.map((k) => { const j = JEITOS[k.jeito], f = store.fraco(k.id), ok = f >= PROVAS; return `<article class="cadg${ok ? ' ok' : ''}"><h3><i class="av" style="background:linear-gradient(${k.kit.a} 55%,${k.kit.b} 55%)"></i><span>${k.name}<small>${j.nome}</small></span></h3><p>${j.sinal}</p>${iguais(k.id).length ? `<p class="sub">Jogam assim também: ${iguais(k.id).slice(0, 6).join(', ')}.</p>` : ''}<p><b>Forte</b>${j.forte}</p><p><b>Fraco</b>${ok ? j.fraco : f ? `Você está perto: ${f} de ${PROVAS}` : 'Ainda não descoberto'}</p><button class="btn alt" data-act="cadJoga" data-v="${k.id}">${ok ? 'Jogar contra ele' : 'Descobrir'}</button></article>`; }).join('')}</div>`, { full: n >= 0 });
  },
  // disputa contra um time que tem este goleiro
  cadJoga(id) { const L = TEAMS.filter((t) => t.k === id && t.id !== store.s.equip.clube), t = L[(Math.random() * L.length) | 0] || this.outro(); this.play({ kind: 'pen', team: t, keeper: id, puro: true, level: this.sel.level }); },   // puro: vem o próprio goleiro do caderno, e não o do time
  // gol no ponto fraco: na primeira vez fica a suspeita, na segunda vai para o caderno
  cadGol(id, r) { const s = this.g.ses, k = s?.keeper === id ? goleiroDaSes(s) : keeperById(id), j = JEITOS[k.jeito]; if (r.n < PROVAS) return this.toasts([{ kind: 'info', t: `${k.name} sentiu essa. Será o ponto fraco dele?` }]); this.toasts([{ kind: 'ach', name: `Ponto fraco: ${k.name}`, desc: j.fraco, c: PREMIO_FRACO }, ...r.ev]); },
};
