// Grava o replay em vídeo enquanto ele passa: copia cada quadro do jogo para uma tela 9:16 (ou 16:9), escreve por cima e junta o som.
// Onde o navegador não grava vídeo, devolve uma foto do lance.
import { trilha } from './audio.js';
import { clamp, smooth } from './util.js';

const CARTAO = 1700, QPS = 30, SITE = 'golnagaveta.vercel.app';
// MP4 com H.264 primeiro: é o que o WhatsApp e o Instagram aceitam
const TIPOS = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const tipoVideo = () => (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? '' : TIPOS.find((t) => MediaRecorder.isTypeSupported(t)) || '');
const fonte = (px, larg, peso) => `${peso} ${larg} ${px}px Saira, "Arial Narrow", Arial, sans-serif`;
// O Safari ignora a largura da letra no canvas e escreve tudo mais largo. Aqui o texto é espremido até a largura certa, e nunca passa de max
const LARG = { 'extra-condensed': 0.76, condensed: 0.88 };
function mede(x, t, px, larg, peso, max) { x.font = fonte(px, 'normal', peso); const n = x.measureText(t).width; x.font = fonte(px, larg, peso); const w = x.measureText(t).width, k = w > n * 0.97 ? LARG[larg] : 1; return { w: Math.min(w * k, max), k: Math.min(k, max / w) }; }
function escreve(x, t, cx, y, px, larg = 'extra-condensed', peso = 800, max = 1e4) { const m = mede(x, t, px, larg, peso, max); x.save(); x.translate(cx, y); x.scale(m.k, 1); x.fillText(t, 0, 0); x.restore(); return m.w; }

