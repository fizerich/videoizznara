import * as THREE from 'three';
import { P, M, box, ball, cyl, quad } from './shapes.js';
import { theme } from 'theme';
import { solidMaterial } from './real.js';
import { Human } from './human.js';
import { kid, toothKid, skinMat, mesh as line } from './toon.js';
const ANIM = __STYLE__ === 'anim';

const mat = ANIM ? skinMat : solidMaterial(); mat.roughness = 0.32;
const N = { jit: 0.02 };
const sball = (r, d) => { const g = ball(r, d); g.userData.smooth = true; return g; };
const mesh = (parts, x = 0, y = 0, z = 0) => { const m = ANIM ? line(M(parts)) : new THREE.Mesh(M(parts), mat); m.position.set(x, y, z); m.castShadow = true; return m; };

export class Player {
  constructor(kind = 'awang') {
    this.g = new THREE.Group(); this.body = new THREE.Group(); this.g.add(this.body); this.build(kind);
    this.x = 0; this.y = 0; this.vy = 0; this.lane = 0; this.phase = 0; this.sl = 0; this.slide = false; this.lean = 0;
  }
  build(kind) {
    this.body.clear(); this.cape = null; this.human = null; this.kind = kind; this.body.scale.setScalar(1);
    if (ANIM) { const gigi = kind === 'gigi', k = gigi ? toothKid() : kid(kind, theme.shirt === '#7d1234' ? '#d8344f' : '#2f8bff'); Object.assign(this, k); this.toon = true; this.body.add(k.torso, ...k.legs); this.baseY = k.torso.position.y; this.size = gigi ? 1.3 : 1.02; this.drop = gigi ? 0.2 : 0.3; this.body.scale.setScalar(this.size); return; }
    this.toon = false; this.baseY = 0.86;
    if (!ANIM && theme.people?.[kind]) { this.human = (this.cache ??= {})[kind] ??= new Human(theme.people[kind]); this.body.position.set(0, 0, 0); this.body.add(this.human.root); return; }
    const girl = kind === 'melur', skin = kind === 'gigi' ? '#ffffff' : '#b97a50', shirt = kind === 'gigi' ? '#ffffff' : girl ? '#ff5d8f' : theme.shirt, trim = '#ffffff', pants = kind === 'gigi' ? '#ffffff' : girl ? '#5b3fa8' : '#17306b';
    this.wide = 0; const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
    this.torso = new THREE.Group(); this.torso.position.y = 0.86;
    this.torso.add(mesh([P(cap(0.25, 0.32), shirt, [0, 0.33, 0], undefined, [1.08, 1, 0.8], N), P(cyl(0.285, 0.29, 0.07, 12), trim, [0, 0.08, 0], undefined, [1, 1, 0.78], N),
      // nombor 10 di belakang
      P(box(0.06, 0.26, 0.03), trim, [-0.1, 0.4, 0.2], undefined, undefined, N), P(box(0.17, 0.26, 0.03), trim, [0.07, 0.4, 0.2], undefined, undefined, N), P(box(0.06, 0.15, 0.035), shirt, [0.07, 0.4, 0.2], undefined, undefined, N)]));
    this.head = mesh([P(ball(0.29, 3), skin, [0, 0.2, 0], undefined, [1, 1.02, 0.96], N), [-0.1, 0.1].map((x) => P(ball(0.04, 1), '#221a18', [x, 0.2, -0.265], undefined, undefined, N)), P(new THREE.TorusGeometry(0.075, 0.016, 5, 8, Math.PI), '#6b1f1a', [0, 0.12, -0.275], [0, 0, Math.PI], undefined, N),
      ...(girl ? [P(ball(0.335, 3), '#ffd23e', [0, 0.22, 0.045], undefined, [1, 1.03, 0.98], N), P(ball(0.3, 2), '#ffd23e', [0, -0.08, 0.05], undefined, [1.05, 0.7, 0.95], N)]
        : [P(ball(0.31, 2), '#241a17', [0, 0.27, 0.05], undefined, [1.02, 0.92, 0.98], { jit: 0.12 }), [-0.29, 0.29].map((x) => P(ball(0.07, 1), skin, [x, 0.17, 0], undefined, undefined, N))])], 0, 0.76, 0);
    if (kind === 'gigi') this.tooth(); else this.torso.add(this.head);
    this.arms = [-1, 1].map((s) => {
      const a = new THREE.Group(); a.position.set(s * (0.33 + this.wide), 0.52, 0);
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
  tooth() { // Si Gigi: badan ialah gigi, berjubah
    this.torso.clear(); this.wide = 0.22; const W = '#ffffff', sph = (r, c, p, s) => P(sball(r, 3), c, p, undefined, s, N), z = -0.36;
    this.torso.add(mesh([sph(0.52, W, [0, 0.5, 0], [1.02, 1.05, 0.74]), [-0.24, 0.24].map((x) => [sph(0.29, W, [x, 0.86, 0], [1.05, 0.85, 1.1]), sph(0.23, W, [x, 0.06, 0], [1, 1.15, 1.1])]),
      [-0.18, 0.18].map((x) => [P(sball(0.075, 2), '#2a0a14', [x, 0.62, z], undefined, [1, 1.35, 0.5], N), P(sball(0.027, 1), W, [x + 0.02, 0.665, z - 0.04], undefined, undefined, N), P(sball(0.07, 1), '#ff9fb8', [x * 1.75, 0.47, z + 0.03], undefined, [1.2, 0.7, 0.4], N)]),
      P(new THREE.TorusGeometry(0.12, 0.024, 6, 10, Math.PI), '#7d1234', [0, 0.48, z - 0.02], [0, 0, Math.PI], undefined, N)]));
    this.cape = new THREE.Group(); this.cape.position.set(0, 0.9, 0.3); const q = [], S = 6;
    for (let i = 0; i < S; i++) for (let j = 0; j < 4; j++) { const p = (a, b) => { const u = a / S - 0.5, v = b / 4; return [u * (0.62 + v * 0.55), -v * 0.98, 0.06 + Math.cos(u * 3) * 0.16 * (0.4 + v) + (a % 2) * 0.05 * v]; }; q.push([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]); }
    this.cape.add(mesh([P(quad(q), '#7d1234', undefined, undefined, undefined, { jit: 0.05 }), P(cyl(0.05, 0.05, 0.66, 8), '#ff9fb8', [0, 0, 0.12], [0, 0, 1.571], undefined, N)])); this.torso.add(this.cape);
  }
  reset() { Object.assign(this, { x: 0, y: 0, vy: 0, lane: 0, sl: 0, slide: false, slideT: 0, held: false, lean: 0 }); }
  jump(body) { if (this.y > 0.02) return false; this.grav = body ? 17 : 22; this.vy = body ? 8.3 : 8.6; this.slideT = 0; this.held = false; return true; }
  duck() { this.slideT = 0.75; if (this.y > 0) this.vy = Math.min(this.vy, -12); }

  update(dt, speed, laneW, cad = 0) {
    const tx = this.lane * laneW, dx = tx - this.x; this.x += dx * (1 - Math.exp(-dt * 13));
    this.lean += (Math.max(-1, Math.min(1, dx)) * -0.28 - this.lean) * (1 - Math.exp(-dt * 12));
    let landed = false;
    if (this.y > 0 || this.vy > 0) { this.vy -= (this.grav || 22) * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.vy = 0; landed = true; } }
    this.slideT = Math.max(0, (this.slideT || 0) - dt); this.slide = (this.slideT > 0 || this.held) && this.y < 0.3;
    this.sl += ((this.slide ? 1 : 0) - this.sl) * (1 - Math.exp(-dt * 18));
    // Mod badan: kaki avatar ikut rentak kaki pemain. run: 0 = jalan, 1 = lari penuh
    const was = Math.floor(this.phase / Math.PI + 0.5); this.phase += dt * (cad > 1 ? Math.max(3.5 + speed * 0.95, Math.min(18, cad * Math.PI * 1.1)) : 3.5 + speed * 0.95);
    this.run = (this.run || 0) + (Math.max(0, Math.min(1, (speed - 3.5) / 3.5)) - (this.run || 0)) * (1 - Math.exp(-dt * 7)); const run = this.toon ? this.run : 0;
    this.stepped = run > 0.7 && this.y === 0 && !this.slide && Math.floor(this.phase / Math.PI + 0.5) !== was;
    const s = this.sl, air = Math.min(1, this.y * 2), amp = Math.min(1, 0.25 + speed / 11), ph = this.phase, c = Math.sin(ph);
    this.g.position.set(this.x, this.y, 0); this.body.rotation.set(0, 0, this.lean);
    this.body.position.y = Math.abs(Math.cos(ph)) * (0.09 + run * 0.1) * amp * (1 - air) - s * (this.toon ? this.drop : 0.42);
    if (this.human) { // model berangka: langkah kaki ikut laju sebenar
      this.body.position.y = 0; this.amp = (this.amp ?? 0) + (Math.min(1, speed / 7.5) - (this.amp ?? 0)) * (1 - Math.exp(-dt * 8));
      this.human.pose({ ph: this.phase * 0.82, amp: this.amp, air, slide: s, cheer: this.cheer, wave: this.waving, time: performance.now() / 1000 }); return landed;
    }
    this.legs.forEach((l, i) => {
      const w = i ? -c : c, w2 = Math.cos(ph) * (i ? -1 : 1);
      l.rotation.x = (w * (1 + run * 0.25) * amp) * (1 - air) * (1 - s) + air * (i ? 1.3 : -0.5) + s * 1.55;
      l.k.rotation.x = -(Math.max(0, w2) * (1.5 + run * 0.45) * amp + 0.15) * (1 - air) * (1 - s) - air * (i ? 1.5 : 0.7) - s * (i ? 0.2 : 1.6);
    });
    this.arms.forEach((a, i) => { a.rotation.x = (i ? c : -c) * (0.95 + run * 0.35) * amp * (1 - air) * (1 - s) + air * 2.3 + s * -0.7; a.f.rotation.x = 1.35 * (1 - s * 0.6) * (1 - air * 0.5); });
    this.torso.rotation.set(-(0.13 + run * 0.13) * amp * (1 - s) + s * 0.75, c * 0.1 * amp, 0); this.torso.position.y = this.baseY; this.head.rotation.x = 0.08 - s * 0.5;
    if (this.toon) { const b = Math.cos(ph * 2) * 0.035 * amp * (1 - air), sq = landed ? 0.14 : this.sq || 0; this.sq = sq * Math.exp(-dt * 9); const z = this.size; this.body.scale.set(z * (1 + this.sq - b * 0.5 + s * 0.06), z * (1 - this.sq + b + air * 0.05 - s * 0.16), z * (1 + this.sq)); if (this.head.still) { this.head.rotation.x = 0; this.torso.rotation.z = -c * 0.07 * amp; return this.limbs(speed, air, ph, landed); } this.head.rotation.z = -c * 0.06 * amp; this.head.rotation.y = -c * 0.08 * amp; }
    return this.limbs(speed, air, ph, landed);
  }
  limbs(speed, air, ph, landed) {
    if (this.cape) this.cape.rotation.x = -0.15 - Math.min(this.toon ? 0.22 : 0.75, speed * 0.05) - air * 0.5 + Math.sin(ph * 2) * 0.05;
    if (this.cheer) this.arms.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * (2.5 + Math.sin(performance.now() / 110) * 0.25)); a.f.rotation.x = 0; });
    else if (this.waving) { const a = this.arms[1]; a.rotation.set(0, 0, 2.55 + Math.sin(performance.now() / 160) * 0.35); a.f.rotation.x = 0; } else this.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.14; });
    return landed;
  }
}
