// Semua model dibina daripada bentuk asas dan digabungkan menjadi satu geometri
// berwarna setiap jenis, supaya ratusan pokok & rumah cuma beberapa "draw call".
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const R = (a, b) => a + rnd() * (b - a);

// P(geometri, warna, posisi, putaran, skala, {top: warna atas})
function P(g, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], o = {}) {
  g = g.index ? g.toNonIndexed() : g.clone();
  g.deleteAttribute('uv');
  const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3);
  g.computeBoundingBox();
  const { min, max } = g.boundingBox, a = new THREE.Color(color), b = o.top ? new THREE.Color(o.top) : a, c = new THREE.Color();
  const jit = o.jit ?? 0.07;
  for (let i = 0; i < n; i += 3) {
    const j = 1 + (rnd() - 0.5) * 2 * jit;
    for (let k = i; k < i + 3; k++) {
      c.lerpColors(a, b, (pos.getY(k) - min.y) / (max.y - min.y || 1)).multiplyScalar(j);
      c.toArray(col, k * 3);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(typeof s === 'number' ? [s, s, s] : s))));
  g.computeVertexNormals();
  return g;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
const cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const M = (parts) => mergeGeometries(parts.flat(9));
const quad = (pts) => { // dua segi tiga setiap 4 titik
  const g = new THREE.BufferGeometry(), v = [];
  for (const [a, b, c, d] of pts) v.push(...a, ...b, ...c, ...a, ...c, ...d);
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g;
};
// Bumbung: keratan segi tiga lebar w tinggi h, panjang d sepanjang z
const roof = (w, h, d, inset = 0) => {
  const x = w / 2, z = d / 2, t = z - inset;
  return quad([[[-x, 0, z], [0, h, t], [0, h, -t], [-x, 0, -z]], [[x, 0, -z], [0, h, -t], [0, h, t], [x, 0, z]],
    [[-x, 0, z], [x, 0, z], [0, h, t], [0, h, t]], [[x, 0, -z], [-x, 0, -z], [0, h, -t], [0, h, -t]]]);
};
// Pelepah melengkung bentuk V
const frond = (len, w, droop, lift = 0.5) => {
  const q = [], N = 6, at = (i) => { const u = i / N; return [u * len, lift * Math.sin(u * 2) - droop * u * u, w * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) ** 0.7]; };
  for (let i = 0; i < N; i++) {
    const [x, y, a] = at(i), [X, Y, A] = at(i + 1);
    for (const s of [1, -1]) q.push([[x, y, 0], [X, Y, 0], [X - 0.12, Y - A * 0.55, s * A], [x - 0.12, y - a * 0.55, s * a]]);
  }
  return quad(q);
};
// Jalur tanah dari x0 ke x1, dipecah kecil supaya boleh melengkung di ufuk
const strip = (x0, x1, y0, y1, color, seg = 1, jit = 0.05, L = 20) => {
  const g = new THREE.PlaneGeometry(1, L, seg, 10); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5; p.setXYZ(i, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, p.getZ(i)); }
  return P(g, color, undefined, undefined, undefined, { jit });
};

