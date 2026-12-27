import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../src/game.js';

test('dua peranti dengan kelewatan: skor sentiasa sama dan tamat serentak', () => {
  for (const lag of [1, 6, 14]) { // bingkai 1/60 s sehala
    const q = [[], []]; let now = 0; const mk = (i) => new Match({ target: 5, net: { rate: 0.88, assist: 0.35, server: i, send: (d) => q[1 - i].push([now + lag, JSON.parse(JSON.stringify(d))]) } }), g = [mk(0), mk(1)];
    for (; now < 60 * 900 && !g.every((m) => m.phase === 'over'); now++) g.forEach((m, i) => {
      while (q[i].length && q[i][0][0] <= now) { const d = q[i].shift()[1]; if (d.k === 'h') m.remoteHit(d); if (d.k === 't') m.remotePoint(d); if (d.k === 'x') m.remoteMove(d); }
      const me = m.p[0], pl = m.ball.live && m.ball.by === 1 ? me.plan : null; if (m.phase === 'serve' && m.server === 0 && m.pt > 0.6) m.swing('hit', 0);
      if (pl && m.ball.t > pl.t - 0.1 && Math.random() > 0.93) m.swing(['hit', 'lob', 'drop'][now % 3], 0); const d = pl ? pl.x - me.x : 0;
      m.step(1 / 60, { mx: Math.abs(d) < 0.3 ? 0 : Math.sign(d) }); if (now % 3 === 0) m.net.send({ k: 'x', x: me.x, z: me.z });
    });
    assert.equal(g[0].phase, 'over', `lag ${lag}`); assert.equal(g[1].phase, 'over'); assert.deepEqual(g[0].score, [...g[1].score].reverse()); assert.ok(Math.max(...g[0].score) >= 5);
  }
});
test('mesej rosak diabaikan', () => { const m = new Match({ net: { rate: 1, assist: 0, server: 1, send() {} } }); m.remoteHit({ p: { x: 'a' }, v: null, s: 'smash' }); m.remotePoint({ a: ['x', 1] }); m.remoteMove({ x: NaN, z: 1 }); assert.equal(m.phase, 'serve'); assert.deepEqual(m.score, [0, 0]); });
