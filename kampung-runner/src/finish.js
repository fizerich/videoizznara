// Garisan penamat & konfeti: dikongsi oleh semua tema, warna ikut tema.
import { P, M, box, THREE } from './shapes.js';

export const LINE_GAP = 9; // gerbang berdiri 9 m selepas garisan supaya jadi latar aksi menang
const N = { jit: 0.01 };
function label(text, color) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 220; const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const draw = () => { c.clearRect(0, 0, 1024, 220); c.font = "800 210px 'Baloo 2', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(text, 512, 126); tex.needsUpdate = true; };
  draw(); document.fonts?.load("800 210px 'Baloo 2'").then(draw); return tex;
}
export function finishProps({ main, light, ink }) {
  const o = [];
  for (const x of [-4.4, 4.4]) { o.push(P(box(0.8, 6.4, 0.8), main, [x, 3.2, 0], undefined, undefined, N), P(box(1.15, 0.5, 1.15), light, [x, 0.25, 0], undefined, undefined, N)); for (let i = 0; i < 8; i++) o.push(P(box(0.42, 0.42, 0.06), i % 2 ? '#ffffff' : '#20202a', [x + (i % 2 ? 0.2 : -0.2) * (i % 4 < 2 ? 1 : -1), 1 + i * 0.42, 0.42], undefined, undefined, N)); }
  o.push(P(box(10, 2, 0.5), light, [0, 6.1, 0], undefined, undefined, N));
  for (let i = 0; i < 20; i++) for (const [k, y] of [[0, 7.2], [1, 7.5], [0, 4.7], [1, 5]]) o.push(P(box(0.5, 0.3, 0.56), (i + k) % 2 ? '#ffffff' : '#20202a', [-4.75 + i * 0.5, y, 0], undefined, undefined, { jit: 0 }));
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) o.push(P(box(0.6, 0.03, 0.6), (i + j) % 2 ? '#ffffff' : '#20202a', [-3.3 + i * 0.6, 0.03, LINE_GAP - 0.6 + j * 0.6], undefined, undefined, { jit: 0 }));
  const g = new THREE.PlaneGeometry(6.6, 1.42); g.translate(0, 6.1, 0.29);
  const conf = (c) => [P(box(0.16, 0.24, 0.02), c, undefined, undefined, undefined, { jit: 0 }), 90, 0, 'flat'];
  return {
    finish: [M(o), 2, 1], finishText: [g, 2, 0, new THREE.MeshBasicMaterial({ map: label('TAMAT', ink), transparent: true })],
    conf0: conf('#ffd23e'), conf1: conf('#ff4f7e'), conf2: conf('#2fb7e6'), conf3: conf('#45c26b'),
  };
}