function palm() {
  const out = [], N = 7; let x = 0, y = 0;
  for (let i = 0; i < N; i++) {
    const lean = 0.05 + i * 0.05, h = 1.05;
    out.push(P(cyl(0.17 - i * 0.008, 0.23 - i * 0.012, h, 7), i % 2 ? '#a98a63' : '#94764f', [x + lean * h / 2, y + h / 2, 0], [0, 0, -lean]));
    x += lean * h; y += h * 0.98;
  }
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 6.283 + R(-0.15, 0.15), low = i % 2;
    out.push(P(frond(R(2.9, 3.5), 0.5, low ? 2.6 : 1.5, low ? 0.5 : 1.1), low ? '#2f8a3c' : '#4fb046', [x, y, 0], [0, a, 0], 1, { top: low ? '#4aa845' : '#8fd05a', jit: 0.1 }));
  }
  for (let i = 0; i < 5; i++) out.push(P(ball(0.2), i % 2 ? '#d98b2b' : '#7fae3a', [x + Math.cos(i * 1.3) * 0.28, y - 0.22, Math.sin(i * 1.3) * 0.28]));
  return M(out);
}
function banana() {
  const out = [P(cyl(0.13, 0.2, 1.7), '#8fa552', [0, 0.85, 0])];
  for (let i = 0; i < 8; i++) out.push(P(frond(R(1.7, 2.2), 0.42, 0.9 + (i % 3) * 0.4, 1.5), '#3c9a3e', [0, 1.6, 0], [0, i * 0.8, 0], 1, { top: '#a0d957', jit: 0.12 }));
  for (let i = 0; i < 5; i++) out.push(P(cyl(0.09, 0.09, 0.32, 5), '#f2cf3a', [0.42, 1.5 - i * 0.13, 0.05 * (i % 2)], [0, 0, 0.9]));
  return M(out);
}
function tree() {
  const out = [P(cyl(0.2, 0.34, 2.2), '#7b5a3c', [0, 1.1, 0])];
  for (const [x, y, z, r] of [[0, 3.2, 0, 1.6], [1.1, 2.7, 0.3, 1.1], [-1, 2.8, -0.3, 1.2], [0.2, 4.1, -0.2, 1.1], [0.1, 2.7, 1, 1]])
    out.push(P(ball(r), '#2c7d3a', [x, y, z], [R(0, 3), R(0, 3), 0], [1, 0.85, 1], { top: '#79c04d', jit: 0.09 }));
  for (let i = 0; i < 9; i++) { const a = i * 2.4; out.push(P(ball(0.14, 0), '#e23b3b', [Math.cos(a) * 1.55, 2.5 + (i % 4) * 0.4, Math.sin(a) * 1.4])); } // rambutan
  return M(out);
}
const bush = (flower) => M([[0, 0.4, 0, 0.7], [0.6, 0.3, 0.15, 0.5], [-0.6, 0.32, 0, 0.52]].map(([x, y, z, r]) => P(ball(r), '#2f8f43', [x, y, z], [0, r * 9, 0], [1, 0.9, 1], { top: '#7cc552', jit: 0.1 }))
  .concat([...Array(12)].map((_, i) => P(ball(0.11, 0), flower, [Math.cos(i * 2.4) * (0.4 + (i % 3) * 0.28), 0.55 + (i % 4) * 0.13, 0.35 + Math.sin(i * 1.7) * 0.25]))));

function house(wall, trim, roofC) {
  const o = [];
  for (const x of [-2.3, 0, 2.3]) for (const z of [-2.2, 0, 2.2]) o.push(P(box(0.24, 1.3, 0.24), '#6b4a30', [x, 0.65, z]), P(box(0.45, 0.2, 0.45), '#cfc8b8', [x, 0.1, z]));
  o.push(P(box(5.4, 0.2, 5.2), '#8a5f3b', [0, 1.4, 0]));
  for (let i = 0; i < 9; i++) o.push(P(box(4.9, 0.24, 4.7), wall, [0, 1.65 + i * 0.245, 0], undefined, [1 + (i % 2) * 0.01, 1, 1 + (i % 2) * 0.01], { jit: 0.05 }));
  for (const [z, ry] of [[-1.2, 0], [1.2, 0]]) for (const x of [-2.5, 2.5]) o.push(P(box(0.08, 1.15, 0.95), '#33424d', [x, 2.65, z]), P(box(0.12, 1.25, 0.5), trim, [x * 1.04, 2.65, z - 0.72], [0, ry, 0]), P(box(0.12, 1.25, 0.5), trim, [x * 1.04, 2.65, z + 0.72]), P(box(0.14, 0.14, 1.1), '#fff6e0', [x, 3.3, z]));
  for (const x of [-1.5, 1.5]) o.push(P(box(0.95, 1.15, 0.08), '#33424d', [x, 2.65, 2.4]), P(box(0.42, 1.25, 0.12), trim, [x - 0.68, 2.65, 2.44]), P(box(0.42, 1.25, 0.12), trim, [x + 0.68, 2.65, 2.44]));
  o.push(P(box(1, 1.9, 0.1), trim, [0, 2.4, 2.4]));
  // bumbung dua lapis & tebar layar
  o.push(P(roof(6.6, 1.3, 6.4), roofC, [0, 3.7, 0], undefined, undefined, { jit: 0.1 }), P(roof(4.4, 2.3, 6), roofC, [0, 4.25, 0], undefined, undefined, { jit: 0.1 }));
  for (const z of [3.03, -3.03]) o.push(P(roof(3.9, 2, 0.06), '#f3dfae', [0, 4.3, z]), P(box(0.12, 1.1, 0.1), trim, [0, 6.8, z]), P(box(0.1, 1.9, 0.12), trim, [0, 5.1, z]));
  // anjung & tangga batu
  o.push(P(box(2.6, 0.18, 1.6), '#8a5f3b', [0, 1.4, 3.3]), P(roof(3.2, 1.1, 2), roofC, [0, 3.2, 3.5]));
  for (const x of [-1.2, 1.2]) o.push(P(box(0.14, 3.1, 0.14), '#fff6e0', [x, 1.7, 4]), P(box(0.08, 0.5, 1.4), trim, [x, 1.75, 3.35]));
  for (let i = 0; i < 5; i++) o.push(P(box(1.2, 0.27, 0.4), i % 2 ? '#e9e2d2' : '#f4b9a2', [0, 1.2 - i * 0.27, 4.3 + i * 0.36]));
  return M(o);
}
const wakaf = () => M([
  [-1.3, 1.3].flatMap((x) => [-1.3, 1.3].map((z) => P(box(0.18, 2.7, 0.18), '#7a5233', [x, 1.35, z]))),
  P(box(3, 0.16, 3), '#a87545', [0, 0.8, 0]), P(cone(2.7, 1.5, 4), '#b98a4c', [0, 3.35, 0], [0, Math.PI / 4, 0], undefined, { top: '#8f6433', jit: 0.12 }),
  P(box(2.6, 0.08, 0.08), '#7a5233', [0, 1.3, -1.3])]);
