// Cenário: gramado, linhas, arquibancadas, torcida, céu, iluminação, gol com rede dinâmica e clima.
import { escudo } from './escudo.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GOAL, PX, BY, NB, R } from './physics.js';
import { netTex, boardTex, glowTex, screenTex, drawScreen, mix } from './tex.js';
import { clamp, lerp, mulberry, damp } from './util.js';

export const QUALITY = {
  low: { crowd: 0.45, blades: 0, shadow: 1024, borda: 2, pr: 1, bloom: false, rain: 900 },
  med: { crowd: 0.62, blades: 9000, shadow: 1536, borda: 2, pr: 1.4, bloom: true, rain: 2200 },
  high: { crowd: 1, blades: 26000, shadow: 2048, borda: 4, pr: 2, bloom: true, rain: 3800 },
};
const STADIA = {
  vila: { rows: 15, dep: 0.78, rise: 0.44, front: 1.3, dens: 0.86, seatA: '#c9c1b0', seatB: '#b5ac99', wall: '#1f4fb8', towers: true, back: 'trees' },
  varzea: { rows: 5, dep: 0.85, rise: 0.42, front: 0.7, dens: 0.72, seatA: '#a89c88', seatB: '#978b78', wall: '#d9d2c0', towers: true, back: 'houses' },
  maraca: { rows: 15, dep: 0.84, rise: 0.36, front: 1.0, dens: 0.93, upper: 13, seatA: '#2f6fc4', seatB: '#f2c230', wall: '#eef1f4', roof: true, back: 'none' },
  bombonera: { rows: 25, dep: 0.6, rise: 0.56, front: 1.2, dens: 0.95, seatA: '#f5c400', seatB: '#17489c', wall: '#103f8c', towers: true, back: 'houses' },
  arena: { rows: 17, dep: 0.8, rise: 0.4, front: 1.1, dens: 0.93, upper: 15, seatA: '#1f3f8f', seatB: '#dfe5ee', wall: '#e9edf5', roof: true, back: 'none' },
  orla: { rows: 15, dep: 0.82, rise: 0.38, front: 1.0, dens: 0.92, upper: 9, seatA: '#1d3f8f', seatB: '#a3123f', wall: '#d8cdb8', towers: true, back: 'coast' },
  wembley: { rows: 16, dep: 0.82, rise: 0.38, front: 1.0, dens: 0.93, upper: 14, seatA: '#c8102e', seatB: '#a80d26', wall: '#dfe3e8', roof: true, arco: true, back: 'none' },
};
const SKY = {
  dia: { top: '#2f7fd6', hor: '#bfe0f5', sun: '#fff6df', dir: [-0.55, 0.62, 0.42], key: '#ffe9c2', ki: 3.9, hs: '#bcd8ff', hg: '#5a7a3a', hi: 0.92, fill: 0, fog: '#bcd9ee', exp: 0.98 },
  poente: { top: '#3c4f9c', hor: '#ffb277', sun: '#ffd9a0', dir: [-0.72, 0.24, -0.36], key: '#ffae62', ki: 3.7, hs: '#ab9ce0', hg: '#6d5a34', hi: 0.95, fill: 0.7, fog: '#eba982', exp: 1.05 },
  noite: { top: '#050a24', hor: '#1a2a5c', sun: '#000000', dir: [-0.5, 0.78, 0.5], key: '#eef4ff', ki: 2.7, hs: '#6f86cc', hg: '#1d3419', hi: 0.6, fill: 1.0, fog: '#121c40', exp: 1.08 },
};
const GRASS = {
  listrado: ['#4b8f2e', '#3a7a26', 0], xadrez: ['#4c9130', '#3a7826', 1], diagonal: ['#50932f', '#3b7a28', 2], circulos: ['#4a9034', '#387829', 3], terrao: ['#6d8a3c', '#a9774a', 4], raios: ['#5da335', '#2b6d2b', 5], azul: ['#2a6fc4', '#1f5caa', 0],
};

// Funções GLSL compartilhadas entre o solo e as folhas de grama
const cam0 = new THREE.Camera();
const PITCH = /* glsl */`
uniform vec3 uGA,uGB; uniform float uPat,uWet; uniform sampler2D uR; varying vec3 vWP;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uR,(mod(i,256.)+f+.5)/256.).r;}   // a própria placa mistura os quatro sorteios vizinhos: uma leitura no lugar de quatro contas
float bx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float lines(vec2 p,float aa){
  float w=.06,d=abs(bx(p-vec2(0.,52.44),vec2(33.94,52.44)));
  if(abs(p.x)<34.)d=min(d,abs(p.y-52.5));
  d=min(d,abs(length(p-vec2(0.,52.5))-9.15));
  vec2 q=vec2(p.x,min(p.y,105.-p.y));
  d=min(d,abs(bx(q-vec2(0.,8.2),vec2(20.1,8.24))));
  d=min(d,abs(bx(q-vec2(0.,2.7),vec2(9.1,2.74))));
  d=min(d,length(q-vec2(0.,11.))-.05);
  if(q.y>16.5)d=min(d,abs(length(q-vec2(0.,11.))-9.09));
  if(q.y>0.&&abs(p.x)<34.)d=min(d,abs(length(vec2(abs(q.x)-34.,q.y))-1.));
  float cov=min(1.,w/aa);
  return (1.-smoothstep(max(0.,w-aa*.6),w+aa*.6,d))*mix(1.,cov,.55);
}
vec3 turf(vec2 p,float aa){
  float s=0.,e=.06+aa;
  #define SQ(v) smoothstep(-e,e,sin((v)*3.14159265))
  if(uPat<.5)s=SQ(p.y/5.5+.0);
  else if(uPat<1.5)s=abs(SQ(p.y/5.5)-SQ(p.x/5.5));
  else if(uPat<2.5)s=SQ((p.x+p.y)/7.);
  else if(uPat<3.5)s=SQ(length(p-vec2(0.,52.5))/5.5);
  else if(uPat>4.5)s=SQ(atan(p.x,p.y+3.)*7.+.5);   // raios que saem do gol
  float big=vn(p*.35)*.6+vn(p*1.3)*.4;
  vec3 c;
  if(uPat>3.5&&uPat<4.5){float m=vn(p*.16)*.6+vn(p*.6)*.28+vn(p*2.4)*.16;m+=.32*exp(-dot(p*vec2(.22,.3),p*vec2(.22,.3)));m+=.3*exp(-length(p-vec2(0.,11.))*.9);c=mix(uGA,uGB,smoothstep(.46,.68,m));}
  else{c=mix(uGA,uGB,s);
    float worn=.5*exp(-dot((p-vec2(0.,.6))*vec2(.32,.8),(p-vec2(0.,.6))*vec2(.32,.8)))+.35*exp(-length(p-vec2(0.,11.))*2.2);
    c=mix(c,vec3(.23,.19,.09)*(uGA.b>.3?vec3(.5,.8,1.8):vec3(1.)),worn*smoothstep(.25,.8,vn(p*5.)));}
  c*=.8+.38*big;
  float hue=vn(p*.9+31.)-.5;c*=vec3(1.+hue*.22,1.+hue*.05,1.-hue*.2);
  return c;
}
vec3 pitch(vec2 p,float aa){vec3 c=turf(p,aa);float l=lines(p,aa);if(p.y>-.2&&p.y<105.2)c=mix(c,vec3(.93,.95,.9),l*(.8+.2*vn(p*9.)));return c;}
`;

