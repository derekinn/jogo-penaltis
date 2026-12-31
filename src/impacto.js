// O peso do chute: o instante parado no contato, a bola que amassa e estica, a câmera que corre atrás dela e o tranco na rede. Entra no motor por Object.assign em game.js.
// Nada aqui muda a trajetória, o goleiro nem a dificuldade: só o ritmo em que o lance é mostrado. Ao vivo os dois aparelhos precisam andar juntos, então lá o tempo não para.
import * as THREE from './three-lib.js';
import { store } from './store.js';
import { clamp } from './util.js';
import { sfx } from './audio.js';

const D = new THREE.Vector3(), M = new THREE.Matrix4(), E = new THREE.Matrix4();
const ESPERA = 0.32;   // tempo máximo entre a linha e a rede: bola fraca pode nem chegar nela

export const impacto = {
  impZera() { this.gel = this.zum = this.espR = 0; this.naRedeF = []; this.contato = 9; },
  // contato do pé (ou da testa) com a bola. p = força de 0 a 1
  impChute(p, leve, def) {
    this.impZera(); this.contato = 0; this.calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; if (def || leve) return;
    if (!this.aoVivo) this.gel = 0.02 + p * 0.05; if (!this.calmo) this.zum = 0.05 * p;
    if (!this.pressao) sfx.sobe(clamp(this.bp.z / Math.max(6, -this.sh.v.z) * 1.08, 0.3, 1.5));   // no lance que decide a torcida fica muda, e o silêncio vale mais
  },
  // o gol vale na linha, mas quem dá o peso é a rede: a câmera lenta, o cartaz e a vibração esperam por ela
  impGol() { if (this.aoVivo) return this.impRede(0); this.espR = ESPERA; },
  naRede(f) { if (this.espR > 0) this.naRedeF.push(f); else f(); },
  impRede(hit) {
    this.espR = 0; this.scale = 0.3; this.slow = 0.55; const k = clamp(hit / 22);
    if (hit && !this.aoVivo) { this.gel = 0.03 + k * 0.045; if (!this.calmo) this.zum = -0.07 * k; if (store.s.set.shake) this.shake = Math.max(this.shake, 0.02 + k * 0.05); this.world.shakeG = 0.004 + k * 0.008; }
    const F = this.naRedeF; this.naRedeF = []; for (const f of F) f();
  },
  // devolve quanto o tempo anda neste quadro
  impTempo(real) {
    this.contato += real; this.zum *= Math.exp(-7 * real); if (this.espR > 0 && (this.espR -= real) <= 0) this.impRede(0);
    if (this.gel > 0) { this.gel -= real; return 0.03; } return 1;
  },
  // a bola achata no pé e estica na direção do voo enquanto está rápida
  impBola() {
    const m = this.bm, b = this.ball, v = b?.v, voa = (this.phase === 'fly' || this.phase === 'defFly') && v && !b.held && m.visible; let k = 1;
    if (voa) { const s = Math.hypot(v.x, v.y, v.z), q = clamp((s - 9) / 22); k = this.gel > 0 && this.contato < 0.12 ? 1 - 0.2 * q : 1 + q * (0.1 + 0.3 * Math.exp(-this.contato * 11)); if (Math.abs(k - 1) > 0.01) D.set(v.x / s, v.y / s, v.z / s); }
    if (Math.abs(k - 1) <= 0.01) { m.matrixAutoUpdate = true; return; }
    const l = 1 / Math.sqrt(k), a = k - l, { x, y, z } = D; E.set(l + a * x * x, a * x * y, a * x * z, 0, a * x * y, l + a * y * y, a * y * z, 0, a * x * z, a * y * z, l + a * z * z, 0, 0, 0, 0, 1);
    m.matrixAutoUpdate = false; m.matrix.makeRotationFromQuaternion(m.quaternion).premultiply(E).premultiply(M.makeTranslation(m.position.x, m.position.y, m.position.z)); m.matrixWorldNeedsUpdate = true;
  },
};
