// Motor do jogo: sessões, máquina de estados da cobrança, câmera, replay e entrada.
import { album } from './album.js';
import { copaTurma } from './copa-turma.js';
import { eventos } from './eventos.js';
import { JEITOS, PROVAS, comJeito, curtoDe, ladoDe } from './jeito.js';
import { setDetail } from './body.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Cena, Brilho, Acabamento } from './saida.js';
import { World } from './world.js';
import { jogoAvancado } from './avancado.js';
import { jogoQueda, jaCaiu } from './queda.js';
import { FX } from './fx.js';
import { ENTRA, Kicker, KeeperRig, WallMan, RUN, placa, sombraLeve } from './human.js';
import { Keeper, LEVELS, DEFEND, arrival, entre } from './keeper.js';
import { step, makeBall, preview, autoWall, regraArea, comGoleiro, foraDaArea, DT, R, GOAL } from './physics.js';
import { vibra } from './vibra.js';
import { amigo, faltas, goleiroDe, compara, gols, N } from './amigo.js';
import { dia } from './dia.js';
import { estrelas } from './desafios.js';
import { sobrevive, rodada, sorteia, aplica, VIDAS as VIDAS_S } from './sobrevive.js';
import { CHAO, ajuda } from './emba.js';
import { Gravador } from './video.js';
import { travessao, fase, pontos, desvio, mede, frase, VIDAS, VOLTA } from './travessao.js';
import { goleiro, cobranca, chute, VIDAS as VIDAS_G, VOLTA as VOLTA_G } from './goleiro.js';
import { jogadas, fase as faseJog, VIDAS as VIDAS_J } from './jogadas.js';
import { jogoFesta } from './festa.js';
import { efeitosGol } from './efeitos.js';
import { abraco } from './abraco.js';
import { jogoJogadas } from './jogadas-jogo.js';
import { passoJogo } from './passo.js';
import { impacto } from './impacto.js';
import { aovivo } from './aovivo.js';
import { jogoAoVivo } from './aovivo-jogo.js';
import { voz } from './voz.js';
import { momento, antes, depois, defesa, raspou, disputa, porUmFio } from './narra.js';
import { SHOTS, SHOT_IDS, Gesture, bowToSpin, quality, spread, buildShot, applyError, aiShot, envDe, desvioDe } from './shots.js';
import { meuTime, clubePor, SEL } from './clubes.js';
import { parecem, reserva } from './reserva.js';
import { doAmigo } from './visual.js';
import { Mini } from './mini.js';
import { temporada, ponto } from './temporada.js';
import { copa } from './copa.js';
import { carreira, cena, sessaoJogo, sessaoTreino, COMP, PRESSA } from './carreira.js';
import { evolucao, evoVale } from './evolucao.js';
import { ajudaDe, bolaD, barreiraD, chuteD, cruza, sessaoDefesa } from './defesas.js';
import { CRAQUES, chuteira } from './craques.js';
import { sessaoLance, lancePor, bolaDe, barreiraDe, chuteDe, guia, nota, prepara, PREMIO } from './lances.js';
import { chaveGol, goleiroPor } from './goleiros.js';
import { espera, anota, enganou } from './estudo.js';
import { retrato } from './raros.js';
import { KEEPERS, keeperById, TEAMS, CUP, SKINS, SHOP, CHALLENGES, WINDS } from './data.js';
import { ballCanvas, toTex, lum, mix } from './tex.js';
import { ritmo } from './ritmo.js';
import { jogoDois } from './dois.js';
import { sfx } from './audio.js';
import { store } from './store.js';
import { clamp, lerp, smooth, damp, rand, pick, mulberry, dec } from './util.js';

// moedas de quem perde a disputa e de cada defesa numa disputa
const CONSOLO = 25, DEFESA = 15;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PEN = { x: 0, z: 11 };

