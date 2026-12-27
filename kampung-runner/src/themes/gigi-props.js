import { P, M, T, R, crown, tufts, box, cyl, cone, ball as rawBall, quad, roof, strip, THREE } from '../shapes.js';
import signUrl from '../../../public/izznara-logo.png';

const N = { jit: 0.015 };
const shiny = (g) => { if (g.userData.leaf) return g; const a = g.attributes.tx.array; for (let i = 0; i < a.length; i++) if (!a[i]) a[i] = -1; return g; };
const ball = (r, d = 1) => { const g = rawBall(r, d); g.userData.smooth = d > 1; return g; };
const caps = (r, l) => { const g = new THREE.CapsuleGeometry(r, l, 8, 18); g.userData.smooth = true; return g; };
const torus = (r, t, a = 6.2832, n = 20) => new THREE.TorusGeometry(r, t, 8, n, a);
// Kotak berbucu bulat (superelipsoid)
const soft = (w, h, d, e = 0.5, det = 4) => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, f = (v) => Math.sign(v) * Math.abs(v) ** e; for (let i = 0; i < p.count; i++) { const v = [f(p.getX(i)), f(p.getY(i)), f(p.getZ(i))], k = 1 / Math.max(1e-6, (Math.abs(v[0]) ** 4 + Math.abs(v[1]) ** 4 + Math.abs(v[2]) ** 4) ** 0.25); p.setXYZ(i, v[0] * k * w / 2, v[1] * k * h / 2, v[2] * k * d / 2); } g.userData.smooth = true; return g; };

// ---------- Mulut ----------
function molar(kind) { // tinggi ~3.2, muka dalam menghadap -x
  const c = kind === 'bad' ? '#e9d9ad' : '#fff7ea', o = [P(soft(2.5, 3.3, 2.95, 0.62), c, [0, 1.35, 0], undefined, undefined, { top: '#ffffff', jit: 0.012 })];
  for (const x of [-0.62, 0.62]) for (const z of [-0.75, 0.75]) o.push(P(soft(1.15, 0.9, 1.35, 0.8, 3), c, [x, 2.85, z], undefined, undefined, { top: '#ffffff', jit: 0.012 }));
  if (kind === 'brace') o.push(P(soft(0.22, 0.7, 0.75, 0.4, 2), '#b9c3d1', [-1.3, 1.65, 0]), P(box(0.12, 0.14, 0.85), '#7d1234', [-1.43, 1.65, 0], undefined, undefined, N), P(box(0.07, 0.09, 3.36), '#dfe6ee', [-1.38, 1.65, 0], undefined, undefined, N));
  if (kind === 'bad') o.push(P(ball(0.42, 2), '#5b3a26', [-1.12, 1.9, 0.3], undefined, [0.5, 1, 1.1]), P(ball(0.25, 1), '#7a5236', [-1.15, 1.35, -0.6], undefined, [0.5, 1, 1]));
  return M(o);
}
const brush = (c, c2) => M([ // berus gigi gergasi
  P(soft(0.6, 5.6, 0.42, 0.45, 3), c, [0, 2.7, 0], undefined, undefined, N), P(soft(0.34, 1.3, 0.3, 0.6, 2), c, [0, 6, 0], undefined, undefined, N), P(soft(0.72, 2, 0.36, 0.45, 3), c, [0, 7.4, 0], undefined, undefined, N), P(soft(0.3, 2.2, 0.48, 0.5, 2), '#ffffff', [0, 2.6, 0], undefined, undefined, N),
  [...Array(5)].map((_, i) => P(box(0.56, 0.3, 0.6), i % 2 ? '#ffffff' : c2, [0, 6.7 + i * 0.35, 0.42], undefined, undefined, N))]);
