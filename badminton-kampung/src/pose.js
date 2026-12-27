// Kamera + MediaPipe. Semua pemprosesan berlaku dalam peranti ini.
import { PoseLandmarker } from '@mediapipe/tasks-vision';

const raw = {}; // data mampat dikeluarkan sekali, kemudian teksnya dibuang dari halaman untuk jimat memori
async function unpack(id) { // data digzip + base64 dalam HTML
  if (raw[id]) return raw[id];
  const el = document.getElementById(id); let bin = atob(el.textContent.trim()); const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  bin = null; raw[id] = await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).blob(); el.remove(); return raw[id];
}
const rest = () => new Promise((r) => setTimeout(r, 30)), within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('lambat'), { name: 'TimeoutError' })), ms))]);
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let lmk, loading;
/** cpu = elak GPU (dikongsi dengan grafik 3D). iPhone/iPad sentiasa guna CPU: lebih stabil dan kurang memori. */
export function loadModel(cpu, onStep = () => {}) { return (loading ??= load(cpu || ios, onStep).catch((e) => { loading = null; throw e; })); }
async function load(cpu, onStep) {
  if (lmk) return;
  onStep(0.1); const js = await unpack('mp-js'); await rest(); onStep(0.25);
  const wasm = await unpack('mp-wasm'); await rest(); onStep(0.5);
  const model = new Uint8Array(await (await unpack('mp-model')).arrayBuffer()); await rest(); onStep(0.65);
  const wasmLoaderPath = URL.createObjectURL(new Blob([js], { type: 'text/javascript' })), wasmBinaryPath = URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' }));
  const make = (delegate) => PoseLandmarker.createFromOptions({ wasmLoaderPath, wasmBinaryPath }, { baseOptions: { modelAssetBuffer: model.slice(), delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
  if (!cpu) { const g = make('GPU'); try { lmk = await within(g, 15000); } catch (e) { console.warn('GPU gagal, guna CPU', e); g.then((x) => x !== lmk && x.close(), () => {}); } }
  if (!lmk) { onStep(0.8); lmk = await within(make('CPU'), 40000); }
  for (const k of ['mp-js', 'mp-wasm', 'mp-model']) delete raw[k];
  onStep(1);
}
let opening;
/** iPhone kerap membatalkan play() apabila kamera dibuka semula, jadi tunggu gambar sebenar dan bukan janji play(). */
export function openCamera(video) { return (opening ??= open(video).finally(() => { opening = null; })); }
async function open(video) {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera api'), { name: 'NotSupportedError' });
  const get = (v) => navigator.mediaDevices.getUserMedia({ audio: false, video: v });
  for (let n = 0; ; n++) {
    try {
      if (!video.srcObject?.active) {
        const want = { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } };
        video.srcObject = await get(n ? { facingMode: 'user' } : want).catch((e) => { if (e.name === 'OverconstrainedError') return get(true); throw e; });
      }
      video.muted = true; const t0 = performance.now(), from = video.currentTime; let t = -1e9;
      while (!(video.videoWidth && video.readyState >= 2 && !video.paused)) {
        const now = performance.now(); if (now - t0 > 6000) throw Object.assign(new Error('tiada gambar ' + video.readyState + ' ' + from), { name: 'CameraFrozenError' });
        if (now - t > 800) { t = now; video.play().catch(() => {}); } await new Promise((r) => setTimeout(r, 80));
      }
      watch(video); return;
    } catch (e) {
      if (n >= 2 || ['NotAllowedError', 'NotFoundError', 'SecurityError'].includes(e.name)) throw e;
      console.warn('cuba semula kamera', e.name); closeCamera(video); await new Promise((r) => setTimeout(r, 500));
    }
  }
}
export function closeCamera(video) { video.srcObject?.getTracks().forEach((t) => t.stop()); video.srcObject = null; }
// Kiraan bingkai sebenar. Jam video (currentTime) kamera iPhone tidak boleh diharap, jadi ia hanya petunjuk.
let frames = 0, watching = false;
function watch(video) { if (watching || !video.requestVideoFrameCallback) return; watching = true; const f = () => { frames++; video.requestVideoFrameCallback(f); }; video.requestVideoFrameCallback(f); }
let lastTs = 0, lastN = -1, lastT = -1, cost = 0;
// Telefon: hadkan ke ~22 kali sesaat, dan kurang lagi jika pengesan perlahan, supaya permainan kekal lancar
const GAP = matchMedia('(pointer:coarse)').matches ? 45 : 0;
// Bingkai disalin ke kanvas biasa dahulu: lebih selamat di iPhone daripada memberi video terus kepada pengesan
const shot = document.createElement('canvas'), sc = shot.getContext('2d');
export const stat = { det: 0, ms: 0, get frames() { return frames; } };
/** Pulangkan undefined jika belum tiba masa, null jika tiada orang. */
export function detect(video, now) {
  const wait = now - lastTs; if (!lmk || video.readyState < 2 || !video.videoWidth || wait < Math.max(GAP, GAP && cost * 1.5)) return undefined;
  if (frames === lastN && video.currentTime === lastT && wait < 200) return undefined; // tiada tanda bingkai baharu: cuba juga selepas 0.2 s
  lastN = frames; lastT = video.currentTime; lastTs = Math.max(lastTs + 1, now);
  const k = Math.min(1, 480 / Math.max(video.videoWidth, video.videoHeight)), w = Math.round(video.videoWidth * k), h = Math.round(video.videoHeight * k); if (shot.width !== w || shot.height !== h) { shot.width = w; shot.height = h; }
  sc.drawImage(video, 0, 0, w, h); const t0 = performance.now(), r = lmk.detectForVideo(shot, lastTs), lm = r.landmarks[0] ?? null; r.close?.();
  cost += (Math.min(400, performance.now() - t0) - cost) * 0.2; stat.ms = cost; stat.det++; return lm;
}
// Pengawas: beku = piksel sama tepat DAN tiada bingkai baharu selama 2 saat (8 saat jika pelayar masih melaporkan bingkai)
const tiny = document.createElement('canvas'); tiny.width = tiny.height = 24; const tc = tiny.getContext('2d', { willReadFrequently: true }); let seenPx = '', still = 0, checked = 0, seenN = 0, dead = 0;
export function frozen(video, now) {
  if (!lmk || now - checked < 500) return false; if (now - checked > 3000) still = dead = 0; checked = now;
  if (video.paused) video.play().catch(() => {});
  let px = seenPx; if (video.readyState >= 2 && video.videoWidth) { tc.drawImage(video, 0, 0, 24, 24); px = tc.getImageData(0, 0, 24, 24).data.join(); }
  still = px === seenPx ? still + 1 : 0; dead = still && frames === seenN ? dead + 1 : 0; seenPx = px; seenN = frames;
  if (still < 16 && dead < 4) return false; still = dead = 0; return true;
}
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
export function drawPreview(cv, video, lm) {
  if (!video.videoWidth) return;
  const hh = Math.round((cv.width * video.videoHeight) / video.videoWidth); if (cv.height !== hh) cv.height = hh; // telefon tegak = video tegak
  const c = cv.getContext('2d'), w = cv.width, h = cv.height;
  c.save(); c.translate(w, 0); c.scale(-1, 1); c.drawImage(video, 0, 0, w, h);
  c.fillStyle = 'rgba(10,30,60,.28)'; c.fillRect(0, 0, w, h);
  if (lm) {
    c.lineCap = 'round'; c.lineWidth = w / 60; c.strokeStyle = '#7dffb2'; c.beginPath();
    for (const [a, b] of BONES) { c.moveTo(lm[a].x * w, lm[a].y * h); c.lineTo(lm[b].x * w, lm[b].y * h); } c.stroke();
    c.fillStyle = '#ffd23e'; for (const i of new Set(BONES.flat())) { c.beginPath(); c.arc(lm[i].x * w, lm[i].y * h, w / 70, 0, 7); c.fill(); }
  }
  c.restore();
}
