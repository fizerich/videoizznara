# Lari Kampung & Lari Gigi

Dua permainan lari 3D dalam pelayar, dikawal dengan badan melalui webcam atau kamera telefon. Satu enjin, dua tema:

- **Lari Kampung**: kampung, sawah padi, pantai
- **Lari Gigi** (Izznara Dental Clinic): dalam mulut, dunia gula-gula, pekan senyum. Kutip berus gigi, epal = nyawa, ubat gigi = perisai 6 saat, tip penjagaan gigi semasa rehat

```bash
npm install
npm run build   # -> dist/<permainan>.html (penuh), -lite.html (kekunci/sentuh sahaja) dan ../docs/
npm test        # ujian pengesanan gerakan
```

Setiap `dist/<permainan>.html` ialah satu fail lengkap (~12.5 MB, tidak perlu internet). Klik dua kali untuk buka dalam Chrome atau Edge, atau muat naik ke mana-mana hos HTTPS.

| Gerakan | Kekunci | Kesan |
|---|---|---|
| Langkah ke tepi | ← → | Tukar lorong |
| Lompat | ↑ / Space | Lompat batang kelapa, bakul durian |
| Tunduk / cangkung | ↓ | Lalu bawah kain batik, jaring |
| Lari setempat | – | Laju ikut rentak kaki: diam, jalan, lari, pecut |
| Angkat dua tangan | Enter | Main lagi |

P = jeda, M = senyap.

**Mod:** *Sampai penamat* (3 tahap, kira-kira 3 minit; 1–3 bintang ikut baki nyawa, +100 markah setiap bintang) atau *Tanpa henti* (makin laju sampai nyawa habis). Papan markah berasingan.

## Telefon (kamera selfie)

Kamera hanya dibenarkan melalui HTTPS. `npm run build` turut menulis `../docs/lari-kampung/` dan `../docs/lari-gigi/` untuk GitHub Pages: Settings → Pages → Deploy from a branch → pilih branch, folder `/docs`.
Buka pautan dalam Safari (iOS 16.4+) atau Chrome, sandarkan telefon tegak setinggi pinggang, berdiri 2–3 m. Arahan disebut dengan suara jika telefon ada suara Melayu/Indonesia. Untuk skrin besar, cermin skrin telefon ke TV.

## Ubah suai

- `src/gestures.js` → `TUNE`: kepekaan gerakan (`laneEnter`, `jump`, `squat`; lebih kecil = lebih peka)
- `src/world.js` → `stage()`: laju, panjang tahap, rehat, jarak halangan
- `src/themes/gigi.js`: tip gigi (`tips`), halangan (`OBST`), warna suasana (`BIOMES`), hiasan
- `src/themes/gigi.page.js`: tajuk, warna jenama, nombor WhatsApp, cawangan
- `src/themes/*-props.js`: model 3D (dibina dengan kod; `T('plank', …)` memberi tekstur foto). Tema baharu = salin tiga fail tema dan daftar dalam `build.mjs`

## Dua gaya

Gaya utama ialah **animasi** (`src/toon.js`: watak chibi, Si Gigi, langit kartun). Gaya realistik lama masih boleh dibina dengan `node build.mjs --real` dan hanya ditulis ke `dist/`.

## Aset realistik (hanya untuk `--real`)

Fail siap dalam `assets/` (3.8 MB) dan dibina semula hanya jika mahu tukar rupa:

- `tools/build-characters.py`: Awang & Melur (warna baju, nombor, warna tudung, ekspresi) daripada MakeHuman / MPFB2, aset CC0
- `tools/build-textures.py`: tanah, papan, genting, rumput, asfalt dan langit daripada Poly Haven, CC0
- `src/real.js`: bahan, daun, air, langit; `src/human.js`: animasi larian. Telefon guna mod ringan secara automatik

## Privasi

Pengesanan badan (MediaPipe Pose) berjalan dalam peranti. CSP dalam fail menyekat semua sambungan ke luar, termasuk log penggunaan MediaPipe. Markah disimpan dalam `localStorage` sahaja.
