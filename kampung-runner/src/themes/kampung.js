import { rnd, R } from '../shapes.js';
import { makeProps } from './kampung-props.js';
import awang from '../../assets/awang-kampung.glb';
import melur from '../../assets/melur.glb';
import sky0 from '../../assets/sky0.webp';
import sky1 from '../../assets/sky1.webp';
import sky2 from '../../assets/sky2.webp';

const pick = (a) => a[Math.floor(rnd() * a.length)];
const BIOMES = [
  { name: 'Kampung', top: '#4a7fc4', mid: '#dfeaf2', fog: '#cfdde6', sun: '#fff0d8', hill: '#4d6b4c' },
  { name: 'Sawah padi', top: '#5b87b4', mid: '#e4ead9', fog: '#d9dfd2', sun: '#ffe6bf', hill: '#506a5e' },
  { name: 'Pantai', top: '#3e5f92', mid: '#e8cfae', fog: '#c9b9a8', sun: '#ffcf9a', hill: '#4b5468', seaLeft: true },
];
const OBST = [
  { low: ['log', 'baskets'], high: ['ampaian'], block: ['buffalo', 'cart'] },
  { low: ['log', 'baskets'], high: ['ampaian'], block: ['buffalo', 'buffalo', 'cart'] },
  { low: ['sandcastle', 'log'], high: ['net'], block: ['beachball', 'cart', 'boatA'] },
];


function scenery(w, d, b) {
  const c = d + 10; const G = b === 0 ? [[3.9, 8], 12] : b === 1 ? [[3.8, 4.6], 9] : [[4.2, 9], 5];
  for (let i = 0; i < G[1]; i++) { const s = b === 2 ? 1 : i % 2 ? 1 : -1; w.put('grass', s * R(...G[0]), d + R(0, 20), { ry: R(0, 6), s: R(0.6, 1.15), y: b === 1 ? -0.15 : -0.03 }); }
  const side = (f) => { for (const s of [-1, 1]) f(s); };
  if (b === 0) {
    side((s) => {
      for (let z = 0; z < 20; z += 4) if ((d / 20 + s) % 3) w.put('fence', s * 5, d + z + 2);
      const k = (d / 20 + (s > 0 ? 1 : 0)) % 2;
      if (k) { w.put(pick(['houseA', 'houseB', 'houseC']), s * R(11.5, 13), c + R(-2, 2), { ry: -s * 1.57 + R(-0.15, 0.15) }); w.put('chicken', s * R(6, 7.5), c + R(-7, 7), { ry: R(0, 6), peck: 1 }); w.put('chicken', s * R(6, 8), c + R(-7, 7), { ry: R(0, 6), peck: 1 }); }
      else { w.put('tree', s * R(9, 11), c + R(-3, 0), { ry: R(0, 6), s: R(0.9, 1.3) }); w.put('banana', s * R(7, 8), c + R(3, 6), { ry: R(0, 6), s: R(0.9, 1.2) }); w.put('banana', s * R(8.5, 10), c + R(3, 7), { ry: R(0, 6) }); }
      w.put('palm', s * R(7, 8.5), c + R(-9, -6), { ry: s > 0 ? R(2, 4) : R(-1, 1), s: R(0.9, 1.2) });
      for (let i = 0; i < 3; i++) w.put(pick(['bushA', 'bushB']), s * R(5.8, 6.6), d + R(0, 20), { ry: R(0, 6), s: R(0.7, 1.1) });
      for (let i = 0; i < 3; i++) w.put(pick(['tree', 'palm']), s * R(19, 45), d + R(0, 20), { ry: R(0, 6), s: R(1, 1.6) });
    });
    if (d % 40 === 0) w.put('pole', 5.9, d + 1);
  } else if (b === 1) {
    side((s) => {
      for (const x of [8.7, 16, 22.4]) for (const z of [2.8, 7.4, 13.3, 17.6]) w.put('padi', s * x, d + z, { y: -0.5, ry: rnd() < 0.5 ? 0 : Math.PI });
      for (const x of [30, 36.5]) for (const z of [5, 15]) w.put('padi', s * x, d + z, { y: -0.5, s: 1.15 });
      if (rnd() < 0.55) w.put('palm', s * R(12, 12.4), d + 0.4, { ry: R(0, 6), s: R(1, 1.25), y: -0.3 });
      if (rnd() < 0.35) w.put('scarecrow', s * R(8, 10), d + 10, { y: -0.5, ry: R(-0.4, 0.4) });
      if (rnd() < 0.3) w.put('wakaf', s * 12.2, d + 10.4, { y: -0.35, ry: R(0, 1) });
      if (rnd() < 0.5) w.put('egret', s * R(5.6, 7), d + R(1, 19), { y: -0.5, ry: R(0, 6) });
      for (let i = 0; i < 2; i++) w.put(pick(['tree', 'palm']), s * R(42, 60), d + R(0, 20), { ry: R(0, 6), s: R(1.2, 1.8), y: -0.4 });
    });
    if (rnd() < 0.25) w.put('houseC', pick([-1, 1]) * 30, c, { y: -0.4, ry: R(0, 6) });
    if (d % 40 === 0) w.put('pole', -4.7, d + 1, { y: -0.4 });
  } else {
    w.put(pick(['boatA', 'boatB']), R(-12.5, -9.5), c + R(-4, 0), { y: -0.35, ry: R(-0.9, 0.9) });
    if (rnd() < 0.7) w.put(pick(['boatA', 'boatB']), R(-30, -20), c + R(-8, 8), { y: -0.8, ry: R(0, 6), float: R(0, 6) });
    if (rnd() < 0.6) w.put('parasol', R(-7.8, -6), c + R(4, 8), { y: -0.2, ry: R(0, 1) });
    w.put('palm', R(-6.4, -5.4), d + R(0, 4), { ry: Math.PI + R(-0.5, 0.5), y: -0.2, s: R(0.85, 1.1) });
    w.put('palm', R(5.6, 7), d + R(0, 6), { ry: R(-0.6, 0.6), y: -0.1, s: R(0.95, 1.2) }); w.put('palm', R(8, 14), d + R(8, 18), { ry: R(0, 6), s: R(1, 1.3) });
    const k = (d / 20) % 4; if (k === 1) w.put('stall', 7.2, c + 2, { ry: -1.57 }); else if (k === 3) w.put('houseB', 13, c, { ry: -1.57 });
    for (let i = 0; i < 2; i++) w.put(pick(['bushA', 'bushB']), R(5, 6.4), d + R(0, 20), { s: R(0.6, 0.9), ry: R(0, 6) });
    for (let i = 0; i < 4; i++) w.put(pick(['tree', 'palm']), R(19, 45), d + R(0, 20), { ry: R(0, 6), s: R(1, 1.6), y: 0.2 });
  }
  if ((d / 20) % 3 === 0) w.put('wau', pick([-1, 1]) * R(9, 20), c, { y: R(11, 15), s: 1.3, sway: R(0, 6) });
  }