// cada time tem o canto dele, sempre o mesmo
const hinoDe = (t) => [...(t.id === 'eu' ? t.name || 'eu' : t.id)].reduce((a, c) => a + c.charCodeAt(0), 0);
// Enquadramento do vestiário: altura que tem de caber (m), centro, largura e distância da câmera
const DETALHES = ['tinta', 'tintaC', 'beardC', 'browC', 'enf', 'enfC', 'risco', 'pint', 'pintC', 'colar', 'perna'];
const QUADRO = { body: [2.12, 0.96, 1.5, 6.4], acao: [2.15, 0.98, 1.5, 6.4], head: [0.52, 1.635, 0.5, 2.1], crest: [0.68, 1.33, 0.66, 2.3], arms: [1, 1.2, 1.35, 3.4], pulso: [0.5, 1.04, 0.5, 2], legs: [1.02, 0.5, 0.9, 3.4], meiao: [0.62, 0.27, 0.62, 2.8], neck: [0.52, 1.44, 0.6, 2.2], boots: [0.66, 0.24, 0.9, 3], ball: [0.4, 0.85, 0.4, 1.7], keeper: [2.2, 1.02, 1.7, 6.4] };
const CALMO = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const DURA = { protesto: 5.5, silencio: 5, medita: 4.5, nana: 4, samba: 4, mortal: 2.3, giro: 3, peixinho: 3, continencia: 4.2, coracao: 4, orelha: 4.5, robo: 4.8, passinho: 4.5, lua: 4.2, flexao: 5, estrelinha: 3.4, frio: 4, soco: 3.4, cruzados: 4, aberto: 4, gorila: 4, trava: 4.2, foto: 4.5, biquinho: 6.6, muque: 4.2, calma: 5.8, tempora: 4 }, PERTO = { protesto: 1, silencio: 1, biquinho: 1, tempora: 1, trava: 1, foto: 1, orelha: 1, coracao: 1, continencia: 1 };
export class Game {
  constructor(canvas, ui) {
    this.canvas = canvas; this.ui = ui; this.ses = null; this.phase = 'menu'; this.t = 0; this.clock = 0; this.scale = 1; this.paused = false; this.shot = 'colocado'; this.contact = { x: 0, y: 0 }; this.spinY = 0;
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false /* a suavização é feita no alvo do composer; aqui seria paga duas vezes */, powerPreference: jaCaiu() ? 'default' : 'high-performance' })); this.vigia(); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 1500); this.cs = { p: V(3, 1.6, 15), l: V(0, 1, 8), f: 34 }; this.ct = { p: V(3, 1.6, 15), l: V(0, 1, 8), f: 34, k: 4 }; this.shake = 0; this.impZera();
    placa.r = r; sombraLeve(r); this.world = new World(this.scene, r); this.fx = new FX(this.scene);
    this.keeper = new Keeper(); this.bp = { x: 0, y: R, z: 11 }; this.ball = makeBall(this.bp); this.bq = new THREE.Quaternion(); this.men = []; this.wall = [];
    this.bm = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40), new THREE.MeshStandardMaterial({ roughness: 0.34, envMapIntensity: 0.75 })); this.bm.castShadow = true; this.scene.add(this.bm);
    this.tier = this.pickTier(); this.fps = { n: 0, t: 0 }; this.pr = 1; this.envKey = ''; this.gfx();
    this.dress(); this.applyEnv(); this.resize(); this.input(); addEventListener('resize', () => this.resize()); new ResizeObserver(() => { if (this.canvas.clientWidth !== this.w || this.canvas.clientHeight !== this.h) this.resize(); }).observe(this.canvas);
  }
  // ───── qualidade gráfica ─────
  // compila de uma vez o que ainda está escondido (mira, rastro, papel picado…), senão cada estreia trava um quadro no meio do jogo
  aquece() { if (!this.comp) return; this.r.setRenderTarget(this.comp.renderTarget1); this.r.compile(this.scene, this.cam); this.r.setRenderTarget(null); }
  // as fotos do vestiário e da carta vão direto para a tela, com outros programas: prepara quando o menu está parado
  aquece2() { if (this.phase !== 'menu' || !document.getElementById('panel').hidden) return; const sc = this.scene, n = sc.fog; sc.fog = null; this.r.setRenderTarget(null); this.r.compile(this.me.group, this.cam, sc); sc.fog = n; (this.ui.mini ||= new Mini(this)).aquece(); }
  pickTier() { const q = store.s.set.quality; if (q !== 'auto') return q; const touch = matchMedia('(pointer:coarse)').matches; return this.teto3d(touch ? 'med' : (navigator.hardwareConcurrency || 4) >= 6 ? 'high' : 'med'); }
  gfx() { const q = (this.q = this.receita()); this.world.setBlades(q.blades); this.world.setShadow(q.shadow); this.pr = 1; this.envKey = ''; }
  setTier(t) { this.tier = t; const d = { low: 0.4, med: 0.75, high: 1 }[t] ?? 1; if (d !== this.detail) { this.detail = d; setDetail(d); this.eu?.h.dress(this.myLook(this.hosp || undefined), this.myKit(this.hosp || undefined)); } this.gfx(); this.applyEnv(); this.resize(); }
  // A tela continua do mesmo tamanho; muda o tamanho da imagem em que a cena é desenhada, e o acabamento amplia.
  // Já foi "usar só um pedaço da imagem cheia", para não criar outra: no iPhone isso não rendia nada, porque a memória do quadro inteiro (quatro amostras por ponto) continuava indo e voltando.
  // Criar outra custa um tropeço de alguns milésimos, só na troca. No último degrau a borda usa duas amostras em vez de quatro
  nitidez(k = this.pr) { if (this.q.fixa) k = this.q.fixa; this.pr = k; const e = this.grava ? 1 : k, c = this.comp, pr = this.r.getPixelRatio() * e, s = e > 0.68 || this.q.bordaFixa || this.q.fixa ? this.q.borda : Math.min(2, this.q.borda); if (c) { if (this.bloom) this.bloom.enabled = this.q.luz ?? true; if (c.renderTarget1.samples !== s) for (const t of [c.renderTarget1, c.renderTarget2]) { t.samples = s; t.dispose(); } const W = Math.round(this.w * pr), H = Math.round(this.h * pr); c._pixelRatio = 1; if (c._width !== W || c._height !== H) c.setSize(W, H); this.cena.escala = e; } this.fx.pts.material.uniforms.h.value = this.h * this.r.getPixelRatio() * e; this.world.pontos(e); }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, base = Math.min(devicePixelRatio || 1, this.q.pr), pr = this.grava ? this.grava.nitidez(w, h, base) : base; this.w = w; this.h = h; this.pintou = 0; this.jan = null; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.cam.aspect = w / h;
    // muda só o tamanho enquanto a qualidade é a mesma: montar os passes de novo recompila os shaders e trava o quadro
    if (!this.comp || this.compT !== this.tier + !!this.q.bloom) {
      this.compT = this.tier + !!this.q.bloom; for (const p of this.comp?.passes || []) p.dispose?.(); this.comp?.dispose(); this.bloom = null; const alto = this.tier === 'high';
      const c = (this.comp = new EffectComposer(this.r, new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: this.q.borda, resolveDepthBuffer: false }))); c._pixelRatio = 1; c._width = 0; c.addPass((this.cena = new Cena(this.scene, this.cam)));
      if (this.q.bloom) { const b = (this.bloom = new Brilho(new THREE.Vector2(w / 2, h / 2), 0.25, alto ? 0.5 : 0.35, 0.95)); const f = b.setSize; b.setSize = () => { const q = this.r.getPixelRatio() / 2; f.call(b, Math.round(this.w * q), Math.round(this.h * q)); }; c.addPass(b.liga(this.cena)); }   // o brilho é um borrão: calculado num quarto do tamanho da tela (e não da cena, senão ele cresceria quando a nitidez cai), dá na mesma
      c.addPass(new Acabamento(this.cena, this.bloom)); this.setBloom();
    }
    this.nitidez(); if (this.phase === 'aim') this.aimCam(true); this.ui.resized?.();
  }
  setBloom() { if (this.bloom) { this.bloom.strength = this.world.night ? 0.34 : 0.12; this.bloom.threshold = this.world.night ? 0.9 : 1.05; } }
  // ───── ambiente e elenco ─────
  env() { const e = store.s.equip, o = this.ses?.env || {}; return { stadium: o.stadium || e.stadium, time: o.time || e.time, weather: o.weather || e.weather, grass: e.grass, rede: e.rede }; }
  applyEnv() {
    const e = this.env(), q = this.time(), T = this.ses?.fora ? this.ses.team : q, k = [e.stadium, JSON.stringify([T.a, T.b, T.c, T.esc]), this.tier, this.q.crowd].join(), s = [e.time, e.weather, k].join();
    if (k !== this.envKey) { this.world.build(e.stadium, this.q, { a: T.a, b: T.b, c: T.c, esc: { ...T.esc, est: 0 } }); this.envKey = k; this.skyKey = ''; }
    if (s !== this.skyKey) { this.world.setSky(e.time, e.weather); this.skyKey = s; this.r.toneMappingExposure = this.world.exposure; this.setBloom(); }
    this.world.placa(T.name ? { nome: T.name, a: T.a, b: lum(T.a) > 0.55 ? '#14182b' : '#ffffff', crest: { ...T.esc, est: 0 } } : null); this.world.setGrass(e.grass); this.world.setRede(e.rede, q.a, q.b); this.telao();
  }
  // o time de quem joga, real ou montado no vestiário; cada título vira uma estrela no escudo
  // na Copa e nos lances, a sessão manda no time: a pessoa joga por outra camisa sem trocar o clube dela
  // carreira: que time visto e em que posição jogo, tanto nas telas dela (`casa`) quanto em campo
  get vida() { return this.ses ? (this.ses.kind === 'carr' ? this.ses : null) : this.casa || null; }
  vestir(v) { if (JSON.stringify(v || null) === JSON.stringify(this.casa || null)) return; this.casa = v; if (this.me && !this.ses) this.dress(); }
  time(e = store.s.equip) { const eu = e === store.s.equip; if (eu && !this.ses && this.casa) return this.casa.eu; return (eu && this.ses?.eu?.esc && this.ses.eu) || meuTime(e, eu ? store.s.st.cups + (store.s.temp?.tit || 0) + (store.s.copa?.tit || 0) : 0); }
  // pé que bate: num lance especial é o do lance, sem mexer no ajuste da pessoa
  get pe() { return this.ses?.pe || store.s.equip.foot; }
  // num lance especial, quem bate tem a cara, a camisa e a chuteira do craque da época
  get craque() { return this.ses?.craque; }
  myLook(e = store.s.equip) { if (e === store.s.equip && this.craque) return this.craque.eu; return { skinC: SKINS[e.skin], hair: e.hair, hairC: e.hairC, beard: e.beard, acc: e.acc, accC: e.accC, extra: e.extra, face: e.face, traco: e.traco, nose: e.nose, mouth: e.mouth, brow: e.brow, eye: e.eye, ear: e.ear, build: e.build, size: SHOP.size.find((x) => x.id === e.size)?.k, tat: e.tat, tatE: e.tatE, armC: e.armC, ...Object.fromEntries(DETALHES.map((k) => [k, e[k]])), time: this.duasCores(e) }; }
  duasCores(e) { const t = this.time(e); return [t.a, t.b]; }
  meuEscudo() { return this.time().esc; }
  myKit(e = store.s.equip) { const q = e === store.s.equip && this.craque, t = (e === store.s.equip && this.meuRes) || this.time(e), b0 = SHOP.boots.find((x) => x.id === e.boots), b = b0?.livre ? { a: e.bootA, b: e.bootB } : b0; if (q) return { ...this.vesteCraque(t), collar: 'redonda', slv: 'curta', boots: chuteira(q), number: this.ses.num, name: this.ses.camisa }; return { collar: e.collar, slv: e.slv, slvP: t.slvP, lace: e.lace, crest: t.esc, pat: t.pat, a: t.a, b: t.b, c: t.c, shorts: t.shorts, socks: t.socks, sockB: t.sockB, meia: this.meuMeiao(e, t), boots: b, number: (e === store.s.equip && this.ses?.num) || e.number, name: e.name }; }
  // cor vazia é a do time; a da marca, sem escolha, é a que aparece sobre o meião
  meuMeiao(e, t = this.time(e)) { const a = e.meiaA || t.socks, b = e.meiaB || (t.sockB && t.sockB !== a ? t.sockB : mix(a, lum(a) > 0.5 ? '#000000' : '#ffffff', 0.6)); return { h: e.meiaH, p: e.meia, m: e.marca, a, b, c: e.marcaC || (lum(a) > 0.5 ? '#14182b' : '#ffffff') }; }
  vesteCraque(t) { const { slvP, esc, pat, a, b, c, shorts, socks, sockB } = { ...t, ...this.ses?.lance?.cores }; return { slvP, crest: esc, pat, a, b, c, shorts, socks, sockB }; }
  // muda quando muda a camisa ou quem veste
  get trajeAtual() { return JSON.stringify([this.myKit(), this.ses?.lance?.id, this.vida?.q, this.ses?.dh?.id]); }
  dress() { // aplica a personalização ao batedor, à bola e ao meu goleiro
    const e = store.s.equip, v = this.hosp || e; this.trajeK = this.hosp ? '' : this.trajeAtual; if (!this.me) { this.me = this.eu = new Kicker(this.myLook(v), this.myKit(v)); this.scene.add(this.me.group); } else this.eu.h.dress(this.myLook(v), this.myKit(v));
    const q = this.craque; this.eu.stance = q ? q.stance || 'cintura' : e.stance; this.eu.corrida = q ? q.corrida || 'normal' : e.corrida; this.dressBall(); { const r = SHOP.trail.find((t) => t.id === e.trail); this.fx.setTrail(r?.c || null, r?.brilha, r?.cauda); }
    this.myK?.h.dispose(); const k = keeperById(e.keeper), gl = SHOP.gloves.find((g) => g.id === e.gloves), eu = this.vida?.q === 'g', dh = this.ses?.dh, cq = dh && CRAQUES[dh.id];   // goleiro na carreira: o meu rosto, com o escudo do clube
    this.myK = cq ? new KeeperRig({ ...cq.gol }, { ...cq.kit, crest: this.time().esc, number: 1, name: dh.quem.split(' ').pop(), gloves: gl, boots: { a: '#18181b', b: '#ffffff' } }) : eu ? new KeeperRig(this.myLook(e), { ...k.kit, crest: this.time().esc, pat: e.gkPat, a: e.gkA, b: e.gkB, number: 1, name: e.name, gloves: gl, boots: this.myKit(e).boots }) : new KeeperRig({ ...k.look, skinC: SKINS[k.look.skin], accC: k.look.accC || e.gkB, extra: 'none' }, { ...k.kit, pat: e.gkPat, a: e.gkA, b: e.gkB, number: 1, name: '', gloves: gl, boots: { a: '#18181b', b: '#ffffff' } }); this.scene.add(this.myK.group); this.show();
  }
  // foto de rosto do meu batedor ou do meu goleiro sobre uma cor lisa, para a carta da evolução
  retrato(q, cor) {
    const k = q === 'b' ? this.eu : this.myK, chave = [q, cor, this.w, this.h, JSON.stringify(store.s.equip), this.trajeAtual].join(); this.fotos ||= {}; if (this.fotos[q]?.[0] === chave) return this.fotos[q][1];
    const sc = this.scene, g = k.group, vis = sc.children.map((o) => [o, o.visible]), fundo = sc.background, nevoa = sc.fog, giro = g.rotation.clone(), lado = Math.min(this.w, this.h), cam = new THREE.PerspectiveCamera(2 * Math.atan(Math.tan(0.19) * this.h / lado) * 180 / Math.PI, this.w / this.h, 0.05, 40), T = 300, c = document.createElement('canvas'); c.width = c.height = T;
    for (const o of sc.children) if (!o.isLight) o.visible = o === g; sc.background = new THREE.Color(cor); sc.fog = null; g.rotation.set(0, 0, 0); k.h.set({ hy: 0.95, armL: [0.05, 0, 0.28], armR: [0.05, 0, -0.28], foreL: [-0.35, 0, 0], foreR: [-0.35, 0, 0] }); g.updateMatrixWorld(true);
    const h = k.h.bones.head.matrixWorld.elements; cam.position.set(h[12] + 0.5, h[13] + 0.08, h[14] + 1.75); cam.lookAt(h[12], h[13] - 0.05, h[14]); cam.updateMatrixWorld(); this.r.render(sc, cam);
    const d = this.r.domElement, l = Math.min(d.width, d.height); c.getContext('2d').drawImage(d, (d.width - l) / 2, (d.height - l) / 2, l, l, 0, 0, T, T);
    for (const [o, v] of vis) o.visible = v; sc.background = fundo; sc.fog = nevoa; g.rotation.copy(giro); this.pintou = 0; this.render(0); const u = c.toDataURL('image/jpeg', 0.9); this.fotos[q] = [chave, u]; return u;
  }
  // o craque do amigo aparece no lugar do meu enquanto o convite está aberto
  visita(e) { this.hosp = e; if (this.eu) this.dress(); this.spinY = 0; if (e) this.menu('body'); }
  dressBall() { const e = store.s.equip, m = this.bm.material; m.map?.dispose(); m.map = toTex(ballCanvas(e.ball)); const neon = e.ball === 'neon' || e.ball === 'magma'; m.emissiveMap = neon ? m.map : null; m.emissive.set(neon ? '#ffffff' : '#000000'); m.emissiveIntensity = e.ball === 'magma' ? 0.9 : neon ? 1.6 : 0; m.metalness = e.ball === 'ouro' ? 0.75 : e.ball === 'diamante' ? 0.3 : 0; m.roughness = e.ball === 'ouro' ? 0.22 : e.ball === 'diamante' ? 0.06 : e.ball === 'capotao' ? 0.75 : 0.34; m.needsUpdate = true; }
  setOppKeeper(id) { if (this.okId === id) return; this.okId = id; this.opK?.h.dispose(); const lc = id.startsWith('l:') && lancePor(id.slice(2)), q = lc && CRAQUES[lc.id], k0 = goleiroPor(lc ? lc.k : id), k = q?.gol ? { look: { ...q.gol, accC: q.gol.accC }, kit: { ...k0.kit, ...q.kit } } : k0, e = this.rivais?.[id];
    // desafio de amigo: quem está no gol é o craque de quem desafiou, com a roupa de goleiro dele
    this.opK = e ? new KeeperRig({ ...this.myLook(e), far: true }, { ...k.kit, crest: this.time(e).esc, pat: e.gkPat, a: e.gkA, b: e.gkB, number: e.number, name: e.name, gloves: SHOP.gloves.find((g) => g.id === e.gloves), boots: this.myKit(e).boots }) : false; if (!e) this.opK = new KeeperRig({ ...k.look, skinC: k.look.skinC || SKINS[k.look.skin], accC: k.look.accC || k.kit.b, extra: 'none', far: true }, { ...k.kit, number: 1, name: '', gloves: { a: '#f2f2ee', b: k.kit.b }, boots: { a: '#18181b', b: '#ffffff' } }); this.scene.add(this.opK.group); }
  randLook(r) { const h = ['short', 'buzz', 'afro', 'none', 'short', 'dreads', 'mohawk', 'bun', 'degrade', 'cachosD', 'topete', 'trancas']; return { skinC: SKINS[(r() * 6) | 0], hair: h[(r() * h.length) | 0], hairC: r() < 0.85 ? '#17100d' : '#b07a3a', beard: ['none', 'none', 'goatee', 'full'][(r() * 4) | 0], acc: 'none', extra: 'none', lod: 1, face: ['oval', 'quad', 'redondo', 'comprido', 'triangulo'][(r() * 5) | 0], nose: ['medio', 'fino', 'largo', 'largo', 'adunco'][(r() * 5) | 0], mouth: ['medio', 'cheio'][(r() * 2) | 0], build: ['magro', 'medio', 'medio', 'forte', 'robusto'][(r() * 5) | 0] }; }
  teamKit(t, n) { if (t.esc) return { crest: t.esc, pat: t.pat, slvP: t.slvP, a: t.a, b: t.b, c: t.c, shorts: t.shorts, socks: t.socks, sockB: t.sockB, boots: { a: '#18181b', b: '#ffffff' }, number: n, name: '' }; return { crest: { forma: ['classico', 'suico', 'redondo', 'losango', 'flamula', 'hexagono'][t.lv + (t.k === 'iara' || t.k === 'polvo' ? 2 : 0)], div: 'topo', simb: 'sigla', A: t.b, B: t.a, S: lum(t.b) > 0.5 ? '#14182b' : '#ffffff', sig: t.s }, pat: t.pat, a: t.a, b: t.b, shorts: t.b, socks: t.a, sockB: t.b, boots: { a: '#18181b', b: '#ffffff' }, number: n, name: '' }; }
  // de visitante contra camisa parecida, quem troca é o clube real da pessoa; o uniforme montado no vestiário nunca sai de cena
  trocaMeu(t, fora) { const eu = this.time(), r = t && fora && clubePor(eu.id) && parecem(eu, t) ? reserva(eu, t) : null; this.meuRes = r; if (this.trajeK !== this.trajeAtual) this.dress(); }
  setTeam(t) {
    const eu = { ...(this.meuRes || this.time()), ...this.ses?.lance?.cores }, v = t.esc && parecem(t, eu) ? reserva(t, eu) : t, rv = ['vivo', 'dois'].includes(this.ses?.kind) && this.ses.rival, k = [t.id, t.name, v.pat, v.a, v.b, this.ses?.dh?.id, rv && JSON.stringify(rv)].join(), dh = this.ses?.dh; if (this.teamK === k) return; this.teamK = k; this.team = t; this.traje = v; this.opp?.h.dispose(); this.opp = dh ? new Kicker(CRAQUES[dh.id].bate, { ...this.teamKit(v, dh.num), name: dh.bate, collar: 'redonda', slv: 'curta' }) : rv ? new Kicker(this.myLook(rv), this.myKit(rv)) : new Kicker(this.randLook(mulberry(t.name.length * 97)), this.teamKit(v, 9)); if (rv) { this.opp.stance = rv.stance; this.opp.corrida = rv.corrida; } this.scene.add(this.opp.group); this.clearMen();
  }
  clearMen() { this.men.forEach((m) => m.h.dispose()); this.men = []; }
  setWall(list, meus = this.soGol) {
    this.wall = list; const t = this.traje || TEAMS[0], dono = meus ? JSON.stringify(this.myKit()) : t.name + t.pat + t.a; if (this.donoB !== dono) { this.donoB = dono; this.clearMen(); } while (this.men.length < list.length) { const i = this.men.length, m = new WallMan(this.randLook(mulberry(i * 131 + t.name.length * 17)), meus ? { ...this.myKit(), number: [4, 5, 8, 3, 6, 7, 2][i % 7], name: '' } : this.teamKit(t, [4, 5, 8, 3, 6, 7, 2][i % 7])); this.scene.add(m.group); this.men.push(m); }
    this.men.forEach((m, i) => { m.group.visible = i < list.length; }); for (const m of list) { m.yaw = Math.atan2(this.bp.x - m.x, this.bp.z - m.z); m.y = 0; }
  }
  // Carnaval: a barreira samba enquanto a pessoa mira e para no chute, então vale o que está na tela
  samba() { const S = this.ses?.ch?.samba, W = this.wall; if (!S || W.length < 2) return; const a = W[0], z = W[W.length - 1], l = Math.hypot(z.x - a.x, z.z - a.z) || 1, d = Math.sin(this.clock * Math.PI * 2 / S.per) * S.amp; for (const m of W) { m.x0 ??= m.x; m.z0 ??= m.z; m.x = m.x0 + (z.x - a.x) / l * d; m.z = m.z0 + (z.z - a.z) / l * d; m.ginga = this.clock * Math.PI * 4 / S.per; } }
  show() { // quem aparece em cada fase
    const rd = this.phase === 'replay' && !!this.rep?.def, d = rd || this.phase.startsWith('def'), menu = this.phase === 'menu', s = this.ses; const cf = menu && this.menuCam === 'cfg'; const gol = this.soGol; if (this.me) this.me.group.visible = !d && !gol; if (this.opp) this.opp.group.visible = d && !!s;
    if (this.myK) this.myK.group.visible = d || gol || (menu && this.menuCam === 'keeper'); if (this.opK) this.opK.group.visible = cf ? !!this.cfgv && comGoleiro(this.cfgv) : !d && !menu && !!s && s.keeperOn !== false; this.world.backBoard.visible = !d || rd; if (this.world.pano) this.world.pano.visible = !(d && !rd && this.w < this.h && this.defLado() > 1);   /* com a câmera nesse lado, o bandeirão ficaria na frente dela */ this.bm.visible = true; this.men.forEach((m, i) => { m.group.visible = (cf || !menu) && i < this.wall.length; }); this.jgMostra(menu);
  }
  // modos em que a pessoa só defende
  get soGol() { return ['gol', 'defesa'].includes(this.ses?.kind); }
  // modos de três vidas em que o recorde é a conta de acertos
  get vidas3() { return ['trave', 'gol', 'jogada'].includes(this.ses?.kind); }
  telao() { const s = this.ses; if (s?.kind === 'dois') { const c = (l) => l.filter(Boolean).length, [a, b] = s.vez ? [s.so.op, s.so.me] : [s.so.me, s.so.op]; return this.world.board({ l: s.t1.s, r: s.t2.s, sl: c(a), sr: c(b) }); } const m = ((s?.so || s?.cr) && this.time().s) || store.s.equip.name.slice(0, 3).toUpperCase() || 'EU'; if (s?.cr) this.world.board({ l: m, r: s.team.s, sl: s.cr.a, sr: s.cr.b }); else if (s?.tr) this.world.board({ big: 'TREINO' }); else if (s?.dh) this.world.board({ l: this.time().s, r: s.team.s, big: s.team.s + ' x ' + this.time().s }); else if (s?.so) this.world.board({ l: m, r: s.team.s, sl: s.so.me.filter(Boolean).length, sr: s.so.op.filter(Boolean).length }); else if (s?.am?.d) this.world.board({ l: m, r: s.am.d.nome.slice(0, 3).toUpperCase(), sl: s.goals, sr: gols(s.am.d.lances) }); else if (s) this.world.board(s.kind === 'sobre' ? { l: 'RODADA', r: 'RECORDE', sl: s.stage, sr: Math.max(s.stage - 1, this.recorde()) } : { l: s.trave ? 'TRAVE' : s.kind === 'gol' ? 'DEFESAS' : 'GOLS', r: s.kind === 'serie' ? 'FASE' : this.vidas3 ? 'RECORDE' : 'CHUTES', sl: s.goals, sr: s.kind === 'serie' ? s.stage : this.vidas3 ? Math.max(s.goals, this.recorde()) : s.kicks }); else this.world.board({ big: 'NA GAVETA' }); }

  // ───── sessões ─────
  start(cfg) {
    if (!store.s.set.mute) voz.baixa();
    this.festaFim();
    this.ses = { goals: 0, kicks: 0, points: 0, coins: 0, xp0: store.s.xp, best: null, keeperOn: true, level: 1, log: [], ...cfg }; const s = this.ses; s.pr0 = retrato(); this.paused = false; this.spinY = 0; sfx.drums = true;
    if (s.kind === 'pen') { s.team = s.team || TEAMS[0]; s.keeper = s.keeper || s.team.k; s.so = s.so || { me: [], op: [] }; }
    if (s.kind === 'serie') { s.lives = 3; s.stage = 1; } if (s.kind === 'vivo') this.vvComeca(s); if (s.kind === 'dois') this.dsComeca(s);
    if (s.kind === 'amigo') { const a = s.am, m = a.d && amigo.meio(a.d.codigo); s.keeper = goleiroDe(a.nivel); s.level = a.nivel; s.env = { weather: 'limpo' }; s.eu = m ? m.lances : ''; s.points = m ? m.pts : 0; s.kicks = s.eu.length; s.goals = gols(s.eu); s.trave = a.modo === 'trave'; s.keeperOn = !s.trave; s.spots = s.trave ? pontos(a.semente) : faltas(a.semente); s.rival = doAmigo(a.d?.visual); if (s.rival) { s.gk = '@' + a.d.codigo; this.rivais = { [s.gk]: s.rival }; s.team = this.time(s.rival); } }   // clima igual para os dois lados
    if (s.kind === 'trave') { s.trave = true; s.keeperOn = false; s.lives = VIDAS; s.stage = 1; }
    if (s.kind === 'gol') { s.keeperOn = false; s.lives = VIDAS_G; s.stage = 1; s.team = TEAMS[(Math.random() * TEAMS.length) | 0]; s.time = TEAMS.indexOf(s.team); s.cob = null; }
    if (s.kind === 'jogada') { s.lives = VIDAS_J; s.stage = 1; s.team = TEAMS[(Math.random() * TEAMS.length) | 0]; }
    if (s.kind === 'dia') { const c = s.dd, m = c.ct ? copaTurma.meio({ id: c.ct.id, fase: c.ct.fase }) : dia.meio(c.d); s.keeper = c.keeper; s.level = c.nivel; s.env = c.env; s.team = c.team; s.eu = m ? m.l : ''; s.points = m ? m.p : 0; s.kicks = s.eu.length; s.goals = gols(s.eu); }
    if (s.kind === 'carr') { s.tempo = 0; s.level = 1; if (s.tr) s.tr = { n: 0, ok: 0, l: '' }; }
    if (s.kind === 'desafio') { const c = s.ch; s.level = Math.max(0, c.lv); s.keeperOn = c.lv >= 0; s.keeper = c.k || 'tiao'; s.env = c.env; s.left = c.tries; s.got = 0; s.windV = c.wind || 0; s.tempo = c.tempo; s.tipos = []; }
    if (s.kind === 'sobre') { s.lives = VIDAS_S; s.stage = 1; s.van = {}; s.tipos = []; s.ch = null; }
    this.fx.clearTargets();
    sfx.hino = hinoDe(this.time()); this.trocaMeu(s.team, s.fora); this.setTeam(s.team || TEAMS[s.kind === 'desafio' ? CHALLENGES.indexOf(s.ch) % 6 : 2]); this.applyEnv(); if (s.lance) this.ui.lcChute(s.lance); this.setup(); this.aquece(); sfx.whistle(1); if (s.aula != null) this.ui.aulaCartao(this);
  }
  quit() { this.abFim(); if (this.aoVivo) this.vvSai(); if (this.ses?.kind === 'dois') this.hosp = null; this.jgLimpa(); this.festaFim(); this.ses = null; this.impZera(); this.trocaMeu(null); this.phase = 'menu'; this.paused = false; this.scale = 1; sfx.drums = sfx.tenso = false; this.world.animo = 0.08; this.ui.narra(''); this.fx.hideAim(); this.fx.setLock(null); this.fx.clearTargets(); this.fx.clear(); this.lock = null; this.g = null; this.rep = null; this.warnOff(); this.bal = null; this.fx.setBar(false); this.setWall([]); this.applyEnv(); this.show(); this.menu('home'); }
  restart() { const s = this.ses; if (!s) return; if (s.kind === 'dois') { this.rep = null; return this.start({ kind: 'dois', J: s.J, comeca: 1 - s.comeca }); } if (s.lance) { this.rep = null; return this.start(sessaoLance(s.lance)); } if (s.dh) { this.rep = null; return this.start(sessaoDefesa(s.dh)); } if (s.tr) { this.rep = null; return this.start(sessaoTreino()); } if (s.cr) { this.rep = null; return this.start(sessaoJogo()); } const { kind, team, keeper, level, ch, cfg, targets, windV, keeperOn, cup, env, edicao } = s; this.rep = null; this.fx.clearTargets(); this.start({ kind, team, keeper, level, ch: kind === 'sobre' ? null : ch, cfg, targets, windV, keeperOn, cup, env, edicao }); }
  // Prepara a próxima cobrança
  setup() { this.replayed = false; this.rep = null;
    this.impZera();
    const s = this.ses; if (!s) return; let ball = PEN, wall = []; if (this.jg) this.jgLimpa();
    if (s.kind === 'carr') { if (s.tr) s.lan = this.crTreino(); if (!s.lan) return this.crEntre(); if (s.q === 'g') return this.setupDef(); const z = s.lan.z; ball = z.ball; wall = z.wall; s.jump = s.lan.tipo === 'falta' ? 'pula' : 'parada'; s.nivel = s.lan.gk; s.level = Math.round(s.nivel); s.tempo = PRESSA[s.lan.tipo] || 0; }
    if (this.soGol || (s.kind === 'pen' && s.so.me.length > s.so.op.length) || (s.kind === 'vivo' && !this.vvMinha()) || s.tiro) return this.setupDef();
    if (s.falta) { ball = this.pontoLig(s.so.me.length); wall = autoWall(ball, ball.n, 9.15); s.jump = 'pula'; s.cob = null; }
    if (s.kind === 'serie') {
      const n = s.stage; if (!s.pos || s.pos.n !== n) { const d = Math.min(33, 17 + n * 0.95 + rand(-0.6, 0.6)), a = rand(-0.5, 0.5) * (1 - n * 0.015); s.pos = foraDaArea({ n, x: Math.sin(a) * d, z: Math.cos(a) * d }); s.level = clamp(Math.floor((n - 1) / 3), 0, 3); s.keeper = KEEPERS[(n * 7 + 1) % KEEPERS.length].id; s.windV = n >= 5 ? rand(-1, 1) * Math.min(9, n * 0.9) : 0; s.wn = clamp(2 + Math.floor(n / 2), 2, 6); s.jump = n > 2 ? 'sorteio' : 'parada'; }
      ball = s.pos; wall = autoWall(ball, s.wn, 9.15);
    }
    if (s.kind === 'amigo' && s.am.modo === 'falta') { ball = s.spots[s.eu.length]; wall = autoWall(ball, ball.n, 9.15); s.jump = 'pula'; }
    if (s.kind === 'trave') { if (s.pos?.n !== s.stage) s.pos = fase(s.stage); ball = s.pos; }
    if (s.kind === 'amigo' && s.trave) ball = s.spots[s.eu.length];
    if (s.kind === 'jogada') { if (s.jog?.n !== s.stage) s.jog = faseJog(s.stage, store.s.equip.foot); ball = s.jog.ball; wall = s.jog.wall.map((m) => ({ ...m })); s.level = s.jog.nivel; s.keeper = KEEPERS[(s.stage * 5 + 2) % KEEPERS.length].id; s.jump = 'pula'; }
    this.bal = s.trave ? ball : null; this.fx.setBar(s.trave);
    if (s.lance) { ball = bolaDe(s.lance); wall = barreiraDe(s.lance); s.jump = s.lance.pula ? 'pula' : 'parada'; }
    if (s.kind === 'dia') { const c = s.dd.spots[s.eu.length]; ball = { x: c.x, z: c.z }; wall = c.n ? autoWall(ball, c.n, 9.15) : []; s.windV = c.w; s.jump = 'pula'; }
    if (s.kind === 'livre' || s.kind === 'treino') { const c = regraArea(s.cfg); ball = c.ball; wall = c.wall.map((m) => ({ ...m, delay: rand(0.04, 0.13) })); s.jump = c.jump; s.windV = c.wind; s.level = c.level; s.keeper = c.keeper; s.keeperOn = comGoleiro(c); s.targets = c.targets; }
    if (s.kind === 'sobre' && !s.ch) { s.ch = rodada(s.stage, s.fam); s.fam = s.ch.fam; s.got = 0; this.fx.clearTargets(); s.env = { time: s.stage < 11 ? 'dia' : s.stage < 21 ? 'poente' : 'noite', weather: 'limpo' }; this.applyEnv(); if (s.ch.tipo) this.ui.shot(s.ch.tipo, null, true); }
    if (s.ch) {
      const c = s.ch, v = s.van || {}, calma = v.calma > 0; ball = c.spots ? c.spots[s.got % c.spots.length] : c.ball; const n = Math.max(0, (c.wall || 0) - (v.barreira > 0 ? 2 : 0)); wall = n ? autoWall(ball, n) : []; s.jump = c.jump === false ? 'parada' : 'pula'; s.targets = c.targets || !!c.alvos;
      if (s.kind === 'sobre') { s.keeperOn = c.lv >= 0; s.level = Math.max(0, c.lv - (v.cansado > 0 ? 1 : 0)); s.keeper = c.k; s.tempo = c.tempo; } if (c.sobe) s.level = Math.min(3, c.lv + s.got);
      s.windV = calma ? 0 : c.rajada ? pick([-1, 1]) * rand(4, c.rajada) : c.wind || 0; this.bal = calma ? null : c.bal || null; this.fx.setBar(s.trave || c.barra);
    }
    this.fk = !(ball.x === 0 && ball.z === 11); this.bp = { x: ball.x, y: R, z: ball.z }; this.ball = makeBall(this.bp); this.bq.setFromEuler(new THREE.Euler(rand(0, 6), rand(0, 6), 0)); this.dist = Math.hypot(ball.x, ball.z);
    this.setWall(wall); s.willJump = s.jump === 'pula' || (s.jump === 'sorteio' && Math.random() < 0.7); this.setOppKeeper(s.gk || (s.keeper && chaveGol(s)) || 'tiao');
    this.keeper.setup(keeperById(s.keeper || 'tiao'), s.nivel ?? s.level); if (!comJeito(s)) this.keeper.jt = ''; this.keeper.manual = false; this.keeper.reset({ mode: this.fk ? 'fk' : 'pen', ball, wall, tendency: s.kind === 'amigo' || s.kind === 'dia' || s.lance ? [1, 1, 1] : store.s.tend, memo: s.memo || 0, espera: (s.esp = espera(s, store.s.history, this.fk)) }); if (s.lance) prepara(s.lance, this.keeper); this.me.reset(this.bp, this.pe, this.aimYaw());
    if (s.targets && (!this.fx.targets.length || this.fx.targets.some((t) => t.hit))) this.newTargets(); if (!s.targets) this.fx.clearTargets();
    const spot = ball.x + ',' + ball.z; if (this.spot !== spot) { this.spot = spot; this.view = null; } this.orb = null;   // a câmera escolhida vale enquanto a bola estiver no mesmo lugar
    this.lock = null; this.fx.setLock(null); this.fx.hideAim(); this.fx.clear(); this.jatos = []; this.world.focus(this.bp); this.go('aim'); this.festaId = null; if (s.kind === 'jogada') this.jgMonta(); this.mood = this.kmood = null; this.scale = 1; this.k = null; if (this.aoVivo) this.vvDespacha(); this.defTurn = false; if (this.aoVivo) this.vvZera(true); this.warnOff(); this.show(); const abre = s.lance && this.fresh; this.intro = abre ? 1.6 : 0; this.ui.hud(this); this.pressao = s.aula == null && momento(this).pressao; this.aimCam(true, this.fresh); if (abre) this.costas(); else if (this.pressao) this.chega(); this.telao(); this.clima();
  }
  pontoLig(i) { const t = liga(this.ses).t; return ponto(t.sem, t.r, i); }
  aimYaw() { return Math.atan2(-this.bp.x * 0.8, this.bp.z); }
  setupDef() {
    const s = this.ses, e = store.s.equip, L = s.lan, G = s.kind === 'gol' || !!s.falta || (!!L && L.tipo !== 'penalti'), H = s.dh; let q = PEN, wall = [];   // G: de falta, com a minha barreira
    if (H) { q = bolaD(H); wall = barreiraD(H); s.willJump = !!H.n; s.cob = { n: 1, ball: q, wall, pe: H.pe, D: ajudaDe(s.nv, H) }; }
    else if (s.falta) { s.cob = cobranca(s.lig.cob, null, this.pontoLig(s.so.op.length)); q = s.cob.ball; wall = s.cob.wall; s.willJump = true; }
    else if (L) { s.nivDef = L.def; s.cob = null; s.willJump = L.tipo === 'falta'; if (G) { s.cob = cobranca(L.cob, null, { ...L.z.ball, n: L.z.n, wall: L.z.wall }); q = s.cob.ball; wall = s.cob.wall; } }
    else if (G) { if (!s.cob || s.cob.n !== s.stage) s.cob = cobranca(s.stage, s.cob?.tipo); q = s.cob.ball; wall = s.cob.wall; s.willJump = true; this.setTeam(TEAMS[(s.time + Math.floor((s.stage - 1) / 5)) % TEAMS.length]); }
    this.fk = q !== PEN && !!wall.length; this.bp = { x: q.x, y: q.y || R, z: q.z }; this.dist = Math.hypot(q.x, q.z); this.ball = makeBall(this.bp); this.setWall(wall, G || !!H?.n); const K = this.keeper; K.setup(H ? { reflex: 80, reach: 88, pos: 80 } : s.kind === 'vivo' || s.kind === 'dois' ? { reflex: 70, reach: 70, pos: 70 } : keeperById(L ? 'tiao' : e.keeper), 1, evolucao.efeito('g', s));   // na carreira, quem conta é o atributo, e não o goleiro escolhido no vestiário
    if (s.demo) K.ev = { ...K.ev, err: 0 }; K.jt = ''; K.reset({ mode: 'pen', ball: PEN }); K.manual = true; if (G) K.home = clamp(q.x * 0.06, -0.8, 0.8); if (H?.casa) { K.home = H.casa; for (const p of [K.hip, K.hl, K.hr, K.fl, K.fr]) p.x += H.casa - K.x; K.x = H.casa; } this.opp.reset(this.bp, (this.opPe = G || H ? s.cob.pe : s.tiroPe || s.vv?.pe || 'R'), this.aimYaw()); this.opp.cab = null; this.voa = H && cruza(H); if (this.voa) { const l = Math.hypot(q.x * 0.7, q.z); this.opp.cab = { x: -q.x * 0.7 / l, z: -q.z / l, de: { x: H.de[0], z: H.de[1] } }; this.ball.p = { ...this.voa.em(0) }; }
    this.fx.hideAim(); this.fx.setLock(null); this.fx.clear(); this.fx.clearTargets(); this.world.focus(this.bp); this.mood = this.kmood = null; this.scale = 1; this.k = null; this.warnOff();
    if (s.kind === 'pen' && !store.s.set.defend && s.aula == null) { const goal = Math.random() < (s.falta ? 0.42 : 0.7) + s.level * 0.04 - (evoVale(s) ? (evolucao.geral('g') - 60) * 0.0045 : 0); s.so.op.push(goal); if (s.lig) liga(s).anota(s); this.go('sim'); this.simT = 1.1; this.show(); this.aimCam(true); this.ui.hud(this); this.ui.splash(goal ? 'Gol deles' : 'Perderam!', `${s.team.name} ${goal ? 'converteu' : 'desperdiçou'}`, goal ? 'bad' : 'good'); goal ? sfx.groan() : (sfx.cheer(0.7), this.world.excite(0.8)); this.telao(); return; }
    this.pre = null; this.defTurn = true; if (this.aoVivo) this.vvZera(); this.go('defAim'); this.show(); this.defCam(true); this.ui.hud(this); this.defWait = H ? (s.demo ? 1.6 : rand(1.7, 2.6)) : G ? rand(1.1, 2) : rand(1.1, 1.9); this.telao(); this.clima(); if (this.pressao && !this.aoVivo && !H) this.defWait += 0.7;
  }
  newTargets() { this.fx.clearTargets(); const A = this.ses.ch?.alvos; if (A) return this.fx.addTarget(...A[this.ses.got % A.length], this.ses.ch.cara); const P = [[-3.05, 1.95], [3.05, 1.95], [-3.05, 0.5], [3.05, 0.5], [0, 1.95], [-1.8, 1.3], [1.8, 1.3]], a = P.splice((Math.random() * 4) | 0, 1)[0]; this.fx.addTarget(...a, 0.42); const b = pick(P); this.fx.addTarget(...b, 0.36); }
  go(p) { if (p !== 'result' && p !== 'over') this.abFim(); this.phase = p; this.t = 0; this.entre = false; }
  // ───── carreira ─────
  crTreino() { const s = this.ses, x = carreira.exercicio(carreira.c, s.tr.n); return { tipo: x.tipo, z: x, gk: x.gk, cob: x.cob, def: x.def }; }
  // entre um lance e outro: o relógio anda sobre o estádio, de longe
  crEntre() {
    this.defTurn = false; this.bp = { x: 0, y: R, z: 11 }; this.dist = 11; this.ball = makeBall(this.bp); this.view = null; this.setWall([]); this.setOppKeeper(chaveGol(this.ses)); this.keeper.setup(keeperById(this.ses.keeper), 1); this.keeper.manual = false; this.keeper.reset({ mode: 'pen', ball: PEN }); this.me.reset(this.bp, this.pe, 0); this.lock = null; this.g = null; this.fx.setLock(null); this.fx.hideAim(); this.fx.clear(); this.warnOff(); this.mood = this.kmood = this.k = null; this.scale = 1; this.kt = null; this.spot = null;
    this.go('sim'); this.entre = true; this.show(); this.me.group.visible = this.bm.visible = false; const W = this.w > this.h; this.cut(V(W ? 9 : 4, W ? 7.5 : 10, W ? 34 : 40), V(0, 2.2, -4), W ? 42 : 58); this.world.focus({ x: 0, z: 13 }); this.telao(); this.ui.hud(this); this.ui.crAbre(this);
  }
  // chegou a minha vez
  crVez(e) { const s = this.ses, m = s.cr.m, z = cena(e.tipo, e.s); s.lan = { ...e, z, gk: m.gk[e.tipo], cob: m.def[e.tipo], def: m.def.penalti }; this.fresh = true; this.ui.wipe(() => this.setup()); }
  crFeito(r) { const s = this.ses; if (s.tr) { const ok = s.q === 'b' ? r === 'g' : r !== 'g'; s.tr.n++; s.tr.ok += ok; s.tr.l += +ok; } else carreira.resolve(s.cr, r); }
  crSai() { const s = this.ses; s.lan = null; s.tempo = 0; if (s.tr?.n > 2) s.over = 'fim'; }
  // em vez de chutar, tocar para o companheiro mais bem colocado
  crToca() { const s = this.ses; if (this.phase !== 'aim' || this.g || this.ui.busy || !PRESSA[s.lan?.tipo] || s.tr || s.q !== 'b') return; const ok = Math.random() < carreira.passe(s.cr.c, s.cr.m); sfx.kick(0.4); vibra.faz('toque'); this.crFeito(ok ? 'a' : 'p'); this.crSai(); this.go('sim'); this.simT = 1e9; this.ui.wipe(() => this.setup()); }

  // ───── câmera ─────
  cut(p, l, f, k = 4) { this.ct = { p, l, f, k }; this.cs = { p: p.clone(), l: l.clone(), f }; }
  move(p, l, f, k = 4) { this.ct = { p, l, f, k }; }
  // ───── câmera girada por quem joga ─────
  // Gira em volta da bola. O enquadramento se ajusta para a bola e o gol inteiro continuarem na tela: dá para chutar de qualquer ângulo permitido.
  viewPose(v = this.view) {
    const b = this.bp, d = this.dist, t = clamp((d - 11) / 12), back = lerp(6.3, 7.8, t), h = lerp(1.5, 2.75, t) - R, az = Math.atan2(b.x * 0.88, b.z) + v.yaw, el = clamp(Math.atan2(h, back) + v.pit, 0.035, 1.05), D0 = Math.hypot(h, back) * v.zoom, asp = this.w / this.h;
    const p = V(b.x + Math.sin(az) * Math.cos(el) * D0, Math.max(0.3, R + Math.sin(el) * D0), b.z + Math.cos(az) * Math.cos(el) * D0), yb = this.h < 480 ? 0.7 : asp < 0.8 ? 0.72 : 0.755, top = (this.ui.hudBottom() + 8) / this.h;
    const ang = (x, z) => { let a = Math.atan2(x - p.x, p.z - z) + az; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }, a = ang(-GOAL.hw - 0.1, 0), c = ang(GOAL.hw + 0.1, 0), g0 = Math.min(a, c), g1 = Math.max(a, c), bh = Math.hypot(p.x - b.x, p.z - b.z), T = Math.tan;
    const D = Math.hypot(p.x, p.z), f0 = clamp(Math.max(0.5, 2 * Math.atan(5.2 / D / asp)), 0.3, 1.3); let f = f0, y = 0, P = 0, ok = false;
    for (; f <= 1.36; f *= 1.012) {
      const H = T(f / 2) * asp, lo = Math.max(g1 - Math.atan(H * 0.93), -Math.atan(H * 0.55)), hi = Math.min(g0 + Math.atan(H * 0.93), Math.atan(H * 0.55)); y = clamp((g0 + g1) / 2 * 0.5, Math.min(lo, hi), Math.max(lo, hi)); P = Math.atan2(R - p.y, bh * Math.cos(y)) + Math.atan((yb * 2 - 1) * T(f / 2)); if (lo > hi) continue;
      ok = [-GOAL.hw, GOAL.hw].every((x) => { const q = ang(x, 0) - y, dh = Math.hypot(x - p.x, p.z) * Math.cos(q); return 0.5 - T(Math.atan2(GOAL.h + 0.1 - p.y, dh) - P) / (2 * T(f / 2)) >= top && [0, GOAL.h].every((Y) => Math.abs(dh * T(q)) < 0.97 * H * (dh * Math.cos(P) + (Y - p.y) * Math.sin(P))); }); if (ok) break;
    }
    const Y = az - y, k = Math.cos(P) * 10; return { p, l: V(p.x - Math.sin(Y) * k, p.y + Math.sin(P) * 10, p.z - Math.cos(Y) * k), f: f * 180 / Math.PI, ok };
  }
  // dy, dp em radianos; dz multiplica a distância. Se o gol não couber mais na tela, para no limite.
  turn(dy, dp, dz = 1, k = 14) {
    if (this.phase !== 'aim' || this.g || this.jgEscolhe) return; const o = { yaw: 0, pit: 0, zoom: 1, ...this.view }, tries = [[dy, dp, dz], [dy, 0, 1], [0, dp, 1], [0, 0, dz]];
    for (const [a, b, c] of tries) { const v = { yaw: clamp(o.yaw + a, -1.2, 1.2), pit: clamp(o.pit + b, -0.32, 0.8), zoom: clamp(o.zoom * c, 0.6, 1.6) }, q = this.viewPose(v); if (!q.ok) continue; const first = !this.view; this.view = v; this.aimP = q; this.move(q.p, q.l, q.f, k); this.seeKicker(); if (first) { store.s.tutC = 1; this.ui.camUI(); } return; }
  }
  resetView(quiet) { if (!this.view) return; this.view = null; this.me.group.visible = true; if (!quiet && this.phase === 'aim') this.aimCam(); this.ui.camUI(); }
  // o batedor sai da frente quando taparia a bola ou o gol
  hides() { const a = this.aimP.p, m = this.me.group.position, near = (x, z) => { const dx = x - a.x, dz = z - a.z, L = dx * dx + dz * dz, u = ((m.x - a.x) * dx + (m.z - a.z) * dz) / L; return u > -0.05 && u < 0.98 && Math.hypot(a.x + dx * u - m.x, a.z + dz * u - m.z) < 0.62; }; return Math.hypot(m.x - a.x, m.z - a.z) < 1.5 || near(this.bp.x, this.bp.z) || [-3.6, -1.8, 0, 1.8, 3.6].some((x) => near(x, 0)); }
  seeKicker() { this.me.group.visible = !(this.view && this.phase === 'aim' && this.hides()); }
  aimPose() {
    if (this.jgEscolhe) return this.jgPose();
    if (this.view) { const q = this.viewPose(); if (q.ok) return q; this.view = null; this.ui.camUI(); }
    const b = this.bp, d = this.dist, t = clamp((d - 11) / 12), aperto = this.pressao && !this.fk, back = lerp(6.3, 7.8, t) * (aperto ? 1.13 : 1), h = lerp(1.5, 2.75, t) * (aperto ? 0.74 : 1), ax = b.x * 0.12, dx = b.x - ax, l = Math.hypot(dx, b.z), ux = dx / l, uz = b.z / l, asp = this.w / this.h;
    let f; const D = l + back, wide = 2 * Math.atan(lerp(4.7, 5.6, t) / D), f0 = clamp(Math.max(lerp(30, 29, t) * Math.PI / 180, 2 * Math.atan(Math.tan(wide / 2) / asp)), 0.3, 1.25), yb = this.h < 480 ? 0.7 : asp < 0.8 ? 0.72 : 0.755;
    // lance especial: a curva inteira do original cabe na tela
    const lado = this.ses?.lance ? Math.max(...guia(this.ses.lance).pts.map((q) => { const x = q.x - b.x - ux * back, z = q.z - b.z - uz * back; return Math.abs(x * uz - z * ux) / Math.max(1, -(x * ux + z * uz)); })) : 0;
    // com o celular em pé, abre a câmera até o travessão aparecer abaixo do placar
    const top = asp < 1 ? (this.ui.hudBottom() + 8) / this.h : 0; let ang; for (f = Math.max(f0, aperto && asp < 0.8 ? 1.2 : 0, Math.min(1.2, 2 * Math.atan(lado * 1.1 / asp))); ; f *= 1.03) { ang = -Math.atan((h - R) / back) + Math.atan((yb * 2 - 1) * Math.tan(f / 2)); if (f > 1.2 || 0.5 - Math.tan(Math.atan((GOAL.h + 0.1 - h) / D) - ang) / (2 * Math.tan(f / 2)) >= top) break; }
    const p = V(b.x + ux * back, h, b.z + uz * back); return { p, l: V(p.x - ux * 10, h + Math.tan(ang) * 10, p.z - uz * 10), f: f * 180 / Math.PI };
  }
  // Ajusta direção e abertura da câmera para o gol inteiro (e a bola) caberem na tela, em qualquer formato
  fit(p, l, f, ball) {
    const asp = this.w / this.h, dir = l.clone().sub(p).normalize(), yaw0 = Math.atan2(dir.x, -dir.z), pit0 = Math.asin(dir.y); let y0 = 9, y1 = -9, p0 = 9, p1 = -9;
    const add = (x, y, z) => { const dx = x - p.x, dz = p.z - z; if (dz < 1.5) return; const a = Math.atan2(dx, dz), b = Math.atan2(y - p.y, Math.hypot(dx, dz)); y0 = Math.min(y0, a); y1 = Math.max(y1, a); p0 = Math.min(p0, b); p1 = Math.max(p1, b); };
    for (const x of [-GOAL.hw - 0.15, GOAL.hw + 0.15]) { add(x, 0, 0); add(x, GOAL.h + 0.15, 0); } if (ball) add(ball.x, ball.y, ball.z); if (!ball && asp > 1) add(0, -1.7, 0);   // tela deitada: sobe o gol para a faixa do resultado caber embaixo
   
    const T = Math.tan, need = 2 * Math.max(Math.atan(T(Math.min(1.2, (y1 - y0) / 2 * 1.14)) / asp), (p1 - p0) / 2 * 1.35), F = clamp(Math.max(f * Math.PI / 180, need), 0.3, 1.5);
    const hv = F / 2, hh = Math.atan(T(hv) * asp), keep = (v, a, b, h) => (b - a > 2 * h ? (a + b) / 2 : clamp(v, b - h, a + h)), yaw = keep(yaw0, y0, y1, hh * 0.9), pit = keep(pit0, p0, p1, hv * 0.76), c = Math.cos(pit) * 10;
    return [p, V(p.x + Math.sin(yaw) * c, p.y + Math.sin(pit) * 10, p.z - Math.cos(yaw) * c), F * 180 / Math.PI];
  }
  // lance especial: começa pelas costas de quem bate, com o nome e o número na camisa
  costas() { this.me.update(this.clock, null, null); const a = this.me.group.position, d = this.dist, g = this.me.group.rotation.y, ux = lerp(-Math.sin(g), this.bp.x / d, 0.25), uz = lerp(-Math.cos(g), this.bp.z / d, 0.25); this.cut(V(a.x + ux * 2.5, 1.6, a.z + uz * 2.5), V(a.x, 1.2, a.z), this.w > this.h ? 38 : 50); }
  fimIntro() { this.intro = 0; this.t = 0; this.aimCam(); this.ui.phase('aim'); }
  aimCam(cut, fly) { const a = this.aimPose(); this.aimP = a; if (fly) { this.cs = { p: a.p.clone().add(V(this.bp.x > 0 ? 5 : -5, 3.2, 4)), l: a.l.clone(), f: a.f + 12 }; this.move(a.p, a.l, a.f, 3); } else if (cut) this.cut(a.p, a.l, a.f); else this.move(a.p, a.l, a.f, 5); this.fresh = false; if (this.phase === 'aim') this.seeKicker(); }
  // Com o celular em pé, a câmera sobe para a arquibancada atrás do gol e fecha o zoom: o batedor fica bem maior perto do goleiro, dá para ler o corpo dele, e a torcida ocupa o que era grama vazia.
  // Na falta de lado ela vai para o lado oposto, para a bola, a barreira e o gol caberem juntos
  defLado() { return this.fk ? clamp(-this.bp.x / this.bp.z * 10.2, -5.5, 5.5) : 0; }
  defCam(cut) {
    const asp = this.w / this.h, pe = asp < 1; let p, l, f;
    if (pe) { const lado = this.defLado(), z = this.world.vistaDoFundo(), meia = 4 + Math.abs(lado) * 0.07; p = V(lado, 5.8, -z); l = V(-lado * 0.04, 3.5 - (13.6 - z) * 0.18, 0); f = clamp(2 * Math.atan(meia / (z + 0.2) / asp) * 57.3, 28, 88); }
    else { f = clamp(2 * Math.atan(Math.tan(0.5) / asp) * 57.3, 33, 88); p = this.fk ? V(0, 4.1, -8.6) : V(0, 3.3, -8.35); l = V(0, this.fk ? 1.3 : 1.15, 0); }
    cut ? this.cut(p, l, f) : this.move(p, l, f);
  }
  // fim do modo goleiro: o goleiro de frente, ao lado (ou acima) da janela
  golCam(cut) { const W = this.w > this.h, x = this.keeper.hip.x, a = [V(x + 0.6 + (W ? 1.3 : 0), W ? 1.3 : 1, 5.4), V(x + (W ? 1.3 : 0), W ? 0.95 : 0.42, 0.2), W ? 40 : 46]; cut ? this.cut(...a, 2.4) : this.move(...a, 2.4); }
  // Cenas do menu e do vestiário
  menu(kind) { if (kind !== 'gol') { this.jatos = []; if (this.menuCam === 'gol') { this.world.paraRede(); this.fx.clear(); } } this.menuCam = kind; if (kind !== 'home') this.spinV = 0; this.show(); }
  // Área da tela que o painel deixa livre
  livre() {
    const p = document.getElementById('panel'); if (!this.ui.panelOpen || !p || p.hidden) return null; const st = document.getElementById('wallet')?.offsetTop || 12; if (this.ui.amp) return { x: 0, y: st, w: this.w, h: this.h - st - 84 };
    return this.w > this.h * 1.05 ? { x: p.offsetWidth, y: this.w - p.offsetWidth < 420 ? 48 : 8, w: this.w - p.offsetWidth, h: this.h - (this.w - p.offsetWidth < 420 ? 56 : 16) } : { x: 0, y: st - 4, w: this.w, h: p.offsetTop - st };
  }
  menuPose(dt) {
    const c = this.clock, asp = this.w / this.h, wide = asp > 1.05, pw = this.ui.panelOpen && wide ? (document.getElementById('panel')?.offsetWidth || 0) / this.w : 0, off = this.ui.panelOpen ? clamp(pw / 0.42, 1, 1.75) : 0.8; let p, l, f = 34; const T = this.menuCam || 'home', H = this.eu?.h.scale || 1;
    // mostra a peça nova: dá uma volta completa ou vira para o lado dela
    const G = this.gira; if (G) { G.t += dt / G.d; this.spinY = lerp(G.de, G.ate, smooth(G.t)); if (G.t >= 1) { this.gira = null; this.spinY = Math.atan2(Math.sin(this.spinY), Math.cos(this.spinY)); } } const yaw = 0.25 + this.spinY;
    // desloca o enquadramento para a área livre ao lado (ou acima) do painel
    const place = (dist, y, fov, ly) => { if (!wide) fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * (T === 'home' ? 1.5 : 1.9)) * 180 / Math.PI; const hf = Math.tan(fov * Math.PI / 360) * dist, sx = wide ? -hf * asp * 0.42 * off : 0, sy = wide ? 0 : -hf * (T === 'home' ? 0.57 : 0.58); return [V(sx, y + sy, 14 + dist), V(sx, ly + sy, 14), fov]; };
    if (T === 'home') { const a = Math.sin(c * 0.1) * 0.5; [p, l, f] = place(4.6, 1.25 * H, 36, 1.12 * H); const q = p.clone().sub(V(0, 0, 14)); p = V(Math.cos(a) * q.x + Math.sin(a) * q.z, q.y, -Math.sin(a) * q.x + Math.cos(a) * q.z + 14); const m = l.clone().sub(V(0, 0, 14)); l = V(Math.cos(a) * m.x, m.y, -Math.sin(a) * m.x + 14); }
    else if (T === 'emba') { f = wide ? 34 : 44; p = V(0, 1.35, 18.6); l = V(0, wide ? 1.05 : 1.0, 14); }
    else if (T === 'body') [p, l, f] = place(4.4, 1.1 * H + (H - 1) * 0.35, 32, H + (H - 1) * 0.35); else if (T === 'head') [p, l, f] = place(1.55, 1.66 * H, 28, 1.6 * H); else if (T === 'crest') [p, l, f] = place(1.7, 1.36 * H, 27, 1.31 * H); else if (T === 'arms') [p, l, f] = place(2.6, 1.42 * H, 27, 1.33 * H); else if (T === 'pulso') [p, l, f] = place(1.5, 1.2 * H, 27, 1.04 * H); else if (T === 'neck') [p, l, f] = place(1.6, 1.46 * H, 27, 1.42 * H); else if (T === 'legs') [p, l, f] = place(3, 0.7, 30, 0.5); else if (T === 'meiao') [p, l, f] = place(2.4, 0.75, 28, 0.32); else if (T === 'boots') [p, l, f] = place(2.4, 0.75, 28, 0.28); else if (T === 'ball') [p, l, f] = place(1.5, 0.95, 28, 0.85); else if (T === 'keeper') [p, l, f] = place(4.4, 1.1, 34, 1.0);
    else if (T === 'cfg') { const b = this.bp, D = this.dist, ux = b.x / D, uz = b.z / D, h = 6.5 + D * 0.12, bk = 14; f = wide ? 44 : 74; p = V(b.x + ux * bk, h, b.z + uz * bk); l = V(b.x * 0.42, 0.4, b.z * 0.42); }
    else if (T === 'gol') { // rede e festa do gol: o gol inteiro na parte livre da tela
      const L = this.livre() || { x: 0, y: 0, w: this.w, h: this.h }; this.mostraFesta(dt); this.segue = null; this.alvoV = [this.w / 2 - L.x - L.w / 2, this.h / 2 - L.y - L.h / 2]; const d = 11.5, alto = Math.max(5 * this.h / L.h, 11 * this.h / L.w); this.move(V(Math.sin(c * 0.12) * 1.6, 2.1, d), V(0, 1.9, 0), 2 * Math.atan(alto / 2 / d) * 180 / Math.PI, 5); return yaw;
    }
    else { const a = c * 0.05; p = V(Math.sin(a) * 9 + 7, 4.4, 36); l = V(wide ? -9 : 0, wide ? 5 : 1.5, -6); f = wide ? 50 : 62; }
    // com painel, a peça escolhida cabe inteira na área livre: o centro da câmera vai para o meio dela
    const L = QUADRO[T] && this.livre(); this.alvoV = null; if (T !== 'acao' && this.segue) this.segue = null;
    if (L && L.w > 60 && L.h > 60) {
      let [S, cy, W, d] = QUADRO[T]; if (T !== 'ball' && T !== 'keeper') cy *= H; const m = this.demoT, o = T === 'acao' && this.segue;
      if (T === 'acao' && m) { const tp = m.top || 1.95 * H; S = tp + 0.2; cy = tp / 2; W = m.larg || W; if (PERTO[m.id] && m.t > 1.1) { S = 1.05; cy = 1.5 * H; W = 1.1; } }
      const alto = Math.max(S * this.h / L.h, W * this.h / L.w); this.alvoV = [this.w / 2 - L.x - L.w / 2, this.h / 2 - L.y - L.h / 2]; f = 2 * Math.atan(alto / 2 / d) * 180 / Math.PI; p = V(0, cy + d * 0.07, 14 + d); l = V(0, cy, 14); if (o) { p.add(o); l.add(o); }
    }
    this.move(p, l, f, L ? 5 : 3.2); return yaw;
  }

  // Mostra a cobrança do editor no campo
  showCfg(c) {
    this.cfgv = c; this.fk = !(c.ball.x === 0 && c.ball.z === 11); this.bp = { x: c.ball.x, y: R, z: c.ball.z }; this.dist = Math.hypot(c.ball.x, c.ball.z); this.setWall(c.wall); this.setOppKeeper(c.keeper);
    this.keeper.reset({ mode: this.fk ? 'fk' : 'pen', ball: c.ball, wall: c.wall }); this.keeper.hip.x = this.keeper.home; this.me.reset(this.bp, store.s.equip.foot, this.aimYaw()); this.world.focus(this.bp); this.show();
  }
  pickCfg(x, y) { const c = this.cfgv; let best = 60, hit = null; c.wall.forEach((m, i) => { const p = this.proj({ x: m.x, y: 0.9, z: m.z }), d = Math.hypot(p.x - x, (p.y - y) * 0.6); if (d < best) { best = d; hit = i; } }); const b = this.proj(this.bp); if (Math.hypot(b.x - x, b.y - y) < Math.min(best, 50)) hit = 'b'; return hit; }
  noJogador(x, y) { const { o, d } = this.ray(x, y), t = (14 - o.z) / d.z, px = o.x + d.x * t, py = o.y + d.y * t; return t > 0 && Math.abs(px) < 0.6 && py > -0.1 && py < 2.05; }
  floor(x, y) { const { o, d } = this.ray(x, y); if (d.y > -0.01) return null; const t = -o.y / d.y; return { x: o.x + d.x * t, z: o.z + d.z * t }; }
  mostra(ang, volta = false) { const de = Math.atan2(Math.sin(this.spinY), Math.cos(this.spinY)); this.gira = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : { de, ate: volta ? de + Math.PI * 2 : ang, t: 0, d: volta ? 2.6 : 0.6 }; if (!this.gira && !volta) this.spinY = ang; this.spinV = 0; }
  demo(tipo, id) { const d = this.demoT, fica = d?.tipo === tipo; this.demoT = { tipo, id, t: 0, top: fica ? d.top : 0, larg: fica ? d.larg : 0 }; }
  // Vestiário, aba Em campo: repete sem parar a postura, a corrida ou a comemoração, e a câmera anda junto com o jogador
  mostraAcao(dt, yaw) {
    const d = (this.demoT ||= { tipo: 'stance', t: 0 }), me = this.me, H = me.h.scale, corre = d.tipo === 'corrida'; d.t += dt * (corre ? 0.8 : 1); me.group.visible = true; this.bm.visible = d.tipo !== 'celeb';
    if (d.tipo === 'celeb') { if (d.t > (DURA[d.id] || 3.2)) d.t = 0; me.reset({ x: 0, z: 14 }, 'R', Math.PI - yaw); me.update(this.clock, 0.9 + d.t, d); }
    else { const a = Math.PI - (corre ? 0.95 : 0.5) - yaw, kt = corre ? d.t - 0.7 - RUN : -9, v = Math.max(0, kt) * 9; if (kt > 1) d.t = 0; me.reset({ x: 0, y: R, z: 14 }, store.s.equip.foot, a); me.update(this.clock, corre ? kt : null, null); this.bm.position.set(Math.sin(a) * v, R + v * 0.12, 14 - Math.cos(a) * v); if (v) { Q1.setFromAxisAngle(A1.set(1, 0.2, 0).normalize(), -dt * 14); this.bm.quaternion.premultiply(Q1); } }
    const g = me.group.position, B = me.h.bones, y = (n) => B[n].matrixWorld.elements[13], x = (n) => Math.abs(B[n].matrixWorld.elements[12] - g.x); me.group.updateMatrixWorld(true);
    d.top = Math.max(d.top || 1.95 * H, y('head') + 0.27 * H, y('handL') + 0.2, y('handR') + 0.2); d.larg = Math.max(d.larg || 1.5, 2 * x('handL') + 0.5, 2 * x('handR') + 0.5);
    const o = (this.segue ||= V(0, 0, 0)), dx = g.x - o.x, dz = g.z - 14 - o.z; o.x += dx; o.z += dz; for (const c of [this.cs, this.ct]) for (const q of [c.p, c.l]) { q.x += dx; q.z += dz; }
  }

  // ───── entrada ─────
  input() {
    const c = this.canvas, xy = (e) => [e.clientX, e.clientY]; this.pts = new Map();
    c.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); this.ui.touch?.(); const [x, y] = xy(e); if (this.paused) return; this.pts.set(e.pointerId, [x, y]); if (this.phase === 'aim' && this.pts.size === 2 && !this.jgEscolhe && (!this.g || this.g.len < 26)) { if (this.g) this.cancel(); this.orb = null; this.pinch = this.two(); } else if (!this.g || this.phase !== 'aim') this.down(x, y, e.pointerId); try { c.setPointerCapture(e.pointerId); } catch { /* captura opcional */ } });
    c.addEventListener('pointermove', (e) => { const L = e.getCoalescedEvents?.() || []; const [x, y] = xy(e); if (this.pts.has(e.pointerId)) this.pts.set(e.pointerId, [x, y]); if (this.jgArrasta(e.pointerId, x, y)) return; if (this.pinch) { const q = this.two(), o = this.pinch; if (q && this.phase === 'aim') { this.turn((q.x - o.x) * 0.0045, (q.y - o.y) * 0.0035, o.d / Math.max(20, q.d)); this.pinch = q; } } else if (this.orb && e.pointerId === this.orb.id) { const o = this.orb; if (this.phase !== 'aim' || this.paused) this.orb = null; else if (o.on || Math.hypot(x - o.x, y - o.y) > 9) { if (!o.on) { o.on = true; c.style.cursor = 'move'; } this.turn((x - o.x) * 0.0045, (y - o.y) * 0.0035); o.x = x; o.y = y; } } else if (this.g && e.pointerId === this.pid) { for (const q of L) this.g.add(q.clientX, q.clientY); if (!L.length || this.g.x !== x || this.g.y !== y) this.g.add(x, y); this.read(); } else if (this.phase === 'defFly' && e.pressure > 0 && !this.paused && e.pointerId === this.gid) this.guideDive(x, y); else if (this.phase === 'menu' && this.cd != null) { const p = this.floor(x, y); if (p) { this.cd === 'b' ? this.ui.moveBall(p) : this.ui.moveMan(this.cd, p); this.ui.cfgMoved(); } } else if (this.phase === 'menu' && this.dr != null) { this.gira = null; this.spinY += (x - this.dr) * 0.01; this.dr = x; } else if (this.phase === 'aim' && e.pointerType === 'mouse') c.style.cursor = this.nearBall(x, y) ? 'grab' : this.onGoal(x, y) ? 'crosshair' : 'default'; });
    const up = (e) => { this.dr = null; const tq = this.tq; this.tq = null; if (tq && e.type === 'pointerup' && this.phase === 'menu' && this.menuCam === 'home' && Math.hypot(e.clientX - tq.x, e.clientY - tq.y) < 10 && this.noJogador(tq.x, tq.y)) this.ui.open('emba'); this.pts.delete(e.pointerId); if (e.pointerId === this.gid) { this.gid = null; if (e.type === 'pointercancel' && this.pre) { this.pre = this.preAnt; this.fx.setLock(this.pre); } } if (this.jgSobe(e)) return;   // o aparelho tomou o toque para ele: a aposta não era da pessoa
      if (this.pinch) { this.pinch = null; this.orb = null; return; } if (this.orb && e.pointerId === this.orb.id) { const o = this.orb; this.orb = null; c.style.cursor = 'default'; if (!o.on && e.type === 'pointerup' && !this.paused && this.phase === 'aim') this.mark(o.x, o.y); return; } if (this.cd != null) { this.cd = null; this.ui.cfgMoved(true); } if (this.g && e.pointerId === this.pid) { if (e.type === 'pointercancel') this.cancel(); else this.release(); } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('wheel', (e) => { if (this.phase !== 'aim' || this.paused) return; e.preventDefault(); this.turn(0, 0, Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * 0.0012), 9); }, { passive: false });
  }
  proj(p) { const v = V(p.x, p.y, p.z).project(this.cam); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h }; }
  ray(x, y) { const v = V(x / this.w * 2 - 1, 1 - y / this.h * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); return { o: this.cam.position, d: v }; }
  nearBall(x, y) { const b = this.proj(this.bp); return Math.hypot(x - b.x, y - b.y) < Math.max(58, Math.min(this.w, this.h) * 0.1); }
  onGoal(x, y) { const { o, d } = this.ray(x, y); if (Math.abs(d.z) < 1e-4) return null; const t = -o.z / d.z, q = { x: o.x + d.x * t, y: o.y + d.y * t }; return t > 0 && Math.abs(q.x) < GOAL.hw && q.y > 0 && q.y < GOAL.h ? q : null; }
  two() { const [a, b] = [...this.pts.values()]; return a && b ? { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) } : null; }
  mark(x, y) { const q = this.onGoal(x, y); if (!q) return; if (this.lock && Math.hypot(q.x - this.lock.x, q.y - this.lock.y) < 0.45) this.lock = null; else this.lock = { x: clamp(q.x, -3.45, 3.45), y: clamp(q.y, 0.2, 2.24) }; this.fx.setLock(this.lock); sfx.click(); this.ui.lock(this.lock); }
  down(x, y, id) {
    if (this.jg && this.jgDown(x, y, id)) return;
    if (this.phase === 'aim') {
      if (this.intro > 0) { this.fimIntro(); return; } if (this.ses?.demo) return;
      if (this.nearBall(x, y) && this.t > 0.15) { this.pid = id; const b = this.proj(this.bp); this.cs.p.copy(this.ct.p); this.cs.l.copy(this.ct.l); this.cs.f = this.ct.f; this.g = new Gesture(b.x, b.y); this.sp = 0; this.g.add(x, y); this.in = null; this.canvas.style.cursor = 'grabbing'; this.ui.drag(true); this.read(); return; }
      this.orb = { id, x, y, on: false };   // toque no gol marca o canto; arrastar fora da bola gira a câmera
    } else if (this.phase !== 'replay' && this.pPula()) return; else if (this.phase.startsWith('def')) { if (this.toqueAlheio(x, y)) return; this.gid = id; this.preAnt = this.pre; this.guideDive(x, y, true); }
    else if (this.phase === 'replay') this.endReplay(); else if (this.phase === 'menu') { if (this.menuCam === 'cfg') { this.cd = this.pickCfg(x, y); if (typeof this.cd === 'number') this.ui.man = this.cd; } else if (this.menuCam === 'emba') this.ui.emToca(); else { this.dr = x; this.tq = { x, y }; } }
  }
  // Toque que não é para o goleiro: o gesto de sair do jogo começa na borda de baixo, a Central de Controle e os avisos na de cima, e o dedo às vezes erra a pausa por pouco ou bate duas vezes em Continuar. O gol nunca chega perto dessas faixas.
  toqueAlheio(x, y) { if (y > this.h - 44 || y < 44 || performance.now() - (this.voltou || -1e4) < 250) return true; const c = document.querySelector('#corner').getBoundingClientRect(); return c.width > 0 && x > c.left - 22 && x < c.right + 22 && y > c.top - 22 && y < c.bottom + 22; }
  // Com a câmera atrás do gol, a bola que vem longe aparece acima do ponto em que vai chegar. Quem toca nela, ou no caminho dela até o aro, quer dizer o aro.
  miraDef(x, y) {
    const e = this.phase === 'defFly' && (this.defGuess() || arrival(this.ball)); if (!e) return [x, y]; const A = this.proj({ x: e.x, y: e.y, z: 0 }), B = this.proj(this.ball.p), vx = B.x - A.x, vy = B.y - A.y, L = vx * vx + vy * vy; if (L < 100) return [x, y];
    const k = clamp(((x - A.x) * vx + (y - A.y) * vy) / L), longe = Math.hypot(x - A.x - vx * k, y - A.y - vy * k); return longe > Math.max(46, this.h * 0.075) ? [x, y] : [x - vx * k, y - vy * k];
  }
  guideDive(x, y, first) { if (this.ses.demo) return; [x, y] = this.miraDef(x, y); const { o, d } = this.ray(x, y), t = -o.z / d.z, tx = o.x + d.x * t, ty = clamp(o.y + d.y * t, 0.12, 2.4), K = this.keeper; if (t <= 0) return;
    if (this.phase !== 'defFly') { if (Math.abs(tx) > 4.6) return; this.pre = { x: clamp(tx, -3.5, 3.5), y: ty }; this.fx.setLock(this.pre); sfx.click(); return; } // aposta: pula na hora do chute
    if (first && K.state === 'ready') { K.diveTo(tx, ty, this.ball, this.D); sfx.step(); } else if (K.state === 'dive') K.steer(tx, ty, 0.06); }
  cancel() { this.g = null; this.in = null; this.fx.hideAim(); this.ui.drag(false); }
  // Interpreta o arrasto atual
  read(dt = 0) {
    const g = this.g, b = this.proj(this.bp), top = this.proj({ x: 0, y: GOAL.h, z: 0 }), side = this.proj({ x: GOAL.hw, y: GOAL.h, z: 0 }), far = this.view ? Math.max(...[-1, 1].map((k) => Math.abs(this.proj({ x: GOAL.hw * k, y: GOAL.h, z: 0 }).x - b.x))) : side.x - top.x, ref = Math.max(90, Math.hypot(far * 0.95, b.y - top.y)) * 1.16, m = g.read(), S = SHOTS[this.shot];
    const up = b.y - g.y; if (g.len < 26 || up < 14) { this.in = null; this.fx.hideAim(); this.ui.meter(null); return; }
    const power = clamp(g.len / ref, 0, 1.08), { o, d } = this.ray(g.x, g.y); let tx, ty, tz = 0; const t0 = d.z < -1e-4 ? -o.z / d.z : 1e3, py = o.y + d.y * t0;
    if (py >= R && !S.ground) { tx = o.x + d.x * t0; ty = py; }
    else {   // o dedo aponta para o gramado: a bola quica ali. No chute rasteiro, a reta bola → dedo continua até o gol.
      let gx = g.x, gy = g.y; if (py >= R) { const a = this.proj({ x: -GOAL.hw, y: 0, z: 0.05 }), c = this.proj({ x: GOAL.hw, y: 0, z: 0.05 }), ex = c.x - a.x, ey = c.y - a.y, vx = g.x - b.x, vy = g.y - b.y, k = ((a.x - b.x) * ey - (a.y - b.y) * ex) / (vx * ey - vy * ex); gx = b.x + vx * k; gy = b.y + vy * k; }
      const q = this.ray(gx, gy), tg = (R - q.o.y) / q.d.y, X = q.o.x + q.d.x * tg - this.bp.x, Z = Math.max(1.5, this.bp.z - q.o.z - q.d.z * tg), m = clamp(X / Z, -3, 3);
      ty = R; tz = S.ground ? 0 : Math.max(0, this.bp.z - Z); tx = this.bp.x + m * (this.bp.z - tz);
    }
    let lockErr = 0; if (this.lock) { const q = this.proj({ ...this.lock, z: 0 }); let a = Math.atan2(q.x - b.x, b.y - q.y) - m.angle; lockErr = Math.max(0, Math.abs(a) - 0.05); tx = this.lock.x + a * -1.2; ty = this.lock.y; tz = 0; }
    if (this.bal && tz === 0 && !S.ground) ty = Math.max(R, ty + desvio(this.bal, this.clock));
    this.sp = lerp(this.sp, bowToSpin(m.bow, this.shot), 1 - Math.exp(-dt * 13));   // a curva entra aos poucos, sem trancos na linha
    const target = { x: clamp(tx, -40, 40), y: clamp(ty, R, 7), z: tz }, spin = Math.abs(this.sp) < 0.02 ? 0 : this.sp, Q = quality(this.shot, { power, spin, jitter: m.jitter, hold: g.time(), tempo: g.time(), contact: this.contact, lockErr, fri: evolucao.efeito('b', this.ses).fri });
    const sh = buildShot(this.shot, this.bp, target, power, spin, this.contact, { wet: this.world.wet, ...envDe(this.shot, evolucao.efeito('b', this.ses)), ...(this.ses?.lance && { v: this.ses.lance.v?.[this.shot], ...(this.ses.lance.efe && { efe: this.ses.lance.efe }) }) }); const w = this.ses?.windV || 0, W = store.s.set.assist === 'full' && Math.abs(w) > 0.5 ? { x: w, z: 0 } : null, pts = preview(this.bp, sh.v, sh.w, { wet: this.world.wet, wind: W }); /* com a linha completa, o desvio do vento aparece */ const e = pts[pts.length - 1], land = tz > 0.05 ? pts.findIndex((p) => p.z <= tz) : -1; if (tz <= 0.05) target.x = clamp(target.x, -10, 10);
    this.in = { power, spin, target, mira: W && pts[land < 1 ? pts.length - 1 : land], goalX: tz > 0.05 ? (e.z < 0.5 ? e.x : this.bp.x + (tx - this.bp.x) * this.bp.z / (this.bp.z - tz)) : target.x, land: land < 1 ? pts.length - 1 : land, Q, sh, pts, tempo: g.time() };
    if (Math.abs(power - (this.lastP || 0)) > 0.06) { this.lastP = power; sfx.tick(power); }
    this.ui.meter({ power, spin: Math.abs(sh.w.y) / 58 * Math.sign(-sh.w.y), q: Q.q, why: Q.why, sweet: S.sweet, x: g.x, y: g.y });
  }
  release() {
    this.read(0.06); const i = this.in; this.g = null; this.canvas.style.cursor = 'default'; this.ui.drag(false); this.fx.hideAim(); if (!i) { this.ui.meter(null); return; }
    const s = this.ses; let q = i.Q.q * (this.world.wet ? 0.96 : 1); const tiro = applyError(i.sh, q, this.dist, desvioDe(i.sh.id, this.dist < 11.6 && Math.abs(this.bp.x) < 0.5, evolucao.efeito('b', s))); if (s.kind === 'dois') { this.ui.meter(null); return this.dsGuarda(tiro); } this.fire(tiro, i.goalX); this.kq = { ...i.Q, power: i.power, spin: i.spin }; if (this.aoVivo) this.vvSolta(); s.kicks++; store.s.tut = (store.s.tut || 0) + 1;
  }
  fire(shot, aimX) {
    this.sh = shot; const yaw = Math.atan2(shot.v.x, -shot.v.z), kc = this.phase === 'defAim' ? this.opp : this.me; kc.yaw = yaw; kc.pw = shot.id === 'cavadinha' ? 0.35 : shot.id === 'forte' ? 1.15 : 0.9; this.aimX = aimX; this.go(this.phase === 'defAim' ? 'defRun' : 'run'); this.kt = -Math.max(RUN, (this.phase === 'defRun' && this.voa?.T) || 0); this.rec = []; this.stepT = 0; this.ui.phase(this.phase); sfx.tension(0.15);
    if (this.phase === 'run') { if (this.view && this.hides()) { const v = this.view; this.view = null; this.aimP = this.aimPose(); this.view = v; } this.me.group.visible = true; this.sideX = (this.pe === 'L' ? -1 : 1) * (this.w > this.h ? 1.25 : 0.6); this.move(...this.fit(this.aimP.p.clone().add(V(this.sideX, 0.25, -0.35)), this.aimP.l, this.aimP.f - 0.8, this.bp), 3); }
  }
  // mostra a cobrança original, sem o goleiro atrapalhar, e depois devolve a vez à pessoa
  mostraLance() { const l = this.ses.lance; this.keeper.atraso = 9; this.kq = { q: 1, why: '', power: l.ref[3], spin: l.ref[4] }; this.fire(chuteDe(l), l.ref[1]); }
  fimMostra() { this.scale = 0.4; this.slow = 0.5; this.world.excite(1); sfx.cheer(1); this.fx.confetti([this.time().a, this.time().b, '#ffffff'], 150); this.ui.splash('Foi assim', 'Agora é a sua vez', 'good'); }
  launch() {
    const s = this.sh, b = (this.ball = makeBall(this.bp)), def = this.phase === 'defRun'; if (this.jg?.c) this.jg.c.m.corre = false; b.v = { ...s.v }; b.w = { ...s.w }; b.kn = s.kn; this.acc = 0; this.ft = 0; this.path = []; this.ev = {}; this.done = null; this.cross = null;
    const w = this.ses.windV || 0; this.W = { wet: this.world.wet, wind: def ? null : { x: w, z: 0 }, wall: this.wall, keeper: def || this.ses.keeperOn !== false ? this.keeper : null, emit: (e, d) => this.event(e, d) };
    const cue = this.bp.x + (s.v.x / -s.v.z) * this.bp.z; this.keeper.kick(cue + rand(-0.5, 0.5), s.id === 'cavadinha', s.id); this.go(def ? 'defFly' : 'fly'); const p = clamp(Math.hypot(s.v.x, s.v.y, s.v.z) / 33); sfx.kick(p, s.id === 'cavadinha'); if (!def) vibra.faz('chute', p); this.impChute(p, s.id === 'cavadinha', def);
    const n = V(s.v.x, 0, s.v.z).normalize(); if (s.id !== 'cabeca') this.fx.turf(this.bp, n, 8 + p * 24, store.s.equip.grass === 'terrao'); if (s.id !== 'cabeca') this.fx.poeira(this.bp, n, p, this.world.wet ? '#dfe9ff' : '#b9c79a'); if (store.s.set.shake) this.shake = 0.02 + p * 0.05; this.ui.phase('fly'); if (def) { this.scale = this.D.slow; this.aposta = !!this.pre; if (this.pre) { this.keeper.diveTo(this.pre.x, this.pre.y, b, this.D); this.pre = null; this.fx.setLock(null); } } else this.scale = this.aoVivo ? this.D.slow : 1;   // ao vivo, a câmera lenta de quem defende vale para os dois
  }
  event(e, d) {
    if (this.aoVivo) this.vvEvento(e, d);
    this.ev[e] = this.ev[e] || { ...d, t: this.ft, px: this.ball.p.x, py: this.ball.p.y }; const p = this.ball.p, W = this.world;
    if (e === 'post') { if (d.bar && this.ses.trave && !this.done) this.ev.bar = { ...d }; if (d.bar && !this.done) this.ev.barra = true; sfx.post(d.hit); vibra.faz('trave'); this.fx.sparks(p, 22); W.shakeG = 0.012 + d.hit * 0.0012; if (store.s.set.shake) this.shake = 0.12; if (!this.done) { W.excite(0.5); if (!this.ball.scored && !this.ev.bar) sfx.gasp(); if (this.ev.bar) this.finish('post'); } }
    if (e === 'bounce') { sfx.bounce(d.hit); if (d.hit > 2) this.fx.puff({ x: d.x, y: 0, z: d.z }, 5, W.wet ? '#dfe9ff' : '#b9c79a', 0.25); }
    if (e === 'wall') { sfx.body(d.hit); vibra.faz('barreira'); this.fx.puff(p, 6, '#ffffff', 0.3); if (store.s.set.shake) this.shake = 0.06; }
    if (e === 'net') { sfx.net(d.hit); W.golpeRede(p, d.hit); if (this.espR > 0) this.impRede(d.hit); }
    if (e === 'save') { sfx.save(d.speed); vibra.faz('defesa'); this.fx.sparks(p, 8, '#ffffff'); if (store.s.set.shake) this.shake = 0.07; }
    if (e === 'spill') sfx.save(d.speed);
    if (e === 'goal') { if (this.fx.targets.length) for (const t of this.fx.targets) if (!t.hit && Math.hypot(t.x - d.x, t.y - d.y) < t.r + R) { t.hit = 0.01; this.ev.target = true; this.fx.sparks({ x: t.x, y: t.y, z: 0 }, 34, '#ffd21f'); sfx.target(); } this.finish('goal'); }
    if (e === 'out') this.finish(this.ev.save ? 'save' : this.ev.post ? 'post' : this.ev.wall ? 'wall' : 'out');
  }
  // Observa a trajetória: curva, passagem pela barreira e fim da jogada
  watch(dt) {
    const b = this.ball, p = b.p, P = this.path; if (!this.done && p.z > -0.1) P.push([p.x, p.y, p.z]);
    if (this.wall.length && !this.cross) { const a = this.wall[0], z = this.wall[this.wall.length - 1], nx = -(z.z - a.z), nz = z.x - a.x, f = (q) => (q.x - a.x) * nx + (q.z - a.z) * nz, one = this.wall.length === 1; const s0 = one ? this.bp.z - a.z : f(this.bp), s1 = one ? p.z - a.z : f(p); if (s0 * s1 < 0) { const xs = this.wall.map((m) => m.x), lo = Math.min(...xs) - 0.3, hi = Math.max(...xs) + 0.3, side = Math.sign((lo + hi) / 2 - this.bp.x * (a.z / this.bp.z)) || 1; const inside = p.x > lo && p.x < hi; this.cross = { over: inside && p.y > 1.5, under: inside && p.y < 0.6, around: !inside && (side > 0 ? p.x >= hi : p.x <= lo), y: p.y }; } }
    if (this.done) return; const sp = Math.hypot(b.v.x, b.v.y, b.v.z);
    if (b.held) return this.finish('save'); if (this.ft > 0.4 && (b.touchT || b.hitWall || this.ev.post) && (b.v.z > 0.3 || sp < 1.2) && this.ft - (b.touchT || this.ev.wall?.t || this.ev.post?.t || 0) > 0.55) return this.finish(b.touchT ? 'save' : b.hitWall ? 'wall' : 'post');
    if (this.ft > 4.5 || sp < 0.25) this.finish(b.touchT ? 'save' : b.hitWall ? 'wall' : 'out');
  }
  finish(res) {
    if (this.done) return; this.done = res; if (this.aoVivo) this.vvEvento('fim', res); const def = this.phase === 'defFly', s = this.ses, T0 = this.ev.save || this.ev.wall, L = this.ev.goal || (T0 && { x: T0.px, y: T0.py }) || this.ev.out || { x: this.ball.p.x, y: this.ball.p.y }, v = this.sh.v, P = this.path; let bend = 0;
    if (P.length > 8) { const a = P[0], z = P[P.length - 1], l = Math.hypot(z[0] - a[0], z[2] - a[2]) || 1; for (const q of P) bend = Math.max(bend, Math.abs((q[0] - a[0]) * (z[2] - a[2]) - (q[2] - a[2]) * (z[0] - a[0])) / l); if (this.ev.post || this.ev.wall || this.ev.save) bend *= 0.3; }
    const g = res === 'goal', k = (this.k = { type: this.sh.id, goal: g, saved: res === 'save', post: !!this.ev.post && !g && res !== 'save', viaPost: !!this.ev.post, wall: res === 'wall', x: L.x, y: L.y, kmh: Math.hypot(v.x, v.y, v.z) * 3.6, bend, dist: this.dist, q: this.sh.q, aimX: this.aimX || 0, target: !!this.ev.target, over: !!this.cross?.over, under: !!this.cross?.under, around: !!this.cross?.around, gaveta: g && Math.abs(L.x) > 2.7 && L.y > 1.72, corner: clamp((Math.abs(L.x) - 1.6) / 1.9) * (L.y < 0.7 || L.y > 1.6 ? 1 : 0.7), maxY: this.ball.maxY, spin: this.kq?.spin || 0, why: this.kq?.why }); this.endT = 0; k.barra = !!this.ev.barra; k.serve = !def && !!s.ch?.ok(k, s);
    if (s.demo) return this.fimMostra(); if (s.dh) return this.finishDefesa(g); if (s.lance) { k.nota = nota(s.lance, P, k); if (g) k.serve = true; }
    if (def) return this.finishDef(g); if (this.jg) return this.finishJog(k); if (s.trave) return this.finishTrave(k);
    const lv = s.keeperOn === false ? 0.45 : LEVELS[s.level].mult, as = { full: 1, part: 1.15, min: 1.3 }[store.s.set.assist] || 1; k.enganou = enganou(s.esp, k.type, k.aimX, g); if (this.aimX) anota(s, k.type, this.aimX); const R0 = store.kick(k, lv * as * (s.kind === 'treino' || s.tr ? 0.35 : 1), this.fk); if (s.kind === 'amigo' || s.kind === 'dia') { R0.pts = R0.parts.reduce((a, [, v]) => a + v, 0); R0.combo = 1; } k.pts = R0.pts; k.coins = R0.coins; s.points += R0.pts; s.coins += R0.coins; if (g) s.goals++; s.seq = g ? (s.seq || 0) + 1 : 0; s.seco = g ? 0 : (s.seco || 0) + 1; s.log.push(k); this.ui.narra(depois(k, { seq: s.seq, held: this.ball.held }), 450); sfx.tenso = false; if (g && (!s.best || k.pts > s.best.pts)) s.best = k;
    const J = JEITOS[this.keeper.jt], sabe = J && store.fraco(s.keeper) >= PROVAS; if (J && s.keeperOn !== false) { if (this.aimX) s.memo = ladoDe(this.aimX); if (g && !sabe && J.ok(k, this.fk, this.keeper)) { const r = store.achouFraco(s.keeper); if (r) setTimeout(() => this.ui.cadGol(s.keeper, r), 1500); } }
    const c = s.ch?.cores || [this.time().a, this.time().b, '#ffffff'], lance = disputa(this, false, g) || porUmFio(s, g); if (lance) this.ui.narra(lance.fala, 450, lance.forte);
    if (g) { this.world.excite(1); this.impGol(); const big = k.gaveta || k.bend > 1.2 || k.dist > 27 || k.over && k.dist > 21 || lance?.forte; this.grita(lance, k, big); this.naRede(() => vibra.faz(lance?.forte ? 'vitoria' : 'gol')); if (s.seq >= 2) sfx.palmas(2.2); this.soltaFesta(c, big); this.world.board({ big: lance?.telao || 'GOOOL!', flash: true }); k.big = big; }
    else if (k.serve) { this.world.excite(0.9); this.fx.flashBar(); sfx.cheer(0.9); this.fx.confetti(c, 120); }
    else { if (res === 'save') this.world.excite(0.35); if (raspou(k)) { this.world.excite(0.5); sfx.gasp(); } else if (s.fora) sfx.cheer(0.7); else sfx.groan(); if (s.seco >= 3 && !s.fora) setTimeout(() => this.ses === s && sfx.vaia(), 800); }
    const n = Math.round(k.kmh); let T, sub;
    if (g) { T = lance?.titulo ? lance.titulo : k.gaveta ? 'Na gaveta!' : k.type === 'cavadinha' ? 'Que abuso!' : k.under ? 'Por baixo!' : k.viaPost ? 'Trave e gol!' : k.big ? 'Golaço!' : 'Gol!'; sub = `${n} km/h${k.bend >= 0.5 ? `, ${dec(k.bend)} m de curva` : ''}${k.over ? ', por cima da barreira' : k.around ? ', por fora da barreira' : ''}`; }
    else { T = res === 'save' ? (this.ball.held ? 'Encaixou' : 'Defendeu') : k.wall ? 'Na barreira' : k.post ? 'Na trave!' : L.y > GOAL.h ? 'Por cima' : 'Para fora'; const how = k.q < 0.72 ? this.kq.why : res === 'save' ? (J ? (sabe ? `Lembre: ${curtoDe(J, this.fk)}` : (this.fk && J.dicaF) || J.dica) : 'O goleiro leu o chute') : k.wall ? 'Suba a bola ou contorne' : 'Faltou ajustar a mira'; sub = `${n} km/h. ${how}`; }
    if (k.nota && g) { [T, sub] = this.ui.lcNota(s.lance, k.nota); k.big = k.nota.est === 3; }
    if (s.ch) { if (k.serve && !g) { T = 'No travessão!'; sub = `${n} km/h. Contou!`; } else if (g && !k.serve) sub = s.ch.tipos ? `${SHOTS[k.type].name} já valeu. Troque o chute` : s.ch.alvos || s.ch.targets ? 'Gol, mas longe do alvo' : 'Gol, mas não era o que o desafio pedia'; }
    this.naRede(() => this.ui.splash(T, sub, g || k.serve ? 'good' : 'bad', R0)); this.advance(k); this.ui.hud(this); this.telaoLater = 2.2; const m = R0.ev; if (m.length) setTimeout(() => this.ui.toasts(m), 1200);
  }
  finishDef(goal) {
    if (this.ses.kind === 'gol') return this.finishGol(goal); if (this.ses.kind === 'dois') return this.finishDois(goal); const s = this.ses, ok = !goal, S = store.s.st, lance = disputa(this, true, goal); if (s.so) s.so.op.push(goal); else this.crFeito(goal ? 'g' : this.done === 'save' ? 'd' : 'f'); if (s.lig) liga(s).anota(s); this.scale = 0.4; this.slow = 0.4; let ev = [];
    const ng = evolucao.nivel('g').n; if (this.done === 'save') { S.mySaves++; ev = [...store.defendeu({ y: this.k.y, falta: s.falta, agarrou: this.ball.held }), ...store.add(DEFESA, 20), ...store.achieve()]; s.coins += DEFESA; } else if (goal) S.conceded++; ev.push(...store.evoluiu('g', ng)); store.save();
    sfx.tenso = false; this.ui.narra(lance?.fala || defesa(this.done, goal, 0, this.k), 450, lance?.forte); ok ? (this.grita(lance, null), vibra.faz('vitoria'), this.world.excite(1), this.fx.confetti([store.s.equip.gkA, '#fff'], lance?.forte ? 280 : 120)) : s.fora ? sfx.cheer(1) : sfx.groan(); this.ui.splash(lance?.titulo && ok ? lance.titulo : this.done === 'save' ? 'Que defesa!' : ok ? (this.k.post ? 'Na trave!' : 'Para fora!') : 'Gol deles', `${Math.round(this.k.kmh)} km/h, ${SHOTS[this.sh.id].name.toLowerCase()}`, ok ? 'good' : 'bad'); this.ui.hud(this); this.telao(); if (ev.length) setTimeout(() => this.ui.toasts(ev), 1000);
  }
  // Defesa histórica: cada estrela é a mesma defesa com menos ajuda, e vale na hora
  finishDefesa(goal) {
    const s = this.ses, k = this.k, id = s.dh.id, pegou = this.done === 'save'; s.over = null; this.scale = 0.4; this.slow = 0.4; sfx.tenso = false; s.kicks++; const como = `${Math.round(k.kmh)} km/h, ${SHOTS[k.type].name.toLowerCase()} de ${s.dh.bate}`; let ev = [], T, sub = como;
    if (pegou) {
      const n = s.nv, T0 = store.s.defesas || {}, old = T0[id] || 0, ng = evolucao.nivel('g').n; let c = 0; s.goals++; s.left--; s.est = Math.max(s.est, n); store.s.st.mySaves++; ev.push(...store.defendeu({ y: k.y, agarrou: this.ball.held }));
      if (n > old) { c = PREMIO[n]; store.s.defesas = { ...T0, [id]: n }; s.coins += c; ev.push(...store.add(c, c * 0.8)); } else ev.push(...store.add(5, 8)); ev.push(...store.evoluiu('g', ng), ...store.achieve()); store.save(); if (n === 3) s.over = 'win'; else { s.nv = n + 1; if (s.left < 1) s.over = 'win'; }
      voz.grito('#defendeu'); sfx.paredao(); vibra.faz('vitoria'); this.world.excite(1); this.fx.confetti([this.time().a, this.time().b, '#fff'], 260); this.world.board({ big: 'DEFENDEU!', flash: true }); [T, sub] = this.ui.dfNota(s, n, como);
    } else if (goal) { s.left--; if (s.left < 1) s.over = s.est ? 'win' : 'lose'; sfx.groan(); vibra.faz('errou'); T = 'Gol'; } else T = k.post ? 'Na trave' : 'Para fora', sub = 'Essa não conta. Vem de novo';
    this.ui.narra(defesa(this.done, goal, 0, k), 450, pegou); this.ui.splash(T, sub, pegou ? 'good' : 'bad'); this.ui.hud(this); if (ev.length) setTimeout(() => this.ui.toasts(ev), 1100);
  }
  // Modo goleiro: cada defesa vale pontos e endurece a próxima cobrança
  finishGol(goal) {
    const s = this.ses, k = this.k, c = s.cob, K = this.keeper; s.kicks++; s.over = null; this.scale = 0.4; this.slow = 0.4; sfx.tenso = false; let r = null, vida = false; const lance = porUmFio(s, !goal, true, this.done === 'save');
    if (goal) { s.lives--; s.seq = 0; s.seco = (s.seco || 0) + 1; store.s.st.conceded++; store.save(); if (s.lives <= 0) s.over = true; sfx.groan(); vibra.faz('errou'); }
    else {
      s.goals++; s.stage++; s.seq = (s.seq || 0) + 1; s.seco = 0; vida = s.seq % VOLTA_G === 0 && s.lives < VIDAS_G; if (vida) s.lives++;
      r = goleiro.conta({ kmh: k.kmh, voo: Math.abs(K.hip.x - K.home), agarrou: this.ball.held, aposta: this.aposta && this.done === 'save', falta: c.falta, craque: c.craque, seq: s.seq, y: k.y, pegou: this.done === 'save' }); s.points += r.pts; s.coins += r.coins; const g = c.craque || s.seq % 5 === 0;
      if (this.done === 'save' && (lance || c.craque || Math.random() < 0.35)) voz.grito('#defendeu');
      if (lance || c.craque) sfx.paredao(); else { sfx.cheer(g ? 1.1 : 0.8); if (s.seq > 1) sfx.palmas(1.8); } vibra.faz(g ? 'vitoria' : 'gol'); this.world.excite(1); this.fx.confetti([store.s.equip.gkA, store.s.equip.gkB, '#fff'], g ? 240 : 90); this.world.board({ big: 'DEFENDEU!', flash: true }); this.telaoLater = 2;
    }
    this.ui.narra(lance?.fala || defesa(this.done, goal, s.seq, k, c), 450, lance?.forte); const como = `${Math.round(k.kmh)} km/h, ${SHOTS[k.type].name.toLowerCase()}`;
    this.ui.splash(goal ? 'Gol deles' : c.craque ? 'Parou o craque!' : this.done !== 'save' ? (k.post ? 'Na trave!' : 'Para fora!') : this.aposta ? 'Adivinhou!' : this.ball.held ? 'Agarrou!' : 'Que defesa!', vida ? `${como}. Uma vida voltou!` : goal && s.lives === 1 ? `${como}. Última vida` : como, goal ? 'bad' : 'good', r); this.ui.hud(this); if (r?.ev.length) setTimeout(() => this.ui.toasts(r.ev), 1000);
  }
  // o grito da torcida combina com o que aconteceu; fora de casa, só a minoria comemora
  grita(l, k, big) {
    const s = this.ses, t = l?.som; this.grande = !!(l?.forte || big); if (!k) { if (this.done === 'save' && (l || Math.random() < 0.5)) voz.grito('#defendeu'); } else if (k.gaveta) voz.grito('#gaveta', '#golaco'); else if (big) voz.grito('#golaco', '#gol2'); else if (Math.random() < 0.6) voz.grito('#gol', '#gol2');   // nem todo gol tem grito: cansa
    if (s.fora && !['decide', 'virada'].includes(t)) { sfx.cheer(0.5); if (k) sfx.vaia(0.7); else sfx.gasp(); return; }
    if (t) sfx[t](); else if (!k) { sfx.cheer(1); sfx.palmas(2); } else if (k.type === 'cavadinha') sfx.ole(); else if (k.gaveta) sfx.gaveta(); else sfx.cheer(big ? 1.15 : 0.95);
  }
  // Travessão: `k.goal` quer dizer que acertou, para a câmera, a comemoração e o placar seguirem o mesmo caminho
  finishTrave(k) {
    const s = this.ses, m = mede(this.path, this.ball.p, this.ev.bar), ok = m.acertou; k.goal = ok; k.trave = m; k.post = false; k.gaveta = false; k.wall = k.saved = false; k.big = ok && (m.cheio || this.dist > 27);
    s.seq = ok ? (s.seq || 0) + 1 : 0; s.seco = ok ? 0 : (s.seco || 0) + 1; if (ok) s.goals++; const r = travessao.conta(m, this.dist, s.seq, s.kind === 'trave'); k.pts = r.pts; s.points += r.pts; s.coins += r.coins; s.log.push(k); this.ui.narra(depois(k, { seq: s.seq }), 450); sfx.tenso = false;
    const c = [this.time().a, this.time().b, '#ffffff']; let sub = frase(m, this.ev.post);
    if (ok) {
      const vida = s.kind === 'trave' && s.seq % VOLTA === 0 && s.lives < VIDAS; if (vida) s.lives++; this.fx.flashBar(); this.fx.sparks(this.ball.p, 40, '#ffd21f'); this.world.excite(1); this.scale = 0.32; this.slow = 0.5; sfx.cheer(k.big ? 1.1 : 0.9); sfx.target(); vibra.faz('gol'); if (s.seq >= 2) sfx.palmas(2.2); this.fx.confetti(c, k.big ? 220 : 110); this.world.board({ big: 'TRAVESSÃO!', flash: true });
      sub = `${dec(this.dist)} metros${vida ? '. Uma vida voltou!' : m.cheio ? ', bem no meio da trave' : `, ${Math.round(k.kmh)} km/h`}`;
    } else if (m.falta < 0.35) { this.world.excite(0.5); sfx.gasp(); } else sfx.groan();
    this.ui.splash(ok ? (m.cheio ? 'Em cheio!' : 'No travessão!') : m.falta < 0.35 ? 'Quase!' : m.curta || this.ev.post ? 'Não valeu' : m.lado ? 'Para fora' : m.acima ? 'Por cima' : 'Por baixo', sub, ok ? 'good' : 'bad', r); this.advance(k); this.ui.hud(this); this.telaoLater = 2.2; if (r.ev.length) setTimeout(() => this.ui.toasts(r.ev), 1200);
  }
  // Atualiza o placar do modo após uma cobrança minha
  advance(k) {
    const s = this.ses; s.over = null;
    if (s.kind === 'pen' || s.kind === 'vivo') { s.so.me.push(k.goal); if (s.lig) liga(s).anota(s); }
    if (s.kind === 'carr') this.crFeito(k.goal ? 'g' : k.saved ? 'd' : 'f');
    if (s.kind === 'serie' || s.kind === 'trave' || s.kind === 'jogada') { if (k.goal) s.stage++; else s.lives--; if (s.lives <= 0) s.over = true; }
    if (s.kind === 'livre' && s.kicks >= 5) s.over = true;
    if (s.kind === 'amigo') {
      s.eu += k.goal ? 1 : 0; if (s.eu.length < N) amigo.anota(s);
      else { const d = s.am.d, v = d ? compara({ lances: s.eu, pts: s.points }, d) : 0; s.over = !d ? 'feito' : v > 0 ? 'win' : v < 0 ? 'lose' : 'empate'; s.envio = amigo.terminou(s, store.s.equip.name, this.time().a); s.envio.catch(() => {}); }
    }
    if (s.kind === 'dia') { s.eu += k.goal ? 1 : 0; const D = s.dd.ct ? copaTurma : dia; if (s.eu.length < N) D.anota(s); else { s.premio = s.dd.ct ? copaTurma.termina(s) : dia.conclui(s); s.over = s.goals >= 4 ? 'win' : 'feito'; } }
    if (s.lance) {   // estrela nova vale na hora: sair no meio não perde nada
      const n = k.nota.est, L = store.s.lances || {}, old = L[s.lance.id] || 0; s.left--; s.est = Math.max(s.est, n);
      if (n > old) { let c = 0; for (let i = old + 1; i <= n; i++) c += PREMIO[i]; store.s.lances = { ...L, [s.lance.id]: n }; s.coins += c; const ev = store.add(c, c * 0.8); store.save(); if (ev.length) setTimeout(() => this.ui.toasts(ev), 1300); }
      if (n === 3) s.over = 'win'; else if (s.left < 1) s.over = s.est ? 'win' : 'lose';
    }
    if (s.kind === 'sobre') this.avancaSobre(k);
    if (s.kind === 'desafio') { s.left--; const ok = k.serve; s.hit = ok; if (ok && s.ch.tipos) s.tipos.push(k.type); s.got = ok ? s.got + 1 : s.ch.row ? 0 : s.got; if (s.got >= s.ch.need) s.over = 'win'; else if (s.left < 1 || (!s.ch.row && s.left < s.ch.need - s.got) || (s.ch.row && s.left < s.ch.need - s.got)) s.over = 'lose'; }
  }
  avancaSobre(k) {
    const s = this.ses, c = s.ch, v = s.van; if (!k?.serve) { if (v.chance) { delete v.chance; s.aviso = 'A segunda chance salvou você'; } else s.lives--; if (s.lives <= 0) s.over = true; return; }
    s.got++; if (v.dobro > 0) { s.coins += k.coins; store.add(k.coins, 0); } if (s.got < c.need) return;
    const m = c.chefe ? 30 + s.stage * 4 : 3 + Math.round(s.stage / 2); s.coins += m; store.add(m, m); for (const x of Object.keys(v)) if (--v[x] <= 0) delete v[x]; s.stage++; s.ch = null; s.passou = c; if (c.chefe) s.escolha = sorteia(s);
  }
  // relógio dos desafios: só corre enquanto a pessoa mira
  relogio(dt) {
    const s = this.ses; if (!(s.tempo > 0)) return; const era = Math.ceil(s.tempo); s.tempo -= dt; const n = Math.max(0, Math.ceil(s.tempo)); if (n !== era) { this.ui.relogio(n); if (n && n < 6) sfx.tick(1); } if (s.tempo > 0) return;
    this.cancel(); s.tempo = 0; sfx.whistle(1); if (s.kind !== 'vivo') this.ui.splash('Acabou o tempo', 'O relógio corre enquanto você mira', 'bad'); s.over = null; if (s.kind === 'vivo') this.vvTempo(); else if (s.kind === 'sobre') this.avancaSobre(null); else if (s.kind === 'carr') { this.crFeito('f'); this.crSai(); } else s.over = 'lose'; this.ui.hud(this); this.go('sim'); this.ui.phase('sim'); this.simT = 1.6;
  }
  recorde() { if (this.ses?.kind === 'sobre') return sobrevive.s().rec; return this.ses?.kind === 'trave' ? travessao.s().rec : this.ses?.kind === 'gol' ? goleiro.s().rec : this.ses?.kind === 'jogada' ? jogadas.s().rec : store.s.st.bestSeries; }
  // clima do estádio antes da cobrança: decisão cala os tambores, sequência boa levanta a torcida
  clima() {
    this.bate = 0.5; this.pulso = 0;
    this.pulou = this.grande = false; const m = momento(this), s = this.ses; s.mom = m.t; this.pressao = s.aula == null && m.pressao; sfx.tenso = this.pressao ? 2 : m.decisivo; sfx.tension(this.pressao ? -0.14 : m.decisivo ? 0.12 : clamp(0.35 + m.seq * 0.09 - m.seco * 0.05, 0.18, 0.8)); this.world.animo = m.decisivo ? 0.02 : clamp(0.08 + m.seq * 0.07, 0.04, 0.42);
    if (this.defTurn) { if (s.fora) sfx.canto(0.4, hinoDe(s.team)); else if (!s.cob || s.cob.craque) sfx.vaia(0.8); } else if (s.fora) sfx.vaia(0.8); else if (m.seq >= 3 && !m.decisivo) sfx.canto(0.4); this.ui.narra(antes(this, m), Math.max(700, voz.resta() + 150));   // com o passo mais rápido, a frase da vez espera a do lance anterior acabar
  }
  // Lance que decide: a borda da tela escurece, o coração bate e a imagem pulsa de leve com ele. Com o dedo na bola bate mais depressa, mas a imagem fica firme para não mexer na mira
  aperta(real) {
    const on = !!this.pressao && !!this.ses && !this.done && ['aim', 'run', 'fly', 'defAim', 'defRun', 'defFly'].includes(this.phase); if (on !== this.apertou) { this.apertou = on; this.ui.aperta(on); } this.pulso = on ? this.pulso * Math.exp(-6 * real) : 0; if (!on || this.paused) return;
    this.bate -= real; if (this.bate <= 0) { this.bate = this.g || /Run|run|ly/.test(this.phase) ? 0.62 : 0.98; sfx.coracao(this.g ? 1 : 0.85); if (!CALMO()) this.pulso = 1; }
  }
  chega() { if (CALMO()) return; const a = this.aimP, d = a.p.clone().sub(a.l).setY(0).normalize(); this.cs = { p: a.p.clone().addScaledVector(d, 1.7).add(V(0, -0.35, 0)), l: a.l.clone(), f: a.f + 5 }; this.move(a.p, a.l, a.f, 1.5); }
  soOver(so = this.ses.so) { const { me, op } = so, a = me.filter(Boolean).length, b = op.filter(Boolean).length, n = me.length, m = op.length; if (n <= 5 && m <= 5) { if (a > b + (5 - m) || b > a + (5 - n)) return a > b ? 'win' : 'lose'; } if (n >= 5 && n === m && a !== b) return a > b ? 'win' : 'lose'; return null; }
  after(skip) {
    const s = this.ses, k = this.k; if (!s || this.phase !== 'result' || this.ui.busy) return;   // chamado a cada quadro: com a troca de cena já pedida, começaria outro replay por baixo dela e a cobrança seguinte travava
    if (s.demo) { s.demo = false; this.rec = []; return this.ui.wipe(() => this.setup()); } if (s.aula != null) { this.last = this.meta = null; return this.ui.aulaPassa(this); } const def = this.defTurn, rs = this.aoVivo ? 'never' : store.s.set.replay;
    if (!skip && !this.replayed && (rs === 'always' ? !def || this.done === 'save' : rs === 'best' && (def ? this.defesaca() : k?.goal && (k.big || k.gaveta || k.under)))) { this.replayed = true; return this.startReplay(true); }
    this.last = this.rec; this.lastDef = def; this.meta = { jg: this.jg, bp: this.bp, yaw: this.me.yaw, wall: this.wall, k: this.okId, info: this.legenda() }; if (!def && (k?.goal || k?.serve) && this.rec.length > 9 && (k.pts || 0) >= (s.golaco?.pts ?? -1)) s.golaco = { rec: this.rec, pts: k.pts || 0, ...this.meta }; if (['pen', 'vivo', 'dois'].includes(s.kind)) s.over = this.soOver(); if (s.kind === 'carr') this.crSai(); if (s.over) return this.end();
    if (s.escolha) { this.phase = 'over'; return this.ui.sbEscolhe(s, (v) => { s.escolha = null; aplica(s, v); this.ui.wipe(() => this.setup()); }); } this.ui.wipe(() => this.setup(), !this.aoVivo);
  }
  end() {
    const s = this.ses; if (s.kind === 'dois' && s.over === 'lose') { this.dsTroca(); s.over = 'win'; }   /* quem ganhou é quem comemora */ this.go('over'); sfx.whistle(3); let ev = [], bonus = 0; const S = store.s.st;
    if (s.kind === 'pen') { if (s.lig) { s.fimLig = liga(s).conclui(s); bonus = s.fimLig.moedas; } if (s.over === 'win') { S.wins++; if (s.level === 4) S.lenda++; if (s.level > 2) S.duras++; if (store.s.set.defend && s.so.op.length > 2 && !s.so.op.includes(true)) S.limpas++; bonus ||= Math.round(40 * LEVELS[s.level].mult); ev.push(...store.track('win'), ...store.track(this.time().div === SEL ? 'winSel' : ''), ...store.track(s.lig ? 'winLig' : ''), ...store.track(s.cup != null || s.copa ? 'winCopa' : '')); if (s.cup != null && s.cup === CUP.length - 1) { S.cups++; bonus += 400; } } else { S.losses++; bonus ||= CONSOLO; } }
    if (s.kind === 'vivo') { this.vvDespacha(); if (this.defTurn) this.aimCam(true); this.vvConta(s.over); aovivo.terminou(); if (s.over === 'win') { ev.push(...store.track('win')); bonus = s.wo && this.vvN() < 4 ? 0 : 60; } else bonus = s.over === 'lose' && !s.wo ? 20 : 0; }
    if (s.kind === 'carr') { const f = (s.fimCr = s.tr ? carreira.treina(s.tr.ok) : carreira.conclui(s.cr)); if (f.win) ev.push(...store.track('win')); bonus = f.moedas || 0; s.over = (s.tr ? s.tr.ok > 1 : f.win) ? 'win' : 'fim'; if (f.tit || f.liga) s.campeao = `${this.time().name} é campeão`; }
    if (s.kind === 'serie') { bonus = 8 * (s.stage - 1); s.record = s.stage > S.bestSeries; S.bestSeries = Math.max(S.bestSeries, s.stage); S.bestScore = Math.max(S.bestScore, s.points); }
    if (s.kind === 'trave') s.record = travessao.fim(s); if (s.kind === 'gol') s.record = goleiro.fim(s); if (s.kind === 'jogada') s.record = jogadas.fim(s); if (s.kind === 'sobre') s.record = sobrevive.fim(s);
    if (s.ch?.ev && s.over === 'win') { ev.push(...store.track('chs')); s.faseNova = !eventos.meu({ e: { id: s.ch.ev }, de: s.edicao }).s[s.ch.i]; bonus = eventos.conclui(s); } else if (s.kind === 'desafio' && s.over === 'win') { ev.push(...store.track('chs')); const c = s.ch, stars = estrelas(c, c.tempo ? s.tempo : s.left), old = store.s.challenges[c.id] || 0; s.stars = stars; bonus = old ? (stars > old ? Math.round(c.prize * 0.25) : 10) : c.prize; store.s.challenges[c.id] = Math.max(old, stars); }
    if (s.kind === 'amigo') bonus = s.over === 'win' ? Math.round(40 * LEVELS[s.level].mult) : CONSOLO;
    if (s.kind === 'dia') bonus = s.premio;
    if (bonus) { ev.push(...store.add(bonus, bonus * 0.8)); s.coins += bonus; } s.bonus = bonus; s.pacotes = album.partida(s); s.premios = store.premios(); ev.push(...s.premios, ...store.achieve()); store.save(); const win = s.over === 'win' || !!s.record; if (s.fimLig?.fim?.pos === 1) this.dress();
    sfx.tenso = false; if (win) { sfx.cheer(1); sfx.canto(1.4); vibra.faz('vitoria'); this.world.excite(1); this.fx.confetti([this.time().a, this.time().b, '#fff'], 300); if (!(this.ab?.w > 0.5 || (this.ab && this.mood?.mais))) this.mood = { id: this.festaId || store.s.equip.celeb, t: 0 }; } else this.abFim();
    if (this.soGol || (s.kind === 'carr' && s.q === 'g' && !s.campeao)) { this.keeper.reset({ mode: 'pen', ball: PEN }); this.me.group.visible = false; this.keeper.home = 0; this.kmood = { id: win ? this.minhaDefesa() || 'vibra' : 'triste', t: 0 }; this.ball = makeBall({ x: 0.9, y: R, z: 1.4 }); this.setWall([]); this.phase = 'over'; this.warnOff(); this.show(); this.opp.group.visible = this.me.group.visible = false; if (this.opK) this.opK.group.visible = false; this.myK.group.visible = true; this.golCam(true); this.ui.over(this, win); if (ev.length) setTimeout(() => this.ui.toasts(ev), 700); return; }
    this.phase = 'over'; this.me.group.visible = true; if (this.opp) this.opp.group.visible = false; if (s.fimLig?.campeao || s.campeao) { this.abFim(); this.festa(); this.ui.over(this, win); setTimeout(() => this.ses === s && this.ui.toasts(ev), 5600); return; } if (win && !this.ab) this.abComeca(); const a = this.me.group.position; this.kt = this.kt > 0.6 ? this.kt : 0.9; this.move(V(a.x + 1.4, 1.35, a.z - 4.6), V(a.x, 1.05, a.z), 40, 2.4); this.ui.over(this, win); if (ev.length) setTimeout(() => this.ui.toasts(ev), 700);
  }

  // ───── replay ─────
  snap() { if (this.kt > 5) return; const b = this.ball.p, K = this.keeper, c = (v) => ({ x: v.x, y: v.y, z: v.z }); this.rec.push({ t: this.kt, b: c(b), q: this.bq.clone(), s: this.ball.scored, m: !!(this.ball.touchT || this.ball.held), w: this.wall.map((m) => m.y || 0), k: { hip: c(K.hip), phi: K.phi, ...(({ hl, hr, fl, fr, est, s, arco, m }) => ({ hl: c(hl), hr: c(hr), fl: c(fl), fr: c(fr), est, s, arco, m }))((K.state === 'dive' && K.vi) || K), state: K.state, dive: K.dive && { t: K.dive.t } } }); if (this.aoVivo && this.defTurn) this.vvGrava(); }
  legenda() { const k = this.k; if (k && this.defTurn && this.done === 'save') return { titulo: this.ball.held ? 'Agarrou!' : 'Que defesa!', linha: `${(this.ses?.J ? this.ses.J[this.ses.vez].n : store.s.equip.name) || 'Eu'} pegou chute de ${Math.round(k.kmh)} km/h` }; return k && { trave: !!k.trave, titulo: k.trave ? (k.goal ? 'No travessão!' : 'Quase!') : k.goal ? (k.gaveta ? 'Na gaveta!' : k.big ? 'Golaço!' : 'Gol!') : k.serve ? 'No travessão!' : k.saved ? 'Defendeu!' : k.post ? 'Na trave!' : 'Para fora', linha: `${store.s.equip.name || 'Eu'}, ${SHOTS[k.type].name.toLowerCase()} a ${Math.round(k.kmh)} km/h` }; }
  // defesa que merece replay mesmo em "só os melhores": no canto, com voo longo ou em chute muito forte. No modo goleiro dá perto de metade delas
  defesaca() { const k = this.k; return this.done === 'save' && !!k && (k.corner > 0.35 || k.kmh > 108 || Math.abs((this.rec.find((r) => r.m)?.k.hip.x ?? 0) - (this.keeper.home || 0)) > 1.9); }
  // o que o goleiro faz depois do lance. No gol sofrido, o meu varia a cada vez e o adversário segue o jeito dele; com barreira, às vezes sobra para ela
  // comemoração tocada depois do gol: troca na hora, sem mudar a que está em uso no Vestiário
  festeja(id) { if (!this.k || !(this.k.goal || this.k.serve) || this.defTurn || !store.festas().includes(id)) return; this.festaId = id; if (this.phase === 'result') { this.mood = { id, t: 0 }; this.t = 0; this.follow = 'me'; this.follow0 = true; if (ENTRA[id] && !this.ab) this.abComeca(); else this.abEntra(); } }
  minhaDefesa() { const id = store.s.equip.defesa; return id === 'jeito' ? null : id; }
  reage() {
    const gol = this.k.goal || this.k.serve, meu = this.defTurn || this.phase === 'defFly', n = this.ses?.kicks || 0, J = !meu && JEITOS[this.keeper.jt];
    if (meu && !gol && !this.ball.held && this.minhaDefesa()) return { t: 0.25, id: this.minhaDefesa() };
    return { t: meu ? 0.25 : 0, id: gol ? (this.wall.length && n % 2 ? 'bronca' : J ? J.perde : ['chao', 'triste', 'cintura'][n % 3]) : this.ball.held ? 'segura' : J ? J.mood : this.k.kmh > 90 ? 'ruge' : 'vibra' };
  }
  // Transmissão do gol: a batida, a bola viajando, a volta no tempo para ver a rede bem devagar por outro ângulo e, por fim, o goleiro. Cada plano vai de um instante a outro da gravação, a uma velocidade
  // Os quatro ângulos da rede se revezam, para dois gols seguidos não terem a mesma câmera
  planos(r, fim) {
    const g = r.rec.find((x) => x.s)?.t; if (g == null) return this.planosDefesa(r, fim); const T0 = Math.max(0.12, g - 0.2), p = r.rec.find((x) => x.t >= g).b;
    r.lado = Math.sign(p.x) || r.side; r.tv = (this.tvN = (this.tvN || 0) + 1) % 4;
    return [{ ate: 0.12 }, { ate: Math.min(fim, g + 0.16), v: 0.55 }, { de: T0, ate: Math.min(fim, g + 0.5), v: 0.17, tv: true }, ...(this.grava ? [] : [{ goleiro: 1.5 }])];
  }
  // Defesa: a batida, o chute até a mão, a volta no tempo para ver o toque bem devagar e o goleiro comemorando. r.mao é o instante do toque
  planosDefesa(r, fim) {
    const h = r.rec.find((x) => x.m)?.t; if (h == null) return null; const L = r.rec.filter((x) => x.t <= h), q = L[L.length - 1]; r.mao = h; r.chase = true; r.lado = Math.sign(q.b.x - q.k.hip.x) || r.side; r.tv = (this.tvD = (this.tvD || 0) + 1) % 3;
    return [{ ate: Math.min(0.12, h) }, { ate: Math.min(fim, h + 0.12), v: 0.55 }, { de: Math.max(0.05, h - 0.2), ate: Math.min(fim, h + 0.32), v: 0.19, tv: true }, ...(this.grava ? [] : [{ goleiro: 1.5 }])];
  }
  tomadaDefesa(r, p, u, K) { // câmera do toque: 0 de frente e baixa, 1 na linha do gol, 2 por trás da rede. Mira entre a bola e o corpo, para caber a esticada inteira
    const s = r.lado, pe = this.w < this.h ? 9 : 0, c = K.hip, m = lerp(c.x, clamp(p.x, c.x - 2, c.x + 2), 0.6), a = V(m, Math.max(0.55, lerp(c.y, Math.min(p.y, 2.4), 0.5)), Math.max(0.1, c.z));
    return [[V(a.x - s * (1.1 - 0.5 * u), 0.6, 5 - 0.5 * u), a, 35 + pe], [V(a.x + s * (3.7 - 0.3 * u), 1.25, 2.3 - 0.4 * u), a, 36 + pe], [V(a.x + s * (0.8 - 0.5 * u), 1.7, -4.6), a, 36 + pe]][r.tv];
  }
  tomada(r, p, u) { // câmera da rede: 0 atrás dela, 1 de cima, 2 no canto de dentro do gol, 3 na linha. u: 0 a 1 ao longo do plano
    const s = r.lado, pe = this.w < this.h ? 8 : 0, q = V(p.x, p.y, p.z), a = V(p.x * 0.9, Math.max(0.35, p.y * 0.85), Math.max(p.z, -1.5)); a.lerp(q, 0.4);
    return [[V(p.x * 0.7 - s * (0.9 - 0.5 * u), 1.15 + p.y * 0.25, -4.75), a, 39 + pe], [V(p.x * 0.55 - s * 0.5 * u, 4.5 - 0.3 * u, -4.3), V(p.x * 0.85, Math.min(p.y, 1.3) * 0.8, -0.75), 37 + pe], [V(-s * (3.3 - 0.35 * u), 0.32 + 0.12 * u, -1.45), a, 37 + pe], [V(s * (5.4 - 0.4 * u), 1.05, 0.55), V(p.x * 0.85 + s * 0.3, p.y * 0.8 + 0.15, Math.max(p.z * 0.7, -1)), 36 + pe]][r.tv];
  }
  // gol: replay guardado do melhor gol, chamado da tela de fim
  startReplay(auto, gol) {
    const rec = gol ? gol.rec : auto ? this.rec : this.last; if (!rec || rec.length < 10) return; const d = !gol && (auto ? this.defTurn : this.lastDef); if (d && !(auto && this.done === 'save')) return; this.rep = { rec, auto, def: d, reacao: auto && this.kmood?.id, info: gol ? gol.info : auto ? this.legenda() : this.meta?.info, fim: gol && { kt: this.kt, mood: this.mood }, back: this.phase, t: -0.32, end: Math.min(rec[rec.length - 1].t, (rec.find((r) => r.s)?.t ?? rec[rec.length - 1].t) + 1.1), cam: 0, side: rec[0].b.x > 0 ? -1 : 1, chase: Math.random() < 0.5 }; if (rec[0].t < -0.8) Object.assign(this.rep, { cab: true, t: Math.max(rec[0].t, -0.9) }); if (this.k && auto === undefined) this.rep.back = this.phase; this.world.paraRede();
    if (!auto && (gol || this.meta)) { const m = gol || this.meta; if (m.jg) { this.jgFx(); this.jg = m.jg; this.jgVeste(m.jg); this.me = m.jg.o.k; this.me.yaw = m.yaw; } else this.me.reset(m.bp, this.pe, m.yaw); this.wall = m.wall; this.setWall(m.wall); this.setOppKeeper(m.k); }
    this.festaMostra(false); this.ui.narra(''); this.fx.clear(); this.fx.setLock(null); this.mood = null; this.kmood = null; this.cur = null; this.go('replay'); this.show(); this.scale = 1; this.ui.phase('replay');
  }
  gravar() { const r = this.rep; const g = r.rec.find((x) => x.s)?.t; Object.assign(r, { t: r.cab ? -0.9 : -0.32, cam: 0, som: 0, chase: false, pl: null, no: 0, end: g == null ? r.end : Math.min(r.end, g + 0.6) }); this.kmood = null; this.bm.visible = true; this.world.paraRede(); this.cur = null; this.grava = new Gravador(this.canvas, r.info || { titulo: 'Replay', linha: store.s.equip.name || 'Na gaveta' }); this.resize(); }
  paraGravar() { this.grava = null; this.resize(); }
  // volta à tela de fim depois do vídeo do melhor gol
  voltaFim() { const f = this.rep?.fim; this.rep = null; this.fx.clear(); this.go('over'); this.show(); this.me.group.visible = true; this.kt = f?.kt ?? 1; this.mood = f?.mood || { id: 'triste', t: 0 }; if (this.fest) { this.setWall([]); this.ball = makeBall({ x: 1.15, y: 0.3 + R, z: 13.8 }); this.festaMostra(true); this.show(); } }
  endReplay() { const r = this.rep; if (!r) return; if (this.ui.vd) return this.ui.vdCancela(); this.rep = null; this.fx.clear(); if (r.auto) { this.go('result'); this.t = 9; this.after(true); } else this.ui.wipe(() => this.setup()); }
  runReplay(dt) {
    if (!this.rep) return; const r = this.rep, L = r.rec, near = r.t < 0.12 && !r.no, last = L[L.length - 1].t, z = this.cur?.b.z ?? 9; const sp = r.cab && r.t < -0.3 ? 0.75 : near ? 0.3 : z < 3.5 ? 0.24 : 0.62, fim = Math.min(r.end, last), P = (r.pl ??= this.planos(r, fim) || [{ ate: fim }]);
    let W = P[r.no ||= 0]; const era = r.t, alvo = W.goleiro ? r.t : W.ate; r.v = W.goleiro ? 0.17 : W.v || sp; r.t = Math.min(r.t + dt * r.v, alvo); if (W.goleiro) W.goleiro -= dt;
    if ((W.goleiro ? W.goleiro <= 0 : r.t >= alvo) && r.no < P.length - 1) { W = P[++r.no]; r.cam = 0; if (W.de != null) { r.t = W.de; r.som = 2; this.world.paraRede(); this.fx.clear(); } if (W.goleiro && r.mao != null) { this.fx.clear(); this.bm.visible = r.reacao === 'segura'; } if (W.goleiro) this.kmood = { id: r.mao != null ? r.reacao || (JEITOS[r.def ? '' : this.keeper.jt]?.mood ?? 'vibra') : JEITOS[this.keeper.jt]?.perde || 'triste', t: 1.15 }; } if (era < 0 && r.t >= 0) sfx.kick(0.8); if (era < r.mao && r.t >= r.mao) { sfx.save(r.som === 2 ? 9 : 18); if (r.som !== 2 && r.def) sfx.cheer(0.8); } let i = 1; while (i < L.length - 1 && L[i].t < r.t) i++; const a = L[i - 1], b = L[i], k = clamp((r.t - a.t) / (b.t - a.t || 1)), m = (p, q) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), z: lerp(p.z, q.z, k) });
    const K = {}; for (const n of ['hip', 'hl', 'hr', 'fl', 'fr']) K[n] = m(a.k[n], b.k[n]); K.phi = lerp(a.k.phi, b.k.phi, k); K.state = a.k.state; Object.assign(K, { est: a.k.est, s: a.k.s, arco: lerp(a.k.arco || 0, b.k.arco || 0, k), m: lerp(a.k.m || 0, b.k.m || 0, k) }); K.dive = a.k.dive && b.k.dive ? { t: lerp(a.k.dive.t, b.k.dive.t, k) } : a.k.dive;
    this.cur = { b: m(a.b, b.b), s: a.s }; if (a.s && r.som !== 1 && r.som !== 3) { const de = r.som === 2; r.som = de ? 3 : 1; sfx.net(de ? 4 : 8); if (!de) sfx.cheer(0.9); } this.bq.slerpQuaternions(a.q, b.q, k); this.wall.forEach((w, j) => { w.y = lerp(a.w[j] || 0, b.w[j] || 0, k); }); const p = this.cur.b, S = r.side;
    if (W.tv) { const u = clamp((r.t - W.de) / (W.ate - W.de)), c = r.mao != null ? this.tomadaDefesa(r, p, u, K) : this.tomada(r, p, u); if (r.cam !== 4) { r.cam = 4; this.cut(...c, 5); } else this.move(...c, 5); }
    else if (W.goleiro) { const pega = r.reacao === 'segura', x = pega ? (K.hip.x + p.x) / 2 : K.hip.x, y = pega && K.hip.y < 0.6 ? 0.55 : 1.15; if (r.cam !== 5) { r.cam = 5; this.cut(V(x * 0.7 + S * 1.5, 1.3, 4.5), V(x, y - 0.1, 0.2), this.w < this.h ? 37 : 30, 1.2); } else this.move(V(x * 0.7 + S * 1.1, 1.3, 3.9), V(x, y, 0.2), this.w < this.h ? (pega ? 37 : 32) : 26, 1.2); }
    else if (near) { if (r.cam !== 1) { r.cam = 1; const q = L[0].b; if (r.cab) { const c = L.find((x) => x.t >= 0)?.b || q; this.cut(V(c.x + S * 2.7, 1.5, c.z - 3.4), V(c.x, 1.5, c.z + 0.2), 50); } else this.cut(V(q.x + S * 2.6, 0.55, q.z - 2.8), V(q.x, 0.75, q.z + 0.5), 44); } } else if (p.z > 3.6 || r.chase) { if (r.cam !== 2) { r.cam = 2; this.cut(V(p.x * 0.9 + S * 0.7, p.y + 0.6, p.z + 2.9), V(p.x, p.y, p.z - 2), 48); } this.move(V(p.x * 0.96 + S * 0.7, Math.max(0.5, p.y + 0.35), Math.max(p.z + 2.6, 2.2)), V(lerp(p.x, p.x * 0.9, 0.5), p.y * 0.8 + 0.25, p.z - 3), 48, 9); } else { if (r.cam !== 3) { r.cam = 3; this.cut(V(S * 5.4, 1.5, -3.6), V(p.x, p.y, p.z), 46); } this.move(V(S * 5.2, 1.6, -3.4), V(p.x * 0.8, lerp(p.y, 1.1, 0.4), Math.max(p.z, -1)), 42, 6); }
    this.drawActors(dt, r.t, K); if (r.no < P.length - 1 || (W.goleiro ? W.goleiro > 0 : r.t < W.ate) || r.parado) return; if (this.grava) { r.parado = true; this.ui.vdFim(); } else this.endReplay();
  }

  // ───── laço principal ─────
  drawActors(dt, kt, K) { if (this.rep?.def) { this.opp.update(this.clock, kt, null); this.myK.update(K, this.clock, this.kmood); this.men.forEach((m, i) => { if (i < this.wall.length) m.update(this.wall[i], this.clock); }); return; } this.me.update(this.clock, kt, this.mood); if (this.opK?.group.visible) this.opK.update(K || this.keeper, this.clock, this.kmood); this.men.forEach((m, i) => { if (i < this.wall.length) m.update(this.wall[i], this.clock); }); if (this.jg) this.jgDesenha(dt, kt); }
  spin(dt) { const w = this.ball.w, a = Math.hypot(w.x, w.y, w.z); if (a > 0.01) { Q1.setFromAxisAngle(A1.set(w.x / a, w.y / a, w.z / a), Math.min(a, 55) * dt); this.bq.premultiply(Q1).normalize(); } }
  simulate(dt, def) {
    // na demonstração, o goleiro espera a bola chegar perto para pular: numa falta, quem pula no chute já caiu quando ela chega. E a bola não escapa da luva (err em setupDef): "foi assim" não pode terminar em gol
    this.ft += dt; this.kt += dt; this.acc += dt; const b = this.ball, K = this.keeper; let n = 0; if (def && this.ses.demo && K.state === 'ready') { const e = arrival(b); if (e && e.tt < 0.55) K.diveTo(e.x, e.y, b, { ...this.D, noise: 0, help: 1 }); } while (this.acc >= DT * 2 && n++ < 60) { this.acc -= DT * 2; const h = DT * 2; if (!def || K.state !== 'none') K.update(h, b); const live = this.ses.willJump && (!def || !!this.ses.cob); this.jt = (this.jt || 0); for (const m of this.wall) { const t = this.ft - this.acc - m.delay; m.y = (live || m.marca) && !m.para && t > 0 ? Math.max(0, 3.05 * t - 4.9 * t * t) : 0; } step(b, DT, this.W); step(b, DT, this.W); if (b.held) { const H = K.hl, G = K.hr; b.p.x = (H.x + G.x) / 2; b.p.y = Math.max(R, (H.y + G.y) / 2); b.p.z = (H.z + G.z) / 2 + 0.08; } } this.spin(dt);
  }
  frame(raw) {
    if (this.medindo || this.caiu) return;
    if (this.grava) { raw = this.grava.passo(raw); if (!raw) return; }   // gravando, o jogo anda no ritmo do vídeo
    const real = Math.min(raw, 0.05); this.adapt(raw); if (this.paused) { this.render(real); return; } if (this.slow > 0) { this.slow -= real; if (this.slow <= 0 && this.scale < 1) this.scaleT = 1; } if (this.scaleT) { this.scale = damp(this.scale, 1, 5, real); if (this.scale > 0.97) { this.scale = 1; this.scaleT = 0; } }
    const dt = real * this.scale * this.impTempo(real); this.clock += dt; this.t += dt; const ph = this.phase;
    this.aperta(real); this.ui.festas();
    if (this.telaoLater > 0) { this.telaoLater -= real; if (this.telaoLater <= 0) this.telao(); } if (this.mood) this.mood.t += dt; if (this.kmood) this.kmood.t += dt; let live = false;
    if (ph === 'menu') {
      const yaw = this.menuPose(real), T = this.menuCam; if (T === 'keeper') { const K = this.keeper; if (!this.mk || this.mkId !== store.s.equip.keeper) { this.mk = new Keeper(); this.mk.reset({ mode: 'pen', ball: PEN }); this.mkId = store.s.equip.keeper; } this.mk.home = 0; this.mk.z = 14; this.mk.hip.z = 14; this.mk.update(dt || 0.001, null); const D = this.demoT?.tipo === 'defesa' && this.demoT; if (D) { D.t += dt; if (D.t > 4.2) { D.t = 0; D.n = !D.n; } } this.myK.update(this.mk, this.clock, D ? { id: D.id === 'jeito' ? (D.n ? 'ruge' : 'vibra') : D.id, t: 0.4 + D.t } : null); const g = this.myK.group; g.position.set(14 * -Math.sin(yaw - 0.25), 0, 14 - 14 * Math.cos(yaw - 0.25)); g.rotation.y = yaw - 0.25; this.me.group.visible = false; this.bm.visible = false; }
      else if (T === 'cfg') { this.keeper.update(dt || 0.001, null); this.kt = null; this.mood = this.kmood = null; this.drawActors(dt, null); this.bm.position.set(this.bp.x, R, this.bp.z); }
      else if (T === 'gol') { this.armYaw = null; this.me.group.visible = false; }   // a bola é de mostraFesta
      else if (T === 'acao') { this.armYaw = null; this.mostraAcao(dt, yaw); }
      else if (T === 'emba' && this.em) {
        const e = this.em; this.demoT = null; this.armYaw = null; this.me.group.visible = this.bm.visible = true; for (let i = 0; i < 4; i++) { const o = e.anda(real / 4); if (o) this.ui.emEvento(o, e); }
        const k = clamp(e.tt / e.T), de = e.lado ? -1 : 1, lado = lerp(de, -de, smooth(k)), b = this.me.embaixa(0, 14, yaw, lado, e.y, e.up[1], e.up[0], lado * 0.05); this.bm.position.set(b.x, b.y, b.z); if (!e.parado && e.y > CHAO) { Q1.setFromAxisAngle(A1.set(1, 0.2, 0).normalize(), -dt * 6); this.bm.quaternion.premultiply(Q1); }
        const c = this.proj(b), q = this.proj({ x: b.x, y: b.y + R, z: b.z }); this.ui.emAro(c, Math.abs(c.y - q.y), e.estado === 'caiu' || e.parado ? 0 : e.perto(), ajuda(e.n));
      }
      else if (['crest', 'head', 'neck', 'legs'].includes(T)) { this.demoT = this.armYaw = null; this.me.group.visible = true; this.bm.visible = false; this.me.posa(this.clock, 0, 14, yaw - (T === 'head' || T === 'neck' ? 0.02 : 0.3)); }
      else if (T === 'arms' || T === 'pulso') { this.demoT = null; this.me.group.visible = true; this.bm.visible = false; this.armYaw = damp(this.armYaw ?? yaw, T === 'pulso' ? 1.25 : { captain: -1 }[store.s.equip.extra] ?? (store.s.equip.extra.includes('captain') ? -0.6 : -0.1), 6, dt); this.me.showArms(this.clock, 0, 14, this.armYaw + this.spinY); }
      else { this.armYaw = null; this.me.group.visible = T !== 'ball'; this.bm.visible = true; const b = T === 'boots' ? this.me.juggle(this.clock * 0.6, 0, 14, yaw) : this.me.juggle(this.clock, 0, 14, yaw); if (T === 'ball') { this.bm.position.set(0, 0.85, 14); Q1.setFromEuler(E1.set(0.35, this.clock * 0.7 + this.spinY, 0)); this.bm.quaternion.copy(Q1); } else { this.bm.position.set(b.x, b.y, b.z); Q1.setFromAxisAngle(A1.set(1, 0.2, 0).normalize(), -dt * 6); this.bm.quaternion.premultiply(Q1); } }
      if (T !== 'cfg') this.world.focus({ x: this.segue?.x || 0, z: 13 + (this.segue?.z || 0) });
    }
    if (ph === 'aim' || ph === 'sim') {
      if (ph === 'aim' && this.ses.tempo > 0 && !this.ui.busy) this.relogio(real);
      if (ph === 'aim') this.abPrepara(real);
      if (ph === 'aim' && this.intro > 0 && !this.ui.busy && (this.intro -= real) <= 0) this.fimIntro();
      if (ph === 'aim' && this.ses.demo && !(this.intro > 0) && !this.ui.busy && this.t > 1.1) return this.mostraLance();
      this.keeper.update(dt, null); this.kt = null; this.samba(); this.drawActors(dt, null); if (this.g) { this.read(real); } if (this.in && this.g) { const as = this.ses.ch?.cego ? 'cego' : this.bal ? 'full' : store.s.set.assist, f = { cego: 0.07, full: 1, part: 0.5, min: 0.22 }[as] ?? 1; /* no travessão, a linha é completa e igual para todos */ this.fx.showAim(this.in.pts, f, this.in.land, this.in.Q.q, this.cam, this.clock, this.in.target.y < 4 && as !== 'min' && as !== 'cego' ? (this.in.mira ? { ...this.in.target, x: this.in.mira.x, y: Math.max(R, this.in.mira.y) } : this.in.target) : null, Math.max(this.bal ? 0.2 : 0, spread(this.shot, this.in.Q.q, this.dist))); }
      if (ph === 'sim' && this.entre && !this.ui.busy) this.ui.crTick(real); if (ph === 'sim' && !this.entre && (this.simT -= real) < 0) { const s = this.ses; if (s.so) s.over = this.soOver(); if (s.over) this.end(); else this.ui.wipe(() => this.setup()), (this.simT = 99); }
    }
    if (this.jg && ph === 'aim') { if (this.jgEscolhe) { this.jgMarca(); this.jgLinha(); this.ui.jogPoe(this); } else if (!this.ui.busy) this.jgCorre(dt); }
    if (ph === 'passa') { this.jgPassa(dt); live = this.jg.p === 'cruza' && this.phase === 'passa'; }
    if (ph === 'run' && this.aoVivo && this.vvSegura()) { this.keeper.update(dt, null); this.vv.k0 = this.keeper.hip.x; this.drawActors(dt, -RUN); }
    else if (ph === 'run') { if (this.jg) this.jgCorre(dt); this.kt += dt; this.stepT -= dt; if (this.stepT < 0) { this.stepT = 0.19; sfx.step(); } this.keeper.update(dt, null); this.drawActors(dt, this.kt); this.snap(); if (this.kt >= 0) { this.kt = 0; this.launch(); } }
    if (ph === 'fly' || ph === 'result') {
      if (!this.defTurn) { if (this.aoVivo) this.vvToca(dt); else this.simulate(dt); live = !this.done; if (ph === 'fly' && !this.aoVivo) this.watch(dt); this.snap(); this.drawActors(dt, this.kt); const p = this.ball.p, a = this.aimP;
        if (ph === 'fly') { const k = clamp((this.bp.z - p.z) / this.bp.z), e = this.done ? 1 : k; const calmo = this.calmo, zEnd = this.w > this.h ? 7.5 : calmo ? 12 : 9.2, cp = V(lerp(a.p.x + this.sideX, p.x * 0.55, e * 0.42), lerp(a.p.y + 0.25, this.wall.length ? 2.7 : 1.7, e * 0.6), lerp(a.p.z, Math.min(a.p.z, zEnd), e * (calmo ? 0.55 : 0.86)));   // a câmera corre atrás da bola; com movimento reduzido no aparelho, só acompanha
          if (this.w < this.h && !calmo) { const m = this.me.group.position, L = Math.sign(this.sideX || 1); if (cp.z < m.z + 2.2 && (cp.x - m.x) * L < 1.05) cp.x = m.x + L * 1.05; } if (this.w > this.h) { const m = this.me.h.bones.hips.getWorldPosition(V(0, 0, 0)), dx = cp.x - m.x; if (cp.z > m.z - 0.4 && Math.abs(dx) < 1.7) cp.x = m.x + (this.sideX > 0 ? 1.7 : -1.7); }   // o batedor não tapa o gol
          if (this.done === 'goal' && !calmo && this.espR <= 0) this.move(cp, V(p.x * 0.82, lerp(0.75, p.y, 0.35), -1), this.w < this.h ? 44 : 24, 7);   // na rede: fecha na bola
          else this.move(...this.fit(cp, V(p.x * 0.7, 1.15, 0), lerp(a.f, a.f * 0.86, e), this.done ? null : p), 6);
          if (this.done) { this.endT += real; if (this.endT > this.pBola(false)) { this.defTurn = false; this.go('result'); this.scale = 1; this.slow = 0; const g = this.k.goal || this.k.serve; if (g) { this.mood = { id: this.festaId || store.s.equip.celeb, t: 0 }; this.kmood = this.reage(); this.follow = 'me'; if (this.k.goal && this.pGrande()) this.abComeca(); } else { this.mood = { id: 'triste', t: 0 }; this.kmood = this.done === 'save' ? this.reage() : null; this.follow = this.done === 'save' ? 'keeper' : 'me'; } this.follow0 = true; } } }
        else { this.abAnda(); const m = this.me.group.position, K = this.keeper.hip, c = this.follow === 'me' ? this.mood?.id === 'protesto' ? [V(m.x + 0.55, 1.55, m.z - 2.9), V(m.x, 1.42, m.z), 34] : this.mood?.id === 'biquinho' ? (([a, l]) => [V(m.x + 0.15 + l, 1.24, m.z - 2.9), V(m.x + l, 1.4 - a * 0.16, m.z), 33 + a * 9])(this.mood.mais ? [1 - smooth(this.mood.t - 1.45), 0.32 * (1 - smooth((this.mood.t - 0.8) / 0.5))] : [0, 0]) : [V(m.x + 1.3, 1.3, m.z - 4.4), V(m.x, 1.08, m.z), 40] : [V(K.x * 0.5 + 1.5, 1.15, 5.2), V(K.x, 0.8, 0.3), 38]; if (this.w < this.h) c[2] += 10; if (this.ab) c[2] += 5 * (this.ab.abre || 0); if (this.follow0) { this.follow0 = false; this.cut(...c, 5); } else this.move(...c, 5); if (this.t > this.pCena(false)) this.after(this.pulou); } }
      else { this.simulate(dt, true); this.snap(); this.drawDef(dt); if (this.t > this.pCena(true)) this.after(this.pulou); }
    }
    if (ph === 'defAim') { this.keeper.update(dt, null); this.kt = null; this.drawDef(dt); this.defWait -= dt; if (this.aoVivo) this.vvDefAim(); else if (this.defWait < 0) { this.fire(this.ses.tiro ? this.ses.tiro : this.ses.dh ? chuteD(this.ses.dh, !this.ses.demo, this.ses.nv) : this.ses.cob ? chute(this.ses.cob, this.bp, this.wall, this.world.wet) : aiShot(this.ses.nivDef ?? this.ses.level, this.bp), 0); sfx.whistle(1); } }
    if (ph === 'defRun') { this.kt += dt; if (this.voa) this.ball.p = { ...this.voa.em(clamp(this.kt + this.voa.T, 0, this.voa.T)) }; this.keeper.update(dt, null); this.drawDef(dt); this.snap(); if (this.kt >= 0) { this.kt = 0; this.launch(); } }
    if (ph === 'defFly') {
      this.simulate(dt, true); live = !this.done; this.watch(dt); this.snap(); this.drawDef(dt); const e = this.defGuess(); if (e && !this.done) { const m = this.fx.warn; m.visible = true; m.position.set(e.x, e.y, 0.05); m.scale.setScalar(0.34 + e.tt * 1.3); } else this.warnOff();
      if (this.done) { this.endT += real; if (this.endT > this.pBola(true)) { this.defTurn = true; this.go('result'); this.scale = 1; this.slow = 0; if (this.done === 'save' && this.ball.held && this.pressao && this.minhaDefesa()) this.ball = makeBall({ x: this.keeper.hip.x + (this.keeper.hip.x > 0 ? -0.9 : 0.9), y: R, z: 0.5 });   // pegou firme o que decidia: larga a bola e comemora
        this.kmood = this.k.goal || this.done === 'save' ? this.reage() : null; if (!this.aoVivo && this.kmood) { const pega = this.kmood.id === 'segura', K = this.keeper.hip, x = pega ? (K.x + this.ball.p.x) / 2 : K.x; const D = this.kmood.id === 'desliza' ? 1.6 : 0; /* vem deslizando: a câmera espera mais longe */ this.cut(V(x * 0.55 + 1.3, 1.2, 4.7 + D), V(x, 0.85, 0.2), this.w < this.h ? 43 : 35); this.move(V(x * 0.6 + 1, 1.2, 4.1 + D), V(x, K.y < 0.6 && pega ? 0.5 : ['taffa', 'desliza'].includes(this.kmood.id) ? 0.78 : 0.95, 0.2), this.w < this.h ? 38 : 31, 1.3); } } }   // corta para a frente: por trás do gol não se vê o rosto dele
    }
    if (ph === 'over' && this.soGol) { this.keeper.update(dt, null); this.myK.update(this.keeper, this.clock, this.kmood); this.golCam(); }
    else if (ph === 'over' && this.fest) this.festaAnda(dt);
    else if (ph === 'over') { this.kt += dt; this.me.update(this.clock, this.kt, this.mood || { id: 'triste', t: this.t }); this.abAnda(); const a = this.me.group.position, wide = this.w > this.h; this.move(V(a.x + 1.2 - (wide ? 1.3 : 0), 1.35 + (wide ? 0 : -0.4), a.z - 5), V(a.x - (wide ? 1.3 : 0), 1.0 - (wide ? 0 : 0.75), a.z), 40, 2.4); }
    if (ph === 'replay') { this.runReplay(real); live = true; }
    if (ph !== 'menu') { const p = ph === 'replay' && this.cur ? this.cur.b : this.ball.p; this.bm.position.set(p.x, p.y, p.z); this.bm.quaternion.copy(this.bq); this.world.updateNet(ph === 'replay' ? real * Math.min(0.35, (this.rep?.v || 0.24) * 1.15) : dt, p, ph === 'replay' ? this.cur?.s : this.ball.scored); }
    this.andaFesta(dt); this.fx.update(dt, this.cam, this.bm.position, ph === 'menu' ? this.menuCam === 'gol' && this.bm.visible && this.demoT?.t < 0.85 : live, this.clock); this.world.update(dt, this.cam); if (ph === 'menu' && this.ui.panelOpen) this.ui.mini?.passo(); this.render(real);
  }
  drawDef(dt) { this.opp.update(this.clock, this.kt, this.done && this.k ? { id: this.k.goal ? (this.aoVivo && this.ses.rival.celeb) || 'bracos' : 'triste', t: Math.max(0, this.kt - 0.75) } : null); this.myK.update(this.keeper, this.clock, this.kmood); this.men.forEach((m, i) => { if (i < this.wall.length) m.update(this.wall[i], this.clock); }); }
  // Dica visual de onde a bola vai chegar, com ruído que diminui conforme ela se aproxima
  get D() { const D = this.ses.cob?.D || entre(DEFEND, this.ses.nivDef ?? this.ses.level); if (!evoVale(this.ses)) return D; const e = evolucao.efeito('g', this.ses); return { ...D, pace: D.pace * e.pace, slow: D.slow * e.slow, noise: D.noise * e.noise }; }
  defGuess() { const D = this.D, b = this.ball; if (this.ft < D.see || b.p.z < 0.6 || b.touchT) return null; const e = arrival(b); if (!e) return null; const n = D.noise, u = clamp(e.tt / 0.5); return { x: e.x + Math.sin(this.sh.v.x * 90) * n * u, y: Math.max(0.12, e.y + Math.cos(this.sh.v.y * 70) * n * u), tt: e.tt }; }
  warnOff() { this.fx.warn.visible = false; }
  // que parte da tela o painel do menu deixa à vista: null = toda, 0 = nenhuma, senão [x, y, largura, altura]. Só vale depois que o painel para de se mexer
  janela() {
    const p = document.getElementById('panel'); if (this.phase !== 'menu' || p.hidden || this.grava) return (this.jan = null); const c0 = p.className + p.hidden, t = performance.now(); if (this.jan?.c !== c0) this.jan = { t: 0, c: c0 }; const J = this.jan; if (t - J.t < 200) return J.v ?? null; J.t = t;
    const q = !p.hidden && !this.ui.amp && p.getBoundingClientRect(), k = q ? [q.left, q.top, q.right, q.bottom].map(Math.round).join() : '', { w, h } = this, F = 40; if (!q || !q.width || k !== J.k) { J.k = k; return (J.v = null); }
    const l = q.left <= 0, r = q.right >= w - 1, c = q.top <= 0, b = q.bottom >= h - 1, x = this.r.getPixelRatio(); return (J.v = l && r && c && b ? 0 : l && r && b && q.top < h - F * 2 ? [0, Math.floor((h - q.top - F) * x), Math.ceil(w * x), Math.ceil((q.top + F) * x)] : l && c && b && q.right < w - F * 2 ? [Math.floor((q.right - F) * x), 0, Math.ceil((w - q.right + F) * x), Math.ceil(h * x)] : null);
  }
  // o que ninguém vê não gasta bateria nem esquenta o aparelho: com o painel por cima de tudo ou o jogo pausado (cena parada), poucas vezes por segundo
  pinta() {
    if (!this.comp || (this.fps.sonda && this.pintou)) return; const t = performance.now(), J = this.janela(); this.parou = this.paused && !this.grava ? this.parou || t : 0;
    const folga = J === 0 ? 250 : this.parou && t - this.parou > 900 ? 100 : 0; if (folga && this.pintou && t - this.pintou < folga) return; this.pintou = t; this.cena.corte = J || null; this.desenha();
  }
  render(dt) {
    const lc = this.phase !== 'over' && this.phase !== 'menu' && !(this.intro > 0) && this.ses?.lance; this.fx.showGuia(lc ? guia(lc).pts : null, this.cam);
    const s = this.cs, t = this.ct, k = 1 - Math.exp(-t.k * dt); s.p.lerp(t.p, k); s.l.lerp(t.l, k); s.f = lerp(s.f, t.f, k); this.cam.position.copy(s.p); this.cam.position.y = Math.max(0.18, this.cam.position.y); if (this.shake > 0.001) { this.shake *= Math.exp(-7 * dt); this.cam.position.x += rand(-1, 1) * this.shake; this.cam.position.y += rand(-1, 1) * this.shake; }
    const cfg = this.phase === 'menu' && this.menuCam === 'cfg', W = this.w > this.h * 1.05; const av = this.phase === 'menu' && this.alvoV; this.vx = damp(this.vx || 0, av ? av[0] : cfg && W ? -Math.min(560, this.w * 0.6) / 2 : 0, 6, dt); this.vy = damp(this.vy || 0, av ? av[1] : !W && this.phase === 'menu' && this.ui.panelOpen && ['cfg', 'stadium'].includes(this.menuCam) ? this.h * 0.32 : 0, 6, dt);
    if (Math.abs(this.vx) + Math.abs(this.vy) > 0.5) this.cam.setViewOffset(this.w, this.h, this.vx, this.vy, this.w, this.h); else if (this.cam.view?.enabled) { this.vx = this.vy = 0; this.cam.clearViewOffset(); }
    this.impBola(); this.cam.fov = this.g ? s.f : s.f * (1 - 0.012 * (this.pulso || 0) + (this.zum || 0)); this.cam.lookAt(s.l); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); for (const o of [this.me, this.eu, this.myK, this.opK, this.opp, ...this.men, ...(this.par || [])]) if (o && o.group.visible) o.h.contact(); this.pinta();
    if (this.grava) { const p = this.cur?.b, z = p ? p.z : 99, b = !this.grava.bateu && z < 0.5; if (b) this.grava.bateu = true; this.grava.quadro(b); }
  }
}
const liga = (s) => (s.copa ? copa : temporada);   // quem guarda a partida: a temporada ou a Copa
const Q1 = new THREE.Quaternion(), A1 = new THREE.Vector3(), E1 = new THREE.Euler();
for (const m of [jogoJogadas, jogoFesta, jogoAoVivo]) Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(m));
export { SHOTS, SHOT_IDS, WINDS };
Object.assign(Game.prototype, efeitosGol, abraco, ritmo, jogoAvancado, jogoQueda, impacto, passoJogo, jogoDois);
