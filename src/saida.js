// Do 3D até a tela: a cena, o brilho e o acabamento de cor.
// O caminho pronto do three somava o brilho por cima da cena num segundo passe com suavização de borda: no celular isso relê e regrava
// a imagem inteira quatro vezes maior (cor e profundidade) a cada quadro. Aqui a soma é feita no acabamento, que já ia ler as duas: a conta é a mesma.
import * as THREE from 'three';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// a cena. `corte` limita o desenho à parte que nenhum painel cobre: [x, y, largura, altura] em pixels, com y a partir de baixo
// `escala` é o tamanho da imagem da cena em relação à tela: o corte vem em pontos da tela
// A placa de celular desenha em blocos e, toda vez que o alvo muda no meio do caminho, grava a imagem inteira (quatro amostras por ponto, uns 60 MB) e relê depois.
// Por isso a cena tem de sair de uma vez só: a limpeza fica para depois da sombra (quem faz isso é o próprio three, com autoClear) e nada é enviado à placa no meio.
// Dois objetos vazios marcam o começo e o fim: no primeiro entra o corte do painel; no último, o aviso de que a profundidade não precisa ser gravada
export class Cena extends RenderPass {
  escala = 1; uE = { value: new THREE.Vector4(1, 1, 1, 1) };
  constructor(scene, camera) { super(scene, camera); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); this.marcas = [-1e9, 1e9].map((n, i) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, transparent: !!i })); m.renderOrder = n; m.frustumCulled = false; m.visible = false; scene.add(m); return m; });
    this.marcas[0].onBeforeRender = (r) => { if (this.C) { r.state.scissor(new THREE.Vector4(...this.C)); r.state.setScissorTest(true); } };
    this.marcas[1].onAfterRender = (r) => { if (podeSoltar(r) && !this.antiga) { const gl = r.getContext(); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]); } }; }
  render(r, _w, rt) {
    const W = rt.width, H = rt.height, e = this.escala, w = W, h = H, auto = r.autoClear; if (rt.samples) podeSoltar(r); this.C = this.corte?.map((v) => Math.round(v * e)); rt.viewport.set(0, 0, w, h); this.uE.value.set(w / W, h / H, (w - 0.5) / W, (h - 0.5) / H); rt.scissorTest = false; r.setRenderTarget(rt); r.autoClear = !this.antiga; if (this.antiga) r.clear();
    for (const m of this.marcas) m.visible = true; r.render(this.scene, this.camera); for (const m of this.marcas) m.visible = false; r.autoClear = auto; solta(r, rt);
  }
  dispose() { for (const m of this.marcas) { m.removeFromParent(); m.material.dispose(); m.geometry.dispose(); } }
}
// avisa a placa de que as quatro amostras por ponto não serão usadas de novo, para ela nem gravar na memória
function solta(r, rt) {
  if (!rt.samples || !podeSoltar(r)) return; const gl = r.getContext(), fb = r.properties.get(rt).__webglMultisampledFramebuffer; if (!fb) return;
  r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
}
// nem todo navegador trata bem esse aviso: testa uma vez, com uma imagem pequena, se a cor continua lá depois dele
let pode = null;
export function podeSoltar(r) {
  if (pode !== null) return pode; if (!matchMedia('(pointer:coarse)').matches) return (pode = false);   // só a placa de celular ganha com isso; no computador é um risco à toa com o driver
  pode = true; const antes = r.getRenderTarget(), cor = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(), rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false }), sc = new THREE.Scene(), px = new Uint16Array(4); let bom = true;
  try { for (const c of ['#ffffff', '#000000', '#ffffff']) { r.setRenderTarget(rt); r.setClearColor(c, 1); r.clear(); r.render(sc, new THREE.Camera()); solta(r, rt); r.readRenderTargetPixels(rt, 8, 8, 1, 1, px); const v = THREE.DataUtils.fromHalfFloat(px[0]); if (Math.abs(v - (c === '#ffffff' ? 1 : 0)) > 0.02) bom = false; } if (r.getContext().getError()) bom = false; } catch { bom = false; }
  rt.dispose(); r.setRenderTarget(antes); r.setClearColor(cor, al); return (pode = bom);
}