const pole = () => M([P(cyl(0.12, 0.17, 7), '#77695a', [0, 3.5, 0]), P(box(2, 0.14, 0.14), '#5d5146', [0, 6.5, 0]), [-0.8, 0, 0.8].map((x) => P(cyl(0.07, 0.07, 0.25), '#e8f1ee', [x, 6.7, 0]))]);
const fence = () => M([[-1.5, -0.5, 0.5, 1.5].map((z) => P(box(0.1, 1, 0.16), '#fff3d9', [0, 0.5, z])), P(box(0.07, 0.12, 4), '#fff3d9', [0, 0.75, 0]), P(box(0.07, 0.12, 4), '#fff3d9', [0, 0.38, 0])]);
const chicken = () => M([P(ball(0.24), '#c8642a', [0, 0.38, 0], undefined, [0.8, 0.9, 1.2]), P(ball(0.14), '#e6a13a', [0, 0.66, 0.24]), P(cone(0.22, 0.5, 5), '#1f3b34', [0, 0.62, -0.33], [-0.9, 0, 0]), P(box(0.04, 0.14, 0.16), '#e02d2d', [0, 0.83, 0.24]), P(cone(0.05, 0.13, 4), '#f3c62f', [0, 0.65, 0.42], [1.57, 0, 0]), [-0.08, 0.08].map((x) => P(box(0.03, 0.2, 0.03), '#e8a92e', [x, 0.1, 0]))]);

