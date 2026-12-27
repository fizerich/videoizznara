import { Match, LEVELS, W, HOME } from './game.js';
import { Court } from './court.js';
import { Rig } from './rig.js';
import { Swing } from './swing.js';
import { audio, say } from './audio.js';
import * as pose from 'pose';
import { Link, qr, available } from 'net';

const $ = (s) => document.querySelector(s), lite = __LITE__, PHONE = matchMedia('(pointer:coarse)').matches, CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('bk-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('bk-' + k, JSON.stringify(v)); } catch { /* mod peribadi */ } } };
const eco = store.get('try', 0) ? (store.set('eco', 1), store.set('try', 0), true) : !!store.get('eco', 0);
const court = new Court($('#gl')), me = new Rig(1), foe = new Rig(-1), gest = new Swing(), video = $('#v'); court.scene.add(me.g, foe.g);
const cfg = { w: store.get('w', 'awang'), l: store.get('l', 'mudah'), t: store.get('t', 11) };
const FOES = { mudah: () => (cfg.w === 'melur' ? ['awang', 'Awang'] : ['melur', 'Melur']), biasa: () => ['bob', 'Bob'], susah: () => ['tokwan', 'Tok Wan'] };
const ABOUT = { mudah: (n) => `${n} baru belajar main. Sesuai untuk mula.`, biasa: () => 'Bob laju dan suka smash.', susah: () => 'Tok Wan juara kampung tiga tahun berturut-turut.' }, ORDER = ['mudah', 'biasa', 'susah'];

let state = 'menu', body = false, m, lm = null, G = null, token = 0, count = 3, hint = 0, slow = 0, shake = 0, swings = 0, streak = 0;
const show = (id) => { for (const s of ['menu', 'calib', 'over', 'pause', 'lobby']) $('#' + s).hidden = s !== id; };
const text = (e, v) => { if (typeof e === 'string') e = $(e); if (e.textContent !== String(v)) e.textContent = v; };
const nama = () => $('#nama').value.trim() || 'Adik', foeName = () => (net?.on ? net.name : FOES[cfg.l]()[1]);
let net = null; // {link, on, host, name, look, body, ready:[saya,lawan], stop:[saya,lawan]}
let banT; const banner = (a, b = '', ms = 1200, hot = false) => { const e = $('#ban'); e.children[0].textContent = a; e.children[1].textContent = b; e.classList.toggle('hot', hot); e.classList.add('on'); clearTimeout(banT); banT = setTimeout(() => e.classList.remove('on'), ms); };
let lock; const awake = async (on) => { try { if (on) { if (!lock || lock.released) lock = await navigator.wakeLock.request('screen'); } else { await lock?.release(); lock = null; } } catch { /* tidak disokong */ } };
const dress = () => { me.build(cfg.w); foe.build(net?.on ? (net.look === cfg.w ? net.look + '2' : net.look) : FOES[cfg.l]()[0]); $('#n-mudah').textContent = FOES.mudah()[1]; text('#foe', ABOUT[cfg.l](FOES[cfg.l]()[1])); };
const board = () => { for (const i of [0, 1]) { const e = $('#pl' + i); text(e.querySelector('b'), m.score[i]); text(e.querySelector('span'), i ? foeName() : nama()); e.classList.toggle('sv', m.server === i); } };

// ---------- Aliran ----------
function demo() { m = new Match({ level: 'biasa', target: 999, auto: true }); me.mood = foe.mood = null; }
function menu() {
  if (net) { const n = net; net = null; n.link.close(); } store.set('try', 0); audio.camera(false); token++; state = 'menu'; body = false; pose.closeCamera(video); awake(false); audio.music(true); audio.soft(true); lm = G = null; demo(); dress(); $('#hud').hidden = $('#cam').hidden = true; $('#ban').classList.remove('on'); show('menu');
}
const start = () => { if (net?.on) setReady(); else begin(); };
function begin(o) {
  m = new Match(o ? { target: o.t, body, net: { rate: o.rate, assist: 0.35, server: net.host ? 0 : 1, send: (d) => net?.link.send(d) } } : { level: cfg.l, target: cfg.t, body }); dress(); me.mood = foe.mood = null; me.turn = foe.turn = 0; state = 'count'; count = 3; hint = 0; streak = 0; swings = 0; keyX = 0; dragX = null; m.ev.length = 0;
  show(null); $('#hud').hidden = false; $('#cam').hidden = !body; $('#pad').hidden = body || !PHONE && !touched; $('#ban').classList.remove('on'); text('#rally', ''); board(); audio.init(); audio.music(true); audio.soft(true); audio.play('count'); text('#big', 3); awake(true);
}
const note = (t) => text('#note', t);
async function startBody() {
  audio.camera(true); audio.init(); awake(true); body = true; revived = 0; errs = 0; aspect = 0; state = 'calib'; show('calib'); $('#hud').hidden = $('#cam').hidden = true; gest.reset(); G = null; lm = null; ready = false;
  const my = ++token, msg = $('#calMsg'); $('#calBar i').style.width = 0; let stage = 'kamera'; const pv = $('#calib canvas'); pv.getContext('2d').clearRect(0, 0, pv.width, pv.height);
  try {
    msg.textContent = 'Benarkan kamera'; say('Sedia', true); await pose.openCamera(video); if (my !== token) { if (state === 'menu') pose.closeCamera(video); return; }
    stage = 'pengesan'; msg.textContent = 'Memuatkan pengesan badan…'; await new Promise((r) => setTimeout(r, 60)); store.set('try', 1); await pose.loadModel(eco, (k) => { if (my === token) $('#calBar i').style.width = k * 100 + '%'; });
  } catch (e) {
    console.error(e); store.set('try', 0); if (my !== token) return; bail({ NotAllowedError: 'Kamera disekat. Benarkan kamera untuk halaman ini dalam tetapan pelayar, kemudian cuba lagi.', NotFoundError: 'Tiada kamera dijumpai. Sambungkan webcam, kemudian cuba lagi.', NotReadableError: 'Kamera sedang digunakan oleh aplikasi lain. Tutup aplikasi itu dahulu.', TimeoutError: 'Pengesan badan terlalu lambat dimuatkan. Tutup aplikasi dan tab lain, muat semula halaman, kemudian cuba lagi.', CameraFrozenError: 'Kamera dibenarkan tetapi tiada gambar. Tutup aplikasi lain yang guna kamera, muat semula halaman, kemudian cuba lagi.', NotSupportedError: 'Pelayar ini tidak membenarkan kamera di sini. Buka pautan ini dalam Safari atau Chrome, bukan dalam aplikasi seperti Threads, WhatsApp atau Facebook.' }[e.name] || `Mod badan gagal dimulakan. Muat semula halaman dan cuba lagi. (Kod: ${stage}-${e.name || 'ralat'})`);
  }
}
// Kamera gagal atau dibatalkan: dalam mod dua peranti, balik ke pilihan kawalan tanpa memutuskan lawan
function bail(t) { if (!net?.on) { menu(); if (t) note(t); return; } token++; body = false; audio.camera(false); pose.closeCamera(video); if (m.net) demo(); text('#lTitle', `Lawan ${net.name}`); lobby(t || 'Macam mana anda nak main?', 'Go'); }
const STAR = '<svg viewBox="0 0 24 23"><path fill="#ffc22e" stroke="#c47a00" stroke-width="1.2" stroke-linejoin="round" d="M12 1.500l3.200 6.700 7.300.9-5.400 5 1.400 7.300L12 17.800l-6.500 3.600 1.400-7.300-5.400-5 7.300-.9z"/></svg>';
let overAt = 0;
function finish() {
  state = 'over'; overAt = performance.now(); const [a, b] = m.score, won = a > b, r = b / m.target, st = won ? (r <= 0.4 ? 3 : r <= 0.75 ? 2 : 1) : 0; me.mood = won ? 'cheer' : 'sad'; foe.mood = won ? 'sad' : 'cheer'; me.turn = 0; court.hist.length = 0;
  audio.music(false); audio.play(won ? 'win' : 'over'); if (won) { court.confetti(3); setTimeout(() => court.confetti(2), 700); }
  const best = Math.max(store.get('rali', 0), m.best), rec = m.best > store.get('rali', 0); store.set('rali', best); const wins = store.get('menang', {}); if (won && !net) { wins[cfg.l] = (wins[cfg.l] || 0) + 1; store.set('menang', wins); }
  text('#oTitle', won ? `Syabas, ${nama()}!` : `${foeName()} menang kali ini`); $('#stars').innerHTML = won ? [0, 1, 2].map((i) => STAR.replace('<svg', `<svg class="${i < st ? '' : 'x'}"`)).join('') : ''; $('#stars').setAttribute('aria-label', won ? `${st} daripada 3 bintang` : '');
  text('#oScore', `${a} – ${b}`); text('#oInfo', net ? `Lawan ${foeName()}, dua peranti.` : won ? `Sudah kalahkan ${foeName()} ${wins[cfg.l]} kali.` : b - a <= 3 ? 'Sikit lagi! Cuba sekali lagi.' : 'Hayun awal, masa bulu tangkis masih tinggi, untuk smash.');
  $('#stat').innerHTML = `<div><b>${m.best}</b>rali terpanjang${rec ? ' (rekod!)' : ''}</div><div><b>${m.smashes}</b>smash</div>`;
  const nx = won && !net ? ORDER[ORDER.indexOf(cfg.l) + 1] : null; $('#bNext').hidden = !nx; if (nx) text('#bNext', `Lawan ${FOES[nx]()[1]}`); $('#bAgain').classList.toggle('go', !nx); text('#oHint', body ? 'Angkat dua tangan untuk main lagi' : '');
  if (body) setTimeout(() => state === 'over' && say(`${won ? 'Syabas, menang!' : 'Alamak, kalah!'} ${a} lawan ${b}. Angkat dua tangan untuk main lagi.`, true), 900);
  setTimeout(() => { if (state === 'over') { show('over'); $('#hud').hidden = true; audio.music(true); audio.soft(true); } }, 2400);
}
function again() { if (body) { if (gest.base) start(); else startBody(); } else start(); }
function pick(k, v) { cfg[k] = v; store.set(k, v); for (const r of document.querySelectorAll(`[name=${k}]`)) r.checked = r.value === String(v); dress(); }
function pause(why) { if (net?.on && ['run', 'pause'].includes(state) && !net.stop[0]) { net.stop[0] = true; net.link.send({ k: 'j' }); $('#bResume').hidden = false; } if (state !== 'run') return; state = 'pause'; audio.music(false); text('#pTitle', why ? 'Mana pemain?' : 'Jeda'); auto = !!why; back = 0; $('#pMsg').textContent = why || ''; show('pause'); if (why) say(why, true); }
function resume() {
  if (state !== 'pause') return; if (net?.on) { if (net.stop[0]) { net.stop[0] = false; net.link.send({ k: 's' }); } if (net.stop[1]) { auto = false; waitPause(); return; } }  show(null); state = 'run'; audio.init(); audio.music(true); }
let auto = false, back = 0;

// ---------- Dua peranti ----------
function lobby(msg, part) { state = 'lobby'; $('#hud').hidden = true; show('lobby'); text('#lMsg', msg); for (const p of ['Pick', 'Room', 'Go']) $('#l' + p).hidden = p !== part; }
function openLobby(code) { if (m.net) demo(); text('#lTitle', 'Dua peranti'); $('#kod').value = code || ''; lobby('Seorang buka bilik, seorang lagi masuk dengan kod.', 'Pick'); }
function connect(code) {
  const n = net = { on: false, host: !code, name: 'Lawan', look: 'awang', body: false, ready: [false, false], stop: [false, false] }; let url = '';
  n.link = new Link({
    code: (c) => { if (net !== n) return; url = location.href.split('#')[0] + '#bilik=' + c; $('#qr').innerHTML = qr(url); text('#lCode', c); lobby('Imbas dengan kamera peranti kedua, atau taip kod ini di sana.', 'Room'); },
    open: () => n.link.send({ k: 'n', n: nama(), w: cfg.w }), msg: (d) => { if (net === n) hear(d); },
    lost: (t) => { if (net !== n) return; menu(); openLobby(); text('#lMsg', t); },
  });
  $('#bShare').onclick = async () => { try { if (navigator.share) await navigator.share({ title: 'Badminton Kampung', url }); else { await navigator.clipboard.writeText(url); text('#bShare', 'Pautan disalin'); } } catch { /* dibatalkan */ } };
  lobby(code ? 'Mencari bilik…' : 'Membuka bilik…'); if (code) n.link.join(code); else n.link.open();
}
function hear(d) {
  if (d.k === 'n') { net.name = String(d.n ?? '').trim().slice(0, 10) || 'Lawan'; net.look = d.w === 'melur' ? 'melur' : 'awang'; if (net.on) return; net.on = true; dress(); audio.play('point'); text('#lTitle', `Jumpa ${net.name}!`); lobby('Macam mana anda nak main?', 'Go'); }
  else if (!net.on) return;
  else if (d.k === 'r') { net.ready[1] = true; net.body = !!d.b; if (state === 'lobby' && !net.ready[0]) text('#lMsg', `${net.name} dah sedia. Pilih cara main.`); if (state === 'over') text('#oHint', `${net.name} nak main lagi!`); tryStart(); }
  else if (d.k === 'm') { if (net.host || ![5, 11, 21].includes(d.t) || !(d.rate > 0.4 && d.rate < 1.2)) return; launchNet(d); }
  else if (d.k === 'h') m.net && m.remoteHit(d); else if (d.k === 't') m.net && m.remotePoint(d); else if (d.k === 'x') m.net && m.remoteMove(d);
  else if (d.k === 'w') { if (m.net) foe.swing(['hit', 'lob', 'drop', 'serve'].includes(d.s) ? d.s : 'hit'); }
  else if (d.k === 'j') { net.stop[1] = true; if (state === 'run') { state = 'pause'; auto = false; audio.music(false); waitPause(); } }
  else if (d.k === 's') { net.stop[1] = false; if (state === 'pause' && !net.stop[0]) resume(); else $('#bResume').hidden = false; }
}
function waitPause() { text('#pTitle', 'Jeda'); text('#pMsg', `Tunggu ${net.name} sambung semula.`); $('#bResume').hidden = true; show('pause'); }
function setReady() { net.ready[0] = true; net.link.send({ k: 'r', b: body }); if (m.net) demo(); text('#lTitle', 'Sedia!'); lobby(`Tunggu ${net.name} bersedia…`); tryStart(); }
function tryStart() { if (!net.host || !net.ready[0] || !net.ready[1]) return; const d = { k: 'm', t: cfg.t, rate: body || net.body ? 0.75 : 0.88 }; net.link.send(d); launchNet(d); }
function launchNet(d) { net.ready = [false, false]; net.stop = [false, false]; $('#bResume').hidden = false; begin(d); }
addEventListener('pagehide', (e) => { if (net && !e.persisted) net.link.close(); });
setInterval(() => { // hantar kedudukan sendiri, dan kesan sambungan putus
  if (!net?.on) return; if (m.net && (state === 'run' || state === 'count')) { const q = m.p[0]; net.link.send({ k: 'x', x: +q.x.toFixed(2), z: +q.z.toFixed(2) }); }
  if (net.link.quiet > (state === 'run' ? 8 : 60)) net.link.fail('Sambungan dengan lawan terputus.');
}, 50);

// ---------- Kawalan ----------
let keyX = 0, dragX = null, touched = false; const held = { l: 0, r: 0 };
const sndText = () => { for (const b of document.querySelectorAll('.snd')) b.textContent = audio.muted ? 'Bunyi mati' : 'Bunyi hidup'; };
const snd = () => { audio.init(); audio.toggle(); sndText(); if (!audio.muted) audio.play('tok'); }; for (const b of document.querySelectorAll('.snd')) b.onclick = snd; sndText();
for (const ev of ['pointerup', 'touchend', 'keydown']) addEventListener(ev, () => { audio.init(); if (state === 'menu') { audio.music(true); audio.soft(true); } }, { passive: true });
setInterval(() => { if (!document.hidden) audio.keep(); }, 1500);
function swing(kind, aim = keyX) { if (state !== 'run') return; swings++; m.swing(kind, aim); }
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'radio') { if (e.key === 'Enter') e.target.blur(); return; } const k = e.key.toLowerCase();
  if (k === 'm') return snd(); if (k === 'escape' || k === 'p') { if (state === 'pause') resume(); else if (state === 'calib') bail(); else pause(); return; }
  if (state !== 'run' && state !== 'count') return;
  const f = { arrowleft: () => { held.l = 1; }, a: () => { held.l = 1; }, arrowright: () => { held.r = 1; }, d: () => { held.r = 1; }, ' ': () => swing('hit'), arrowup: () => swing('lob'), w: () => swing('lob'), arrowdown: () => swing('drop'), s: () => swing('drop') }[k]; if (!f) return;
  e.preventDefault(); document.activeElement?.blur?.(); if (e.repeat) return; f(); keyX = held.r - held.l; dragX = null;
});
addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') held.l = 0; if (k === 'arrowright' || k === 'd') held.r = 0; keyX = held.r - held.l; });
addEventListener('blur', () => { held.l = held.r = keyX = 0; });
// Sentuhan: seret untuk gerak, ketik untuk pukul
let tp = null; const gl = $('#gl');
gl.addEventListener('pointerdown', (e) => { if (body || (state !== 'run' && state !== 'count')) return; if (e.pointerType !== 'mouse' && !touched) { touched = true; $('#pad').hidden = false; } if (tp) { swing('hit', 0); return; } tp = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: m.p[0].x, t: performance.now(), far: 0 }; });
addEventListener('pointermove', (e) => { if (!tp || e.pointerId !== tp.id) return; const d = e.clientX - tp.x; tp.far = Math.max(tp.far, Math.abs(d)); if (tp.far > 8) { const x = tp.x0 + d * 11 / Math.min(innerWidth, 620); dragX = Math.max(-W - 0.35, Math.min(W + 0.35, x)); if (dragX !== x) { tp.x0 = dragX; tp.x = e.clientX; } } });
const lift = (e) => { if (!tp || e.pointerId !== tp.id) return; if (e.type === 'pointerup' && tp.far <= 8 && performance.now() - tp.t < 300) swing('hit', 0); tp = null; dragX = null; }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
for (const [id, k] of [['#bHit', 'hit'], ['#bLob', 'lob'], ['#bDrop', 'drop']]) { $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); swing(k, 0); }); $(id).addEventListener('click', (e) => { if (e.detail === 0) swing(k, 0); }); }
document.addEventListener('contextmenu', (e) => { if (state === 'run') e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); return; } if (state !== 'menu') awake(true); if (body) pose.openCamera(video).catch((e) => console.warn(e)); });
for (const k of ['w', 'l', 't']) for (const r of document.querySelectorAll(`[name=${k}]`)) { r.checked = r.value === String(cfg[k]); r.onchange = () => pick(k, k === 't' ? +r.value : r.value); }
$('#nama').value = store.get('n', ''); $('#nama').oninput = () => store.set('n', $('#nama').value);
$('#bBody').disabled = $('#bKeys').disabled = false; $('#bBody').onclick = startBody; $('#bKeys').onclick = () => { body = false; audio.camera(false); begin(); }; $('#bAgain').onclick = again; $('#bNet').onclick = () => openLobby(); $('#bRoom').onclick = () => connect(); $('#bLeave').onclick = menu; $('#bNBody').onclick = startBody; $('#bNKeys').onclick = () => { body = false; start(); };
$('#lForm').onsubmit = (e) => { e.preventDefault(); const c = $('#kod').value.replace(/\D/g, ''); if (c.length === 5) { $('#kod').blur(); connect(c); } else text('#lMsg', 'Kod ada lima nombor.'); };
 $('#bNext').onclick = () => { pick('l', ORDER[ORDER.indexOf(cfg.l) + 1]); again(); }; $('#bMenu').onclick = $('#bQuit').onclick = menu; $('#bCancel').onclick = () => bail(); $('#bPause').onclick = () => pause(); $('#bResume').onclick = resume;