const paste = () => M([P(soft(1.5, 3.2, 0.95, 0.5, 3), '#ffffff', [0, 2.1, 0], undefined, [1, 1, 1], N), P(box(1.5, 0.16, 0.5), '#e6e9ef', [0, 3.75, 0]), P(cyl(0.42, 0.42, 0.55, 10), '#7d1234', [0, 0.28, 0], undefined, undefined, N), P(soft(1.54, 0.85, 1, 0.5, 3), '#7d1234', [0, 2.2, 0], undefined, undefined, N), P(soft(1.56, 0.22, 1.02, 0.5, 2), '#ff9fb8', [0, 2.8, 0], undefined, undefined, N)]);
const rinse = () => M([P(soft(1.4, 2.4, 1, 0.45, 3), '#4fc7d8', [0, 1.2, 0], undefined, undefined, { top: '#9be8ef', jit: 0.02 }), P(cyl(0.4, 0.46, 0.7, 10), '#ffffff', [0, 2.7, 0], undefined, undefined, N), P(box(1.05, 0.9, 1.03), '#ffffff', [0, 1.1, 0], undefined, undefined, N), P(box(0.7, 0.2, 1.06), '#4fc7d8', [0, 1.15, 0], undefined, undefined, N)]);
const dashes = (c) => [-1.2, 1.2].flatMap((x) => [...Array(5)].map((_, i) => P(box(0.13, 0.02, 2), c, [x, 0.02, -8 + i * 4], undefined, undefined, { jit: 0 })));
const ground0 = () => M([strip(-3.6, 3.6, 0, 0, '#cc5468', 9, 0.035), dashes('#f3b9c3'), [-1, 1].map((s) => [
  P(caps(0.5, 19), '#b8465e', [s * 3.95, 0, 0], [1.571, 0, 0], [1, 1, 1], { jit: 0.03 }),
  [...Array(6)].map((_, i) => P(ball(1.55, 3), '#d9667a', [s * 5.6, 0.1, -8.33 + i * 3.333], undefined, [1.05, 0.62, 1.08], { jit: 0.01 })),
  s < 0 ? strip(-13, -6, 1.2, 0.3, '#d9667a', 4, 0.03) : strip(6, 13, 0.3, 1.2, '#d9667a', 4, 0.03),
  s < 0 ? strip(-28, -13, 4.5, 1.2, '#cc5a72', 5, 0.03) : strip(13, 28, 1.2, 4.5, '#cc5a72', 5, 0.03),
  s < 0 ? strip(-60, -28, 16, 4.5, '#b84a64', 5, 0.03) : strip(28, 60, 4.5, 16, '#b84a64', 5, 0.03)])]);