// o brilho do three até a última etapa: em vez de pintar sobre a cena, deixa o resultado em `saida`
export class Brilho extends UnrealBloomPass {
  // lê só a parte usada da cena
  liga(cena) { const m = this.materialHighPassFilter; m.uniforms.uE = cena.uE; m.vertexShader = m.vertexShader.replace('varying vec2 vUv;', 'varying vec2 vUv;uniform vec4 uE;').replace('vUv = uv;', 'vUv=uv*uE.xy;'); m.fragmentShader = m.fragmentShader.replace('varying vec2 vUv;', 'varying vec2 vUv;uniform vec4 uE;').replace('texture2D( tDiffuse, vUv )', 'texture2D(tDiffuse,min(vUv,uE.zw))'); return this; }
  get saida() { return this.renderTargetsHorizontal[0].texture; }
  passa(r, mat, alvo) { this._fsQuad.material = mat; r.setRenderTarget(alvo); r.clear(); this._fsQuad.render(r); }
  render(r, _w, rt) {
    const auto = r.autoClear, cor = r.getClearColor(this._oldClearColor), al = r.getClearAlpha(); r.autoClear = false; r.setClearColor(this.clearColor, 0);
    this.highPassUniforms.tDiffuse.value = rt.texture; this.highPassUniforms.luminosityThreshold.value = this.threshold; this.passa(r, this.materialHighPassFilter, this.renderTargetBright); let de = this.renderTargetBright;
    this.separableBlurMaterials.forEach((m, i) => { const H = this.renderTargetsHorizontal[i], V = this.renderTargetsVertical[i], u = m.uniforms; u.colorTexture.value = de.texture; u.direction.value = UnrealBloomPass.BlurDirectionX; this.passa(r, m, H); u.colorTexture.value = H.texture; u.direction.value = UnrealBloomPass.BlurDirectionY; this.passa(r, m, V); de = V; });
    const u = this.compositeMaterial.uniforms; u.bloomStrength.value = this.strength; u.bloomRadius.value = this.radius; u.bloomTintColors.value = this.bloomTintColors; this.passa(r, this.compositeMaterial, this.renderTargetsHorizontal[0]);
    r.setClearColor(cor, al); r.autoClear = auto;
  }
}
// realça o detalhe que já está na imagem (grama, rede, rosto) comparando cada ponto com os quatro vizinhos; o limite evita contorno claro em volta das coisas
const NITIDO = `vec2 q=vUv*uE.xy;vec3 c0=le(q),cA=le(q+vec2(uP.x,0.)),cB=le(q-vec2(uP.x,0.)),cC=le(q+vec2(0.,uP.y)),cD=le(q-vec2(0.,uP.y));
  vec3 mn=min(c0,min(min(cA,cB),min(cC,cD))),mx=max(c0,max(max(cA,cB),max(cC,cD)));c0=clamp(c0+.55*(c0-(cA+cB+cC+cD)*.25),mn*.93,mx*1.05);gl_FragColor.rgb=c0*c0;`;
// depois da cor: um pouco mais de contraste e de cor, cantos levemente mais escuros e um grão invisível que desfaz as faixas do céu
const COR = `vec3 k=gl_FragColor.rgb;k=mix(k,k*k*(3.-2.*k),.12);float l=dot(k,vec3(.299,.587,.114));k=mix(vec3(l),k,1.07);vec2 v=vUv-.5;k*=1.-.26*smoothstep(.12,.62,dot(v,v));
  k+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor.rgb=clamp(k,0.,1.);`;
// tom, cor e o brilho somado antes deles
export class Acabamento extends OutputPass {
  constructor(cena, brilho) {
    super(); this.brilho = brilho; this.uniforms.uE = cena.uE; this.uniforms.tB = { value: null }; this.uniforms.kB = { value: 0 }; this.uniforms.uP = { value: new THREE.Vector2() };
    this.material.fragmentShader = this.material.fragmentShader.replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse;uniform sampler2D tB;uniform float kB;uniform vec4 uE;uniform vec2 uP;vec3 le(vec2 p){return sqrt(max(texture2D(tDiffuse,clamp(p,uP*.5,uE.zw)).rgb,0.));}').replace('gl_FragColor = texture2D( tDiffuse, vUv );', 'gl_FragColor=texture2D(tDiffuse,min(vUv*uE.xy,uE.zw));' + (brilho ? NITIDO + 'gl_FragColor.rgb+=kB*texture2D(tB,vUv).rgb;' : '') + ''); const f = this.material.fragmentShader, z = f.lastIndexOf('}'); if (brilho) this.material.fragmentShader = f.slice(0, z) + COR + f.slice(z);
  }
  render(...a) { const b = this.brilho; if (b) { this.uniforms.tB.value = b.saida; this.uniforms.uP.value.set(1 / a[2].width, 1 / a[2].height); this.uniforms.kB.value = b.enabled ? 1 : 0; } super.render(...a); }
}