if (!available) $('#bNet').remove(); if (PHONE) $('#bNKeys').textContent = 'Guna sentuhan'; if (lite) { $('#bNBody').remove(); $('#bNKeys').className = 'go'; $('#bBody').remove(); $('#bKeys').className = 'go'; $('#bKeys').textContent = 'Mula main'; } else if (PHONE) $('#bKeys').textContent = 'Main guna sentuhan';
note(PHONE ? (lite ? 'Seret jari untuk gerak. Tekan Pukul apabila bulu tangkis sampai.' : 'Guna badan: sandarkan telefon setinggi pinggang, berdiri 2 hingga 3 meter di depannya. Video tidak keluar dari telefon ini.') : '← → gerak, Space pukul, ↑ lob, ↓ drop, P jeda, M senyap.' + (lite ? '' : ' Untuk guna badan, berdiri 2 hingga 3 meter dari kamera. Video tidak keluar dari komputer ini.'));

// ---------- Badan ----------
let lastHand = 1, aspect = 0, seen = false, revived = 0, revivedAt = 0, reviving = false, errs = 0, rate = [0, 0, 0], ready = false, lost = 0;
function bodyFail(t) { menu(); note(t); }
async function revive() { // gambar kamera beku: buka semula tanpa mengganggu permainan
  if (reviving) return; reviving = true; if (performance.now() - revivedAt > 30000) revived = 0; revivedAt = performance.now(); const my = token;
  try { if (++revived > 4) return bodyFail(`Gambar kamera asyik beku. Tutup aplikasi lain yang guna kamera, muat semula halaman, kemudian cuba lagi. (Kod: beku-${video.readyState})`); pose.closeCamera(video); await pose.openCamera(video); if (my !== token && state === 'menu') pose.closeCamera(video); }
  catch (e) { console.error(e); if (my === token) bodyFail(`Kamera terputus. Muat semula halaman dan cuba lagi. (Kod: buka-${e.name || 'ralat'})`); } finally { reviving = false; }
}
function readBody(now) {
  if (!body || !video.srcObject) return; if (!reviving && pose.frozen(video, now)) { revive(); return; }
  if (state === 'calib' && ready) { pose.drawPreview($('#calib canvas'), video, lm); if (now - rate[0] > 1000) { const s = (now - rate[0]) / 1000; text('#calDiag', rate[0] ? `Kamera ${Math.round((pose.stat.frames - rate[1]) / s)}/s, pengesan ${Math.round((pose.stat.det - rate[2]) / s)}/s` : ''); rate = [now, pose.stat.frames, pose.stat.det]; } }
  let r; try { r = pose.detect(video, now); if (r !== undefined) errs = 0; } catch (e) { console.error(e); if (++errs > 5) bodyFail(`Pengesan badan terhenti. Muat semula halaman dan cuba lagi. (Kod: kesan-${e.name || 'ralat'})`); return; }
  if (r === undefined) return; lm = r; if (!seen) { seen = true; store.set('try', 0); }
  const as = video.videoWidth / video.videoHeight; if (aspect && Math.abs(as - aspect) > 0.05) { gest.reset(); pause('Skrin berpusing. Berdiri diam sekejap.'); } aspect = as; G = gest.feed(lm, now / 1000, as);
  if (state === 'calib') { ready = true; text('#calMsg', G.hint || 'Sedia!'); $('#calBar i').style.width = G.progress * 100 + '%'; if (G.calibrated) start(); else if (G.hint) say(G.hint); return; }
  pose.drawPreview($('#cam canvas'), video, lm); $('#cam u i').style.width = Math.min(1, G.power) * 100 + '%'; text('#cam b', G.visible ? 'Nampak' : 'Tak nampak'); if (state === 'pause' && auto) text('#pMsg', G.hint || 'Sedia!');
  if (state === 'run') { lost = G.visible ? 0 : lost + 1; if (lost > 12) { lost = 0; pause('Masuk balik ke depan kamera untuk sambung.'); return; } if (G.swing) { if (G.swing.hand === lastHand) me.hand(lastHand); lastHand = G.swing.hand; swing(G.swing.kind, G.swing.aim); } }
  else if (state === 'pause' && auto && !(net?.on && !net.stop[0]) && G.visible && G.calibrated) { if (++back > 18) resume(); }
  else if (state === 'over' && !$('#over').hidden && performance.now() - overAt > 3500 && G.hands >= 1) again();
}

