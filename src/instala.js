// Colocar o jogo na tela inicial e abrir sem internet. Só existe no site.
import { ehIOS } from './vibra.js';
const ua = navigator.userAgent;
export const instala = {
  site: !!window.__site, pedido: null, mudou: () => {},
  app: matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches && !document.fullscreenElement || navigator.standalone === true,
  // navegador embutido de outro aplicativo não instala
  embutido: /FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly|Twitter/i.test(ua),
  da() { return this.site && !this.app && (ehIOS || !!this.pedido || this.embutido || /Android/.test(ua)); },
  iniciar() {
    if (!this.site) return;
    if ('serviceWorker' in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.pedido = e; this.mudou(); });
    addEventListener('appinstalled', () => { this.pedido = null; this.app = true; this.mudou(); });
  },
};
