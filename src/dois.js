// Dois no mesmo celular: um bate escondido, passa o aparelho, e o outro defende aquele mesmo chute. Quem defendeu bate em seguida, então o celular troca de mão uma vez por cobrança.
// Tudo na sessão é visto por quem está com o aparelho: `so.me`, `eu` e a camisa são dele. Passar o celular vira os dois lados (`dsTroca`), e o resto do jogo não precisa saber que são duas pessoas.
import { store } from './store.js';
import { TEAMS } from './data.js';
import { ABAS } from './clubes.js';
import { escudoImg } from './temporada-tela.js';
import { disputa, defesa } from './narra.js';
import { SHOTS } from './shots.js';
import { sfx } from './audio.js';
import { vibra } from './vibra.js';
import { voz } from './voz.js';
import { $, esc, mulberry } from './util.js';

const PELE = ['oval', 'quad', 'redondo', 'comprido'], CABELO = ['short', 'buzz', 'afro', 'degrade', 'topete', 'dreads'];
// o segundo jogador: o rosto sai do nome, então a mesma pessoa tem sempre a mesma cara
export function segundo(n, t) {
  const r = mulberry([...n.toLowerCase()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 11)), de = (l) => l[(r() * l.length) | 0], nada = Object.fromEntries(['acc', 'extra', 'ear', 'enf', 'perna', 'colar', 'tat', 'tatE'].filter((k) => k in store.s.equip).map((k) => [k, 'none']));
  return { ...store.s.equip, ...nada, clube: t.id, name: n, number: 10, skin: (r() * 6) | 0, hair: de(CABELO), hairC: r() < 0.8 ? '#17100d' : '#6b4423', beard: de(['none', 'none', 'goatee', 'full']), face: de(PELE), meia: 'lisa', meiaA: '', meiaB: '' };
}
export const jogoDois = {
  dsComeca(s) { s.so = { me: [], op: [] }; s.vez = s.comeca ||= 0; s.level = 1; s.nivDef = 2.5; s.keeper = store.s.equip.keeper; s.eu = null; s.t1 = this.time(); s.e2 = segundo(s.J[1].n, s.J[1].t); s.t2 = this.time(s.e2); this.dsVeste(); },
  dsVeste() { const s = this.ses, b = s.vez === 1; this.hosp = b ? s.e2 : null; s.eu = b ? s.t2 : null; s.team = b ? s.t1 : s.t2; s.rival = b ? { ...store.s.equip } : s.e2; this.dress(); this.setTeam(s.team); },
  dsTroca() { const s = this.ses; s.vez = 1 - s.vez; s.so = { me: s.so.op, op: s.so.me }; s.atras = false; this.dsVeste(); },
  // o chute fica guardado: quem bateu não vê nada, senão contaria o canto
  dsGuarda(t) { const s = this.ses; s.tiro = t; s.tiroPe = this.pe; s.kicks++; s.passa = true; this.go('sim'); this.simT = 1e9; this.ui.phase('sim'); sfx.click(); this.ui.dsPassa(s); },
  dsPega() { const s = this.ses; if (!s?.passa) return; s.passa = false; this.ui.wipe(() => { if (this.ses !== s) return; this.dsTroca(); this.setup(); }); },
  finishDois(goal) {
    const s = this.ses, k = this.k, pegou = this.done === 'save', D = s.J[s.vez].n, B = s.J[1 - s.vez].n, lance = disputa(this, true, goal), T = goal ? s.team : this.time(); s.so.op.push(goal); s.tiro = s.tiroPe = null; this.scale = 0.4; this.slow = 0.4; sfx.tenso = false;
    this.ui.narra(lance?.fala || defesa(this.done, goal, 0, k), 450, lance?.forte); if (pegou) { voz.grito('#defendeu'); sfx.paredao(); } else sfx.cheer(goal ? 1 : 0.6); vibra.faz(goal ? 'gol' : 'vitoria'); this.world.excite(1); this.fx.confetti([T.a, T.b, '#fff'], goal || pegou ? 180 : 60);
    this.ui.splash(goal ? `Gol de ${esc(B)}!` : pegou ? `${esc(D)} defendeu!` : k.post ? 'Na trave!' : 'Para fora!', `${Math.round(k.kmh)} km/h, ${SHOTS[k.type].name.toLowerCase()} de ${esc(B)}`, 'good'); this.ui.hud(this); this.telao();
  },
};
const G = (l) => l.filter(Boolean).length;
export const telaDois = {
  dsLe() { const d = (store.s.dois ||= { a: store.s.equip.name || 'Jogador 1', b: 'Amigo', t: '' }); if ($('#dsA')) { d.a = $('#dsA').value.trim().slice(0, 12) || 'Jogador 1'; d.b = $('#dsB').value.trim().slice(0, 12) || 'Jogador 2'; store.save(); } if (!TEAMS.some((t) => t.id === d.t)) d.t = TEAMS.find((t) => t.div === 1 && t.id !== store.s.equip.clube).id; return d; },
  dsScreen() {
    const d = this.dsLe(), T = TEAMS.find((t) => t.id === d.t), aba = (this.sel.ddiv ??= T.div); this.g.menu('stadium');
    this.panel('Dois no mesmo celular', `<p class="sub" style="margin:0">Um bate e passa o celular. O outro defende aquele chute e já bate o seguinte. São cinco para cada lado e, se empatar, morte súbita.</p><div class="two"><label><h3>Quem começa</h3><input id="dsA" type="text" maxlength="12" value="${esc(d.a)}" autocomplete="off" enterkeyhint="done"></label><label><h3>Quem defende antes</h3><input id="dsB" type="text" maxlength="12" value="${esc(d.b)}" autocomplete="off" enterkeyhint="done"></label></div><div><h3>Time do segundo jogador</h3><p class="sub">O primeiro joga com o seu time e o seu craque.</p>${this.seg('dsAba', aba, ABAS)}<div class="teams" style="margin-top:8px">${TEAMS.filter((t) => t.div === aba && t.id !== store.s.equip.clube).map((t) => `<button data-act="dsTime" data-v="${t.id}" aria-pressed="${t.id === d.t}"><img src="${escudoImg(t)}" alt=""><span>${t.name}</span></button>`).join('')}</div></div>`, { foot: '<button class="btn" data-act="dsJoga">Começar</button>' });
  },
  dsAba(v) { this.dsLe(); this.sel.ddiv = +v; this.dsScreen(); },
  dsTime(v) { this.dsLe().t = v; store.save(); this.dsScreen(); },
  dsJoga() { const d = this.dsLe(); if (d.a.toLowerCase() === d.b.toLowerCase()) d.b = d.b.slice(0, 10) + ' 2'; store.save(); this.play({ kind: 'dois', J: [{ n: d.a }, { n: d.b, t: TEAMS.find((t) => t.id === d.t) }] }); },
  dsPassa(s) { const D = esc(s.J[1 - s.vez].n), B = esc(s.J[s.vez].n); this.modal(`<h2>Passe o celular para ${D}</h2><p>O chute de ${B} está guardado. ${B}, não conte o canto!</p><p>${D}, toque no círculo vermelho quando a bola vier. Depois da defesa, é você quem bate.</p><div class="acts"><button class="btn" data-act="dsPronto">${D}: estou pronto</button><button class="btn alt" data-act="quit">Sair do jogo</button></div>`, () => {}); },
  dsPronto() { $('#modal').hidden = true; this.mBack = null; this.g.dsPega(); },
  dsPlacar(s, g) {
    const L = s.vez ? [s.so.op, s.so.me] : [s.so.me, s.so.op], n = Math.max(5, L[0].length, L[1].length), D = (a) => `<span class="dots">${Array.from({ length: 5 }, (_, i) => { const v = a[i + n - 5]; return `<i class="${v === true ? 'g' : v === false ? 'x' : ''}"></i>`; }).join('')}</span>`, E = (t) => (t.esc ? `<img class="escp" alt="" src="${escudoImg(t, 72)}">` : `<i class="chip" style="background:${t.a}"></i>`), N = (i) => `<span class="nm">${esc(s.J[i].n.slice(0, 9))}</span>`;
    return `<div class="sb so op"><div>${E(s.t1)}${N(0)}${D(L[0])}</div><div class="n">${G(L[0])}<i>x</i>${G(L[1])}</div><div>${D(L[1])}${N(1)}${E(s.t2)}</div></div>`;
  },
  dsChips(s, g) { const eu = esc(s.J[s.vez].n), o = esc(s.J[1 - s.vez].n); return s.tiro || g.phase.startsWith('def') || g.defTurn ? `<span class="cr">${eu} defende</span><span>${o} bateu</span>` : `<span class="cr">${eu} bate</span><span>${o}, não olhe!</span>`; },
  dsFim(s) { return `<h2>${esc(s.J[s.vez].n)} venceu!</h2><div class="res"><b>${G(s.so.me)} a ${G(s.so.op)}</b><span>contra ${esc(s.J[1 - s.vez].n)}</span></div>${this.alFim(s)}<div class="acts"><button class="btn" data-act="again">Revanche: ${esc(s.J[1 - s.comeca].n)} começa</button><button class="btn alt" data-act="quit">Voltar ao menu</button></div>`; },
};
