// Telas da copa da turma. Entram na interface por Object.assign em ui.js. O cartão fica em Amigos, na aba Turmas.
import { copaTurma, faseCopa, nomeFase, premioCopa } from './copa-turma.js';
import { turma } from './turma.js';
import { gols, N } from './amigo.js';
import { nuvem } from './nuvem.js';
import { keeperById, SHOP } from './data.js';
import { LEVELS } from './keeper.js';
import { sfx } from './audio.js';
import { voz } from './voz.js';
import { $, esc, fmt } from './util.js';

const cor = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#1533b5'), bolas = (l) => `<span class="dots">${Array.from({ length: N }, (_, i) => `<i class="${l?.[i] === '1' ? 'g' : l?.[i] === '0' ? 'x' : ''}"></i>`).join('')}</span>`;
const pac = (n) => `${n} ${n === 1 ? 'pacotinho' : 'pacotinhos'}`, premio = (P) => `${fmt(P.c)} moedas${P.p ? ` e ${pac(P.p)}` : ''}`;
const recusa = (e) => ({ poucos: 'É preciso pelo menos duas pessoas.', cheia: 'As 16 vagas já foram preenchidas.', comecou: 'O sorteio já foi feito.', fora: 'Você não está mais nesta turma.', devagar: 'Muitos pedidos seguidos. Espere alguns minutos.' }[e.message] || 'Não deu para falar com a nuvem. Confira a internet e tente de novo.');
const falta = (p) => { const m = Math.max(0, Math.round((p * 1000 - Date.now()) / 60000)); return m >= 2880 ? `${Math.floor(m / 1440)} dias` : m >= 120 ? `${Math.floor(m / 60)} horas` : m > 1 ? `${m} minutos` : 'instantes'; };

