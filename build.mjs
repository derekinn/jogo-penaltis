// Empacota tudo num único HTML: node build.mjs. Para o site, com ícones, imagem do link e uso sem internet: node build.mjs site
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('.', import.meta.url).pathname;
const lib = await build({ stdin: { contents: readFileSync(root + 'src/three-lib.js', 'utf8'), resolveDir: root }, bundle: true, minify: true, format: 'iife', globalName: 'THREELIB', write: false, legalComments: 'inline' });
const viaGlobal = { name: 'three-global', setup(b) {
  b.onResolve({ filter: /^three(\/.*)?$/ }, (a) => ({ path: a.path, namespace: 'tg' }));
  b.onLoad({ filter: /.*/, namespace: 'tg' }, () => ({ contents: 'module.exports = THREELIB;', loader: 'js' }));
} };
const site = process.argv[2] === 'site', entry = (!site && process.argv[2]) || 'src/main.js';
const game = await build({ entryPoints: [root + entry], bundle: true, format: 'iife', write: false, plugins: [viaGlobal], charset: 'utf8', target: 'es2022', define: { __VOZ__: JSON.stringify(createHash('sha256').update(readFileSync(root + 'public/voz.bin')).digest('hex').slice(0, 10)) } });
const font = (f) => readFileSync(root + f).toString('base64');
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');
let html = readFileSync(root + 'src/index.html', 'utf8');
const put = (k, v) => { html = html.split(k).join(v); };
put('<!--SITE-->\n', site ? readFileSync(root + 'src/site.html', 'utf8') : ''); put('/*CSS*/', readFileSync(root + 'src/style.css', 'utf8'));
put('/*FONT*/', font('node_modules/@fontsource-variable/saira/files/saira-latin-wdth-normal.woff2'));
put('/*THREE*/', safe(lib.outputFiles[0].text)); put('/*GAME*/', safe(game.outputFiles[0].text));
const out = site ? 'dist/index.html' : process.argv[3] || 'na-gaveta.html';
if (site) { mkdirSync(root + 'dist', { recursive: true }); cpSync(root + 'public', root + 'dist', { recursive: true }); writeFileSync(root + 'dist/sw.js', readFileSync(root + 'src/sw.js', 'utf8').replace('__VERSAO__', createHash('sha256').update(html).digest('hex').slice(0, 12))); }
writeFileSync(root + out, html); console.log(out, Math.round(html.length / 1024) + ' KB');