function padi() { // petak padi 6 x 5 m
  const v = [], c = [], A = new THREE.Color('#5fa83a'), B = new THREE.Color('#f0cb4e'), C = new THREE.Color('#9ccf45');
  for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) {
    const x = -2.8 + i * 0.5 + R(-0.12, 0.12), z = -2.3 + j * 0.56 + R(-0.12, 0.12), h = R(0.7, 1), tip = rnd() < 0.6 ? B : C;
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + R(0, 1), s = R(0.12, 0.34); v.push(x - Math.sin(a) * 0.09, 0, z + Math.cos(a) * 0.09, x + Math.sin(a) * 0.09, 0, z - Math.cos(a) * 0.09, x + Math.cos(a) * s, h, z + Math.sin(a) * s); c.push(...A.toArray(), ...A.toArray(), ...tip.toArray()); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g;
}
const scarecrow = () => M([P(box(0.1, 2.3, 0.1), '#7a5233', [0, 1.15, 0]), P(box(1.9, 0.1, 0.1), '#7a5233', [0, 1.6, 0]), P(box(0.8, 0.9, 0.3), '#e0483e', [0, 1.35, 0]), P(box(0.5, 0.26, 0.26), '#e0483e', [0.6, 1.62, 0]), P(box(0.5, 0.26, 0.26), '#e0483e', [-0.6, 1.62, 0]), P(ball(0.27), '#ecd3a0', [0, 2.1, 0]), P(cone(0.62, 0.4, 9), '#d6a748', [0, 2.42, 0])]);
const egret = () => M([P(ball(0.24), '#ffffff', [0, 0.75, 0], undefined, [0.7, 0.8, 1.4]), P(cyl(0.05, 0.07, 0.6, 5), '#ffffff', [0, 1.1, 0.3], [0.25, 0, 0]), P(ball(0.1), '#ffffff', [0, 1.42, 0.4]), P(cone(0.04, 0.3, 4), '#f0a92b', [0, 1.4, 0.6], [1.57, 0, 0]), [-0.07, 0.07].map((x) => P(box(0.03, 0.6, 0.03), '#3a3a3a', [x, 0.3, 0]))]);

function boat(hull, stripe, sail) {
  const N = 8, o = [], q1 = [], q2 = [], q3 = [], sec = (i) => { const u = i / N * 2 - 1, w = 1.05 * (1 - Math.abs(u) ** 2.4) + 0.03; return { z: u * 3.6, w, top: 1 + 0.95 * u * u * Math.abs(u), bot: 0.15 + 0.7 * u * u * u * u }; };
  for (let i = 0; i < N; i++) for (const s of [1, -1]) {
    const a = sec(i), b = sec(i + 1), ma = a.top - 0.32, mb = b.top - 0.32;
    q1.push([[0, a.bot, a.z], [0, b.bot, b.z], [s * b.w * 0.85, mb, b.z], [s * a.w * 0.85, ma, a.z]]);
    q2.push([[s * a.w * 0.85, ma, a.z], [s * b.w * 0.85, mb, b.z], [s * b.w, b.top, b.z], [s * a.w, a.top, a.z]]);
    q3.push([[0, 0.72, a.z * 0.9], [0, 0.72, b.z * 0.9], [s * b.w * 0.8, 0.72, b.z * 0.9], [s * a.w * 0.8, 0.72, a.z * 0.9]]);
  }
  o.push(P(quad(q1), hull), P(quad(q2), stripe), P(quad(q3), '#b98750'));
  for (const z of [-1.4, 0.2, 1.6]) o.push(P(box(1.7, 0.08, 0.35), '#8d5f35', [0, 0.95, z]));
  if (sail) o.push(P(cyl(0.06, 0.08, 4.2), '#7a5233', [0, 2.8, 0.4]), P(quad([[[0, 1.4, 0.35], [0, 4.7, 0.35], [0.25, 3.2, -1.2], [0.15, 1.5, -2.2]]]), sail));
  return M(o);
}
const parasol = () => M([P(cyl(0.05, 0.05, 2.6), '#fff', [0, 1.3, 0]), [...Array(8)].map((_, i) => { const a = i * Math.PI / 4, b = a + Math.PI / 4; return P(quad([[[0, 2.9, 0], [Math.cos(a) * 1.5, 2.2, Math.sin(a) * 1.5], [Math.cos(b) * 1.5, 2.2, Math.sin(b) * 1.5], [0, 2.9, 0]]]), i % 2 ? '#ffffff' : '#ef4b4b', undefined, undefined, undefined, { jit: 0 }); }), P(box(0.8, 0.1, 2), '#38a7c9', [1.3, 0.35, 0]), P(box(0.8, 0.1, 0.8), '#38a7c9', [1.3, 0.6, -1.2], [0.7, 0, 0])]);
const stall = () => M([[-1.5, 1.5].flatMap((x) => [-1, 1].map((z) => P(box(0.12, 2.6, 0.12), '#fff', [x, 1.3, z]))), P(box(3.2, 1, 0.9), '#19a5a0', [0, 0.5, 0.8]), P(box(3.3, 0.1, 1.1), '#fff3d9', [0, 1.05, 0.8]), [...Array(6)].map((_, i) => P(box(0.62, 0.1, 2.8), i % 2 ? '#fff' : '#f2a02c', [-1.55 + i * 0.62, 2.7, 0.1], [0.16, 0, 0], undefined, { jit: 0 })), [...Array(7)].map((_, i) => P(ball(0.2), i % 2 ? '#6fae3b' : '#d98b2b', [-1.2 + i * 0.4, 1.28, 0.8]))]);
const wau = () => { // wau bulan
  const o = [], half = (R1, R2, off, c, z) => { const q = []; for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 10, b = a + Math.PI / 10; q.push([[Math.cos(a) * R1, Math.sin(a) * R1, z], [Math.cos(b) * R1, Math.sin(b) * R1, z], [Math.cos(b) * R2, Math.sin(b) * R2 * off, z], [Math.cos(a) * R2, Math.sin(a) * R2 * off, z]]); } return P(quad(q), c, undefined, undefined, undefined, { jit: 0.02 }); };
  o.push(half(1.15, 0.95, 0.35, '#d4342f', 0), half(1, 0.9, 0.5, '#ffd23e', 0.02));
  o.push(P(quad([[[-1.9, 0.75, 0], [0, 0.35, 0], [1.9, 0.75, 0], [0, 1.25, 0]]]), '#d4342f', [0, 0, 0.01]), P(quad([[[-1.3, 0.77, 0], [0, 0.5, 0], [1.3, 0.77, 0], [0, 1.08, 0]]]), '#ffd23e', [0, 0, 0.03]), P(ball(0.17), '#1f4fa3', [0, 0.8, 0.05]), P(box(0.07, 2.6, 0.04), '#5b3a1f', [0, 0, 0]));
  return M(o);
};

