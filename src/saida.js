// Do 3D até a tela: a cena, o brilho e o acabamento de cor.
// O caminho pronto do three somava o brilho por cima da cena num segundo passe com suavização de borda: no celular isso relê e regrava
// a imagem inteira quatro vezes maior (cor e profundidade) a cada quadro. Aqui a soma é feita no acabamento, que já ia ler as duas: a conta é a mesma.
import * as THREE from 'three';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// a cena. `corte` limita o desenho à parte que nenhum painel cobre: [x, y, largura, altura] em pixels, com y a partir de baixo
export class Cena extends RenderPass {
  render(r, _w, rt) {
    const auto = r.autoClear, C = this.corte; r.autoClear = false; rt.scissorTest = false; r.setRenderTarget(rt); r.clear();   // limpar tudo é de graça; limpar um pedaço obrigaria a reler o quadro anterior
    if (C) { rt.scissor.set(...C); rt.scissorTest = true; r.setRenderTarget(rt); } r.render(this.scene, this.camera); rt.scissorTest = false; r.autoClear = auto; solta(r, rt);
  }
}
// avisa a placa de que as quatro amostras por ponto não serão usadas de novo, para ela nem gravar na memória
function solta(r, rt) {
  if (!rt.samples || !podeSoltar(r)) return; const gl = r.getContext(), fb = r.properties.get(rt).__webglMultisampledFramebuffer; if (!fb) return;
  r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
}
// nem todo navegador trata bem esse aviso: testa uma vez, com uma imagem pequena, se a cor continua lá depois dele
let pode = null;
export function podeSoltar(r) {
  if (pode !== null) return pode; pode = true; const antes = r.getRenderTarget(), cor = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(), rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false }), sc = new THREE.Scene(), px = new Uint16Array(4); let bom = true;
  try { for (const c of ['#ffffff', '#000000', '#ffffff']) { r.setRenderTarget(rt); r.setClearColor(c, 1); r.clear(); r.render(sc, new THREE.Camera()); solta(r, rt); r.readRenderTargetPixels(rt, 8, 8, 1, 1, px); const v = THREE.DataUtils.fromHalfFloat(px[0]); if (Math.abs(v - (c === '#ffffff' ? 1 : 0)) > 0.02) bom = false; } if (r.getContext().getError()) bom = false; } catch { bom = false; }
  rt.dispose(); r.setRenderTarget(antes); r.setClearColor(cor, al); return (pode = bom);
}

// o brilho do three até a última etapa: em vez de pintar sobre a cena, deixa o resultado em `saida`
export class Brilho extends UnrealBloomPass {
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
// tom, cor e o brilho somado antes deles, como era
export class Acabamento extends OutputPass {
  constructor(brilho) {
    super(); this.brilho = brilho; if (!brilho) return; this.uniforms.tB = { value: null }; this.uniforms.kB = { value: 1 };
    this.material.fragmentShader = this.material.fragmentShader.replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse;uniform sampler2D tB;uniform float kB;').replace('gl_FragColor = texture2D( tDiffuse, vUv );', 'gl_FragColor=texture2D(tDiffuse,vUv);gl_FragColor.rgb+=kB*texture2D(tB,vUv).rgb;');
  }
  render(...a) { const b = this.brilho; if (b) { this.uniforms.tB.value = b.saida; this.uniforms.kB.value = b.enabled ? 1 : 0; } super.render(...a); }
}
