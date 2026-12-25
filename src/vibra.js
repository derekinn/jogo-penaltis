// Vibração: Android usa a API padrão. O iPhone não tem essa API; até o iOS 26.4 dá para pedir um toque curto por um interruptor nativo escondido.
export const ehIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const PAD = { toque: 6, passo: 10, trave: [45, 35, 70], barreira: 45, defesa: 60, gol: [70, 50, 70, 50, 220], errou: 35, vitoria: [80, 60, 80, 60, 80, 60, 320], alvo: [25, 30, 45] };
let rot = null;
function tique() {
  if (!rot) { rot = document.createElement('label'); rot.ariaHidden = 'true'; rot.style.display = 'none'; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); rot.append(i); document.head.append(rot); }
  rot.click();
}
export const vibra = {
  ligada: true, existe: ehIOS || 'vibrate' in navigator,
  faz(n, k = 1) {
    if (!this.ligada || document.hidden) return; const p = n === 'chute' ? Math.round(14 + 34 * k) : PAD[n];
    try { if (navigator.vibrate) navigator.vibrate(p); else if (ehIOS) { const v = [].concat(p); let t = 0; v.forEach((d, i) => { if (i % 2 === 0) setTimeout(tique, t); t += Math.max(d, 45); }); } } catch { /* sem vibração neste aparelho */ }
  },
};