// ---------- Gula-gula ----------
function lolly(a, b) {
  const o = [P(cyl(0.11, 0.11, 3.4, 8), '#ffffff', [0, 1.7, 0], undefined, undefined, N)], q = [[], []], K = 20, W = 5;
  for (let r = 0; r < W; r++) for (let i = 0; i < K; i++) { const A = (i / K) * 6.2832, B = ((i + 1) / K) * 6.2832, t = (r / W) * 1.35, u = ((r + 1) / W) * 1.35, tw = 0.42; const p = (R0, an) => [Math.cos(an + R0 * tw * 2) * R0, 4.4 + Math.sin(an + R0 * tw * 2) * R0, 0]; for (const z of [0.2, -0.2]) q[Math.floor(i / 2.5) % 2].push([p(t, A), p(u, A), p(u, B), p(t, B)].map(([x, y]) => [x, y, z])); }
  o.push(P(quad(q[0]), a, undefined, undefined, undefined, N), P(quad(q[1]), b, undefined, undefined, undefined, N), P(torus(1.35, 0.2, 6.2832, 24), a, [0, 4.4, 0], undefined, undefined, N)); return M(o);
}
const caneParts = (h, r, a = '#ffffff', b = '#e02845', t = 0.2) => { const o = [], n = Math.round(h / 0.3); for (let i = 0; i < n; i++) o.push(P(cyl(t, t, h / n, 10), i % 2 ? a : b, [0, (i + 0.5) * h / n, 0], undefined, undefined, N)); for (let i = 0; i < 9; i++) { const an = Math.PI - (i / 9) * 3.5; o.push(P(torus(r, t, 0.4, 3), i % 2 ? b : a, [r, h, 0], [0, 0, an - 0.4], undefined, N)); } return o; };
const cupcake = (c) => M([P(cyl(1, 0.72, 1.1, 24), '#b06a36', [0, 0.55, 0], undefined, undefined, { jit: 0.12 }), [[1.12, 1.25], [0.86, 1.75], [0.56, 2.2]].map(([r, y]) => P(torus(r * 0.62, r * 0.45, 6.2832, 14), c, [0, y, 0], [1.571, 0, 0], undefined, { jit: 0.03 })), P(ball(0.8, 2), c, [0, 1.5, 0], undefined, undefined, N), P(ball(0.3, 2), '#e02845', [0, 2.75, 0], undefined, undefined, N), [...Array(14)].map((_, i) => P(box(0.07, 0.07, 0.24), ['#ffd23e', '#4fc7d8', '#ffffff', '#7d1234'][i % 4], [Math.cos(i * 2.4) * (0.95 - (i % 3) * 0.2), 1.62 + (i % 3) * 0.4, Math.sin(i * 2.4) * (0.95 - (i % 3) * 0.2)], [i, i * 2, 0]))]);
const icecream = () => M([P(cone(1.1, 3.4, 12), '#d99a50', [0, 1.7, 0], [Math.PI, 0, 0], undefined, { jit: 0.12 }), P(ball(1.25, 2), '#ffb3cb', [0, 3.8, 0], undefined, undefined, { jit: 0.03 }), P(ball(1.05, 2), '#fff3d2', [0.1, 5.2, 0], undefined, undefined, { jit: 0.03 }), P(ball(0.8, 2), '#8fe0c4', [0, 6.4, 0], undefined, undefined, { jit: 0.03 }), P(ball(0.28, 1), '#e02845', [0, 7.25, 0])]);
const gumdrop = (c, t) => M([[0, 0, 0.75], [0.95, 0.2, 0.5], [-0.8, 0.35, 0.45]].map(([x, z, r]) => P(new THREE.SphereGeometry(r, 12, 6, 0, 6.2832, 0, 1.571), c, [x, 0, z], undefined, [1, 1.25, 1], { top: t, jit: 0.05 })));
const ground1 = () => M([[...Array(8)].flatMap((_, i) => [-2.4, 0, 2.4].map((x) => P(box(2.36, 0.14, 2.46), '#8a5232', [x, -0.07, -8.75 + i * 2.5], undefined, undefined, { jit: 0.05 }))), [-2.4, 0, 2.4].flatMap((x) => [...Array(8)].map((_, i) => P(box(1.7, 0.03, 1.8), '#9c6240', [x, 0.01, -8.75 + i * 2.5], undefined, undefined, { jit: 0.03 }))),
  strip(-3.6, 3.6, -0.12, -0.12, '#5e3520'), [-1, 1].map((s) => [P(caps(0.3, 19.4), '#fff6f0', [s * 3.85, 0, 0], [1.571, 0, 0], undefined, N), s < 0 ? strip(-16, -3.8, 0, -0.05, '#a5e8cd', 6, 0.035) : strip(3.8, 16, -0.05, 0, '#a5e8cd', 6, 0.035), s < 0 ? strip(-90, -16, 1.5, 0, '#ffc3d6', 8, 0.035) : strip(16, 90, 0, 1.5, '#ffc3d6', 8, 0.035)])]);

