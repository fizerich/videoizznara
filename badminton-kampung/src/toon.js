// Gaya animasi: tiada tekstur foto, tiada peta bayang. Teduhan lembut tiga tona, cahaya tepi, garis luar pada watak.
import * as THREE from 'three';
import { P, M, blob } from './shapes.js';

const ramp = new THREE.DataTexture(new Uint8Array([150, 205, 250, 255].flatMap((v) => [v, v, v, 255])), 4, 1); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true;
export function toonMaterial(rim = 0.22) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide, gradientMap: ramp });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float r = 1.0 - max(0.0, dot(normalize(normal), normalize(vViewPosition))); outgoingLight += diffuseColor.rgb * smoothstep(0.55, 0.95, r) * ${rim.toFixed(2)}; }\n#include <opaque_fragment>`); };
  return m;
}
const outlines = {};
const outline = (c) => outlines[c] ??= (() => { const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.011;'); }; return m; })();
const mat = toonMaterial(0.35), flat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 });
export const skinMat = mat;
export const mesh = (g, line = '#6b3a42') => { const o = new THREE.Mesh(g, mat); if (line) o.add(new THREE.Mesh(g, outline(line === true ? '#6b3a42' : line))); return o; };
const S = { smooth: true, jit: 0 }, sph = (c, p, s, d = 4) => P(new THREE.IcosahedronGeometry(1, d), c, p, undefined, s, S);

