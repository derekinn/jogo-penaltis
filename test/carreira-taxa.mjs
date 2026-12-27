// Dificuldade do modo carreira. node test/carreira-taxa.mjs lances [n] [ ] [tipos]: acerto em cada tipo de lance, por força do adversário e atributo (ATR=60|80|99)
// node test/carreira-taxa.mjs vida [carreiras] [b|g] [clube]: carreiras inteiras simuladas, ano a ano
const [, , modo = 'lances', a2, a3, a4] = process.argv; process.argv[4] = 'nada'; const { J, GENTE, bate, defende } = await import('./temporada-taxa.mjs'), { carreira, cena, TIPO, store, clubePor, daDiv, geral, status, VAGAS, LIGAS } = J;
const ord = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
const pc = (x) => String(Math.round(x * 100)).padStart(3) + '%';
if (modo === 'lances') {
  const N = +(a2 || 120), n = (o, p) => { let k = 0; for (let i = 0; i < N; i++) k += o(p); return pc(k / N); };
  for (const q of ['b', 'g']) for (const t of (a4 || Object.keys(TIPO).join()).split(',')) for (const nome in GENTE) {
    const L = [0, 0.5, 1].map((k) => { const l = (a, b) => a + (b - a) * k, s = () => cena(t, (Math.random() * 1e9) | 0), gk = { penalti: l(1.3, 2.7), falta: l(1, 1.8), cara: l(1.9, 3), longe: l(0.9, 2.2) }[t], cob = { falta: l(15, 36), cara: l(10, 26), longe: l(16, 38) }[t] | 0, def = l(2, 2.9), at = (z) => ({ ...z.ball, n: z.n || 0, wall: z.wall }), K = ['tiao', 'polvo', 'aurea'][k * 2];
      return n(q === 'b' ? (p) => { const z = s(); return bate(p, gk, K, t === 'penalti' ? null : at(z)); } : (p) => { const z = s(); return defende(p, def, cob, t === 'penalti' ? null : at(z)); }, GENTE[nome]); });
    console.log(q === 'b' ? 'marca  ' : 'defende', TIPO[t].padEnd(16), nome.padEnd(10), 'fraco', L[0], ' médio', L[1], ' forte', L[2]);
  }
} else {
  const N = +(a2 || 200), q = a3 || 'b', clube = a4 || 'for', A = {}; let fim = 0;
  for (let n = 0; n < N; n++) {
    carreira.cria({ q, nac: 'bra', clube }); while (true) {
      const c = carreira.c; while (!c.res) { c.foco = carreira.valores(c).map((v, i) => [v, i]).sort((a, b) => a[0] - b[0])[0][1]; carreira.treina([1, 2, 2, 3][(Math.random() * 4) | 0]); carreira.conclui(carreira.simula(carreira.abre())); }
      const a = (A[c.id] ||= { n: 0, g: 0, t: 0, nota: 0, gols: 0, f: 0, lg: 0, bol: 0, j: 0, sal: 0, eur: 0, of: 0, conv: 0, obj: 0 }), h = c.hist[c.hist.length - 1]; a.n++; a.g += h.o; a.nota += h.n; a.gols += h.g; a.f += clubePor(c.clube).f; a.lg += h.t.includes('lg'); a.t += h.t.filter((t) => J.COMP[t]).length; a.bol += h.t.includes('bol'); a.j += h.j; a.sal += c.sal; a.eur += !clubePor(c.clube).div; a.of += c.of.length; a.conv += c.conv === 1; a.obj += c.res.o.reduce((x, y) => x + y);
      const m = carreira.limpa(JSON.parse(JSON.stringify(c))); if (ord(m) !== ord(c)) { console.log('limpa mudou', JSON.stringify(m)?.slice(0, 900), '\n', JSON.stringify(c).slice(0, 900)); process.exit(1); }
      if (carreira.obrigado(c)) break; const i = c.of.map((o, i) => [clubePor(o.c).f + (o.t ? 3 : 0), i]).sort((a, b) => b[0] - a[0])[0][1]; carreira.assina(i);
    } fim += JSON.stringify(carreira.c).length; carreira.larga();
  }
  console.log('idade geral  nota gols jogos  clube europa  liga títulos/ano bola convocado metas propostas salário'); for (const id in A) { const a = A[id], v = (k, d = 1) => (a[k] / a.n).toFixed(d); console.log(id.padStart(4), v('g').padStart(6), (a.nota / a.n / 10).toFixed(2).padStart(6), v('gols').padStart(5), v('j').padStart(5), v('f').padStart(6), pc(a.eur / a.n), ' ', pc(a.lg / a.n), v('t', 2).padStart(7), '     ', pc(a.bol / a.n), pc(a.conv / a.n), '  ', v('obj'), '   ', v('of'), '   ', Math.round(a.sal / a.n)); } console.log('tamanho do progresso no fim', Math.round(fim / N));
}
