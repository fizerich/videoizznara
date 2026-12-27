import { rnd, R, P, M, T, bigLeaf, crown, tufts, blob, box, cyl, cone, ball, quad, roof, frond, strip, THREE } from '../shapes.js';

function palm() {
  const out = [], tr = [], N = 14; let x = 0, y = 0;
  for (let i = 0; i < N; i++) {
    const lean = 0.02 + i * 0.022, h = 0.54, t = 1 - i / N;
    tr.push(P(cyl(0.14 + t * 0.03, 0.165 + t * t * 0.12, h, 10), i % 2 ? '#8d7f6c' : '#7a6d5c', [x + lean * h / 2, y + h / 2, 0], [0, 0, -lean], undefined, { smooth: true }));
    x += lean * h; y += h * 0.985;
  }
  out.push(T('bark', tr));
  for (let i = 0; i < 22; i++) { const k = i / 22, a = i * 2.39996 + R(-0.1, 0.1); out.push(bigLeaf([x + Math.cos(a) * 0.08, y + 0.1 - k * 0.25, -Math.sin(a) * 0.08], a, R(3, 3.6), R(1.25, 1.5), 2.3 - k * 2.2, 1.7 + k * 1.9, 0, k > 0.86 ? '#8c7a3a' : '#3f6424', k > 0.86 ? '#a08c4a' : '#87a844', 7)); }
  for (let i = 0; i < 7; i++) out.push(P(ball(0.17, 2), i % 3 ? '#7c8b2e' : '#a5712a', [x + Math.cos(i * 0.9) * 0.27, y - 0.25 - (i % 2) * 0.16, Math.sin(i * 0.9) * 0.27], undefined, [1, 1.15, 1], { smooth: true }));
  return M(out);
}
function banana() {
  const out = [T('bark', P(cyl(0.11, 0.2, 1.8, 10), '#8b9450', [0, 0.9, 0], undefined, undefined, { top: '#9db060', smooth: true }))];
  for (let i = 0; i < 10; i++) out.push(bigLeaf([0, 1.75, 0], i * 2.39996, R(1.7, 2.4), R(0.62, 0.8), 2.4 - i * 0.16, 1.1 + i * 0.13, 1, i > 8 ? '#8f8340' : '#4e7f2a', i > 8 ? '#a8984e' : '#93b94c', 6, 0.18));
  for (let i = 0; i < 14; i++) out.push(P(new THREE.CapsuleGeometry(0.045, 0.17, 3, 6), '#c2b53a', [0.36 + Math.cos(i * 1.57) * 0.09, 1.52 - Math.floor(i / 4) * 0.13, Math.sin(i * 1.57) * 0.09], [Math.sin(i * 1.57) * 0.7, 0, -Math.cos(i * 1.57) * 0.7], undefined, { smooth: true }));
  return M(out);
}
function tree() { // pokok rambutan
  const br = (a, b, ra, rb) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); return P(cyl(rb, ra, d.length(), 8), '#6e5a45', A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z], undefined, { smooth: true }); };
  const out = [T('bark', br([0, 0, 0], [0.05, 1.7, 0], 0.32, 0.2), br([0.05, 1.6, 0], [1, 2.9, 0.3], 0.17, 0.07), br([0.05, 1.6, 0], [-0.9, 3, -0.3], 0.16, 0.07), br([0.05, 1.6, 0], [0.1, 3.7, 0.2], 0.17, 0.06), br([0, 1.7, 0], [0.1, 2.7, 1], 0.12, 0.05))];
  const b = [[0, 3.4, 0, 1.45, 1.2], [1.15, 2.85, 0.35, 1.05, 0.8], [-1.05, 2.95, -0.35, 1.15, 0.8], [0.2, 4.2, -0.2, 1, 0.8], [0.1, 2.75, 1.05, 0.95, 0.7], [-0.1, 2.9, -1.05, 0.95, 0.7]]; out.push(crown(b, 26, 0.6, '#2c4a1c', '#84a548'));
  for (let i = 0; i < 26; i++) { const [x, y, z, q] = b[i % 6], a = i * 2.4; out.push(P(ball(0.085, 1), i % 3 ? '#b3271f' : '#d2602a', [x + Math.cos(a) * q, y - 0.35 + (i % 5) * 0.16, z + Math.sin(a) * q])); }
  return M(out);
}
const bush = (flower) => { const b = [[0, 0.5, 0, 0.55, 1.2], [0.55, 0.36, 0.15, 0.42], [-0.55, 0.38, 0, 0.44]]; return M([crown(b, 15, 0.34, '#2b4a1c', '#86a847'), [...Array(16)].map((_, i) => P(ball(0.05, 1), flower, [Math.cos(i * 2.4) * (0.35 + (i % 3) * 0.24), 0.62 + (i % 4) * 0.1, 0.3 + Math.sin(i * 1.7) * 0.3], undefined, [1.4, 0.8, 1.4]))]); };
const grass = () => tufts([...Array(9)].map(() => [R(-0.7, 0.7), R(-0.7, 0.7), R(0.28, 0.55), R(0.5, 0.8)]), '#4d6a28', '#9aae55');

