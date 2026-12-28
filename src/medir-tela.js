// Tela do teste de desempenho, em Ajustes: mede no aparelho e mostra um resumo que dá para mandar.
import { store } from './store.js';
import { $, esc } from './util.js';
import { medir } from './medir.js';
import { mexeu } from './avancado.js';

const faixas = (r) => { const s = r?.reduce((a, b) => a + b, 0); return s ? ['8 ms', '12 ms', '17 ms', '25 ms', 'mais'].map((n, i) => [n, Math.round(r[i] / s * 100)]).filter(([, v]) => v).map(([n, v]) => `${n} ${v}%`).join(', ') : 'sem dados'; };
export const telaMedir = {
  async medeTudo() {
    const g = this.g; if (g.medindo || g.aoVivo) return;
    if (g.phase !== 'aim' || g.jg || g.g || g.ses?.demo) return this.modal('<h2>Comece uma falta antes</h2><p>O teste mede o jogo andando. Entre em Faltas, espere a hora de chutar, pause e toque em Ajustes, Avançado, Testar desempenho.</p><button class="btn blue" data-act="closeModal">Entendi</button>');
    this.mdP = false; const raiz = document.documentElement.classList, H = $('#hud'), hud = H.hidden; this.modal('<h2>Testando o aparelho</h2><p>Leva uns 2 minutos. Não saia do jogo. A imagem vai mudar várias vezes.</p><div class="bar"><i id="mdB" style="width:0"></i></div><p class="sub" id="mdN"></p><button class="btn alt" data-act="mdPara">Parar</button>');
    raiz.add('medindo'); H.hidden = false; let r; try { await new Promise((ok) => setTimeout(ok, 350)); r = await medir(g, (k, n) => { const b = $('#mdB'), t = $('#mdN'); if (b) b.style.width = Math.round(k * 100) + '%'; if (t) t.textContent = n; }, () => this.mdP || document.hidden, this.mdS); } catch (e) { console.error(e); this.modal('<h2>O teste não terminou</h2><p>Feche o jogo, abra de novo e tente outra vez.</p><button class="btn blue" data-act="closeModal">Fechar</button>'); return; } finally { raiz.remove('medindo'); H.hidden = hud; }
    const a = r.antes, T = ['Na gaveta, teste longo', `Antes: ${Math.round(a.ult || 0)} fps, nitidez ${Math.round(a.pr * 100)}%, tela ${a.tela || 60}${a.freio > 0 ? ', freio ligado' : ''}, jogo ${(a.cpu || 0).toFixed(1).replace('.', ',')} ms`, `Qualidade ${store.s.set.quality}, limite ${store.s.set.teto || 'máximo'}, ${r.tela.join('x')}`, ...(mexeu() ? [`Avançado: ${Object.entries(store.s.set.av).map((x) => x.join(' ')).join(', ')} (o teste usa o modo puro)`] : []), `Fps a cada 10 s: ${a.hist.map(([f, k, x]) => f + (k < 100 ? '/' + k : '') + (x ? '*' : '')).join(' ') || 'sem dados'}`, `Intervalo da tela: ${faixas(r.telaR)}`, 'Fps a cada 3 s, em cada caso:', ...r.R.map(([n, L]) => `${n}: ${L.map(Math.round).join(' ')}`), ...(r.fim ? [`Terminou em ${r.fim}`] : [])]; this.mdT = T.join('\n');
    this.modal(`<h2>${r.R.length < r.casos ? 'Teste interrompido' : 'Resultado'}</h2><p>${r.R.length < r.casos ? 'Faltou uma parte. Se puder, faça de novo sem sair do jogo.' : 'Copie e mande este texto.'}</p><pre class="md">${esc(T.slice(1).join('\n'))}</pre><div class="acts"><button class="btn blue" data-act="mdManda">Copiar resultado</button><button class="btn alt" data-act="closeModal">Fechar</button></div>`);
  },
  mdPara() { this.mdP = true; },
  mdManda(_, b) { return this.copia(this.mdT, b); },
};