// ---------- Halangan ----------
const log = () => M([P(cyl(0.36, 0.38, 2.15, 9), '#9a7146', [0, 0.38, 0], [0, 0, 1.57]), [-1.08, 1.08].map((x) => P(cyl(0.3, 0.3, 0.05, 9), '#f0cf96', [x, 0.38, 0], [0, 0, 1.57])), [-0.5, 0.35].map((x) => P(cyl(0.385, 0.395, 0.1, 9), '#6f4e2e', [x, 0.38, 0], [0, 0, 1.57])), P(ball(0.2), '#6cc04a', [0.6, 0.72, 0.1], undefined, [1.5, 0.5, 1])]);
const baskets = () => M([-0.62, 0.62].map((x) => [P(cyl(0.5, 0.38, 0.5, 9), '#c99249', [x, 0.25, 0]), P(cyl(0.53, 0.53, 0.09, 9), '#8f5f2a', [x, 0.5, 0]), [0, 1, 2, 3].map((i) => P(ball(0.23, 0), i % 2 ? '#9fb23c' : '#b9c24a', [x + Math.cos(i * 1.6) * 0.22, 0.6, Math.sin(i * 1.6) * 0.22])), P(ball(0.22, 0), '#a8b840', [x, 0.76, 0])]));
const sandcastle = () => M([P(box(1.9, 0.4, 0.8), '#e8bd6d', [0, 0.2, 0]), [-0.75, 0, 0.75].map((x, i) => [P(cyl(0.25, 0.3, i === 1 ? 0.55 : 0.4, 8), '#f1cc82', [x, i === 1 ? 0.6 : 0.5, 0]), P(cone(0.25, 0.25, 8), '#d99f4c', [x, i === 1 ? 0.98 : 0.8, 0])]), P(box(0.3, 0.18, 0.02), '#e23b3b', [0.16, 1.2, 0])]);
function ampaian() { // ampaian kain batik
  const o = [];
  for (const x of [-1.04, 1.04]) o.push(P(cyl(0.07, 0.08, 3.1, 6), '#d9bd55', [x, 1.55, 0]), P(cyl(0.085, 0.085, 0.07, 6), '#8f7a2c', [x, 1, 0]), P(cyl(0.085, 0.085, 0.07, 6), '#8f7a2c', [x, 2, 0]));
  o.push(P(cyl(0.05, 0.05, 2.2, 6), '#d9bd55', [0, 2.8, 0], [0, 0, 1.57]));
  for (const [x, c, d] of [[-0.52, '#d8286a', '#ffd23e'], [0.5, '#1c62b9', '#ffffff']]) {
    o.push(P(box(0.94, 1.55, 0.06), c, [x, 2.02, 0]));
    for (let i = 0; i < 3; i++) o.push(P(box(0.94, 0.08, 0.08), d, [x, 1.4 + i * 0.5, 0], undefined, undefined, { jit: 0 }));
    for (let i = 0; i < 6; i++) o.push(P(box(0.15, 0.15, 0.08), d, [x - 0.3 + (i % 3) * 0.3, 1.65 + (i > 2 ? 0.5 : 0), 0], [0, 0, 0.785], undefined, { jit: 0 }));
  }
  return M(o);
}
const net = () => M([[-1.04, 1.04].map((x) => P(cyl(0.08, 0.1, 3.1, 6), '#7a5233', [x, 1.55, 0])), P(cyl(0.06, 0.06, 2.2, 6), '#7a5233', [0, 2.8, 0], [0, 0, 1.57]), [...Array(8)].map((_, i) => P(box(0.05, 1.5, 0.05), '#13806f', [-0.9 + i * 0.257, 2.03, 0])), [...Array(6)].map((_, i) => P(box(2, 0.05, 0.05), '#13806f', [0, 1.32 + i * 0.28, 0])), [-0.7, 0, 0.7].map((x) => P(ball(0.17), '#ff7a2e', [x, 1.3, 0.05]))]);
function buffalo() {
  const o = [P(ball(0.8), '#5a5560', [0, 1.15, -0.1], undefined, [0.95, 0.88, 1.45], { top: '#77707c' }), P(box(0.62, 0.6, 0.75), '#625c69', [0, 1.35, 1.2]), P(box(0.5, 0.36, 0.4), '#857c88', [0, 1.2, 1.65]), P(box(0.07, 0.8, 0.07), '#4a4550', [0, 1, -1.25], [0.2, 0, 0])];
  for (const x of [-0.42, 0.42]) for (const z of [-0.75, 0.65]) o.push(P(box(0.28, 0.75, 0.3), '#4a4550', [x, 0.37, z]));
  for (const s of [-1, 1]) o.push(P(cone(0.12, 0.75, 6), '#e9dfc9', [s * 0.62, 1.72, 1.1], [0, 0, -s * 1.15]), P(cone(0.07, 0.4, 6), '#e9dfc9', [s * 1, 1.98, 1.1], [0, 0, -s * 0.2]), P(box(0.34, 0.16, 0.1), '#4a4550', [s * 0.45, 1.42, 1.05]), P(ball(0.07), '#ffffff', [s * 0.24, 1.45, 1.58]), P(ball(0.045), '#111', [s * 0.24, 1.45, 1.64]));
  o.push(P(cyl(0.05, 0.05, 0.75, 6), '#ffd23e', [0, 1, 1.05], [0, 0, 1.57]), P(ball(0.13), '#ffd23e', [0, 0.85, 1.35]));
  return M(o);
}
function cart() { // kereta sorong buah
  const o = [P(box(1.7, 0.7, 2), '#e8433a', [0, 0.95, 0]), P(box(1.75, 0.16, 2.05), '#ffd23e', [0, 1.05, 0]), P(box(1.9, 0.1, 2.2), '#fff3d9', [0, 1.35, 0])];
  for (const x of [-0.92, 0.92]) o.push(P(cyl(0.5, 0.5, 0.12, 12), '#5d3a20', [x, 0.5, 0], [0, 0, 1.57]), P(cyl(0.32, 0.32, 0.14, 12), '#ffd23e', [x, 0.5, 0], [0, 0, 1.57]), P(box(0.1, 1.4, 0.1), '#fff', [x * 0.9, 2, 0.9]), P(box(0.1, 1.4, 0.1), '#fff', [x * 0.9, 2, -0.9]));
  for (let i = 0; i < 4; i++) o.push(P(box(0.5, 0.1, 2.5), i % 2 ? '#fff' : '#2aa86b', [-0.75 + i * 0.5, 2.72, 0], undefined, undefined, { jit: 0 }));
  for (let i = 0; i < 12; i++) o.push(P(ball(0.22), ['#ff9c2a', '#6fae3b', '#ffd23e', '#e23b3b'][i % 4], [-0.6 + (i % 4) * 0.4, 1.55, -0.6 + Math.floor(i / 4) * 0.6]));
  return M(o);
}
const beachball = () => M([P(ball(0.95, 2), '#ffffff', [0, 0.95, 0], undefined, undefined, { jit: 0.02 }), ['#ef4b4b', '#2f86d6', '#ffd23e'].map((c, i) => P(new THREE.SphereGeometry(0.97, 6, 10, i * 2.09, 1.05), c, [0, 0.95, 0], [0.4, 0, 0.3], undefined, { jit: 0.02 }))]);

