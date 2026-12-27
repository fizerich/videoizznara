// Bahan realistik: tekstur foto (Poly Haven, CC0) dipetakan tiga arah ikut nombor lapisan `tx` pada bucu,
// daun beralfa yang dilukis dengan kanvas, air, dan langit foto + cahaya persekitaran.
import * as THREE from 'three';
import colUrl from '../assets/detail.webp';
import hgtUrl from '../assets/height.webp';

export const uTime = { value: 0 };
const PHONE = matchMedia('(pointer:coarse)').matches, S = PHONE ? 256 : 512, N = 12, img = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
const pixels = (im, w = im.width, h = im.height) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };

const tex = new THREE.DataArrayTexture(new Uint8Array(4 * N).fill(180), 1, 1, N); tex.needsUpdate = true;
const uTex = { value: tex };
export async function loadDetail() {
  const [a, b] = await Promise.all([img(colUrl), img(hgtUrl)]), c = pixels(a, S, S * N), h = pixels(b, S, S * N);
  for (let i = 0; i < c.length; i += 4) c[i + 3] = h[i];
  const t = new THREE.DataArrayTexture(new Uint8Array(c.buffer), S, S, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; uTex.value = t;
}

// skala (ulangan per meter; tanah berulang setiap 20 m), kekuatan timbul, kekasaran
//              tanah  rumput pasir  papan  dek   kulit  genting nipah  plaster asfalt turap lumpur
const SCALE = [0, 0.3, 0.35, 0.3, 0.4, 0.4, 0.7, 0.4, 0.5, 0.25, 0.3, 0.4, 0.3], BUMP = [0, 0.018, 0.045, 0.02, 0.03, 0.03, 0.05, 0.07, 0.05, 0.01, 0.015, 0.035, 0.035];
const arr = (a) => `float[13](${a.map((x) => x.toFixed(3)).join(',')})`;

export function solidMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.82, metalness: 0 });
  if (matchMedia('(pointer:coarse)').matches) m.defines.LOW = 1; // telefon: tanpa timbul & variasi besar
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = uTex; s.uniforms.uTime = uTime;
    s.vertexShader = 'attribute float tx; varying float vT; varying vec3 vO, vON;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = tx; vO = position; vON = normal;');
    s.fragmentShader = `precision highp sampler2DArray; uniform sampler2DArray uT; uniform float uTime; varying float vT; varying vec3 vO, vON; float gH, gB; vec2 gD;\n` + s.fragmentShader
      .replace('#include <map_fragment>', `
        gH = 0.5; gB = 0.0; gD = vec2(0.0); int L = int(floor(vT + 0.5));
        if (L > 0) {
          vec3 a = abs(normalize(vON)); vec2 uv, dx, dy; vec3 ox = dFdx(vO), oy = dFdy(vO);
          if (a.y > 0.5 || (a.y > a.x && a.y > a.z)) { uv = vO.xz; dx = ox.xz; dy = oy.xz; if (L == 7 || L == 8) { uv = uv.yx; dx = dx.yx; dy = dy.yx; } }
          else if (a.x > a.z) { uv = vO.zy; dx = ox.zy; dy = oy.zy; } else { uv = vO.xy; dx = ox.xy; dy = oy.xy; }
          float sc = ${arr(SCALE)}[L], bm = ${arr(BUMP)}[L], ly = float(L - 1); uv *= sc; dx *= sc; dy *= sc;
          vec4 t = textureGrad(uT, vec3(uv, ly), dx, dy); vec3 k = pow(t.rgb, vec3(2.2)) * 3.0;
          #ifndef LOW
          if (L < 4 || L == 12 || L == 10) { vec3 k2 = pow(textureGrad(uT, vec3(uv.yx * (0.05 / sc) * 2.0 + 0.37, ly), dx * 0.2, dy * 0.2).rgb, vec3(2.2)) * 3.0; k *= mix(vec3(1.0), k2, 0.55); }
          #endif
          diffuseColor.rgb *= k * mix(0.8, 1.1, t.a); gH = t.a;
          #ifndef LOW
          gB = bm * smoothstep(26.0, 6.0, vViewPosition.z) / sc * 0.4;
          if (gB > 0.0) gD = vec2(textureGrad(uT, vec3(uv + dx, ly), dx, dy).a, textureGrad(uT, vec3(uv + dy, ly), dx, dy).a) - t.a;
          #endif
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness; if (vT < -1.5) roughnessFactor = 0.08; else if (vT < -0.5) roughnessFactor = 0.24; else if (vT > 0.5) roughnessFactor = 0.98 - 0.2 * gH;')
      .replace('#include <normal_fragment_maps>', `
        if (gB > 0.0) { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); vec3 g = sign(det) * (gD.x * r1 + gD.y * r2) * gB; normal = normalize(abs(det) * normal - g * 2.0); }
        if (vT < -1.5) { vec2 q = vO.xz + vec2(0.0, uTime * 0.12); vec2 w = vec2(cos(q.x * 1.7 + uTime * 0.9 + sin(q.y * 1.1)) + 0.6 * cos(q.x * 4.3 - q.y * 2.1 + uTime * 1.7), cos(q.y * 2.1 - uTime * 0.8 + sin(q.x * 0.9)) + 0.6 * cos(q.y * 5.2 + q.x * 1.9 + uTime * 1.5)); normal = normalize(normal + (viewMatrix * vec4(w.x, 0.0, w.y, 0.0)).xyz * 0.045); }`);
  };
  return m;
}

// ---------- Atlas daun 2x2: 0 pelepah kelapa, 1 daun pisang, 2 ranting berdaun, 3 rumput/padi ----------
export const CELL = [[0, 0.5], [0.5, 0.5], [0, 0], [0.5, 0]];
function atlas() {
  const Z = 512, c = document.createElement('canvas'); c.width = c.height = Z * 2; const x = c.getContext('2d', { willReadFrequently: true }); let sd = 11; const r = (a, b) => a + ((sd = (sd * 16807) % 2147483647) / 2147483647) * (b - a);
  const g = (l, h = 0) => `rgb(${l * (0.9 + h) | 0},${l | 0},${l * (0.76 - h * 0.5) | 0})`;
  const leaf = (X, Y, a, len, w, l, h) => { x.save(); x.translate(X, Y); x.rotate(a); for (const s of [1, -1]) { x.fillStyle = g(l * (s > 0 ? 1 : 0.84), h); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * 0.35, s * w, len, 0); x.closePath(); x.fill(); } x.strokeStyle = g(Math.min(255, l * 1.25), h + 0.06); x.lineWidth = Math.max(1, w * 0.1); x.beginPath(); x.moveTo(0, 0); x.lineTo(len * 0.92, 0); x.stroke(); x.restore(); };
  // pelepah: helai panjang sempit dari tulang tengah (pangkal di kiri)
  for (let i = 0; i < 50; i++) { const u = i / 49, X = 24 + u * 455; for (const s of [-1, 1]) leaf(X, 256, s * (1.18 - u * 0.75 + r(-0.07, 0.07)), 232 * Math.sin(Math.PI * Math.min(1, 0.22 + u * 0.72)) ** 0.8 + 18, 6.6, r(135, 240), r(-0.05, 0.1)); }
  x.strokeStyle = '#d9d68e'; x.lineWidth = 8; x.beginPath(); x.moveTo(0, 256); x.lineTo(490, 256); x.stroke();
  // daun pisang dengan koyakan
  x.save(); x.translate(Z, 0); for (const s of [1, -1]) for (let i = 0; i < 60; i++) { const u = i / 60, w = 205 * Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.9)) ** 0.55, X = 14 + u * 478; if (r(0, 1) < 0.07) continue; x.fillStyle = g(r(188, 226) * (s > 0 ? 1 : 0.9), r(-0.03, 0.05)); x.beginPath(); x.moveTo(X, 256); x.lineTo(X + 34, 256 + s * w); x.lineTo(X + 44, 256 + s * w * 0.98); x.lineTo(X + 11, 256); x.fill(); } x.strokeStyle = '#e8eab0'; x.lineWidth = 11; x.beginPath(); x.moveTo(0, 256); x.lineTo(495, 256); x.stroke(); x.restore();
  // ranting: rimbunan daun
  x.save(); x.translate(256, Z + 256); for (let k = 0; k < 150; k++) { const a = r(0, 6.283), d = Math.sqrt(r(0, 1)) * 178, l = 105 + k * 0.85 + r(-14, 14); leaf(Math.cos(a) * d, Math.sin(a) * d, a + r(-0.9, 0.9), r(46, 74), r(13, 20), l, r(-0.08, 0.12)); } x.restore();
  // rumput / padi: pangkal di bawah
  x.save(); x.translate(Z, Z); for (let k = 0; k < 110; k++) { const X = r(60, 452), b = r(-150, 150), H = r(240, 490), l = r(120, 240), w = r(4, 8); x.fillStyle = g(l, r(-0.05, 0.1)); x.beginPath(); x.moveTo(X - w, 512); x.quadraticCurveTo(X - w * 0.5 + b * 0.15, 512 - H * 0.6, Math.max(6, Math.min(506, X + b)), 512 - H); x.quadraticCurveTo(X + w * 0.9 + b * 0.15, 512 - H * 0.55, X + w, 512); x.fill(); } x.restore();
  const d = x.getImageData(0, 0, Z * 2, Z * 2).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 120; d[i + 1] = 150; d[i + 2] = 85; }
  const f = new Uint8Array(d.length), row = Z * 8; for (let y = 0; y < Z * 2; y++) f.set(d.subarray(y * row, y * row + row), (Z * 2 - 1 - y) * row); // baris bawah dahulu
  const t = new THREE.DataTexture(f, Z * 2, Z * 2); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export function leafMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: atlas(), alphaTest: 0.36, shadowSide: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = uTime;
    s.vertexShader = 'attribute float tx; uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { float p = instanceMatrix[3].x * 0.7 + position.x + position.z * 0.6; transformed.xz += tx * vec2(sin(uTime * 1.6 + p), cos(uTime * 1.3 + p * 1.3)) * 0.06; }
      #endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 q = vMapUv * 1024.0; float lod = max(0.0, 0.5 * log2(max(dot(dFdx(q), dFdx(q)), dot(dFdy(q), dFdy(q))))); diffuseColor.a *= 1.0 + lod * 0.2; }`)
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, '1.0'))
      .replace('#include <opaque_fragment>', `
        #if NUM_DIR_LIGHTS > 0
          outgoingLight += diffuseColor.rgb * directionalLights[0].color * (0.09 + 0.12 * max(0.0, dot(-normal, directionalLights[0].direction)));
        #endif
        #include <opaque_fragment>`);
  };
  return m;
}

