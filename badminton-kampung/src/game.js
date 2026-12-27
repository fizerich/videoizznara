// Peraturan, fizik bulu tangkis dan otak lawan. Tiada DOM dan tiada three.js, supaya boleh diuji dengan Node.
// Paksi: x kiri/kanan, y atas, z panjang gelanggang. Pemain di z > 0, lawan di z < 0.
export const W = 3, L = 6, NET = 1.55;
export const G = 8, K = 0.1;               // graviti dan seretan udara (bulu tangkis cepat hilang laju)
export const REACH = 1.35, HOME = 3.9;

/** Tahap lawan. rate = kelajuan bulu tangkis, assist = bantuan bergerak untuk pemain */
export const LEVELS = {
  mudah: { speed: 3.6, react: 0.34, miss: 0.085, smash: 0.15, clever: 0.2, out: 0.05, cap: 12, rate: 0.74, assist: 0.5 },
  biasa: { speed: 4.6, react: 0.24, miss: 0.05, smash: 0.4, clever: 0.55, out: 0.03, cap: 15, rate: 0.86, assist: 0.15 },
  susah: { speed: 5.6, react: 0.15, miss: 0.02, smash: 0.8, clever: 0.9, out: 0.015, cap: 19, rate: 0.98, assist: 0 },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const H = 1 / 120;
function fly(p, v, dt) { // satu langkah fizik
  const s = Math.hypot(v.x, v.y, v.z) * K; v.x -= v.x * s * dt; v.y -= (G + v.y * s) * dt; v.z -= v.z * s * dt;
  p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
}
/** Lintasan penuh sehingga tanah: [{t,x,y,z,vy}] */
export function trace(p0, v0) {
  const p = { ...p0 }, v = { ...v0 }, out = []; let t = 0;
  while (p.y > 0 && t < 6) { fly(p, v, H); t += H; out.push({ t, x: p.x, y: p.y, z: p.z, vy: v.y }); }
  return out;
}
// Jarak mendatar dan tinggi ketika melintas jaring, untuk sudut dan laju tertentu
function range(y0, ang, sp, netD) {
  const p = { x: 0, y: y0, z: 0 }, v = { x: Math.cos(ang) * sp, y: Math.sin(ang) * sp, z: 0 }; let net = 99, t = 0;
  while (p.y > 0 && t < 6) { const a = p.x; fly(p, v, H); t += H; if (a < netD && p.x >= netD) net = p.y; }
  return { d: p.x, net: p.x < netD ? -1 : net };
}
const ANGLE = { lob: 53, clear: 38, drive: 8, drop: 14, smash: -32, serve: 50 };
/** Kira laju awal supaya bulu tangkis mendarat di sasaran dan melepasi jaring */
export function launch(p, to, kind, cap = 30) {
  const dx = to.x - p.x, dz = to.z - p.z, D = Math.hypot(dx, dz) || 1, netD = D * Math.abs(p.z / (dz || 1)), gap = kind === 'smash' ? 0.12 : kind === 'drop' ? 0.18 : 0.4;
  for (let a = ANGLE[kind]; a <= 74; a += 2) {
    const ang = a * Math.PI / 180; let lo = 1, hi = cap; if (range(p.y, ang, hi, netD).d < D) continue;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (range(p.y, ang, m, netD).d < D) lo = m; else hi = m; }
    if (range(p.y, ang, hi, netD).net < NET + gap) continue;
    return { x: dx / D * Math.cos(ang) * hi, y: Math.sin(ang) * hi, z: dz / D * Math.cos(ang) * hi };
  }
  return cap < 90 ? launch(p, to, kind === 'smash' ? 'drive' : kind, 90) : { x: dx, y: 6, z: dz };
}

