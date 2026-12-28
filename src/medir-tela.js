// Tela do teste de desempenho, em Ajustes: mede no aparelho e mostra um resumo que dá para mandar.
import { store } from './store.js';
import { $, esc } from './util.js';
import { medir } from './medir.js';

const n1 = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ','), pc = (v) => Math.min(100, Math.round(v * 100)) + '%';
const faixas = (r) => { const s = r?.reduce((a, b) => a + b, 0); return s ? ['8 ms', '12 ms', '17 ms', '25 ms', 'mais'].map((n, i) => [n, Math.round(r[i] / s * 100)]).filter(([, v]) => v).map(([n, v]) => `${n} ${v}%`).join(', ') : 'sem dados'; };
export const telaMedir = {
  async medeTudo() {
    const g = this.g; if (g.medindo || g.aoVivo) return; this.modal('<h2>Testando o aparelho</h2><p>Leva uns 20 segundos. A tela pode piscar.</p><div class="bar"><i id="mdB" style="width:0"></i></div>');
    let r; try { await new Promise((ok) => setTimeout(ok, 350)); r = await medir(g, (k) => { const b = $('#mdB'); if (b) b.style.width = Math.round(k * 100) + '%'; }); } catch (e) { console.error(e); this.modal('<h2>O teste não terminou</h2><p>Feche o jogo, abra de novo e tente outra vez.</p><button class="btn blue" data-act="closeModal">Fechar</button>'); return; }
    const a = r.antes, q = r.veloz.gpu, calor = q < 0.8, L = [['Quadro inteiro', `${n1(r.tudo)} ms (no fim, ${n1(r.fim)})`], ...r.partes.map(([n, v]) => [n[0].toUpperCase() + n.slice(1), n1(v) + ' ms'])];
    const T = [`Na gaveta, teste de desempenho`, `Placa de vídeo: ${pc(q)} do melhor daqui (${n1(r.bruto.gpu)} ms)`, `Processador: ${pc(r.veloz.cpu)} do melhor daqui (${n1(r.bruto.cpu)} ms)`, `Contas do jogo por quadro: ${n1(a.cpu || 0)} ms`, `Antes do teste: ${Math.round(a.ult || 0)} fps, nitidez ${pc(a.pr)}, tela ${a.tela || 60}${a.freio > 0 ? ', freio de calor ligado' : ''}`, `Qualidade ${store.s.set.quality}, limite ${store.s.set.teto || 'máximo'}, ${r.tela.join('x')}, momento ${r.cena}`, `Fps a cada 10 s: ${a.hist.map(([f, k, x]) => f + (k < 100 ? '/' + k : '') + (x ? '*' : '')).join(' ') || 'sem dados'}`, `Intervalo da tela em jogo: ${faixas(r.telaR)}`, 'Desenhando no ritmo da tela (tela pede / jogo entrega):', ...r.ritmo.map(([n, t, d]) => `${n[0].toUpperCase() + n.slice(1)}: ${Math.round(t)} / ${n === 'nada' ? '-' : Math.round(d)}`), 'Em rajada:', ...L.map((x) => x.join(': '))]; this.mdT = T.join('\n');
    this.modal(`<h2>Resultado</h2><p>${r.nova ? 'Primeira medição neste aparelho. Ela serve de comparação para a próxima, feita quando o jogo cair.' : calor ? `A placa de vídeo está a ${pc(q)} da velocidade que já teve aqui. É o aparelho se protegendo do calor ou economizando energia.` : 'A placa de vídeo está na velocidade normal dela.'}</p><pre class="md">${esc(T.slice(1).join('\n'))}</pre><div class="acts"><button class="btn blue" data-act="mdManda">Copiar resultado</button><button class="btn alt" data-act="closeModal">Fechar</button></div>`);
  },
  mdManda(_, b) { return this.copia(this.mdT, b); },
};