// ---------- Pekan Senyum ----------
function clinic() { // papan tanda logo ialah prop 'sign' berasingan
  const o = [T('plaster', P(box(9, 5.2, 7), '#ece6e1', [0, 2.6, 0], undefined, undefined, N)), P(box(9.4, 0.35, 7.4), '#7d1234', [0, 5.35, 0], undefined, undefined, N), P(box(9.2, 0.5, 7.2), '#7d1234', [0, 0.25, 0], undefined, undefined, N), P(box(9.3, 1.75, 0.3), '#ffffff', [0, 4.35, 3.6], undefined, undefined, N), P(box(9.3, 0.12, 0.36), '#7d1234', [0, 3.45, 3.6], undefined, undefined, N)];
  for (const x of [-2.9, 2.9]) o.push(T('gloss', P(box(2.5, 2.1, 0.12), '#4f7f92', [x, 1.95, 3.52], undefined, undefined, { top: '#b9d9e4', jit: 0.01 })), P(box(0.1, 2.1, 0.2), '#ffffff', [x, 1.95, 3.55]));
  o.push(T('gloss', P(box(2, 2.8, 0.12), '#4f7f92', [0, 1.6, 3.54], undefined, undefined, { top: '#b9d9e4', jit: 0.01 })), P(box(0.12, 2.8, 0.2), '#7d1234', [0, 1.6, 3.56]), P(box(2.8, 0.2, 1.4), '#e8e1de', [0, 0.1, 4.1]), P(box(3, 0.14, 1.5), '#7d1234', [0, 3.2, 4.2], undefined, undefined, N));
  for (const s of [-1, 1]) for (const z of [-1.8, 1]) o.push(T('gloss', P(box(0.1, 1.7, 1.6), '#4f7f92', [s * 4.52, 2.6, z], undefined, undefined, { top: '#b9d9e4', jit: 0.01 })));
  o.push(P(soft(2, 1.9, 1.5), '#ffffff', [0, 7, 0], undefined, undefined, N)); for (const x of [-0.5, 0.5]) o.push(P(soft(0.75, 1.3, 1, 0.7, 2), '#ffffff', [x, 6.1, 0], undefined, undefined, N), P(soft(0.95, 0.7, 1.3, 0.8, 2), '#ffffff', [x, 7.85, 0], undefined, undefined, N));
  return M(o);
}
const shop = (w, a) => M([T('plaster', P(box(5.5, 4.2, 5), w, [0, 2.1, 0], undefined, undefined, N)), T('roof', P(roof(6.2, 1.9, 5.6), a, [0, 4.2, 0], undefined, undefined, { jit: 0.02 })), P(box(1.2, 2.2, 0.1), a, [-1.4, 1.1, 2.52]), T('gloss', P(box(2.1, 1.4, 0.1), '#4f7f92', [1, 1.6, 2.52], undefined, undefined, { top: '#b9d9e4' })), [...Array(6)].map((_, i) => P(box(0.9, 0.1, 1.3), i % 2 ? '#ffffff' : a, [-2.25 + i * 0.9, 2.75, 3], [0.35, 0, 0], undefined, N)), [-1.4, 1.4].map((x) => T('gloss', P(box(1, 0.9, 0.1), '#4f7f92', [x, 3.5, 2.52])))]);
const tree = () => { const b = [[0, 2.9, 0, 1.15, 1.2], [0.75, 2.5, 0.3, 0.8, 0.8], [-0.7, 2.6, -0.3, 0.85, 0.8], [0.1, 3.6, 0, 0.8, 0.7]]; return M([T('bark', P(cyl(0.12, 0.24, 2.4, 10), '#6e5a45', [0, 1.2, 0], undefined, undefined, { smooth: true })), crown(b, 26, 0.5, '#2f5220', '#8fb04e')]); };
const lamp = () => M([P(cyl(0.08, 0.13, 4.2, 8), '#4a081d', [0, 2.1, 0]), P(box(0.12, 0.12, 0.9), '#4a081d', [0, 4.2, 0]), [-0.45, 0.45].map((z) => P(ball(0.24, 2), '#fff3c9', [0, 3.98, z], undefined, undefined, N))]);
const hedge = () => M([crown([...Array(7)].map((_, i) => [0, 0.42, -1.5 + i * 0.5, 0.42]), 13, 0.3, '#2f5220', '#86a848'), [...Array(14)].map((_, i) => P(ball(0.05, 1), i % 2 ? '#f0ebe4' : '#d987a0', [-0.32 + (i % 3) * 0.3, 0.86, -1.6 + i * 0.25], undefined, [1.4, 0.8, 1.4]))]);
const bench = () => M([T('deck', P(box(0.6, 0.1, 2), '#a5805a', [0, 0.55, 0]), P(box(0.1, 0.6, 2), '#a5805a', [0.32, 0.95, 0])), [-0.8, 0.8].map((z) => P(box(0.5, 0.55, 0.1), '#4a081d', [0, 0.27, z]))]);
const grass = () => tufts([...Array(9)].map(() => [R(-0.7, 0.7), R(-0.7, 0.7), R(0.22, 0.42), R(0.5, 0.8)]), '#4d6a28', '#9aae55');
const ground2 = () => M([T('asphalt', strip(-3.6, 3.6, 0, 0, '#77777a', 9, 0.01)), dashes('#e4e2dc'), [-1, 1].map((s) => [T('plaster', P(box(0.35, 0.22, 20), '#a9a49c', [s * 3.75, 0.06, 0], undefined, undefined, N)), T('pave', strip(s < 0 ? -6.9 : 3.9, s < 0 ? -3.9 : 6.9, 0.12, 0.12, '#b3a498', 3, 0.01)), T('grass', s < 0 ? strip(-90, -6.9, 0.6, 0.02, '#64803c', 9, 0.03) : strip(6.9, 90, 0.02, 0.6, '#64803c', 9, 0.03))])]);

