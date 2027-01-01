// Miniaturas do vestiário: a cabeça do jogador com cada opção, desenhada num canto da tela antes do quadro normal.
// Uma por vez, só das que estão à vista, e guardada enquanto o visual não muda.
import * as THREE from 'three';
import { headGeo, charMats } from './body.js';
import { Kicker } from './human.js';
import { alterna, SOMA, SHOP } from './data.js';

// de onde olhar: [giro, altura do centro, tamanho do quadro, desvio para o lado]. O giro é da cabeça, em radianos
const FRENTE = [0.35, 0.135, 0.34], VISTA = { hair: [0.6, 0.145, 0.39], tinta: [0.75, 0.145, 0.39], enf: [1.1, 0.12, 0.36], risco: [1.25, 0.16, 0.27], brow: [0, 0.155, 0.15], pint: [-0.3, 0.118, 0.19], beard: [0.3, 0.075, 0.22], nose: [0.5, 0.122, 0.15], mouth: [0.2, 0.077, 0.13], face: [0.2, 0.12, 0.3], traco: [0.35, 0.115, 0.27], ear: [1.15, 0.105, 0.13, -0.034], acc: FRENTE };
const ATRAS = { pony: 1.35, bun: 1.5, dreadsP: 1.3, trancasP: 1.3, boxeadora: 2.1, mullet: 1.25, trancas: 1, trancasZ: 1, box: 0.9 };
// o que muda a cabeça; a chave da foto só olha para isso
const CAMPOS = ['skinC', 'hair', 'hairC', 'beard', 'acc', 'accC', 'face', 'traco', 'nose', 'mouth', 'brow', 'eye', 'ear', 'tinta', 'tintaC', 'beardC', 'browC', 'enf', 'enfC', 'risco', 'pint', 'pintC', 'time'];
export const TEM_MINI = new Set(Object.keys(VISTA));

