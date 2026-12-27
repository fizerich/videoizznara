import test from 'node:test';
import assert from 'node:assert/strict';
import { Gestures } from '../src/gestures.js';

// Badan tiruan. dx/dy dalam unit panjang badan; dx positif = kanan pemain.
function body({ T = 0.2, dx = 0, dy = 0, duck = 0, knee = 0, hands = false, cx = 0.5, hip = 0.55, noise = 0, aspect = 4 / 3 } = {}) {
  const n = () => (Math.random() - 0.5) * noise * T;
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.95 }));
  const X = (o) => cx - ((dx + o) * T) / aspect + n();
  const h = hip - dy * T, s = h - T + duck * T;
  const set = (i, o, y) => { lm[i] = { x: X(o), y: y + n(), visibility: 0.95 }; };
  set(0, 0, s - 0.4 * T);
  set(11, -0.35, s); set(12, 0.35, s);
  set(15, -0.5, hands ? s - T : h); set(16, 0.5, hands ? s - T : h);
  set(23, -0.2, h); set(24, 0.2, h);
  set(25, -0.2, h + 0.8 * T + (knee * T) / 2); set(26, 0.2, h + 0.8 * T - (knee * T) / 2);
  return lm;
}
function rig(opt = {}) {
  const g = new Gestures(); let t = 0;
  const run = (sec, fn) => {
    const r = []; const end = t + sec;
    while (t < end) { t += 1 / 30; r.push(g.feed(fn ? body({ ...opt, ...fn(t) }) : null, t)); }
    return r;
  };
  return { g, run };
}
const still = () => ({});
const jog = (t) => ({ knee: 0.3 * Math.sin(t * 2 * Math.PI * 1.5), dy: 0.05 * Math.abs(Math.sin(t * 9)) });
const jumps = (r) => r.filter((o) => o.jump).length;

