// Tukar titik badan (MediaPipe Pose) kepada kawalan badminton: langkah ke tepi + hayunan tangan.
// Semua jarak dibahagi panjang badan (bahu ke pinggul), jadi sama untuk kanak-kanak dan dewasa.
export const TUNE = {
  gain: 1.8,        // langkah sejauh satu panjang badan = berapa unit di gelanggang
  swing: 4.2,       // laju pergelangan tangan (panjang badan sesaat) untuk dikira hayunan
  rearm: 2.2,       // tangan mesti perlahan semula sebelum hayunan seterusnya
  cooldown: 0.38,
  calibTime: 1.4,
  lostAfter: 1.0,
};
const mid = (a, b) => (a + b) / 2, vis = (p) => p.visibility ?? 1;
const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

export class Swing {
  constructor() { this.reset(); }
  reset() { this.base = null; this.samples = []; this.lastSeen = null; this.lastT = null; this.x = 0; this.w = [null, null]; this.armed = [true, true]; this.swungAt = -9; this.up = null; this.power = 0; }
  /** Pulangkan {visible, calibrated, progress, hint, x, swing: null | {kind, aim}, hands, power} */
  feed(lm, t, aspect = 4 / 3) {
    const out = { visible: false, calibrated: !!this.base, progress: 0, hint: '', x: this.x, swing: null, hands: 0, power: 0 };
    if (!lm || ![11, 12, 23, 24].every((i) => vis(lm[i]) > 0.5)) {
      out.visible = this.lastSeen !== null && t - this.lastSeen <= TUNE.lostAfter; this.w = [null, null]; this.up = null; if (!this.base) this.samples = [];
      out.hint = lm && vis(lm[11]) > 0.5 && vis(lm[12]) > 0.5 ? 'Undur sikit, biar nampak badan' : 'Berdiri di depan kamera'; return out;
    }
    const dt = this.lastT === null ? 0.033 : Math.min(0.25, Math.max(0.001, t - this.lastT)); this.lastT = this.lastSeen = t; out.visible = true;
    // Imej kamera tidak dicermin: kanan pemain = x kecil. Terbalikkan.
    const cx = (1 - (lm[11].x + lm[12].x + lm[23].x + lm[24].x) / 4) * aspect, sh = mid(lm[11].y, lm[12].y), hip = mid(lm[23].y, lm[24].y);
    if (lm[15].y < lm[0].y && lm[16].y < lm[0].y && vis(lm[15]) > 0.4 && vis(lm[16]) > 0.4) { this.up ??= t; out.hands = Math.min(1, t - this.up); } else this.up = null;
    if (!this.base) return this.calibrate(cx, sh, hip, t, aspect, out);
    const T = this.base.torso; this.x += ((cx - this.base.x) / T * TUNE.gain - this.x) * (1 - Math.exp(-dt / 0.03)); out.x = this.x; out.pose = this.pose(lm, aspect, sh, hip, T);
    let top = 0;
    for (const i of [0, 1]) { // kedua-dua tangan dikira: kidal pun boleh
      const p = lm[15 + i]; if (vis(p) < 0.25) { this.w[i] = null; continue; }
      const q = { x: ((1 - p.x) * aspect - cx) / T, y: (p.y - sh) / T, t }, o = this.w[i]; this.w[i] = q; if (!o) continue;
      const d = Math.max(0.012, q.t - o.t), vx = (q.x - o.x) / d, vy = (q.y - o.y) / d, sp = Math.hypot(vx, vy); top = Math.max(top, sp);
      if (sp < TUNE.rearm) this.armed[i] = true;
      if (sp > TUNE.swing && this.armed[i] && t - this.swungAt > TUNE.cooldown) {
        this.armed[i] = false; this.swungAt = t; out.swing = { hand: i, kind: vy < -Math.abs(vx) * 0.6 && o.y > 0.1 ? 'lob' : 'hit', aim: Math.max(-1, Math.min(1, vx / sp * 1.3)) };
      }
    }
    this.power += (Math.min(1.3, top / TUNE.swing) - this.power) * 0.5; out.power = this.power; return out;
  }
  /** Rupa badan sebenar untuk avatar. Arah dalam rangka pemain: x kanan, y atas, z- ke depan. i: 0 kiri, 1 kanan */
  pose(lm, aspect, sh, hip, T) {
    const dir = (a, b) => { const x = (lm[a].x - lm[b].x) * aspect, y = lm[a].y - lm[b].y, z = Math.max(-T, Math.min(T, ((lm[b].z || 0) - (lm[a].z || 0)) * aspect)) * 0.6, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
    const arms = [0, 1].map((i) => (vis(lm[13 + i]) > 0.3 && vis(lm[15 + i]) > 0.25 ? [dir(11 + i, 13 + i), dir(13 + i, 15 + i)] : null)), b = this.base;
    const lean = Math.atan2((mid(lm[23].x, lm[24].x) - mid(lm[11].x, lm[12].x)) * aspect, hip - sh), rh = (b.hip - hip) / T, rs = (b.sh - sh) / T;
    const still = Math.abs(rh) < 0.12 && Math.abs(rs) < 0.15; if (still) { b.hip += (hip - b.hip) * 0.01; b.sh += (sh - b.sh) * 0.01; }
    return { arms, lean, jump: Math.max(0, Math.min(1, (Math.min(rh, rs) - 0.12) * 1.6)), crouch: Math.max(0, Math.min(1, (-Math.max(rh, rs) - 0.12) * 1.8)) };
  }
  calibrate(x, sh, hip, t, aspect, out) {
    const torso = hip - sh; let hint = '';
    if (torso < 0.09) hint = 'Dekat sikit dengan kamera'; else if (sh < 0.16 || torso > 0.42) hint = 'Undur sikit, beri ruang angkat tangan';
    else if (Math.abs(x / aspect - 0.5) > 0.17) hint = x / aspect < 0.5 ? 'Gerak ke kanan sikit' : 'Gerak ke kiri sikit';
    if (hint) { this.samples = []; out.hint = hint; return out; }
    const s = this.samples; s.push({ x, torso, t, sh, hip }); const xs = s.map((q) => q.x);
    if (Math.max(...xs) - Math.min(...xs) > torso * 0.4) { this.samples = s.slice(-1); out.hint = 'Berdiri diam sekejap'; return out; }
    out.progress = Math.min(1, (t - s[0].t) / TUNE.calibTime); out.hint = 'Bagus! Diam sekejap';
    if (out.progress >= 1 && s.length > 5) { this.base = { x: median(xs), sh: median(s.map((q) => q.sh)), hip: median(s.map((q) => q.hip)), torso: median(s.map((q) => q.torso)) }; out.calibrated = true; }
    return out;
  }
}
