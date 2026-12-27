# Badminton Kampung

Permainan badminton 3D gaya kartun, lawan komputer. Adik-beradik kepada Lari Kampung: watak, gelanggang dan pengesan badan yang sama.

```bash
npm install
npm run build   # -> dist/badminton-kampung.html (penuh, kamera), -lite.html (kekunci/sentuh) dan ../docs/badminton-kampung/
npm test        # fizik, mata, tahap lawan dan pengesanan hayunan
```

| Tindakan | Badan (kamera) | Sentuh | Kekunci |
|---|---|---|---|
| Gerak | Langkah ke tepi | Seret jari | ← → |
| Pukul / smash | Hayun tangan (dari atas) | Pukul | Space |
| Lob | Hayun dari bawah | Lob | ↑ |
| Drop | – | Drop | ↓ |
| Main lagi | Angkat dua tangan | | |

P = jeda, M = senyap. Gerak ke depan dan belakang adalah automatik. Pukul semasa bulu tangkis masih tinggi untuk smash. Mata: beza dua, had empat mata tambahan.

## Ubah suai

- `src/game.js` → `LEVELS`: laju, silap dan kebijaksanaan setiap lawan; `W`, `L`, `NET`: saiz gelanggang; `G`, `K`: graviti dan seretan
- `src/swing.js` → `TUNE`: kepekaan badan (`swing` lebih kecil = hayunan perlahan pun dikira; `gain` lebih besar = langkah kecil pun jauh)
- `src/rig.js` → `LOOKS`: watak, warna baju dan raket
- `src/court.js` → `decor()`: rumah, pokok, kerbau, ayam

## Kamera

Kamera perlukan HTTPS (GitHub Pages dari folder `/docs`) atau buka fail terus dalam Chrome di komputer. Berdiri 2 hingga 3 meter. Pengesanan berjalan dalam peranti; CSP menyekat semua sambungan ke luar.