// tabela de números sorteados que o chão, a grama e as nuvens leem para não ficarem lisos
function sorteio() {
  const N = 256, r = mulberry(77), t = new THREE.DataTexture(Uint8Array.from({ length: N * N }, () => r() * 256), N, N, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

function patchGround(mat, U) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PITCH)
      .replace('#include <color_fragment>', `vec2 pp=vWP.xz;float aa=max(length(dFdx(pp)),length(dFdy(pp)))*.55+.004;
        diffuseColor.rgb=pitch(pp,aa);float nr=1.-smoothstep(.01,.09,aa);
        // fios de grama: o desenho troca de tamanho conforme a distância, para de perto ser fio e não borrão. São os mesmos dois sorteios de antes
        float lo=clamp(log2(.011/length(dFdx(pp))),0.,3.99),e0=exp2(floor(lo));vec2 fio=vec2(95.,15.)*e0;
        float g1=vn(pp*fio),g2=vn(pp*fio*2.),gg=mix(g1,g2,fract(lo))-.5;
        diffuseColor.rgb*=1.+nr*gg*mix(.75,.95,min(lo,1.));diffuseColor.rgb*=mix(vec3(1.),vec3(1.1,1.04,.8),nr*max(gg,0.)*1.2);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.95,.42-.25*smoothstep(.55,.8,vn(vWP.xz*.5)),uWet);');
  };
}

const rrect = (hx, hz, r, off, n = 9) => {          // contorno retangular arredondado, com normais
  const P = [], C = [[hx - r, hz - r, 0], [-hx + r, hz - r, 1], [-hx + r, -hz + r, 2], [hx - r, -hz + r, 3]];
  for (const [cx, cz, q] of C) for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2, nx = Math.cos(a), nz = Math.sin(a); P.push({ x: cx + nx * (r + off), z: cz + nz * (r + off), nx, nz }); }
  const O = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], L = Math.hypot(q.x - p.x, q.z - p.z), k = Math.max(1, Math.ceil(L / 9)); for (let j = 0; j < k; j++) { const t = j / k; O.push({ x: lerp(p.x, q.x, t), z: lerp(p.z, q.z, t), nx: lerp(p.nx, q.nx, t), nz: lerp(p.nz, q.nz, t) }); } });
  O.push({ ...O[0] }); return O;
};
const HX = 40.5, HZ = 61, CZ = 52.5, CR = 9;        // borda interna das arquibancadas (fundo em z = -8,5)

// Copa de árvore: cor pela altura e pela profundidade (miolo escuro) e tufos de folhas ao redor
let leafT = null;
function leafTex() {
  if (leafT) return leafT; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), r = mulberry(5); g.fillStyle = 'rgba(200,214,190,0.02)'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, k = 150 + r() * 105 | 0; g.save(); g.translate(x, y); g.rotate(r() * 6.283); g.fillStyle = `rgb(${k * 0.96 | 0},${k},${k * 0.85 | 0})`; g.beginPath(); g.ellipse(0, 0, 11, 5, 0, 0, 7); g.fill(); g.restore(); }
  g.fillStyle = '#e6eede'; g.fillRect(0, 0, 14, 14); leafT = new THREE.CanvasTexture(c); leafT.colorSpace = THREE.SRGBColorSpace; return leafT;
}
function leafy(g, blobs, per, r) {
  const P = [...g.attributes.position.array], N = [], C = [...g.attributes.color.array], UV = [], top = new THREE.Color('#7fae48'), low = new THREE.Color('#24451f'), c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const tone = (y, k) => c.copy(low).lerp(top, clamp((y - 6.2) / 8.5)).multiplyScalar(k), src = g.attributes.normal;
  for (let i = 0; i < P.length / 3; i++) { v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); UV.push(0.03, 0.97); let b = null, bd = 9; if (C[i * 3] > 0.99) for (const o of blobs) { const d = Math.abs(v.distanceTo(n.set(o[0], o[1], o[2])) / o[3] - 0.85); if (d < bd) { bd = d; b = o; } } if (b) { n.set(v.x - b[0], v.y - b[1], v.z - b[2]).normalize(); tone(v.y, 0.62); C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; } else n.set(src.getX(i), src.getY(i), src.getZ(i)); N.push(n.x, n.y, n.z); }
  for (const [x, y, z, s] of blobs) for (let i = 0; i < per; i++) {
    n.set(r() * 2 - 1, r() * 1.9 - 0.75, r() * 2 - 1).normalize(); const o = v.copy(n).multiplyScalar(s * (0.88 + r() * 0.2)).clone().add(new THREE.Vector3(x, y, z)), w = s * (0.27 + r() * 0.15); q.setFromEuler(e.set(r() * 6, r() * 6, r() * 6)); tone(o.y, 0.7 + r() * 0.55); const col = [c.r, c.g, c.b];
    const K = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(a * w, b * w, 0).applyQuaternion(q).add(o)); for (const k of [0, 1, 2, 0, 2, 3]) { P.push(K[k].x, K[k].y, K[k].z); N.push(n.x, n.y, n.z); C.push(...col); UV.push(k === 1 || k === 2 ? 1 : 0, k > 1 ? 1 : 0); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); return g;
}

export class World {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer; this.time = 0; this.ex = 0; this.exT = 0; this.flash = 0;
    this.root = new THREE.Group(); scene.add(this.root);
    this.U = { uGA: { value: new THREE.Color() }, uGB: { value: new THREE.Color() }, uPat: { value: 0 }, uWet: { value: 0 }, uR: { value: sorteio() } };
    this.uPt = { value: 1 }; this.uT = { value: 0 }; this.uEx = { value: 0 }; this.uFl = { value: 0 };
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; scene.add(this.sun, this.sun.target);
    this.fill = new THREE.DirectionalLight('#dfe9ff', 1); scene.add(this.fill, this.fill.target); this.fill.position.set(30, 34, 30);
    this.hemi = new THREE.HemisphereLight('#fff', '#555', 1); scene.add(this.hemi);
    scene.fog = new THREE.Fog('#fff', 60, 400);
    this.screen = screenTex(); this.glow = glowTex();
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.buildSky(); this.buildPitch(); this.buildGoal(); this.buildBoards();
    this.center = new THREE.Vector3(0, 0, 11);
  }
  buildSky() {
    this.skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, s: { value: new THREE.Color() }, d: { value: new THREE.Vector3() }, c: { value: 0.4 }, n: { value: 0 }, t: this.uT, uR: this.U.uR };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 a,b,s,d;uniform float c,n,t;uniform sampler2D uR;varying vec3 v;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uR,(mod(i,256.)+f+.5)/256.).r;}
      float fb(vec2 p){float r=0.,k=.5;for(int i=0;i<5;i++){r+=k*vn(p);p=p*2.03+3.1;k*=.5;}return r;}
      void main(){vec3 q=normalize(v);float y=max(q.y,0.);vec3 k=mix(b,a,pow(smoothstep(0.,.65,y),.62));
      float sd=max(dot(q,normalize(d)),0.);k+=s*(pow(sd,900.)*4.*(1.-c)+pow(sd,28.)*.32+pow(sd,5.)*.14);
      vec2 u=q.xz/(q.y+.16);float f=fb(u*1.5+t*.006);float m=smoothstep(.62-c*.45,.92-c*.25,f)*smoothstep(0.,.14,q.y);
      vec3 cl=mix(mix(vec3(1.),b,.25)+s*.12,b*.75,smoothstep(.5,1.,f));cl=mix(cl,mix(a,b,.75)*1.15,n);k=mix(k,cl,m*(.85-.3*n));
      vec2 g=floor(q.xz/(q.y+.4)*190.);float st=step(.9972,h(g))*n*(1.-m)*smoothstep(.04,.3,q.y);k+=st*h(g+3.)*(.6+.4*sin(t*3.+h(g)*40.));
      gl_FragColor=vec4(k,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
    this.sky.renderOrder = 50; /* por último entre os sólidos: o céu é caro e só vale pintar onde nada tapa */ this.sky.frustumCulled = false; this.root.add(this.sky);
  }
  buildPitch() {
    this.gMat = new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.4 }); patchGround(this.gMat, this.U);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(260, 300), this.gMat); g.rotation.x = -Math.PI / 2; g.position.set(0, 0, 52.5); g.receiveShadow = true; this.root.add(g); this.ground = g;
  }
  setBlades(n) {
    if (this.blades) { this.blades.removeFromParent(); for (const c of this.canteiros) { c.cheia.dispose(); c.fina.dispose(); } this.canteiros[0]?.m.material.dispose(); this.tintas.dispose(); this.pintor.geometry.dispose(); this.pintor.material.dispose(); this.blades = null; } this.canteiros = [];
    if (!n) return;
    const g = new THREE.BufferGeometry(), w = 0.0065;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, w * 0.6, 0.6, 0, -w * 0.6, 0.6, 0, 0, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(5).fill([0, 1, 0]).flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]);
    // Cada folha ocupa poucos pontos na tela, então a luz dela (sol, sombra, céu) é calculada só nas pontas, e não em cada ponto: era a parte mais cara do quadro
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, envMapIntensity: 0.4 }), U = this.U, uT = this.uT; this.uC = { value: this.center };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uT, uC: this.uC, uTinta: { value: this.tintas.texture } });
      s.vertexShader = `#include <common>
        #include <fog_pars_vertex>
        uniform vec3 ambientLightColor;struct DirectionalLight{vec3 direction;vec3 color;};uniform DirectionalLight directionalLights[NUM_DIR_LIGHTS];
        #if NUM_HEMI_LIGHTS>0
        struct HemisphereLight{vec3 direction;vec3 skyColor;vec3 groundColor;};uniform HemisphereLight hemisphereLights[NUM_HEMI_LIGHTS];
        #endif
        #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
        struct DirectionalLightShadow{float shadowIntensity;float shadowBias;float shadowNormalBias;float shadowRadius;vec2 shadowMapSize;};
        uniform DirectionalLightShadow directionalLightShadows[NUM_DIR_LIGHT_SHADOWS];uniform sampler2DShadow directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
        #endif
        #ifdef USE_ENVMAP
        uniform samplerCube envMap;uniform float envMapIntensity;uniform mat3 envMapRotation;
        #endif
        uniform float uT;uniform vec3 uC;uniform sampler2D uTinta;attribute vec4 aB;attribute float aI;varying vec3 vCor;
        float sombra(vec3 p){
          #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
          vec4 q=directionalShadowMatrix[0]*vec4(p+vec3(0.,directionalLightShadows[0].shadowNormalBias,0.),1.);q.xyz/=q.w;q.z+=directionalLightShadows[0].shadowBias;vec2 e=1.2*directionalLightShadows[0].shadowRadius/directionalLightShadows[0].shadowMapSize;
          if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;return .5*(textureLod(directionalShadowMap[0],vec3(q.xy+e*.5,q.z),0.)+textureLod(directionalShadowMap[0],vec3(q.xy-e*.5,q.z),0.));
          #else
          return 1.;
          #endif
        }
        void main(){
          vec3 o=uC+vec3(aB.x,0.,aB.y);float kD=smoothstep(.9,4.2,distance(cameraPosition,o)); /* colada na câmera, a folha solta viraria um triângulo enorme */ float hh=(.02+.026*fract(aB.z*7.3)*fract(aB.w*5.1))*kD;float an=aB.z*6.283;vec3 q=vec3(position.x*cos(an)*kD,position.y*hh,position.x*sin(an)*kD);
          float bend=position.y*position.y;q.xz+=bend*(vec2(cos(aB.w*6.28),sin(aB.w*6.28))*.012+vec2(sin(uT*2.+o.x*2.+o.z),cos(uT*1.6+o.z*2.))*.004);vec3 P=o+q;vec4 mvPosition=viewMatrix*vec4(P,1.);gl_Position=projectionMatrix*mvPosition;
          vec3 cor=texelFetch(uTinta,ivec2(mod(aI,256.),floor(aI/256.)),0).rgb*(.5+.9*position.y);
          vec3 N=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),V=normalize(-mvPosition.xyz),luz=ambientLightColor,bri=vec3(0.);float nv=max(dot(N,V),.001);
          #if NUM_HEMI_LIGHTS>0
          luz+=hemisphereLights[0].skyColor;
          #endif
          float f0=.04+.1*pow(1.-nv,5.);
          #ifdef USE_ENVMAP
          vec3 ceu=textureLod(envMap,envMapRotation*vec3(0.,1.,0.),20.).rgb*envMapIntensity;luz+=PI*ceu;bri+=ceu*f0;
          #endif
          for(int i=0;i<NUM_DIR_LIGHTS;i++){vec3 L=directionalLights[i].direction,H=normalize(L+V),c=directionalLights[i].color*max(dot(N,L),0.);if(i==0)c*=sombra(P);luz+=c;
            float nl=max(dot(N,L),.001),nh=max(dot(N,H),0.),a2=.6561,d=nh*nh*(a2-1.)+1.;bri+=c*(.04+.96*pow(1.-max(dot(V,H),0.),5.))*a2/(3.1416*d*d)*.5/(nl*sqrt(a2+(1.-a2)*nv*nv)+nv*sqrt(a2+(1.-a2)*nl*nl));}
          vCor=cor*luz*RECIPROCAL_PI*.955+bri;
          #include <fog_vertex>
        }`;
      s.fragmentShader = `#include <common>
        #include <fog_pars_fragment>
        varying vec3 vCor;
        void main(){gl_FragColor=vec4(vCor,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
        }`;
    };
    // Em canteiros de uns 2 metros: a câmera descarta os que não vê (numa falta com o celular em pé, metade das folhas ficava fora da tela e era calculada à toa).
    // Longe da câmera a folha tem poucos pontos de largura: vira um triângulo só, com a mesma área
    const longe = new THREE.Float32BufferAttribute([-w * 1.2, 0, 0, w * 1.2, 0, 0, 0, 1, 0], 3), L = {}, F = new THREE.Vector3(), todas = []; let ordem = 0;
    this.tintas = new THREE.WebGLRenderTarget(256, Math.ceil(n / 256), { type: THREE.HalfFloatType, depthBuffer: false });
    for (let i = 0; i < n; i++) { const t = Math.pow(Math.random(), 0.75), x = (Math.random() * 2 - 1) * (1.3 + 3.2 * (1 - t) + 0.6), z = 5.2 - t * 8.2, u = Math.random(), v = Math.random(); (L[Math.floor(x / 2.6 + 0.5) + '_' + Math.floor(z / 2.05)] ||= []).push(x, z, u, v); }
    this.blades = new THREE.Group(); for (const l of Object.values(L)) {
      const a = Float32Array.from(l), at = new THREE.InstancedBufferAttribute(a, 4), ai = new THREE.InstancedBufferAttribute(Float32Array.from({ length: a.length / 4 }, () => ordem++), 1), faz = (at2, ix) => { const ig = new THREE.InstancedBufferGeometry(); ig.index = ix; ig.attributes = { ...at2, aB: at, aI: ai }; ig.instanceCount = a.length / 4; ig.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0); return ig; }, cx = [1e9, -1e9, 1e9, -1e9]; todas.push(...l);
      for (let i = 0; i < a.length; i += 4) { cx[0] = Math.min(cx[0], a[i]); cx[1] = Math.max(cx[1], a[i]); cx[2] = Math.min(cx[2], a[i + 1]); cx[3] = Math.max(cx[3], a[i + 1]); }
      const cheia = faz(g.attributes, g.index), fina = faz({ position: longe, normal: new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3) }, new THREE.BufferAttribute(new Uint16Array([0, 1, 2]), 1)), b = new THREE.Mesh(cheia, m); fina.boundingSphere = cheia.boundingSphere; cheia.boundingSphere.radius = Math.hypot(cx[1] - cx[0], cx[3] - cx[2]) / 2 + 0.08;
      b.receiveShadow = true; this.blades.add(b); this.canteiros.push({ m: b, cheia, fina, n: a.length / 4, o: F.clone().set((cx[0] + cx[1]) / 2, 0, (cx[2] + cx[3]) / 2) });
    }
    // A cor da folha (listras, desgaste, linha pintada, variação) sai de várias leituras e contas, e só muda quando a bola troca de lugar ou o gramado troca de cor.
    // Então cada folha pinta a sua uma vez, num ponto de uma imagem pequena, e depois só lê dali
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => (i % 3 ? 0 : i / 3)), 3)); pg.setAttribute('aB', new THREE.Float32BufferAttribute(todas, 4));
    this.pintor = new THREE.Points(pg, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...U, uC: this.uC, uH: { value: this.tintas.height } }, vertexShader: PITCH + 'uniform vec3 uC;uniform float uH;attribute vec4 aB;varying vec3 k;void main(){vec2 o=uC.xz+aB.xy;vWP=vec3(0.);k=pitch(o,.012)*mix(vec3(.88,.95,.8),vec3(1.16,1.06,.82),h21(floor(o*160.)));gl_PointSize=1.;gl_Position=vec4((vec2(mod(position.x,256.),floor(position.x/256.))+.5)/vec2(256.,uH)*2.-1.,0.,1.);}', fragmentShader: 'varying vec3 k;void main(){gl_FragColor=vec4(k,1.);}' })); this.pintor.frustumCulled = false; this.pintou = '';
    this.gramaOnde(); this.root.add(this.blades);
  }
  buildGoal() {
    const G = (this.goal = new THREE.Group()), wm = new THREE.MeshStandardMaterial({ color: '#f7f8f6', roughness: 0.32, envMapIntensity: 0.8 }), gm = new THREE.MeshStandardMaterial({ color: '#cfd5da', roughness: 0.5, metalness: 0.3 });
    const tube = (a, b, r, m) => { const d = new THREE.Vector3().subVectors(b, a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 16), m); c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.castShadow = true; c.receiveShadow = true; G.add(c); return c; };
    const v = (x, y, z) => new THREE.Vector3(x, y, z), z = -GOAL.pr;
    for (const s of [-1, 1]) {
      tube(v(s * PX, 0, z), v(s * PX, BY, z), GOAL.pr, wm); const j = new THREE.Mesh(new THREE.SphereGeometry(GOAL.pr, 16, 12), wm); j.position.set(s * PX, BY, z); G.add(j);
      tube(v(s * PX, BY - 0.02, z), v(s * PX, BY - 0.02, -GOAL.top), 0.018, gm); tube(v(s * PX, BY - 0.02, -GOAL.top), v(s * PX, 0.02, -GOAL.bot), 0.018, gm); tube(v(s * PX, 0.02, z), v(s * PX, 0.02, -GOAL.bot), 0.02, gm);
    }
    tube(v(-PX, BY, z), v(PX, BY, z), GOAL.pr, wm); tube(v(-PX, 0.02, -GOAL.bot), v(PX, 0.02, -GOAL.bot), 0.02, gm);
    this.root.add(G);
    // rede: malha de vértices elásticos por painel
    const pos = [], uv = [], idx = [], nor = [], pin = [], nb = []; const cell = 0.115;
    const panel = (f, nu, nv, U, W, n, pinf) => {
      const b = pos.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); pos.push(...p); uv.push(i / nu * U / cell, j / nv * W / cell); nor.push(...n); pin.push(pinf(i / nu, j / nv) ? 0 : 1); nb.push([i > 0 ? b + j * (nu + 1) + i - 1 : -1, i < nu ? b + j * (nu + 1) + i + 1 : -1, j > 0 ? b + (j - 1) * (nu + 1) + i : -1, j < nv ? b + (j + 1) * (nu + 1) + i : -1]); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
    };
    const dz = (y) => lerp(GOAL.bot, GOAL.top, y);
    panel((u, w) => [lerp(-PX, PX, u), w * BY, -dz(w)], 34, 12, PX * 2, 2.7, [0, NB.y, NB.z], (u, w) => u === 0 || u === 1 || w === 0 || w === 1);
    panel((u, w) => [lerp(-PX, PX, u), BY, lerp(z, -GOAL.top, w)], 34, 4, PX * 2, 1, [0, 1, 0], (u, w) => u === 0 || u === 1 || w === 0 || w === 1);
    for (const s of [-1, 1]) panel((u, w) => [s * PX, w * BY, lerp(z, -dz(w), u)], 9, 12, 1.6, BY, [s, 0, 0], (u, w) => u === 0 || u === 1 || w === 0 || w === 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    this.net = { rest: Float32Array.from(pos), off: new Float32Array(pos.length), vel: new Float32Array(pos.length), nor, pin, nb, g, live: 0 };
    this.netMat = new THREE.MeshBasicMaterial({ map: netTex(), vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.8 });
    const m = new THREE.Mesh(g, this.netMat); m.renderOrder = 3; m.frustumCulled = false; G.add(m);
    const sag = this.net; for (let i = 0; i < pin.length; i++) if (pin[i]) { const y = pos[i * 3 + 1]; sag.rest[i * 3 + 2] -= Math.sin(y / BY * Math.PI) * 0.05 * (nor[i * 3] ? 0 : 1); }
    g.attributes.position.array.set(sag.rest); this.shakeG = 0; this.setRede('branca');
  }
  // cor da rede: branca, preta, as cores do time em faixas ou ouro, que clareia no alto
  setRede(id, a, b) {
    const k = [id, a, b].join(); if (this.redeK === k) return; this.redeK = k; const N = this.net, P = N.rest, n = P.length / 3, c = new Float32Array(n * 3), A = new THREE.Color(), B = new THREE.Color();
    for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1]; if (id === 'preta') A.set('#15171c'); else if (id === 'ouro') A.set('#ffae14').lerp(B.set('#fff0b4'), clamp(0.3 + clamp(y / BY) * 0.35 + 0.35 * Math.sin(x * 2.1 + y))); else if (id === 'time') A.set(Math.floor((x + 20) / 0.9) % 2 ? a : b); else if (id === 'led') A.setHSL((((x * 0.045 + y * 0.03) % 1) + 1) % 1, 1, 0.56); else A.set('#ffffff'); A.toArray(c, i * 3); }
    N.g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const fina = id === 'branca'; this.netMat.opacity = fina ? 0.8 : 1; this.fios ||= { f: this.netMat.map }; this.netMat.map = fina ? this.fios.f : (this.fios.g ||= netTex(id === 'preta' ? 7 : 12));   // de longe, o fio comum some na torcida: as de cor têm fio mais grosso
  }
  // rede de LED: uma onda de cor que anda de um lado ao outro. São 890 pontos, refeitos 20 vezes por segundo
  acendeRede(dt) {
    if (this.redeK?.slice(0, 3) !== 'led') return; this.ledT = (this.ledT || 0) + dt; if (this.ledT - (this.ledU ?? -1) < 0.05 && this.ledT >= (this.ledU || 0)) return; this.ledU = this.ledT;
    const N = this.net, P = N.rest, c = N.g.attributes.color, A = new THREE.Color(), t = this.ledT; for (let i = 0; i < c.count; i++) { const x = P[i * 3], y = P[i * 3 + 1]; A.setHSL((((x * 0.045 + y * 0.03 - t * 0.16) % 1) + 1) % 1, 1, 0.56).multiplyScalar(1.15 + 0.65 * Math.sin(x * 1.1 - y * 0.8 - t * 3.2)); A.toArray(c.array, i * 3); } c.needsUpdate = true;
  }
  paraRede() { const N = this.net; N.off.fill(0); N.vel.fill(0); N.live = 0.1; }   // rede em repouso: o replay volta no tempo
  // a pancada espalha uma onda pela rede em volta de onde a bola bateu
  golpeRede(p, hit) {
    const { rest, vel, nor, pin } = this.net, f = Math.min(hit, 28) * 0.42; this.net.live = 2.5;
    for (let i = 0; i < pin.length; i++) { if (!pin[i]) continue; const k = i * 3, l2 = (p.x - rest[k]) ** 2 + (p.y - rest[k + 1]) ** 2 + (p.z - rest[k + 2]) ** 2, w = f * Math.exp(-l2 * 1.1); if (w > 0.05) { vel[k] += nor[k] * w; vel[k + 1] += nor[k + 1] * w; vel[k + 2] += nor[k + 2] * w; } }
  }
  updateNet(dt, ball, scored) { this.acendeRede(dt);
    const N = this.net, { rest, off, vel, nor, pin, nb } = N, cnt = pin.length;
    const near = ball && ball.z < 0.1 && ball.z > -3.4 && Math.abs(ball.x) < PX + 0.9 && ball.y < BY + 0.8;
    if (near) N.live = 2.5; if (N.live <= 0) return; N.live -= dt;
    const sub = Math.min(3, Math.max(1, Math.round(dt / 0.008))), h = Math.min(dt, 0.033) / sub;
    for (let s = 0; s < sub; s++) for (let i = 0; i < cnt; i++) {
      if (!pin[i]) continue; const k = i * 3;
      let ax = 0, ay = 0, az = 0, c = 0; for (const j of nb[i]) if (j >= 0) { ax += off[j * 3]; ay += off[j * 3 + 1]; az += off[j * 3 + 2]; c++; }
      const fx = (ax / c - off[k]) * 900 - off[k] * 55 - vel[k] * 5, fy = (ay / c - off[k + 1]) * 900 - off[k + 1] * 55 - vel[k + 1] * 5, fz = (az / c - off[k + 2]) * 900 - off[k + 2] * 55 - vel[k + 2] * 5;
      vel[k] += fx * h; vel[k + 1] += fy * h; vel[k + 2] += fz * h; off[k] += vel[k] * h; off[k + 1] += vel[k + 1] * h; off[k + 2] += vel[k + 2] * h;
    }
    if (near) for (let i = 0; i < cnt; i++) {
      if (!pin[i]) continue; const k = i * 3, dx = ball.x - rest[k], dy = ball.y - rest[k + 1], dz = ball.z - rest[k + 2], nx = nor[k], ny = nor[k + 1], nz = nor[k + 2];
      const dn = dx * nx + dy * ny + dz * nz, l2 = dx * dx + dy * dy + dz * dz - dn * dn; if (l2 > 1.1) continue;
      const pen = scored ? dn + R : R - dn; if (pen <= 0 || pen > 1.2) continue;
      const w = pen * Math.exp(-l2 * 5.5) * (scored ? 1 : -1), cur = off[k] * nx + off[k + 1] * ny + off[k + 2] * nz;
      if (Math.abs(cur) < Math.abs(w)) { const d = w - cur; off[k] += nx * d; off[k + 1] += ny * d; off[k + 2] += nz * d; }
    }
    const P = N.g.attributes.position; for (let k = 0; k < rest.length; k++) P.array[k] = rest[k] + off[k]; P.needsUpdate = true;
  }
  buildBoards() {
    const t = (this.boards = boardTex()); this.bMat = new THREE.MeshBasicMaterial({ map: t, toneMapped: true }); const G = [];
    const add = (w, x, z, ry, off) => { const g = new THREE.PlaneGeometry(w, 0.95); const uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * w / 30.4 + off); g.rotateY(ry); g.translate(x, 0.5, z); G.push(g); };
    add(70, 0, -5.4, 0, 0); add(112, -37.6, 52, Math.PI / 2, 0.3); add(112, 37.6, 52, -Math.PI / 2, 0.6); add(70, 0, 110.4, Math.PI, 0.1);
    this.root.add(new THREE.Mesh(mergeGeometries(G), this.bMat));
    const b = new THREE.Mesh(new THREE.BoxGeometry(70, 1, 0.12), new THREE.MeshStandardMaterial({ color: '#1a1d26', roughness: 0.8 })); b.position.set(0, 0.5, -5.47); b.castShadow = true; this.root.add(b); this.backBoard = b;
  }
  // Põe a placa do clube entre as marcas em volta do campo
  placa(clube) { const k = clube ? JSON.stringify(clube) : ''; if (k === (this.placaK || '')) return; this.placaK = k; this.boards.dispose(); this.bMat.map = this.boards = boardTex(clube); }
  // Monta o estádio escolhido
  build(id, q, colors) {
    const cfg = (this.cfg = STADIA[id] || STADIA.vila); this.q = q; this.id = id;
    for (const [, g, lg] of this.setores || []) { g.dispose(); lg.dispose(); } this.setores = [];
    if (this.st) { this.st.traverse((o) => { o.geometry?.dispose(); if (o.material && !o.material.keep) o.material.dispose(); }); this.st.removeFromParent(); }
    const S = (this.st = new THREE.Group()); this.root.add(S); this.lamps = []; this.shafts = [];
    const r = mulberry(11), pos = [], nor = [], col = [], c = new THREE.Color(), seats = [];
    const strip = (o1, h1, o2, h2, color, jit = 0) => {
      const A = rrect(HX, HZ, CR, o1), B = rrect(HX, HZ, CR, o2), up = h1 === h2 ? 1 : 0, sg = h2 >= h1 ? -1 : 1;
      for (let i = 0; i < A.length - 1; i++) {
        const a = A[i], b = A[i + 1], d = B[i + 1], e = B[i], n = up ? (v) => [0, o2 >= o1 ? 1 : -1, 0] : (v) => [v.nx * sg, 0, v.nz * sg];
        const p = [[a, h1], [b, h1], [d, h2], [a, h1], [d, h2], [e, h2]]; c.set(color); const k = 1 + (r() - 0.5) * jit;
        for (const [v, h] of p) { pos.push(v.x, h, v.z + CZ); nor.push(...n(v)); col.push(c.r * k, c.g * k, c.b * k); }
      }
    };
    const tier = (o, h, rows, dep, rise) => {
      for (let i = 0; i < rows; i++) { const sc = cfg.roof ? (Math.floor(i / 3) % 4 === 1 ? cfg.seatB : cfg.seatA) : i % 2 ? cfg.seatA : cfg.seatB; strip(o, h, o, h + rise, sc, 0.12); h += rise; strip(o, h, o + dep, h, mix(sc, '#8b8b88', cfg.roof ? 0.35 : 0.1), 0.12); seats.push({ o: o + dep * 0.45, h }); o += dep; }
      return [o, h];
    };
    strip(0, 0, 0, cfg.front, cfg.wall); strip(0, cfg.front, 0.4, cfg.front, '#9a9a96');
    let [o, h] = tier(0.4, cfg.front, cfg.rows, cfg.dep, cfg.rise);
    if (cfg.upper) { strip(o, h, o, h + 2.4, '#2b3a78'); strip(o, h + 2.4, o - 1.2, h + 2.4, '#5b6b78'); strip(o - 1.2, h + 2.4, o - 1.2, h + 3.6, '#0d1f7a'); [o, h] = tier(o - 1.2, h + 3.6, cfg.upper, 0.76, 0.5); }
    strip(o, h, o, h + 2.6, cfg.wall); strip(o, h + 2.6, o + 0.5, h + 2.6, cfg.wall); strip(o + 0.5, h + 2.6, o + 0.5, -1, mix(cfg.wall, '#555555', 0.35));
    if (cfg.roof) { const H = h + 5.5, inn = o - 19; strip(o + 1.5, H + 1.2, inn, H, '#cfd6e2'); strip(inn, H + 0.7, o + 1.5, H + 2, '#eef2f8'); strip(inn, H, inn, H + 0.7, '#ffffff'); this.roofY = H; for (const p of rrect(HX, HZ, CR, inn + 0.3)) this.lamps.push({ x: p.x, y: H - 0.15, z: p.z + CZ, s: 1.1 }); strip(o + 0.5, h + 2.6, o + 0.5, H + 1.4, '#7f8ba0'); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const st = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); S.add(st);
    this.topY = h; this.outO = o;
    this.buildCrowd(S, seats, cfg, q, colors, r);
    if (cfg.towers) this.buildTowers(S, id === 'varzea' ? 13 : 24);
    // telão atrás do gol
    const sw = id === 'varzea' ? 7 : 15, sy = h + (id === 'varzea' ? 2.6 : cfg.roof ? 1.2 : 4), sz = -8.5 - o + (cfg.roof ? 2 : 0.2);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.6, sw * 0.375 + 0.6, 0.5), new THREE.MeshLambertMaterial({ color: '#1a1d26' })); frame.position.set(cfg.roof ? 0 : -18, sy, sz);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(sw, sw * 0.375), new THREE.MeshBasicMaterial({ map: this.screen })); scr.position.copy(frame.position).add(new THREE.Vector3(0, 0, 0.27)); scr.material.keep = false; S.add(frame, scr);
    if (!cfg.roof) for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, sy, 8), frame.material); p.position.set(-18 + s * sw * 0.35, sy / 2, sz - 0.3); S.add(p); }
    if (cfg.arco) { // o arco passa por cima da arquibancada do fundo
      const P = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI; P.push(new THREE.Vector3(Math.cos(a) * 66, Math.sin(a) * 47 + 3, sz - 7)); } const C = new THREE.CatmullRomCurve3(P), am = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#8f9bb0', emissiveIntensity: 0.55 }), G = [new THREE.TubeGeometry(C, 60, 0.5, 6)];
      for (let k = 0; k < 3; k++) { const Q = []; for (let i = 0; i <= 160; i++) { const p = C.getPoint(i / 160), a = i / 160 * Math.PI * 34 + k * 2.09, n = Math.atan2(p.y, p.x); Q.push(new THREE.Vector3(p.x + Math.cos(n) * Math.cos(a) * 1.9, p.y + Math.sin(n) * Math.cos(a) * 1.9, p.z + Math.sin(a) * 1.9)); } G.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Q), 320, 0.16, 4)); }
      S.add(new THREE.Mesh(mergeGeometries(G), am));
    }
    this.pano = null; if (colors.esc) this.bandeirao(S, seats, colors);
    this.buildBackdrop(S, cfg.back, r);
    this.buildLamps(S);
  }
  // Até onde a câmera da defesa pode recuar sem um torcedor na frente: arquibancada íngreme (Bombonera) chega à altura dela antes; na várzea são só cinco degraus
  vistaDoFundo() { const c = this.cfg; return 8.9 + Math.min(4.7, (3.55 - c.front) / c.rise * c.dep, c.rows * c.dep - 0.3); }
  // Bandeirão do clube aberto sobre a torcida, atrás do gol. Balança mais quando a torcida pula.
  bandeirao(S, seats, colors) {
    const a = seats[1], b = seats[Math.min(9, seats.length - 1)], dz = b.o - a.o, dy = b.h - a.h, L = Math.hypot(dz, dy), w = Math.min(17, L * 2), c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * L / w); const g = c.getContext('2d', { willReadFrequently: true }), H = c.height;
    for (const [i, k] of [colors.a, colors.b, colors.a].entries()) { g.fillStyle = k; g.fillRect(0, i * H / 3 - 1, 1024, H / 3 + 2); } escudo(g, 512, H / 2, H * 0.4, colors.esc);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const pg = new THREE.PlaneGeometry(w, L, 26, 14); pg.rotateX(-Math.atan2(dz, dy)); pg.translate(12.5, (a.h + b.h) / 2 + 1.5, -(HZ - CZ) - (a.o + b.o) / 2);
    const m = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uT: this.uT, uEx: this.uEx }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uEx;').replace('#include <begin_vertex>', 'vec3 transformed=position;transformed.y+=(sin(position.x*.9+uT*2.2)*.12+sin(position.x*.37-uT*1.3+position.y)*.14)*(1.+uEx*1.6);'); };
    S.add(this.pano = new THREE.Mesh(pg, m)); m.addEventListener('dispose', () => t.dispose());
  }
  // cada setor troca de molde conforme a distância do seu torcedor mais perto
  pintaGrama() {
    if (!this.blades) return; const U = this.U, c = [this.center.x, this.center.z, ...U.uGA.value.toArray(), ...U.uGB.value.toArray(), U.uPat.value].join(); if (c === this.pintou) return; this.pintou = c;
    const r = this.renderer, a = r.getRenderTarget(), au = r.autoClear, sh = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate; r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false; r.autoClear = false; r.setRenderTarget(this.tintas); r.render(this.pintor, cam0); r.setRenderTarget(a); r.autoClear = au; r.shadowMap.autoUpdate = sh; r.shadowMap.needsUpdate = nu;
  }
  deLonge(cam) { this.pintaGrama(); const zoom = Math.tan(cam.fov * Math.PI / 360) / 0.38; for (const c of this.canteiros || []) { const s = c.cheia.boundingSphere, d = (s.center.distanceTo(cam.position) - s.radius) * zoom; c.m.geometry = d > (c.m.geometry === c.fina ? 5.2 : 5.8) ? c.fina : c.cheia; }
    for (const [im, g, lg, bx] of this.setores || []) { const d = bx.distanceToPoint(cam.position) / Math.tan(cam.fov * Math.PI / 360); im.geometry = d > (im.geometry === lg ? 70 : 78) ? lg : g; } }
  buildCrowd(S, seats, cfg, q, colors, r) {
    // Torcedor em três moldes: 2 = primeiras filas atrás do gol, vistas de perto; 1 = resto do fundo; 0 = lados e fundo oposto, onde cada um ocupa poucos pixels.
    // São milhares por quadro: era a parte mais pesada do desenho no celular
    const person = (hi) => {
      const parts = [], n = [4, 5, 8][hi], prim = (geo, kind, x, y, z, sx, sy, sz) => { geo.scale(sx, sy, sz); geo.translate(x, y, z); geo.deleteAttribute('uv'); geo.setAttribute('aK', new THREE.Float32BufferAttribute(Array(geo.attributes.position.count).fill(kind), 1)); parts.push(geo); };
      prim(new THREE.CylinderGeometry(0.165, 0.19, 0.46, n, hi > 1 ? 2 : 1, true), 0, 0, 0.55, 0, 1, 1, 0.62); if (hi) prim(new THREE.SphereGeometry(0.205, n, hi, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, 0.765, 0, 1, 0.72, 0.6); else prim(new THREE.ConeGeometry(0.19, 0.15, 4, 1, true), 0, 0, 0.85, 0, 1, 1, 0.6);
      prim(hi ? new THREE.SphereGeometry(0.112, hi > 1 ? 8 : 5, hi > 1 ? 6 : 3) : new THREE.SphereGeometry(0.12, 4, 3), 1, 0, 1.04, 0.005, 0.95, 1.2, 1.02); for (const s of [-1, 1]) prim(hi > 1 || (hi && q.crowd === 1) ? new THREE.CylinderGeometry(0.047, 0.036, 0.44, hi > 1 ? 5 : 4, 1, true) : new THREE.PlaneGeometry(0.085, 0.44), s < 0 ? 2 : 3, s * 0.232, 0.69, 0.015, 1, 1, 1);
      return mergeGeometries(parts);
    };
    // de muito longe cada torcedor tem uns dez pontos de altura: a mesma silhueta com a metade dos vértices, dividindo os da emenda
    const mini = () => { const p = [], n = [], a = [], i = [], anel = (y, x, z, k, ny) => { const b = p.length / 3; for (const [u, v] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { p.push(u * x, y, v * z); n.push(u * 0.7, ny, v * 0.7); a.push(k); } return b; }, liga = (A, B) => { for (let q = 0; q < 4; q++) { const w = (q + 1) % 4; i.push(A + q, B + w, B + q, A + q, A + w, B + w); } };
      const c0 = anel(0.32, 0.134, 0.083, 0, 0), c1 = anel(0.77, 0.125, 0.076, 0, 0.35), t = p.length / 3; p.push(0, 0.92, 0); n.push(0, 1, 0); a.push(0); liga(c0, c1); for (let q = 0; q < 4; q++) i.push(c1 + q, c1 + (q + 1) % 4, t);
      const e = anel(1.04, 0.081, 0.087, 1, 0), s = p.length / 3; p.push(0, 1.185, 0.005, 0, 0.9, 0.005); n.push(0, 1, 0, 0, -1, 0); a.push(1, 1); for (let q = 0; q < 4; q++) { const w = (q + 1) % 4; i.push(e + q, e + w, s, e + w, e + q, s + 1); }
      for (const g of [-1, 1]) { const b = p.length / 3; for (const [x, y] of [[-0.0425, 0.47], [0.0425, 0.47], [0.0425, 0.91], [-0.0425, 0.91]]) { p.push(g * 0.232 + x, y, 0.015); n.push(0, 0, 1); a.push(g < 0 ? 2 : 3); } i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('aK', new THREE.Float32BufferAttribute(a, 1)); G.setIndex(i); return G; };
    this.setores = []; const M = [], C = [], Sd = [], c = new THREE.Color(), pal = [colors.a, colors.b, colors.a, colors.c || '#f2f2ee', colors.b, colors.a, '#f2f2ee', '#c9ced6', '#e8402f', '#ffd21f', '#28303f', '#1c86d1', '#dfe4ea', '#7a4a24', '#0f8a56'];
    for (const s of seats) {
      const P = rrect(HX, HZ, CR, s.o);
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.floor(L / 0.52);
        for (let j = 0; j < n; j++) {
          const t = (j + 0.5) / n, x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t) + CZ, front = z < 8 ? 1 : z < 60 ? 0.55 : 0.3;
          if (r() > cfg.dens * Math.min(1, q.crowd * (0.55 + front * 0.95))) continue;
          const nx = lerp(a.nx, b.nx, t), nz = lerp(a.nz, b.nz, t), an = Math.atan2(-nx, -nz), sc = 0.92 + r() * 0.2;
          M.push(new THREE.Matrix4().compose(new THREE.Vector3(x + (r() - 0.5) * 0.12, s.h - 0.06, z + (r() - 0.5) * 0.1), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), an), new THREE.Vector3(sc, sc, sc)));
          c.set(pal[(r() * r() * pal.length * 1.2) % pal.length | 0]).multiplyScalar(0.75 + r() * 0.3); C.push(c.r, c.g, c.b); Sd.push(r());
        }
      }
    }
    const mat = new THREE.MeshLambertMaterial(), uT = this.uT, uEx = this.uEx;
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uT, uEx });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK,aS;uniform float uT,uEx;')
        .replace('#include <color_vertex>', '#include <color_vertex>\nvec3 sk=mix(vec3(.72,.42,.26),vec3(.16,.07,.035),smoothstep(.1,.95,fract(aS*13.7)));vec3 hc=fract(aS*31.1)<.68?vec3(.018,.013,.011):fract(aS*31.1)<.88?vec3(.09,.04,.018):vec3(.33,.2,.075);if(aK>.5&&aK<1.5){float cap=step(.8,fract(aS*53.3));float hl=smoothstep(1.05,1.085,position.y+max(0.,-position.z)*.9);vColor.rgb=mix(sk,mix(hc,vColor.rgb,cap),hl);}else if(aK>1.5&&position.y<.7)vColor.rgb=sk;else if(aK<.5){float t=fract(aS*91.7);if(t<.22&&abs(position.x)<.07)vColor.rgb=mix(vColor.rgb,vec3(.9),.75);vColor.rgb=mix(vec3(.03,.05,.11)*(1.+2.*fract(aS*17.)),vColor.rgb,smoothstep(.4,.45,position.y));}\nvColor.rgb*=mix(.32,1.,smoothstep(.3,.95,position.y));')
        .replace('#include <begin_vertex>', `vec3 transformed=position;float on=smoothstep(aS*.75,aS*.75+.25,uEx);float ph=uT*(6.5+3.*fract(aS*5.1))+aS*40.;
          if(aK>1.5){float sd=aK>2.5?1.:-1.;float up=on*(.85+.15*sin(ph));vec3 pv=vec3(sd*.22,.86,0.);vec3 d=transformed-pv;float a=up*2.7*sd;d.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*d.xy;transformed=pv+d;}
          transformed.y+=on*abs(sin(ph*.5))*.22;transformed.x+=sin(uT*1.1+aS*30.)*.015*transformed.y+on*sin(ph*.25)*.05;`);
    };
    // um bloco por setor: a câmera descarta os que estão fora de vista
    const sec = {}, perto = cfg.front + cfg.rise * 5, meio = cfg.front + cfg.rise * 15; M.forEach((m, i) => { const x = m.elements[12], z = m.elements[14]; (sec[z < 6 ? 'f' + Math.round(x / 9) + '_' + (m.elements[13] < perto ? 2 : m.elements[13] < meio ? 1 : 0) : z > 100 ? 'o' + (x > 0) : (x < 0 ? 'e' : 'd') + (z / 25 | 0)] ||= []).push(i); });
    for (const [k, L] of Object.entries(sec)) {
      const g = person(k[0] !== 'f' ? 0 : Math.min(+k.at(-1), q.crowd > 0.5 ? 2 : 1)), im = new THREE.InstancedMesh(g, mat, L.length), col = new Float32Array(L.length * 3); g.setAttribute('aS', new THREE.InstancedBufferAttribute(Float32Array.from(L, (i) => Sd[i]), 1));
      L.forEach((i, j) => { im.setMatrixAt(j, M[i]); col.set([C[i * 3], C[i * 3 + 1], C[i * 3 + 2]], j * 3); }); im.instanceColor = new THREE.InstancedBufferAttribute(col, 3); im.computeBoundingSphere(); im.boundingSphere.radius += 1; S.add(im);
      if (k[0] !== 'f') { const lg = mini(), bx = new THREE.Box3().setFromBufferAttribute(new THREE.Float32BufferAttribute(L.flatMap((i) => [M[i].elements[12], M[i].elements[13], M[i].elements[14]]), 3)); lg.setAttribute('aS', g.attributes.aS); this.setores.push([im, g, lg, bx]); }
    }
    this.crowdN = M.length;
    // flashes de câmera na torcida
    const N = 260, p = [], sd = []; for (let i = 0; i < N; i++) { const m = M[(r() * M.length) | 0]; if (!m) break; p.push(m.elements[12], m.elements[13] + 1.1, m.elements[14]); sd.push(r()); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); fg.setAttribute('aS', new THREE.Float32BufferAttribute(sd, 1));
    S.add(new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT, e: this.uPt, k: this.uFl, m: { value: this.glow } }, vertexShader: 'attribute float aS;uniform float uT,k,e;varying float a;void main(){float f=floor(uT*9.+aS*9.);a=step(1.-.05*k,fract(sin(f*12.9898+aS*78.233)*43758.5453));vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=e*a*900./-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform sampler2D m;varying float a;void main(){if(a<.5)discard;gl_FragColor=vec4(1.,1.,1.,texture2D(m,gl_PointCoord).r);}' })));
    // bandeiras (nenhuma no meio do fundo, por onde a câmera da defesa olha)
    const nf = Math.round(26 * q.crowd + 6), fgx = new THREE.PlaneGeometry(1.5, 0.95, 8, 3); fgx.translate(0.75, 2.6, 0); const pole = new THREE.CylinderGeometry(0.02, 0.02, 2.6, 4); pole.translate(0, 1.95, 0); const fgm = mergeGeometries([fgx.toNonIndexed(), pole.toNonIndexed()]);
    const fs = []; for (let i = 0; i < nf; i++) fs.push(r()); fgm.setAttribute('aS', new THREE.InstancedBufferAttribute(Float32Array.from(fs), 1));
    const fm = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); fm.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uT, uEx }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS;uniform float uT,uEx;').replace('#include <begin_vertex>', 'vec3 transformed=position;float sp=2.+uEx*3.;transformed.z+=sin(position.x*3.-uT*sp*2.+aS*20.)*.16*min(1.,position.x);float an=sin(uT*sp*.6+aS*30.)*(.25+.35*uEx);transformed.xy=mat2(cos(an),sin(an),-sin(an),cos(an))*transformed.xy;'); };
    const fi = new THREE.InstancedMesh(fgm, fm, nf); for (let i = 0; i < nf; i++) { const cand = M.filter((e, k) => k % 7 === 0 && !(Math.abs(e.elements[12]) < 11 && e.elements[14] < 0 && e.elements[14] > -18)), m = cand[(r() * cand.length) | 0]; let mm = m; for (let t = 0; t < 8 && mm.elements[14] > 5; t++) mm = cand[(r() * cand.length) | 0]; fi.setMatrixAt(i, mm); fi.setColorAt(i, c.set(i % 5 === 4 ? '#ffffff' : i % 2 ? colors.a : colors.b)); } fi.frustumCulled = false; S.add(fi);
  }
  buildTowers(S, H) {
    const m = new THREE.MeshLambertMaterial({ color: '#8d959e' }), G = [], o = this.outO + 3;
    for (const [sx, z] of [[-1, -HZ + CZ - o * 0.55], [1, -HZ + CZ - o * 0.55], [-1, HZ + CZ + o * 0.5], [1, HZ + CZ + o * 0.5]]) {
      const x = sx * (this.id === 'varzea' ? 24 : 33); for (const k of [-0.7, 0.7]) { const p = new THREE.CylinderGeometry(0.14, 0.26, H, 6); p.translate(x + k, H / 2, z); G.push(p); }
      for (let i = 1; i < H / 2.4; i++) { const b = new THREE.BoxGeometry(1.9, 0.07, 0.07); b.rotateZ(i % 2 ? 0.75 : -0.75); b.translate(x, i * 2.4, z); G.push(b); }
      const ry = Math.atan2(-x, 20 - z), pn = new THREE.BoxGeometry(6, 3.4, 0.25); pn.rotateY(ry); pn.translate(x, H + 1.5, z); G.push(pn);
      for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) { const lx = (a - 2) * 1.15; this.lamps.push({ x: x + Math.cos(ry) * lx + Math.sin(ry) * 0.2, y: H + 0.45 + b * 1.05, z: z - Math.sin(ry) * lx + Math.cos(ry) * 0.2, s: 0.8, ry, t: 1 }); }
    }
    S.add(new THREE.Mesh(mergeGeometries(G), m));
  }
  buildLamps(S) {
    const g = new THREE.CircleGeometry(0.42, 12), n = this.lamps.length; this.lampMat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }); const im = new THREE.InstancedMesh(g, this.lampMat, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const gp = []; this.lamps.forEach((l, i) => { e.set(l.t ? 0.35 : Math.PI / 2, l.ry || 0, 0, 'YXZ'); q.setFromEuler(e); M.compose(new THREE.Vector3(l.x, l.y, l.z), q, new THREE.Vector3(l.s, l.s, l.s)); im.setMatrixAt(i, M); if (!l.t || i % 2 === 0) gp.push(l.x, l.y, l.z); });
    im.frustumCulled = false; S.add(im); this.lampMesh = im;
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
    this.glowMat = new THREE.PointsMaterial({ map: this.glow, size: 11 * this.uPt.value, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#cfe0ff', opacity: 0.55, fog: false }); this.glowPts = new THREE.Points(pg, this.glowMat); this.glowPts.frustumCulled = false; S.add(this.glowPts);
  }
  buildBackdrop(S, kind, r) {
    if (kind === 'none') return;
    const winTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#4a5565'; g.fillRect(18, 16, 28, 30); g.fillStyle = '#dfe6ee'; g.fillRect(31, 16, 2, 30); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
    const hill = (x, z, rx, ry, rz, color) => { const g = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), n = 1 + 0.1 * Math.sin(a * 9 + z) * Math.cos(c * 7 + x); p.setXYZ(i, a * n, b * n, c * n); } g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color })); m.scale.set(rx, ry, rz); m.position.set(x, -2, z); S.add(m); return m; };
    const blocks = (list) => {
      const mat = new THREE.MeshLambertMaterial({ map: winTex }), uN = (this.uNight = { value: 0 });
      mat.onBeforeCompile = (s) => { s.uniforms.uN = uN; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;varying float vI;varying float vTop;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vTop=abs(normal.y);vMapUv=uv*vec2(max(1.,floor((abs(normal.x)>.5?sc.z:sc.x)/1.7)),max(1.,floor(sc.y/2.5)));vC=vMapUv;vI=instanceMatrix[3].x*.37+instanceMatrix[3].z*.73;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;varying float vI,vTop;uniform float uN;').replace('#include <map_fragment>', 'if(vTop<.5){\n#include <map_fragment>\n}').replace('#include <opaque_fragment>', 'vec2 w=fract(vC),id=floor(vC);float hs=fract(sin(dot(id,vec2(12.98,78.23))+vI)*43758.5);float in_=step(.28,w.x)*step(w.x,.72)*step(.28,w.y)*step(w.y,.75)*step(vTop,.5);outgoingLight+=in_*step(.45,hs)*uN*mix(vec3(1.,.62,.25),vec3(.9,.85,.6),hs)*.85;\n#include <opaque_fragment>'); };
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length), M = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion();
      list.forEach((b, i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.a || 0); M.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.w, b.h, b.d)); im.setMatrixAt(i, M); im.setColorAt(i, c.set(b.c)); }); im.frustumCulled = false; S.add(im);
    };
    const pick = (a) => a[(r() * a.length) | 0];
    if (kind === 'houses') {
      const H = (x, z) => { const k = clamp((-z - 24) / 95), e = 0.62 + 0.38 * Math.cos(clamp(Math.abs(x + 12) / 110) * Math.PI); return (k * k * (3 - 2 * k) * 44 + k * 6) * e + Math.sin(x * 0.11 + z * 0.07) * 1.6 * k - 0.6; };
      const hg = new THREE.PlaneGeometry(300, 120, 60, 26); hg.rotateX(-Math.PI / 2); hg.translate(0, 0, -83); const hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) hp.setY(i, H(hp.getX(i), hp.getZ(i)) - 0.5); hg.computeVertexNormals(); S.add(new THREE.Mesh(hg, new THREE.MeshLambertMaterial({ color: '#5c7a3f' })));
      const L = [], pal = ['#f0b48a', '#e9775a', '#f3cf6a', '#7cc0c9', '#c4d8a2', '#e8e1d2', '#c86f4f', '#a9c3e6', '#d88ba6', '#b5623f'];
      for (let row = 0; row < 15; row++) for (let i = -22; i < 24; i++) { if (r() < 0.12) continue; const x = i * 4.1 + (r() - 0.5) * 2, z = -30 - row * 5 - (r() * 2.4), y = H(x, z); const h = 3 + (r() * 3 | 0) * 1.5; L.push({ x, y: y + h / 2 - 1.2, z, w: 3 + r() * 1.6, h, d: 3.4, c: pick(pal), a: (r() - 0.5) * 0.5 }); }
      blocks(L);
    }
    if (kind === 'coast') {
      hill(-70, -330, 46, 118, 46, '#5a7a86'); hill(-150, -340, 90, 62, 50, '#66858e'); hill(110, -360, 130, 74, 60, '#6b8a94'); hill(20, -380, 90, 40, 40, '#7593a0');
      const L = [], pal = ['#f2ede2', '#e4dccb', '#d5e0e6', '#f0d9c0', '#c9d4d8', '#e8c9b0']; for (let i = -17; i < 18; i++) for (let k = 0; k < 2; k++) { const h = 14 + r() * 26 + k * 10; if (Math.abs(i + 5) < 3 && r() < 0.75) continue; L.push({ x: i * 9 + (r() - 0.5) * 3, y: h / 2 - 1, z: -70 - k * 22 - r() * 6, w: 6.5 + r() * 2, h, d: 9, c: pick(pal) }); } blocks(L);
    }
    if (kind === 'trees' || kind === 'coast') {
      const palm = kind === 'coast', G = [], cards = []; const add = (g, col) => { const c = new THREE.Color(col), n = g.index ? g.toNonIndexed() : g.clone(), a = []; for (let i = 0; i < n.attributes.position.count; i++) a.push(c.r, c.g, c.b); n.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); n.deleteAttribute('uv'); G.push(n); };
      if (palm) { const t = new THREE.CylinderGeometry(0.16, 0.26, 11, 6); t.translate(0, 5.5, 0); add(t, '#8a6b4a'); for (let i = 0; i < 9; i++) { const f = new THREE.ConeGeometry(0.42, 4.2, 4); f.scale(1, 1, 0.2); f.translate(0, 2.1, 0); f.rotateX(1.15 + (i % 3) * 0.35); f.rotateY(i / 9 * Math.PI * 2); f.translate(0, 11, 0); add(f, i % 2 ? '#3f7a34' : '#4f8f3d'); } }
      else { const t = new THREE.CylinderGeometry(0.3, 0.45, 8, 6); t.translate(0, 4, 0); add(t, '#6b4f35'); for (const [x, y, z, s] of [[0, 10, 0, 4], [2.4, 8.6, 1, 2.8], [-2.2, 8.8, -1, 3], [0.6, 12.6, 0.6, 2.6]]) { const b = new THREE.IcosahedronGeometry(s * 0.84, 3), p = b.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const u = v.clone().normalize(), n = 0.92 + 0.13 * Math.sin(u.x * 7 + s * 9) * Math.sin(u.y * 6 + s) + 0.09 * Math.sin(u.z * 13 + u.x * 9) * Math.cos(u.y * 11); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z); } b.translate(x, y, z); add(b, '#ffffff'); cards.push([x, y, z, s]); } }
      const g = mergeGeometries(G); if (palm) g.computeVertexNormals(); else leafy(g, cards, this.q.crowd > 0.5 ? 64 : 34, r); const n = palm ? 26 : 40, im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(palm ? { vertexColors: true } : { vertexColors: true, map: leafTex(), alphaTest: 0.45, side: THREE.DoubleSide }), n), M = new THREE.Matrix4();
      for (let i = 0; i < n; i++) { const s = 0.85 + r() * 0.6, x = lerp(-74, 74, (i + r() * 0.6) / n); M.compose(new THREE.Vector3(x, 0, -30 - r() * 8 - Math.abs(x) * 0.02), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6), new THREE.Vector3(s, s, s)); im.setMatrixAt(i, M); const k = 0.82 + r() * 0.36; im.setColorAt(i, new THREE.Color(k * (0.95 + r() * 0.22), k, k * 0.92)); } im.frustumCulled = false; S.add(im);
      if (!palm) { const L = [], pal = ['#e8dfcf', '#d9b48f', '#e6cf9a', '#c9d3d6', '#cf8c6c']; for (let i = -14; i < 15; i++) { const h = 9 + r() * 16; L.push({ x: i * 9.5, y: h / 2 - 1, z: -58 - r() * 25, w: 7 + r() * 3, h, d: 8, c: pick(pal) }); } blocks(L); }
    }
  }
  setGrass(id) { const g = GRASS[id] || GRASS.listrado; this.U.uGA.value.set(g[0]); this.U.uGB.value.set(g[1]); this.U.uPat.value = g[2]; }
  // Hora do dia e clima
  setSky(time, weather) {
    const s = SKY[time] || SKY.dia, rain = weather === 'chuva', cloud = weather === 'nublado' || rain, mist = weather === 'neblina', night = time === 'noite', grey = (c, k) => (cloud || mist ? mix(c, night ? '#1a2036' : '#aab4bd', k) : c);
    const u = this.skyU; u.a.value.set(grey(s.top, 0.6)); u.b.value.set(grey(s.hor, 0.55)); u.s.value.set(s.sun).multiplyScalar(cloud || mist ? 0.25 : 1); u.d.value.set(...s.dir); u.c.value = cloud ? 0.95 : mist ? 0.7 : night ? 0.15 : 0.4; u.n.value = night ? 1 : 0;
    this.sunDir = new THREE.Vector3(...s.dir).normalize(); if (time === 'poente') this.sunDir.set(-0.62, 0.5, 0.5).normalize();
    const dim = (cloud || mist) && !night ? 0.42 : 1; this.sun.color.set(s.key); this.sun.intensity = s.ki * dim; this.fill.intensity = s.fill * 1; this.fill.color.set(night ? '#dfe9ff' : '#ff9a5c');
    this.hemi.color.set(grey(s.hs, 0.3)); this.hemi.groundColor.set(s.hg); this.hemi.intensity = s.hi * (dim < 1 ? 1.5 : 1);
    const f = this.scene.fog; f.color.set(grey(s.fog, 0.55)); f.near = mist ? 6 : rain ? 25 : 70; f.far = mist ? 85 : rain ? 230 : 520;
    this.U.uWet.value = rain ? 1 : 0; this.wet = rain; this.night = night; this.exposure = s.exp * (rain && !night ? 0.92 : 1);
    if (this.uNight) this.uNight.value = night ? 1 : time === 'poente' ? 0.45 : 0;
    const lit = night || time === 'poente' || rain || mist; if (this.lampMat) { this.lampMat.color.set(lit ? '#ffffff' : '#c3cbd6').multiplyScalar(lit ? 2.6 : 0.8); this.glowMat.opacity = night ? (mist || rain ? 0.75 : 0.5) : lit ? 0.3 : 0; this.brilhoP = mist || rain ? 19 : 12; this.pontos(this.uPt.value); }
    this.bMat.color.setScalar(night ? 0.8 : 0.92); this.netMat.color.set(night ? '#dfe6f5' : '#ffffff');
    const sc = new THREE.Scene(), sk = this.sky.clone(), gr = new THREE.Mesh(new THREE.CircleGeometry(400, 24), new THREE.MeshBasicMaterial({ color: mix(s.hg, '#000000', 0.35) })); gr.rotation.x = -Math.PI / 2; gr.position.y = -3; sc.add(sk, gr);
    if (night) for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 9.5, 11), side: THREE.DoubleSide })); l.position.set(x * 90, 80, z * 90); l.lookAt(0, 0, 0); sc.add(l); }
    this.envRT?.dispose(); this.envRT = this.pmrem.fromScene(sc, 0.02, 1, 1200); this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = night ? 0.55 : 0.6;
    this.setRain(rain);
  }
  setRain(on) {
    if (this.rain) { this.rain.removeFromParent(); this.rain.geometry.dispose(); this.rain.material.dispose(); this.rain = null; }
    if (!on) return; const n = this.q.rain, a = new Float32Array(n * 6), e = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); a.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    this.rainU = { uT: this.uT, uP: { value: new THREE.Vector3() } };
    this.rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.rainU, vertexShader: 'attribute float e;uniform float uT;uniform vec3 uP;varying float o;void main(){vec3 B=vec3(26.,13.,26.);vec3 p=position*B;p.y-=uT*(15.+6.*fract(position.x*31.));p.x-=uT*1.6;p=mod(p-uP,B)-B*.5+uP;p.y=max(p.y,0.);p.y+=e*.42;p.x+=e*.04;o=.12+.22*(1.-e);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying float o;void main(){gl_FragColor=vec4(.82,.88,1.,o);}' })); this.rain.frustumCulled = false; this.scene.add(this.rain);
  }
  setShadow(size) { const s = this.sun.shadow; this.sun.castShadow = !!size; size ||= 1024; s.mapSize.set(size, size); s.map?.dispose(); s.map = null; s.bias = -0.0009; s.normalBias = 0.034; s.radius = size > 1100 ? 1.8 : 1.3; }
  pontos(e) { this.uPt.value = e; if (this.glowMat) this.glowMat.size = (this.brilhoP || 11) * e; }   // pontos de luz acompanham a escala do desenho
  gramaOnde() { for (const c of this.canteiros || []) c.cheia.boundingSphere.center.copy(this.center).add(c.o); }
  // Centraliza sombra e grama detalhada na região da jogada
  focus(ball) {
    this.center.set(ball.x, 0, ball.z); this.gramaOnde(); const c = this.sun.shadow.camera, mid = ball.z * 0.5, ext = Math.max(9, ball.z * 0.62 + 3.5), T = this.sun.target.position.set(ball.x * 0.4, 0, mid);
    this.sun.position.copy(T).addScaledVector(this.sunDir, 60); c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext; c.near = 10; c.far = 130; c.updateProjectionMatrix(); this.sun.target.updateMatrixWorld();
  }
  excite(v) { this.exT = Math.max(this.exT, v); if (v > 0.6) this.flash = 1; }
  update(dt, cam) {
    this.time += dt; this.uT.value = this.time; this.ex = damp(this.ex, this.exT, this.exT > this.ex ? 7 : 1.2, dt); this.uEx.value = clamp(this.ex); this.exT = damp(this.exT, this.animo ?? 0.08, 0.35, dt);
    this.flash = damp(this.flash, this.night ? 0.25 : 0.05, 0.6, dt); this.uFl.value = this.flash; this.boards.offset.x = (this.time * 0.012) % 1;
    if (this.rainU) this.rainU.uP.value.copy(cam.position);
    if (this.shakeG > 0.001) { this.shakeG *= Math.exp(-7 * dt); this.goal.position.x = Math.sin(this.time * 90) * this.shakeG; this.goal.rotation.x = Math.sin(this.time * 70) * this.shakeG * 0.4; }
  }
  board(info) { drawScreen(this.screen, info); }
}