export class Match {
  /** opt.net = lawan ialah peranti lain: {rate, assist, server, send(mesej)}. Penerima pukulan sentiasa menentukan
   *  sama ada bulu tangkis dipukul atau jatuh, jadi kelewatan rangkaian tidak mengganggu masa pukulan sendiri.
   *  opt: {level, target, body, auto, rnd}. auto = pemain dikawal komputer (demo menu & ujian) */
  constructor(opt = {}) {
    this.opt = opt; this.lv = LEVELS[opt.level] || LEVELS.biasa; this.target = opt.target || 11; this.rnd = opt.rnd || Math.random;
    this.rate = this.lv.rate * (opt.body ? 0.85 : 1);
    const n = this.net = opt.net || null; if (n) { this.lv = { ...LEVELS.biasa, assist: n.assist }; this.rate = n.rate; }
    this.p = [this.side(1), this.side(-1)]; this.score = [0, 0]; this.server = n ? n.server : 0; this.ev = []; this.rally = 0; this.best = 0; this.smashes = 0; this.over = false;
    this.ball = { p: { x: 0, y: 1, z: 0 }, v: { x: 0, y: 0, z: 0 }, live: false, by: 0, t: 0 }; this.newRally();
  }
  side(s) { return { s, x: 0, z: s * HOME, vx: 0, vz: 0, sw: null, cool: 0, plan: null, wait: 0, tx: null }; }
  emit(type, o = {}) { this.ev.push({ type, ...o }); }
  newRally() { this.phase = 'serve'; this.pt = 0; this.rally = 0; this.ball.live = false; for (const q of this.p) { q.plan = null; q.sw = null; q.cool = 0; } this.emit('serve', { who: this.server }); }

