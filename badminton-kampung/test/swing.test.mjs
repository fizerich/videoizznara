import test from 'node:test';
import assert from 'node:assert/strict';
import { Swing } from '../src/swing.js';

// Badan tiruan: x tengah, pergelangan kanan/kiri relatif kepada bahu dalam panjang badan
const T = 0.22;
function body(cx = 0.5, wr = [0.5, 0.9], wl = [-0.5, 0.9]) {
  const lm = [...Array(33)].map(() => ({ x: cx, y: 0.5, visibility: 1 })), set = (i, x, y) => { lm[i] = { x: cx - x * T * 0.75, y: 0.3 + y * T, visibility: 1 }; }; // cermin; aspect 4:3
  set(0, 0, -0.5); set(11, -0.35, 0); set(12, 0.35, 0); set(23, -0.2, 1); set(24, 0.2, 1); set(15, ...wl); set(16, ...wr); return lm;
}
const ready = () => { const g = new Swing(); let t = 0, o; while (!(o = g.feed(body(), t)).calibrated && t < 5) t += 0.045; assert.ok(o.calibrated); return [g, t]; };

test('berdiri diam dan melangkah tidak dikira hayunan', () => {
  let [g, t] = ready(), n = 0, o; for (let i = 0; i < 80; i++) { t += 0.045; o = g.feed(body(0.5 + Math.sin(i / 9) * 0.15), t); if (o.swing) n++; }
  assert.equal(n, 0);
});
test('langkah kanan pemain = x positif', () => { const [g, t0] = ready(); let t = t0, o; for (let i = 0; i < 20; i++) o = g.feed(body(0.35), t += 0.045); assert.ok(o.x > 1, String(o.x)); });
test('hayunan atas ke bawah = pukul sekali sahaja, bawah ke atas = lob', () => {
  let [g, t] = ready(); const run = (from, to) => { const got = []; for (let i = 0; i < 8; i++) { const o = g.feed(body(0.5, from), t += 0.045); if (o.swing) got.push('x'); } g.swungAt = -9; got.length = 0; for (let i = 1; i <= 12; i++) { const k = Math.min(1, i / 4); const o = g.feed(body(0.5, [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]), t += 0.045); if (o.swing) got.push(o.swing.kind); } return got; };
  assert.deepEqual(run([0.5, -1.1], [0.1, 0.6]), ['hit']); assert.deepEqual(run([0.5, 1.1], [0.3, -0.7]), ['lob']);
});
test('tiada orang: beri arahan', () => { assert.match(new Swing().feed(null, 0).hint, /Berdiri/); });

test('avatar meniru lengan: kanan ke atas, kiri ke sisi, lompat dan cangkung', () => {
  const [g, t0] = ready(), lm = body(0.5, [0.35, -1.2], [-1.4, 0]); lm[14] = { x: lm[12].x, y: lm[12].y - 0.12, visibility: 1 }; lm[13] = { x: lm[11].x + 0.08, y: lm[11].y, visibility: 1 };
  let p = g.feed(lm, t0 + 0.05).pose; assert.ok(p.arms[1][0][1] > 0.95, 'lengan kanan naik'); assert.ok(p.arms[0][0][0] < -0.95, 'lengan kiri ke kiri'); assert.ok(Math.abs(p.lean) < 0.02);
  const sh = (d) => body().map((q) => ({ ...q, y: q.y + d })); p = g.feed(sh(-0.08), t0 + 0.1).pose; assert.ok(p.jump > 0.2 && !p.crouch); p = g.feed(sh(0.09), t0 + 0.15).pose; assert.ok(p.crouch > 0.3 && !p.jump);
});