export class Gravador {
  constructor(fonte, { titulo, linha }) {
    this.fonte = fonte; this.titulo = titulo; this.linha = linha; const pe = fonte.height > fonte.width; this.c = document.createElement('canvas'); this.c.width = pe ? 720 : 1280; this.c.height = pe ? 1280 : 720;
    this.x = this.c.getContext('2d', { alpha: false }); this.foto = document.createElement('canvas'); this.foto.width = this.c.width; this.foto.height = this.c.height; this.partes = []; this.fim = 0; this.resto = 1 / QPS;
    this.faixa = document.createElement('canvas'); this.faixa.width = this.c.width; this.faixa.height = this.c.height; this.placa(this.faixa.getContext('2d'), this.c.width, this.c.height);   // os letreiros não mudam: são escritos uma vez só
  }
  // 30 quadros por segundo com passos iguais: sobra metade do tempo para o celular codificar, e o movimento não engasga. Devolve quanto andar, ou 0 para esperar
  passo(raw) { this.resto += raw; if (this.resto < 1 / QPS - 0.005) return 0; const d = this.resto, e = d - 1 / QPS; this.resto = 0; if (Math.abs(e) > 0.007) return Math.min(d, 0.1); this.resto = e; return 1 / QPS; }
  // desenha do tamanho do vídeo, sem passar do dobro de pontos do jogo normal (são metade dos quadros)
  nitidez(w, h, base) { return Math.min(Math.max(this.c.width / w, this.c.height / h), base * 1.41); }
  liga() {
    this.ligado = true; const tipo = tipoVideo(); if (!tipo) return;
    try {
      this.st = this.c.captureStream() /* sem ritmo fixo: cada quadro desenhado entra uma vez */; this.som = trilha(); if (this.som) this.st.addTrack(this.som.faixa);
      this.rec = new MediaRecorder(this.st, { mimeType: tipo, videoBitsPerSecond: 8e6, audioBitsPerSecond: 128e3 }); this.rec.ondataavailable = (e) => { if (e.data?.size) this.partes.push(e.data); }; this.rec.onerror = () => { this.falhou = true; }; this.rec.start();
    } catch { this.falhou = true; }
  }
  // chamado logo depois de cada quadro do jogo. bate: é o quadro que vale como foto
  quadro(bate) {
    const { c, x, fonte: f } = this, W = c.width, H = c.height, k = Math.max(W / f.width, H / f.height), w = f.width * k, h = f.height * k; x.drawImage(f, (W - w) / 2, (H - h) / 2, w, h); x.drawImage(this.faixa, 0, 0);
    if (bate || !this.temFoto) { this.foto.getContext('2d').drawImage(c, 0, 0); this.temFoto = true; }
    if (this.fim) this.cartao(x, W, H, (performance.now() - this.fim) / 1000); if (!this.ligado) this.liga();
  }
  placa(x, W, H) {
    const m = 40, b = H - (H > W ? 150 : 56), max = W - m * 2 - 48, a = mede(x, this.titulo, 76, 'extra-condensed', 800, max).w, l = mede(x, this.linha, 34, 'condensed', 650, max).w; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    x.fillStyle = '#ffd21f'; x.fillRect(m, b - 148, a + 48, 92); x.fillStyle = '#1533b5'; x.fillRect(m, b - 56, l + 48, 56); x.fillStyle = '#fff'; escreve(x, this.linha, m + 24, b - 17, 34, 'condensed', 650, max); x.fillStyle = '#0b1445'; escreve(x, this.titulo, m + 24, b - 76, 76, 'extra-condensed', 800, max);
    x.textAlign = 'right'; const y = H > W ? 130 : 78, n = mede(x, 'Na gaveta', 46, 'extra-condensed', 800, max).w; x.fillStyle = '#1533b5'; x.fillRect(W - m - n - 36, y - 50, n + 36, 68); x.fillStyle = '#fff'; escreve(x, 'Na gaveta', W - m - 18, y, 46);
  }
  // fecho do vídeo: o azul do jogo entra inclinado, com o nome e o endereço
  cartao(x, W, H, t) {
    const e = smooth(clamp(t / 0.35)), d = W * 0.24, r = -d + (W + d) * e; x.fillStyle = '#1533b5'; x.beginPath(); x.moveTo(0, 0); x.lineTo(r + d, 0); x.lineTo(r, H); x.lineTo(0, H); x.fill(); const a = clamp((t - 0.3) / 0.2); if (!a) return;
    const s = Math.min(W, H * 0.9) / 720, cx = W / 2, cy = H / 2, max = W * 0.8; x.globalAlpha = a; x.textAlign = 'center'; x.fillStyle = '#fff'; escreve(x, 'Na gaveta', cx, cy - 10 * s, 170 * s, 'extra-condensed', 800, max); escreve(x, 'Duvido você fazer igual', cx, cy + 62 * s, 48 * s, 'condensed', 650, max);
    const l = mede(x, SITE, 50 * s, 'condensed', 750, max).w; x.fillStyle = '#ffd21f'; x.fillRect(cx - l / 2 - 28 * s, cy + 108 * s, l + 56 * s, 84 * s); x.fillStyle = '#0b1445'; escreve(x, SITE, cx, cy + 166 * s, 50 * s, 'condensed', 750, max); x.globalAlpha = 1;
  }
  // mostra o cartão final e devolve o arquivo pronto, ou null
  async fecha() {
    this.fim = performance.now(); if (this.rec && !this.falhou) { await new Promise((ok) => setTimeout(ok, CARTAO)); if (this.morto) return null; const b = await this.para(); if (this.morto) return null; if (b) return b; }
    this.solta(); const b = this.temFoto && (await new Promise((ok) => this.foto.toBlob(ok, 'image/jpeg', 0.92))); return b ? new File([b], 'na-gaveta.jpg', { type: 'image/jpeg' }) : null;
  }
  async para() {
    const r = this.rec, pronto = new Promise((ok) => { r.onstop = () => ok(true); setTimeout(ok, 5000); }); try { r.stop(); } catch { return null; } await pronto; this.solta();
    const tipo = (r.mimeType || this.partes[0]?.type || 'video/mp4').split(';')[0], b = new Blob(this.partes, { type: tipo }); return b.size > 4000 ? new File([b], `na-gaveta.${tipo.includes('webm') ? 'webm' : 'mp4'}`, { type: tipo }) : null;
  }
  solta() { this.som?.solta(); this.som = null; for (const t of this.st?.getTracks() || []) t.stop(); }
  cancela() { this.morto = true; if (this.rec) { this.rec.ondataavailable = null; try { if (this.rec.state !== 'inactive') this.rec.stop(); } catch { /* já parou */ } } this.solta(); }
}
