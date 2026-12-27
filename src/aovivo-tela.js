// Telas da disputa ao vivo: chamar, ser chamado, placar, frases rápidas e revanche. Entram na interface por Object.assign em ui.js.
import { aovivo } from './aovivo.js';
import { gente } from './gente.js';
import { nuvem } from './nuvem.js';
import { store } from './store.js';
import { sfx } from './audio.js';
import { vibra } from './vibra.js';
import { escudoURL } from './escudo.js';
import { escudoImg } from './temporada-tela.js';
import { $, esc } from './util.js';

const FRASES = ['Vai errar!', 'Boa!', 'Que sorte!', 'Golaço!', 'Vou pegar!', 'Nervoso?'];
const conta = (n, u) => `${n} ${n === 1 ? u : u.replace(/(\S+)/g, '$1s')}`;

export const telaAoVivo = {
  vvInicia() {
    if (!nuvem.ligada) return; aovivo.jogo = this.g;
    aovivo.tela = { convite: (v) => this.vvConvite(v), espera: (s, n) => this.vvEspera(s, n), falhou: (s, m) => this.vvFalhou(s, m), comeca: (s) => this.vvComeca(s), aviso: (t) => this.vvAviso(t), revanche: (s) => this.vvPede(s), fala: (s, i) => this.vvOuve(s, i) };
    aovivo.iniciar(); addEventListener('pointerdown', (e) => { if (!e.target.closest('#vvF,#bFala')) $('#vvF').hidden = true; });
  },
  // ───── convite ─────
  vvChama(a) { this.emFecha(); if (aovivo.s) return; if (gente.falhou && !navigator.onLine) return this.vvFalhou({ a, nome: gente.amigo(a)?.nome }, 'rede'); if (aovivo.convite?.de === a) return this.vvAceita(); aovivo.chama(a); if (aovivo.s) this.vvEspera(aovivo.s); },
  vvEspera(s, n) {
    const t = $('#vvT'); if (t && !$('#modal').hidden) { if (n != null) t.textContent = `Falta${n === 1 ? '' : 'm'} ${n} s`; return; } if (n != null) return; const cha = s.fase === 'chamando', e = gente.estado(s.a), on = e && e.s !== 'off'; if (this.g.ses) { this.g.cancel(); this.g.paused = true; }
    this.modal(cha ? `<h2>Chamando ${esc(s.nome)}</h2><p>${on ? `O convite já apareceu na tela de ${esc(s.nome)}.` : `${esc(s.nome)} não está com o jogo aberto. Se abrir agora, o convite aparece.`} São cinco pênaltis para cada um: um bate e o outro defende.</p><p class="sub" id="vvT">Esperando a resposta</p><div class="acts"><button class="btn alt" data-act="vvCancela">Cancelar</button></div>` : `<h2>Entrando</h2><p id="vvT">Ligando você a ${esc(s.nome)}.</p><div class="acts"><button class="btn alt" data-act="vvCancela">Cancelar</button></div>`, () => this.vvCancela());
  },
  vvCancela() { aovivo.sai(); this.closeModal(); },
  vvFalhou(s, m) {
    const n = esc(s.nome || 'Seu amigo'), T = { nao: ['Não rolou', `${n} não pode jogar agora.`], sumiu: ['Sem resposta', `${n} não respondeu ao convite.`], ocupado: ['Alguém chamou antes', `${n} está respondendo a outro convite. Tente de novo daqui a pouco.`], versao: ['Versões diferentes', 'Um de vocês está com o jogo desatualizado. Fechem e abram de novo para jogar juntos.'], acabou: ['O convite venceu', `${n} não está mais esperando.`], devagar: ['Muitos convites', 'Espere alguns minutos para chamar de novo.'], nao_amigo: ['Não deu', `${n} não está mais na sua lista de amigos.`] }[m] || ['Sem conexão', 'Confira a internet e tente de novo.'], dir = ['nao', 'sumiu', 'ocupado'].includes(m) && gente.amigo(s.a) && !this.g.ses;
    this.modal(`<h2>${T[0]}</h2><p>${T[1]}</p>${dir ? '<p>Dá para deixar um desafio: você bate agora e a resposta vem quando der.</p>' : ''}<div class="acts">${dir ? `<button class="btn" data-act="geDesafia" data-v="${s.a}">Deixar um desafio</button>` : ''}<button class="btn alt" data-act="closeModal">Fechar</button></div>`, () => this.closeModal());
  },
  // aparece por cima de qualquer tela, até no meio de outro jogo
  vvConvite(v) {
    const e = $('#vivo'); if (!v) { e.hidden = true; e.innerHTML = ''; return; } const jogo = this.g.ses && this.g.phase !== 'over'; e.innerHTML = `<p><strong>${esc(gente.amigo(v.de)?.nome || v.nome)}</strong> chamou você para uma disputa ao vivo${jogo ? '. Se aceitar, este jogo termina' : ''}</p><div><button class="btn" data-act="vvAceita">Aceitar</button><button class="btn alt" data-act="vvRecusa">Agora não</button></div>`; e.hidden = false; sfx.whistle(1); vibra.faz('gol');
  },
  vvAceita() { this.emPausa(); aovivo.aceita(); }, vvRecusa() { aovivo.recusa(); },

  // ───── partida ─────
  vvComeca(s) {
    if (this.vd) this.vdCancela(); this.vvAviso(''); const vai = () => { if (aovivo.s !== s) return; const g = this.g; g.rep = null; if (g.ses && g.ses.kind !== 'vivo') g.quit(); this.stack = []; this.mBack = null; this.play({ kind: 'vivo', env: { time: s.hora.h, weather: 'limpo', stadium: s.hora.st }, vv: { a: s.a, nome: s.nome, visual: s.visual, pe: s.pe, primeiro: s.com === s.q } }); };
    this.busy ? this.wipe(vai) : vai();
  },
  vvAviso(t) { const e = $('#vva'); if (e.textContent !== t) e.textContent = t; e.hidden = !t; },
  vvSolto() { this.vvAviso(''); $('#vvF').hidden = true; if (!$('#modal').hidden) { $('#modal').hidden = true; this.mBack = null; } },
  vvPlacar(s, g) {
    const D = (a, vez) => { const n = Math.max(5, s.so.me.length, s.so.op.length, a.length + (vez ? 1 : 0)), o = n - 5; return `<span class="dots">${Array.from({ length: 5 }, (_, i) => { const v = a[i + o]; return `<i class="${v === true ? 'g' : v === false ? 'x' : ''}"></i>`; }).join('')}</span>`; }, eu = g.time(), t = s.team, E = (x, u) => (x.name ? `<img class="escp" alt="" src="${u}">` : `<i class="chip" style="background:${x.a}"></i>`), def = g.phase.startsWith('def');
    return `<div class="sb so op"><div>${E(eu, escudoURL({ ...g.meuEscudo(), est: 0 }, 72))}<span class="nm">${esc((store.s.equip.name || 'Você').slice(0, 9))}</span>${D(s.so.me, !def)}</div><div class="n">${s.so.me.filter(Boolean).length}<i>x</i>${s.so.op.filter(Boolean).length}</div><div>${D(s.so.op, def)}<span class="nm">${esc(s.vv.nome.slice(0, 9))}</span>${E(t, t.esc ? escudoImg(t, 72) : '')}</div></div>`;
  },
  vvChips(s, g) { const n = esc(s.vv.nome); return g.phase.startsWith('def') ? `<span>${n} vai bater</span>` : `<span>${n} no gol</span>${g.phase === 'aim' && s.tempo > 0 ? `<span class="rel"><b id="relogio">${Math.ceil(s.tempo)}</b> s</span>` : ''}`; },
  vvPausa() { this.g.cancel(); this.modal(`<h2>Disputa ao vivo</h2><p>O jogo não para: ${esc(this.g.ses.vv.nome)} está do outro lado. Sair agora conta como derrota.</p><div class="acts"><button class="btn" data-act="resume">Continuar</button><button class="btn alt" data-act="vvMudo">${store.s.set.mute ? 'Ligar o som' : 'Silenciar'}</button><button class="btn alt" data-act="quit">Sair da disputa</button></div>`, () => this.resume()); },
  vvMudo() { this.muteP(); },

  // ───── frases ─────
  vvFrases() { const e = $('#vvF'); if (e.hidden) e.innerHTML = FRASES.map((t, i) => `<button data-act="vvFala" data-v="${i}">${t}</button>`).join(''); e.hidden = !e.hidden; },
  vvFala(i) { $('#vvF').hidden = true; if (Date.now() - (this.vvU || 0) < 1500) return; this.vvU = Date.now(); if (aovivo.manda({ e: 'f', i: +i })) this.vvBalao('Você', FRASES[i], true); },
  vvOuve(s, i) { if (!FRASES[i] || Date.now() - (this.vvO || 0) < 900) return; this.vvO = Date.now(); this.vvBalao(s.nome, FRASES[i]); sfx.click(); vibra.faz('toque'); },
  vvBalao(n, t, meu) { const e = $('#vvb'); e.innerHTML = `<b>${esc(n)}</b> ${t}`; e.className = meu ? 'meu' : ''; e.hidden = true; void e.offsetWidth; e.hidden = false; clearTimeout(this.vvBT); this.vvBT = setTimeout(() => { e.hidden = true; }, 2600); },

  // ───── fim ─────
  vvFim(s, win) {
    const n = esc(s.vv.nome), a = s.so.me.filter(Boolean).length, b = s.so.op.filter(Boolean).length, V = store.s.vivo || { n: 0, v: 0 }, pouco = s.over === 'win' && s.wo && this.g.vvN() < 4; const T = s.over === 'caiu' ? 'A conexão caiu' : s.wo === 'ele' ? `${n} saiu` : s.wo === 'eu' ? 'Você ficou fora' : win ? 'Vitória ao vivo' : 'Derrota ao vivo';
    const x = s.over === 'caiu' ? 'Esta disputa não conta para ninguém.' : pouco ? 'Foram poucas cobranças, então esta não entra na sua conta de vitórias.' : s.wo === 'eu' ? 'O jogo passou mais de 30 segundos em segundo plano, e a disputa foi perdida.' : `${s.wo ? 'A vitória é sua. ' : ''}Ao vivo, você tem ${conta(V.v, 'vitória')} em ${conta(V.n, 'disputa')}.`; return `<h2>${T}</h2><div class="res"><b>${a} a ${b}</b><span>contra ${n}</span></div><p>${x}</p>${this.premioFim(s)}`;
  },
  vvBotoes() { const s = aovivo.s; return s?.fase === 'fim' ? '<div id="vvR" class="acts"></div>' : ''; },
  vvPede(s) { const e = $('#vvR'); if (!e) return; const n = esc(s.nome); e.innerHTML = s.foi ? `<p class="sub" role="status">${n} saiu da sala.</p>` : `${s.rvd ? `<p role="status"><strong>${n} quer revanche.</strong></p>` : ''}<button class="btn" data-act="vvRev" ${s.rv ? 'disabled' : ''}>${s.rv ? `Esperando ${n}` : s.rvd ? 'Aceitar a revanche' : 'Revanche'}</button>`; },
  vvRev() { aovivo.revanche(); },
};
