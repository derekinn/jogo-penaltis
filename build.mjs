// Empacota tudo num único HTML: node build.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const root = new URL('.', import.meta.url).pathname;
const lib = await build({ stdin: { contents: readFileSync(root + 'src/three-lib.js', 'utf8'), resolveDir: root }, bundle: true, minify: true, format: 'iife', globalName: 'THREELIB', write: false, legalComments: 'inline' });
const viaGlobal = { name: 'three-global', setup(b) {
  b.onResolve({ filter: /^three(\/.*)?$/ }, (a) => ({ path: a.path, namespace: 'tg' }));
  b.onLoad({ filter: /.*/, namespace: 'tg' }, () => ({ contents: 'module.exports = THREELIB;', loader: 'js' }));
} };
const entry = process.argv[2] || 'src/main.js';
const game = await build({ entryPoints: [root + entry], bundle: true, format: 'iife', write: false, plugins: [viaGlobal], charset: 'utf8', target: 'es2022' });
const font = (f) => readFileSync(root + f).toString('base64');
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');
let html = readFileSync(root + 'src/index.html', 'utf8');
const put = (k, v) => { html = html.split(k).join(v); };
put('/*CSS*/', readFileSync(root + 'src/style.css', 'utf8'));
put('/*FONT*/', font('node_modules/@fontsource-variable/saira/files/saira-latin-wdth-normal.woff2'));
put('/*THREE*/', safe(lib.outputFiles[0].text)); put('/*GAME*/', safe(game.outputFiles[0].text));
const out = process.argv[3] || 'folha-seca.html'; writeFileSync(root + out, html); console.log(out, Math.round(html.length / 1024) + ' KB');
