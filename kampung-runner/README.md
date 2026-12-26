# Lari Kampung

Permainan lari 3D dalam pelayar, dikawal dengan badan melalui webcam. Tiga suasana: kampung, sawah padi, pantai.

```bash
npm install
npm run build   # -> dist/lari-kampung.html (penuh) dan dist/lari-kampung-lite.html (kekunci/sentuh sahaja)
npm test        # ujian pengesanan gerakan
```

`dist/lari-kampung.html` ialah satu fail lengkap (~12 MB, tidak perlu internet). Klik dua kali untuk buka dalam Chrome atau Edge, atau muat naik ke mana-mana hos HTTPS.

| Gerakan | Kekunci | Kesan |
|---|---|---|
| Langkah ke tepi | ← → | Tukar lorong |
| Lompat | ↑ / Space | Lompat batang kelapa, bakul durian |
| Tunduk / cangkung | ↓ | Lalu bawah kain batik, jaring |
| Lari setempat | – | Lari laju (berdiri diam = 60% laju) |
| Angkat dua tangan | Enter | Main lagi |

P = jeda, M = senyap.

## Telefon (kamera selfie)

Kamera hanya dibenarkan melalui HTTPS. `npm run build` turut menulis `../docs/lari-kampung/index.html` untuk GitHub Pages: Settings → Pages → Deploy from a branch → pilih branch, folder `/docs`.
Buka pautan dalam Safari (iOS 16.4+) atau Chrome, sandarkan telefon tegak setinggi pinggang, berdiri 2–3 m. Arahan disebut dengan suara jika telefon ada suara Melayu/Indonesia. Untuk skrin besar, cermin skrin telefon ke TV.

## Ubah suai

- `src/gestures.js` → `TUNE`: kepekaan gerakan (`laneEnter`, `jump`, `squat`; lebih kecil = lebih peka)
- `src/world.js` → `stage()`: laju, panjang tahap, rehat, jarak halangan; `OBST`: jenis halangan setiap suasana
- `src/props.js`: semua model 3D (dibina dengan kod, tiada fail luar)

## Privasi

Pengesanan badan (MediaPipe Pose) berjalan dalam peranti. CSP dalam fail menyekat semua sambungan ke luar, termasuk log penggunaan MediaPipe. Markah disimpan dalam `localStorage` sahaja.
