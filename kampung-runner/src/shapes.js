// Alat binaan model. Semua model dibina daripada bentuk asas dan digabungkan menjadi satu geometri
// berwarna setiap jenis, supaya ratusan pokok & rumah cuma beberapa "draw call".
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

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

export { R, P, M, box, cyl, cone, ball, quad, roof, frond, strip, THREE };
