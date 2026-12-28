// Teste de desempenho: roda a cena de verdade, no próprio aparelho, por tempo suficiente para o ritmo assentar, trocando uma peça de cada vez.
// Medir em rajada enganava: nos primeiros segundos o celular acelera e tudo parece rápido; a queda só aparece depois de uns dez.
const media = (a) => a.reduce((s, v) => s + v, 0) / a.length;

// chama `pinta` a cada quadro que a tela pede e devolve quantos quadros por segundo saíram em cada trecho de `s` segundos
function roda(g, pinta, trechos, s, para) {
  return new Promise((ok) => {
    const L = []; let t0 = 0, n = 0, vez = 0; const passo = (t) => { if (para()) return ok(L); if (!t0) t0 = vez = t; if (g.forca && g.limite()) { if (t < vez - 2) return requestAnimationFrame(passo); vez = Math.max(vez + 1000 / 60, t); } if (t > t0) n++; pinta(Math.min(0.05, passo.u ? (t - passo.u) / 1000 : 0.016), t); passo.u = t; if (t - t0 >= s * 1000) { L.push(n / ((t - t0) / 1000)); t0 = t; n = 0; if (L.length >= trechos) return ok(L); } requestAnimationFrame(passo); }; requestAnimationFrame(passo);
  });
}
export async function medir(g, passo, para = () => false, s = 3) {
  const W = g.world, r = g.r, f = g.fps, antes = { ult: f.ult, pr: g.pr, tela: f.tela, freio: f.freio, cpu: g.cpu, hist: f.hist || [], tier: g.tier, fase: g.phase }, tempo = g.ses?.tempo, parado = g.paused, desfaz = [], R = []; g.medindo = true; g.adapt = () => {};
  // o jogo andando de verdade (bonecos, som, textos) ou só o desenho da cena parada
  const anda = (dt, t) => { g.medindo = g.paused = false; try { g.frame(dt); g.ui.tick(t); } finally { g.medindo = true; g.paused = true; } }, so = (dt, t) => { g.desenha(); g.ui.conta(t); };
  const conta = (o, k, v) => { const era = o[k]; o[k] = v; return () => { o[k] = era; }; }, junta = (...F) => () => { const L = F.map((f) => f()); return () => L.reverse().forEach((v) => v()); };
  const nitido = (k) => () => { g.nitidez(k); return () => g.nitidez(1); }, some = (f) => () => { const L = f().filter(Boolean).map((o) => conta(o, 'visible', false)); return () => L.forEach((v) => v()); }, torcida = () => { const L = []; W.st.traverse((o) => { if (o.isInstancedMesh && o.geometry.attributes.aS) L.push(o); }); return L; };
  const semSombra = () => conta(W.sun, 'castShadow', false), gente = () => [g.me, g.opK, ...g.men].map((o) => o?.group);
  // o último caso é o jogo como ele é: escolhendo a nitidez e, se precisar, segurando em 60
  const sozinho = () => { g.forca = 'high'; delete g.adapt; g.zeraRitmo(); return () => { fim = `${Math.round(g.pr * 100)}%${g.fps.freio > 0 ? ', segurando em 60' : ''}`; g.forca = null; g.adapt = () => {}; g.nitidez(1); }; }; let fim = '';
  const T = [['Alto, imagem cheia', anda, null, 6], ['Nitidez 85%', anda, nitido(0.85)], ['Nitidez 72%', anda, nitido(0.72)], ['Nitidez 65%', anda, nitido(0.65)], ['65% sem sombras', anda, junta(nitido(0.65), semSombra)], ['65% sem folhas', anda, junta(nitido(0.65), some(() => [W.blades]))], ['65% sem torcida', anda, junta(nitido(0.65), some(torcida))], ['65% sem jogadores', so, junta(nitido(0.65), some(gente))], ['65% sem brilho', anda, junta(nitido(0.65), () => (g.bloom ? conta(g.bloom, 'enabled', false) : () => {}))], ['Médio', anda, () => { g.setTier('med'); return () => g.setTier('high'); }], ['Alto como no jogo', anda, sozinho, 8]];
  try {
    g.puro = true; g.setTier('high'); desfaz.push(() => { g.puro = false; g.setTier(antes.tier); }); g.nitidez(1); desfaz.push(() => g.nitidez(antes.pr));
    for (const [i, [nome, pinta, muda, n = 3]] of T.entries()) { if (para()) break; passo(i / T.length, nome); const volta = muda?.(); if (volta) desfaz.push(volta); const L = await roda(g, pinta, n, s, para); if (volta) desfaz.pop()(); if (L.length) R.push([nome, L]); }
    return { R, fim, casos: T.length, antes, tela: [r.domElement.width, r.domElement.height], telaR: g.telaR, base: R[0] && media(R[0][1].slice(-2)) };
  } finally { while (desfaz.length) desfaz.pop()(); delete g.adapt; g.medindo = false; g.paused = parado; if (g.ses) g.ses.tempo = tempo; g.pintou = 0; g.zeraRitmo(); }
}
