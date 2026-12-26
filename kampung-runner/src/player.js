import * as THREE from 'three';
import { P, M, box, ball, cyl } from './props.js';

const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const N = { jit: 0.02 };
const mesh = (parts, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(M(parts), mat); m.position.set(x, y, z); m.castShadow = true; return m; };

export class Player {
  constructor(kind = 'awang') {
    this.g = new THREE.Group(); this.body = new THREE.Group(); this.g.add(this.body); this.build(kind);
    this.x = 0; this.y = 0; this.vy = 0; this.lane = 0; this.phase = 0; this.sl = 0; this.slide = false; this.lean = 0;
  }
  build(kind) {
    this.body.clear();
    const girl = kind === 'melur', skin = '#b97a50', shirt = girl ? '#ff5d8f' : '#1f63d6', trim = '#ffffff', pants = girl ? '#5b3fa8' : '#17306b';
    const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
    this.torso = new THREE.Group(); this.torso.position.y = 0.86;
    this.torso.add(mesh([P(cap(0.25, 0.32), shirt, [0, 0.33, 0], undefined, [1.08, 1, 0.8], N), P(cyl(0.285, 0.29, 0.07, 12), trim, [0, 0.08, 0], undefined, [1, 1, 0.78], N),
      // nombor 10 di belakang
      P(box(0.06, 0.26, 0.03), trim, [-0.1, 0.4, 0.2], undefined, undefined, N), P(box(0.17, 0.26, 0.03), trim, [0.07, 0.4, 0.2], undefined, undefined, N), P(box(0.06, 0.15, 0.035), shirt, [0.07, 0.4, 0.2], undefined, undefined, N)]));
    this.head = mesh([P(ball(0.29, 3), skin, [0, 0.2, 0], undefined, [1, 1.02, 0.96], N), [-0.1, 0.1].map((x) => P(ball(0.04, 1), '#221a18', [x, 0.2, -0.265], undefined, undefined, N)),
      ...(girl ? [P(ball(0.335, 3), '#ffd23e', [0, 0.22, 0.045], undefined, [1, 1.03, 0.98], N), P(ball(0.3, 2), '#ffd23e', [0, -0.08, 0.05], undefined, [1.05, 0.7, 0.95], N)]
        : [P(ball(0.31, 2), '#241a17', [0, 0.27, 0.05], undefined, [1.02, 0.92, 0.98], { jit: 0.12 }), [-0.29, 0.29].map((x) => P(ball(0.07, 1), skin, [x, 0.17, 0], undefined, undefined, N))])], 0, 0.76, 0);
    this.torso.add(this.head);
    this.arms = [-1, 1].map((s) => {
      const a = new THREE.Group(); a.position.set(s * 0.33, 0.52, 0);
      a.add(mesh([P(cap(0.095, 0.13), shirt, [0, -0.1, 0], undefined, undefined, N), P(cyl(0.1, 0.1, 0.04, 10), trim, [0, -0.2, 0], undefined, undefined, N)]));
      const f = new THREE.Group(); f.position.y = -0.24; f.add(mesh([P(cap(0.07, 0.2), girl ? shirt : skin, [0, -0.12, 0], undefined, undefined, N), P(ball(0.085, 1), skin, [0, -0.28, 0], undefined, undefined, N)])); a.add(f); a.f = f; a.rotation.z = s * 0.14; this.torso.add(a); return a;
    });
    this.legs = [-1, 1].map((s) => {
      const t = new THREE.Group(); t.position.set(s * 0.14, 0.88, 0); t.add(mesh([P(cap(0.125, 0.22), pants, [0, -0.17, 0], undefined, undefined, N)]));
      const k = new THREE.Group(); k.position.y = -0.4; k.add(mesh([P(cap(0.085, 0.26), girl ? pants : skin, [0, -0.17, 0], undefined, undefined, N), P(box(0.17, 0.12, 0.3), '#f4f4f4', [0, -0.4, -0.06], undefined, undefined, N), P(box(0.18, 0.05, 0.32), '#ef4b4b', [0, -0.46, -0.06], undefined, undefined, N)]));
      t.add(k); t.k = k; this.body.add(t); return t;
    });
    this.body.add(this.torso); this.body.scale.setScalar(1.12);
  }
  reset() { Object.assign(this, { x: 0, y: 0, vy: 0, lane: 0, sl: 0, slide: false, slideT: 0, held: false, lean: 0 }); }
  jump(body) { if (this.y > 0.02) return false; this.grav = body ? 17 : 22; this.vy = body ? 8.3 : 8.6; this.slideT = 0; this.held = false; return true; }
  duck() { this.slideT = 0.75; if (this.y > 0) this.vy = Math.min(this.vy, -12); }

  update(dt, speed, laneW) {
    const tx = this.lane * laneW, dx = tx - this.x; this.x += dx * (1 - Math.exp(-dt * 13));
    this.lean += (Math.max(-1, Math.min(1, dx)) * -0.28 - this.lean) * (1 - Math.exp(-dt * 12));
    let landed = false;
    if (this.y > 0 || this.vy > 0) { this.vy -= (this.grav || 22) * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.vy = 0; landed = true; } }
    this.slideT = Math.max(0, (this.slideT || 0) - dt); this.slide = (this.slideT > 0 || this.held) && this.y < 0.3;
    this.sl += ((this.slide ? 1 : 0) - this.sl) * (1 - Math.exp(-dt * 18));
    this.phase += dt * (3.5 + speed * 0.95);
    const s = this.sl, air = Math.min(1, this.y * 2), amp = Math.min(1, 0.25 + speed / 11), ph = this.phase, c = Math.sin(ph);
    this.g.position.set(this.x, this.y, 0); this.body.rotation.set(0, 0, this.lean);
    this.body.position.y = Math.abs(Math.cos(ph)) * 0.09 * amp * (1 - air) - s * 0.42;
    this.legs.forEach((l, i) => {
      const w = i ? -c : c, w2 = Math.cos(ph) * (i ? -1 : 1);
      l.rotation.x = (w * 1.0 * amp) * (1 - air) * (1 - s) + air * (i ? 1.3 : -0.5) + s * 1.55;
      l.k.rotation.x = -(Math.max(0, w2) * 1.5 * amp + 0.15) * (1 - air) * (1 - s) - air * (i ? 1.5 : 0.7) - s * (i ? 0.2 : 1.6);
    });
    this.arms.forEach((a, i) => { a.rotation.x = (i ? c : -c) * 0.95 * amp * (1 - air) * (1 - s) + air * 2.3 + s * -0.7; a.f.rotation.x = 1.35 * (1 - s * 0.6) * (1 - air * 0.5); });
    this.torso.rotation.set(-0.13 * amp + s * 0.75, c * 0.1 * amp, 0); this.torso.position.y = 0.86; this.head.rotation.x = 0.08 - s * 0.5;
    return landed;
  }
}
