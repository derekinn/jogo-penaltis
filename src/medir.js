// Teste de desempenho: mede, no próprio aparelho, quanto custa cada parte do desenho e se o calor já cortou a velocidade dele.
import * as THREE from 'three';

const espera = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
// o melhor tempo é deste aparelho: fica fora do progresso, que pode viajar para outro
function guarda(v) { try { if (v) localStorage.setItem('gaveta-medida', JSON.stringify(v)); return JSON.parse(localStorage.getItem('gaveta-medida')) || {}; } catch { return v || {}; } }
const meio = (a) => a.sort((x, y) => x - y)[a.length >> 1];
// contas sempre iguais: se hoje demoram mais do que o melhor tempo já visto aqui, o aparelho está mais lento
function contaCpu() { const t = performance.now(); let x = 1; for (let i = 0; i < 1.2e7; i++) x = Math.sqrt(x + i) * 1.0001; return performance.now() - t + (x < 0 ? 1 : 0); }
function contaGpu(r) {
  const rt = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false }), m = new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;void main(){vec2 p=u*4.-2.,z=p;for(int i=0;i<60;i++)z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)*.5+p+sin(z.yx)*.1;gl_FragColor=vec4(fract(z),0.,1.);}' }), g = new THREE.PlaneGeometry(2, 2), s = new THREE.Scene(), c = new THREE.Camera(), px = new Uint8Array(4), antes = r.getRenderTarget(), o = new THREE.Mesh(g, m); o.frustumCulled = false; s.add(o);
  const uma = (n) => { const t = performance.now(); r.setRenderTarget(rt); for (let i = 0; i < n; i++) r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, 1, 1, px); return (performance.now() - t) / n; }; let n = 4; while (n < 512 && uma(n) * n < 40) n *= 2; /* o relógio do navegador só conta de 1 em 1 ms: precisa de trabalho suficiente */ const v = meio([uma(n), uma(n), uma(n)]); r.setRenderTarget(antes); rt.dispose(); m.dispose(); g.dispose(); return v;
}
export async function medir(g, passo) {
  const r = g.r, gl = r.getContext(), px = new Uint8Array(4), W = g.world, S = g.scene, f = g.fps, antes = { ult: f.ult, pr: g.pr, tela: f.tela, freio: f.freio, cpu: g.cpu }; g.medindo = true; const L = [];
  const desfaz = []; try {
    await espera(); const cpu = meio([contaCpu(), contaCpu(), contaCpu()]), gpu = contaGpu(r), M = guarda(), nova = !M.gpu; M.cpu = Math.min(M.cpu || 1e9, cpu); M.gpu = Math.min(M.gpu || 1e9, gpu); guarda(M);
    const corte = g.cena.corte; desfaz.push(() => { g.cena.corte = corte; g.nitidez(antes.pr); }); g.cena.corte = null; g.nitidez(1); r.shadowMap.autoUpdate = true;
    const uma = (n) => { const t = performance.now(); for (let i = 0; i < n; i++) g.comp.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / n; };
    const mede = async () => { uma(1); const a = []; for (let i = 0; i < 3; i++) { await espera(); a.push(uma(4)); } return meio(a); };
    const dentro = (o, p) => { for (; o; o = o.parent) if (o === p) return true; return false; }, some = (q) => { const l = []; S.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine) && q(o)) l.push([o, o.layers.mask]); }); l.forEach(([o]) => o.layers.disableAll()); return () => l.forEach(([o, m]) => { o.layers.mask = m; }); };
    const gente = [g.me, g.eu, g.myK, g.opK, g.opp, ...g.men, ...(g.par || [])].filter(Boolean).map((o) => o.group);
    const T = [['folhas da grama', () => some((o) => o === W.blades)], ['chão', () => some((o) => o === W.ground)], ['estádio e torcida', () => some((o) => dentro(o, W.st))], ['céu', () => some((o) => o === W.sky)], ['jogadores', () => some((o) => gente.some((p) => dentro(o, p)))], ['sombras', () => { r.shadowMap.autoUpdate = false; return () => { r.shadowMap.autoUpdate = true; }; }], ['brilho', () => { if (!g.bloom) return () => {}; g.bloom.enabled = false; return () => { g.bloom.enabled = true; }; }], ['com metade dos pontos', () => { g.nitidez(0.7); return () => g.nitidez(1); }], ['com quase nenhum ponto', () => { g.nitidez(0.1); return () => g.nitidez(1); }]];
    passo(0); const tudo = await mede(); let i = 0; for (const [n, tira] of T) { passo(++i / (T.length + 1)); const volta = tira(); desfaz.push(volta); const v = await mede(); volta(); desfaz.pop(); L.push([n, tudo - v]); }
    return { nova, tudo, partes: L, veloz: { cpu: M.cpu / cpu, gpu: M.gpu / gpu }, bruto: { cpu, gpu }, antes, cena: g.phase, tela: [r.domElement.width, r.domElement.height] };
  } finally { while (desfaz.length) desfaz.pop()(); r.shadowMap.autoUpdate = true; g.medindo = false; g.pintou = 0; }
}
