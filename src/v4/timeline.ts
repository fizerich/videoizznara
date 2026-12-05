// Komik "Dah berus, masih ada?" -> video pendek 9:16 (TikTok / YouTube Shorts) @30fps
export const FPS4 = 30;
export const INTRO4 = 90;
export const OUTRO4 = 180;

export type Beat = {
  img: string; // fail dalam public/scaling/
  w: number; // saiz asal (px) selepas crop_scaling.py
  h: number;
  dur: number; // frame
  nota?: string; // pelekat nota (tulisan tangan)
};

export type Babak = {title: string; beats: Beat[]};

export const BABAK: Babak[] = [
  {
    title: 'Dah berus, masih ada?',
    beats: [
      {img: 'p01', w: 967, h: 532, dur: 105},
      {img: 'p02', w: 612, h: 530, dur: 85},
      {img: 'p02b', w: 330, h: 530, dur: 55},
    ],
  },
  {
    title: 'Scaling buat apa?',
    beats: [
      {img: 'p03', w: 967, h: 532, dur: 110, nota: 'Plak mengeras → karang gigi'},
      {img: 'p04', w: 655, h: 530, dur: 95},
      {img: 'p04b', w: 287, h: 530, dur: 60, nota: 'Berus biasa tak boleh tanggalkan'},
    ],
  },
  {
    title: 'Scaling tu sakit ke?',
    beats: [
      {img: 'p05', w: 612, h: 530, dur: 90},
      {img: 'p05b', w: 330, h: 530, dur: 55},
      {img: 'p06', w: 967, h: 530, dur: 125, nota: 'Tak selesa? Beritahu doktor'},
    ],
  },
  {
    title: 'Nak semak slot?',
    beats: [
      {img: 'p07', w: 967, h: 530, dur: 105, nota: 'Berus + bersihkan celah gigi'},
      {img: 'p08', w: 967, h: 530, dur: 110, nota: 'WhatsApp untuk tanya slot'},
    ],
  },
];

export const babakDur = (b: Babak) => b.beats.reduce((a, x) => a + x.dur, 0);
export const babakStart = (i: number) => INTRO4 + BABAK.slice(0, i).reduce((a, b) => a + babakDur(b), 0);
export const OUTRO_START = babakStart(BABAK.length);
export const TOTAL4 = OUTRO_START + OUTRO4;

export const CAWANGAN = [
  {nama: 'Mergong, Alor Setar', tel: '016-723 9772'},
  {nama: 'Jejawi, Perlis', tel: '011-1192 2177'},
];

export const K = {
  maroon: '#660920',
  maroonDark: '#3f0513',
  blush: '#f7eef0',
  blush2: '#efdde1',
  pink: '#e7c9cf',
  gold: '#f2cf6b',
  ink: '#2a1016',
  cream: '#fffaf2',
};
export const FONT = {
  head: 'Oswald, sans-serif',
  body: 'Inter, sans-serif',
  hand: 'Caveat, cursive',
};