export const telaCopaTurma = {
  cmInicia() { if (!nuvem.ligada) return; copaTurma.mudou = () => { if (this.g?.ses) return; const v = this.stack[this.stack.length - 1]; if ($('#modal').hidden && $('#pacote').hidden && !/INPUT/.test(document.activeElement?.tagName)) { if (v === 'copat') this.cmScreen(true); else if (v === 'amigo' && this.sel.aba === 'turma' && turma.lista.length) this.tuScreen(true); else if (!v) { const b = $('#nav [data-v=amigo]'); if (b) b.innerHTML = 'Amigos' + this.amSelo(); } } this.cmFim(); }; copaTurma.iniciar(); },
  // cartão dentro da turma
  cmCartao(t) {
    const c = copaTurma.copa(t.codigo), vez = c && copaTurma.minhaVez(c), camp = c?.estado === 'fim' && copaTurma.quem(c, c.jogos.find((j) => j.f === c.fases)?.v); if (!c && copaTurma.falhou[t.codigo] !== false) return '';
    const txt = !c ? 'Mata-mata entre a turma, até sobrar um campeão.' : c.estado === 'inscricao' ? `Inscrições abertas: ${c.gente.length === 1 ? '1 pessoa' : c.gente.length + ' pessoas'}. ${c.dentro ? 'Você está dentro.' : 'Entre até o sorteio.'}` : c.estado === 'jogo' ? (vez ? `${nomeFase(c.fase, c.fases)}: falta você bater. Acaba em ${falta(c.prazo)}.` : copaTurma.jogo(c) ? `${nomeFase(c.fase, c.fases)}: esperando o adversário.` : `${nomeFase(c.fase, c.fases)} em andamento.`) : camp ? `${camp.eu ? 'Você é' : `${esc(camp.nome)} é`} campeão da última.` : 'A última acabou sem campeão.';
    return `<button class="cmc ${vez ? 'vez' : ''}" data-act="cmAbre" data-v="${t.codigo}"><span><b>Copa da turma</b><small>${txt}</small></span>${vez ? '<em>Jogar</em>' : ''}</button>`;
  },
  cmAbre(t) { this.cmT = t; this.sel.tu = t; if (this.stack[this.stack.length - 1] !== 'copat') this.open('copat'); else this.render(); },
  cmScreen(vindo) {
    this.g.menu('stadium'); const t = turma.lista.find((x) => x.codigo === this.cmT); if (!t) { this.stack = this.stack.filter((x) => x !== 'copat'); return this.stack.length ? this.render() : this.home(); } const c = copaTurma.copa(t.codigo), rol = vindo ? $('.pb')?.scrollTop : 0, j = c && copaTurma.jogo(c), vez = c && copaTurma.minhaVez(c), bati = j && copaTurma.bati(c, j); let h, foot = '';
    const lista = () => `<ol class="rk ge">${c.gente.map((g) => `<li class="${g.eu ? 'eu' : ''}"><i style="background:${cor(g.cor)}"></i><b>${esc(g.nome)}${g.eu ? ' (você)' : ''}</b></li>`).join('')}</ol>`, regras = '<div><h3>Como funciona</h3><ul class="reg"><li>Cada fase são cinco cobranças, iguais para os dois lados.</li><li>Cada um bate quando puder, até o fim do dia seguinte. Só vale a primeira tentativa.</li><li>Passa quem fizer mais gols. No empate, valem os pontos.</li><li>Quem não bater no prazo está fora.</li></ul></div>';
    if (!c || c.estado === 'fim') { h = `${c ? this.cmChave(c) : '<p style="margin:0">Todo mundo se inscreve, o jogo sorteia os confrontos e a turma vai se eliminando até sobrar um campeão.</p>'}${regras}<p class="sub" style="margin:0">Cabem 16 pessoas. O campeão de uma copa com 8 leva ${premio(premioCopa({ fases: 3 }, 1))}.</p>`; foot = t.membros.length < 2 ? `<button class="btn" data-act="tuChama" data-v="${t.codigo}">Chamar amigos para a turma</button>` : `<button class="btn" data-act="cmFaz" data-v="criar">${c ? 'Começar outra copa' : 'Abrir inscrições'}</button>`; }
    else if (c.estado === 'inscricao') { h = `<div class="dd"><h3>Inscrições abertas</h3><p>O sorteio sai em ${falta(c.prazo)}${c.minha ? ', ou quando você quiser' : ''}.</p></div>${lista()}<button class="btn blue" data-act="cmAvisa">Avisar a turma</button>${c.dentro ? '<button class="btn alt" data-act="cmFaz" data-v="sair">Desistir</button>' : ''}${regras}`; foot = !c.dentro ? '<button class="btn" data-act="cmFaz" data-v="entrar">Entrar na copa</button>' : c.minha && c.gente.length > 1 ? `<button class="btn" data-act="cmFaz" data-v="comecar">Sortear com ${c.gente.length} pessoas</button>` : ''; }
    else {
      const f = faseCopa(c), op = j && copaTurma.quem(c, j.a === copaTurma.eu(c) ? j.b : j.a), ele = j && (j.a === copaTurma.eu(c) ? j.jb : j.ja), eu = copaTurma.eu(c), m = copaTurma.d.meio && copaTurma.meio({ id: c.id, fase: c.fase });
      h = `<div class="dd"><h3>${nomeFase(c.fase, c.fases)}</h3>${j ? `<p><strong>Você contra ${esc(op?.nome || 'ninguém')}.</strong> ${bati ? (ele ? 'Os dois já bateram.' : `Você já bateu. Falta ${esc(op?.nome || '')}.`) : ele ? `${esc(op.nome)} já bateu. O resultado aparece depois que você jogar.` : 'Ninguém bateu ainda.'}</p>` : `<p>${!eu ? 'Você não entrou nesta copa.' : c.jogos.some((x) => x.f === c.fase && x.v === eu) ? 'Você já está na próxima fase. Falta o resto da turma.' : 'Você caiu, mas dá para acompanhar até o fim.'}</p>`}${bati ? `<div class="res">${bolas(copaTurma.espera(c)?.l || (j.a === eu ? j.la : j.lb))}<span>${fmt(copaTurma.espera(c)?.p ?? (j.a === eu ? j.pa : j.pb) ?? 0)} pontos</span></div>` : m ? `<div class="res">${bolas(m.l)}<span>Você parou na cobrança ${m.l.length + 1}.</span></div>` : ''}<p class="sub">A fase acaba em ${falta(c.prazo)}.</p></div>
        ${this.cmChave(c)}${j && !bati ? `<div class="kv"><div><span>Goleiro</span><b>${keeperById(f.keeper).name}, ${LEVELS[f.nivel].name.toLowerCase()}</b></div><div><span>Estádio</span><b>${SHOP.stadium.find((s) => s.id === f.env.stadium).name}</b></div></div>` : ''}<p class="sub" style="margin:0">Campeão: ${premio(premioCopa(c, 1))}. Vice: ${premio(premioCopa(c, 2))}.</p>`; foot = vez ? `<button class="btn" data-act="cmBate">${m ? 'Continuar' : `Bater as ${N} cobranças`}</button>` : '';
    }
    this.panel('Copa da turma', `<p class="sub" style="margin:0">${esc(t.nome)}</p>${h}${copaTurma.falhou[t.codigo] ? '<p class="sub" role="status" style="margin:0">Sem conexão. Isto é o que chegou por último.</p>' : ''}<p id="cmErro" class="erro" role="alert"></p>`, foot ? { foot } : {}); if (vindo) $('.pb').scrollTop = rol; else if (Date.now() - (copaTurma.ult || 0) > 8000) copaTurma.atualiza();
  },
  // a chave: da final para trás, uma fase embaixo da outra
  cmChave(c) {
    const lado = (j, q) => { const g = copaTurma.quem(c, j[q]), l = j['l' + q], venc = j.ok && j.v && j.v === j[q]; return `<div class="${venc ? 'v' : j.ok ? 'p' : ''} ${g?.eu ? 'eu' : ''}"><i style="background:${g ? cor(g.cor) : '#c3cbc5'}"></i><b>${g ? esc(g.nome) : j[q] ? 'Saiu' : 'Ninguém'}</b>${l ? `<span>${gols(l)}</span>` : j.ok ? '' : `<small>${j['j' + q] ? 'já bateu' : 'falta bater'}</small>`}</div>`; };
    return Array.from({ length: c.fase }, (_, i) => c.fase - i).map((f) => { const L = c.jogos.filter((j) => j.f === f); return L.length ? `<div class="cmf"><h3>${nomeFase(f, c.fases)}</h3>${L.map((j) => (f === 1 && j.ok && (!j.a || !j.b) ? `<p class="sub">${esc(copaTurma.quem(c, j.v)?.nome || 'Alguém')} passou direto.</p>` : `<div class="cmj">${lado(j, 'a')}${lado(j, 'b')}${j.ok && j.la && j.lb && gols(j.la) === gols(j.lb) ? `<p class="sub">Nos pontos: ${fmt(j.pa)} a ${fmt(j.pb)}</p>` : j.ok && j.a && j.b && (!j.la || !j.lb) ? `<p class="sub">${j.v ? 'O outro não bateu no prazo' : 'Ninguém bateu no prazo'}</p>` : ''}</div>`)).join('')}</div>` : ''; }).join('');
  },
  async cmFaz(v, b) { b.disabled = true; try { await copaTurma.faz(this.cmT, v); if (b.isConnected) { this.cmScreen(); if (v === 'criar') this.cmAvisa(); if (v === 'comecar') sfx.whistle(1); } } catch (e) { if (b.isConnected) { b.disabled = false; this.cmScreen(true); $('#cmErro').textContent = recusa(e); } } },
  cmAvisa(_, b) { const t = turma.lista.find((x) => x.codigo === this.cmT); if (b) return this.compartilha(`Abri a copa da turma ${t.nome} no Na gaveta! Entre em Amigos, Turmas, Copa da turma. Código da turma: ${turma.mostra(t.codigo)}`, turma.link(t.codigo), b); },
  cmBate() { const c = copaTurma.copa(this.cmT); if (!c || !copaTurma.minhaVez(c)) return this.cmScreen(); const f = faseCopa(c); this.play({ kind: 'dia', dd: { ...f, d: '', ct: { t: this.cmT, id: c.id, fase: c.fase, fases: c.fases } } }); },
  // ───── depois das cinco ─────
  cmOver(g, ganho) {
    const s = g.ses, k = s.dd.ct; this.cmT = k.t; const pinta = (r) => {
      if (g.ses !== s || (r !== 0 && !$('#cmR'))) return; const c = copaTurma.copa(k.t), j = c && c.id === k.id && c.jogos.find((x) => x.f === k.fase && (x.a === copaTurma.eu(c) || x.b === copaTurma.eu(c))), eu = c && copaTurma.eu(c), op = j && copaTurma.quem(c, j.a === eu ? j.b : j.a); let t = 'Mandando o resultado…';
      if (r === 'erro') t = 'Sem internet agora. O resultado está guardado e vai sozinho quando a conexão voltar.'; else if (r) t = !j ? '' : !j.ok ? `Falta ${esc(op?.nome || 'o adversário')} bater. O jogo avisa quando sair o resultado.` : j.v === eu ? `<strong>${k.fase === k.fases ? 'Você é campeão da turma!' : 'Você passou de fase!'}</strong> ${gols(j.a === eu ? j.la || '' : j.lb || '')} a ${gols((j.a === eu ? j.lb : j.la) || '')} contra ${esc(op?.nome || 'ninguém')}.` : r.erro === 'passou' ? 'O prazo desta fase acabou antes de o resultado chegar.' : `<strong>${esc(op?.nome || 'O adversário')} passou.</strong> ${gols((j.a === eu ? j.lb : j.la) || '')} a ${gols((j.a === eu ? j.la : j.lb) || '')}.`;
      if (r) { const e = $('#cmR'); if (e) e.innerHTML = t; } return t; };
    this.modal(`<h2>${nomeFase(k.fase, k.fases)}: ${s.goals} de ${N}</h2><div class="res">${bolas(s.eu)}<span>${fmt(s.points)} pontos</span></div>${ganho}<p id="cmR" role="status">Mandando o resultado…</p><div class="acts"><button class="btn" data-act="cmSai">Ver a copa</button>${this.vdBotao()}</div>`, () => this.cmSai(), true); s.envio?.then((r) => pinta(r), () => pinta('erro'));
  },
  cmSai() { const m = () => { this.stack = ['amigo']; this.sel.aba = 'turma'; this.open('copat'); this.cmFim(); }; if (this.g.ses) { this.quit(); setTimeout(m, 420); } else m(); },
  // copa que acabou enquanto eu estava fora
  cmFim() {
    if (this.g?.ses || !$('#modal').hidden || !$('#pacote').hidden || !copaTurma.fins.length) return; const { t, copa: c, lugar, ev, ...P } = copaTurma.fins.shift(), n = turma.lista.find((x) => x.codigo === t)?.nome || '', camp = copaTurma.quem(c, c.jogos.find((j) => j.f === c.fases)?.v); this.cmT = t; this.wallet();
    if (lugar === 1) { sfx.cheer(1); sfx.canto(1); voz.baixa().then(() => voz.grito('#campeao')); }
    this.modal(`<h2>${lugar === 1 ? 'Campeão da turma!' : lugar === 2 ? 'Vice da turma' : 'A copa acabou'}</h2><p>${lugar === 1 ? `Você ganhou a copa de <strong>${esc(n)}</strong>.` : camp ? `<strong>${esc(camp.nome)}</strong> ganhou a copa de ${esc(n)}.` : `A copa de ${esc(n)} acabou sem campeão.`}</p><div class="gain"><span><i class="coin"></i>+${fmt(P.c)} moedas</span></div>${P.p ? this.alFim({ pacotes: P.p }) : ''}<div class="acts"><button class="btn" data-act="cmVe">Ver a copa</button><button class="btn alt" data-act="closeModal">Fechar</button></div>`, () => this.closeModal()); if (ev?.length) this.toasts(ev);
  },
  cmVe() { this.closeModal(); this.stack = ['amigo']; this.sel.aba = 'turma'; this.open('copat'); },
};
