// Quando a placa de vídeo derruba o 3D (o navegador chama de "contexto perdido"), a tela fica branca e as fotos do vestiário saem pretas.
// Aqui o jogo avisa, espera a placa voltar, refaz o que só existia na memória dela e segue num gráfico mais leve. Se ela não volta, oferece abrir de novo no Leve.
// O registro fica fora do progresso: é deste aparelho, não da conta
import { store } from './store.js';
import { sombraLeve } from './human.js';

const CHAVE = 'na-gaveta-placa', MES = 30 * 864e5, ESPERA = 5000, NIVEL = ['low', 'med', 'high'];
const le = () => { try { const x = JSON.parse(localStorage.getItem(CHAVE)); return x && NIVEL.includes(x.max) && Date.now() - x.t < MES ? x : null; } catch { return null; } };
const grava = (max) => { try { localStorage.setItem(CHAVE, JSON.stringify({ max, t: Date.now() })); } catch { /* sem memória: vale só agora */ } };
export const jaCaiu = () => !!le();

// "ANGLE (Intel, Intel(R) UHD Graphics 620 (0x5917) Direct3D11 vs_5_0 ps_5_0, D3D11)" vira "Intel(R) UHD Graphics 620"
export const nomePlaca = (t = '') => (/^ANGLE \([^,]*, (.*), [^,]*\)$/.exec(t)?.[1] || t).replace(/ \(0x[0-9a-f]+\)| Direct3D.*$/gi, '').trim();
// até onde o Automático pode ir com esta placa: sem placa de verdade, Leve; placa que divide a memória com o processador, Médio
export const limiteDa = (t) => (/swiftshader|llvmpipe|basic render|software/i.test(t) ? 'low' : /\bintel\b(?!.*\barc\b)|radeon(\(tm\))?( rx)?( vega( \d+)?| r\d| hd| \d{3}m?)? graphics/i.test(t) ? 'med' : 'high');
const menor = (a, b) => NIVEL[Math.min(NIVEL.indexOf(a), NIVEL.indexOf(b))];

export const jogoQueda = {
  // chamado logo depois de criar o desenhista: o three já ouve os mesmos avisos, e o dele roda antes
  vigia() {
    const gl = this.r.getContext(); try { const e = gl.getExtension('WEBGL_debug_renderer_info'); this.placa3d = nomePlaca(String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '')); } catch { this.placa3d = ''; }
    this.canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); this.caiu3d(); }); this.canvas.addEventListener('webglcontextrestored', () => this.voltou3d());
  },
  nome3d: nomePlaca,
  teto3d(t) { return menor(menor(t, limiteDa(this.placa3d || '')), le()?.max || 'high'); },
  caiu3d() {
    if (this.caiu) return; this.caiu = true; const pior = le();
    // com a aba escondida quase sempre é o computador que dormiu ou trocou o driver: não é o jogo que pesou
    if (!document.hidden) { grava(pior ? 'low' : NIVEL[Math.max(0, NIVEL.indexOf(this.tier) - 1)]); store.s.set.quality = 'auto'; store.s.set.av = {}; store.save(); }
    this.avisa3d(false); clearTimeout(this.esperaT); this.esperaT = setTimeout(() => { if (this.caiu) this.avisa3d(true); }, ESPERA);
  },
  voltou3d() {
    clearTimeout(this.esperaT); sombraLeve(this.r); this.compT = null; this.fotos = {}; const m = this.ui.mini; if (m) m.fotos.clear(); for (const i of document.querySelectorAll('img[data-mini]')) { delete i.dataset.k; i.classList.remove('ok'); }
    this.caiu = false; this.setTier(this.pickTier()); this.zeraRitmo(); this.pintou = 0; document.getElementById('queda')?.remove();
  },
  avisa3d(fim) {
    let q = document.getElementById('queda'); if (!q) { q = document.createElement('div'); q.id = 'queda'; q.setAttribute('role', 'alertdialog'); q.setAttribute('aria-label', 'A placa de vídeo parou'); document.body.append(q); }
    q.innerHTML = `<div class="box"><h2>A placa de vídeo parou</h2><p>${fim ? 'O navegador desligou o 3D do jogo. Seu progresso está salvo. Se o aviso voltar, feche o navegador inteiro e abra de novo.' : 'Refazendo o estádio num gráfico mais leve. Leva alguns segundos.'}</p>${fim ? '<div class="acts"><button class="btn" type="button">Abrir no gráfico Leve</button></div><p class="sub"></p>' : ''}</div>`;
    if (!fim) return; q.querySelector('.sub').textContent = this.placa3d ? 'Placa: ' + this.placa3d : ''; const b = q.querySelector('button'); b.onclick = () => { grava('low'); store.flush(); location.reload(); }; b.focus();
  },
};
