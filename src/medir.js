// Teste de desempenho: roda a cena de verdade, no próprio aparelho, por tempo suficiente para o ritmo assentar, trocando uma peça de cada vez.
// Medir em rajada enganava: nos primeiros segundos o celular acelera e tudo parece rápido; a queda só aparece depois de uns dez.
const media = (a) => a.reduce((s, v) => s + v, 0) / a.length;

// chama `pinta` a cada quadro que a tela pede e devolve quantos quadros por segundo saíram em cada trecho de `s` segundos
function roda(pinta, trechos, s, para) {
  return new Promise((ok) => {
    const L = []; let t0 = 0, n = 0; const passo = (t) => { if (para()) return ok(L); if (!t0) t0 = t; else n++; pinta(Math.min(0.05, passo.u ? (t - passo.u) / 1000 : 0.016), t); passo.u = t; if (t - t0 >= s * 1000) { L.push(n / ((t - t0) / 1000)); t0 = t; n = 0; if (L.length >= trechos) return ok(L); } requestAnimationFrame(passo); }; requestAnimationFrame(passo);
  });
}
export async function medir(g, passo, para = () => false, s = 3) {
  const W = g.world, r = g.r, f = g.fps, antes = { ult: f.ult, pr: g.pr, tela: f.tela, freio: f.freio, cpu: g.cpu, hist: f.hist || [], tier: g.tier, fase: g.phase }, tempo = g.ses?.tempo, parado = g.paused, desfaz = [], R = []; g.medindo = true; g.adapt = () => {};
  // o jogo andando de verdade (bonecos, som, textos) ou só o desenho da cena parada
  const anda = (dt, t) => { g.medindo = g.paused = false; try { g.frame(dt); g.ui.tick(t); } finally { g.medindo = true; g.paused = true; } }, so = () => g.desenha();
  const c = () => g.comp, amostras = (n) => () => { const era = c().renderTarget1.samples, poe = (s) => { for (const x of [c().renderTarget1, c().renderTarget2]) { x.samples = s; x.dispose(); } }; poe(n); return () => poe(era); };
  const conta = (o, k, v) => { const era = o[k]; o[k] = v; return () => { o[k] = era; }; };
  const torcida = () => { const L = []; W.st.traverse((o) => { if (o.isInstancedMesh && o.geometry.attributes.aS && o.count > 60) L.push(conta(o, 'count', Math.floor(o.count * 0.6))); }); return () => L.forEach((v) => v()); };
  const T = [['Alto, jogo andando', anda, null, 6], ['Alto, só o desenho', so], ['Sem som', anda, () => { const s = g.ui.somPara?.(); return () => s?.(); }], ['Sem botões na tela', anda, () => { const h = document.getElementById('hud').style; h.display = 'none'; return () => { h.display = ''; }; }], ['Bordas 2x em vez de 4x', anda, amostras(2)], ['Sem suavizar bordas', anda, amostras(0)], ['Imagem interna menor', anda, () => { c().setPixelRatio(1.4); g.nitidez(1); return () => { c().setPixelRatio(r.getPixelRatio()); g.nitidez(1); }; }], ['Um terço das folhas', anda, () => (W.blades ? conta(W.blades.geometry, 'instanceCount', 9000) : () => {})], ['Torcida 60%', anda, torcida], ['Sem sombras', anda, () => { const l = W.sun, era = l.castShadow; l.castShadow = false; return () => { l.castShadow = era; }; }], ['Sem brilho', anda, () => (g.bloom ? conta(g.bloom, 'enabled', false) : () => {})], ['Médio', anda, () => { g.setTier('med'); return () => g.setTier('high'); }], ['Alto de novo', anda]];
  try {
    if (g.tier !== 'high') { g.setTier('high'); desfaz.push(() => g.setTier(antes.tier)); } g.nitidez(1); desfaz.push(() => g.nitidez(antes.pr));
    for (const [i, [nome, pinta, muda, n = 3]] of T.entries()) { if (para()) break; passo(i / T.length, nome); const volta = muda?.(); if (volta) desfaz.push(volta); const L = await roda(pinta, n, s, para); if (volta) desfaz.pop()(); if (L.length) R.push([nome, L]); }
    return { R, casos: T.length, antes, tela: [r.domElement.width, r.domElement.height], telaR: g.telaR, base: R[0] && media(R[0][1].slice(-2)) };
  } finally { while (desfaz.length) desfaz.pop()(); delete g.adapt; g.medindo = false; g.paused = parado; if (g.ses) g.ses.tempo = tempo; g.pintou = 0; g.zeraRitmo(); }
}
