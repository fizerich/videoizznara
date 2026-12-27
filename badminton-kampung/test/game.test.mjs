import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, launch, trace, W, L, NET, LEVELS } from '../src/game.js';

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

test('semua pukulan lepas jaring dan mendarat di sasaran', () => {
  for (const kind of ['lob', 'clear', 'drive', 'drop', 'smash', 'serve']) for (const y of kind === 'smash' ? [2, 2.4, 2.7] : [0.3, 1, 2, 2.6]) for (const z of [1.2, 3.5, 6]) for (const x of [-2.4, 0, 2.4]) {
    const to = { x: -x, z: kind === 'drop' ? -1.6 : -4.5 }, p = { x, y, z }, path = trace(p, launch(p, to, kind, kind === 'smash' ? 20 : 30)), e = path.at(-1), i = path.findIndex((k) => k.z < 0);
    assert.ok(path[i].y > NET, `${kind} y=${y} z=${z}: jaring ${path[i].y}`);
    assert.ok(Math.hypot(e.x - to.x, e.z - to.z) < 0.4, `${kind} y=${y} z=${z} x=${x}: mendarat ${e.x.toFixed(2)},${e.z.toFixed(2)}`);
  }
});

// Pemain contoh: bergerak ke penanda, kadang tersilap jarak dan masa
function play(level, skill, seed) {
  const r = seeded(seed), m = new Match({ level, target: 11, rnd: r }); let t = 0, err = 0, delay = 0, plan = null, rallies = [];
  while (m.phase !== 'over' && t < 3600) {
    const me = m.p[0]; let mx = 0;
    if (m.phase === 'serve' && m.server === 0 && m.pt > 1) m.swing('hit', 0);
    if (me.plan !== plan) { plan = me.plan; err = (r() - 0.5) * 2 * skill.x; delay = skill.react + (r() - 0.5) * skill.time; }
    if (plan && m.ball.live && m.ball.by === 1) {
      const el = m.ball.t / m.rate; if (el > skill.react) { const d = plan.x + err - me.x; mx = Math.abs(d) < 0.12 ? 0 : Math.sign(d); }
      if (el > plan.t / m.rate - 0.12 + (delay - skill.react)) m.swing('hit', r() < 0.5 ? 0 : r() < 0.5 ? -1 : 1);
    }
    m.step(1 / 60, { mx }); t += 1 / 60;
    for (const e of m.ev.splice(0)) if (e.type === 'point') rallies.push(e.rally);
  }
  return { win: m.score[0] > m.score[1], score: m.score, t, rally: rallies.reduce((a, b) => a + b, 0) / rallies.length };
}
const KID = { react: 0.55, x: 1.7, time: 0.7 }, GOOD = { react: 0.3, x: 0.9, time: 0.3 };
const table = (level, sk) => { const n = 16, g = [...Array(n)].map((_, i) => play(level, sk, 1234 + i * 77)); return { win: g.filter((x) => x.win).length / n, t: g.reduce((a, x) => a + x.t, 0) / n, rally: g.reduce((a, x) => a + x.rally, 0) / n, mata: g.reduce((a, x) => a + x.score[0], 0) / n + '-' + g.reduce((a, x) => a + x.score[1], 0) / n }; };

test('tahap: makin susah, dan perlawanan sentiasa tamat', () => {
  const k = Object.keys(LEVELS).map((l) => [l, table(l, KID), table(l, GOOD)]);
  for (const [l, a, b] of k) console.log(l, 'budak', JSON.stringify(a), 'pandai', JSON.stringify(b));
  assert.ok(k[0][1].win > 0.5, 'mudah patut boleh dimenangi oleh budak'); assert.ok(k[2][1].win < 0.4, 'susah patut mencabar');
  assert.ok(k[2][2].win > 0.1, 'susah masih boleh dimenangi');
  for (const [, a] of k) assert.ok(a.t < 900 && a.rally > 2);
});

test('mata: beza dua, ada had', () => {
  const m = new Match({ target: 5, rnd: seeded(5) }); const pt = (w) => { m.ball.by = w; m.ball.netted = false; m.ball.p = { x: 0, y: 0, z: m.p[1 - w].s * 3 }; m.land(); };
  for (let i = 0; i < 4; i++) { pt(0); pt(1); } pt(0); assert.equal(m.over, false); pt(0); assert.equal(m.over, true); assert.deepEqual(m.score, [6, 4]);
  const out = new Match({ rnd: seeded(5) }); out.ball.by = 0; out.ball.p = { x: W + 1, y: 0, z: -L + 1 }; out.land(); assert.deepEqual(out.score, [0, 1]);
});