function house(wall, trim, roofC) {
  const o = [], tag = (t, g) => { g.userData.m = t; return g; };
  for (const x of [-2.3, 0, 2.3]) for (const z of [-2.2, 0, 2.2]) o.push(tag('plank', P(box(0.24, 1.3, 0.24), '#6b4a30', [x, 0.65, z])), tag('plaster', P(box(0.45, 0.2, 0.45), '#cfc8b8', [x, 0.1, z])));
  o.push(tag('plank', P(box(5.4, 0.2, 5.2), '#8a5f3b', [0, 1.4, 0])));
  for (let i = 0; i < 9; i++) o.push(tag('plank', P(box(4.9, 0.24, 4.7), wall, [0, 1.65 + i * 0.245, 0], [0, 0, 0], [1, 1, 1], { jit: 0.05 })));
  for (const [z, ry] of [[-1.2, 0], [1.2, 0]]) for (const x of [-2.5, 2.5]) o.push(P(box(0.08, 1.15, 0.95), '#1c2226', [x, 2.65, z]), P(box(0.12, 1.25, 0.5), trim, [x * 1.04, 2.65, z - 0.72], [0, ry, 0]), P(box(0.12, 1.25, 0.5), trim, [x * 1.04, 2.65, z + 0.72]), P(box(0.14, 0.14, 1.1), '#d9cfb4', [x, 3.3, z]));
  for (const x of [-1.5, 1.5]) o.push(P(box(0.95, 1.15, 0.08), '#1c2226', [x, 2.65, 2.4]), P(box(0.42, 1.25, 0.12), trim, [x - 0.68, 2.65, 2.44]), P(box(0.42, 1.25, 0.12), trim, [x + 0.68, 2.65, 2.44]));
  o.push(tag('plank', P(box(1, 1.9, 0.1), trim, [0, 2.4, 2.4])));
  for (const z of [-1.2, 1.2]) for (const x of [-2.55, 2.55]) for (let i = 0; i < 4; i++) o.push(P(box(0.05, 1.1, 0.035), '#8a7a5c', [x, 2.65, z - 0.33 + i * 0.22]));
  // bumbung dua lapis & tebar layar
  o.push(tag('roof', P(roof(6.6, 1.3, 6.4), roofC, [0, 3.7, 0], undefined, undefined, { jit: 0.02 })), tag('roof', P(roof(4.4, 2.3, 6), roofC, [0, 4.25, 0], undefined, undefined, { jit: 0.02 })));
  for (const z of [3.03, -3.03]) o.push(tag('plank', P(roof(3.9, 2, 0.06), '#f3dfae', [0, 4.3, z])), P(box(0.12, 1.1, 0.1), trim, [0, 6.8, z]), P(box(0.1, 1.9, 0.12), trim, [0, 5.1, z]));
  // anjung & tangga batu
  o.push(tag('plank', P(box(2.6, 0.18, 1.6), '#8a5f3b', [0, 1.4, 3.3])), tag('roof', P(roof(3.2, 1.1, 2), roofC, [0, 3.2, 3.5])));
  for (const x of [-1.2, 1.2]) o.push(P(box(0.14, 3.1, 0.14), '#d9cfb4', [x, 1.7, 4]), P(box(0.08, 0.5, 1.4), trim, [x, 1.75, 3.35]));
  for (let i = 0; i < 5; i++) o.push(tag('plaster', P(box(1.2, 0.27, 0.4), i % 2 ? '#cfc7b6' : '#c9a596', [0, 1.2 - i * 0.27, 4.3 + i * 0.36])));
  // lapisan bahan ikut warna asal
  for (const g of o.flat(9)) { const t = g.userData.m; if (t) T(t, g); }
  return M(o);
}
const wakaf = () => M([
  [-1.3, 1.3].flatMap((x) => [-1.3, 1.3].map((z) => T('bark', P(box(0.18, 2.7, 0.18), '#6d543c', [x, 1.35, z])))),
  T('plank', P(box(3, 0.16, 3), '#8d6a47', [0, 0.8, 0])), T('thatch', P(cone(2.7, 1.5, 4), '#8f7448', [0, 3.35, 0], [0, Math.PI / 4, 0], undefined, { top: '#6f5836', jit: 0.04 })),
  P(box(2.6, 0.08, 0.08), '#7a5233', [0, 1.3, -1.3])]);
