import * as THREE from 'three';
import { theme } from 'theme';
import { World, LANE } from './world.js';
import { Player } from './player.js';
import { Gestures } from './gestures.js';
import { audio, say } from './audio.js';
import * as pose from 'pose';

const { BIOMES } = theme;
const $ = (s) => document.querySelector(s), lite = __LITE__;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(theme.key + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(theme.key + k, JSON.stringify(v)); } catch { /* mod peribadi */ } } };
// Jika cubaan badan yang lepas membuat halaman mati, mula semula dengan mod paling ringan
if (store.get('try', 0)) { store.set('eco', 1); store.set('try', 0); }
const eco = !!store.get('eco', 0), world = new World($('#gl'), eco), gest = new Gestures(), video = $('#v'), player = new Player(store.get('w', __CHAR__));
world.scene.add(player.g); world.hero = player;
const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.35, 24, 16), new THREE.MeshLambertMaterial({ color: '#c9f4ff', emissive: '#3f8fa8', transparent: true, opacity: 0.36, depthWrite: false })); bubble.visible = false; world.scene.add(bubble);
let mode = store.get('mode', 'finish'), tip = 0; const nextTip = () => theme.tips?.[tip++ % theme.tips.length];

let state = 'menu', body = false, S, lm = null, G = null, token = 0;
const fresh = () => ({ score: 0, coins: 0, lives: 3, stars: 0, near: false, inv: 0, speed: 8, slow: 0, stage: -1, count: 3, shake: 0, t: 0, run: 0, lost: 0, shield: 0 });
S = fresh();

const show = (id) => { for (const s of ['menu', 'calib', 'over', 'pause']) $('#' + s).hidden = s !== id; };
const HEART = theme.life;
const lives = () => { $('#lives').innerHTML = [0, 1, 2].map((i) => HEART.replace('<svg', `<svg class="${i < S.lives ? '' : 'x'}"`)).join(''); $('#lives').setAttribute('aria-label', `Nyawa: ${S.lives}`); };
let banT; const banner = (a, b, ms = 2600) => { const e = $('#ban'); e.children[0].textContent = a; e.children[1].textContent = b; e.classList.add('on'); clearTimeout(banT); banT = setTimeout(() => e.classList.remove('on'), ms); };
const text = (id, v) => { const e = $(id); if (e.textContent !== String(v)) e.textContent = v; };
// Skrin mesti kekal hidup: tiada siapa menyentuh telefon semasa main guna badan
let lock; const awake = async (on) => { try { if (on) { if (!lock || lock.released) lock = await navigator.wakeLock.request('screen'); } else { await lock?.release(); lock = null; } } catch { /* tidak disokong */ } };
const nama = () => $('#nama').value.trim() || 'Adik';

