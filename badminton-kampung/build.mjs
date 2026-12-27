// node build.mjs        -> dist/badminton-kampung.html (penuh, dengan kamera), -lite.html dan ../docs/badminton-kampung/
// node build.mjs --test -> dist/test.html dengan cangkuk ujian
import { build } from 'esbuild';
import { readFileSync as rd, writeFileSync as wr, mkdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const MODEL = 'vendor/pose_landmarker_lite.task', URL_ = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', ID = 'badminton-kampung';
mkdirSync('dist', { recursive: true }); mkdirSync('vendor', { recursive: true });
const W = 'node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal';
const pack = (id, f) => `<script type="application/octet-stream" id="${id}">${gzipSync(rd(f), { level: 9 }).toString('base64')}</script>`;
const font = (w) => `@font-face{font-family:'Baloo 2';font-weight:${w};src:url(data:font/woff2;base64,${rd(`node_modules/@fontsource/baloo-2/files/baloo-2-latin-${w}-normal.woff2`).toString('base64')}) format('woff2')}`;
// Satu-satunya hos luar ialah pelayan bilik PeerJS (mod dua peranti). Video kamera kekal dalam peranti.
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; media-src blob: mediastream:; connect-src blob: data: https://0.peerjs.com wss://0.peerjs.com; form-action 'none'; base-uri 'none'">`;
async function make(out, { lite = false, test = false, net = !lite } = {}) {
  const r = await build({ entryPoints: ['src/main.js'], bundle: true, write: false, format: 'esm', minify: !test, legalComments: 'inline', define: { __LITE__: String(lite), __TEST__: String(test), __PEER__: test && process.env.PEER ? process.env.PEER : 'null' }, alias: { pose: lite ? './src/pose-lite.js' : './src/pose.js', net: net ? './src/net.js' : './src/net-lite.js' } });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), data = lite ? '' : pack('mp-js', W + '.js') + pack('mp-wasm', W + '.wasm') + pack('mp-model', MODEL);
  const html = rd('src/index.html', 'utf8').replace('<!--CSP-->', () => (lite ? '' : CSP)).replace('/*CSS*/', () => font(600) + font(800) + rd('src/style.css', 'utf8')).replace('<!--DATA-->', () => data).replace('/*JS*/', () => js);
  wr(out, html); console.log(out, (html.length / 1048576).toFixed(1) + ' MB');
}
if (process.argv.includes('--test')) await make('dist/test.html', { test: true, lite: process.env.CAM !== "1", net: true });
else {
  if (!existsSync(MODEL)) { const r = await fetch(URL_); if (!r.ok) throw new Error('Gagal muat turun model: ' + r.status); wr(MODEL, Buffer.from(await r.arrayBuffer())); }
  await Promise.all([make(`dist/${ID}.html`), make(`dist/${ID}-lite.html`, { lite: true })]);
  mkdirSync(`../docs/${ID}`, { recursive: true }); wr(`../docs/${ID}/index.html`, rd(`dist/${ID}.html`)); wr('../docs/.nojekyll', '');
}