const pole = () => M([T('bark', P(cyl(0.12, 0.17, 7, 10), '#6f665a', [0, 3.5, 0], undefined, undefined, { smooth: true })), P(box(2, 0.14, 0.14), '#5d5146', [0, 6.5, 0]), [-0.8, 0, 0.8].map((x) => P(cyl(0.07, 0.07, 0.25), '#e8f1ee', [x, 6.7, 0]))]);
const fence = () => M(T('deck', [-1.5, -0.5, 0.5, 1.5].map((z, i) => P(box(0.09, 1 + (i % 2) * 0.05, 0.13), '#a79a84', [0, 0.5, z], [0, 0, R(-0.03, 0.03)])), P(box(0.05, 0.1, 4), '#9c8f79', [0.05, 0.75, 0]), P(box(0.05, 0.1, 4), '#9c8f79', [0.05, 0.38, 0])));
const chicken = () => M([blob([[0, 0.36, -0.08, 0.17, 0, 0.42, 0.1, 0.15, '#8a3f18'], [0, 0.42, 0.12, 0.12, 0, 0.66, 0.2, 0.06, '#b5682a'], [0, 0.71, 0.22, 0.075, 0, 0.7, 0.25, 0.05, '#a8501f'], [0, 0.44, -0.2, 0.1, 0, 0.72, -0.4, 0.04, '#16241f'], [0, 0.42, -0.22, 0.09, 0, 0.55, -0.48, 0.03, '#1d2f2a'], [0.13, 0.4, 0.04, 0.06, 0.15, 0.36, -0.18, 0.03, '#5a2812'], [-0.13, 0.4, 0.04, 0.06, -0.15, 0.36, -0.18, 0.03, '#5a2812'], [0.06, 0.26, 0, 0.055, 0.07, 0.12, 0, 0.018, '#8a5a1e'], [-0.06, 0.26, 0, 0.055, -0.07, 0.12, 0, 0.018, '#8a5a1e']], 0.052, 0.05),
  [-0.07, 0.07].map((x) => [P(cyl(0.014, 0.014, 0.16, 5), '#c08a2c', [x, 0.08, 0]), [-0.4, 0, 0.4].map((a) => P(box(0.018, 0.015, 0.11), '#c08a2c', [x + a * 0.08, 0.01, 0.045], [0, a, 0]))]), P(box(0.02, 0.09, 0.13), '#b51d1a', [0, 0.8, 0.23]), P(box(0.03, 0.06, 0.03), '#b51d1a', [0, 0.63, 0.3]), P(cone(0.025, 0.08, 6), '#d3a53a', [0, 0.705, 0.33], [1.57, 0, 0]), [-0.06, 0.06].map((x) => P(ball(0.013, 1), '#0a0a0a', [x, 0.735, 0.26]))]);