// ---------- Aliran ----------
function menu() {
  store.set('try', 0); hintNow = ''; audio.camera(false); token++; state = 'menu'; body = false; pose.closeCamera(video); awake(false); audio.music(true); audio.soft(true); audio.tempo(1); world.reset(); player.reset(); S = fresh(); lm = G = null;
  $('#hud').hidden = $('#cam').hidden = true; show('menu');
}
function begin() { // 3-2-1
  world.finish = mode === 'finish'; world.reset(); player.reset(); S = fresh(); state = 'count'; show(null); $('#hud').hidden = false; $('#cam').hidden = !body; $('#rest').hidden = true; $('#ban').classList.remove('on');
  lives(); audio.init(); audio.music(true); audio.soft(true); audio.play('count'); $('#big').textContent = 3;
}
async function startBody() {
  audio.camera(true); audio.init(); awake(true); body = true; revived = 0; errs = 0; aspect = 0; state = 'calib'; show('calib'); $('#hud').hidden = $('#cam').hidden = true; gest.reset(); G = null; lm = null;
  hintNow = ''; const my = ++token, msg = $('#calMsg'); $('#calBar i').style.width = 0;
  let stage = 'kamera'; const pv = $('#calib canvas'); pv.getContext('2d').clearRect(0, 0, pv.width, pv.height);
  try {
    msg.textContent = 'Benarkan kamera'; say('Sedia', true); await pose.openCamera(video);
    if (my !== token) { if (state === 'menu') pose.closeCamera(video); return; }
    stage = 'pengesan'; msg.textContent = 'Memuatkan pengesan badan…'; await new Promise((r) => setTimeout(r, 60)); store.set('try', 1);
    await pose.loadModel(eco, (k) => { if (my === token) $('#calBar i').style.width = k * 100 + '%'; });
  } catch (e) {
    console.error(e); store.set('try', 0); if (my !== token) return; menu();
    note({ NotAllowedError: 'Kamera disekat. Benarkan kamera untuk halaman ini dalam tetapan pelayar, kemudian cuba lagi.', NotFoundError: 'Tiada kamera dijumpai. Sambungkan webcam, kemudian cuba lagi.', NotReadableError: 'Kamera sedang digunakan oleh aplikasi lain. Tutup aplikasi itu dahulu.', TimeoutError: 'Pengesan badan terlalu lambat dimuatkan. Tutup aplikasi dan tab lain, muat semula halaman, kemudian cuba lagi.', CameraFrozenError: 'Kamera dibenarkan tetapi tiada gambar. Tutup aplikasi lain yang guna kamera, muat semula halaman, kemudian cuba lagi.', NotSupportedError: 'Pelayar ini tidak membenarkan kamera di sini. Buka pautan ini dalam Safari atau Chrome, bukan dalam aplikasi seperti Threads, WhatsApp atau Facebook.' }[e.name] || `Mod badan gagal dimulakan. Muat semula halaman dan cuba lagi. (Kod: ${stage}-${e.name || 'ralat'})`);
  }
}
const note = (t) => { $('#note').textContent = t; };
function win() {
  state = 'win'; S.t = 0; S.v0 = S.speed; S.stars = Math.max(1, S.lives); S.time = S.run; S.score += S.stars * 100; S.inv = 0; S.shield = 0;
  player.lane = 0; player.held = false; player.slideT = 0; audio.music(false); audio.play('win'); world.confetti(120); $('#hud').classList.add('win');
}
const STAR = '<svg viewBox="0 0 24 23"><path fill="#ffc22e" stroke="#c47a00" stroke-width="1.2" stroke-linejoin="round" d="M12 1.500l3.200 6.700 7.300.9-5.400 5 1.400 7.300L12 17.800l-6.500 3.600 1.400-7.300-5.400-5 7.300-.9z"/></svg>';
function gameOver(won) {
  state = 'over'; audio.music(true); audio.soft(true); audio.tempo(1); $('#hud').classList.remove('win'); if (!won) audio.play('over'); $('#rest').hidden = true; if (body) setTimeout(() => state === 'over' && say(`${won ? 'Syabas, sampai penamat!' : 'Habis lari!'} ${Math.floor(S.score)} markah. Angkat dua tangan untuk main lagi.`, true), 1100);
  const me = { n: nama(), s: Math.floor(S.score) }, key = world.finish ? 'topF' : 'top', top = store.get(key, []); top.push(me); top.sort((a, b) => b.s - a.s); const rank = top.indexOf(me); store.set(key, top.slice(0, 10));
  $('#oTitle').textContent = won ? `Syabas, ${me.n}!` : `Habis lari, ${me.n}!`;
  $('#stars').innerHTML = won ? [0, 1, 2].map((i) => STAR.replace('<svg', `<svg class="${i < S.stars ? '' : 'x'}"`)).join('') : ''; $('#stars').setAttribute('aria-label', won ? `${S.stars} daripada 3 bintang` : '');
  const sec = Math.round(S.time || 0); $('#oScore').textContent = me.s;
  $('#oInfo').textContent = (won ? `Masa ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}, ${S.coins} ${theme.unit}` : world.finish ? `Lagi ${Math.ceil(world.goal - world.dist)} m ke penamat, ${S.coins} ${theme.unit}` : `${Math.floor(world.dist)} m, ${S.coins} ${theme.unit}, tahap ${S.stage + 1}`) + (rank === 0 && me.s ? '. Rekod baharu!' : rank > 2 ? `. Tempat ke-${rank + 1}` : '');
  $('#podium').replaceChildren(...[1, 0, 2].map((i) => { const d = document.createElement('div'), r = top[i]; d.className = `p${i + 1}${i === rank ? ' me' : ''}`; const a = document.createElement('b'), b = document.createElement('span'), c = document.createElement('i'); a.textContent = r ? r.n : 'Kosong'; b.textContent = r ? r.s : ''; c.textContent = i + 1; d.append(a, b, c); return d; }));
  $('#oHint').textContent = body ? 'Angkat dua tangan untuk main lagi' : 'Tekan Enter untuk main lagi';
  S.t = 0; setTimeout(() => { if (state === 'over') { show('over'); if (!body) $('#bAgain').focus({ preventScroll: true }); } }, 900);
}
function again() { if (body) startBody(); else begin(); }
function pause(why) {
  if (state !== 'run') return; state = 'pause'; audio.music(false); $('#pTitle').textContent = why ? 'Mana pemain?' : 'Jeda';
  S.auto = !!why; $('#pMsg').textContent = why || ''; show('pause'); if (why) say(why, true);
}
function resume() { if (state !== 'pause') return; show(null); state = 'run'; S.inv = Math.max(S.inv, 1.5); S.lost = 0; S.back = 0; audio.init(); audio.music(true); }

