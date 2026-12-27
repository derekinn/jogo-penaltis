// Taça do jogo: um cálice de duas alças, que não imita nenhuma taça de verdade. Usada na festa de campeão e na comemoração "Ergue a taça".
import * as THREE from './three-lib.js';
import { mergeGeometries } from './three-lib.js';

let P;
function pecas() {
  const L = [[0, 0], [0.1, 0], [0.1, 0.035], [0.062, 0.06], [0.026, 0.11], [0.022, 0.17], [0.04, 0.2], [0.085, 0.25], [0.118, 0.33], [0.128, 0.43], [0.135, 0.445], [0.122, 0.445], [0.108, 0.34], [0.07, 0.265], [0, 0.245]].map(([x, y]) => new THREE.Vector2(x, y));
  const alca = (s) => { const g = new THREE.TorusGeometry(0.062, 0.011, 8, 18, Math.PI * 1.15); g.rotateZ(-Math.PI * 0.55); g.scale(1, 1.25, 1); if (s < 0) g.rotateY(Math.PI); g.translate(s * 0.118, 0.345, 0); return g; }, corpo = new THREE.LatheGeometry(L, 40);
  return [mergeGeometries([corpo, alca(1), alca(-1)].map((g) => { g.deleteAttribute('uv'); return g; })), new THREE.MeshStandardMaterial({ color: '#ffc531', metalness: 0.72, roughness: 0.24, emissive: '#5a3a00', emissiveIntensity: 0.5, side: THREE.DoubleSide }), new THREE.CylinderGeometry(0.105, 0.115, 0.075, 32), new THREE.MeshStandardMaterial({ color: '#0f5a34', roughness: 0.35 })];
}
// as peças são as mesmas em todas as taças: ninguém precisa descartá-las
export function fazTaca() { const [a, b, c, d] = (P ||= pecas()), ouro = new THREE.Mesh(a, b), base = new THREE.Mesh(c, d), g = new THREE.Group(); base.position.y = -0.037; ouro.castShadow = base.castShadow = true; g.add(ouro, base); return g; }
