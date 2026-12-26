import * as THREE from 'three';
import { makeProps, rnd } from './props.js';

export const LANE = 2.4, VIEW = 170;
const R = (a, b) => a + rnd() * (b - a), pick = (a) => a[Math.floor(rnd() * a.length)];

// Lengkungkan dunia ke bawah di ufuk (kamera sahaja, bukan peta bayang)
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;',
  'if (!isOrthographic) { float bd = max(0.0, -mvPosition.z - 14.0); mvPosition.y -= bd * bd * 0.0008; }\n gl_Position = projectionMatrix * mvPosition;');

export const BIOMES = [
  { name: 'Kampung', top: '#2f8fe0', mid: '#d8f1ff', fog: '#cfeaf5', sun: '#fff1d0', hill: '#6fae8d', sunI: 2.5 },
  { name: 'Sawah padi', top: '#3f86d8', mid: '#ffe9b8', fog: '#fbe6bd', sun: '#ffd98f', hill: '#7f9fae', sunI: 2.7 },
  { name: 'Pantai', top: '#5a6fd0', mid: '#ffc9a3', fog: '#ffd2b0', sun: '#ffc48a', hill: '#8f86b5', sunI: 2.5 },
];
const OBST = [
  { low: ['log', 'baskets'], high: ['ampaian'], block: ['buffalo', 'cart'] },
  { low: ['log', 'baskets'], high: ['ampaian'], block: ['buffalo', 'buffalo', 'cart'] },
  { low: ['sandcastle', 'log'], high: ['net'], block: ['beachball', 'cart', 'boatA'] },
];

