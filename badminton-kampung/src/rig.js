// Watak kartun dengan raket. Memandang ke -z; lawan dipusing 180 darjah.
import * as THREE from 'three';
import { P, M, blob } from './shapes.js';
import { kid, mesh } from './toon.js';

const S = { smooth: true, jit: 0 }, F = { jit: 0 }, mix = (a, b, k) => a + (b - a) * k;
const tubeStr = (() => { const o = []; for (let i = -3; i <= 3; i++) { const h = 0.2 * Math.sqrt(1 - (i / 4) ** 2) * 2, w = 0.16 * Math.sqrt(1 - (i / 4) ** 2) * 2; o.push([0.007, h, i * 0.04, 0], [w, 0.007, 0, i * 0.05]); } return o; })();
export function racket(color) {
  return mesh(M([P(new THREE.CylinderGeometry(0.03, 0.034, 0.24, 10), '#3a2a2a', [0, 0, 0], undefined, undefined, S), P(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8), '#f2f2f2', [0, -0.27, 0], undefined, undefined, S),
    P(new THREE.TorusGeometry(0.18, 0.02, 8, 28), color, [0, -0.63, 0], undefined, [0.92, 1.15, 1], S), ...tubeStr.map(([w, h, x, y]) => P(new THREE.BoxGeometry(w, h, 0.006), '#ffffff', [x, -0.63 + y, 0], undefined, undefined, F))]), '#5a2a30');
}
const _a = new THREE.Quaternion(), _b = new THREE.Quaternion(), _c = new THREE.Quaternion(), _v = new THREE.Vector3(), _down = new THREE.Vector3(0, -1, 0);
export const LOOKS = {
  awang: ['awang', '#2f8bff', '#ffd23e'], melur: ['melur', '#ff7aa8', '#7b5cff'], awang2: ['awang', '#ff7a2e', '#2bbf6a'], melur2: ['melur', '#37b6a6', '#ff7a2e'], bob: ['awang', '#ff7a2e', '#2bbf6a'], tokwan: ['awang', '#2e9b62', '#e23b3b'],
};
export class Rig {
  constructor(s) { this.s = s; this.g = new THREE.Group(); this.body = new THREE.Group(); this.g.add(this.body); this.ph = 0; this.amp = 0; this.sw = null; this.hop = 0; this.mood = null; this.t = Math.random() * 9; this.sq = 0; this.f = 0; this.r = 0; this.cache = {}; }
  build(look) {
    this.body.clear(); const k = this.cache[look] ??= this.make(look); this.k = k; this.body.add(k.torso, ...k.legs); this.look = look; this.body.scale.setScalar(1.02);
  }
  make(look) {
    const [kind, shirt, col] = LOOKS[look], k = kid(kind, shirt), hand = k.arms[1].f;
    const rk = racket(col); rk.position.set(0, -0.34, -0.02); hand.add(rk); k.racket = rk; k.side = 1;
    if (look === 'bob') k.head.add(mesh(P(new THREE.TorusGeometry(0.388, 0.04, 8, 36), '#e23b3b', [0, 0.52, 0.03], [1.45, 0, 0], [1, 0.98, 1.4], S)));
    if (look === 'tokwan') k.head.add(mesh(P(new THREE.CylinderGeometry(0.345, 0.375, 0.36, 28), '#1d1b26', [0, 0.76, 0.03], [0.06, 0, 0], [1, 1, 1.02], S), '#0d0c12'), mesh(blob([[-0.025, 0.222, -0.345, 0.034, -0.15, 0.185, -0.32, 0.016, '#f7f5f0'], [0.025, 0.222, -0.345, 0.034, 0.15, 0.185, -0.32, 0.016, '#f7f5f0']], 0.014, 0.02), '#8a8078'));
    return k;
  }
  swing(kind) { this.sw = { t: 0, kind, hit: false }; if (kind === 'smash') this.hop = 1; }
  /** Bulu tangkis kena raket: lompat terus ke saat sentuhan */
  contact(kind) { const over = kind !== 'under'; if (!this.sw) this.sw = { t: 0, kind: over ? 'hit' : 'lob' }; this.sw.t = Math.max(this.sw.t, 0.13); this.sw.under = !over; if (kind === 'smash') this.hop = 1; }
  /** Raket berpindah ke tangan yang pemain guna (kidal pun boleh) */
  hand(i) { if (this.k.side === i) return; this.k.side = i; this.k.arms[i].f.add(this.k.racket); }
  // Tiru badan sebenar: tulang lengan dihala terus ke arah lengan pemain
  mimic(dt, p) {
    const k = this.k, e = Math.min(1, dt * 20), inv = _a.setFromEuler(k.torso.rotation).invert();
    p.arms.forEach((a, i) => { const A = k.arms[i], o = (this.arm ??= [null, null])[i] ??= [A.quaternion.clone(), A.f.quaternion.clone()]; if (a) { _b.setFromUnitVectors(_down, _v.set(...a[0]).applyQuaternion(inv)); o[0].slerp(_b, e); _c.setFromUnitVectors(_down, _v.set(...a[1]).applyQuaternion(inv).applyQuaternion(_b.invert())); o[1].slerp(_c, e); } A.quaternion.copy(o[0]); A.f.quaternion.copy(o[1]); });
  }
  update(dt, q) {
    const live = this.live && !this.mood ? this.live : null; if (!live) this.arm = null; else this.sw = null;
    const k = this.k, s = this.s, vx = q.vx * s, vz = -q.vz * s, sp = Math.hypot(vx, vz); this.t += dt;
    this.amp += (Math.min(1, sp / 4) - this.amp) * (1 - Math.exp(-dt * 10)); this.ph += dt * (4 + sp * 2.6); const a = this.amp, c = Math.sin(this.ph), dir = sp > 0.3 && vz < -0.5 && Math.abs(vz) > Math.abs(vx) ? -1 : 1;
    this.hop = Math.max(0, this.hop - dt * 2.6); let y = Math.sin(Math.min(1, this.hop) * Math.PI) * 0.42; const cheer = this.mood === 'cheer', sad = this.mood === 'sad'; if (cheer) y = Math.abs(Math.sin(this.t * 7)) * 0.35; if (live) y = this.jy = (this.jy || 0) + (live.jump - (this.jy || 0)) * Math.min(1, dt * 20); const cr = this.cr = (this.cr || 0) + ((live ? live.crouch : 0) - (this.cr || 0)) * Math.min(1, dt * 14);
    this.g.position.set(q.x, y, q.z); this.body.position.y = Math.abs(Math.cos(this.ph)) * 0.07 * a - cr * 0.28; const yaw = (s < 0 ? Math.PI : 0) + (this.turn || 0); this.g.rotation.y += (yaw - this.g.rotation.y) * Math.min(1, dt * 7);
    const lean = live ? Math.max(-0.45, Math.min(0.45, -live.lean)) : Math.max(-0.22, Math.min(0.22, -vx * 0.04)); this.r += (lean - this.r) * Math.min(1, dt * 9); this.body.rotation.z = this.r;
    const wide = 0.16 * (1 - a), bend = 0.35 + a * 0.25;
    k.legs.forEach((l, i) => { const w = (i ? -c : c) * dir, w2 = Math.cos(this.ph) * (i ? -1 : 1); l.rotation.x = mix(0.3, w * 0.85, a) + (y > 0.05 ? 0.2 : 0) + cr * 0.8; l.rotation.z = (i ? 1 : -1) * (wide + Math.min(0.25, Math.abs(vx) * 0.04)); l.k.rotation.x = -mix(bend, Math.max(0, w2) * 1.3 + 0.2, a) - cr * 1.5; });
    k.torso.position.y = 0.6 + Math.sin(this.t * 3.4) * 0.012; let tx = -0.12 - a * 0.06, ty = 0; const [L, R] = k.arms;
    // tangan bersedia
    let ax = 0.75 + Math.sin(this.t * 3.4) * 0.05, az = 0.32, fx = 1.35, wr = 0; L.rotation.set(0.55 - c * 0.3 * a, 0, -0.35); L.f.rotation.x = 0.9;
    if (this.sw) {
      const w = this.sw, under = w.under ?? (w.kind === 'lob' || w.kind === 'serve'); w.t += dt; const u = w.t;
      const K = under ? [[0, 0.2, 0.3, 0.7], [0.07, -0.9, 0.35, 0.2], [0.15, 0.75, 0.3, 0.25], [0.26, 2.3, 0.1, 0.6], [0.44, 0.75, 0.32, 1.35]] : [[0, 1.6, 0.3, 1.6], [0.07, 2.75, 0.5, 1.5], [0.15, 2.75, 0.22, 0.1], [0.25, 1.1, -0.15, 0.25], [0.44, 0.75, 0.32, 1.35]];
      let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const [A, B] = [K[i], K[i + 1]], h = Math.min(1, Math.max(0, (u - A[0]) / (B[0] - A[0]))); ax = mix(A[1], B[1], h); az = mix(A[2], B[2], h); fx = mix(A[3], B[3], h);
      ty = Math.sin(Math.min(1, u / 0.3) * Math.PI) * 0.5 * (u < 0.1 ? -0.6 : 1); tx -= under ? 0.1 : Math.sin(Math.min(1, u / 0.35) * Math.PI) * 0.18; if (!under) L.rotation.set(1.7 * Math.max(0, 1 - u / 0.2) + 0.3, 0, -0.4); if (u > 0.44) this.sw = null;
    }
    if (q.hold) { L.rotation.set(1.05, 0, 0.1); L.f.rotation.x = 0.35; ax = -0.35; fx = 0.5; }
    if (cheer) { ax = 3.0; az = 0.45 + Math.sin(this.t * 14) * 0.2; fx = 0; L.rotation.set(3, 0, -0.45 - Math.sin(this.t * 14) * 0.2); L.f.rotation.x = 0; tx = 0; } else if (sad) { tx = -0.35; ax = 0.15; az = 0.15; fx = 0.2; L.rotation.set(0.15, 0, -0.12); L.f.rotation.x = 0.1; }
    else if (this.wave) { L.rotation.set(0, 0, -2.6 + Math.sin(this.t * 7) * 0.35); L.f.rotation.x = 0; tx = 0; ax = 0.35; fx = 1; }
    R.rotation.set(ax, 0, az); R.f.rotation.x = fx; k.torso.rotation.set(live ? -0.06 : tx, live ? 0 : ty, 0); if (live) this.mimic(dt, live); k.head.rotation.x += ((sad ? -0.35 : (this.lookUp || 0)) - tx * 0.8 - k.head.rotation.x) * Math.min(1, dt * 8); k.head.rotation.y += ((this.lookY || 0) - ty * 0.7 - k.head.rotation.y) * Math.min(1, dt * 8);
  }
}
