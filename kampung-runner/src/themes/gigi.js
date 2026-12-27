// Lari Gigi: versi klinik. Kandungan pendidikan sahaja, tiada dakwaan rawatan.
import { rnd, R } from '../shapes.js';
import { makeProps } from './gigi-props.js';
import awang from '../../assets/awang-gigi.glb';
import melur from '../../assets/melur.glb';
import sky0 from '../../assets/sky0.webp';

const pick = (a) => a[Math.floor(rnd() * a.length)];
const BIOMES = [
  { name: 'Dalam mulut', top: '#b9506a', mid: '#f3c3c8', fog: '#eab4bb', sun: '#fff0e2', hill: '#c9687c' },
  { name: 'Dunia gula-gula', top: '#54b4e8', mid: '#ffe6f2', fog: '#ffe1ee', sun: '#fff0d0', hill: '#f7a8c6' },
  { name: 'Pekan senyum', top: '#2f93e0', mid: '#e2f6ff', fog: '#dcf1f8', sun: '#fff3d6', hill: '#4d6b4c' },
];
const OBST = [
  { low: ['choc', 'sweets', 'gummies'], high: ['arch'], block: ['germA', 'germB'] },
  { low: ['choc', 'gummies', 'sweets'], high: ['arch'], block: ['donut', 'soda', 'germB'] },
  { low: ['sweets', 'choc'], high: ['arch'], block: ['soda', 'germA', 'germB', 'donut'] },
];
function scenery(w, d, b, last) {
  const c = d + 10, k = d / 20, side = (f) => { for (const s of [-1, 1]) f(s); };
  if (b === 0) {
    side((s) => {
      const wire = (Math.floor(k / 3) + (s > 0 ? 1 : 0)) % 2; // bahagian berpendakap gigi
      for (let i = 0; i < 6; i++) w.put(wire ? 'brace' : rnd() < 0.13 ? 'bad' : 'molar', s * 6.3, d + 1.667 + i * 3.333, { y: 0.55, ry: s > 0 ? 0 : Math.PI });
      if (rnd() < 0.75) w.put(pick(['brushA', 'brushB']), s * R(10.5, 12.5), c + R(-7, -2), { y: 0.8, ry: R(-0.6, 0.6), s: R(1, 1.25) });
      if (rnd() < 0.7) w.put(pick(['paste', 'rinse']), s * R(10.5, 12.5), c + R(2, 7), { y: 0.8, ry: R(-0.5, 0.5), s: R(1.2, 1.6) });
      for (let i = 0; i < 2; i++) w.put('bubble', s * R(4, 14), d + R(0, 20), { y: R(5, 9), s: R(0.8, 2.4), sway: R(0, 6) });
    });
  } else if (b === 1) {
    side((s) => {
      for (let z = 3; z < 20; z += 7) w.put('cane', s * 4.9, d + z, { ry: s > 0 ? Math.PI : 0, s: 0.72 });
      w.put(pick(['lollyA', 'lollyB', 'lollyC']), s * R(7.2, 9), c + R(-8, -4), { ry: -s * R(0.1, 0.5), s: R(1, 1.35) });
      w.put(pick(['cupA', 'cupB']), s * R(7.5, 9.5), c + R(-1, 2), { ry: R(0, 6), s: R(1.2, 1.7) });
      w.put(pick(['lollyA', 'lollyB', 'lollyC', 'ice']), s * R(11, 14), c + R(4, 8), { ry: -s * 0.3, s: R(1.1, 1.5) });
      for (let i = 0; i < 2; i++) w.put(pick(['gumA', 'gumB']), s * R(5.8, 7), d + R(0, 20), { ry: R(0, 6), s: R(0.7, 1.2) });
      w.put('ice', s * R(20, 40), d + R(0, 20), { s: R(1.5, 2.4), y: 0.2 }); w.put(pick(['cupA', 'cupB']), s * R(20, 40), d + R(0, 20), { s: R(2, 3.2), y: 0.2 });
    });
  } else {
    side((s) => {
      const m = last ? 0 : (k + (s > 0 ? 2 : 0)) % 4, // penamat di depan klinik
         o = { ry: -s * 1.571 };
      if (m === 0) { w.put('clinic', s * 13, c, o); w.put('sign', s * 13, c, o); }
      else for (const z of [-5, 3.5]) w.put(pick(['shopA', 'shopB', 'shopC']), s * 12, c + z, o);
      w.put('lamp', s * 4.4, d + 2, {}); w.put('hedge', s * 7.4, d + 0.4, {}); if (m % 2) w.put('bench', s * 6.3, d + 8, { ry: s > 0 ? 0 : Math.PI });
      for (let i = 0; i < 4; i++) w.put('grass', s * R(7.2, 9.5), d + R(0, 20), { ry: R(0, 6), s: R(0.6, 1.1) });
      w.put('tree', s * 7.6, d + 18.6, { s: R(0.9, 1.15), ry: R(0, 6) });
      for (let i = 0; i < 3; i++) w.put('tree', s * R(19, 45), d + R(0, 20), { ry: R(0, 6), s: R(1.2, 2) });
    });
  }
}
export const theme = {
  key: 'lg-', BIOMES, OBST, makeProps, scenery, shirt: '#7d1234', hemi: ['#ffffff', '#e8c9cf', 1.2], people: { awang, melur },
  anime: [{ top: '#ff8fb0', mid: '#ffe6e6', fog: '#ffd9de', sun: '#fff4ea', hill: '#ff9db4' }, { top: '#58c1f5', mid: '#ffe4f2', fog: '#ffe3f0', sun: '#fff4de', hill: '#f7a8d0' }, { top: '#3fa4f5', mid: '#d9f4ff', fog: '#d6f1fb', sun: '#fff6e0', hill: '#7fce95' }], sky: [null, { url: sky0, tint: '#ffeaf2', floor: '#e8b9c8' }, { url: sky0, floor: '#7d7a6a' }], facing: true, spark: 'spark',
  tweak: { donut: { y: 1.02 } },
  anim: { donut: (T) => ({ rz: T * 1.6 }), germA: (T, i) => ({ y: Math.abs(Math.sin(T * 4 + i.d)) * 0.22, rz: Math.sin(T * 4 + i.d) * 0.1 }), germB: (T, i) => ({ y: Math.abs(Math.sin(T * 4.6 + i.d)) * 0.22, rz: Math.sin(T * 4.6 + i.d) * 0.1 }) },
  life: '<svg viewBox="0 0 24 24"><path fill="#fff" stroke="#7d1234" stroke-width="1.5" stroke-linejoin="round" d="M12 4.300C10 3 8.300 2.200 6.500 2.200 3.700 2.200 2 4.400 2 7.300c0 2.500 1 4 1.600 6.200.6 2.600.7 8.300 3.100 8.300 2.300 0 1.900-6.200 5.300-6.200s3 6.200 5.300 6.200c2.400 0 2.500-5.700 3.100-8.300C21 11.300 22 9.800 22 7.300c0-2.900-1.700-5.100-4.500-5.100-1.800 0-3.500.8-5.500 2.100z"/></svg>',
  finish: { main: '#7d1234', light: '#ffffff', ink: '#7d1234' },
  heart: { type: 'apple', title: 'Epal!' }, power: { type: 'tube', title: 'Perisai buih!', sub: 'Langgar kuman dan gula-gula', time: 6 },
  unit: 'berus gigi', hit: 'Alamak!',
  tips: ['Gosok gigi 2 kali sehari', 'Berus 2 minit setiap kali', 'Guna ubat gigi berfluorida', 'Minum air kosong, kurangkan air manis', 'Bersihkan celah gigi dengan flos', 'Jangan lupa berus sebelum tidur', 'Periksa gigi di klinik secara berkala'],
  tune: [76, 0, 79, 0, 81, 79, 76, 0, 72, 0, 74, 76, 0, 74, 0, 0, 77, 0, 81, 0, 84, 81, 77, 0, 76, 0, 79, 76, 74, 0, 0, 0, 76, 0, 79, 0, 81, 79, 84, 0, 83, 0, 79, 81, 0, 79, 0, 0, 77, 76, 74, 0, 79, 0, 74, 0, 72, 0, 76, 0, 72, 0, 0, 0], bass: [48, 45, 53, 55, 48, 45, 50, 48],
};
