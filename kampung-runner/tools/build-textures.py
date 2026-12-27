"""Tekstur dunia & langit daripada Poly Haven (CC0) -> assets/.
python3 tools/build-textures.py <folder tekstur 1k + langit .hdr> assets/
detail.webp: jalur menegak lapisan 512px; warna dibahagi purata (kelabu tengah = warna asal bucu), alfa tidak digunakan.
height.webp: ketinggian lapisan yang sama."""
import sys, numpy as np
from PIL import Image
IN, OUT = sys.argv[1:3]
L = ['soil', 'grass', 'sand', 'plank', 'deck', 'bark', 'roof', 'thatch', 'plaster', 'asphalt', 'pave', 'mud']; S = 512
col = np.zeros((S * len(L), S, 3), np.uint8); hgt = np.zeros((S * len(L), S), np.uint8)
for i, n in enumerate(L):
    a = np.asarray(Image.open(f'{IN}/{n}.jpg').convert('RGB').resize((S, S), Image.LANCZOS)).astype(float) / 255; m = (a ** 2.2).mean((0, 1)); lum = m @ [.3, .59, .11]
    r = a ** 2.2 / (m * .75 + lum * .25); col[i * S:(i + 1) * S] = np.clip((np.clip(r / 3, 0, 1)) ** (1 / 2.2) * 255, 0, 255)  # nisbah 0..3
    h = np.asarray(Image.open(f'{IN}/{n}_h.jpg').convert('F').resize((S, S), Image.LANCZOS)); lo, hi = np.percentile(h, [1, 99]); hgt[i * S:(i + 1) * S] = np.clip((h - lo) / max(hi - lo, 1e-6), 0, 1) * 255
Image.fromarray(col).save(f'{OUT}/detail.webp', quality=78, method=6); Image.fromarray(hgt).save(f'{OUT}/height.webp', quality=70, method=6)
def hdr(p):
    b = open(p, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); d = b[i:j].split(); h, w = int(d[1]), int(d[3]); p = j + 1; o = np.zeros((h, w, 4), np.uint8); D = np.frombuffer(b, np.uint8)
    for y in range(h):
        p += 4
        for c in range(4):
            x = 0
            while x < w:
                n = int(D[p]); p += 1
                if n > 128: n -= 128; o[y, x:x + n, c] = D[p]; p += 1
                else: o[y, x:x + n, c] = D[p:p + n]; p += n
                x += n
    return o[..., :3].astype(float) * (2.0 ** (o[..., 3:].astype(float) - 136))
for i, view in enumerate((.5, .5, .06)): # sudut matahari dari arah larian
    a = hdr(f'{IN}/sky{i}.hdr'); H, W = a.shape[:2]; l = a @ [.2, .7, .1]; y, x = np.unravel_index(l.argmax(), l.shape); print('langit', i, 'matahari u,v', round(x / W, 3), round(y / H, 3), 'purata', a[:H // 2].mean((0, 1)).round(2))
    a = np.roll(a, int(W * (.5 + view)) - x, 1)
    l = a @ [.2, .7, .1]; e = (.42, .42, .5)[i] / np.percentile(l[H // 4:H // 2, W // 3:W * 2 // 3], 60); t = a * e; t = np.clip((t * (2.51 * t + .03)) / (t * (2.43 * t + .59) + .14), 0, 1) ** (1 / 2.2)
    Image.fromarray((t[: H * 56 // 100] * 255).astype(np.uint8)).save(f'{OUT}/sky{i}.webp', quality=84, method=6)
