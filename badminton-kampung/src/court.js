// Gelanggang kampung: tanah, garisan, jaring, hiasan, bulu tangkis dan kesan.
import * as THREE from 'three';
import { P, M, R, quad } from './shapes.js';
import { toonMaterial, mesh, ToonSky, blobShadow } from './toon.js';
import * as pr from './props.js';
import { W, L, NET } from './game.js';

const PHONE = matchMedia('(pointer:coarse)').matches, F = { jit: 0 }, S = { smooth: true, jit: 0 };
const flatC = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });

export class Court {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.q = Math.min(devicePixelRatio || 1, PHONE ? 1.5 : 1.75); r.setPixelRatio(this.q);
    const sc = this.scene = new THREE.Scene(); sc.fog = new THREE.Fog('#cdeefb', 38, 130); this.camera = new THREE.PerspectiveCamera(50, 1, 0.4, 600);
    sc.add(new THREE.HemisphereLight('#fff6f0', '#d9b8d0', 1.5)); const sun = new THREE.DirectionalLight('#fff4dc', 2); sun.position.set(-16, 26, 14); sc.add(sun);
    this.sky = new ToonSky(sc); this.pal = { top: new THREE.Color('#3fa4f5'), mid: new THREE.Color('#d3f3ff') }; this.mat = toonMaterial(); this.time = 0;
    this.hills(); this.ground(); this.net(); this.decor(); this.fx();
  }
  hills() {
    for (const [z, h, c, n] of [[-120, 26, '#a9dcc4', 1], [-95, 15, '#84cda0', 4]]) for (const side of [1, -1]) { const s = new THREE.Shape(); s.moveTo(-220, -20); for (let i = 0; i <= 90; i++) { const u = i / 90; s.lineTo(-220 + u * 440, h * (0.55 + 0.28 * Math.sin(u * 13 + n) + 0.14 * Math.sin(u * 31 + n * 2))); } s.lineTo(220, -20); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), flatC(c, { fog: false, side: THREE.DoubleSide })); m.position.z = z * side; this.scene.add(m); }
  }
  ground() {
    const plane = (w, d, c, y, top) => P(new THREE.PlaneGeometry(w, d, 14, 14).rotateX(-Math.PI / 2), c, [0, y, 0], undefined, undefined, { jit: 0.025 });
    const round = (w, d, c, y, k) => { const n = 64, v = []; for (let i = 0; i < n; i++) { const p = (j) => { const a = j / n * 6.2832, ca = Math.cos(a), sa = Math.sin(a), q = (Math.abs(ca) ** 5 + Math.abs(sa) ** 5) ** (-1 / 5) * (1 + Math.sin(a * 7 + k) * 0.012 + Math.sin(a * 13) * 0.01); return [ca * q * w, y, sa * q * d]; }; v.push(0, y, 0, ...p(i + 1), ...p(i)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return P(g, c, undefined, undefined, undefined, F); };
    const ln = (w, d, x, z) => P(new THREE.BoxGeometry(w, 0.02, d), '#ffffff', [x, 0.05, z], undefined, undefined, F), t = 0.08, wide = W * 2 + t, sv = 2;
    const line = [-W, W].map((x) => ln(t, L * 2, x, 0)).concat([-L, L, -sv, sv].map((z) => ln(wide, t, 0, z)), [-1, 1].map((s) => ln(t, L - sv, 0, s * (L + sv) / 2)));
    this.scene.add(new THREE.Mesh(M([plane(260, 260, '#93bd6c', -0.02), round(5.3, 9.2, '#86b15e', 0, 1), round(4.7, 8.5, '#eec48c', 0.015, 2), round(W + 0.7, L + 0.8, '#e3b077', 0.03, 3)]), this.mat), new THREE.Mesh(M(line), flatC('#fffdf5')));
  }
  net() {
    const x = W + 0.32, v = [], y0 = 0.72; for (let i = 0; i <= 44; i++) { const X = -x + i / 44 * 2 * x; v.push(X, y0, 0, X, NET, 0); } for (let i = 0; i <= 6; i++) { const y = y0 + (NET - y0) * i / 6; v.push(-x, y, 0, x, y, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const n = this.netG = new THREE.Group();
    n.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#234', transparent: true, opacity: 0.5 })), new THREE.Mesh(new THREE.BoxGeometry(x * 2, 0.09, 0.035).translate(0, NET - 0.02, 0), flatC('#ffffff')));
    this.scene.add(n, mesh(M([-1, 1].flatMap((s) => [P(new THREE.CylinderGeometry(0.075, 0.085, NET + 0.16, 12), '#e0b550', [s * x, (NET + 0.16) / 2, 0], undefined, undefined, S), ...[0.4, 0.9, 1.4].map((y) => P(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 12), '#b98a2e', [s * x, y, 0], undefined, undefined, S)), P(new THREE.CylinderGeometry(0.24, 0.3, 0.16, 14), '#d4342f', [s * x, 0.08, 0], undefined, undefined, S)]))));
  }
  decor() {
    const list = [], put = (g, x, z, ry = 0, s = 1, y = 0) => { const q = g.clone(); q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s))); list.push(q); this.shade.push([x, z, s]); };
    this.shade = []; const palm = pr.palm(), tree = pr.tree(), ban = pr.banana(), bA = pr.bush('#ff5d8f'), bB = pr.bush('#ffc22e'), gr = pr.grass(), fence = pr.fence();
    put(pr.house('#6fb3a4', '#fff0d0', '#c0573a'), -8.5, -17, 0.35); put(pr.house('#e0ad62', '#4f8a70', '#a8492f'), 10.5, -20, -0.4); put(pr.house('#c98d5c', '#d9584a', '#7a5a4c'), 13, 15, Math.PI - 0.5); put(pr.wakaf(), 9.2, -6.5, 0.3);
    for (const [x, z, a, s] of [[-12.5, -9, 0.4, 1.1], [4.2, -15.5, 1.8, 1.2], [-3.2, -21, 3, 1.25], [15, -11, 2.2, 1.2], [-15, 4, 0, 1.1], [-8.5, 15, 1, 1.15], [7.5, 17, 4, 1.2], [-18, -20, 5, 1.4]]) put(palm, x, z, a, s);
    for (const [x, z, s] of [[-14.5, -15, 1.3], [1, -25, 1.5], [18, -17, 1.4], [-19, -4, 1.4], [17, 2, 1.4], [-13, 12, 1.3], [0, 21, 1.6], [20, 20, 1.5], [-22, 18, 1.6], [24, -28, 2], [-26, -30, 2]]) put(tree, x, z, x, s);
    for (const [x, z] of [[-10.2, -10], [6.4, -11.8], [-10, 9]]) put(ban, x, z, x, 1.05);
    for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; put(i % 3 ? bA : bB, s * R(6.4, 8), -11 + i * 1.5, i, R(0.7, 1.05)); }
    for (let i = 0; i < 60; i++) { const a = i * 2.4, q = R(1.12, 2.6); put(gr, Math.cos(a) * 5.6 * q, Math.sin(a) * 9.2 * q, a, R(0.6, 1.1), -0.03); this.shade.pop(); }
    for (let x = -14; x <= 14; x += 4) if (Math.abs(x) > 1) put(fence, x, -12.2, Math.PI / 2); this.shade = this.shade.slice(0, 60);
    this.scene.add(new THREE.Mesh(M(list), this.mat));
    // bendera kecil melintang
    const q = [], pole = [], col = ['#d4342f', '#ffd23e', '#ffffff', '#1f63d6']; for (const [z, h] of [[-9.6, 4.3]]) { const N = 22, at = (i) => { const u = i / N; return [-7.4 + u * 14.8, h - Math.sin(u * Math.PI) * 0.75, z]; }; for (const x of [-7.4, 7.4]) pole.push(P(new THREE.CylinderGeometry(0.07, 0.09, h + 0.2, 10), '#e0b550', [x, h / 2, z], undefined, undefined, S)); for (let i = 0; i < N; i++) { const [a, b] = at(i), [c, d] = at(i + 1), m = (a + c) / 2; q.push(P(quad([[[a + 0.06, b, z], [c - 0.06, d, z], [m, (b + d) / 2 - 0.55, z], [a + 0.06, b, z]]]), col[i % 4], undefined, undefined, undefined, F)); } }
    this.scene.add(mesh(M(pole)), this.flags = new THREE.Mesh(M(q), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    this.cow = mesh(pr.buffalo(), '#241f24'); this.cow.position.set(-6.6, 0, -5.4); this.cow.rotation.y = 1.1; this.scene.add(this.cow);
    const ch = pr.chicken(); this.hens = [[5.9, -3.2, 2], [6.5, -1.6, 4], [-5.9, 1.2, 1], [-6.6, -9, 3]].map(([x, z, a]) => { const m = mesh(ch, '#4a2410'); m.position.set(x, 0, z); m.rotation.y = a; this.scene.add(m); return m; });
    this.wau = mesh(pr.wau(), false); this.wau.scale.setScalar(1.5); this.scene.add(this.wau); this.joy = 0;
  }
  fx() {
    const sc = this.scene; this.shad = blobShadow(80); sc.add(this.shad);
    this.shut = new THREE.Group(); const f = mesh(M([P(new THREE.CylinderGeometry(0.15, 0.06, 0.25, 12, 1, true), '#ffffff', [0, 0.12, 0], undefined, undefined, F), P(new THREE.TorusGeometry(0.105, 0.012, 6, 16), '#e23b3b', [0, 0.12, 0], [1.571, 0, 0], undefined, S), P(new THREE.IcosahedronGeometry(0.075, 2), '#ffb03a', [0, -0.03, 0], undefined, undefined, S)]), '#5a4a50'); f.scale.setScalar(1.25); this.shut.add(f); sc.add(this.shut);
    this.trail = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 1), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.55, depthWrite: false }), 18); this.trail.frustumCulled = false; sc.add(this.trail); this.hist = [];
    const ring = (a, b, c, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.position.y = 0.075; m.renderOrder = 2; sc.add(m); return m; };
    this.mark = ring(0.42, 0.56, '#ffd23e', 0.95); this.time_ = ring(0.92, 1, '#ffffff', 0.9);
    this.parts = []; this.pm = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.14), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 160); this.pm.frustumCulled = false; this.pm.count = 0; sc.add(this.pm); for (let i = 0; i < 160; i++) this.pm.setColorAt(i, new THREE.Color(1, 1, 1));
  }
  burst(x, y, z, n, v, cols, g = 9, life = 0.5) { for (let i = 0; i < n && this.parts.length < 160; i++) this.parts.push({ x, y, z, vx: (Math.random() - 0.5) * v * 2, vy: Math.random() * v, vz: (Math.random() - 0.5) * v * 2, g, t: 0, life: life * (0.7 + Math.random() * 0.6), c: new THREE.Color(cols[i % cols.length]), s: Math.random() * 9 }); }
  confetti(z) { for (const s of [-1, 1]) this.burst(s * 3.6, 0.4, z, 40, 7.5, ['#d4342f', '#ffd23e', '#fff', '#1f63d6', '#2bbf6a'], 5, 2.2); }
  update(dt, m, me, foe) {
    const T = this.time += dt, b = m.ball, mt = _m, q = _q; this.sky.set(0, dt, this.pal); this.joy = Math.max(0, this.joy - dt);
    this.hens.forEach((h, i) => { h.rotation.x = this.joy ? 0 : Math.max(0, Math.sin(T * 4 + i * 2)) * 0.45; h.position.y = this.joy ? Math.abs(Math.sin(T * 11 + i)) * 0.4 : 0; }); this.cow.rotation.y = 1.1 - Math.max(-0.35, Math.min(0.35, b.p.z * 0.06)); this.cow.position.y = this.joy ? Math.abs(Math.sin(T * 9)) * 0.12 : 0;
    this.wau.position.set(6 + Math.sin(T * 0.3) * 3, 12 + Math.sin(T * 0.7), -34); this.wau.rotation.z = Math.sin(T * 0.9) * 0.25; this.flags.position.z = Math.sin(T * 2) * 0.05; this.netG.position.z = Math.sin(T * 40) * 0.05 * (this.shakeNet = Math.max(0, (this.shakeNet || 0) - dt * 2));
    // bulu tangkis
    const s = this.shut; s.visible = m.phase !== 'over'; s.position.set(b.p.x, b.p.y, b.p.z); if (b.live) { _v.set(b.v.x, b.v.y, b.v.z).normalize(); s.quaternion.setFromUnitVectors(_d, _v); } else if (m.phase === 'serve') s.quaternion.identity(); else s.rotation.set(0, 0, 1.9);
    if (b.live) this.hist.unshift([b.p.x, b.p.y, b.p.z]); else this.hist.length = 0; this.hist.length = Math.min(this.hist.length, 18); this.trail.material.color.set(b.kind === 'smash' ? '#ff8a2e' : '#ffffff'); this.hist.forEach((p, i) => { const k = (1 - i / 18) * (b.kind === 'smash' ? 1.25 : 0.85); this.trail.setMatrixAt(i, mt.compose(_p.set(...p), q.identity(), _s.set(k, k, k))); }); this.trail.count = this.hist.length; this.trail.instanceMatrix.needsUpdate = true;
    // penanda tempat berdiri: cincin luar mengecil, hayun apabila bertemu
    const pl = m.p[0].plan, on = !m.opt.auto && b.live && b.by === 1 && pl; this.mark.visible = this.time_.visible = !!on;
    if (on) { const left = Math.max(0, (pl.t - b.t) / m.rate), near = m.near(m.p[0]); this.mark.position.x = this.time_.position.x = pl.x; this.mark.position.z = this.time_.position.z = pl.z; this.time_.scale.setScalar(0.56 + left * 1.5); this.mark.material.color.set(near ? '#3ee07a' : '#ffd23e'); this.mark.scale.setScalar(near ? 1.25 : 1); this.time_.scale.y = 1; }
    let n = 0; const sh = (x, z, k, kz = k) => this.shad.setMatrixAt(n++, mt.compose(_p.set(x, 0.065, z), q.identity(), _s.set(k, 1, kz))); for (const g of [me.g, foe.g]) { const k = 0.44 / (1 + g.position.y * 0.6); sh(g.position.x, g.position.z, k); } if (s.visible) sh(b.p.x, b.p.z, 0.17); sh(-6.4, -5.2, 1.3, 0.8); for (const h of this.hens) sh(h.position.x, h.position.z, 0.28); for (const [x, z, k] of this.shade) sh(x, z, k * 1.1); this.shad.count = n; this.shad.instanceMatrix.needsUpdate = true;
    this.parts = this.parts.filter((p) => (p.t += dt) < p.life); this.parts.forEach((p, i) => { p.vy -= p.g * dt; if (p.g < 6) p.vy = Math.max(p.vy, -1.8); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = Math.min(1, (p.life - p.t) * 4); this.pm.setMatrixAt(i, mt.compose(_p.set(p.x, Math.max(0.05, p.y), p.z), q.setFromEuler(_e.set(p.t * 9 + p.s, p.t * 6 + p.s, 0)), _s.set(k, k, k))); this.pm.setColorAt(i, p.c); }); this.pm.count = this.parts.length; this.pm.instanceMatrix.needsUpdate = true; if (this.pm.instanceColor) this.pm.instanceColor.needsUpdate = true;
  }
  resize(w, h) { this.renderer.setSize(w, h, false); this.camera.aspect = w / h; }
  lower() { if (this.q <= 0.75) return false; this.q *= 0.8; this.renderer.setPixelRatio(this.q); return true; }
  render() { this.renderer.render(this.scene, this.camera); }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _d = new THREE.Vector3(0, -1, 0), _e = new THREE.Euler();
