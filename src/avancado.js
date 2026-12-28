// Ajustes avançados: cada peça do gráfico pode ficar acima ou abaixo do que o modo escolhido (Leve, Médio, Alto) manda.
// Só o que foi mudado fica guardado, em store.s.set.av; o resto continua seguindo o modo.
import { store } from './store.js';
import { QUALITY } from './world.js';
import { $ } from './util.js';

const PADRAO = { grama: (q) => q.blades, torcida: (q) => q.crowd, sombra: (q) => q.shadow, borda: (q) => q.borda, nitidez: () => 0, brilho: (q) => q.bloom };
const OPC = {
  nitidez: ['Nitidez da imagem', [[0, 'Automática'], [1, 'Alta'], [0.8, 'Média'], [0.65, 'Baixa']], 'Automática cede um pouco só quando o jogo perde velocidade. As outras ficam sempre iguais.'],
  grama: ['Grama alta', [[26000, 'Cheia'], [9000, 'Pouca'], [0, 'Sem']], 'Folhas em volta da bola. É o que mais pesa no celular.'],
  torcida: ['Torcida', [[1, 'Cheia'], [0.62, 'Média'], [0.45, 'Pouca']]],
  sombra: ['Sombras', [[2048, 'Finas'], [1536, 'Médias'], [1024, 'Simples'], [0, 'Sem']]],
  borda: ['Suavizar bordas', [[4, 'Muito'], [2, 'Pouco'], [0, 'Não']], 'Tira o serrilhado das linhas e da rede.'],
  brilho: ['Brilho das luzes', [[true, 'Ligado'], [false, 'Desligado']]],
};
export const mexeu = () => Object.keys(store.s.set.av || {}).length;
// entra no jogo: junta o modo com o que foi mudado. O teste de desempenho mede os modos puros
export const jogoAvancado = {
  receita() { const q = { ...QUALITY[this.tier] }; if (this.puro) return q; const a = store.s.set.av || {}; if (a.grama != null) q.blades = a.grama; if (a.torcida) q.crowd = a.torcida; if (a.sombra != null) q.shadow = a.sombra; if (a.borda != null) { q.borda = a.borda; q.bordaFixa = true; } if (a.nitidez) { q.pr = 2; q.fixa = a.nitidez; } if (a.brilho != null) q.luz = a.brilho; q.bloom ||= !!a.brilho; return q; },
  // aplica só o que mudou: refazer o estádio inteiro trava a tela por um instante
  avanca(k) {
    if (k === 'torcida' || k === 'tudo') { this.setTier(this.tier); this.zeraRitmo(); return; } const q = (this.q = this.receita());
    if (k === 'grama') this.world.setBlades(q.blades); if (k === 'sombra') this.world.setShadow(q.shadow); if (k !== 'grama' && k !== 'sombra') { if (k === 'nitidez') this.pr = 1; this.resize(); } this.zeraRitmo(); this.pintou = 0;
  },
};
export const telaAvancado = {
  avancado() { this.avAberto = true; this.avTela(); $('#panel .pb').scrollTop = 0; },
  avTela() {
    const s = store.s.set, a = s.av || {}, q = QUALITY[this.g.tier], modo = { auto: 'Automático', low: 'Leve', med: 'Médio', high: 'Alto' }[s.quality];
    this.panel('Avançado', `<div><p class="sub" style="margin:0">Você está no modo <strong>${modo}</strong>. O que mudar aqui vale por cima dele, e trocar de modo desfaz tudo.</p></div>
      ${Object.entries(OPC).map(([k, [t, L, d]]) => `<div><h3>${t}</h3>${this.seg('avMuda', `${k}:${a[k] ?? PADRAO[k](q)}`, L.map(([v, n]) => [`${k}:${v}`, k === 'nitidez' && !v && !['auto', 'high'].includes(s.quality) ? 'Do modo' : n]))}${d ? `<p class="sub" style="margin:6px 0 0">${d}</p>` : ''}</div>`).join('')}
      <div><h3>Velocidade</h3><div class="row"><span>Mostrar quadros por segundo</span>${this.sw('tFps', s.fps)}</div></div>
      <div class="opt">${this.g.aoVivo ? '' : '<button class="btn alt" data-act="medeTudo">Testar desempenho</button>'}${mexeu() ? `<button class="btn blue" data-act="avPadrao">Voltar ao padrão do ${modo}</button>` : ''}</div>`);
  },
  avMuda(v) { const [k, x] = v.split(':'), n = x === 'true' ? true : x === 'false' ? false : +x, a = { ...store.s.set.av }; if (n === PADRAO[k](QUALITY[this.g.tier])) delete a[k]; else a[k] = n; store.s.set.av = a; store.save(); this.g.avanca(k); this.avTela(); },
  avPadrao() { store.s.set.av = {}; store.save(); this.g.avanca('tudo'); this.avTela(); },
};
