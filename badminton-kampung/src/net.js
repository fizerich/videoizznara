// Dua peranti: saluran data WebRTC terus antara dua pelayar. Pelayan PeerJS hanya memperkenalkan kedua-duanya.
// Yang dihantar: nama, watak, kedudukan dan pukulan. Video kamera tidak pernah dihantar.
import { Peer } from 'peerjs';
import qrcode from 'qrcode-generator';

const PRE = 'izz-bk-', OPT = __PEER__ || {};
export const available = !!globalThis.RTCPeerConnection;
export function qr(url) { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); }
const digits = () => String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000);
const WHY = { 'peer-unavailable': 'Bilik itu tidak dijumpai. Semak kod, dan pastikan lawan masih di skrin bilik.', 'browser-incompatible': 'Pelayar ini tidak menyokong main dua peranti.', network: 'Tiada sambungan ke pelayan bilik. Semak internet, kemudian cuba lagi.' };

/** on: {code, open, msg, lost(teks)} */
export class Link {
  constructor(on) { this.on = on; this.peer = null; this.conn = null; this.dead = false; this.heard = 0; }
  fail(t) { if (this.dead) return; this.close(); this.on.lost(t); }
  setup(id) {
    const p = this.peer = id ? new Peer(id, OPT) : new Peer(OPT); p.on('disconnected', () => { if (!this.dead && !p.destroyed && !this.conn?.open) setTimeout(() => { if (!this.dead && !p.destroyed) p.reconnect(); }, 1500); });
    p.on('error', (e) => { if (this.dead) return; if (e.type === 'unavailable-id' && this.host) { p.destroy(); this.open(); return; } if (this.conn?.open) return console.warn(e.type); this.fail(WHY[e.type] || WHY.network); }); return p;
  }
  open() { this.host = true; const c = digits(), p = this.setup(PRE + c); p.on('open', () => this.on.code(c)); p.on('connection', (k) => { if (this.conn) { k.on('open', () => k.close()); return; } this.wire(k); }); }
  join(code) { this.host = false; const p = this.setup(); p.on('open', () => { if (!this.conn) this.wire(p.connect(PRE + code, { reliable: true, serialization: 'json' })); }); }
  wire(k) {
    this.conn = k; this.timer = setTimeout(() => { if (k.open) return; if (this.host) { this.conn = null; k.close(); } else this.fail('Tak dapat sambung. Cuba guna WiFi yang sama pada kedua-dua peranti.'); }, 20000);
    k.on('open', () => { clearTimeout(this.timer); this.heard = performance.now(); this.beat = setInterval(() => this.send({ k: 'p' }), 1000); this.on.open(); });
    k.on('data', (d) => { this.heard = performance.now(); if (d?.k === 'b') { this.fail('Lawan sudah keluar.'); return; } if (d && typeof d === 'object' && d.k !== 'p') this.on.msg(d); });
    k.on('close', () => { if (this.conn === k) this.fail('Lawan sudah keluar.'); }); k.on('error', (e) => console.warn(e));
  }
  get quiet() { return this.conn?.open ? (performance.now() - this.heard) / 1000 : 0; }
  send(o) { if (this.conn?.open) try { this.conn.send(o); } catch (e) { console.warn(e); } }
  close() { if (this.dead) return; this.send({ k: 'b' }); this.dead = true; clearTimeout(this.timer); clearInterval(this.beat); const p = this.peer; const k = this.conn; setTimeout(() => { k?.close(); p?.destroy(); }, 300); }
}