  /** Pemain menghayun. kind: 'hit' | 'lob' | 'drop', aim: -1..1 */
  swing(kind = 'hit', aim = 0) {
    const q = this.p[0];
    if (this.phase === 'serve') { if (this.server === 0 && this.pt > 0.45) this.serve(aim); return; }
    if (q.cool > 0) return; q.sw = { t: 0, kind, aim }; q.cool = 0.42; this.emit('swing', { who: 0, kind });
  }
  serve(aim = 0) {
    const q = this.p[this.server], b = this.ball; b.p = { x: q.x + q.s * 0.35, y: 1.1, z: q.z - q.s * 0.45 };
    this.emit('swing', { who: this.server, kind: 'serve' }); this.phase = 'rally';
    this.fire(this.server, { x: clamp(aim * 2 + (this.rnd() - 0.5) * 2, -2.3, 2.3), z: -q.s * (3.9 + this.rnd() * 1.1) }, 'serve');
  }
  fire(who, to, kind, cap) {
    this.put(who, launch(this.ball.p, to, kind, cap), kind);
  }
  put(who, v, kind) {
    const b = this.ball; b.v = v; b.live = true; b.by = who; b.t = 0; b.kind = kind; b.netted = false; this.rally++; this.best = Math.max(this.best, this.rally);
    b.path = trace(b.p, b.v); b.end = b.path.at(-1); b.wait = false; if (this.net && who === 0) this.net.send({ k: 'h', p: b.p, v: b.v, s: kind, n: this.rally }); const o = this.p[1 - who]; o.plan = this.planFor(o); o.wait = who ? 0 : this.lv.react * (0.8 + this.rnd() * 0.4); this.p[who].plan = null;
    if (!this.net && (who === 0 || this.opt.auto)) this.decide(o, kind, Math.hypot(b.v.x, b.v.y, b.v.z));
    this.emit('hit', { who, kind, y: b.p.y, x: b.p.x, z: b.p.z, speed: Math.hypot(b.v.x, b.v.y, b.v.z) });
  }
  // ---- Mesej daripada peranti lawan. Gelanggang dicerminkan: x dan z bertukar tanda ----
  remoteHit(d) {
    const f = (o, m) => o && ['x', 'y', 'z'].every((k) => Number.isFinite(o[k]) && Math.abs(o[k]) <= m); if (this.over || !f(d.p, 12) || !f(d.v, 90) || !(d.s in ANGLE)) return;
    if (this.phase === 'point') this.newRally(); this.phase = 'rally'; this.ball.p = { x: -d.p.x, y: Math.max(0.1, d.p.y), z: -d.p.z }; this.rally = Math.max(0, (d.n | 0) - 1); this.put(1, { x: -d.v.x, y: d.v.y, z: -d.v.z }, d.s);
  }
  remotePoint(d) {
    if (this.phase === 'point' || !Array.isArray(d.a) || !d.a.every((n) => Number.isInteger(n) && n >= 0 && n < 99)) return; const b = this.ball; b.live = false; b.wait = false; b.p = { x: -clamp(+d.x || 0, -12, 12), y: 0.06, z: -clamp(+d.z || 0, -12, 12) };
    this.settle(d.w === 0 ? 1 : 0, ['jaring', 'keluar'].includes(d.y) ? d.y : 'masuk', [d.a[1], d.a[0]]);
  }
  remoteMove(d) { if (Number.isFinite(d.x) && Number.isFinite(d.z)) this.far = { x: clamp(-d.x, -W - 1, W + 1), z: clamp(-d.z, -L - 1.5, -0.8) }; }
  // Titik paling awal di mana pemain sempat sampai dan bulu tangkis pada tinggi yang selesa
  planFor(q) {
    const s = q.s, b = this.ball, who = s > 0 ? 0 : 1, sp = who && !this.opt.auto ? this.lv.speed : 4.4, lag = who ? this.lv.react : 0.12; let best = null;
    for (const k of b.path) {
      if (k.z * s < 0.7 || k.y > 2.3 || k.y < 0.25 || Math.abs(k.z) > L + 1.2) continue;
      const need = Math.max(0, (who ? Math.hypot(k.x - q.x, k.z - q.z) - 0.7 : Math.abs(k.z - q.z) - 0.5)) / sp + lag * 0.7;
      if (need <= k.t / this.rate) return { t: k.t, x: k.x, y: k.y, z: k.z, ok: true };
      const d = need - k.t / this.rate; if (!best || d < best.d) best = { d, t: k.t, x: k.x, y: k.y, z: k.z, ok: false };
    }
    return best;
  }
  // Lawan (atau pemain automatik) menentukan sama ada pukulan ini akan jadi
  decide(o, kind, speed) {
    const out = Math.abs(this.ball.end.x) > W + 0.15 || Math.abs(this.ball.end.z) > L + 0.15, hard = kind === 'smash' ? clamp((speed - 9) / 30, 0, 0.3) * (1.3 - this.lv.clever) : kind === 'drop' ? 0.05 : 0;
    o.leave = out && this.rnd() < 0.35 + this.lv.clever * 0.6; o.fail = this.rnd() < this.lv.miss + hard;
  }