// ---------- Kawalan ----------
const sndText = () => { for (const b of document.querySelectorAll('.snd')) b.textContent = audio.muted ? 'Bunyi mati' : 'Bunyi hidup'; };
const snd = () => { audio.init(); audio.toggle(); sndText(); if (!audio.muted) audio.play('stage'); };
for (const b of document.querySelectorAll('.snd')) b.onclick = snd; sndText();
// Pelayar hanya benarkan bunyi selepas sentuhan pertama
for (const ev of ['pointerup', 'touchend', 'keydown']) addEventListener(ev, () => { audio.init(); if (state === 'menu') { audio.music(true); audio.soft(true); } }, { passive: true });
setInterval(() => { if (!document.hidden) audio.keep(); }, 1500);
const playing = () => state === 'run';
function move(d) { if (!playing()) return; const l = Math.max(-1, Math.min(1, player.lane + d)); if (l !== player.lane) { player.lane = l; audio.play('lane'); } }
function jump() { if (playing() && player.jump(body)) { audio.play('jump'); world.burst('puff', player.x, 0.1, 5, 2.5); } }
function duck() { if (playing()) { player.duck(); audio.play('duck'); } }
addEventListener('keydown', (e) => {
  if (e.target.id === 'nama') { if (e.key === 'Enter') e.target.blur(); return; }
  const k = e.key.toLowerCase();
  if (k === 'm') { snd(); return; }
  if (k === 'escape' || k === 'p') { if (state === 'pause') resume(); else if (state === 'calib') menu(); else pause(); return; }
  if (state === 'over' && k === 'enter' && !$('#over').hidden && e.target.tagName !== 'BUTTON') { again(); return; }
  if (!playing()) return;
  const f = { arrowleft: () => move(-1), a: () => move(-1), arrowright: () => move(1), d: () => move(1), arrowup: jump, w: jump, ' ': jump, arrowdown: duck, s: duck }[k];
  if (f) { e.preventDefault(); if (!e.repeat) f(); }
});
let tp = null; const gl = $('#gl');
gl.addEventListener('pointerdown', (e) => { tp = { x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', (e) => { if (!tp) return; const dx = e.clientX - tp.x, dy = e.clientY - tp.y; if (Math.hypot(dx, dy) < 28) return; tp = null; if (Math.abs(dx) > Math.abs(dy)) move(Math.sign(dx)); else if (dy < 0) jump(); else duck(); });
addEventListener('pointerup', () => { tp = null; }); addEventListener('pointercancel', () => { tp = null; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); return; }
  if (body) { awake(true); pose.openCamera(video).catch((e) => console.warn(e)); } // iOS mematikan kamera di latar belakang
});
for (const r of document.querySelectorAll('[name=m]')) { r.checked = r.value === mode; r.onchange = () => { mode = r.value; store.set('mode', mode); }; }
$('#bBody').disabled = $('#bKeys').disabled = false; $('#bBody').onclick = startBody; $('#bKeys').onclick = () => { body = false; audio.camera(false); begin(); }; $('#bAgain').onclick = again; $('#bMenu').onclick = $('#bQuit').onclick = $('#bCancel').onclick = menu; $('#bPause').onclick = () => pause(); $('#bResume').onclick = resume;
$('#nama').value = store.get('n', ''); $('#nama').oninput = () => store.set('n', $('#nama').value);
for (const r of document.querySelectorAll('[name=w]')) { r.checked = r.value === store.get('w', __CHAR__); r.onchange = () => { store.set('w', r.value); player.build(r.value); }; }
if (lite) { $('#bBody').remove(); $('#bKeys').className = 'go'; $('#bKeys').textContent = 'Mula lari'; }
if (lite || matchMedia('(pointer:coarse)').matches) { if (!lite) $('#bKeys').textContent = 'Main guna sentuhan'; note(lite ? 'Leret kiri, kanan, atas dan bawah, atau guna kekunci anak panah. Kawalan badan ada dalam versi penuh.' : 'Guna badan: sandarkan telefon tegak setinggi pinggang, kemudian berdiri 2 hingga 3 meter di depannya. Video tidak keluar dari telefon ini.'); }
else note('Jarak 2 hingga 3 meter dari kamera. Video tidak keluar dari komputer ini. Kekunci: anak panah, P jeda, M senyap.');

// ---------- Badan ----------
let aspect = 0, seen = false, revived = 0, revivedAt = 0, reviving = false, errs = 0, rate = [0, 0, 0], hintNow = '';
function bodyFail(t) { menu(); note(t); }
// Gambar kamera beku: tutup dan buka semula kamera tanpa mengganggu permainan
async function revive() {
  if (reviving) return; reviving = true; if (performance.now() - revivedAt > 30000) revived = 0; revivedAt = performance.now(); const my = token;
  try {
    if (++revived > 4) return bodyFail(`Gambar kamera asyik beku. Tutup aplikasi lain yang guna kamera, muat semula halaman, kemudian cuba lagi. (Kod: beku-${video.readyState}${video.paused ? 'p' : ''})`);
    pose.closeCamera(video); await pose.openCamera(video); if (my !== token && state === 'menu') pose.closeCamera(video);
  } catch (e) { console.error(e); if (my === token) bodyFail(`Kamera terputus. Muat semula halaman dan cuba lagi. (Kod: buka-${e.name || 'ralat'})`); } finally { reviving = false; }
}
function readBody(now) {
  if (!body || !video.srcObject) return;
  if (!reviving && pose.frozen(video, now)) { revive(); return; }
  if (state === 'calib' && hintNow) { // gambar bergerak lancar walaupun pengesan perlahan
    pose.drawPreview($('#calib canvas'), video, lm);
    if (now - rate[0] > 1000) { const s = (now - rate[0]) / 1000; text('#calDiag', rate[0] ? `Kamera ${Math.round((pose.stat.frames - rate[1]) / s)}/s, pengesan ${Math.round((pose.stat.det - rate[2]) / s)}/s, ${Math.round(pose.stat.ms)} ms` : ''); rate = [now, pose.stat.frames, pose.stat.det]; }
  }
  let r; try { r = pose.detect(video, now); if (r !== undefined) errs = 0; } catch (e) { console.error(e); if (++errs > 5) bodyFail(`Pengesan badan terhenti. Muat semula halaman dan cuba lagi. (Kod: kesan-${e.name || 'ralat'})`); return; }
  if (r === undefined) return; lm = r; if (!seen) { seen = true; store.set('try', 0); }
  const as = video.videoWidth / video.videoHeight;
  if (aspect && Math.abs(as - aspect) > 0.05) { gest.reset(); pause('Skrin berpusing. Berdiri diam sekejap.'); } // ukur semula
  aspect = as; G = gest.feed(lm, now / 1000, as);
  if (state === 'calib') {
    hintNow = G.hint || 'Sedia!'; $('#calMsg').textContent = hintNow; $('#calBar i').style.width = G.progress * 100 + '%';
    if (G.calibrated) begin(); else if (G.hint) say(G.hint); return;
  }
  pose.drawPreview($('#cam canvas'), video, lm); if (state === 'pause' && S.auto) text('#pMsg', G.hint || 'Sedia!'); $('#cam u i').style.width = Math.min(1, G.effort / 1.35) * 100 + '%'; text('#cam b', G.visible ? G.label || '…' : 'Tak nampak');
  if (state === 'run') {
    S.lost = G.visible ? 0 : S.lost + 1;
    if (S.lost > 15) { pause('Masuk balik ke depan kamera untuk sambung.'); return; }
    if (G.lane !== player.lane) { player.lane = G.lane; audio.play('lane'); }
    if (G.jump) jump(); else if (G.slide && !player.held) audio.play('duck');
    player.held = G.slide; if (G.slide && player.y > 0) player.duck();
  } else if (state === 'pause' && S.auto && G.visible && G.calibrated && lm) { if ((S.back = (S.back || 0) + 1) > 20) { S.back = 0; resume(); } }
  else if (state === 'over' && !$('#over').hidden && S.t > 2 && G.hands >= 1) again();
}

// ---------- Permainan ----------
function hit(o) {
  o.dead = true; S.lives--; S.inv = 2.2; S.slow = 1; S.shake = 0.5; lives(); audio.play('hit'); world.burst('puff', player.x, 0.8, 14, 7);
  const f = $('#flash'); f.style.transition = 'none'; f.style.opacity = 1; requestAnimationFrame(() => { f.style.transition = 'opacity .5s'; f.style.opacity = 0; });
  if (S.lives <= 0) gameOver(); else banner(theme.hit, S.lives === 1 ? 'Tinggal satu nyawa' : `Tinggal ${S.lives} nyawa`, 1300);
}
function step(dt) {
  S.t += dt; S.shake = Math.max(0, S.shake - dt); let speed = 0;
  if (state === 'count') {
    const b = Math.ceil(S.count); S.count -= dt; const a = Math.ceil(S.count);
    if (a < b) { if (a > 0) { $('#big').textContent = a; audio.play('count'); } else { $('#big').textContent = 'Lari!'; audio.play('go'); if (body) say('Lari!', true); setTimeout(() => { $('#big').textContent = ''; }, 700); state = 'run'; audio.music(true); audio.soft(false); } }
  }
  if (state === 'run') {
    const st = world.stageAt(world.dist), into = world.dist - st.start, resting = st.rest && into < st.rest;
    if (st.n !== S.stage) { S.stage = st.n; banner(`Tahap ${st.n + 1}`, BIOMES[st.biome].name, 3200); if (st.n) audio.play('stage'); }
    if (resting !== S.resting) { if (body && st.n) say(resting ? `Tahap ${st.n + 1}. Rehat kejap. ${theme.tips?.[tip % theme.tips.length] || 'Tarik nafas'}.` : 'Sedia! Halangan di depan.', true); S.resting = resting; if (resting) S.tip = nextTip(); $('#rest').hidden = !resting; audio.soft(resting); S.rt = 0; if (!resting && st.n) banner('Sedia!', 'Halangan di depan', 1500); }
    if (resting) { S.rt += dt; const c = (S.rt % 5) / 5, inn = c < 0.5; text('#rest span', S.tip || (inn ? 'Rehat kejap, tarik nafas' : 'Hembus perlahan')); $('#rest i').style.transform = `scale(${0.55 + 0.45 * Math.sin(c * Math.PI)})`; }
    S.run += dt; if (world.finish && !S.near && world.goal - world.dist < 70) { S.near = true; banner('Penamat di depan!', 'Lari terus!', 2000); if (body) say('Penamat di depan! Lari terus!', true); }
    let target = resting ? 4.5 : st.speed * (body ? 0.85 : 1);
    if (body && !resting) { // laju permainan = laju kaki pemain
      const ef = G?.effort || 0; target *= 0.18 + 0.86 * ef;
      S.idle = ef < 0.12 && player.y === 0 && !player.slide ? (S.idle || 0) + dt : 0;
      if (S.idle > 2.5) { S.idle = -5; banner('Lari setempat!', 'Lagi laju kaki, lagi laju larian', 2200); say('Lari setempat untuk bergerak!', true); }
    }
    if (body && !resting) { if (player.y > 0.02) target = Math.max(target, 6.5); else if (player.slide) target = Math.max(target, 4.5); } // lompatan tetap melepasi halangan
    if (S.slow > 0) { S.slow -= dt; target *= 0.45; }
    S.speed += (target - S.speed) * (1 - Math.exp(-dt * (body && player.y > 0.02 ? 14 : 4))); S.speed = Math.max(0, Math.min(40, S.speed || 0)); audio.tempo(0.88 + Math.min(0.42, S.speed / 34)); speed = S.speed;
    world.dist += speed * dt; S.score += speed * dt; S.inv = Math.max(0, S.inv - dt); S.shield = Math.max(0, S.shield - dt);
    $('#bar i').style.width = Math.min(1, world.finish ? world.dist / world.goal : into / (st.end - st.start)) * 100 + '%';
    if (world.dist >= world.goal) win();
    for (const o of world.obstacles) {
      if (o.done) continue; const dz = o.d - world.dist;
      if (dz < -o.half - 0.35) { o.done = true; continue; }
      if (dz > o.half + 0.35 || S.inv > 0 || Math.abs(player.x - o.x) > 1.25) continue;
      if ((o.kind === 'low' && player.y > 0.55) || (o.kind === 'high' && player.sl > 0.45)) continue;
      if (S.shield > 0) { o.dead = true; S.score += 15; audio.play('smash'); world.burst('spark', o.x, 1, 18, 9); continue; }
      hit(o); break;
    }
    for (const c of world.pickups) if (Math.abs(c.d - world.dist) < 0.9 && Math.abs(c.x - player.x) < 1.2 && Math.abs(c.y - player.y - 0.9) < 1.25) {
      c.dead = true; if (c.heart) { S.lives = Math.min(3, S.lives + 1); lives(); audio.play('heart'); banner(theme.heart.title, 'Tambah satu nyawa', 1400); } else if (c.power) { S.shield = theme.power.time; audio.play('heart'); banner(theme.power.title, theme.power.sub, 1600); } else { S.coins++; S.score += 5; audio.play('coin'); } world.burst('spark', c.x, c.y, 7, 5);
    }
  } else if (state === 'win') { // berhenti di depan gerbang, pusing, lompat gembira
    S.speed = S.v0 * Math.exp((-S.t * S.v0) / 4.5); speed = S.speed; world.dist += speed * dt;
    if (S.t > 1.1 && player.y === 0) { player.jump(false); player.vy = 5.2; }
    S.conf = (S.conf || 0) + dt; if (S.conf > 0.5) { S.conf = 0; world.confetti(36); }
    if (S.t > 4.2) gameOver(true);
  } else if (state === 'menu' && !theme.facing) { speed = 5; world.dist += speed * dt; }
  text('#score', Math.floor(S.score)); text('#coins', S.coins); text('#metres', world.finish ? `${Math.max(0, Math.ceil(world.goal - world.dist))} m lagi` : Math.floor(world.dist) + ' m');
  if (player.update(dt, state === 'run' || state === 'menu' || state === 'win' ? speed : 0, LANE, body && state === 'run' && !S.resting ? G?.cadence || 0 : 0)) world.burst('puff', player.x, 0.1, 6, 3);
  if (player.stepped) world.burst('puff', player.x, 0.08, 2, 1.6); // debu di kaki semasa berlari
  player.g.visible = !(S.inv > 0 && state === 'run' && Math.floor(S.inv * 12) % 2);
  bubble.visible = S.shield > 0 && (S.shield > 1.5 || Math.floor(S.shield * 8) % 2 === 0); bubble.position.set(player.x, player.y + 1.15 - player.sl * 0.35, 0); bubble.scale.setScalar(1 + Math.sin(S.t * 6) * 0.03);
  player.waving = theme.facing && state === 'menu'; player.cheer = state === 'win' && S.t > 0.8 || state === 'over' && !!S.stars; const ry = player.waving ? Math.PI - 0.35 : player.cheer ? Math.PI : 0; player.g.rotation.y += (ry - player.g.rotation.y) * (first ? 1 : 1 - Math.exp(-dt * 7)); first = false;
  world.update(dt, state !== 'menu', body);
  // kamera
  const c = world.camera, wide = c.aspect > 1.1, m = state === 'menu', k = S.t ? 1 - Math.exp(-dt * 5) : 1, sh = S.shake * 0.5;
  const tx = m && wide ? -2.6 : player.x * 0.62, w = player.cheer, hu = player.human || player.toon, ty = m ? 2.5 : w ? (hu ? 2.1 : 2.7) : hu ? 3.7 : 4.3, tz = m ? 5.4 : w ? (hu ? 5 : 6) : hu ? 6 : 6.8;
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.z += (tz - cam.z) * k; cam.lx += ((m && wide ? -2.2 : m && theme.facing ? -1.1 : player.x * 0.5) - cam.lx) * k; cam.ly += ((m ? (wide ? 1.7 : theme.facing ? -1.7 : 0.4) : w ? 2.6 : 1.35) - cam.ly) * k;
  c.position.set(cam.x + (Math.random() - 0.5) * sh, cam.y + (Math.random() - 0.5) * sh, cam.z); c.lookAt(cam.lx, cam.ly, -7);
  // Telefon: naikkan watak ke sebelah tajuk supaya tidak terlindung oleh kad menu
  const W = innerWidth, H = innerHeight; if (m && !wide && theme.facing && player.toon) { const el = $('#menu .row').getBoundingClientRect(), top = Math.max(120, el.top), hg = player.head.still ? 1.72 : 2.1; c.position.set(0, hg * 0.6, hg * H / (1.507 * top * 0.57)); c.lookAt(0, hg / 2, 0); c.setViewOffset(W, H, -W * 0.24, H * 0.5 - top * 0.655, W, H); } else if (c.view?.enabled) c.clearViewOffset();
}
let first = true;
const cam = { x: -2.6, y: 2.5, z: 5.4, lx: -2.2, ly: 1.7 };

const fit = () => world.resize(innerWidth, innerHeight); addEventListener('resize', fit); fit();
let last = 0, slowF = 0;
function frame(now) {
  requestAnimationFrame(frame); const real = (now - last) / 1000 || 0.016; last = now;
  // Komputer perlahan: turunkan kualiti secara automatik
  if (real < 3 && state !== 'calib') { slowF = real > 0.034 ? slowF + (real > 0.08 ? 6 : 1) : Math.max(0, slowF - 0.5); if (slowF > 60) { slowF = 0; if (world.lowerQuality()) fit(); } }
  readBody(now);
  if (state === 'calib') return; // grafik 3D berhenti: semua tenaga untuk kamera & pengesan badan
  if (state !== 'pause') { let dt = Math.min(real, 0.1); while (dt > 0) { const h = Math.min(dt, 0.034); advance(h); dt -= h; } }
  world.render();
}
const advance = (h) => step(h);
lives(); $('#lives').parentElement.hidden = true;
if (__TEST__) globalThis.__game = { world, player, step, get S() { return S; }, get state() { return state; }, get G() { return G; }, move, jump, duck, begin, setMode(v) { mode = v; }, audio, setCad(c) { G = { effort: c }; }, setBody(b) { body = b; }, stop() { state = 'pause'; } };
requestAnimationFrame(frame);
