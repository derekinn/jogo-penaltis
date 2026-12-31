// Monta public/voz.bin com as falas do narrador: node voz/monta.mjs (precisa do ffmpeg). Confere também o que falta gravar.
// Cada lote é um mp3 do ElevenLabs (voz Felipe Leão) e um .json com o segundo em que cada frase começa. O corte cai no ponto mais quieto entre duas frases.
// O pacote: 4 bytes com o tamanho do índice, o índice em JSON { frase: [início, tamanho] } e os mp3 em seguida. Nomes com # são gritos.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { frases } from '../src/narra.js';
const D = new URL('.', import.meta.url).pathname, SR = 44100, H = SR / 100, ff = (a, input) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...a], { input, maxBuffer: 1 << 28 });
const falas = {}; const dB = (x) => 20 * Math.log10(x + 1e-9), rms = (x) => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length);
for (const nome of readdirSync(D).filter((f) => f.endsWith('.json')).sort()) {
  const L = JSON.parse(readFileSync(D + nome, 'utf8')), b = ff(['-i', D + nome.replace('.json', '.mp3'), '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-']), a = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = Math.floor(a.length / H);
  const r = Array.from({ length: n }, (_, i) => rms(a.subarray(i * H, (i + 1) * H))), topo = dB([...r].sort((x, y) => x - y)[Math.floor(n * 0.9)]), liso = r.map((_, i) => ((r[i - 1] || 0) + r[i] + (r[i + 1] || 0)) / 3);
  const lim = [0, ...L.slice(1).map(([t]) => { const c = Math.round(t * 100); let m = Math.max(0, c - 22); for (let i = m; i < Math.min(n, c + 9); i++) if (liso[i] < liso[m]) m = i; return m; }), n];
  L.forEach(([, frase], k) => {
    const [u, v] = [lim[k], lim[k + 1]]; let i = u, j = v; while (i < v && dB(r[i]) < topo - 38) i++; while (j > i && dB(r[j - 1]) < topo - 38) j--;
    const x = a.slice(Math.max(u, i - 3) * H, Math.min(v, j + 8) * H), emenda = (p) => p > 0 && p < n && dB(liso[p]) > topo - 32, e = (emenda(u) ? 0.02 : 0.006) * SR, s = (emenda(v) ? 0.14 : 0.04) * SR;   // sem silêncio entre as duas, entra e sai mais devagar
    for (let q = 0; q < e; q++) x[q] *= q / e; for (let q = 0; q < s; q++) x[x.length - 1 - q] *= q / s;
    const g = Math.min((frase[0] === '#' ? 0.165 : 0.14) / rms(x), 0.94 / x.reduce((m, w) => Math.max(m, Math.abs(w)), 0)); for (let q = 0; q < x.length; q++) x[q] *= g;
    const mp3 = ff(['-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', '-id3v2_version', '0', '-f', 'mp3', '-'], Buffer.from(x.buffer)); falas[frase] = mp3;   // gravada de novo num lote que vem depois (zz-repete): só a última vai no pacote
  });
}
const usa = new Set(frases()), fora = Object.keys(falas).filter((t) => t[0] !== '#' && !usa.has(t)); for (const t of fora) delete falas[t];   // gravada, mas o jogo não diz mais: fica em voz/ e não vai no pacote
const idx = {}, pedacos = Object.values(falas); let pos = 0; for (const f in falas) { idx[f] = [pos, falas[f].length]; pos += falas[f].length; }
const cab = Buffer.from(JSON.stringify(idx)), tam = Buffer.alloc(4); tam.writeUInt32LE(cab.length); writeFileSync(D + '../public/voz.bin', Buffer.concat([tam, cab, ...pedacos]));
const falta = frases().filter((t) => !idx[t]); console.log(`${pedacos.length} falas, ${Math.round((pos + cab.length) / 1024)} KB. Faltam ${falta.length} de ${frases().length}${falta.length ? ':\n' + falta.join('\n') : ''}${fora.length ? '\nFora do pacote: ' + fora.join(' | ') : ''}`);
