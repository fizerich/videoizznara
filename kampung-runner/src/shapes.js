// Alat binaan model. Semua model dibina daripada bentuk asas dan digabungkan menjadi satu geometri
// berwarna setiap jenis, supaya ratusan pokok & rumah cuma beberapa "draw call".
import * as THREE from 'three';
import { CELL } from './real.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const ANIM = __STYLE__ === 'anim', hsl = {}; // gaya animasi: warna lebih cerah, daun jadi bentuk gebu
const vivid = (c, s = 1.35, l = 1.12) => { if (!ANIM) return c; const o = new THREE.Color(c); o.getHSL(hsl); if (hsl.h > 0.17 && hsl.h < 0.32) hsl.h += 0.045; if (hsl.h > 0.9 && hsl.h < 0.99 && hsl.l > 0.17) return o.setHSL(hsl.h, Math.min(0.72, hsl.s), Math.min(0.95, 0.33 + hsl.l * 0.65)); return o.setHSL(hsl.h, Math.min(0.92, hsl.s * s), Math.min(0.97, hsl.l * l)); };
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const R = (a, b) => a + rnd() * (b - a);

// P(geometri, warna, posisi, putaran, skala, {top: warna atas})
function P(g, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], o = {}) {
  const smooth = o.smooth ?? g.userData.smooth;
  g = g.index ? g.toNonIndexed() : g.clone();
  g.deleteAttribute('uv');
  const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3);
  g.computeBoundingBox();
  const { min, max } = g.boundingBox, a = new THREE.Color(o.jit === 0 || color.isColor ? color : vivid(color)), b = o.top ? new THREE.Color(o.top.isColor ? o.top : vivid(o.top)) : a, c = new THREE.Color();
  const jit = o.jit ?? 0.07;
  for (let i = 0; i < n; i += 3) {
    const j = 1 + (rnd() - 0.5) * 2 * jit;
    for (let k = i; k < i + 3; k++) {
      c.lerpColors(a, b, (pos.getY(k) - min.y) / (max.y - min.y || 1)).multiplyScalar(j);
      c.toArray(col, k * 3);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('tx', new THREE.BufferAttribute(new Float32Array(n).fill(o.t || 0), 1));
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(typeof s === 'number' ? [s, s, s] : s))));
  if (smooth) { // satukan bucu yang sama kedudukan untuk permukaan licin
    const q = new THREE.BufferGeometry(); q.setAttribute('position', g.attributes.position); const m = mergeVertices(q, 1e-3); m.computeVertexNormals();
    g.setAttribute('normal', m.toNonIndexed().attributes.normal);
  } else g.computeVertexNormals();
  return g;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
const cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
// Gabung: bahagian pepejal (kumpulan 0) dan daun beralfa (kumpulan 1)
const M = (parts) => {
  const f = parts.flat(9), leaf = f.filter((g) => g.userData.leaf), solid = f.filter((g) => !g.userData.leaf); if (!leaf.length) return mergeGeometries(solid);
  const l = mergeGeometries(leaf); if (!solid.length) { l.userData.leaf = true; return l; } const s = mergeGeometries(solid), g = mergeGeometries([s, l]), a = s.attributes.position.count; g.addGroup(0, a, 0); g.addGroup(a, l.attributes.position.count, 1); g.userData.mix = true; return g;
};
// Lapisan tekstur: T('papan', bahagian...) -> lihat real.js
const LAYER = { gloss: -1, water: -2, soil: 1, grass: 2, sand: 3, plank: 4, deck: 5, bark: 6, roof: 7, thatch: 8, plaster: 9, asphalt: 10, pave: 11, mud: 12 };
const T = (name, ...parts) => { const f = parts.flat(9); for (const g of f) if (!g.userData.leaf) g.attributes.tx.array.fill(LAYER[name]); return f; };
// Daun beralfa dari sel atlas. pts: [x,y,z,u,v] 4 titik setiap segi empat; nrm(p) memberi normal; tx = kekuatan angin
const leafGeo = (quads, cell, color, tip, nrm, wind = () => 1) => {
  const v = [], uv = [], n = [], c = [], w = [], A = new THREE.Color(color), B = new THREE.Color(tip), C = new THREE.Color(), [cu, cv] = CELL[cell];
  for (const q of quads) { const j = 0.86 + rnd() * 0.28; for (const i of [0, 1, 2, 0, 2, 3]) { const p = q[i]; v.push(p[0], p[1], p[2]); uv.push(cu + 0.004 + p[3] * 0.492, cv + 0.004 + p[4] * 0.492); n.push(...nrm(p, q)); C.lerpColors(A, B, p[5] ?? p[4]).multiplyScalar(j); c.push(C.r, C.g, C.b); w.push(wind(p)); } }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', v, 3], ['normal', n, 3], ['color', c, 3], ['uv', uv, 2], ['tx', w, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.userData.leaf = true; return g;
};
const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
// Pelepah/daun panjang melengkung dari (0,0,0): dua belah berbentuk V
const bigLeaf = (at, yaw, len, wide, lift, droop, cell, color, tip, seg = 6, fold = 0.35) => {
  if (ANIM) return P(frond(len, wide * 0.42, droop, lift), vivid(color, 1.5, 1.35), at, [0, yaw, 0], undefined, { top: vivid(tip, 1.4, 1.1), jit: 0.05 });
  const q = [], ca = Math.cos(yaw), sa = Math.sin(yaw), pt = (i, s) => { const u = i / seg, r = u * len * (1 - 0.12 * u), y = lift * Math.sin(u * 2) - droop * u * u, h = s * wide / 2, dy = -Math.abs(s) * wide * fold * (0.4 + u); return [at[0] + r * ca - h * sa, at[1] + y + dy, at[2] - r * sa - h * ca, u, 0.5 + s / 2, u]; };
  for (let i = 0; i < seg; i++) for (const s of [1, -1]) q.push([pt(i, 0), pt(i + 1, 0), pt(i + 1, s), pt(i, s)]);
  return leafGeo(q, cell, color, tip, (p) => unit((p[0] - at[0]) * 0.35, 1.4, (p[2] - at[2]) * 0.35), (p) => p[3] * 1.6);
};
// Silara: kad ranting bertaburan atas bebola [x,y,z,r]
const crown = (balls, n, size, color, tip) => {
  if (ANIM) return balls.map(([x, y, z, r]) => P(new THREE.IcosahedronGeometry(1, 2), vivid(color, 1.25, 1.75), [x, y, z], [x, y, z], [r * 1.12, r, r * 1.12], { top: vivid(tip, 1.4, 1.12), smooth: true, jit: 0.02 }));
  const q = [], y0 = Math.min(...balls.map((b) => b[1] - b[3])), y1 = Math.max(...balls.map((b) => b[1] + b[3])), cx = balls.reduce((s, b) => s + b[0], 0) / balls.length, cz = balls.reduce((s, b) => s + b[2], 0) / balls.length;
  for (const [x, y, z, r, k = 1] of balls) for (let i = 0, m = Math.round(n * k); i < m; i++) {
    const h = 1 - 2 * (i + 0.5) / m, a = i * 2.39996 + x, s = Math.sqrt(1 - h * h), d = new THREE.Vector3(Math.cos(a) * s, h, Math.sin(a) * s), c = new THREE.Vector3(x, y, z).addScaledVector(d, r * R(0.55, 0.95));
    const up = new THREE.Vector3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(), nn = d.clone().multiplyScalar(0.8).add(up).normalize(), U = new THREE.Vector3().crossVectors(nn, Math.abs(nn.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), V = new THREE.Vector3().crossVectors(nn, U), sz = size * R(0.8, 1.2), sh = Math.min(1, Math.max(0, (c.y - y0) / (y1 - y0))) * 0.75 + (d.y + 1) * 0.12;
    q.push([[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].map(([a, b, u, v]) => { const p = c.clone().addScaledVector(U, a * sz).addScaledVector(V, b * sz); return [p.x, p.y, p.z, u, v, sh]; }));
  }
  return leafGeo(q, 2, color, tip, (p) => unit(p[0] - cx, (p[1] - y0) * 0.9 - 0.1, p[2] - cz), () => 0.7);
};
// Rumpun rumput/padi: kad tegak [x,z,tinggi,lebar]
const tufts = (list, color, tip) => ANIM ? P(quad(list.flatMap(([x, z, h, w]) => [-0.36, -0.12, 0.12, 0.36].map((k) => { const X = x + k * w, Z = z + R(-0.12, 0.12), l = k * 0.5 * h; return [[X - w * 0.1, 0, Z], [X + w * 0.1, 0, Z], [X + l, h * R(0.75, 1), Z], [X + l, h * 0.75, Z]]; }))), vivid(color, 1.4, 1.3), undefined, undefined, undefined, { top: vivid(tip, 1.4, 1.1), jit: 0.05 }) : leafGeo(list.map(([x, z, h, w, a = R(0, 3.14), l = 0.18]) => { const c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, lx = -Math.sin(a) * h * R(-l, l), lz = Math.cos(a) * h * R(-l, l); return [[x - c, 0, z - s, 0, 0], [x + c, 0, z + s, 1, 0], [x + c + lx, h, z + s + lz, 1, 1], [x - c + lx, h, z - s + lz, 0, 1]]; }), 3, color, tip, () => [0, 1, 0], (p) => p[4]);
// Badan organik: kapsul [ax,ay,az,ar, bx,by,bz,br, warna] dicantum licin (medan jarak + surface nets)
function blob(caps, res, k = 0.12) {
  const C = caps.map((c) => ({ a: c.slice(0, 3), b: c.slice(4, 7), r: c[3], s: c[7], col: new THREE.Color(c[8]) })), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const c of C) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], c.a[i] - c.r, c.b[i] - c.s); hi[i] = Math.max(hi[i], c.a[i] + c.r, c.b[i] + c.s); }
  const n = lo.map((l, i) => { lo[i] = l - res * 2; return Math.ceil((hi[i] - l) / res) + 5; }), id = (x, y, z) => x + n[0] * (y + n[1] * z), D = new Float32Array(n[0] * n[1] * n[2]);
  const dist = (c, x, y, z) => { const bx = c.b[0] - c.a[0], by = c.b[1] - c.a[1], bz = c.b[2] - c.a[2], px = x - c.a[0], py = y - c.a[1], pz = z - c.a[2], h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1))); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (c.r + (c.s - c.r) * h); };
  const f = (x, y, z) => { let d = 9; for (const c of C) { const e = dist(c, x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } return d; };
  for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) D[id(x, y, z)] = f(lo[0] + x * res, lo[1] + y * res, lo[2] + z * res);
  const V = new Map(), P_ = [], out = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], cor = (i) => [i & 1, (i >> 1) & 1, i >> 2];
  for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
    let s = [0, 0, 0], m = 0; const v = [...Array(8)].map((_, i) => { const c = cor(i); return D[id(x + c[0], y + c[1], z + c[2])]; });
    for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]), A = cor(a), B = cor(b); for (let i = 0; i < 3; i++) s[i] += A[i] + (B[i] - A[i]) * t; m++; }
    if (m) { V.set(id(x, y, z), P_.length); P_.push([lo[0] + (x + s[0] / m) * res, lo[1] + (y + s[1] / m) * res, lo[2] + (z + s[2] / m) * res]); }
  }
  const st = [1, n[0], n[0] * n[1]];
  for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) { const i = id(x, y, z); for (let a = 0; a < 3; a++) { const s0 = D[i] < 0; if (s0 === D[i + st[a]] < 0) continue; const b = st[(a + 1) % 3], c = st[(a + 2) % 3], q = [i, i - b, i - b - c, i - c].map((j) => V.get(j)); out.push(...(s0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]])); } }
  const pos = [], nor = [], col = [], e = res * 0.5; const nn = P_.map(([x, y, z]) => unit(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)));
  const cc = P_.map(([x, y, z]) => { const o = new THREE.Color(0, 0, 0); let t = 0; for (const c of C) { const w = Math.exp(-Math.max(0, dist(c, x, y, z)) * 28); o.r += c.col.r * w; o.g += c.col.g * w; o.b += c.col.b * w; t += w; } return o.multiplyScalar(1 / t * (ANIM ? 1 : 0.93 + rnd() * 0.14)); });
  for (const i of out) { pos.push(...P_[i]); nor.push(...nn[i]); col.push(cc[i].r, cc[i].g, cc[i].b); }
  const g = new THREE.BufferGeometry(), N_ = out.length; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(N_ * 2), 2)); g.setAttribute('tx', new THREE.Float32BufferAttribute(new Float32Array(N_), 1)); return g;
}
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

export { R, P, M, T, bigLeaf, crown, tufts, blob, box, cyl, cone, ball, quad, roof, frond, strip, THREE };
