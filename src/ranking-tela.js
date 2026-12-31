// Telas do ranking da semana. Entram na interface por Object.assign em ui.js.
import { ranking, DIVISOES, CORES, DIAS_SOBE, premioRank, sobem, caem } from './ranking.js';
import { nuvem } from './nuvem.js';
import { store } from './store.js';
import { dia, semana } from './dia.js';
import { $, esc, fmt } from './util.js';

const cor = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#1533b5'), dias = (n) => (n === 1 ? '1 dia' : n + ' dias');
const taca = (d, t = '') => `<i class="dvs" style="--d:${CORES[d]}">${t}</i>`;
const EM = ['no Bronze', 'na Prata', 'no Ouro', 'na divisão Craque'], PARA = ['o Bronze', 'a Prata', 'o Ouro', 'a divisão Craque'];
const recusa = (m) => ({ devagar: 'Muitos pedidos seguidos. Espere alguns minutos.', saiu: 'A senha da sua conta mudou. Entre de novo em Ajustes.' }[m] || 'Não deu para falar com o ranking agora. Confira a internet e tente de novo.');

export const telaRanking = {
  rsInicia() {
    if (!nuvem.ligada) return; ranking.mudou = () => { if (this.g?.ses) return; const v = this.stack[this.stack.length - 1]; if (v === 'rank' && $('#modal').hidden && document.activeElement?.tagName !== 'INPUT' && (this.sel.rk == null || this.sel.rk === ranking.r?.divisao)) this.rankScreen(true); this.rsFim(); }; ranking.iniciar();
  },
  // onde estou, numa linha, para o menu Jogar e o desafio do dia
  rsDiz() { if (!nuvem.ligada) return 'Só no site do jogo'; if (!ranking.s().on) return 'Todo mundo que joga, em quatro divisões'; const r = ranking.tabela(); return r ? (r.eu ? `${r.eu.pos}º de ${r.eu.total} ${EM[r.divisao]}` : `Divisão ${DIVISOES[r.divisao]}. Jogue hoje para somar`) : 'Veja como você está'; },
  rsDia() { return nuvem.ligada ? `<div id="rsDia">${ranking.s().on && ranking.tabela()?.eu ? `<p><strong>Ranking da semana:</strong> ${this.rsDiz()}.</p>` : ''}<button class="btn blue" data-act="rsVai">${ranking.s().on ? 'Ver o ranking da semana' : 'Entrar no ranking da semana'}</button></div>` : ''; },
  rsCartao() { return nuvem.ligada ? `<div class="teams"><button data-act="open" data-v="rank">${taca(ranking.r?.divisao || 0)}<span>Ranking da semana<small>${this.rsDiz()}</small></span></button></div>` : ''; },
  rsDepois() { ranking.atualiza().then(() => { const e = $('#rsDia'); if (e && !$('#modal').hidden) e.outerHTML = this.rsDia(); }); },
  rsVai() { const m = () => { this.closeModal(); this.stack = []; this.open('rank'); }; if (this.g.ses) { this.quit(); setTimeout(m, 420); } else m(); },
  rsLinhas(r) {
    const n = r.total, S = sobem(r.ver, n), C = caem(r.ver, n); if (!r.lista.length) return '<p class="sub" style="margin:0">Ninguém somou pontos aqui nesta semana. O primeiro a jogar assume a ponta.</p>';
    return `<ol class="rk tu rs">${r.lista.map((m) => { const z = m.pos <= S ? 'sobe' : m.pos > n - C ? 'cai' : ''; return `<li class="${m.eu ? 'eu' : ''} ${z}"><em${z ? ` aria-label="${m.pos}º, zona de quem ${z}"` : ''}>${m.pos}</em><i style="background:${cor(m.cor)}"></i><b>${esc(m.nome)}${m.eu ? ' (você)' : ''}</b><small>${dias(m.dias)}</small><span>${fmt(m.pts)} pts</span></li>`; }).join('')}</ol>`;
  },
  rankScreen(vindo) {
    this.g.menu('stadium'); const T = 'Ranking da semana', on = ranking.s().on, rol = vindo ? $('.pb')?.scrollTop : 0;
    if (!nuvem.ligada) return this.panel(T, '<p>O ranking funciona no site do jogo.</p>');
    if (!on) {
      return this.panel(T, `<div class="dvv">${DIVISOES.map((d, i) => `<div>${taca(i)}<b>${d}</b></div>`).join('')}</div><p style="margin:0">Some os pontos do desafio do dia, de segunda a domingo, contra todo mundo que joga. Na segunda-feira, quem foi bem sobe de divisão e todos os que jogaram ganham moedas.</p>${this.tuCampo().replace('Como seus amigos chamam você', 'Como você quer aparecer')}
        <p id="rsErro" class="sub" role="status" style="margin:0" hidden></p><p class="sub" style="margin:0">O ranking é público: qualquer pessoa que joga vê esse nome, a cor da sua camisa e seus pontos. Prefira um apelido. Dá para sair quando quiser.</p>`, { foot: '<button class="btn" data-act="rsEntra">Entrar no ranking</button>' }), this.amLiga();
    }
    const M = ranking.tabela(), r = this.sel.rk != null && this.rkOutra?.ver === this.sel.rk ? this.rkOutra : M, f = dia.feito(), W = semana(dia.hoje());
    if (!r) { this.panel(T, `<p role="status">${ranking.falhou ? recusa(ranking.falhou) : 'Buscando a tabela…'}</p>${ranking.falhou ? '<button class="btn blue" data-act="rsDeNovo">Tentar de novo</button>' : ''}`); if (!ranking.falhou) ranking.atualiza(); return; }
    const meu = r.ver === M.divisao, D = M.divisao, falta = DIAS_SOBE - (M.eu?.dias || 0), sobra = W ? 8 - W : 1, S = sobem(D, M.total);
    const topo = !M.eu ? 'Jogue o desafio do dia para entrar na tabela desta semana.' : `Você está em ${M.eu.pos}º de ${M.eu.total}. ` + (D === 3 ? 'Esta é a divisão mais alta.' : M.eu.pos <= S ? (falta > 0 ? (falta <= sobra - (f ? 1 : 0) ? `Para subir, jogue mais ${dias(falta)} até domingo.` : 'Para subir é preciso jogar três dias na semana.') : 'Se acabasse agora, você subiria.') : `Sobem ${S === 1 ? 'só o primeiro' : `os ${S} primeiros`}.`) + (M.eu.pos > M.total - caem(D, M.total) ? ' Cuidado, você está na zona de quem cai.' : '');
    this.panel(T, `<div class="am"><div class="dvt">${taca(D)}<div><h3>Divisão ${DIVISOES[D]}</h3><p class="sub">${topo}</p></div></div>
      ${this.seg('rsVer', r.ver, DIVISOES.map((d, i) => [i, d]))}${this.rsLinhas(r)}${meu ? '' : `<p class="sub" style="margin:0">Você está ${EM[D]}.</p>`}${ranking.falhou ? '<p class="sub" role="status" style="margin:0">Sem conexão. Esta é a última tabela que chegou aqui.</p>' : ''}</div>
      <div><h3>Prêmios da divisão ${DIVISOES[r.ver]}</h3><div class="kv">${[1, 2, 3, 4].map((p) => `<div><span>${p < 4 ? p + 'º lugar' : 'Quem jogou'}</span><b><i class="coin"></i> ${fmt(premioRank(r.ver, p))}</b></div>`).join('')}</div></div>
      <p class="sub" style="margin:0">A semana fecha no domingo à meia-noite de Brasília e o prêmio chega na segunda. Sobe o terço de cima, com pelo menos ${DIAS_SOBE} dias jogados${r.ver ? ', e cai o terço de baixo' : ''}. Uma semana sem jogar não derruba ninguém.</p>
      <button class="btn alt" data-act="rsSai">Sair do ranking</button>`, f ? {} : { foot: `<button class="btn" data-act="open" data-v="dia">${dia.meio() ? 'Continuar o desafio do dia' : 'Jogar o desafio do dia'}</button>` });
    if (vindo) $('.pb').scrollTop = rol; else if (Date.now() - ranking.ult > 15000) ranking.atualiza(); this.rsFim();
  },
  async rsVer(v) { v = +v; if (v === ranking.tabela()?.divisao) { this.sel.rk = null; return this.rankScreen(true); } try { const r = await ranking.pede(v); if (!r) return; ranking.recebe(r); this.rkOutra = r; this.sel.rk = v; if (this.stack[this.stack.length - 1] === 'rank' && $('#modal').hidden) this.rankScreen(true); } catch (e) { this.toasts([{ kind: 'info', t: recusa(e.message) }]); } },
  rsDeNovo() { ranking.falhou = ''; this.rankScreen(); },
  async rsEntra(_, b) { this.amNomeia(); b.disabled = true; this.tuDiz('#rsErro', 'Entrando…'); try { await ranking.entra(); if (this.stack[this.stack.length - 1] === 'rank') this.rankScreen(); } catch (e) { b.disabled = false; this.tuDiz('#rsErro', recusa(e.message)); } },
  rsSai() { this.modal('<h2>Sair do ranking?</h2><p>Sua divisão e seus pontos desta semana são apagados. Se voltar, começa de novo no Bronze.</p><div class="acts"><button class="btn" data-act="closeModal">Continuar no ranking</button><button class="btn alt" data-act="rsSaiVai">Sair</button></div>', () => this.closeModal()); },
  async rsSaiVai(_, b) { b.disabled = true; try { await ranking.sai(); this.closeModal(); this.rankScreen(); } catch (e) { this.closeModal(); this.toasts([{ kind: 'info', t: recusa(e.message) }]); } },
  // segunda-feira: como terminou a semana. Espera a pessoa estar no menu, sem nada aberto por cima
  rsFim() {
    const f = ranking.fim; if (!f || this.g?.ses || !$('#modal').hidden || this.busy) return; ranking.fim = null; const D = f.divisao + f.vai;
    this.modal(`<h2>${f.pos === 1 ? 'Você ganhou a semana!' : f.vai > 0 ? `Você subiu para ${PARA[D]}!` : 'Semana encerrada'}</h2><div class="dvt">${taca(D)}<div><p style="margin:0"><strong>${f.pos}º de ${f.total}</strong> ${EM[f.divisao]}, com ${fmt(f.pts)} pontos em ${dias(f.dias)}.</p><p style="margin:4px 0 0">${f.vai > 0 ? `Nesta semana você joga ${EM[D]}.` : f.vai < 0 ? `Você caiu para ${PARA[D]}. Dá para voltar já nesta semana.` : `Você continua ${EM[D]}.`}</p></div></div><div class="gain"><span><i class="coin"></i> +${fmt(f.c)}</span></div><div class="acts"><button class="btn" data-act="rsVai">Ver a tabela nova</button><button class="btn alt" data-act="closeModal">Fechar</button></div>`, () => this.closeModal()); this.wallet(); this.toasts([...f.ev, ...store.premios()]);
  },
};
