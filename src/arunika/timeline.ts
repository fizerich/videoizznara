// Semua masa dalam saat. Kalau diubah, ubah juga audio/generate_arunika.py.
export const FPS_A = 30;
export const DUR_A = 25;
export const GAP = 40;
export const PW = 830;
export const PH = 465;
/** Penjuru kiri-atas setiap panel dalam "halaman komik". */
export const PANELS = [
  {x: 0, y: 0},
  {x: PW + GAP, y: 0},
  {x: 0, y: PH + GAP},
  {x: PW + GAP, y: PH + GAP},
];
/** Kamera: t, panel, pusat x/y dalam panel, lebar pandangan (kecil = zoom masuk). */
export type Key = {t: number; p: number; x: number; y: number; w: number};
export const CAMERA: Key[] = [
  {t: 0, p: 0, x: 305, y: 222, w: 600},
  {t: 3.5, p: 0, x: 535, y: 205, w: 580},
  {t: 4.1, p: 0, x: 415, y: 232, w: 815},
  {t: 5.7, p: 0, x: 415, y: 232, w: 795},
  {t: 6.3, p: 1, x: 415, y: 232, w: 815},
  {t: 11.7, p: 1, x: 405, y: 235, w: 610},
  {t: 12.15, p: 2, x: 415, y: 232, w: 815},
  {t: 12.4, p: 2, x: 390, y: 200, w: 700},
  {t: 17.7, p: 2, x: 340, y: 165, w: 540},
  {t: 18.3, p: 3, x: 265, y: 165, w: 530},
  {t: 19.7, p: 3, x: 275, y: 165, w: 510},
  {t: 20.6, p: 3, x: 565, y: 275, w: 500},
  {t: 22.9, p: 3, x: 568, y: 272, w: 450},
  {t: 23.7, p: 3, x: 415, y: 232, w: 800},
  {t: 25, p: 3, x: 415, y: 232, w: 815},
];
