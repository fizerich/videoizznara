// Tukar 33 titik badan (MediaPipe Pose) kepada gerakan permainan.
// Tiada DOM di sini supaya boleh diuji dengan Node.
// Semua jarak dibahagi dengan panjang badan (bahu -> pinggul), jadi ia sama
// untuk kanak-kanak dan orang dewasa.

export const TUNE = {
  laneEnter: 0.6,   // jauh langkah ke tepi untuk masuk lorong
  laneExit: 0.36,   // jarak untuk balik ke lorong tengah
  jump: 0.2,        // pinggul naik
  squat: 0.36,      // bahu turun
  squatHold: 0.09,  // saat, supaya lenturan sebelum lompat tidak dikira tunduk
  knee: 0.085,      // gerakan lutut (kiri lawan kanan) berpatah balik untuk satu langkah
  calibTime: 1.6,
  lostAfter: 1.0,
};

const mid = (a, b) => (a + b) / 2;
const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

export class Gestures {
  constructor() { this.reset(); }

  reset() {
    this.base = null;
    this.samples = [];
    this.lane = 0;
    this.airborne = false;
    this.lowSince = null;
    this.sliding = false;
    this.kneeSide = 0; this.ext = null;
    this.steps = []; this.cad = 0;
    this.handsSince = null;
    this.lastSeen = null;
    this.lastT = null;
    this.f = null;
  }

  /** lm: titik badan atau null, t: saat, aspect: lebar/tinggi video */
  feed(lm, t, aspect = 4 / 3) {
    const out = { visible: false, calibrated: !!this.base, progress: 0, hint: '', lane: this.lane, jump: false, slide: false, cadence: 0, effort: 0, hands: 0, label: '' };
    const seen = lm && [11, 12, 23, 24].every((i) => (lm[i].visibility ?? 1) > 0.5);
    if (!seen) {
      if (this.lastSeen !== null && t - this.lastSeen > TUNE.lostAfter) { this.sliding = false; this.steps = []; this.f = null; }
      out.visible = this.lastSeen !== null && t - this.lastSeen <= TUNE.lostAfter;
      out.slide = this.sliding;
      out.hint = lm && (lm[11].visibility ?? 1) > 0.5 && (lm[12].visibility ?? 1) > 0.5 ? 'Undur 2 hingga 3 meter, biar nampak seluruh badan' : 'Berdiri di depan kamera';
      this.handsSince = null;
      if (!this.base) this.samples = [];
      return out;
    }
    const dt = this.lastT === null ? 0.033 : Math.min(0.2, Math.max(0.001, t - this.lastT));
    this.lastT = t; this.lastSeen = t;
    out.visible = true;

    // Imej kamera tidak dicermin: kanan pemain = x kecil. Terbalikkan.
    const raw = {
      x: (1 - (lm[11].x + lm[12].x + lm[23].x + lm[24].x) / 4) * aspect,
      hip: mid(lm[23].y, lm[24].y),
      sh: mid(lm[11].y, lm[12].y),
      // buku lali membantu bila lutut diangkat rendah
      knee: lm[25].y - lm[26].y + ((lm[27].visibility ?? 1) > 0.6 && (lm[28].visibility ?? 1) > 0.6 ? (lm[27].y - lm[28].y) * 0.4 : 0),
    };
    // Penapis ringan: buang getaran tanpa menambah lengah yang ketara.
    const k = 1 - Math.exp(-dt / 0.035);
    if (!this.f) this.f = { ...raw };
    else for (const n in raw) this.f[n] += (raw[n] - this.f[n]) * k;
    const f = this.f;

    // Dua tangan di atas kepala = mula / main lagi
    const up = lm[15].y < lm[0].y && lm[16].y < lm[0].y && (lm[15].visibility ?? 1) > 0.4 && (lm[16].visibility ?? 1) > 0.4;
    if (up) { this.handsSince ??= t; out.hands = Math.min(1, (t - this.handsSince) / 1.0); } else this.handsSince = null;

    if (!this.base) return this.calibrate(lm, raw, t, aspect, out);

    const b = this.base, T = b.torso;
    const dx = (f.x - b.x) / T;
    const rise = (b.hip - f.hip) / T;
    const riseSh = (b.sh - f.sh) / T;

    // Lorong, dengan histeresis supaya tidak berkelip di sempadan
    if (this.lane === 0) { if (Math.abs(dx) > TUNE.laneEnter) this.lane = Math.sign(dx); }
    else if (this.lane * dx < TUNE.laneExit) this.lane = dx * -this.lane > TUNE.laneEnter ? -this.lane : 0;
    out.lane = this.lane;

    // Lompat: pinggul DAN bahu naik (angkat tangan sahaja tidak dikira)
    if (!this.airborne && rise > TUNE.jump && riseSh > TUNE.jump * 0.8) {
      this.airborne = true; this.airT = t; out.jump = true; this.sliding = false; this.lowSince = null;
    } else if (this.airborne && (rise < TUNE.jump * 0.4 || t - this.airT > 1.2)) {
      if (t - this.airT > 1.2) { b.hip = f.hip; b.sh = f.sh; } // pemain beralih tempat, bukan lompat
      this.airborne = false; this.landT = t;
    }

    // Tunduk atau cangkung: bahu turun dan kekal di bawah
    const settled = !this.airborne && t - (this.landT ?? -9) > 0.25;
    if (settled && riseSh < -TUNE.squat) {
      this.lowSince ??= t;
      if (t - this.lowSince >= TUNE.squatHold) this.sliding = true;
    } else if (riseSh > -TUNE.squat * 0.6) { this.lowSince = null; this.sliding = false; }
    out.slide = this.sliding;

    // Lari setempat: lutut naik turun bergilir
    // Kira setiap kali arah gerakan berpatah balik, bukan paras mutlak: langkah rendah
    // dan badan/kamera yang senget tetap dikira.
    const kd = f.knee / T, hold = this.airborne || this.sliding; // lutut semasa tunduk/lompat bukan langkah
    this.ext ??= kd;
    if (this.kneeSide >= 0 && kd > this.ext || this.kneeSide <= 0 && kd < this.ext) { if (this.kneeSide) this.ext = kd; }
    const side = kd - this.ext > TUNE.knee ? 1 : this.ext - kd > TUNE.knee ? -1 : 0;
    if (side && side !== this.kneeSide) { if (this.kneeSide && !hold) this.steps.push(t); this.kneeSide = side; this.ext = kd; }
    // Rentak sebenar daripada jarak masa antara langkah, bukan kiraan kasar, supaya
    // laju permainan naik dan turun serta-merta mengikut badan.
    if (hold) this.steps = this.steps.map((s) => Math.min(t, s + dt)); // kekalkan laju semasa lompat/tunduk
    this.steps = this.steps.filter((s) => t - s < 1.3).slice(-5);
    const n = this.steps.length, since = n ? Math.max(0.1, t - this.steps[n - 1]) : 9;
    const raw_ = since > 0.95 ? 0 : n > 1 ? Math.min((n - 1) / Math.max(0.1, this.steps[n - 1] - this.steps[0]), 1.25 / since) : n ? 0.8 : 0;
    this.cad += (raw_ - this.cad) * (1 - Math.exp(-dt / 0.18));
    out.cadence = this.cad; out.effort = Math.max(0, Math.min(1.4, this.cad / 2.7 || 0)); // 2.7 langkah sesaat = larian biasa

    // Ikut hanyutan perlahan (pemain makin dekat/jauh), hanya semasa berdiri biasa
    if (!this.airborne && !this.sliding && Math.abs(rise) < 0.15 && Math.abs(riseSh) < 0.2) {
      const a = 1 - Math.exp(-dt / 3);
      b.hip += (f.hip - b.hip) * a; b.sh += (f.sh - b.sh) * a;
      if (this.lane === 0 && Math.abs(dx) < 0.35) b.x += (f.x - b.x) * (1 - Math.exp(-dt / 9));
    }

    out.label = this.airborne ? 'Lompat' : this.sliding ? 'Tunduk'
      : this.lane < 0 ? 'Kiri' : this.lane > 0 ? 'Kanan' : out.cadence > 3.7 ? 'Pecut!' : out.cadence > 1.9 ? 'Lari' : out.cadence > 0.6 ? 'Jalan' : 'Diam';
    return out;
  }

