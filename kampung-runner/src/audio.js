// Semua bunyi disintesis: tiada fail audio, tiada isu hak cipta.
import { theme } from 'theme';
let ac, master, music, timer, step = 0, next = 0, muted = false;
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
function tick() {
  while (next < ac.currentTime + 0.15) {
    const i = step % 64, b = i % 8, t = next, n = TUNE[i];
    if (n) { tone(hz(n), t, 0.32, { type: 'triangle', v: 0.16, out: music }); tone(hz(n + 12), t, 0.12, { v: 0.05, out: music }); }
    if (b === 0 || b === 3 || b === 6) tone(hz(BASS[i >> 3]), t, 0.25, { type: 'triangle', v: 0.2, out: music });
    if (b === 0 || b === 5) tone(150, t, 0.16, { to: 60, v: 0.4, out: music }); // dum
    if (b === 2 || b === 4 || b === 7) noise(t, 0.06, 1900, 0.32, music); // tak
    next += 0.135; step++;
  }
}
// Arahan suara: pemain berdiri 2-3 m jauhnya dan tidak dapat baca skrin telefon
let said = '', saidAt = 0;
export function say(t, force) {
  const sy = globalThis.speechSynthesis; if (!sy || muted) return; const now = performance.now();
  if (!force && (now - saidAt < 2200 || (t === said && now - saidAt < 6000))) return;
  said = t; saidAt = now; const vs = sy.getVoices().filter((v) => v.localService !== false), v = vs.find((x) => /^ms/i.test(x.lang)) || vs.find((x) => /^id/i.test(x.lang));
  if (vs.length && !v) return; // suara Inggeris menyebut BM dengan teruk: lebih baik senyap
  const u = new SpeechSynthesisUtterance(t); u.lang = v?.lang || 'ms-MY'; if (v) u.voice = v; sy.cancel(); sy.speak(u);
}
export const audio = {
  init() { if (ac) { ac.resume(); return; } const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; ac = new C(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ac.destination); music = ac.createGain(); music.gain.value = 0.5; music.connect(master); },
  music(on) { if (!ac) return; clearInterval(timer); timer = null; if (on) { next = ac.currentTime + 0.05; timer = setInterval(tick, 50); } },
  soft(on) { if (ac) music.gain.setTargetAtTime(on ? 0.2 : 0.5, ac.currentTime, 0.2); },
  toggle() { muted = !muted; if (ac) master.gain.value = muted ? 0 : 0.7; return muted; },
  play(n) {
    if (!ac) return; const t = ac.currentTime;
    if (n === 'coin') { tone(1320, t, 0.09, { type: 'square', v: 0.05 }); tone(1760, t + 0.05, 0.16, { type: 'square', v: 0.05 }); }
    if (n === 'jump') tone(280, t, 0.2, { to: 720, type: 'triangle', v: 0.22 });
    if (n === 'duck') noise(t, 0.25, 700, 0.35);
    if (n === 'lane') noise(t, 0.09, 1300, 0.18);
    if (n === 'hit') { tone(190, t, 0.35, { to: 55, type: 'sawtooth', v: 0.28 }); noise(t, 0.2, 400, 0.6); }
    if (n === 'smash') { tone(500, t, 0.18, { to: 1400, type: 'triangle', v: 0.25 }); noise(t, 0.15, 2400, 0.4); }
    if (n === 'heart') [72, 76, 79, 84].forEach((k, i) => tone(hz(k), t + i * 0.07, 0.25, { type: 'triangle', v: 0.2 }));
    if (n === 'stage') [67, 72, 76, 79].forEach((k, i) => tone(hz(k), t + i * 0.11, 0.4, { type: 'triangle', v: 0.22 }));
    if (n === 'count') tone(660, t, 0.16, { type: 'triangle', v: 0.3 });
    if (n === 'go') tone(990, t, 0.45, { type: 'triangle', v: 0.32 });
    if (n === 'over') [76, 72, 69, 64].forEach((k, i) => tone(hz(k), t + i * 0.16, 0.45, { type: 'triangle', v: 0.22 }));
  },
};