const coin = () => M([P(cyl(0.42, 0.42, 0.1, 18), '#ffc22e', [0, 0, 0], [1.57, 0, 0], undefined, { jit: 0 }), P(cyl(0.3, 0.3, 0.13, 18), '#ffe27a', [0, 0, 0], [1.57, 0, 0], undefined, { jit: 0 }), P(box(0.12, 0.34, 0.15), '#f09a12', undefined, undefined, undefined, { jit: 0 })]);
const ketupat = () => { // nyawa tambahan
  const o = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o.push(P(box(0.24, 0.24, 0.34), (i + j) % 2 ? '#b8e04e' : '#4fa838', [(i - 1.5) * 0.24, (j - 1.5) * 0.24, 0], undefined, undefined, { jit: 0.03 }));
  const g = M(o); g.rotateZ(Math.PI / 4); return M([g, P(box(0.06, 0.5, 0.06), '#d8d65a', [0, 0.85, 0]), P(box(0.06, 0.45, 0.06), '#d8d65a', [-0.1, -0.85, 0], [0, 0, -0.3]), P(box(0.06, 0.45, 0.06), '#d8d65a', [0.1, -0.85, 0], [0, 0, 0.3])]);
};
function gate() {
  const o = [];
  for (const x of [-4.2, 4.2]) o.push(P(box(0.55, 5.4, 0.55), '#7b4a28', [x, 2.7, 0]), P(box(0.9, 0.7, 0.9), '#fff3d9', [x, 0.35, 0]), P(box(0.62, 0.25, 0.62), '#ffd23e', [x, 3.9, 0]), P(box(0.62, 0.25, 0.62), '#ffd23e', [x, 1.4, 0]));
  o.push(P(box(9.4, 1.25, 0.35), '#d4342f', [0, 5, 0]), P(box(9.6, 0.16, 0.45), '#ffd23e', [0, 4.38, 0]), P(box(9.6, 0.16, 0.45), '#ffd23e', [0, 5.64, 0]));
  for (let i = 0; i < 9; i++) o.push(P(box(0.55, 0.55, 0.4), i % 2 ? '#ffd23e' : '#fff', [-4 + i, 5, 0], [0, 0, 0.785], [0.8, 0.8, 1], { jit: 0 }));
  const r = P(roof(1.5, 1, 10.6, 0.5), '#5b3a22', [0, 5.7, 0], [0, Math.PI / 2, 0], undefined, { jit: 0.1 }); o.push(r);
  return M(o);
}