// ---------- Halangan ----------
const choc = () => M([P(box(2.15, 0.55, 0.85), '#6b3a22', [0, 0.28, 0], undefined, undefined, N), [...Array(4)].flatMap((_, i) => [-0.2, 0.2].map((z) => P(box(0.44, 0.14, 0.34), '#83492c', [-0.79 + i * 0.527, 0.6, z], undefined, undefined, N))), P(box(0.95, 0.62, 0.92), '#e02845', [-0.62, 0.3, 0], undefined, undefined, N), P(box(0.12, 0.66, 0.95), '#ffd9e2', [-0.13, 0.32, 0], undefined, undefined, N)]);
const sweet = (c, x = 0, y = 0.42, k = 1) => [P(ball(0.42 * k, 2), c, [x, y, 0], undefined, [1.15, 0.95, 0.95], N), P(box(0.12 * k, 0.8 * k, 0.8 * k), '#ffffff', [x, y, 0], [0, 0, 0.3], undefined, N), [-1, 1].map((s) => P(cone(0.33 * k, 0.42 * k, 6), c, [x + s * 0.64 * k, y, 0], [0, 0, s * 1.571], undefined, { jit: 0.08 }))];
const sweets = () => M([...sweet('#ff8a2a', -0.55, 0.42, 0.82), ...sweet('#8a4bd0', 0.55, 0.42, 0.82)]);
const gummies = () => M([['#ff3f5f', -0.72], ['#ffc22e', 0], ['#45c26b', 0.72]].map(([c, x]) => [P(ball(0.3, 2), c, [x, 0.32, 0], undefined, [1, 1.1, 0.9], N), P(ball(0.22, 2), c, [x, 0.75, 0.02], undefined, undefined, N), [-0.15, 0.15].map((d) => [P(ball(0.09, 1), c, [x + d, 0.95, 0], undefined, undefined, N), P(ball(0.11, 1), c, [x + d * 1.7, 0.4, 0.2], undefined, undefined, N), P(ball(0.13, 1), c, [x + d * 1.2, 0.1, 0.2], undefined, undefined, N), P(ball(0.035, 1), '#2a0a14', [x + d * 0.5, 0.79, 0.21], undefined, undefined, N)])]));
function arch() { // tirai gula-gula: tunduk di bawah
  const o = []; for (const x of [-1.05, 1.05]) for (let i = 0; i < 10; i++) o.push(P(cyl(0.11, 0.11, 0.31, 8), i % 2 ? '#ffffff' : '#e02845', [x, 0.155 + i * 0.31, 0], undefined, undefined, N));
  for (let i = 0; i < 8; i++) o.push(P(cyl(0.1, 0.1, 0.27, 8), i % 2 ? '#e02845' : '#ffffff', [-0.945 + i * 0.27, 3.05, 0], [0, 0, 1.571], undefined, N));
  ['#ff8a2a', '#45c26b', '#ff5fa2', '#4aa8ff'].forEach((c, i) => { const x = -0.75 + i * 0.5; o.push(P(box(0.36, 1.55, 0.09), c, [x, 2.2, 0], undefined, undefined, N), [0, 1, 2].map((k) => P(box(0.36, 0.13, 0.11), '#ffffff', [x, 1.72 + k * 0.5, 0], undefined, undefined, N)), P(ball(0.2, 2), c, [x, 1.42, 0], undefined, undefined, N)); });
  return M(o);
}
function germ(c, top) { // kuman, menghadap pemain
  const o = [P(ball(0.85, 2), c, [0, 0.98, 0], undefined, [1.05, 1, 0.95], { top, jit: 0.04 })];
  for (let i = 0; i < 16; i++) { const y = 1 - (i / 15) * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z > 0.55) continue; const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); o.push(P(cone(0.15, 0.42, 6), top, [d.x * 0.98, 0.98 + d.y * 0.95, d.z * 0.92], [q.x, q.y, q.z])); }
  for (const s of [-1, 1]) o.push(P(ball(0.24, 2), '#ffffff', [s * 0.3, 1.2, 0.68], undefined, undefined, N), P(ball(0.12, 2), '#23091a', [s * 0.26, 1.17, 0.88], undefined, undefined, N), P(box(0.42, 0.1, 0.12), '#23091a', [s * 0.31, 1.48, 0.76], [0, 0, s * 0.42], undefined, N), P(ball(0.2, 1), c, [s * 0.35, 0.14, 0.15], undefined, [1, 0.8, 1.4]));
  o.push(P(box(0.66, 0.24, 0.1), '#23091a', [0, 0.72, 0.8], undefined, undefined, N)); for (let i = 0; i < 4; i++) o.push(P(cone(0.07, 0.15, 4), '#ffffff', [-0.24 + i * 0.16, 0.78, 0.86], [Math.PI, 0, 0], undefined, N));
  return M(o);
}
const soda = () => M([P(cyl(0.8, 0.6, 2, 16), '#e02845', [0, 1, 0], undefined, undefined, N), P(cyl(0.755, 0.69, 0.75, 16), '#ffffff', [0, 1.05, 0], undefined, [1.02, 1, 1.02], N), P(cyl(0.88, 0.88, 0.16, 16), '#ffffff', [0, 2.05, 0], undefined, undefined, N), P(new THREE.SphereGeometry(0.78, 14, 6, 0, 6.2832, 0, 1.571), '#ffd9e2', [0, 2.1, 0], undefined, [1, 0.55, 1], N), P(cyl(0.08, 0.08, 1.4, 8), '#ff8a2a', [0.2, 2.9, 0], [0, 0, -0.2], undefined, N), [0, 1, 2, 3].map((i) => P(box(0.22, 0.22, 0.22), '#ffffff', [-0.24 + i * 0.16, 1 + (i % 2) * 0.16, 0.7], [0.3, 0.5, 0.2], undefined, N))]);
const donut = () => M([P(torus(0.68, 0.34, 6.2832, 20), '#d9964f', [0, 0, 0], undefined, undefined, N), [0.07, -0.07].map((z) => P(torus(0.68, 0.33, 6.2832, 20), '#ff7dae', [0, 0, z], undefined, [1.01, 1.01, 0.95], N)), [...Array(16)].map((_, i) => P(box(0.06, 0.2, 0.06), ['#ffffff', '#ffd23e', '#4fc7d8', '#7d1234'][i % 4], [Math.cos(i * 0.393) * (0.6 + (i % 3) * 0.1), Math.sin(i * 0.393) * (0.6 + (i % 3) * 0.1), 0.4], [0, 0, i]))]);