for (const [who, opt] of [['kanak-kanak', { T: 0.13, noise: 0.03 }], ['dewasa', { T: 0.24, noise: 0.03 }]]) {
  test(`${who}: kalibrasi, lorong, lompat, tunduk`, () => {
    const { run } = rig(opt);
    assert.ok(run(2.5, still).at(-1).calibrated);
    assert.equal(run(0.4, () => ({ dx: 1 })).at(-1).lane, 1);
    assert.equal(run(0.4, still).at(-1).lane, 0);
    assert.equal(run(0.4, () => ({ dx: -1 })).at(-1).lane, -1);
    run(0.5, still);
    let t0; const hop = run(0.45, (t) => { t0 ??= t; return { dy: 0.55 * Math.sin(((t - t0) / 0.45) * Math.PI) }; });
    assert.equal(jumps(hop), 1);
    run(0.6, still);
    const sq = run(0.6, () => ({ dy: -0.5 }));
    assert.ok(sq.at(-1).slide); assert.equal(jumps(sq), 0);
    const back = run(0.6, still);
    assert.ok(!back.at(-1).slide); assert.equal(jumps(back), 0, 'bangun dari cangkung bukan lompat');
    assert.ok(run(0.5, () => ({ duck: 0.6 })).at(-1).slide, 'tunduk badan pun dikira');
  });
}
test('lari setempat memberi rentak tanpa lompat atau tukar lorong palsu', () => {
  const { run } = rig({ noise: 0.04 }); run(2.5, still);
  const r = run(10, jog);
  assert.ok(r.at(-1).cadence > 2, `rentak ${r.at(-1).cadence}`);
  assert.equal(jumps(r), 0);
  assert.ok(r.every((o) => o.lane === 0 && !o.slide));
  assert.ok(run(2, still).at(-1).cadence < 0.9);
});
test('laju ikut rentak kaki: pecut > lari > jalan > diam', () => {
  const at = (hz) => { const { run } = rig({ noise: 0.03 }); run(2.5, still); return run(4, (t) => ({ knee: 0.3 * Math.sin(t * 2 * Math.PI * hz) })).at(-1); };
  const [walk, jogg, sprint] = [0.6, 1.5, 2.1].map(at);
  assert.ok(Math.abs(walk.cadence - 1.2) < 0.35, `jalan ${walk.cadence}`); assert.ok(Math.abs(jogg.cadence - 3) < 0.4, `lari ${jogg.cadence}`); assert.ok(Math.abs(sprint.cadence - 4.2) < 0.6, `pecut ${sprint.cadence}`);
  assert.deepEqual([walk.label, jogg.label, sprint.label], ['Jalan', 'Lari', 'Pecut!']);
  const { run } = rig(); run(2.5, still); run(3, jog); assert.ok(run(1.2, still).at(-1).effort < 0.3, 'berhenti dalam ~1 saat');
});
test('hanyutan perlahan ke arah kamera tidak dikira gerakan', () => {
  const { run } = rig(); run(2.5, still); let t0;
  const r = run(15, (t) => { t0 ??= t; return { ...jog(t), hip: 0.55 + 0.05 * ((t - t0) / 15) }; });
  assert.equal(jumps(r), 0); assert.ok(r.every((o) => !o.slide));
});
test('angkat tangan: isyarat mula, bukan lompat', () => {
  const { run } = rig(); run(2.5, still);
  const r = run(1.3, () => ({ hands: true }));
  assert.equal(r.at(-1).hands, 1); assert.equal(jumps(r), 0);
});
test('hilang dari kamera dilaporkan selepas sesaat', () => {
  const { run } = rig(); run(2.5, still);
  assert.ok(run(0.5, null).at(-1).visible); assert.ok(!run(1, null).at(-1).visible);
});
test('kalibrasi menolak pemain yang bergerak atau terlalu dekat', () => {
  assert.ok(!rig().run(3, (t) => ({ dx: Math.sin(t * 3) })).at(-1).calibrated);
  assert.match(rig({ T: 0.45, hip: 0.75 }).run(1, still).at(-1).hint, /Undur/);
});

test('laju sentiasa munasabah bila lari, tunduk dan lompat bercampur lama', () => {
  const { run } = rig({ T: 0.18, noise: 0.05 });
  run(2.5, still);
  const all = run(240, (t) => { const m = t % 4; return { ...jog(t), dy: m > 2.6 && m < 3.4 ? -0.5 : m > 1 && m < 1.4 ? 0.5 : 0, knee: 0.3 * Math.sin(t * 2 * Math.PI * 2.2) }; });
  assert.ok(all.some((o) => o.slide) && all.some((o) => o.jump));
  const e = all.map((o) => o.effort);
  assert.ok(e.every((x) => x >= 0 && x <= 1.4), `usaha antara ${Math.min(...e)} dan ${Math.max(...e)}`);
});

test('langkah rendah, badan senget dan pengesan perlahan tetap dikira', () => {
  for (const [fps, sps, amp, bias] of [[20, 3, 0.08, 0], [20, 3, 0.12, 0.09], [12, 4, 0.12, 0.04]]) {
    const g = new Gestures(); let t = 0; const c = [];
    while (t < 14) { t += 1 / fps; const o = g.feed(body({ T: 0.2, noise: 0.03, knee: bias + (t > 3 ? amp * Math.sin(t * Math.PI * sps) : 0) }), t); if (t > 6) c.push(o.cadence); }
    const avg = c.reduce((a, b) => a + b) / c.length; assert.ok(Math.abs(avg - sps) < 0.5, `${sps}/s dikira ${avg}`);
  }
});
test('berdiri diam tidak dikira berlari walaupun titik badan bergetar', () => {
  const { run } = rig({ noise: 0.05 }); run(2.5, still); const r = run(30, still); assert.ok(r.reduce((a, o) => a + o.effort, 0) / r.length < 0.12);
});