// Lukisan rata yang membalut muka: bentuk 2D diunjur ke permukaan surf(x, y) -> z
function decal(surf, off = 0.006) {
  const f = ([x, y]) => [x, y, surf(x, y) - off];
  return (color, shape) => { const mx = shape.reduce((s, p) => s + p[0], 0) / shape.length, my = shape.reduce((s, p) => s + p[1], 0) / shape.length, v = [], a = f([mx, my]); shape.forEach((p, i) => { const q = shape[(i + 1) % shape.length]; v.push(...a, ...f(p), ...f(q)); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); off += 0.0022; return P(g, color, undefined, undefined, undefined, { jit: 0 }); };
}
const oval = (R, c) => (x, y) => c[2] - R[2] * Math.sqrt(Math.max(0.02, 1 - (x / R[0]) ** 2 - ((y - c[1]) / R[1]) ** 2));
/** Permukaan depan sebarang bentuk, melalui sinar dari depan */
function front(g) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(0, 0, 1); return (x, y) => { ray.set(o.set(x, y, -3), d); return ray.intersectObject(m)[0]?.point.z ?? 0; }; }
const ell = (x, y, a, b, n = 20, from = 0, to = 6.2832) => [...Array(n)].map((_, i) => { const t = from + (to - from) * i / (to - from > 6 ? n : n - 1); return [x + Math.cos(t) * a, y + Math.sin(t) * b]; });
const arc = (pts, w) => { const o = [], u = []; pts.forEach(([x, y], i) => { const [a, b] = pts[Math.max(0, i - 1)], [c, d] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(c - a, d - b) || 1, k = w * Math.sin(Math.PI * (0.12 + 0.76 * i / (pts.length - 1))); o.push([x - (d - b) / l * k, y + (c - a) / l * k]); u.unshift([x + (d - b) / l * k, y - (c - a) / l * k]); }); return o.concat(u); };
// Mata comel: bujur gelap besar, iris bercahaya di bawah, dua kilat putih
function eyes(d, o, X, y, w, h, iris, lash) {
  for (const s of [-1, 1]) {
    const x = s * X;
    o.push(d('#35191b', ell(x, y, w, h, 26)), d(iris, ell(x, y - h * 0.36, w * 0.74, h * 0.52)), d('#35191b', ell(x, y + h * 0.02, w * 0.5, h * 0.42)), d('#ffffff', ell(x - w * 0.26, y + h * 0.42, w * 0.38, h * 0.32)), d('#ffffff', ell(x + w * 0.4, y - h * 0.38, w * 0.17, h * 0.14)));
    if (lash) for (const k of [0, 1]) o.push(d('#35191b', arc([[x + s * w * (0.8 - k * 0.22), y + h * (0.5 + k * 0.26)], [x + s * w * (1.12 - k * 0.15), y + h * (0.66 + k * 0.3)], [x + s * w * (1.36 - k * 0.12), y + h * (0.92 + k * 0.3)]], w * 0.1)));
  }
}
const smile = (d, o, y, w, h) => { // mulut terbuka kecil dengan lidah
  o.push(d('#8c2438', [...ell(0, y, w, h * 0.16, 9, Math.PI, 0), ...ell(0, y, w, h, 14, 0, -Math.PI)]), d('#ff8fa0', ell(0, y - h * 0.66, w * 0.52, h * 0.26)));
};
function face(R, c, girl) {
  const d = decal(oval(R, c)), o = [], y = c[1];
  for (const s of [-1, 1]) o.push(d('#ff9c92', ell(s * 0.248, y - 0.135, 0.062, 0.038)), d('#4a2a22', arc([[s * 0.115, y + 0.135], [s * 0.16, y + 0.152], [s * 0.205, y + 0.135]], 0.011)));
  eyes(d, o, 0.158, y - 0.03, 0.07, 0.1, girl ? '#a85a30' : '#8f4d2a', girl); smile(d, o, y - 0.145, 0.056, 0.066);
  o.push(d('#d98a62', ell(0, y - 0.098, 0.014, 0.009)));
  return M(o);
}
/** Si Gigi: gigi geraham gebu satu bentuk, kaki dan tangan pendek, but merah, jubah kecil dan berus gigi. */
export function toothKid() {
  const W = '#fffaf6', Wp = '#ffeef0', L = '#a8707f', red = '#d3203f', G = () => new THREE.Group(), torso = G(); torso.position.y = 0.4;
  const g = blob([[-0.245, 0.79, 0, 0.255, -0.21, 0.52, 0, 0.33, W], [0.245, 0.79, 0, 0.255, 0.21, 0.52, 0, 0.33, W], [-0.1, 0.42, -0.04, 0.35, 0.1, 0.42, -0.04, 0.35, W], [-0.21, 0.3, 0, 0.27, -0.2, 0.05, 0, 0.18, Wp], [0.21, 0.3, 0, 0.27, 0.2, 0.05, 0, 0.18, Wp]], 0.03, 0.15);
  torso.add(mesh(g, L));
  const d = decal(front(g), 0.008), o = [], y = 0.52; for (const s of [-1, 1]) o.push(d('#ffa9b8', ell(s * 0.325, y - 0.15, 0.07, 0.042)));
  eyes(d, o, 0.2, y, 0.09, 0.128, '#b03a5c', false); smile(d, o, y - 0.12, 0.078, 0.092);
  const star = (x, Y, r) => [...Array(8)].map((_, i) => { const a = i * Math.PI / 4, q = i % 2 ? r * 0.3 : r; return [x + Math.sin(a) * q, Y + Math.cos(a) * q]; }); o.push(d('#a9e4f7', star(0.3, 0.86, 0.075)), d('#a9e4f7', star(0.4, 0.75, 0.036)));
  const head = G(); head.add(new THREE.Mesh(M(o), flat)); torso.add(head); head.still = true;
  const cape = G(); cape.position.set(0, 0.7, 0.31); const A = 14, V = 8, v = [], ix = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= A; i++) { const u = i / A * 2 - 1, k = j / V; v.push(u * (0.3 + 0.2 * k), -k * 0.62 - (1 - u * u) * 0.07 * k, 0.05 - u * u * 0.1 + k * 0.1 + Math.cos(u * 9) * 0.018 * k); }
  for (let j = 0; j < V; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); cg.setIndex(ix);
  const hz = (x, Y) => { const k = Math.max(0, -Y / 0.65), u = x / (0.3 + 0.2 * k); return 0.05 - u * u * 0.1 + k * 0.1 + Math.cos(u * 9) * 0.018 * k; }, dh = decal((x, Y) => -hz(x, Y), 0.012), heart = [...Array(30)].map((_, i) => { const t = i / 30 * 6.2832; return [0.0085 * 16 * Math.sin(t) ** 3, -0.33 + 0.0085 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }), hg = dh('#fff4f4', heart); hg.scale(1, 1, -1);
  cape.add(new THREE.Mesh(P(cg, red, undefined, undefined, undefined, { ...S, top: new THREE.Color('#d92a47') }), mat), new THREE.Mesh(hg, flat)); torso.add(cape);
  const arms = [-1, 1].map((s) => { const a = G(), f = G(); a.position.set(s * 0.475, 0.42, -0.02); a.add(mesh(blob([[0, 0, 0, 0.085, s * 0.03, -0.1, 0, 0.075, W]], 0.028), L)); f.position.set(s * 0.03, -0.12, 0); f.add(mesh(blob([[0, 0, 0, 0.074, 0, -0.09, 0, 0.07, W], [0, -0.15, 0, 0.095, 0, -0.17, 0, 0.09, W], [-s * 0.06, -0.12, -0.04, 0.04, -s * 0.08, -0.14, -0.07, 0.034, W]], 0.026, 0.05), L));
    if (s < 0) f.add(mesh(M([P(new THREE.CapsuleGeometry(0.03, 0.42, 5, 10), '#27b7c9', [0, -0.17, -0.14], [1.571, 0, 0], undefined, S), P(new THREE.CapsuleGeometry(0.042, 0.1, 5, 10), '#27b7c9', [0, -0.17, -0.42], [1.571, 0, 0], undefined, S), P(new THREE.CapsuleGeometry(0.04, 0.1, 5, 10), '#ffffff', [0, -0.235, -0.42], [1.571, 0, 0], [1, 1, 1.2], S)]), L));
    a.add(f); a.f = f; torso.add(a); return a; });
  const legs = [-1, 1].map((s) => { const t = G(), k = G(); t.position.set(s * 0.2, 0.36, 0); t.add(mesh(blob([[0, 0.04, 0, 0.12, 0, -0.1, 0, 0.095, Wp]], 0.03), L)); k.position.y = -0.12; k.add(mesh(M([blob([[0, 0, 0, 0.09, 0, -0.06, 0, 0.09, Wp]], 0.027, 0.03), blob([[0, -0.13, 0.02, 0.112, 0, -0.14, -0.1, 0.118, red]], 0.027, 0.03), P(new THREE.TorusGeometry(0.092, 0.03, 8, 20), '#fff4f4', [0, -0.045, 0.01], [1.571, 0, 0], undefined, S)]), L)); t.add(k); t.k = k; return t; });
  return { torso, head, arms, legs, cape };
}
/** Kanak-kanak gaya filem animasi. Pulangkan {torso, head, arms, legs} dengan sendi yang sama seperti pemain lama. */
export function kid(kind, shirtC) {
  const girl = kind === 'melur', skin = '#e8a878', shirt = girl ? '#ff7aa8' : shirtC, dark = new THREE.Color(shirt).multiplyScalar(0.72).getStyle(), pants = girl ? '#5a63c9' : '#2f4f8f', white = '#fffaf2', G = () => new THREE.Group();
  const torso = G(); torso.position.y = 0.62;
  torso.add(mesh(M([blob([[-0.1, 0.12, 0, 0.17, 0.1, 0.12, 0, 0.17, shirt], [-0.12, 0.38, 0, 0.14, 0.12, 0.38, 0, 0.14, shirt], [0, 0.15, -0.03, 0.17, 0, 0.35, 0, 0.16, shirt], ...(girl ? [[-0.15, 0, 0, 0.17, 0.15, 0, 0, 0.17, shirt]] : [])], 0.034, 0.14), P(new THREE.TorusGeometry(0.115, 0.032, 8, 18), white, [0, 0.52, 0], [1.571, 0, 0], undefined, S)])));
  if (!girl) { const num = (x, h, w, y = 0.29) => P(new THREE.BoxGeometry(w, h, 0.03), white, [x, y, 0.19], undefined, undefined, { jit: 0 }); torso.add(new THREE.Mesh(M([num(-0.085, 0.2, 0.045), num(0.02, 0.2, 0.04), num(0.11, 0.2, 0.04), num(0.065, 0.04, 0.12, 0.37), num(0.065, 0.04, 0.12, 0.21)]), flat)); }
  const head = G(); head.position.y = 0.5; head.scale.setScalar(1.3); const R = [0.385, 0.355, 0.345], c = [0, 0.33, 0]; torso.add(head);
  const parts = [sph(skin, c, R), P(new THREE.CylinderGeometry(0.085, 0.1, 0.16, 12), skin, [0, 0, 0], undefined, undefined, S)];
  if (girl) {
    const H = '#ffd45e', L = '#f2b93e'; // tudung kuning cerah
    parts.push(P(hood(), H, [0, 0, 0], undefined, undefined, { ...S, top: '#ffe28a' }), P(cape(), H, undefined, undefined, undefined, { ...S, top: L })); head.add(new THREE.Mesh(M(ring(L)), mat)); const fl = [...Array(5)].map((_, i) => { const a = i * 1.2566; return P(new THREE.IcosahedronGeometry(1, 2), '#ff7aa8', [Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0], undefined, [0.05, 0.05, 0.03], S); }), fg = mesh(M([...fl, P(new THREE.IcosahedronGeometry(1, 2), '#fffaf2', [0, 0, -0.022], undefined, [0.034, 0.034, 0.026], S)])); fg.position.set(0.365, 0.55, -0.04); fg.rotation.set(0.45, -1.35, 0); fg.scale.setScalar(1.15); head.add(fg);
  } else {
    parts.push(...[-1, 1].map((s) => sph(skin, [s * 0.37, 0.29, 0.03], [0.05, 0.075, 0.05], 2))); const K = '#2a1a1c', k2 = '#3c2728';
    head.add(mesh(blob([[-0.12, 0.56, 0.08, 0.27, 0.12, 0.56, 0.08, 0.27, K], [-0.16, 0.42, 0.17, 0.24, 0.16, 0.42, 0.17, 0.24, K], [0, 0.3, 0.22, 0.2, 0, 0.42, 0.16, 0.22, K], [-0.24, 0.62, -0.18, 0.1, -0.02, 0.68, -0.22, 0.11, k2], [0.02, 0.68, -0.22, 0.11, 0.24, 0.6, -0.17, 0.09, k2], [-0.27, 0.6, -0.14, 0.09, -0.35, 0.44, -0.04, 0.05, K], [0.27, 0.6, -0.14, 0.09, 0.35, 0.44, -0.04, 0.05, K], [0.02, 0.78, 0.02, 0.09, 0.14, 0.9, -0.04, 0.025, k2], [-0.06, 0.8, 0.06, 0.08, -0.02, 0.91, 0.02, 0.022, k2], [0.12, 0.74, 0.12, 0.09, 0.25, 0.82, 0.12, 0.025, K]], 0.04, 0.09)));
  }
  head.add(mesh(M(parts)), new THREE.Mesh(face(R, c, girl), flat));
  const arms = [-1, 1].map((s) => { const a = G(), f = G(); a.position.set(s * 0.245, 0.42, 0); a.add(mesh(blob([[0, 0, 0, 0.09, s * 0.02, girl ? -0.2 : -0.13, 0, girl ? 0.075 : 0.1, shirt]], 0.03))); if (!girl) a.add(mesh(P(new THREE.CapsuleGeometry(0.06, 0.13, 6, 12), skin, [s * 0.02, -0.17, 0], undefined, undefined, S))); f.position.set(s * 0.02, -0.23, 0); f.add(mesh(M([blob([[0, 0, 0, girl ? 0.075 : 0.06, 0, -0.17, 0, girl ? 0.07 : 0.052, girl ? shirt : skin]], 0.03), blob([[0, -0.24, 0, 0.068, 0, -0.27, 0, 0.062, skin], [-s * 0.05, -0.23, -0.02, 0.03, -s * 0.06, -0.27, -0.04, 0.024, skin]], 0.026)]))); a.add(f); a.f = f; torso.add(a); return a; });
  const legs = [-1, 1].map((s) => { const t = G(), k = G(); t.position.set(s * 0.115, 0.64, 0); t.add(mesh(blob([[0, 0, 0, 0.125, 0, girl ? -0.2 : -0.14, 0, girl ? 0.105 : 0.125, pants]], 0.036))); k.position.y = -0.23; k.add(mesh(M([blob([[0, 0, 0, girl ? 0.1 : 0.072, 0, -0.24, 0, girl ? 0.095 : 0.058, girl ? pants : skin]], 0.032), P(new THREE.CylinderGeometry(0.072, 0.07, 0.07, 12), white, [0, -0.27, 0], undefined, undefined, S), blob([[0, -0.335, 0.03, 0.082, 0, -0.34, -0.12, 0.085, girl ? '#ffffff' : '#ff4b4b']], 0.028), P(new THREE.CapsuleGeometry(0.085, 0.16, 6, 14), white, [0, -0.385, -0.045], [1.571, 0, 0], [1.05, 1, 0.42], S)]))); t.add(k); t.k = k; return t; });
  return { torso, head, arms, legs };
}
// Tudung: cangkerang bola terbuka di muka, dan kain jatuh ke bahu
function hood() {
  const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position, v = new THREE.Vector3(), keep = []; const id = g.index.array, open = (x, y, z) => z < -0.3 && (x / 0.8) ** 2 + ((y + 0.07) / 0.84) ** 2 < 1;
  for (let i = 0; i < id.length; i += 3) { let n = 0; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(p, id[i + k]); if (open(v.x, v.y, v.z)) n++; } if (n < 3) keep.push(id[i], id[i + 1], id[i + 2]); }
  g.setIndex(keep); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); p.setXYZ(i, v.x * 0.425, v.y * 0.415 + 0.335, v.z * 0.4 + 0.03 + (v.z > 0 ? v.z * 0.04 : 0)); } return g;
}
const ring = (c) => { const pts = [...Array(28)].map((_, i) => { const t = i / 28 * 6.2832, x = Math.cos(t) * 0.8 * 0.4, y = (Math.sin(t) * 0.84 - 0.07) * 0.4, z = -Math.sqrt(Math.max(0.05, 1 - (x / 0.4) ** 2 - (y / 0.4) ** 2)) * 0.38 - 0.005; return new THREE.Vector3(x, y + 0.335, z); }); return [P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 56, 0.024, 8, true), c, undefined, undefined, undefined, S)]; };
function cape() {
  const A = 40, V = 9, v = [], ix = []; for (let j = 0; j <= V; j++) for (let i = 0; i < A; i++) { const t = i / A * 6.2832, u = j / V, f = Math.abs(Math.cos(t)), y = 0.1 - u * (0.19 + 0.2 * f ** 1.4), r = 0.2 + 0.17 * Math.sin(u * 1.5) + Math.sin(t * 6) * 0.008 * u; v.push(Math.sin(t) * r * 1.08, y, Math.cos(t) * r * 0.86); }
  for (let j = 0; j < V; j++) for (let i = 0; i < A; i++) { const a = j * A + i, b = j * A + (i + 1) % A; ix.push(a, a + A, b, b, a + A, b + A); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); return g;
}
/** Langit kartun: kecerunan + awan gebu dilukis dalam shader */
export class ToonSky {
  constructor(scene) {
    this.u = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, t: { value: 0 } }; this.hor = []; this.list = [];
    const m = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: this.u, vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 v; uniform vec3 top, mid; uniform float t;
        float puff(vec2 p, vec2 c, float s){ p = (p - c) / s; float d = length(p) - 0.5; d = min(d, length(p - vec2(0.55, -0.12)) - 0.36); d = min(d, length(p + vec2(0.55, 0.14)) - 0.34); d = min(d, length(p - vec2(0.2, 0.2)) - 0.4); d = max(d, -p.y - 0.3); return smoothstep(0.03, -0.03, d); }
        void main(){ vec3 d = normalize(v); float a = atan(d.x, -d.z); vec3 c = mix(mid, top, smoothstep(0.0, 0.55, d.y)); vec2 p = vec2(a, d.y);
          for (int i = 0; i < 7; i++) { float f = float(i); vec2 q = vec2(mod(f * 0.53 + t * 0.004 + 1.85, 3.7) - 1.85, 0.17 + 0.32 * fract(f * 0.618)); float s = 0.1 + 0.09 * fract(f * 0.37); float k = puff(p, q, s), l = puff(p + vec2(0.0, s * 0.22), q, s * 0.92); c = mix(c, mix(vec3(1.0), mix(top, vec3(1.0), 0.72), 0.55 * (1.0 - l)), k * 0.95); }
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }` })); m.renderOrder = -2; scene.add(m);
  }
  set(i, dt, pal) { this.u.top.value.copy(pal.top); this.u.mid.value.copy(pal.mid); this.u.t.value += dt; }
  async load() {}
}
export function blobShadow(max) {
  const g = new THREE.CircleGeometry(1, 20); g.rotateX(-Math.PI / 2); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#2a1838', transparent: true, opacity: 0.26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), max); m.frustumCulled = false; m.count = 0; return m;
}