// ---------- Permainan ----------
const WHY = { keluar: 'Keluar!', jaring: 'Kena jaring!' };
function events() {
  const live = state === 'run'; for (const e of m.ev.splice(0)) {
    const r = e.who ? foe : me;
    if (e.type === 'serve') { me.mood = foe.mood = null; if (live) { board(); text('#rally', ''); hint = 0; } }
    if (e.type === 'swing') { r.swing(e.kind); if (net?.on && !e.who) net.link.send({ k: 'w', s: e.kind }); if (live) audio.play('swing'); }
    if (e.type === 'hit') { r.contact(e.kind === 'smash' ? 'smash' : e.y > 1.3 ? 'over' : 'under'); court.burst(e.x, e.y, e.z, e.kind === 'smash' ? 14 : 5, e.kind === 'smash' ? 4 : 2, e.kind === 'smash' ? ['#ff8a2e', '#ffd23e', '#fff'] : ['#ffffff'], 9, 0.35); if (!live) continue; audio.play(e.kind === 'smash' ? 'smash' : 'tok'); if (m.rally > 2) text('#rally', `Rali ${m.rally}`); if (e.kind === 'smash') { if (!CALM) shake = 0.25; if (!e.who) banner('Smash!', '', 700, true); } }
    if (e.type === 'net') { court.shakeNet = 1; if (live) audio.play('net'); }
    if (e.type === 'point') {
      court.burst(e.x, 0.1, e.z, 10, 2.4, ['#f2dcb8', '#fff3dc'], 9, 0.5); if (!live) continue; const w = e.who === 0; streak = w ? streak + 1 : 0; me.mood = body ? null : w ? 'cheer' : 'sad'; foe.mood = w ? 'sad' : 'cheer'; board(); const el = $('#pl' + e.who); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      audio.play('land'); setTimeout(() => audio.play(w ? 'point' : 'lost'), 160); if (w) court.joy = 1.4; if (e.kind === 'smash' && e.why === 'masuk') slow = 0.55; const [a, b] = m.score, lead = Math.max(a, b), gp = !e.over && lead >= m.target - 1 && a !== b;
      banner(w ? (e.rally > 11 ? 'Rali hebat!' : streak > 2 ? `${streak} mata berturut!` : 'Mata!') : WHY[e.why] || `Mata ${foeName()}`, w && WHY[e.why] ? `Pukulan ${foeName()} ${e.why === 'keluar' ? 'keluar' : 'kena jaring'}` : gp ? 'Mata penamat' : '', 1400, w); if (body) say(`${a} lawan ${b}`, true);
    }
  }
}
function step(dt) {
  if (state === 'count') { if (body && G) m.steer(m.p[0], { tx: Math.max(-W, Math.min(W, G.x)) }, dt); const b = Math.ceil(count); count -= dt; const a = Math.ceil(count); if (a < b) { if (a > 0) { text('#big', a); audio.play('count'); } else { text('#big', 'Main!'); audio.play('go'); if (body) say('Main!', true); setTimeout(() => text('#big', ''), 700); state = 'run'; audio.music(true); audio.soft(true); m.pt = 0; } } }
  if (state === 'run' || state === 'menu' || state === 'lobby') {
    m.step(dt, { mx: keyX, tx: body ? (G ? Math.max(-W, Math.min(W, G.x)) : null) : dragX }); events();
    if (state === 'run') { if (m.phase === 'serve' && m.server === 0) { hint += dt; if (hint > 0.6 && !$('#ban').classList.contains('on') || hint > 5) { hint = hint > 5 ? 1 : hint; banner('Servis!', body ? 'Hayun tangan' : PHONE || touched ? 'Tekan Pukul' : 'Tekan Space', 2500); if (body) say('Hayun untuk servis'); } } else if (m.rally && $('#ban strong').textContent === 'Servis!') $('#ban').classList.remove('on'); if (m.phase === 'over') finish(); }
  }
  me.live = body && G?.visible && (state === 'run' || state === 'count') ? G.pose || me.live : null; if (!body) me.hand(1);
  const b = m.ball, hold = m.phase === 'serve'; m.p[0].hold = hold && m.server === 0; m.p[1].hold = hold && m.server === 1;
  for (const [r, q, s] of [[me, m.p[0], 1], [foe, m.p[1], -1]]) { const dx = (b.p.x - q.x) * s, dz = (q.z - b.p.z) * s; r.lookY = b.live ? Math.max(-0.7, Math.min(0.7, -Math.atan2(dx, Math.max(1, dz)))) : 0; r.lookUp = b.live ? Math.max(-0.1, Math.min(0.5, Math.atan2(b.p.y - 1.5, Math.max(1.5, dz)))) : 0; if (state === 'over' || state === 'count') q.vx = q.vz = 0; r.update(dt, q); }
  court.update(dt, m, me, foe); if (state === 'over') { m.p[0].hold = m.p[1].hold = false; m.p[0].z += (HOME - m.p[0].z) * Math.min(1, dt * 4); } shake = Math.max(0, shake - dt); view(dt);
}
const cam = { p: null }; let vt = 0;
function view(dt) {
  const c = court.camera, wide = c.aspect > 1, mn = state === 'menu' || state === 'lobby' || state === 'calib', won = state === 'over' && me.mood === 'cheer', x = m.p[0].x; vt += dt; let P, T, f;
  if (mn) { P = wide ? [-4.6, 2.5, -3.6] : [-5.4, 3, -3.6]; T = wide ? [-0.2, 1.3, 2.6] : [0, 1.2, 2.4]; P[0] += Math.sin(vt * 0.15) * 0.7; f = wide ? 44 : 60; }
  else if (won) { P = [x + 0.4, 1.8, 0.5]; T = [x, 1.25, m.p[0].z]; f = wide ? 62 : 84; }
  else { const z = wide ? 11.2 : 13.2, y = wide ? 5.6 : 7.2, half = 3.9; f = Math.max(46, Math.min(78, 2 * Math.atan(half / c.aspect / (z - 4)) * 57.3)); P = [x * 0.38, y, z]; T = [x * 0.22, wide ? 0.9 : 0.2, wide ? -1.2 : -0.4]; }
  const k = cam.p && cam.mode === mn ? 1 - Math.exp(-dt * (won ? 3 : 5)) : 1; cam.mode = mn; if (!cam.p) { cam.p = [...P]; cam.t = [...T]; cam.f = f; } for (let i = 0; i < 3; i++) { cam.p[i] += (P[i] - cam.p[i]) * k; cam.t[i] += (T[i] - cam.t[i]) * k; } cam.f += (f - cam.f) * k;
  c.fov = cam.f; const s = shake * 0.35; c.position.set(cam.p[0] + (Math.random() - 0.5) * s, cam.p[1] + (Math.random() - 0.5) * s, cam.p[2]); c.lookAt(...cam.t); const w = innerWidth, h = innerHeight;
  if (mn) c.setViewOffset(w, h, wide ? -w * 0.2 : w * 0.04, wide ? 0 : h * 0.335, w, h); else if (won && !$('#over').hidden) c.setViewOffset(w, h, wide ? w * 0.2 : 0, wide ? 0 : h * 0.3, w, h); else if (c.view?.enabled) c.clearViewOffset(); c.updateProjectionMatrix();
}
const fit = () => court.resize(innerWidth, innerHeight); addEventListener('resize', fit); fit();
let last = 0, slowF = 0;
function frame(now) {
  requestAnimationFrame(frame); const real = Math.max(0.001, (now - last) / 1000 || 0.016); last = now;
  if (real < 3 && state !== 'calib') { slowF = real > 0.034 ? slowF + (real > 0.08 ? 6 : 1) : Math.max(0, slowF - 0.5); if (slowF > 60) { slowF = 0; if (court.lower()) fit(); } }
  readBody(now); if (state === 'calib') return; // semua tenaga untuk kamera & pengesan badan
  if (state !== 'pause') { let dt = Math.min(real, 0.1); if (slow > 0) { slow -= dt; dt *= 0.35; } while (dt > 1e-5) { const h = Math.min(dt, 0.034); step(h); dt -= h; } } court.render();
}
menu(); { const c = /^#bilik=(\d{5})$/.exec(location.hash); if (c && available) { history.replaceState(null, '', location.pathname + location.search); openLobby(c[1]); text('#lMsg', 'Tekan Masuk untuk jumpa lawan.'); } } step(0.016); requestAnimationFrame(frame);
if (__TEST__) globalThis.__game = { get net() { return net; }, get m() { return m; }, get state() { return state; }, set state(v) { state = v; }, step, court, me, foe, begin, menu, finish, LEVELS, setG(g) { G = g; body = true; } };