// ---------- Ambil ----------
const mini = () => { const g = M([P(soft(0.2, 1.25, 0.16, 0.5, 2), '#12a5b8', [0, -0.25, 0], undefined, undefined, N), P(soft(0.27, 0.62, 0.17, 0.5, 2), '#12a5b8', [0, 0.55, 0], undefined, undefined, N), [0, 1, 2].map((i) => P(box(0.22, 0.17, 0.26), i % 2 ? '#ffd23e' : '#ffffff', [0, 0.37 + i * 0.18, 0.18], undefined, undefined, N))]); g.rotateZ(-0.35); g.scale(1.75, 1.25, 1.6); return g; };
const apple = () => M([P(ball(0.5, 2), '#e3273a', [0, 0, 0], undefined, [1.08, 0.95, 1.05], { top: '#ff6a5c', jit: 0.02 }), P(cyl(0.04, 0.05, 0.3, 5), '#6b4226', [0, 0.55, 0], [0, 0, -0.2]), P(ball(0.2, 1), '#58b84a', [0.22, 0.6, 0], [0, 0, 0.5], [1.3, 0.35, 0.7])]);
const tube = () => { const g = M([P(soft(0.72, 1.3, 0.46, 0.5, 3), '#ffffff', [0, 0.1, 0], undefined, undefined, N), P(soft(0.75, 0.42, 0.49, 0.5, 2), '#7d1234', [0, 0.12, 0], undefined, undefined, N), P(box(0.72, 0.1, 0.24), '#d5dae3', [0, 0.78, 0]), P(cyl(0.2, 0.2, 0.26, 10), '#7d1234', [0, -0.68, 0], undefined, undefined, N)]); g.rotateZ(0.3); g.scale(1.1, 1.1, 1.1); return g; };
const gate = () => M([[-4.3, 4.3].map((x) => [P(soft(1.1, 6, 1.1, 0.35, 3), '#7d1234', [x, 2.7, 0], undefined, undefined, N), [1.5, 3.9].map((y) => P(soft(1.16, 0.3, 1.16, 0.35, 2), '#ffffff', [x, y, 0], undefined, undefined, N))]), P(soft(9.8, 1.5, 0.7, 0.35, 4), '#ffffff', [0, 5.5, 0], undefined, undefined, N), [...Array(7)].map((_, i) => P(ball(0.24, 2), i % 2 ? '#ff9fb8' : '#7d1234', [-3 + i, 5.5, 0.36], undefined, [1, 1, 0.4], N)), P(soft(1.7, 1.5, 1.1), '#ffffff', [0, 7.4, 0], undefined, undefined, N), [-0.42, 0.42].map((x) => [P(soft(0.62, 1.1, 0.8, 0.7, 2), '#ffffff', [x, 6.65, 0], undefined, undefined, N), P(soft(0.8, 0.6, 1, 0.8, 2), '#ffffff', [x, 8.05, 0], undefined, undefined, N), P(ball(0.11, 1), '#4a081d', [x * 0.7, 7.5, 0.56], undefined, undefined, N)])]);