  /** input: {mx: -1..1 kekunci, tx: sasaran x atau null} */
  step(dt, input = {}) {
    this.pt += dt; const [me, foe] = this.p, b = this.ball;
    for (const q of this.p) { q.cool = Math.max(0, q.cool - dt); q.px = q.x; q.pz = q.z; }
    if (this.phase === 'serve') {
      const q = this.p[this.server], o = this.p[1 - this.server];
      for (const c of [q, o]) if (c === me && !this.opt.auto) this.steer(me, input, dt); else if (this.net) this.drift(foe, dt); else this.go(c, 0, c.s * (c === q ? 4.2 : HOME), 4, dt); if (!this.net && (this.server === 1 || this.opt.auto)) { if (this.pt > 1.3) this.serve(); }
      b.p = { x: q.x + q.s * -0.42, y: 0.98, z: q.z - q.s * 0.5 };
    } else {
      if (this.opt.auto) this.think(me, 0, dt); else this.steer(me, input, dt);
      if (this.net) this.drift(foe, dt); else this.think(foe, 1, dt);
      if (b.live) this.advance(dt * this.rate);
      if (this.phase === 'point' && this.pt > 1.7) { if (this.over) this.phase = 'over'; else this.newRally(); }
    }
    for (const q of this.p) { q.vx = (q.x - q.px) / dt; q.vz = (q.z - q.pz) / dt; }
  }
  drift(q, dt) { const f = this.far; if (f) { const k = 1 - Math.exp(-dt * 14); q.x += (f.x - q.x) * k; q.z += (f.z - q.z) * k; } }
  go(q, x, z, sp, dt) { const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); if (d < 0.02) return; const k = Math.min(1, sp * dt / d, dt * 9); q.x += dx * k; q.z += dz * k; }
  steer(q, { mx = 0, tx = null }, dt) {
    const LIM = W + 0.35, pl = this.ball.live && this.ball.by === 1 ? q.plan : null;
    const body = this.opt.body, k = body ? 24 : 14, max = body ? 14 : 7.5;
    if (tx !== null) { const d = clamp(tx, -LIM, LIM) - q.x; q.x += clamp(d * Math.min(1, dt * k), -max * dt, max * dt); } else q.x += mx * 5.6 * dt;
    if (pl && !mx && tx === null && this.lv.assist) { const d = pl.x - q.x; q.x += Math.sign(d) * Math.min(Math.abs(d), 3 * this.lv.assist * dt); }
    q.x = clamp(q.x, -LIM, LIM);
    let z = pl ? clamp(pl.z + 0.15, 1.1, L + 0.8) : HOME; if (body) { const e = z - HOME; z = HOME + Math.sign(e) * Math.max(0, Math.abs(e) - 0.9); } // mod badan: avatar tidak berlari sendiri kecuali bola jauh
    const d = z - q.z; q.z += clamp(d * Math.min(1, dt * 9), -4.6 * dt, 4.6 * dt); // depan/belakang automatik
    if (q.sw) {
      q.sw.t += dt; const b = this.ball, w = this.opt.body ? 0.42 : 0.3;
      if (b.live && b.by === 1 && this.near(q)) this.strike(q); else if (q.sw.t > w) q.sw = null;
    }
  }
  near(q, m = 0) { const p = this.ball.p, b = this.opt.body && q.s > 0; return Math.abs(p.x - q.x) < REACH + m + (b ? 0.2 : 0) && Math.abs(p.z - q.z) < 1.15 + m + (b ? 0.6 : 0) && p.y > 0.12 && p.y < 2.75; }
  strike(q) { // pemain kena bulu tangkis
    const { kind, aim } = q.sw, b = this.ball, y = b.p.y, foe = this.p[1]; q.sw = null; q.cool = 0.25;
    const good = clamp(1.15 - Math.abs(b.p.x - q.x) / REACH, 0.3, 1), x = clamp(Math.abs(aim) > 0.15 ? aim * 2.45 : -foe.x * 0.45 + (this.rnd() - 0.5) * 1.8, -2.6, 2.6);
    if (kind === 'lob') this.fire(0, { x, z: -(4.6 + good * 0.9) }, 'lob');
    else if (kind === 'drop') this.fire(0, { x, z: -(1.5 + (1 - good) * 1.4) }, 'drop');
    else if (y > 1.95) { this.smashes++; this.fire(0, { x, z: -(3.6 + this.rnd() * 1.6) }, 'smash', 10.5 + good * 3.5 + (y - 1.95) * 6); }
    else if (y > 1.1) this.fire(0, { x, z: -(4 + good * 1.4) }, 'drive', 18);
    else this.fire(0, { x, z: -(3.4 + good * 1.8) }, 'clear');
  }
  think(q, who, dt) {
    const b = this.ball, lv = this.lv, s = q.s, coming = b.live && b.by !== who && this.phase === 'rally', pl = q.plan;
    if (!coming || !pl || q.leave) { this.go(q, 0, s * HOME, lv.speed * 0.75, dt); return; }
    if ((q.wait -= dt) > 0) return;
    this.go(q, clamp(pl.x - s * 0.3, -W - 0.5, W + 0.5), clamp(pl.z + s * 0.15, -L - 0.9, L + 0.9), lv.speed, dt);
    if (!q.sw && b.t > pl.t - 0.13 * this.rate) { q.sw = { t: 0 }; this.emit('swing', { who, kind: pl.y > 1.4 ? 'hit' : 'lob' }); }
    if (b.t < pl.t || q.done === b.path) return;
    q.done = b.path; q.sw = null; if (q.fail || !this.near(q, -0.15)) return;
    const o = this.p[1 - who], y = b.p.y, r = this.rnd(), side = this.rnd() < lv.clever ? (o.x > 0.1 ? -1 : o.x < -0.1 ? 1 : r < 0.5 ? -1 : 1) : r < 0.5 ? -1 : 1;
    const wide = this.rnd() < lv.out, x = wide ? side * (W + 0.5) : side * (0.5 + this.rnd() * (0.6 + lv.clever * 1.4)), deep = (d) => -s * d;
    if (y > 1.8 && this.rnd() < lv.smash) this.fire(who, { x, z: deep(3.4 + this.rnd() * 1.8) }, 'smash', lv.cap);
    else if (this.rnd() < 0.12 + lv.clever * 0.2) this.fire(who, { x, z: deep(1.7 + this.rnd() * 0.8) }, 'drop');
    else if (y > 1.2 && this.rnd() < lv.clever * 0.5) this.fire(who, { x, z: deep(4.2 + this.rnd()) }, 'drive', 17);
    else this.fire(who, { x, z: deep(3.2 + this.rnd() * (1.4 + lv.clever * 0.8)) }, this.rnd() < 0.5 ? 'lob' : 'clear');
  }
  advance(dt) {
    const b = this.ball; let left = dt;
    while (left > 1e-6 && b.live) {
      const h = Math.min(left, H), z = b.p.z; left -= h; b.t += h; fly(b.p, b.v, h);
      if (!b.netted && z * b.p.z <= 0 && z !== 0 && b.p.y < NET && Math.abs(b.p.x) < W + 0.25) { b.netted = true; b.p.z = Math.sign(z) * 0.08; b.v = { x: b.v.x * 0.1, y: Math.min(0, b.v.y * 0.1), z: Math.sign(z) * 0.5 }; this.emit('net'); }
      if (b.p.y <= 0.06) { b.p.y = 0.06; b.live = false; this.land(); }
    }
  }
  land() {
    if (this.net && this.ball.by === 0) { this.ball.wait = true; return; } // lawan yang menentukan
    const b = this.ball, inn = Math.abs(b.p.x) <= W + 0.08 && Math.abs(b.p.z) <= L + 0.08, far = Math.sign(b.p.z) !== this.p[b.by].s;
    const win = !b.netted && inn && far ? b.by : 1 - b.by, why = b.netted ? 'jaring' : !inn ? 'keluar' : 'masuk';
    const sc = [...this.score]; sc[win]++; if (this.net) this.net.send({ k: 't', w: win, y: why, a: sc, x: b.p.x, z: b.p.z }); this.settle(win, why, sc);
  }
  settle(win, why, sc) {
    const b = this.ball; this.score = sc; this.server = win; this.phase = 'point'; this.pt = 0; const [a, c] = this.score, T = this.target, top = Math.max(a, c);
    this.over = (top >= T && Math.abs(a - c) >= 2) || top >= T + 4; // beza dua mata, had empat mata tambahan
    this.emit('point', { who: win, why, x: b.p.x, z: b.p.z, by: b.by, kind: b.kind, rally: this.rally, over: this.over });
  }
}
