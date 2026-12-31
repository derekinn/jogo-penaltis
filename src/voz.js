// Narração com voz. As falas foram gravadas antes (pasta voz/) e vêm num pacote só, baixado na primeira partida com a voz ligada. Frase sem gravação continua só no texto.
import { locutor } from './audio.js';
import { vozDe } from './narra.js';
const VERSAO = typeof __VOZ__ === 'undefined' ? '' : __VOZ__, GUARDA = 'voz-gaveta', PRONTAS = 14, ESPERA = 2600;
export const voz = {
  ligada: true, idx: null, dados: null, pedido: null, prontas: new Map(), fila: null, vez: 0, ate: 0, fim: 0, dita: '', ultGrito: '',
  // o pacote fica guardado no aparelho, separado do jogo: uma versão nova do jogo não baixa as falas de novo
  baixa() {
    if (this.idx || !this.ligada || !/^http/.test(location.protocol)) return this.pedido || Promise.resolve(!!this.idx);
    return (this.pedido ||= (async () => {
      const url = `/voz.bin?v=${VERSAO}`, c = await globalThis.caches?.open(GUARDA).catch(() => null); let r = await c?.match(url).catch(() => null);
      if (!r) { r = await fetch(url); if (!r.ok) throw new Error('voz'); if (c) { const copia = r.clone(); (async () => { for (const k of await c.keys()) await c.delete(k); await c.put(url, copia); })().catch(() => {}); } }
      const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true); this.idx = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); this.dados = b.slice(4 + n);
      for (const g of ['#gol', '#gol2', '#golaco', '#defendeu']) this.prepara(g); return true;
    })().catch(() => { setTimeout(() => (this.pedido = null), 30000); return false; }));
  },
  // abre o mp3 e guarda as últimas falas abertas; os gritos ficam sempre à mão
  async prepara(t) {
    const i = this.idx?.[t]; if (!i) return null; let p = this.prontas.get(t); if (p) { this.prontas.delete(t); this.prontas.set(t, p); return p; }
    p = locutor.abre(this.dados.slice(i[0], i[0] + i[1])).catch(() => null); this.prontas.set(t, p); for (const k of this.prontas.keys()) { if (this.prontas.size <= PRONTAS) break; if (k[0] !== '#') this.prontas.delete(k); }
    const b = await p; if (!b) this.prontas.delete(t); return b;
  },
  // Uma frase nova corta a anterior, mas nunca corta um grito: espera ele acabar. Se demorar demais, a frase já perdeu a hora
  async fala(texto) {
    const t = vozDe(texto), eu = ++this.vez; clearTimeout(this.fila); if (!this.ligada || !this.idx?.[t]) return; const t0 = performance.now(), b = await this.prepara(t); if (!b || eu !== this.vez) return;
    const falta = this.ate - performance.now(); if (performance.now() - t0 + Math.max(0, falta) > ESPERA) return;
    this.fila = setTimeout(() => { if (eu === this.vez && this.ligada && locutor.toca(b)) { this.dita = t; this.fim = performance.now() + b.duration * 1000; } }, Math.max(0, falta));
  },
  async grito(...opcoes) {
    if (!this.ligada || !this.idx) return; const l = opcoes.filter((t) => this.idx[t]), o = l.filter((t) => t !== this.ultGrito), t = (o.length ? o : l)[(Math.random() * (o.length || l.length)) | 0], t0 = performance.now(), b = t && (await this.prepara(t)); if (!b || performance.now() - t0 > 400) return;
    if (locutor.toca(b)) { this.ultGrito = this.dita = t; this.fim = this.ate = performance.now() + b.duration * 1000 + 60; }
  },
  resta() { return this.ligada ? Math.max(0, this.fim - performance.now()) : 0; },   // quanto falta, em ms, para a fala que está no ar
  // sem `ja`, a fala em curso termina, mas nada novo entra
  cala(ja) { this.vez++; clearTimeout(this.fila); if (ja) { this.ate = this.fim = 0; locutor.para(); } },
  liga(v) { this.ligada = v; if (v) return this.baixa(); this.cala(true); return Promise.resolve(false); },
};