const padi = () => tufts([...Array(9)].flatMap((_, j) => [...Array(7)].map((_, i) => [-2.6 + i * 0.86 + R(-0.12, 0.12), -2.3 + j * 0.57 + R(-0.1, 0.1), R(0.75, 1.02), R(0.85, 1.05), R(-0.5, 0.5), 0.1])), '#55752b', '#c9b455');
const scarecrow = () => M([P(box(0.1, 2.3, 0.1), '#7a5233', [0, 1.15, 0]), P(box(1.9, 0.1, 0.1), '#7a5233', [0, 1.6, 0]), P(box(0.8, 0.9, 0.3), '#e0483e', [0, 1.35, 0]), P(box(0.5, 0.26, 0.26), '#e0483e', [0.6, 1.62, 0]), P(box(0.5, 0.26, 0.26), '#e0483e', [-0.6, 1.62, 0]), P(ball(0.27), '#ecd3a0', [0, 2.1, 0]), P(cone(0.62, 0.4, 9), '#d6a748', [0, 2.42, 0])]);
const egret = () => M([blob([[0, 0.72, -0.22, 0.09, 0, 0.8, 0.14, 0.13, '#f4f3ee'], [0, 0.85, 0.18, 0.08, 0, 1.12, 0.12, 0.04, '#f4f3ee'], [0, 1.12, 0.12, 0.04, 0, 1.38, 0.28, 0.035, '#f4f3ee'], [0, 1.4, 0.3, 0.055, 0, 1.39, 0.38, 0.03, '#f4f3ee'], [0, 0.72, -0.25, 0.07, 0, 0.62, -0.46, 0.02, '#e6e4dc']], 0.052, 0.05), P(cone(0.022, 0.24, 6), '#d9a233', [0, 1.385, 0.5], [1.62, 0, 0]), [-0.06, 0.06].map((x) => P(cyl(0.014, 0.014, 0.7, 5), '#1d1d1b', [x, 0.35, 0])), [-0.035, 0.035].map((x) => P(ball(0.01, 1), '#111', [x, 1.41, 0.36]))]);

