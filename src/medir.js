// Teste de desempenho: mede, no próprio aparelho, quanto custa cada parte do desenho e se o calor já cortou a velocidade dele.
import * as THREE from 'three';

const espera = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
// o melhor tempo é deste aparelho: fica fora do progresso, que pode viajar para outro
function guarda(v) { try { if (v) localStorage.setItem('gaveta-medida2', JSON.stringify(v)); return JSON.parse(localStorage.getItem('gaveta-medida2')) || {}; } catch { return v || {}; } }
const meio = (a) => a.sort((x, y) => x - y)[a.length >> 1];
// contas sempre iguais: se hoje demoram mais do que o melhor tempo já visto aqui, o aparelho está mais lento
function contaCpu() { const t = performance.now(); let x = 1; for (let i = 0; i < 1.2e7; i++) x = Math.sqrt(x + i) * 1.0001; return performance.now() - t + (x < 0 ? 1 : 0); }
function contaGpu(r) {
  const rt = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false }), m = new THREE.ShaderMaterial({ depthTest: false, transparent: true, blending: THREE.AdditiveBlending, /* somando, para a placa não pular as camadas de baixo */ vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;void main(){vec2 p=u*4.-2.,z=p;for(int i=0;i<60;i++)z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)*.5+p+sin(z.yx)*.1;gl_FragColor=vec4(fract(z),0.,1.);}' }), g = new THREE.PlaneGeometry(2, 2), s = new THREE.Scene(), c = new THREE.Camera(), px = new Uint8Array(4), antes = r.getRenderTarget(), o = new THREE.Mesh(g, m); o.frustumCulled = false; s.add(o);
  const uma = (n) => { const t = performance.now(); r.setRenderTarget(rt); for (let i = 0; i < n; i++) r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, 1, 1, px); return (performance.now() - t) / n; }; let n = 4; while (n < 512 && uma(n) * n < 40) n *= 2; /* o relógio do navegador só conta de 1 em 1 ms: precisa de trabalho suficiente */ const v = meio([uma(n), uma(n), uma(n)]); r.setRenderTarget(antes); rt.dispose(); m.dispose(); g.dispose(); return v;
}
export async function medir(g, passo) {
  const r = g.r, gl = r.getContext(), px = new Uint8Array(4), W = g.world, S = g.scene, f = g.fps, antes = { ult: f.ult, pr: g.pr, tela: f.tela, freio: f.freio, cpu: g.cpu, hist: f.hist || [] }; g.medindo = true; const L = [];
  const desfaz = []; try {
    await espera(); const cpu = meio([contaCpu(), contaCpu(), contaCpu()]), gpu = contaGpu(r), M = guarda(), nova = !M.gpu; M.cpu = Math.min(M.cpu || 1e9, cpu); M.gpu = Math.min(M.gpu || 1e9, gpu); guarda(M);
    const corte = g.cena.corte; desfaz.push(() => { g.cena.corte = corte; g.nitidez(antes.pr); }); g.cena.corte = null; g.nitidez(1); r.shadowMap.autoUpdate = true;
    const c = g.comp, cena = g.cena, r1 = c.renderTarget1, r2 = c.renderTarget2, alvo = (o) => { const era = [r1.samples, r1.texture.type, r1.texture.format], poe = ([s, t, f]) => { for (const x of [r1, r2]) { x.samples = s; x.texture.type = t; x.texture.format = f; x.dispose(); } }; poe([o.s ?? era[0], o.t ?? era[1], o.f ?? era[2]]); return () => poe(era); };
    const uma = (n, f = () => c.render()) => { const t = performance.now(); for (let i = 0; i < n; i++) f(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / n; };
    const mede = async (f) => { uma(2, f); const a = []; for (let i = 0; i < 3; i++) { await espera(); a.push(uma(8, f)); } return meio(a); };
    const dentro = (o, p) => { for (; o; o = o.parent) if (o === p) return true; return false; }, some = (q) => { const l = []; S.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine) && !cena.marcas.includes(o) && q(o)) l.push([o, o.layers.mask]); }); l.forEach(([o]) => o.layers.disableAll()); return () => l.forEach(([o, m]) => { o.layers.mask = m; }); };
    const gente = [g.me, g.eu, g.myK, g.opK, g.opp, ...g.men, ...(g.par || [])].filter(Boolean).map((o) => o.group), liga = (o, k, v) => { const era = o[k]; o[k] = v; return () => { o[k] = era; }; };
    // cada linha: nome, o que mudar antes de medir (devolve como desfazer) e, se for o caso, o que desenhar no lugar do quadro inteiro
    const T = [['sem folhas da grama', () => some((o) => o === W.blades)], ['sem chão', () => some((o) => o === W.ground)], ['sem estádio', () => some((o) => dentro(o, W.st))], ['sem jogadores', () => some((o) => gente.some((p) => dentro(o, p)))], ['sem sombras', () => liga(r.shadowMap, 'autoUpdate', false)], ['sem nada na cena', () => { const a = some(() => true), b = liga(r.shadowMap, 'autoUpdate', false); return () => { a(); b(); }; }], ['sem brilho', () => (g.bloom ? liga(g.bloom, 'enabled', false) : () => {})], ['nitidez 70%', () => { g.nitidez(0.7); return () => g.nitidez(1); }],
      ['2 amostras', () => alvo({ s: 2 })], ['1 amostra', () => alvo({ s: 0 })], ['cor de 32 bits', () => alvo({ t: 35899, f: 1022 })], ['32 bits e 2 amostras', () => alvo({ t: 35899, f: 1022, s: 2 })], ['ordem antiga', () => liga(cena, 'antiga', true)], ['só a cena', () => () => {}, () => cena.render(r, null, c.readBuffer)], ['só brilho e acabamento', () => () => {}, () => { for (const p of c.passes) if (p !== cena && p.enabled) p.render(r, c.writeBuffer, c.readBuffer, 0, false); }], ['só limpar', () => () => {}, () => { r.setRenderTarget(null); r.clear(); }]];
    passo(0); const tudo = await mede(); let i = 0; for (const [n, tira, f] of T) { passo(++i / (T.length + 2)); const volta = tira(); desfaz.push(volta); const v = await mede(f); volta(); desfaz.pop(); L.push([n, v]); } const fim = await mede();
    return { nova, tudo, fim, partes: L, veloz: { cpu: M.cpu / cpu, gpu: M.gpu / gpu }, bruto: { cpu, gpu }, antes, cena: g.phase, tela: [r.domElement.width, r.domElement.height] };
  } finally { while (desfaz.length) desfaz.pop()(); r.shadowMap.autoUpdate = true; g.medindo = false; g.pintou = 0; }
}