// ---------- Tanah (kepingan 20 m) ----------
const groundK = () => M([strip(-3.6, 3.6, 0, 0, '#cf7443', 9, 0.05), [-3.6, 3.6].map((x) => strip(x - 0.22, x + 0.22, 0.05, 0.05, '#f3e3c0')), strip(-14, -3.8, 0.06, -0.02, '#74bd49', 6, 0.07), strip(3.8, 14, -0.02 + 0.08, -0.02, '#74bd49', 6, 0.07), strip(-90, -14, 0.8, -0.02, '#62ad45', 8, 0.08), strip(14, 90, -0.02, 0.8, '#62ad45', 8, 0.08), dashes('#ffe9c4')]);
const dashes = (c) => [-1.2, 1.2].flatMap((x) => [...Array(5)].map((_, i) => P(box(0.13, 0.02, 2), c, [x, 0.02, -8 + i * 4], undefined, undefined, { jit: 0 })));
const groundS = () => M([strip(-3.6, 3.6, 0, 0, '#b98a55', 9, 0.05), dashes('#ffefc9'), [-1, 1].map((s) => [
  s < 0 ? strip(-5, -3.6, -0.5, 0, '#6db344', 2, 0.08) : strip(3.6, 5, 0, -0.5, '#6db344', 2, 0.08),
  s < 0 ? strip(-90, -5, -0.5, -0.5, '#7fb9c4', 8, 0.02) : strip(5, 90, -0.5, -0.5, '#7fb9c4', 8, 0.02),
  P(box(85, 0.3, 0.7), '#8a9a45', [s * 47.5, -0.4, -9.6], undefined, undefined, { top: '#86bf4c' }), P(box(85, 0.3, 0.5), '#8a9a45', [s * 47.5, -0.4, 0.4], undefined, undefined, { top: '#86bf4c' }),
  [12.2, 26, 40].map((x) => [...Array(10)].map((_, i) => P(box(0.7, 0.3, 2.01), '#86b04a', [s * x, -0.4, -9 + i * 2])))])]);
