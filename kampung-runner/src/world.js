import * as THREE from 'three';
import { rnd, R } from './shapes.js';
import { theme } from 'theme';
import { Sky, solidMaterial, leafMaterial, loadDetail, uTime } from './real.js';
import { ToonSky, toonMaterial, blobShadow } from './toon.js';
import { finishProps, LINE_GAP } from './finish.js';

export const LANE = 2.4, PHONE = matchMedia('(pointer:coarse)').matches, VIEW = PHONE ? 125 : 170;
const ANIM = __STYLE__ === 'anim', { OBST } = theme, BIOMES = ANIM && theme.anime ? theme.BIOMES.map((b, i) => ({ ...b, ...theme.anime[i] })) : theme.BIOMES;
const pick = (a) => a[Math.floor(rnd() * a.length)];

// Lengkungkan dunia ke bawah di ufuk (kamera sahaja, bukan peta bayang)
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;',
  'if (!isOrthographic) { float bd = max(0.0, -mvPosition.z - 14.0); mvPosition.y -= bd * bd * 0.0008; }\n gl_Position = projectionMatrix * mvPosition;');

export class World {
  constructor(canvas, eco) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !eco, powerPreference: 'high-performance' });
    r.shadowMap.enabled = !eco; r.shadowMap.type = THREE.PCFShadowMap;
    this.quality = Math.min(devicePixelRatio || 1, eco ? 0.9 : PHONE ? 1.25 : 1.75); r.setPixelRatio(this.quality);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = theme.exposure || 1;
    this.scene = new THREE.Scene(); this.scene.environmentIntensity = 0.55; this.scene.fog = new THREE.Fog('#fff', 45, VIEW - 15);
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.1, 600);
    this.hemi = new THREE.HemisphereLight(...(theme.hemi || ['#dbe9ff', '#a08658', 0.9])); this.scene.add(this.hemi);
    const s = this.sun = new THREE.DirectionalLight('#fff', theme.sunI || 3.6); s.position.set(-16, 26, 10); s.target.position.set(0, 0, -12);
    s.castShadow = true; s.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches ? 1024 : 2048); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.04;
    Object.assign(s.shadow.camera, { left: -26, right: 26, top: 34, bottom: -26, near: 1, far: 90 }); this.scene.add(s, s.target);

    this.mat = ANIM ? toonMaterial() : solidMaterial(); if (!ANIM) this.leaf = leafMaterial();
    if (ANIM) { r.shadowMap.enabled = false; r.toneMapping = THREE.NoToneMapping; this.scene.environmentIntensity = 0; this.hemi.color.set('#fff6f0'); this.hemi.groundColor.set('#d9b8d0'); this.hemi.intensity = 1.5; s.intensity = 2; s.castShadow = false; this.blob = blobShadow(140); this.scene.add(this.blob); }
    this.flat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); // padi: warna rata, tiada muka gelap
    this.pool = {};
    for (const [n, [geo, max, sh, mat]] of Object.entries({ ...theme.makeProps(), ...finishProps(theme.finish) })) {
      const m = new THREE.InstancedMesh(geo, mat === 'flat' ? this.flat : mat || (geo.userData.mix ? [this.mat, this.leaf] : geo.userData.leaf ? this.leaf : this.mat), max);
      m.frustumCulled = false; m.count = 0; m.castShadow = !!sh; m.receiveShadow = n !== 'coin';
      m.onBeforeShadow = () => { m.userData.c = m.count; m.count = Math.min(m.count, m.userData.near ?? m.count); }; m.onAfterShadow = () => { m.count = m.userData.c; }; // bayang untuk yang dekat sahaja
      this.pool[n] = { m, max, items: [] }; this.scene.add(m);
    }
    this.sky(); this.pal = null; this.parts = []; this.time = 0;
    this.reset();
  }

  sky() {
    this.skyM = ANIM ? new ToonSky(this.scene) : new Sky(this.renderer, this.scene, theme.sky); this.ready = ANIM ? Promise.resolve() : Promise.all([loadDetail(), this.skyM.load()]);
    this.hillMat = new THREE.MeshBasicMaterial({ fog: false }); this.hillFar = new THREE.MeshBasicMaterial({ fog: false });
    const ridge = (side, z, h, m) => {
      const sh = new THREE.Shape(); sh.moveTo(0, -60);
      for (let i = 0; i <= 220; i++) { const u = i / 220, k = u * 26; sh.lineTo(u * 330, (0.35 + 0.65 * Math.min(1, u * 3)) * h * (0.55 + 0.26 * Math.sin(k * 0.5 + z) + 0.14 * Math.sin(k * 1.3 + z * 2) + 0.05 * Math.sin(k * 3.7) + 0.018 * Math.sin(k * 11) + rnd() * 0.022)); }
      sh.lineTo(330, -60); const me = new THREE.Mesh(new THREE.ShapeGeometry(sh), m); me.material.side = THREE.DoubleSide; me.scale.x = side; me.position.set(side * -6, 0, z); this.scene.add(me); return me;
    };
    this.hills = [ridge(-1, -300, 46, this.hillFar), ridge(1, -300, 46, this.hillFar), ridge(-1, -260, 27, this.hillMat), ridge(1, -260, 27, this.hillMat)];
  }

  reset() {
    for (const p of Object.values(this.pool)) p.items = [];
    this.obstacles = []; this.pickups = []; this.parts = [];
    this.dist = 0; this.stages = []; this.nextGround = -20; this.nextRow = 40; this.path = 0; this.rows = 0; this.sinceHeart = 0; this.sincePower = 3;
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
  /** Jarak garisan penamat, atau Infinity dalam mod tanpa henti */
  get goal() { return this.finish ? this.stage(2).end : Infinity; }
  stageAt(d) { let i = 0; while (this.stage(i).end <= d && !(this.finish && i === 2)) i++; return this.stage(i); }

  put(type, x, d, o = {}) { const it = { type, x, y: 0, d, ry: 0, s: 1, ...o }; this.pool[type].items.push(it); return it; }

  ground(d) { // kepingan 20 m bermula di d; hiasan ditentukan oleh tema
    const st = this.stageAt(Math.max(0, d + 1));
    this.put('g' + st.biome, 0, d + 10);
    if (d === st.start && st.n) this.put('gate', 0, d);
    const last = d === this.goal;
    if (last) { this.put('finish', 0, d + LINE_GAP); this.put('finishText', 0, d + LINE_GAP); }
    theme.scenery(this, d, st.biome, last);
  }

  obstacle(kind, lane, d, b) {
    const type = pick(OBST[b][kind]);
    const it = this.put(type, lane * LANE, d, { kind, lane, half: kind === 'block' ? 1.1 : 0.35 });
    Object.assign(it, theme.tweak?.[type]);
    this.obstacles.push(it);
  }
  coin(lane, d, y = 0.95) { this.pickups.push(this.put('coin', lane * LANE, d, { y, coin: 1 })); }

  row(body) { // sentiasa ada sekurang-kurangnya satu jalan selamat (this.path)
    if (this.nextRow > this.goal - 14) { this.nextRow = Infinity; return; }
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
    if (this.sinceHeart > 14 && rnd() < 0.25) { this.sinceHeart = 0; this.pickups.push(this.put(theme.heart.type, this.path * LANE, d + gap * 0.55, { y: 1.2, heart: 1 })); }
    else if (theme.power && !easy && ++this.sincePower > 7) { this.sincePower = 0; this.pickups.push(this.put(theme.power.type, this.path * LANE, d + gap * 0.55, { y: 1.2, power: 1 })); }
    this.rows++; this.nextRow = d + gap;
  }

  burst(type, x, y, n, v = 4) { for (let i = 0; i < n; i++) this.parts.push({ type, x, y, z: 0, vx: (Math.random() - 0.5) * v, vy: Math.random() * v, vz: (Math.random() - 0.3) * v, t: 0, life: 0.45 + Math.random() * 0.25 }); }

  confetti(n) { for (let i = 0; i < n; i++) { const s = Math.random() < 0.5 ? -1 : 1; this.parts.push({ type: 'conf' + (i % 4), x: s * (3.5 + Math.random()), y: 0.5 + Math.random(), z: -3 + Math.random() * 3, vx: -s * (1 + Math.random() * 4), vy: 7 + Math.random() * 5, vz: Math.random() * 2 - 1, t: 0, life: 2.4 + Math.random(), g: 5.5, spin: 4 + Math.random() * 8 }); } }

  palette(dt) {
    const b = BIOMES[this.stageAt(Math.max(0, this.dist + 12)).biome], a = this.pal ? 1 - Math.exp(-dt * 1.2) : 1;
    this.pal ??= Object.fromEntries(['top', 'mid', 'fog', 'sun', 'hill'].map((k) => [k, new THREE.Color(b[k])]));
    for (const k in this.pal) this.pal[k].lerp(new THREE.Color(b[k]), a);
    const bi = this.stageAt(Math.max(0, this.dist + 12)).biome, h = this.skyM.hor[bi]; this.skyM.set(bi, dt, this.pal); if (h) { this.fogH ??= h.clone(); this.pal.fog.copy(this.fogH.lerp(h, a)); } else this.fogH = this.pal.fog.clone();
    this.scene.fog.color.copy(this.pal.fog); this.sun.color.copy(this.pal.sun); this.hillMat.color.copy(this.pal.hill); this.hillMat.color.lerp(this.pal.fog, 0.45); this.hillFar.color.copy(this.pal.hill).lerp(this.pal.fog, 0.72);
    const sea = b.seaLeft ? -20 : 46; for (const i of [0, 2]) this.hills[i].position.y += ((i ? sea : sea + 8) - this.hills[i].position.y) * a;
    this.hills[1].position.y = 54; this.hills[3].position.y = 40;
  }

  update(dt, spawnRows, body) {
    this.time += dt; uTime.value = this.time; const T = this.time;
    while (this.nextGround < this.dist + VIEW) { this.ground(this.nextGround); this.nextGround += 20; }
    if (spawnRows) while (this.nextRow < this.dist + 110) this.row(body);
    this.palette(dt);
    const m = _m, q = _q, e = _e, p = _p, s = _s, cut = this.dist - 14;
    let bc = 0; const bl = this.blob;
    for (const n in this.pool) {
      const sb = bl && BLOB[n]; const po = this.pool[n]; po.items = po.items.filter((i) => !i.dead && i.d > cut);
      let c = 0, near = 0;
      for (const i of po.items) {
        if (c >= po.max) break;
        let y = i.y, ry = i.ry, rx = 0, rz = 0;
        if (i.coin || i.heart || i.power) { ry = T * 3 + i.d * 0.3; y += Math.sin(T * 3 + i.d) * 0.08; }
        else if (i.peck) rx = Math.max(0, Math.sin(T * 5 + i.d)) * 0.5;
        else if (i.float !== undefined) { y += Math.sin(T * 1.3 + i.float) * 0.15; rz = Math.sin(T + i.float) * 0.06; }
        else if (i.sway !== undefined) { rz = Math.sin(T * 1.1 + i.sway) * 0.25; y += Math.sin(T * 0.7 + i.sway) * 0.8; }
        const an = theme.anim?.[n]; if (an) { const o = an(T, i); rx += o.rx || 0; ry += o.ry || 0; rz += o.rz || 0; y += o.y || 0; }
        e.set(rx, ry, rz);
        m.compose(p.set(i.x, y, this.dist - i.d), q.setFromEuler(e), s.setScalar(i.s)); po.m.setMatrixAt(c++, m); if (i.d - this.dist < 42) near = c;
        if (sb && bc < 139 && i.d - this.dist < 60) { m.compose(p.set(i.x, Math.max(0.03, i.y + 0.03), this.dist - i.d), q.identity(), s.set(sb[0] * i.s, 1, sb[1] * i.s)); bl.setMatrixAt(bc++, m); s.setScalar(1); }
      }
      po.m.count = c; po.m.userData.near = near; if (c) po.m.instanceMatrix.needsUpdate = true;
    }
    if (bl) { const P = this.hero; if (P) { const k = 0.42 / (1 + P.y * 0.5); m.compose(p.set(P.x, 0.035, 0), q.identity(), s.set(k, 1, k)); bl.setMatrixAt(bc++, m); } bl.count = bc; bl.instanceMatrix.needsUpdate = true; }
    this.obstacles = this.obstacles.filter((o) => !o.dead && o.d > cut); this.pickups = this.pickups.filter((o) => !o.dead && o.d > cut);
    this.parts = this.parts.filter((k) => (k.t += dt) < k.life);
    for (const k of this.parts) {
      k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; k.vy -= (k.g ?? 9) * dt; if (k.g) k.vy = Math.max(k.vy, -2.2); // konfeti melayang
      const po = this.pool[k.type];
      if (po.m.count < po.max) { if (k.spin) q.setFromEuler(e.set(k.t * k.spin, k.t * k.spin * 0.7, 0)); else q.identity(); m.compose(p.set(k.x, k.y, k.z), q, s.setScalar(k.spin ? Math.min(1, (k.life - k.t) * 3) : 1 - k.t / k.life)); po.m.setMatrixAt(po.m.count++, m); po.m.instanceMatrix.needsUpdate = true; }
    }
  }

  resize(w, h) {
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 74 : 56; this.camera.updateProjectionMatrix();
  }
  lowerQuality() { if (this.quality > 0.7) { this.quality *= 0.8; this.renderer.setPixelRatio(this.quality); return true; } if (this.sun.castShadow) { this.sun.castShadow = false; return true; } return false; }
  render() { this.renderer.render(this.scene, this.camera); }
}
// Bayang bulat ringkas (gaya animasi): [lebar, dalam]
const BLOB = { palm: [1.1, 1.1], tree: [1.8, 1.8], banana: [1, 1], bushA: [1, 0.7], bushB: [1, 0.7], buffalo: [0.8, 1.7], cart: [1.1, 1.3], log: [1.15, 0.5], baskets: [1.2, 0.6], ampaian: [1.1, 0.25], net: [1.1, 0.25], beachball: [0.8, 0.8], sandcastle: [1.1, 0.6], houseA: [4, 3.6], houseB: [4, 3.6], houseC: [4, 3.6], chicken: [0.25, 0.35], coin: [0.35, 0.2], choc: [1.2, 0.6], sweets: [1.1, 0.5], gummies: [1.1, 0.4], arch: [1.15, 0.25], germA: [0.8, 0.8], germB: [0.8, 0.8], soda: [0.8, 0.8], donut: [0.9, 0.5], lamp: [0.3, 0.3], cane: [0.4, 0.25], lollyA: [0.6, 0.4], lollyB: [0.6, 0.4], lollyC: [0.6, 0.4], cupA: [1, 1], cupB: [1, 1], bench: [0.5, 1.1], parasol: [1.3, 1.3], stall: [1.8, 1.4] };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