function boat(hull, stripe, sail) {
  const N = 8, o = [], q1 = [], q2 = [], q3 = [], sec = (i) => { const u = i / N * 2 - 1, w = 1.05 * (1 - Math.abs(u) ** 2.4) + 0.03; return { z: u * 3.6, w, top: 1 + 0.95 * u * u * Math.abs(u), bot: 0.15 + 0.7 * u * u * u * u }; };
  for (let i = 0; i < N; i++) for (const s of [1, -1]) {
    const a = sec(i), b = sec(i + 1), ma = a.top - 0.32, mb = b.top - 0.32;
    q1.push([[0, a.bot, a.z], [0, b.bot, b.z], [s * b.w * 0.85, mb, b.z], [s * a.w * 0.85, ma, a.z]]);
    q2.push([[s * a.w * 0.85, ma, a.z], [s * b.w * 0.85, mb, b.z], [s * b.w, b.top, b.z], [s * a.w, a.top, a.z]]);
    q3.push([[0, 0.72, a.z * 0.9], [0, 0.72, b.z * 0.9], [s * b.w * 0.8, 0.72, b.z * 0.9], [s * a.w * 0.8, 0.72, a.z * 0.9]]);
  }
  o.push(T('deck', P(quad(q1), hull), P(quad(q2), stripe)), T('plank', P(quad(q3), '#9a7a55')));
  for (const z of [-1.4, 0.2, 1.6]) o.push(T('plank', P(box(1.7, 0.08, 0.35), '#7e6040', [0, 0.95, z])));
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
const log = () => M([T('bark', P(cyl(0.35, 0.39, 2.15, 16), '#6a5340', [0, 0.38, 0], [0, 0, 1.57], undefined, { smooth: false, jit: 0.03 }), P(cyl(0.09, 0.12, 0.3, 8), '#6a5340', [0.45, 0.75, 0.12], [0.3, 0, 0.2])), [-1.085, 1.085].flatMap((x) => [[0.33, '#b89468'], [0.24, '#a37c52'], [0.15, '#bb986c'], [0.07, '#94703f']].map(([q, c], i) => P(cyl(q, q, 0.02, 14), c, [x + Math.sign(x) * i * 0.006, 0.38, 0], [0, 0, 1.57], undefined, { jit: 0.02 }))), T('grass', P(ball(0.2, 2), '#5d7a33', [-0.5, 0.7, 0.05], undefined, [2, 0.35, 1.1]))]);
const baskets = () => M([-0.62, 0.62].map((x) => [T('thatch', P(cyl(0.5, 0.38, 0.5, 16), '#a5814f', [x, 0.25, 0]), P(new THREE.TorusGeometry(0.5, 0.045, 6, 18), '#7f5f36', [x, 0.5, 0], [1.571, 0, 0])), [0, 1, 2, 3].map((i) => P(ball(0.21, 2), i % 2 ? '#7c8a34' : '#97974a', [x + Math.cos(i * 1.6) * 0.22, 0.6, Math.sin(i * 1.6) * 0.22])), P(ball(0.2, 2), '#87913a', [x, 0.76, 0])]));
const sandcastle = () => M([T('sand', P(box(1.9, 0.4, 0.8), '#e8bd6d', [0, 0.2, 0]), [-0.75, 0, 0.75].map((x, i) => [P(cyl(0.25, 0.3, i === 1 ? 0.55 : 0.4, 8), '#f1cc82', [x, i === 1 ? 0.6 : 0.5, 0]), P(cone(0.25, 0.25, 8), '#d99f4c', [x, i === 1 ? 0.98 : 0.8, 0])])), P(box(0.3, 0.18, 0.02), '#e23b3b', [0.16, 1.2, 0])]);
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
function buffalo() { // kerbau sawah
  const H = '#3d3a3a', D = '#2b2929', L = '#575150', c = [[0, 1.12, -0.8, 0.5, 0, 1.18, 0.55, 0.52, H], [0, 1, -0.3, 0.55, 0, 0.98, 0.3, 0.54, H], [0, 1.45, 0.5, 0.3, 0, 1.4, 1, 0.26, H], [0, 1.42, 0.95, 0.25, 0, 1.3, 1.35, 0.22, H], [0, 1.27, 1.35, 0.2, 0, 1.05, 1.72, 0.155, L], [0, 1.02, 1.74, 0.15, 0, 1.01, 1.8, 0.13, D], [0, 1.3, -1.2, 0.1, 0, 0.62, -1.32, 0.035, D], [0, 0.6, -1.32, 0.05, 0, 0.48, -1.33, 0.03, '#151413']];
  for (const s of [-1, 1]) c.push([s * 0.27, 0.95, 0.62, 0.21, s * 0.27, 0.5, 0.66, 0.115, H], [s * 0.27, 0.5, 0.66, 0.11, s * 0.27, 0.12, 0.64, 0.09, D], [s * 0.27, 0.06, 0.66, 0.1, s * 0.27, 0.05, 0.71, 0.09, '#161514'],
    [s * 0.28, 0.98, -0.85, 0.27, s * 0.28, 0.55, -0.82, 0.13, H], [s * 0.28, 0.55, -0.82, 0.12, s * 0.28, 0.12, -0.9, 0.09, D], [s * 0.28, 0.06, -0.87, 0.1, s * 0.28, 0.05, -0.82, 0.09, '#161514'],
    [s * 0.2, 1.45, 1.12, 0.07, s * 0.52, 1.38, 1.06, 0.045, H], [s * 0.38, 1.42, 1.09, 0.075, s * 0.5, 1.37, 1.07, 0.05, D]);
  const o = [T('mud', blob(c, 0.062, 0.16))], hp = [[0.14, 1.5, 1.2], [0.38, 1.6, 1.12], [0.62, 1.66, 0.95], [0.78, 1.72, 0.7], [0.8, 1.8, 0.46]];
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) o.push(blob([[s * hp[i][0], hp[i][1], hp[i][2], 0.082 - i * 0.017, s * hp[i + 1][0], hp[i + 1][1], hp[i + 1][2], 0.065 - i * 0.017, i > 2 ? '#1e1c1a' : '#5e564b']], 0.03, 0.02)); o.push(P(ball(0.036, 2), '#0b0909', [s * 0.175, 1.31, 1.44], undefined, undefined, { smooth: true }), P(ball(0.022, 1), '#0b0909', [s * 0.07, 1.06, 1.91])); }
  o.push(P(new THREE.TorusGeometry(0.3, 0.018, 5, 18), '#b98a3a', [0, 1.36, 1.02], [0.25, 0, 0])); return M(o);
}
function cart() { // kereta sorong buah
  const o = [T('plank', P(box(1.7, 0.7, 2), '#a8392c', [0, 0.95, 0])), P(box(1.75, 0.16, 2.05), '#ffd23e', [0, 1.05, 0]), T('plank', P(box(1.9, 0.1, 2.2), '#a98f6a', [0, 1.35, 0]))];
  for (const x of [-0.92, 0.92]) o.push(P(new THREE.TorusGeometry(0.44, 0.06, 8, 24), '#1b1a19', [x, 0.5, 0], [0, 1.571, 0]), P(new THREE.TorusGeometry(0.37, 0.025, 6, 24), '#9a9c9e', [x, 0.5, 0], [0, 1.571, 0]), [...Array(8)].map((_, i) => P(cyl(0.01, 0.01, 0.74, 4), '#b9bbbd', [x, 0.5, 0], [i * 0.3927, 0, 0])), P(cyl(0.07, 0.07, 0.16, 8), '#8a8c8e', [x, 0.5, 0], [0, 0, 1.57]), P(box(0.1, 1.4, 0.1), '#fff', [x * 0.9, 2, 0.9]), P(box(0.1, 1.4, 0.1), '#fff', [x * 0.9, 2, -0.9]));
  for (let i = 0; i < 4; i++) o.push(P(box(0.5, 0.05, 2.5), i % 2 ? '#e9e5da' : '#2b7d55', [-0.75 + i * 0.5, 2.72, 0], undefined, undefined, { jit: 0 }));
  for (let i = 0; i < 12; i++) o.push(P(ball(0.2, 2), ['#d9801f', '#5f8a30', '#d9ad2f', '#b0281f'][i % 4], [-0.6 + (i % 4) * 0.4, 1.55, -0.6 + Math.floor(i / 4) * 0.6]));
  return M(o);
}
const beachball = () => M(T('gloss', [P(ball(0.95, 3), '#ffffff', [0, 0.95, 0], undefined, undefined, { jit: 0.02 }), ['#d23a35', '#2a6fb4', '#e6b32f'].map((c, i) => P(new THREE.SphereGeometry(0.965, 10, 16, i * 2.09, 1.05), c, [0, 0.95, 0], [0.4, 0, 0.3], undefined, { jit: 0.02 }))]));