export class Mini {
  constructor(game) { this.g = game; this.fotos = new Map(); this.n = 0; }
  olhar(cat, id) {
    const e = this.g.myLook(), L = { ...e, [cat]: SOMA.includes(cat) && id !== 'none' ? (cat === 'acc' ? id : alterna(cat, 'none', id)) : id };
    if (cat === 'hair') { L.acc = 'none'; L.enf = 'none'; L.risco = 'none'; } if (['tinta', 'risco', 'enf'].includes(cat)) L.acc = 'none'; if (cat === 'risco') L.enf = 'none'; if (['brow', 'pint', 'nose', 'face', 'traco', 'beard', 'mouth'].includes(cat)) L.acc = 'none'; if (cat === 'brow') { L.hair = 'buzz'; L.tinta = 'none'; L.risco = 'none'; }
    return L;
  }
  // visual salvo: o corpo inteiro
  veste(i) { return this.g.ui.vsVeste(this.g.ui.vsLista()[i] || {}); }
  chave(cat, id) { if (cat === 'corpo') return cat + JSON.stringify([this.g.ui.vsLista()[id], this.g.detail]); const L = this.olhar(cat, id); return cat + CAMPOS.map((k) => L[k]).join('|'); }
  // já tem foto? devolve; senão devolve vazio e ela aparece quando ficar pronta
  de(cat, id) { return this.fotos.get(this.chave(cat, id)) || ''; }
  // por tempo, não por quadro: em 120 Hz o ritmo é o mesmo, e depois de uma foto demorada o jogo respira antes da próxima
  passo() {
    const t0 = performance.now(); if (t0 < (this.prox || 0)) return; this.prox = t0 + 50; const pb = document.querySelector('.pb'); if (!pb) return; const R = pb.getBoundingClientRect(); if (!R.height) return;
    for (const m of pb.querySelectorAll('img[data-mini]')) {
      const [cat, id] = m.dataset.mini.split(':'), q = m.getBoundingClientRect(); if (q.bottom < R.top - 60 || q.top > R.bottom + 60 || q.right < 0) continue; const k = this.chave(cat, id); if (m.dataset.k === k) continue;
      const tem = this.fotos.get(k), u = tem || this.tira(cat, id); if (!tem) { if (this.fotos.size > 260) this.fotos.delete(this.fotos.keys().next().value); this.fotos.set(k, u); } m.src = u; m.dataset.k = k; m.classList.add('ok'); if (!tem) { const t = performance.now(); this.prox = t + Math.min(160, Math.max(50, (t - t0) * 5)); return; }
    }
  }
  estudio() {
    if (!this.sc) { this.sc = new THREE.Scene(); this.mat = charMats(null).head; const s = new THREE.DirectionalLight('#fff4e0', 2.6), b = new THREE.DirectionalLight('#cfe0ff', 1.3); s.position.set(1.2, 1.6, 2.2); b.position.set(-2, 1, -0.6); this.sc.add(new THREE.HemisphereLight('#eaf2ff', '#8a94a6', 1.9), s, b); this.cam = new THREE.PerspectiveCamera(16, 1, 0.1, 10); this.cv = document.createElement('canvas'); this.vp = new THREE.Vector4(); this.sci = new THREE.Vector4(); this.cor = new THREE.Color(); }
  }
  // monta o desenho da miniatura com antecedência, para a primeira não travar a abertura do vestiário
  aquece() { this.estudio(); const g = this.g, geo = headGeo(this.olhar('nose', 'none'), 2), m = new THREE.Mesh(geo, this.mat); this.sc.environment = g.scene.environment; this.sc.add(m); g.r.setRenderTarget(null); g.r.compile(this.sc, this.cam); this.sc.remove(m); geo.dispose(); }
  tira(cat, id) {
    this.estudio(); const g = this.g, r = g.r, C = r.domElement, corpo = cat === 'corpo', T = Math.min(corpo ? 360 : 200, C.width, C.height); g.pintou = 0;
    let geo, m, boneco; const [gi, cy, S, cx = 0] = corpo ? [0.38, 0.93, 2.06] : VISTA[cat];
    if (corpo) { const e = this.veste(id), k = e.build && SHOP.size.find((x) => x.id === e.size)?.k || 1; boneco = new Kicker(g.myLook(e), g.myKit(e)); m = boneco.group; this.sc.add(m); boneco.posa(0.4, 0, 0, gi); boneco.h.blob.visible = false; m.scale.setScalar(1 / Math.max(1, k)); m.updateMatrixWorld(true); } else { geo = headGeo(this.olhar(cat, id), 0); m = new THREE.Mesh(geo, this.mat); m.rotation.y = cat === 'hair' ? ATRAS[id] ?? gi : gi; this.sc.add(m); } this.sc.environment = g.scene.environment;
    const d = S / 2 / Math.tan(Math.PI * 8 / 180); this.cam.position.set(cx, cy + d * 0.09, d); this.cam.lookAt(cx, cy, 0); this.cam.updateMatrixWorld();
    const pr = r.getPixelRatio(), luz = r.toneMappingExposure, corte = r.getScissorTest(), rt = r.getRenderTarget(), a0 = r.getClearAlpha(); r.getViewport(this.vp); r.getScissor(this.sci); r.getClearColor(this.cor);
    r.setRenderTarget(null); r.setViewport(0, 0, T / pr, T / pr); r.setScissor(0, 0, T / pr, T / pr); r.setScissorTest(true); r.setClearColor(corpo ? '#aebfce' : '#dfe8ee', 1); r.toneMappingExposure = 1; r.clear(); r.render(this.sc, this.cam);
    this.cv.width = this.cv.height = T; this.cv.getContext('2d').drawImage(C, 0, C.height - T, T, T, 0, 0, T, T);
    r.setRenderTarget(rt); r.setViewport(this.vp); r.setScissor(this.sci); r.setScissorTest(corte); r.setClearColor(this.cor, a0); r.toneMappingExposure = luz; this.sc.remove(m); geo?.dispose(); boneco?.h.dispose(); return this.cv.toDataURL('image/jpeg', 0.86);
  }
}