const groundP = () => M([[...Array(20)].map((_, i) => P(box(7.2, 0.12, 0.94), i % 2 ? '#c99a62' : '#b98853', [0, -0.06, -9.5 + i], undefined, undefined, { jit: 0.05 })), dashes('#fff6df'), [-3.65, 3.65].map((x) => strip(x - 0.13, x + 0.13, 0.06, 0.06, '#8d6137')),
  strip(-13, -3.6, -0.35, -0.12, '#f6dda3', 6, 0.03), strip(-15, -13, -0.5, -0.35, '#d9b878', 1, 0.03), strip(-16.2, -15, -0.42, -0.42, '#ffffff', 1, 0.01), strip(-22, -16.2, -0.5, -0.5, '#4fd3cf', 2, 0.03), strip(-34, -22, -0.52, -0.52, '#25b0c9', 3, 0.03), strip(-110, -34, -0.54, -0.54, '#1a86b8', 5, 0.03),
  strip(3.6, 16, -0.12, 0, '#f6dda3', 6, 0.03), strip(16, 90, 0, 1, '#7fbf55', 8, 0.08)]);

const spark = () => P(ball(0.13, 0), '#ffe27a', undefined, undefined, undefined, { jit: 0 });
const puff = () => P(ball(0.2, 0), '#f2dcb8', undefined, undefined, undefined, { jit: 0 });

// jenis -> [geometri, had bilangan, bayang?]
export const makeProps = () => ({
  g0: [groundK(), 12, 0], g1: [groundS(), 12, 0], g2: [groundP(), 12, 0],
  palm: [palm(), 90, 1], banana: [banana(), 50, 1], tree: [tree(), 50, 1], bushA: [bush('#ff4f9a'), 60, 1], bushB: [bush('#ffd23e'), 60, 1],
  houseA: [house('#2fa7a0', '#fff3d9', '#a4502e'), 12, 1], houseB: [house('#e9b44c', '#2b7a5b', '#7a4a35'), 12, 1], houseC: [house('#a8683c', '#d94f3d', '#5b4a44'), 12, 1],
  wakaf: [wakaf(), 16, 1], pole: [pole(), 20, 1], fence: [fence(), 90, 1], chicken: [chicken(), 30, 1],
  padi: [padi(), 400, 0], scarecrow: [scarecrow(), 16, 1], egret: [egret(), 24, 1],
  boatA: [boat('#e8433a', '#ffd23e'), 40, 1], boatB: [boat('#1c74c9', '#ffffff', '#fff3d9'), 16, 1], parasol: [parasol(), 20, 1], stall: [stall(), 16, 1], wau: [wau(), 12, 0],
  log: [log(), 40, 1], baskets: [baskets(), 40, 1], sandcastle: [sandcastle(), 40, 1], ampaian: [ampaian(), 40, 1], net: [net(), 40, 1], buffalo: [buffalo(), 30, 1], cart: [cart(), 30, 1], beachball: [beachball(), 30, 1],
  coin: [coin(), 200, 1], ketupat: [ketupat(), 6, 1], gate: [gate(), 4, 1], spark: [spark(), 160, 0], puff: [puff(), 60, 0],
});
export { ball, box, cyl, cone, P, M };