const coin = () => M(T('gloss', [P(cyl(0.42, 0.42, 0.1, 18), '#ffc22e', [0, 0, 0], [1.57, 0, 0], undefined, { jit: 0 }), P(cyl(0.3, 0.3, 0.13, 18), '#ffe27a', [0, 0, 0], [1.57, 0, 0], undefined, { jit: 0 }), P(box(0.12, 0.34, 0.15), '#f09a12', undefined, undefined, undefined, { jit: 0 })]));
const ketupat = () => { // nyawa tambahan
  const o = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o.push(P(box(0.24, 0.24, 0.34), (i + j) % 2 ? '#b8e04e' : '#4fa838', [(i - 1.5) * 0.24, (j - 1.5) * 0.24, 0], undefined, undefined, { jit: 0.03 }));
  const g = M(o); g.rotateZ(Math.PI / 4); return M([g, P(box(0.06, 0.5, 0.06), '#d8d65a', [0, 0.85, 0]), P(box(0.06, 0.45, 0.06), '#d8d65a', [-0.1, -0.85, 0], [0, 0, -0.3]), P(box(0.06, 0.45, 0.06), '#d8d65a', [0.1, -0.85, 0], [0, 0, 0.3])]);
};
function gate() {
  const o = [];
  for (const x of [-4.2, 4.2]) o.push(T('deck', P(box(0.55, 5.4, 0.55), '#7a5a3f', [x, 2.7, 0])), T('plaster', P(box(0.9, 0.7, 0.9), '#cfc7b6', [x, 0.35, 0])), P(box(0.62, 0.25, 0.62), '#ffd23e', [x, 3.9, 0]), P(box(0.62, 0.25, 0.62), '#ffd23e', [x, 1.4, 0]));
  o.push(T('plank', P(box(9.4, 1.25, 0.35), '#a8302a', [0, 5, 0])), P(box(9.6, 0.16, 0.45), '#ffd23e', [0, 4.38, 0]), P(box(9.6, 0.16, 0.45), '#ffd23e', [0, 5.64, 0]));
  for (let i = 0; i < 9; i++) o.push(P(box(0.55, 0.55, 0.4), i % 2 ? '#ffd23e' : '#fff', [-4 + i, 5, 0], [0, 0, 0.785], [0.8, 0.8, 1], { jit: 0 }));
  const r = P(roof(1.5, 1, 10.6, 0.5), '#5b3a22', [0, 5.7, 0], [0, Math.PI / 2, 0], undefined, { jit: 0.1 }); T('roof', r); o.push(r);
  return M(o);
}