  calibrate(lm, raw, t, aspect, out) {
    const torso = raw.hip - raw.sh;
    const knees = [25, 26].every((i) => (lm[i].visibility ?? 1) > 0.4 && lm[i].y < 1);
    let hint = '';
    if (!knees) hint = 'Undur sikit, lutut mesti nampak';
    else if (torso < 0.09) hint = 'Dekat sikit dengan kamera';
    else if (raw.sh < 0.12) hint = 'Undur sikit, beri ruang untuk lompat';
    else if (Math.abs(raw.x / aspect - 0.5) > 0.17) hint = raw.x / aspect < 0.5 ? 'Gerak ke kanan sikit' : 'Gerak ke kiri sikit';
    if (hint) { this.samples = []; out.hint = hint; return out; }
    this.samples.push({ ...raw, torso, t });
    const s = this.samples, xs = s.map((q) => q.x), hs = s.map((q) => q.hip);
    if (Math.max(...xs) - Math.min(...xs) > torso * 0.4 || Math.max(...hs) - Math.min(...hs) > torso * 0.3) {
      this.samples = s.slice(-1); out.hint = 'Berdiri diam sekejap'; return out;
    }
    out.progress = Math.min(1, (t - s[0].t) / TUNE.calibTime);
    out.hint = 'Bagus! Diam sekejap';
    if (out.progress >= 1 && s.length > 5) {
      this.base = { x: median(xs), hip: median(hs), sh: median(s.map((q) => q.sh)), torso: median(s.map((q) => q.torso)) };
      out.calibrated = true;
    }
    return out;
  }
}
