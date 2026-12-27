// Festa de campeão: palco, taça erguida, companheiros pulando, papel picado e fogos. Entra no jogo (Game) como as jogadas de falta.
import * as THREE from './three-lib.js';
import { makeBall, R } from './physics.js';
import { mergeGeometries } from './three-lib.js';
import { sfx } from './audio.js';
import { vibra } from './vibra.js';
import { rand, pick, lerp, smooth, damp } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), OURO = ['#ffd21f', '#fff3b0', '#e8a800'], ALTO = 0.3, FUNDO = 13;   // de frente para a luz, com o gol e o telão atrás
// taça do jogo: um cálice de duas alças, que não imita nenhuma taça de verdade
function fazTaca() {
  const P = [[0, 0], [0.1, 0], [0.1, 0.035], [0.062, 0.06], [0.026, 0.11], [0.022, 0.17], [0.04, 0.2], [0.085, 0.25], [0.118, 0.33], [0.128, 0.43], [0.135, 0.445], [0.122, 0.445], [0.108, 0.34], [0.07, 0.265], [0, 0.245]].map(([x, y]) => new THREE.Vector2(x, y));
  const alca = (s) => { const g = new THREE.TorusGeometry(0.062, 0.011, 8, 18, Math.PI * 1.15); g.rotateZ(-Math.PI * 0.55); g.scale(1, 1.25, 1); if (s < 0) g.rotateY(Math.PI); g.translate(s * 0.118, 0.345, 0); return g; }, corpo = new THREE.LatheGeometry(P, 40);
  const ouro = new THREE.Mesh(mergeGeometries([corpo, alca(1), alca(-1)].map((g) => { g.deleteAttribute('uv'); return g; })), new THREE.MeshStandardMaterial({ color: '#ffc531', metalness: 0.72, roughness: 0.24, emissive: '#5a3a00', emissiveIntensity: 0.5, side: THREE.DoubleSide }));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.075, 32), new THREE.MeshStandardMaterial({ color: '#0f5a34', roughness: 0.35 })); base.position.y = -0.037; ouro.castShadow = base.castShadow = true; const g = new THREE.Group(); g.add(ouro, base); return g;
}
function fazPalco(a, b) { const g = new THREE.Group(), m = (w, h, d, c, y, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); o.position.set(0, y, z); o.receiveShadow = true; g.add(o); return o; }; m(5.2, ALTO, 2.6, '#14255c', ALTO / 2); m(5.24, 0.07, 2.64, a, ALTO - 0.035); m(5.22, 0.05, 2.62, b, 0.06); return g; }
// [x, z, giro, comemoração, começo] de cada companheiro em volta de quem ergue a taça
const GRUPO = [[-0.95, -0.12, 0.3, 'soco', 0.2], [0.95, -0.16, -0.3, 'vibra', 0.5], [-1.85, -0.5, 0.45, 'pula', 0.1], [1.85, -0.46, -0.45, 'pula', 0.55]];

export const jogoFesta = {
  festa() {
    const c = [this.time().a, this.time().b, '#ffffff', ...OURO]; this.setWall([]); if (this.opK) this.opK.group.visible = false; this.par ||= [];
    const F = (this.fest = { t: 0, chuva: 0, canta: 5.5, fogo: 0.4, c, taca: (this.tacaM ||= fazTaca()), palco: fazPalco(this.time().a, this.time().b), g: GRUPO.map((_, i) => this.jgPar(i)) }); this.scene.add(F.taca, F.palco); F.palco.position.set(0, 0, FUNDO);
    this.ball = makeBall({ x: 1.15, y: ALTO + R, z: FUNDO + 0.8 }); this.world.board({ big: 'CAMPEÃO!', flash: true }); this.festaMostra(true); this.fx.clear(); const p = this.festaCam(); this.cut(...p, 1.6); this.ct.l = p[1]; sfx.decide(); vibra.faz('vitoria'); this.fx.confetti(c, 200, FUNDO, 5, 1.7); setTimeout(() => this.fest === F && F.on && this.ui.splash('Campeão!', this.ses?.campeao || `${this.time().name} é campeão do mundo`, 'good'), 1300);
  },
  festaMostra(on) { const F = this.fest; if (!F) return; F.on = on; F.taca.visible = F.palco.visible = on; F.g.forEach((k) => { k.group.visible = on; }); if (on) this.me.group.visible = true; },
  festaFim() { const F = this.fest; if (!F) return; this.festaMostra(false); this.scene.remove(F.taca, F.palco); F.palco.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); this.fest = null; },
  // começa perto da taça e abre até caber o time inteiro; com a janela do resultado aberta, o grupo vai para a área livre
  festaCam() {
    const F = this.fest, k = smooth(F.t / 3.2), wide = this.w > this.h * 1.05, giro = Math.sin(F.t * 0.22) * 0.42, d = lerp(3.4, wide ? 6.4 : 8.6, k), j = F.janela || 0, x = wide ? 1.9 * j : 0, y = wide ? 0 : -1.75 * j;
    return [V(Math.sin(giro) * d + x, lerp(1.7, 1.55, k) + y * 0.35, FUNDO + Math.cos(giro) * d), V(x, lerp(1.95, 1.35, k) + y, FUNDO), wide ? 38 : 46];
  },
  festaAnda(dt) {
    const F = this.fest; F.t += dt; F.janela = damp(F.janela || 0, this.ui.modalAberto() ? 1 : 0, 3, dt); this.move(...this.festaCam(), 5);
    // a taça sobe das mãos na altura do peito até o alto, e dança com quem a segura
    const up = smooth((F.t - 0.5) / 0.7), b = F.t > 1.3 ? Math.sin(F.t * 7) * 0.035 : 0, sc = this.me.h.scale, y = ALTO + (lerp(1.16, 1.98, up) + b) * sc; F.taca.position.set(0, y, FUNDO + lerp(0.36, 0.14, up)); F.taca.rotation.set(0.12 * up, Math.sin(F.t * 1.6) * 0.18, Math.sin(F.t * 3.5) * 0.05 * up);
    this.me.festeja(this.clock, 0, ALTO, FUNDO, 0, { id: 'taca', t: F.t, y: y + 0.17 }); F.g.forEach((k, i) => { const [x, z, g, id, t0] = GRUPO[i], T = F.t + t0; k.festeja(this.clock, x, ALTO, FUNDO + z, g, { id: id === 'pula' ? 'vibra' : id, t: id === 'soco' ? T % 1.15 : T, pulo: id === 'pula' || id === 'vibra' }); });
    if ((F.chuva -= dt) < 0) { F.chuva = 0.3; this.fx.confetti(F.c, 26, FUNDO, 5, 1.7); } if ((F.fogo -= dt) < 0) { F.fogo = F.t < 9 ? rand(0.6, 1.3) : rand(2, 4); this.fx.firework({ x: rand(-15, 15), y: rand(13, 19), z: rand(-30, -18) }, pick(F.c)); this.world.excite(0.9); } if ((F.canta -= dt) < 0) { F.canta = 6.5; if (F.t < 60) sfx.canto(0.1); }
  },
};