// ---------- Tanah (kepingan 20 m) ----------
const groundK = () => M([T('soil', strip(-3.75, 3.75, 0, 0, '#a87a5a', 9, 0.02), dashes('#d2b397')), T('grass', strip(-14, -3.7, 0.05, -0.02, '#62793a', 6, 0.03), strip(3.7, 14, 0.06, -0.02, '#62793a', 6, 0.03), strip(-90, -14, 0.8, -0.02, '#5b7436', 8, 0.03), strip(14, 90, -0.02, 0.8, '#5b7436', 8, 0.03))]);
const dashes = (c) => [-1.2, 1.2].flatMap((x) => [...Array(5)].map((_, i) => P(box(0.1, 0.012, 1.6), c, [x, 0.004, -8 + i * 4], undefined, undefined, { jit: 0 })));
const bund = (g) => T('grass', g);
const groundS = () => M([T('mud', strip(-3.6, 3.6, 0, 0, '#94785a', 9, 0.02), dashes('#c9b08c')), [-1, 1].map((s) => [
  bund(s < 0 ? strip(-5, -3.6, -0.5, 0, '#5f7a35', 2, 0.03) : strip(3.6, 5, 0, -0.5, '#5f7a35', 2, 0.03)),
  T('water', s < 0 ? strip(-90, -5, -0.5, -0.5, '#4d5a4c', 8, 0) : strip(5, 90, -0.5, -0.5, '#4d5a4c', 8, 0)),
  bund(P(box(85, 0.3, 0.7), '#62793a', [s * 47.5, -0.4, -9.6])), bund(P(box(85, 0.3, 0.5), '#62793a', [s * 47.5, -0.4, 0.4])),
  [12.2, 26, 40].map((x) => [...Array(10)].map((_, i) => bund(P(box(0.7, 0.3, 2.01), '#62793a', [s * x, -0.4, -9 + i * 2]))))])]);
const groundP = () => M([T('plank', strip(-3.6, 3.6, 0, 0, '#a08a6c', 9, 0.02), [-3.65, 3.65].map((x) => P(box(0.3, 0.16, 20), '#7d674d', [x, 0.02, 0]))), dashes('#d9cdb4'),
  T('sand', strip(-13, -3.6, -0.35, -0.12, '#d2ba8c', 6, 0.01), strip(-15.4, -13, -0.52, -0.35, '#9c835c', 2, 0.01), strip(3.6, 16, -0.12, 0, '#d2ba8c', 6, 0.01)), strip(-16, -15.1, -0.47, -0.47, '#e8eeea', 1, 0.03),
  T('water', strip(-22, -15.2, -0.5, -0.5, '#4f9f98', 2, 0), strip(-34, -22, -0.52, -0.52, '#2b7686', 3, 0), strip(-110, -34, -0.54, -0.54, '#1c5570', 5, 0)), T('grass', strip(16, 90, 0, 1, '#66803c', 8, 0.03))]);

const spark = () => P(ball(0.13, 0), '#ffe27a', undefined, undefined, undefined, { jit: 0 });
const puff = () => P(ball(0.2, 0), '#f2dcb8', undefined, undefined, undefined, { jit: 0 });

// jenis -> [geometri, had bilangan, bayang?]
export const makeProps = () => ({
  g0: [groundK(), 12, 0], g1: [groundS(), 12, 0], g2: [groundP(), 12, 0],
  palm: [palm(), 90, 1], banana: [banana(), 50, 1], tree: [tree(), 50, 1], bushA: [bush('#c23a72'), 60, 1], bushB: [bush('#d9a52c'), 60, 1], grass: [grass(), 260, 0],
  houseA: [house('#6d938a', '#d8ccb0', '#8a4a30'), 12, 1], houseB: [house('#b98f52', '#3f6b57', '#6f4334'), 12, 1], houseC: [house('#8a6445', '#8d3d30', '#574a44'), 12, 1],
  wakaf: [wakaf(), 16, 1], pole: [pole(), 20, 1], fence: [fence(), 90, 1], chicken: [chicken(), 30, 1],
  padi: [padi(), 400, 0], scarecrow: [scarecrow(), 16, 1], egret: [egret(), 24, 1],
  boatA: [boat('#a83a30', '#c79a36'), 40, 1], boatB: [boat('#2a5f93', '#d5d4cc', '#d8ccb0'), 16, 1], parasol: [parasol(), 20, 1], stall: [stall(), 16, 1], wau: [wau(), 12, 0],
  log: [log(), 40, 1], baskets: [baskets(), 40, 1], sandcastle: [sandcastle(), 40, 1], ampaian: [ampaian(), 40, 1], net: [net(), 40, 1], buffalo: [buffalo(), 30, 1], cart: [cart(), 30, 1], beachball: [beachball(), 30, 1],
  coin: [coin(), 200, 1], ketupat: [ketupat(), 6, 1], gate: [gate(), 4, 1], spark: [spark(), 160, 0], puff: [puff(), 60, 0],
});