function sign() {
  const tex = new THREE.TextureLoader().load(signUrl); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const g = new THREE.PlaneGeometry(5.4, 1.454); g.translate(0, 4.37, 3.77);
  return [g, 16, 0, new THREE.MeshBasicMaterial({ map: tex, transparent: true })];
}
export const makeProps = () => ({
  g0: [shiny(ground0()), 12, 0], g1: [ground1(), 12, 0], g2: [ground2(), 12, 0],
  molar: [shiny(molar()), 120, 1], brace: [shiny(molar('brace')), 120, 1], bad: [shiny(molar('bad')), 60, 1], brushA: [shiny(brush('#2fa9c9', '#7fe3f2')), 24, 1], brushB: [shiny(brush('#ff5f8a', '#ffd23e')), 24, 1], paste: [shiny(paste()), 24, 1], rinse: [shiny(rinse()), 24, 1],
  lollyA: [shiny(lolly('#ff4f7e', '#ffffff')), 40, 1], lollyB: [shiny(lolly('#8a4bd0', '#ffd23e')), 40, 1], lollyC: [shiny(lolly('#2fb7a6', '#fff3d2')), 40, 1], cane: [shiny(M(caneParts(3.6, 0.8))), 90, 1], cupA: [cupcake('#ffb3cb'), 30, 1], cupB: [cupcake('#fff6e6'), 30, 1], ice: [icecream(), 40, 1], gumA: [shiny(gumdrop('#ff5f8a', '#ffb3cb')), 60, 1], gumB: [shiny(gumdrop('#f0a020', '#ffe27a')), 60, 1],
  clinic: [clinic(), 16, 1], sign: sign(), shopA: [shop('#ffe3c2', '#e88a4a'), 20, 1], shopB: [shop('#d3ecf5', '#2f8fae'), 20, 1], shopC: [shop('#f9d5de', '#b03a5b'), 20, 1], tree: [tree(), 110, 1], lamp: [lamp(), 30, 1], hedge: [hedge(), 60, 1], grass: [grass(), 160, 0], bench: [bench(), 20, 1],
  choc: [shiny(choc()), 40, 1], sweets: [shiny(sweets()), 40, 1], gummies: [shiny(gummies()), 40, 1], arch: [shiny(arch()), 60, 1], germA: [shiny(germ('#6fae2f', '#b5e04a')), 40, 1], germB: [shiny(germ('#7a3fb0', '#c07bf0')), 40, 1], soda: [shiny(soda()), 30, 1], donut: [shiny(donut()), 30, 1],
  coin: [shiny(mini()), 200, 1], apple: [shiny(apple()), 6, 1], tube: [shiny(tube()), 6, 1], gate: [shiny(gate()), 4, 1],
  bubble: [P(ball(0.5, 2), '#ffffff', undefined, undefined, undefined, { jit: 0 }), 60, 0, new THREE.MeshLambertMaterial({ color: '#e8fbff', transparent: true, opacity: 0.42, depthWrite: false })],
  spark: [P(ball(0.12, 1), '#ffffff', undefined, undefined, undefined, { jit: 0 }), 160, 0], puff: [P(ball(0.2, 1), '#ffd9e2', undefined, undefined, undefined, { jit: 0 }), 60, 0],
});
