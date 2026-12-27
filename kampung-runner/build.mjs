// node build.mjs        -> dist/<permainan>.html (penuh, dengan kamera), -lite.html dan ../docs/<permainan>/
// node build.mjs --test -> dist/test-<tema>.html dengan cangkuk ujian
import { build } from 'esbuild';
import { readFileSync as rd, writeFileSync as wr, mkdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const MODEL = 'vendor/pose_landmarker_lite.task', URL_ = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
mkdirSync('dist', { recursive: true }); mkdirSync('vendor', { recursive: true });
if (!existsSync(MODEL)) { const r = await fetch(URL_); if (!r.ok) throw new Error('Gagal muat turun model: ' + r.status); wr(MODEL, Buffer.from(await r.arrayBuffer())); }

const W = 'node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal';
const pack = (id, f) => `<script type="application/octet-stream" id="${id}">${gzipSync(rd(f), { level: 9 }).toString('base64')}</script>`;
const font = (w) => `@font-face{font-family:'Baloo 2';font-weight:${w};src:url(data:font/woff2;base64,${rd(`node_modules/@fontsource/baloo-2/files/baloo-2-latin-${w}-normal.woff2`).toString('base64')}) format('woff2')}`;
// Tiada hos luar dibenarkan langsung: video kamera tidak boleh dihantar ke mana-mana.
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; media-src blob: mediastream:; connect-src blob: data:; form-action 'none'; base-uri 'none'">`;

const PAGES = {};
for (const id of process.env.ONLY?.split(',') || ['kampung', 'gigi']) PAGES[id] = (await import(`./src/themes/${id}.page.js`)).default;

async function make(id, out, { lite = false, test = false, style = 'real' } = {}) {
  const pg = PAGES[id];
  const r = await build({ entryPoints: ['src/main.js'], bundle: true, write: false, format: 'esm', minify: !test, legalComments: 'inline', loader: { '.png': 'dataurl', '.webp': style === 'anim' ? 'empty' : 'dataurl', '.glb': style === 'anim' ? 'empty' : 'binary' },
    define: { __LITE__: String(lite), __TEST__: String(test), __STYLE__: JSON.stringify(style), __CHAR__: JSON.stringify(pg.chars[0][0]) }, alias: { pose: lite ? './src/pose-lite.js' : './src/pose.js', theme: `./src/themes/${id}.js` } });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const data = lite ? '' : pack('mp-js', W + '.js') + pack('mp-wasm', W + '.wasm') + pack('mp-model', MODEL);
  const chars = pg.chars.map(([v, n], i) => `<label><input type="radio" name="w" id="w-${v}" value="${v}"${i ? '' : ' checked'}><span>${n}</span></label>`).join('');
  const moves = pg.moves.map(([a, b]) => `<li><b>${a}</b> ${b}</li>`).join('');
  let html = rd('src/index.html', 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => ({ ...pg, chars, moves })[k]);
  html = html.replace('<!--CSP-->', () => (lite ? '' : CSP)).replace('/*CSS*/', () => font(600) + font(800) + rd('src/style.css', 'utf8') + pg.css).replace('<!--DATA-->', () => data).replace('/*JS*/', () => js);
  wr(out, html); console.log(out, (html.length / 1048576).toFixed(1) + ' MB');
}
const test = process.argv.includes('--test'), anim = process.argv.includes('--anim');
await Promise.all(Object.keys(PAGES).map(async (id) => {
  const n = PAGES[id].id;
  if (anim) { await make(id, `dist/test-${id}.html`, { test: true, style: 'anim' }); await make(id, `dist/${n}-anim.html`, { style: 'anim' }); mkdirSync(`../docs/pratonton-${n}`, { recursive: true }); wr(`../docs/pratonton-${n}/index.html`, rd(`dist/${n}-anim.html`)); return make(id, `dist/${n}-anim-lite.html`, { style: 'anim', lite: true }); }
  if (test) return make(id, `dist/test-${id}.html`, { test: true });
  await make(id, `dist/${n}.html`); await make(id, `dist/${n}-lite.html`, { lite: true });
  mkdirSync(`../docs/${n}`, { recursive: true }); wr(`../docs/${n}/index.html`, rd(`dist/${n}.html`)); // GitHub Pages
}));
if (!test && !anim) wr('../docs/.nojekyll', '');