export const theme = {
  key: 'lk-', BIOMES, OBST, makeProps, scenery, shirt: '#1f63d6', people: { awang, melur },
  anime: [{ top: '#3fa4f5', mid: '#d3f3ff', fog: '#cdeefb', sun: '#fff4dc', hill: '#6cc08a' }, { top: '#4fb0ff', mid: '#fff1c9', fog: '#fdf0cc', sun: '#ffedbb', hill: '#8cc79a' }, { top: '#5a8cf0', mid: '#ffd6b8', fog: '#ffdcc4', sun: '#ffe0bd', hill: '#a79ad6' }], sky: [{ url: sky0, floor: '#6b6a45' }, { url: sky1, floor: '#6f7048' }, { url: sky2, floor: '#6f6a60' }],
  tweak: { boatA: { s: 0.62, y: -0.05 } },
  anim: { palm: (T, i) => ({ rz: Math.sin(T * 0.9 + i.d) * 0.018 }), beachball: (T) => ({ ry: T * 1.5 }) },
  life: '<svg viewBox="0 0 24 22"><path fill="#ff3b4e" stroke="#fff" stroke-width="1.6" d="M12 20.5C5 15.5 1.5 11.600 1.500 7.300 1.500 4 4 1.700 6.900 1.700c2.100 0 4 1.100 5.100 3 1.100-1.900 3-3 5.100-3 2.900 0 5.400 2.300 5.400 5.600 0 4.300-3.500 8.200-10.500 13.200z"/></svg>',
  finish: { main: '#d4342f', light: '#ffd23e', ink: '#8d1d1a' },
  heart: { type: 'ketupat', title: 'Ketupat!' }, unit: 'syiling', hit: 'Aduh!',
};
