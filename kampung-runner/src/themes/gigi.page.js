import { readFileSync } from 'node:fs';
const img = (f) => 'data:image/png;base64,' + readFileSync(new URL(`../../../public/${f}`, import.meta.url)).toString('base64');
export default {
  id: 'lari-gigi', title: 'Lari Gigi Izznara', h1: 'Lari<br>Gigi',
  css: ":root{--red:#7d1234;--redD:#4a081d;--shade:58,6,24}#coins:after{border-radius:3px;width:.3em;height:.75em;background:linear-gradient(#fff 38%,#12a5b8 38%);box-shadow:none}#mid,#coins,#metres{color:#660920;text-shadow:0 0 3px #fff,0 0 3px #fff,0 2px 10px #fff}#coins:after{outline:2px solid #fff}@media(max-width:600px){#lead{display:none}#menu .logo{background:#660920;padding:8px 14px;border-radius:14px;width:190px}}#rest i{display:none}#podium .p1 i{background:#7d1234;color:#fff}#podium .p3 i{background:#f2bccb}#bar i{background:#ff9fb8}",
  lead: 'Tangkap berus gigi, elak gula-gula, lawan kuman.',
  search: 'A 3D endless runner game for children about dental health. The player runs through a giant mouth, a candy land and a clean town, dodging sweets and germs and collecting toothbrushes, with toothpaste shields, short tooth care tips and a top-three podium. Realistic photo-textured look, text in Malay, dental clinic branding.',
  chars: [['gigi', 'Si Gigi'], ['awang', 'Awang'], ['melur', 'Melur']],
  logo: `<img class="logo" alt="Izznara Dental Clinic" src="${img('izznara-logo-white.png')}">`,
  end: `<div id="brand"><img alt="Izznara Dental Clinic" src="${img('izznara-logo.png')}"><span>Jejawi dan Mergong<br><a href="https://wa.me/601170272360" target="_blank" rel="noopener">WhatsApp 011-7027 2360</a></span></div>`,
  moves: [['Langkah tepi', 'tukar lorong'], ['Lompat', 'atas coklat'], ['Tunduk', 'bawah gula-gula'], ['Lari setempat', 'untuk laju']],
};
