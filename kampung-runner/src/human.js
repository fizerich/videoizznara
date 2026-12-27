// Watak budak realistik: model berangka (GLB) + animasi larian yang dikira dengan kod,
// jadi rentak kaki sentiasa sepadan dengan laju pemain.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const X = new THREE.Vector3(1, 0, 0), q = new THREE.Quaternion(), mix = (a, b, k) => a + (b - a) * k;
export class Human {
  constructor(bytes, onReady) {
    this.root = new THREE.Group(); this.ready = false;
    const L = new GLTFLoader(); L.register((p) => ({ name: 'IMG', loadTexture: async (i) => { const v = await p.getDependency('bufferView', p.json.images[i].bufferView), u = new Uint8Array(v); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768)); const im = new Image(); im.src = 'data:image/webp;base64,' + btoa(s); await im.decode(); let src = im; if (im.width > 512 && matchMedia('(pointer:coarse)').matches) { src = document.createElement('canvas'); src.width = src.height = 512; src.getContext('2d').drawImage(im, 0, 0, 512, 512); } const t = new THREE.Texture(src); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; } }));
    L.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '', (g) => {
      const b = this.b = {}; g.scene.traverse((o) => {
        if (o.isBone) { b[o.name] = o; o.userData.p = o.position.clone(); }
        if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const m = o.material; m.side = m.alphaTest ? THREE.DoubleSide : m.side; if (m.map) m.map.anisotropy = 4; m.envMapIntensity = 1.9; }
      });
      this.root.add(g.scene); this.root.scale.setScalar(1.62);
      const P = (n) => b[n].position, len = (n) => P(n).length();
      this.L1 = len('calf_l'); this.L2 = len('foot_l'); this.hipDrop = -P('thigh_l').y; this.ankle = P('pelvis').y + P('thigh_l').y + P('calf_l').y + P('foot_l').y;
      // Lengan asal terbuka (A-pose): sudut untuk jatuhkan ke sisi, dan paksi lipatan siku
      this.arm = ['l', 'r'].map((s) => { const v = P('lowerarm_' + s), down = Math.atan2(v.x, -v.y), z = -down * 0.88; return { s, z, axis: X.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), -z) }; });
      this.ready = true; onReady?.();
    }, (e) => console.error('watak gagal dimuat', e));
  }
  /** ph fasa langkah, amp 0..1 kekuatan larian, air/slide 0..1 */
  pose({ ph, amp, air, slide, cheer, wave, time }) {
    if (!this.ready) return; const b = this.b, c = Math.sin(ph), idle = 1 - amp; let low = 0;
    ['l', 'r'].forEach((s, i) => {
      const f = ph + (i ? Math.PI : 0), sn = Math.sin(f), cs = Math.cos(f);
      let hip = mix(0.02, sn * 0.78 + 0.2, amp), knee = mix(0.04, 0.22 + 1.65 * Math.max(0, cs) ** 1.3 * (0.6 + 0.4 * amp) + 0.25 * Math.max(0, -sn), amp), foot = mix(0, -0.55 * Math.max(0, -sn) + 0.18 * Math.max(0, sn), amp);
      hip = mix(hip, i ? 1.25 : -0.35, air); knee = mix(knee, i ? 1.45 : 1.0, air); foot = mix(foot, -0.45, air);
      hip = mix(hip, i ? 1.62 : 1.5, slide); knee = mix(knee, i ? 0.12 : 2.15, slide); foot = mix(foot, i ? 0.2 : -0.4, slide);
      b['thigh_' + s].rotation.set(hip, 0, (i ? 1 : -1) * (0.03 + slide * 0.12)); b['calf_' + s].rotation.x = -knee; b['foot_' + s].rotation.x = foot + (knee - hip) * 0.12;
      low = Math.max(low, this.L1 * Math.cos(hip) + this.L2 * Math.cos(hip - knee));
      const A = this.arm[i], swing = (i ? 1 : -1) * c * 0.95 * amp;
      let x = mix(mix(0.05, swing - 0.12, amp), i ? 0.9 : -0.6, air), z = A.z, el = mix(0.18, 1.5 + (i ? -1 : 1) * -c * 0.2, amp); x = mix(x, i ? -0.7 : 0.5, slide); el = mix(el, i ? 0.4 : 1.2, slide);
      z += (i ? 1 : -1) * (air * 0.55 + slide * 0.35);
      if (cheer || (wave && i)) { x = 0; z = (i ? 1 : -1) * (1.75 + Math.sin(time * (cheer ? 9 : 7) + i) * 0.22); el = cheer ? 0.15 : 0.3 + Math.sin(time * 7) * 0.25; }
      b['upperarm_' + s].rotation.set(x, 0, z); b['lowerarm_' + s].quaternion.copy(q.setFromAxisAngle(A.axis, el));
    });
    // pinggul sentiasa pada tinggi yang membuat kaki menyentuh tanah
    const pel = b.pelvis, fly = amp * 0.05 * Math.abs(Math.cos(ph)) * (1 - slide);
    pel.position.y = mix(low + this.hipDrop + this.ankle + fly, this.ankle + this.hipDrop + 0.1, slide) + (air > 0 ? air * 0.04 : 0) + idle * Math.sin(time * 2) * 0.003;
    pel.rotation.set(slide * 0.5, -c * 0.14 * amp * (1 - air), c * 0.05 * amp);
    const lean = mix(-0.05 - amp * 0.06, 0.02, slide) - air * 0.04, tw = c * 0.13 * amp * (1 - air);
    for (const n of ['spine_01', 'spine_02', 'spine_03']) b[n].rotation.set(lean + slide * 0.08, tw, -c * 0.015 * amp);
    b.neck_01.rotation.set(-lean * 1.2 - slide * 0.3, -tw, 0); b.head.rotation.set(-lean * 1.2 - slide * 0.35, -tw, wave ? Math.sin(time * 1.6) * 0.06 : 0);
  }
}