// ---------- Langit ----------
export class Sky {
  constructor(renderer, scene, list) { // list: per biom {url, tint?} atau null = kecerunan warna
    this.scene = scene; this.list = list; this.env = []; this.hor = []; const one = new THREE.DataTexture(new Uint8Array([200, 225, 245, 255]), 1, 1); one.needsUpdate = true; this.t = list.map(() => one);
    this.u = { A: { value: one }, B: { value: one }, k: { value: 0 }, top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, pa: { value: 0 }, pb: { value: 0 }, ta: { value: new THREE.Color('#fff') }, tb: { value: new THREE.Color('#fff') } };
    const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: this.u,
      vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 v; uniform sampler2D A, B; uniform float k, pa, pb; uniform vec3 top, mid, ta, tb;
        void main(){ vec3 d = normalize(v); vec2 uv = vec2(0.5 + atan(d.x, -d.z) / 6.28318, 1.0 - acos(clamp(d.y + 0.012, -1.0, 1.0)) / 3.14159 / 0.56);
          vec3 g = mix(mid, top, smoothstep(-0.02, 0.5, d.y)); vec2 dx = dFdx(uv), dy = dFdy(uv); if (abs(dx.x) > 0.5) dx.x = 0.0; if (abs(dy.x) > 0.5) dy.x = 0.0;
          vec3 a = mix(g, textureGrad(A, uv, dx, dy).rgb * ta, pa), b = mix(g, textureGrad(B, uv, dx, dy).rgb * tb, pb); gl_FragColor = vec4(mix(a, b, k), 1.0); 
          #include <colorspace_fragment>
        }` })); m.renderOrder = -2; scene.add(m);
    this.r = renderer; this.i = -1; this.gradEnv();
  }
  gradEnv() { // sebelum gambar langit sedia / untuk biom fantasi
    this.pm = new THREE.PMREMGenerator(this.r); this.base = this.envOf((x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#9fc4e8'); g.addColorStop(0.48, '#ffffff'); g.addColorStop(0.52, '#c9a9a4'); g.addColorStop(1, '#8a6f6a'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; for (const p of [40, 110, 190]) x.fillRect(p, 14, 30, 16); });
    this.scene.environment = this.base;
  }
  envOf(draw) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; const e = this.pm.fromEquirectangular(t).texture; t.dispose(); return e; }
  async load() {
    await Promise.all(this.list.map(async (s, i) => {
      if (!s) return; const im = await img(s.url), t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 2; t.needsUpdate = true; this.t[i] = t;
      const p = pixels(im, 64, 32), h = [0, 0, 0]; for (let y = 26; y < 28; y++) for (let x = 24; x < 40; x++) for (let k = 0; k < 3; k++) h[k] += p[(y * 64 + x) * 4 + k] / 32 / 255; this.hor[i] = new THREE.Color().setRGB(...h, THREE.SRGBColorSpace).multiply(new THREE.Color(s.tint || '#fff'));
      this.env[i] = this.envOf((x) => { x.drawImage(im, 0, 0, 256, 72); x.fillStyle = s.floor || '#7d6f52'; x.fillRect(0, 65, 256, 63); });
    })); this.i = -1;
  }
  set(i, dt, pal) {
    this.u.top.value.copy(pal.top); this.u.mid.value.copy(pal.mid);
    if (i !== this.i) { const f = this.i < 0; if (!f) { this.u.A.value = this.u.B.value; this.u.pa.value = this.u.pb.value; this.u.ta.value.copy(this.u.tb.value); } const s = this.list[i]; this.u.B.value = this.t[i]; this.u.pb.value = s ? 1 : 0; this.u.tb.value.set(s?.tint || '#fff'); this.u.k.value = f ? 1 : 0; this.i = i; this.scene.environment = this.env[i] || this.base; }
    this.u.k.value = Math.min(1, this.u.k.value + dt * 0.5);
  }
}
