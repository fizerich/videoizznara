// Semua bunyi disintesis: tiada fail audio, tiada isu hak cipta.
import { theme } from './theme.js';
let ac, master, music, timer = null, step = 0, next = 0, muted = false;
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
function tone(f, t, d, { type = 'sine', v = 0.2, to, out = master } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02);
}
let nb; function noise(t, d, f, v, out = master) {
  nb ??= (() => { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; return b; })();
  const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(q).connect(g).connect(out); s.start(t, Math.random() * 0.5, d + 0.02);
}
// Lagu asal: pentatonik, kompang + gambang
const TUNE = theme.tune || [72, 0, 74, 76, 0, 79, 76, 0, 74, 0, 72, 74, 0, 69, 0, 0, 72, 0, 74, 76, 0, 79, 81, 0, 79, 76, 74, 0, 72, 0, 0, 0, 81, 0, 79, 81, 0, 84, 81, 0, 79, 0, 76, 79, 0, 74, 0, 0, 76, 0, 74, 72, 0, 74, 76, 0, 74, 72, 69, 0, 72, 0, 0, 0];
const BASS = theme.bass || [48, 53, 45, 55, 53, 48, 53, 55];
let rate = 1, lpf;
const MINOR = new Set([2, 4, 9]); // akor pada nota kedua, ketiga & keenam ialah minor
function pluck(n, t, v) { const f = hz(n); tone(f, t, 0.42, { type: 'triangle', v: v, out: music }); tone(f * 4, t, 0.07, { v: v * 0.35, out: music }); tone(f * 2, t, 0.16, { v: v * 0.3, out: music }); }
function flute(n, t, d, v) {
  const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), f = hz(n); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); l.frequency.value = 5.5; lg.gain.value = f * 0.009; l.connect(lg).connect(o.frequency);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.05); g.gain.setValueAtTime(v, t + d * 0.7); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(music); for (const q of [o, l]) { q.start(t); q.stop(t + d + 0.02); } noise(t, 0.05, f * 2, v * 0.5, music);
}
function chord(root, t) { const r = 60 + (root % 12), third = MINOR.has(root % 12) ? 3 : 4; for (const k of [0, third, 7]) tone(hz(r + k), t, 0.13, { type: 'sawtooth', v: 0.075, out: lpf }); }
const len = (i) => { let k = 1; while (k < 6 && !TUNE[(i + k) % 64]) k++; return k; };
/** Satu langkah muzik. Bahagian A: gambang. Bahagian B: seruling + gambang mengiring. */
function beat(st, t, d) {
  const i = st % 64, b = i % 8, n = TUNE[i], B = Math.floor(st / 64) % 2, root = BASS[i >> 3];
  if (n) { if (B) { flute(n + 12, t, len(i) * d * 0.95, 0.17); pluck(n, t, 0.12); } else { pluck(n, t, 0.34); pluck(n + 12, t, 0.09); } }
  if (B && b % 2 === 1) pluck([0, 7, 12, 7][b >> 1] + 60 + (root % 12), t, 0.09);
  if (b === 0 || b === 3 || b === 6) { const f = hz(b === 6 ? root + 7 : root); tone(f, t, 0.26, { type: 'triangle', v: 0.42, out: music }); tone(f * 2, t, 0.2, { type: 'square', v: 0.05, out: music }); }
  if (b === 2 || b === 6 || b === 7) chord(root, t);
  if (b === 0 || b === 5) { tone(190, t, 0.2, { to: 70, v: 0.75, out: music }); noise(t, 0.03, 900, 0.5, music); } // dum
  if (b === 2 || b === 4 || b === 7) { noise(t, 0.07, 1700, b === 4 ? 0.9 : 0.55, music); tone(420, t, 0.05, { to: 260, v: 0.2, out: music }); } // tak
  noise(t, 0.03, 7000, b % 2 ? 0.28 : 0.14, music); // shaker
  if (i > 59) noise(t, 0.06, 1400 + (i - 59) * 250, 0.7, music); // isian hujung rangkap
}
function tick() { while (next < ac.currentTime + 0.18) { const d = 0.137 / rate; beat(step++, next, d); next += d; } }
function graph(c) { // rantai bunyi + pemampat supaya kuat di pembesar suara telefon
  ac = c; const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16;
  const out = c.createGain(), clip = c.createWaveShaper(), n = 2049; out.gain.value = 1.9; clip.curve = Float32Array.from({ length: n }, (_, i) => Math.tanh(((i / (n - 1)) * 2 - 1) * 2) * 0.93); // penghad lembut
  const pre = c.createGain(); pre.gain.value = 0.5; master = c.createGain(); master.gain.value = muted ? 0 : VOL; master.connect(comp).connect(out).connect(pre).connect(clip).connect(c.destination);
  music = c.createGain(); music.gain.value = 0.62; music.connect(master); lpf = c.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = 1500; lpf.connect(music);
}
const VOL = 1.1;
// iPhone: bunyi web ikut suis senyap kecuali sesi ditanda "playback". Kaedah lama
// ialah memainkan <audio> senyap berulang; kita guna kedua-duanya.
let quiet, cam = false;
function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = cam ? 'auto' : 'playback'; } catch { /* pelayar lama */ }
  if (!quiet) { const n = 8000, u = new DataView(new ArrayBuffer(44 + n)), w = (o, s) => [...s].forEach((ch, i) => u.setUint8(o + i, ch.charCodeAt(0))); w(0, 'RIFF'); u.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); u.setUint32(16, 16, true); u.setUint16(20, 1, true); u.setUint16(22, 1, true); u.setUint32(24, 8000, true); u.setUint32(28, 8000, true); u.setUint16(32, 1, true); u.setUint16(34, 8, true); w(36, 'data'); u.setUint32(40, n, true); for (let i = 0; i < n; i++) u.setUint8(44 + i, 128);
    quiet = document.createElement('audio'); quiet.loop = true; quiet.setAttribute('playsinline', ''); quiet.src = URL.createObjectURL(new Blob([u.buffer], { type: 'audio/wav' })); }
  quiet.play().catch(() => {}); if (ac && ac.state !== 'running') ac.resume().catch(() => {});
}
// Arahan suara: pemain berdiri 2-3 m jauhnya dan tidak dapat baca skrin telefon
let said = '', saidAt = 0;
export function say(t, force) {
  const sy = globalThis.speechSynthesis; if (!sy || muted) return; const now = performance.now();
  if (!force && (now - saidAt < 2200 || (t === said && now - saidAt < 6000))) return;
  said = t; saidAt = now; const vs = sy.getVoices(), v = vs.find((x) => /^ms/i.test(x.lang)) || vs.find((x) => /^id/i.test(x.lang));
  if (vs.length && !v) return; // suara Inggeris menyebut BM dengan teruk: lebih baik senyap
  const u = new SpeechSynthesisUtterance(t); u.lang = v?.lang || 'ms-MY'; if (v) u.voice = v; sy.cancel(); sy.speak(u);
}
export const audio = {
  /** Mesti dipanggil dalam sentuhan/kekunci pengguna */
  init() { const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; if (!ac) graph(new C()); unlock(); },
  /** Semasa kamera hidup, biar iPhone urus sesi bunyi sendiri supaya gambar kamera tidak terganggu */
  camera(on) { if (cam === on) return; cam = on; if (ac) unlock(); },
  /** Kamera, panggilan atau app lain boleh menggantung bunyi: cuba hidupkan semula */
  keep() { if (ac && ac.state !== 'running') ac.resume().catch(() => {}); },
  music(on) { if (!ac || !!timer === on) return; clearInterval(timer); timer = null; if (on) { next = ac.currentTime + 0.05; timer = setInterval(tick, 50); } },
  soft(on) { if (ac) music.gain.setTargetAtTime(on ? 0.26 : 0.62, ac.currentTime, 0.2); },
  tempo(r) { rate = r; },
  get muted() { return muted; },
  toggle() { muted = !muted; if (ac) master.gain.value = muted ? 0 : VOL; if (muted) globalThis.speechSynthesis?.cancel(); return muted; },
  async measure(sec) { const o = new OfflineAudioContext(1, 44100 * sec, 44100); graph(o); for (let i = 0, t = 0.05; t < sec - 0.5; i++, t += 0.137) beat(i, t, 0.137); const r = await o.startRendering(); ac = null; return r.getChannelData(0); },
  play(n) {
    if (!ac) return; const t = ac.currentTime;
    if (n === 'swing') noise(t, 0.12, 1500, 0.35);
    if (n === 'tok') { tone(620, t, 0.07, { to: 380, type: 'triangle', v: 0.6 }); noise(t, 0.04, 2600, 0.7); }
    if (n === 'smash') { tone(260, t, 0.16, { to: 90, type: 'triangle', v: 0.9 }); noise(t, 0.07, 3200, 1.1); noise(t + 0.02, 0.25, 900, 0.5); }
    if (n === 'net') noise(t, 0.2, 500, 0.8);
    if (n === 'land') { noise(t, 0.08, 420, 0.9); tone(150, t, 0.1, { to: 70, v: 0.4 }); }
    if (n === 'point') [76, 79, 84].forEach((k, i) => tone(hz(k), t + i * 0.08, 0.28, { type: 'triangle', v: 0.4 }));
    if (n === 'lost') [67, 64].forEach((k, i) => tone(hz(k), t + i * 0.13, 0.3, { type: 'triangle', v: 0.35 }));
    if (n === 'win') { [72, 76, 79, 84, 79, 84, 88].forEach((k, i) => { tone(hz(k), t + i * 0.13, i > 5 ? 1 : 0.3, { type: 'triangle', v: 0.26 }); tone(hz(k - 12), t + i * 0.13, 0.3, { type: 'square', v: 0.04 }); }); for (let i = 0; i < 12; i++) noise(t + 0.9 + i * 0.09, 0.08, 2600, 0.12); }
    if (n === 'stage') [67, 72, 76, 79].forEach((k, i) => tone(hz(k), t + i * 0.11, 0.4, { type: 'triangle', v: 0.42 }));
    if (n === 'count') tone(660, t, 0.16, { type: 'triangle', v: 0.6 });
    if (n === 'go') tone(990, t, 0.45, { type: 'triangle', v: 0.65 });
    if (n === 'over') [76, 72, 69, 64].forEach((k, i) => tone(hz(k), t + i * 0.16, 0.45, { type: 'triangle', v: 0.42 }));
  },
};
