// Festa do gol: o que cai, acende e estoura quando a bola entra. `papel` é a de sempre; as outras são da coleção de luxo.
// Tudo usa as partículas que o jogo já desenha, com o mesmo teto de quantidade: nenhuma festa pesa mais que um golaço de noite. Entra no Game por Object.assign em game.js.
import { store } from './store.js';
import { R } from './physics.js';
import { rand, pick, lerp } from './util.js';
import { lum, mix } from './tex.js';

const FOGO = ['#ffc23a', '#ff7a12', '#e03208'];
const COLUNA = ['#ffe98a', '#ffc62e', '#f09a0c'];
const OURO = ['#ffcf3f', '#fff0b0', '#e39a10', '#ffe27a'];
// a luz se soma ao fundo: cor escura sumiria, então clareia até aparecer
const acesa = (c) => { let k = 0; while (lum(mix(c, '#ffffff', k)) < 0.3 && k < 0.6) k += 0.1; return mix(c, '#ffffff', k); };

export const efeitosGol = {
  // c: cores de quem marcou; big: golaço; fogos: se a festa comum leva rojão
  soltaFesta(c, big, fogos = this.world.night || big, id = store.s.equip.gol) {
    const estoura = (n, t0, dt, cores) => { const s = this.ses; for (let i = 0; i < n; i++) setTimeout(() => this.ses === s && this.fx.firework({ x: rand(-16, 16), y: rand(12, 18), z: rand(-24, -14) }, pick(cores)), t0 + i * dt); };
    this.jatos = [];
    if (id === 'ouro') { this.fx.confetti(OURO, big ? 400 : 300, 0, 9, 1.15); this.jatos.push({ tipo: 'chuva', t: 2.6, c: OURO }); if (fogos) estoura(2, 300, 420, OURO); return; }
    if (id === 'sinal') { this.fx.confetti(c, big ? 260 : 130); const a = acesa(c[0]), b = lum(c[1]) < 0.06 ? a : acesa(c[1]);   /* fumaça preta não existe em luz: fica tudo na cor principal */ for (const [x, k] of [[-6.2, a], [-4.6, b], [4.6, a], [6.2, b]]) this.jatos.push({ tipo: 'sinal', x, y: 0.5, z: -3.4, t: 4.2, c: [k] }); if (fogos) estoura(2, 300, 420, c); return; }
    if (id === 'show') { this.fx.confetti(c, big ? 300 : 150); for (const x of [-7.4, -4.9, 4.9, 7.4]) this.jatos.push({ tipo: 'fonte', x, y: 0.1, z: -2.6, t: 3.2, c: OURO }); estoura(5, 150, 430, [...c.map(acesa), ...OURO]); return; }
    const chamas = (t) => { for (const x of [-4.5, -1.7, 1.7, 4.5]) this.jatos.push({ tipo: 'chama', x, y: 0.1, z: -3.2, t, c: FOGO, f: Math.abs(x) < 3 ? 0.5 : 0 }); };
    if (id === 'labareda') { this.fx.confetti(c, big ? 260 : 130); chamas(4.2); if (fogos) estoura(2, 300, 420, c); return; }
    // colunas mais altas que o travessão, ouro e a cor do time, em onda do meio para os lados. No fim sobem todas juntas
    if (id === 'titulo') { const k = acesa(c[0]), time = [mix(k, '#ffffff', 0.38), k, k]; this.fx.confetti([...OURO, ...c], 400, 0, 9, 1.15); this.jatos.push({ tipo: 'chuva', t: 3.4, c: OURO }); for (const x of [-4.9, -2.9, -1, 1, 2.9, 4.9]) this.jatos.push({ tipo: 'coluna', x, y: 0.1, z: -3.2, t: 4.8, T: 4.8, c: Math.abs(x) === 2.9 ? time : COLUNA }); for (const x of [-9, 9]) this.jatos.push({ tipo: 'fonte', x, y: 0.1, z: -2.6, t: 3.8, c: OURO }); estoura(6, 200, 620, [...c.map(acesa), ...OURO]); return; }
    this.fx.confetti(c, big ? 300 : 150); if (fogos) estoura(3, 300, 420, c);
  },
  // solta um pouco a cada quadro, pela conta do tempo: em 60 ou 120 quadros por segundo sai a mesma quantidade
  andaFesta(dt) {
    if (!this.jatos?.length) return; const F = this.fx;
    for (const j of this.jatos) {
      j.t -= dt; j.n = (j.n || 0) + dt * ({ chuva: 150, sinal: 22, fonte: 68 }[j.tipo] ?? (j.tipo === 'coluna' ? (j.t < 1.3 || (j.T - j.t - Math.abs(j.x) * 0.13 + 1.2) % 1.2 < 0.62 && j.T - j.t > Math.abs(j.x) * 0.13 ? 210 : 0) : ((j.t + j.f) % 1 > 0.36 ? 170 : 12)));   // a chama vem em rajadas, as de dentro e as de fora alternadas
      for (; j.n >= 1; j.n--) {
        if (j.tipo === 'chuva') F.spawn({ x: rand(-6.5, 6.5), y: rand(3, 7.5), z: rand(-3, 2.5), vx: rand(-0.3, 0.3), vy: -0.8, vz: 0, l: rand(1, 1.9), s: rand(0.05, 0.17), c: F.cor(pick(j.c)), g: 1.6, dr: 0.5 });
        else if (j.tipo === 'chama') { const h = rand(0, 1) * rand(0.35, 1), q = 1 - h; F.spawn({ x: j.x + rand(-0.3, 0.3) * q + 0.22 * h * Math.sin(j.t * 9 + j.x), y: j.y + h * 2.7, z: j.z + rand(-0.2, 0.2) * q, vx: rand(-0.2, 0.2), vy: rand(1.6, 3.2), vz: 0, l: rand(0.16, 0.34), s: 0.26 + 0.6 * q, c: F.cor(j.c[h < 0.16 ? 0 : h < 0.45 ? 1 : 2]), a: 0.5, g: -1, dr: 0.6, cobre: 1 }); }   // larga e amarela embaixo, fina e vermelha em cima
        else if (j.tipo === 'coluna') { const h = rand(0, 1) * rand(0.45, 1), q = 1 - h; F.spawn({ x: j.x + rand(-0.16, 0.16) * (0.5 + h) + 0.12 * h * Math.sin(j.t * 11 + j.x), y: j.y + h * 5.6, z: j.z + rand(-0.1, 0.1), vx: rand(-0.15, 0.15), vy: rand(1.2, 2.8), vz: 0, l: rand(0.16, 0.34), s: 0.3 + 0.55 * q, c: F.cor(j.c[h < 0.2 ? 0 : h < 0.6 ? 1 : 2]), a: 0.55, g: 0, dr: 0.6, cobre: 1 }); }
        else if (j.tipo === 'fonte') F.spawn({ x: j.x, y: j.y, z: j.z, vx: rand(-0.8, 0.8), vy: rand(6.4, 9.6), vz: rand(-0.6, 0.6), l: rand(0.8, 1.45), s: rand(0.07, 0.19), c: F.cor(pick(j.c)), g: 7 });
        else { F.spawn({ x: j.x, y: j.y, z: j.z, vx: rand(-0.35, 0.35), vy: rand(1, 1.9), vz: rand(-0.3, 0.3), l: rand(1.5, 2.6), s: rand(0.9, 2.2), c: F.cor(j.c[0]), a: 0.17, g: -0.3, dr: 0.35 }); F.spawn({ x: j.x, y: j.y, z: j.z, vx: 0, vy: 0, vz: 0, l: 0.1, s: 0.5, c: F.cor(mix(j.c[0], '#ffffff', 0.45)), a: 0.8 }); }
      }
    }
    this.jatos = this.jatos.filter((j) => j.t > 0);
  },
  // Vestiário: uma bola curva até a rede, de tempos em tempos, para mostrar a rede, o rastro e a festa antes de comprar
  mostraFesta(dt) {
    const d = this.demoT, ok = d && ['gol', 'rede', 'trail'].includes(d.tipo), B = this.bm; B.visible = ok; if (!ok) return; const t0 = d.t; d.t += dt; if (d.t > (d.tipo === 'gol' ? 5 : 3)) { d.t = 0; this.fx.clear(); this.world.paraRede(); return; }
    const k = Math.min(1, d.t / 0.85), cai = Math.max(0, d.t - 0.85), p = { x: lerp(-1.6, 2.3, k) + Math.sin(k * Math.PI) * 1.5, y: cai ? Math.max(R, 1.7 - 4.9 * cai * cai) : lerp(R, 1.7, k) + Math.sin(k * Math.PI) * 0.5, z: lerp(7.5, -1.55, k) + Math.min(0.3, cai * 0.5) };
    B.position.set(p.x, p.y, p.z); B.rotation.set(-d.t * 9 * (1 - Math.min(1, cai)), d.t * 4, 0); if (t0 < 0.85 && d.t >= 0.85) { this.world.golpeRede(p, 22); if (d.tipo === 'gol') { const t = this.time(); this.soltaFesta([t.a, t.b, '#ffffff'], false, false, d.id); } } this.world.updateNet(dt, p, true);
  },
};