export class World {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.quality = Math.min(devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.4 : 1.75); r.setPixelRatio(this.quality);
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog('#fff', 45, VIEW - 15);
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.1, 600);
    this.hemi = new THREE.HemisphereLight('#e6f4ff', '#a98d5e', 1.75); this.scene.add(this.hemi);
    const s = this.sun = new THREE.DirectionalLight('#fff', 2.5); s.position.set(-16, 26, 10); s.target.position.set(0, 0, -12);
    s.castShadow = true; s.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches ? 1024 : 2048); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.04;
    Object.assign(s.shadow.camera, { left: -26, right: 26, top: 34, bottom: -26, near: 1, far: 90 }); this.scene.add(s, s.target);

    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.flat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); // padi: warna rata, tiada muka gelap
    this.pool = {};
    for (const [n, [geo, max, sh]] of Object.entries(makeProps())) {
      const m = new THREE.InstancedMesh(geo, n === 'padi' ? this.flat : this.mat, max);
      m.frustumCulled = false; m.count = 0; m.castShadow = !!sh; m.receiveShadow = n !== 'coin';
      this.pool[n] = { m, max, items: [] }; this.scene.add(m);
    }
    this.sky(); this.pal = null; this.parts = []; this.time = 0;
    this.reset();
  }

  sky() {
    this.skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, sun: { value: new THREE.Color() } };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 v; uniform vec3 top, mid, sun; void main(){ vec3 d = normalize(v);
        vec3 c = mix(mid, top, smoothstep(-0.02, 0.5, d.y)); float s = max(0.0, dot(d, normalize(vec3(-0.34, 0.22, -1.0))));
        c += sun * (pow(s, 12.0) * 0.22 + pow(s, 90.0) * 0.35); c = mix(c, vec3(1.0,0.98,0.9), smoothstep(0.9986, 0.9990, s));
        gl_FragColor = vec4(c, 1.0); #include <colorspace_fragment>
      }`.replace('; #include', ';\n#include') }));
    sky.renderOrder = -2; this.scene.add(sky);
    this.hillMat = new THREE.MeshBasicMaterial({ fog: false }); this.hillFar = new THREE.MeshBasicMaterial({ fog: false });
    const ridge = (side, z, h, m) => {
      const sh = new THREE.Shape(); sh.moveTo(0, -60);
      for (let i = 0; i <= 26; i++) { const u = i / 26; sh.lineTo(u * 330, (0.35 + 0.65 * Math.min(1, u * 3)) * h * (0.55 + 0.28 * Math.sin(i * 0.9 + z) + 0.2 * Math.sin(i * 2.3 + z * 2))); }
      sh.lineTo(330, -60); const me = new THREE.Mesh(new THREE.ShapeGeometry(sh), m); me.material.side = THREE.DoubleSide; me.scale.x = side; me.position.set(side * -6, 0, z); this.scene.add(me); return me;
    };
    this.hills = [ridge(-1, -300, 46, this.hillFar), ridge(1, -300, 46, this.hillFar), ridge(-1, -260, 27, this.hillMat), ridge(1, -260, 27, this.hillMat)];
    this.clouds = new THREE.Group(); const cm = new THREE.MeshBasicMaterial({ color: '#fff', fog: false, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 9; i++) { const c = new THREE.Group(); for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(R(7, 12), 12, 8), cm); b.position.set((k - 2) * 10, -Math.abs(k - 2) * 2.5, 0); b.scale.y = 0.55; c.add(b); } c.position.set(-240 + i * 60 + R(-15, 15), R(120, 200), -330); c.scale.setScalar(R(0.6, 1.1)); this.clouds.add(c); }
    this.scene.add(this.clouds);
  }

  reset() {
    for (const p of Object.values(this.pool)) p.items = [];
    this.obstacles = []; this.pickups = []; this.parts = [];
    this.dist = 0; this.stages = []; this.nextGround = -20; this.nextRow = 40; this.path = 0; this.rows = 0; this.sinceHeart = 0;
    this.pal = null;
  }

  // Satu tahap = zon rehat (kecuali yang pertama) + larian
  stage(i) {
    while (this.stages.length <= i) {
      const n = this.stages.length, p = this.stages[n - 1], start = p ? p.end : 0, speed = Math.min(17, 9.5 + n * 1.1);
      const rest = n ? 45 : 0, end = start + Math.round((rest + speed * 40) / 20) * 20;
      this.stages.push({ n, start, end, speed, rest, biome: n % 3, gap: Math.max(1.45, 2.15 - n * 0.1) });
    }
    return this.stages[i];
  }
  stageAt(d) { let i = 0; while (this.stage(i).end <= d) i++; return this.stage(i); }

  put(type, x, d, o = {}) { const it = { type, x, y: 0, d, ry: 0, s: 1, ...o }; this.pool[type].items.push(it); return it; }

  ground(d) { // kepingan 20 m bermula di d
    const st = this.stageAt(Math.max(0, d + 1)), b = st.biome, c = d + 10;
    this.put('g' + b, 0, c);
    if (d === st.start && st.n) this.put('gate', 0, d);
    const side = (f) => { for (const s of [-1, 1]) f(s); };
    if (b === 0) {
      side((s) => {
        for (let z = 0; z < 20; z += 4) if ((d / 20 + s) % 3) this.put('fence', s * 5, d + z + 2);
        const k = (d / 20 + (s > 0 ? 1 : 0)) % 2;
        if (k) { this.put(pick(['houseA', 'houseB', 'houseC']), s * R(11.5, 13), c + R(-2, 2), { ry: -s * 1.57 + R(-0.15, 0.15) }); this.put('chicken', s * R(6, 7.5), c + R(-7, 7), { ry: R(0, 6), peck: 1 }); this.put('chicken', s * R(6, 8), c + R(-7, 7), { ry: R(0, 6), peck: 1 }); }
        else { this.put('tree', s * R(9, 11), c + R(-3, 0), { ry: R(0, 6), s: R(0.9, 1.3) }); this.put('banana', s * R(7, 8), c + R(3, 6), { ry: R(0, 6), s: R(0.9, 1.2) }); this.put('banana', s * R(8.5, 10), c + R(3, 7), { ry: R(0, 6) }); }
        this.put('palm', s * R(7, 8.5), c + R(-9, -6), { ry: s > 0 ? R(2, 4) : R(-1, 1), s: R(0.9, 1.2) });
        for (let i = 0; i < 3; i++) this.put(pick(['bushA', 'bushB']), s * R(5.8, 6.6), d + R(0, 20), { ry: R(0, 6), s: R(0.7, 1.1) });
        for (let i = 0; i < 3; i++) this.put(pick(['tree', 'palm']), s * R(19, 45), d + R(0, 20), { ry: R(0, 6), s: R(1, 1.6) });
      });
      if (d % 40 === 0) this.put('pole', 5.9, d + 1);
    } else if (b === 1) {
      side((s) => {
        for (const x of [8.7, 16, 22.4]) for (const z of [2.8, 7.4, 13.3, 17.6]) this.put('padi', s * x, d + z, { y: -0.5, ry: rnd() < 0.5 ? 0 : Math.PI });
        for (const x of [30, 36.5]) for (const z of [5, 15]) this.put('padi', s * x, d + z, { y: -0.5, s: 1.15 });
        if (rnd() < 0.55) this.put('palm', s * R(12, 12.4), d + 0.4, { ry: R(0, 6), s: R(1, 1.25), y: -0.3 });
        if (rnd() < 0.35) this.put('scarecrow', s * R(8, 10), d + 10, { y: -0.5, ry: R(-0.4, 0.4) });
        if (rnd() < 0.3) this.put('wakaf', s * 12.2, d + 10.4, { y: -0.35, ry: R(0, 1) });
        if (rnd() < 0.5) this.put('egret', s * R(5.6, 7), d + R(1, 19), { y: -0.5, ry: R(0, 6) });
        for (let i = 0; i < 2; i++) this.put(pick(['tree', 'palm']), s * R(42, 60), d + R(0, 20), { ry: R(0, 6), s: R(1.2, 1.8), y: -0.4 });
      });
      if (rnd() < 0.25) this.put('houseC', pick([-1, 1]) * 30, c, { y: -0.4, ry: R(0, 6) });
      if (d % 40 === 0) this.put('pole', -4.7, d + 1, { y: -0.4 });
    } else {
      this.put(pick(['boatA', 'boatB']), R(-12.5, -9.5), c + R(-4, 0), { y: -0.35, ry: R(-0.9, 0.9) });
      if (rnd() < 0.7) this.put(pick(['boatA', 'boatB']), R(-30, -20), c + R(-8, 8), { y: -0.8, ry: R(0, 6), float: R(0, 6) });
      if (rnd() < 0.6) this.put('parasol', R(-7.8, -6), c + R(4, 8), { y: -0.2, ry: R(0, 1) });
      this.put('palm', R(-6.4, -5.4), d + R(0, 4), { ry: Math.PI + R(-0.5, 0.5), y: -0.2, s: R(0.85, 1.1) });
      this.put('palm', R(5.6, 7), d + R(0, 6), { ry: R(-0.6, 0.6), y: -0.1, s: R(0.95, 1.2) }); this.put('palm', R(8, 14), d + R(8, 18), { ry: R(0, 6), s: R(1, 1.3) });
      const k = (d / 20) % 4; if (k === 1) this.put('stall', 7.2, c + 2, { ry: -1.57 }); else if (k === 3) this.put('houseB', 13, c, { ry: -1.57 });
      for (let i = 0; i < 2; i++) this.put(pick(['bushA', 'bushB']), R(5, 6.4), d + R(0, 20), { s: R(0.6, 0.9), ry: R(0, 6) });
      for (let i = 0; i < 4; i++) this.put(pick(['tree', 'palm']), R(19, 45), d + R(0, 20), { ry: R(0, 6), s: R(1, 1.6), y: 0.2 });
    }
    if ((d / 20) % 3 === 0) this.put('wau', pick([-1, 1]) * R(9, 20), c, { y: R(11, 15), s: 1.3, sway: R(0, 6) });
  }

  obstacle(kind, lane, d, b) {
    const type = pick(OBST[b][kind]);
    const it = this.put(type, lane * LANE, d, { kind, lane, half: kind === 'block' ? 1.1 : 0.35 });
    if (type === 'boatA') { it.s = 0.62; it.y = -0.05; }
    this.obstacles.push(it);
  }
  coin(lane, d, y = 0.95) { this.pickups.push(this.put('coin', lane * LANE, d, { y, coin: 1 })); }

  row(body) { // sentiasa ada sekurang-kurangnya satu jalan selamat (this.path)
    const d = this.nextRow, st = this.stageAt(d), gap = st.speed * st.gap * (body ? 1.3 : 1);
    if (d < st.start + st.rest + 12) { // zon rehat: syiling sahaja
      if (d > st.start + 4) for (let i = 0; i < 5; i++) this.coin(0, d + i * 1.6);
      this.path = 0; this.nextRow = d + 12; return;
    }
    if (d > st.end - 14) { this.nextRow = st.end + 6; return; }
    const b = st.biome, r = rnd(), easy = st.n === 0 && this.rows < 4, prev = this.path;
    let cells;
    if (easy) cells = [['block', 0, 0], ['low', 'low', 'low'], [0, 0, 'block'], ['high', 'high', 'high']][this.rows];
    else {
      this.path = Math.max(-1, Math.min(1, prev + pick([-1, 0, 1])));
      if (r < 0.2) cells = ['low', 'low', 'low'];
      else if (r < 0.38) cells = ['high', 'high', 'high'];
      else { const dens = 0.55 + Math.min(0.3, st.n * 0.07); cells = [-1, 0, 1].map((l) => (l === this.path ? (rnd() < 0.18 + st.n * 0.04 ? pick(['low', 'high']) : 0) : rnd() < dens ? pick(['block', 'block', 'low', 'high']) : 0)); }
    }
    cells.forEach((k, i) => k && this.obstacle(k, i - 1, d, b));
    if (easy) this.path = [1, 0, 0, 0][this.rows];
    // syiling menunjukkan jalan selamat
    const here = cells[this.path + 1];
    if (here === 'low') for (let i = -2; i <= 2; i++) this.coin(this.path, d + i * 1.3, 2.1 - i * i * 0.24);
    else for (let i = 0; i < 5; i++) this.coin(this.path, d + (here ? 2 : -2) + i * 1.6);
    this.sinceHeart++;
    if (this.sinceHeart > 14 && rnd() < 0.25) { this.sinceHeart = 0; this.pickups.push(this.put('ketupat', this.path * LANE, d + gap * 0.55, { y: 1.2, heart: 1 })); }
    this.rows++; this.nextRow = d + gap;
  }

  burst(type, x, y, n, v = 4) { for (let i = 0; i < n; i++) this.parts.push({ type, x, y, z: 0, vx: (Math.random() - 0.5) * v, vy: Math.random() * v, vz: (Math.random() - 0.3) * v, t: 0, life: 0.45 + Math.random() * 0.25 }); }

  palette(dt) {
    const b = BIOMES[this.stageAt(Math.max(0, this.dist + 12)).biome], a = this.pal ? 1 - Math.exp(-dt * 1.2) : 1;
    this.pal ??= Object.fromEntries(['top', 'mid', 'fog', 'sun', 'hill'].map((k) => [k, new THREE.Color(b[k])]));
    for (const k in this.pal) this.pal[k].lerp(new THREE.Color(b[k]), a);
    this.skyU.top.value.copy(this.pal.top); this.skyU.mid.value.copy(this.pal.mid); this.skyU.sun.value.copy(this.pal.sun);
    this.scene.fog.color.copy(this.pal.fog); this.sun.color.copy(this.pal.sun); this.hillMat.color.copy(this.pal.hill); this.hillFar.color.copy(this.pal.hill).lerp(this.pal.mid, 0.5);
    const sea = b === BIOMES[2] ? -60 : -6; for (const i of [0, 2]) this.hills[i].position.y += ((i ? sea : sea + 8) - this.hills[i].position.y) * a;
    this.hills[1].position.y = 2; this.hills[3].position.y = -6;
  }

  update(dt, spawnRows, body) {
    this.time += dt; const T = this.time;
    while (this.nextGround < this.dist + VIEW) { this.ground(this.nextGround); this.nextGround += 20; }
    if (spawnRows) while (this.nextRow < this.dist + 110) this.row(body);
    this.palette(dt); this.clouds.position.x = Math.sin(T * 0.01) * 60;
    const m = _m, q = _q, e = _e, p = _p, s = _s, cut = this.dist - 14;
    for (const n in this.pool) {
      const po = this.pool[n]; po.items = po.items.filter((i) => !i.dead && i.d > cut);
      let c = 0;
      for (const i of po.items) {
        if (c >= po.max) break;
        let y = i.y, ry = i.ry, rx = 0, rz = 0;
        if (i.coin || i.heart) { ry = T * 3 + i.d * 0.3; y += Math.sin(T * 3 + i.d) * 0.08; }
        else if (i.peck) rx = Math.max(0, Math.sin(T * 5 + i.d)) * 0.5;
        else if (i.float !== undefined) { y += Math.sin(T * 1.3 + i.float) * 0.15; rz = Math.sin(T + i.float) * 0.06; }
        else if (i.sway !== undefined) { rz = Math.sin(T * 1.1 + i.sway) * 0.25; y += Math.sin(T * 0.7 + i.sway) * 0.8; }
        else if (n === 'palm') rz = Math.sin(T * 0.9 + i.d) * 0.018;
        else if (n === 'beachball') { rx = T * 2; }
        if (n === 'beachball') { e.set(0, T * 1.5, 0); } else e.set(rx, ry, rz);
        m.compose(p.set(i.x, y, this.dist - i.d), q.setFromEuler(e), s.setScalar(i.s)); po.m.setMatrixAt(c++, m);
      }
      po.m.count = c; if (c) po.m.instanceMatrix.needsUpdate = true;
    }
    this.obstacles = this.obstacles.filter((o) => !o.dead && o.d > cut); this.pickups = this.pickups.filter((o) => !o.dead && o.d > cut);
    this.parts = this.parts.filter((k) => (k.t += dt) < k.life);
    for (const k of this.parts) {
      k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; k.vy -= 9 * dt; const po = this.pool[k.type];
      if (po.m.count < po.max) { m.compose(p.set(k.x, k.y, k.z), q.identity(), s.setScalar(1 - k.t / k.life)); po.m.setMatrixAt(po.m.count++, m); po.m.instanceMatrix.needsUpdate = true; }
    }
  }

  resize(w, h) {
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 74 : 56; this.camera.updateProjectionMatrix();
  }
  lowerQuality() { if (this.quality > 0.7) { this.quality *= 0.8; this.renderer.setPixelRatio(this.quality); return true; } if (this.sun.castShadow) { this.sun.castShadow = false; return true; } return false; }
  render() { this.renderer.render(this.scene, this.camera); }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
