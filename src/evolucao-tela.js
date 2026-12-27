// Carta e atributos do batedor e do goleiro, na primeira aba do Perfil.
import { store } from './store.js';
import { evolucao, EVO, TETO, BASE, POR_NIVEL, ESTILO, ESTILO2, custo, estiloDe, faixa, geral, efeitoB, efeitoG } from './evolucao.js';
import { sfx } from './audio.js';
import { vibra } from './vibra.js';
import { esc } from './util.js';
import { keeperById } from './data.js';

const FAIXA = { bronze: 'Bronze', prata: 'Prata', ouro: 'Ouro', lenda: 'Lenda' }, FUNDO = { bronze: '#a8683a', prata: '#aeb8c6', ouro: '#e9b824', lenda: '#1533b5' };
const pts = (n) => `${n} ${n === 1 ? 'ponto' : 'pontos'}`;
export const telaEvolucao = {
  evSelo() { const n = Object.keys(EVO).reduce((s, q) => s + (evolucao.pode(q) ? 1 : 0), 0); return n; },
  // sem `v`, a carta da evolução; com `v`, a do jogador da carreira
  evCarta(q, v = evolucao.valores(q), meu = null) {
    const g = geral(q, v), f = faixa(g), e = store.s.equip, nome = meu ?? (q === 'b' ? e.name : keeperById(e.keeper).name.split(' ').pop());
    return `<div class="evc ${f}" role="img" aria-label="${meu != null && q === 'b' ? 'Atacante' : EVO[q].nome}, geral ${g}, ${FAIXA[f]}"><div class="evt"><b>${g}</b><span>${meu != null && q === 'b' ? 'ATA' : EVO[q].pos}</span></div><img alt="" src="${this.g.retrato(q, FUNDO[f])}"><strong>${esc(nome || EVO[q].nome)}</strong><div class="evs">${EVO[q].at.map((a, i) => `<span><b>${v[i]}</b>${a.s}</span>`).join('')}</div></div>`;
  },
  evolui() {
    const q = (this.evq ||= 'b'), v = evolucao.valores(q), p = evolucao.pontos(q), n = evolucao.nivel(q), ef = (q === 'b' ? efeitoB : efeitoG)(v), pode = evolucao.pode(q), mexeu = v.some((x) => x > BASE);
    const linha = (a, i) => {
      const s = estiloDe(v[i]), cheio = v[i] >= TETO, c = custo(v[i]), alvo = s === 2 ? '' : s ? ` No ${ESTILO2}, ${a.estilo}+.` : v[i] >= 70 ? ` No ${ESTILO}, estilo ${a.estilo}.` : '';
      return `<div class="evr${this.evI === i ? (this.evD ? ' desce' : ' sobe') : ''}"><div class="evn"><b>${a.nome}</b>${s ? `<mark>${a.estilo}${s === 2 ? '+' : ''}</mark>` : ''}</div><em>${v[i]}</em><button class="menos" data-act="evDesce" data-v="${i}" aria-label="${v[i] > BASE ? `Tirar 1 de ${a.nome} e receber ${pts(custo(v[i] - 1))} de volta` : `Tirar 1 de ${a.nome}`}" ${v[i] > BASE ? '' : 'disabled'}>−1</button><button data-act="evSobe" data-v="${i}" aria-label="Subir ${a.nome} por ${pts(c)}" ${cheio || c > p ? 'disabled' : ''}>${cheio ? 'Máximo' : `+1<small>${pts(c)}</small>`}</button><span class="evb"><i style="width:${(v[i] - BASE) / (TETO - BASE) * 100}%"></i></span><small class="evd">${v[i] > BASE ? a.diz(ef) + '.' : a.faz + '.'}${alvo}</small></div>`;
    };
    return `${this.seg('evQuem', q, [['b', 'Batedor'], ['g', 'Goleiro']])}<div class="evh">${this.evCarta(q)}<div class="evp"><div class="evx"><b>${p}</b><span>${p === 1 ? 'ponto' : 'pontos'} para gastar</span></div><div><strong>Nível ${n.n} de ${q === 'b' ? 'batedor' : 'goleiro'}</strong><div class="bar"><i style="width:${n.x / n.falta * 100}%"></i></div><p class="sub">Faltam ${n.falta - n.x} de experiência para mais ${POR_NIVEL} pontos. ${q === 'b' ? 'Chutes, gols e vitórias contam.' : 'Defesas e vitórias contam.'}</p></div>${pode ? '<button class="btn alt" data-act="evSozinho">Distribuir por mim</button>' : ''}</div></div>
      <div class="evl">${EVO[q].at.map(linha).join('')}</div>
      <div><h3>Onde vale</h3><p class="sub" style="margin:0">Nos pênaltis, nas faltas, na Copa do Mundo, na temporada, nos desafios e no treino. No que vai para o ranking da turma, nos desafios entre amigos e nos lances especiais, todo mundo joga com atributos iguais.</p></div>${mexeu ? '<button class="btn alt" data-act="evZera">Recomeçar a distribuição</button>' : ''}`;
  },
  evQuem(v) { this.evq = v; this.evI = null; this.careerScreen(); },
  evSobe(v) { const q = this.evq, i = +v, a = EVO[q].at[i], antes = estiloDe(evolucao.valores(q)[i]); if (!evolucao.sobe(q, i)) return; const s = estiloDe(evolucao.valores(q)[i]); this.evI = i; if (s > antes) { sfx.level(); this.toasts([{ kind: 'info', t: `Estilo novo: ${a.estilo}${s === 2 ? '+' : ''}` }]); } else sfx.tick(0.8); vibra.faz('toque'); this.careerScreen(); this.evI = null; document.querySelector(`[data-act=evSobe][data-v="${i}"]`)?.focus({ preventScroll: true }); },
  evDesce(v) { const i = +v; if (!evolucao.desce(this.evq, i)) return; this.evI = i; this.evD = true; sfx.tick(0.55); vibra.faz('toque'); this.careerScreen(); this.evI = null; this.evD = false; (document.querySelector(`[data-act=evDesce][data-v="${i}"]:not(:disabled)`) || document.querySelector(`[data-act=evSobe][data-v="${i}"]`))?.focus({ preventScroll: true }); },
  evSozinho() { if (evolucao.sozinho(this.evq)) { sfx.level(); this.careerScreen(); } },
  evZera() { evolucao.zera(this.evq); this.careerScreen(); },
};
