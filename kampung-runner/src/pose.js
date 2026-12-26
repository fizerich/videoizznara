// Kamera + MediaPipe. Semua pemprosesan berlaku dalam peranti ini.
import { PoseLandmarker } from '@mediapipe/tasks-vision';

async function unpack(id, type) { // data digzip + base64 dalam HTML
  const bin = atob(document.getElementById(id).textContent.trim()), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const buf = await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return type ? URL.createObjectURL(new Blob([buf], { type })) : new Uint8Array(buf);
}
let lmk;
export async function loadModel() {
  if (lmk) return;
  const [wasmLoaderPath, wasmBinaryPath, model] = await Promise.all([unpack('mp-js', 'text/javascript'), unpack('mp-wasm', 'application/wasm'), unpack('mp-model')]);
  const make = (delegate) => PoseLandmarker.createFromOptions({ wasmLoaderPath, wasmBinaryPath }, { baseOptions: { modelAssetBuffer: model.slice(), delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
  try { lmk = await make('GPU'); } catch (e) { console.warn('GPU gagal, guna CPU', e); lmk = await make('CPU'); }
}
export async function openCamera(video) {
  if (video.srcObject?.active) { await video.play(); return; }
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera api'), { name: 'NotSupportedError' });
  video.srcObject = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' } });
  await video.play();
}
export function closeCamera(video) { video.srcObject?.getTracks().forEach((t) => t.stop()); video.srcObject = null; }
let lastFrame = -1, lastTs = 0;
// Telefon: hadkan ke ~22 kali sesaat supaya permainan kekal lancar
const GAP = matchMedia('(pointer:coarse)').matches ? 45 : 0;
/** Pulangkan undefined jika tiada bingkai baharu, null jika tiada orang. */
export function detect(video, now) {
  if (!lmk || video.readyState < 2 || video.currentTime === lastFrame || now - lastTs < GAP) return undefined;
  lastFrame = video.currentTime; lastTs = Math.max(lastTs + 1, now);
  const r = lmk.detectForVideo(video, lastTs), lm = r.landmarks[0] ?? null; r.close?.(); return lm;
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
