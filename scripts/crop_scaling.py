"""Potong panel komik 'Dah berus, masih ada?' -> public/scaling/pNN.png (upscale 2.5x + tajam)."""
import os
from PIL import Image, ImageFilter
HERE = os.path.dirname(__file__)
SRC = os.path.join(HERE, '..', 'public', 'scaling', 'komik-asal.jpg')
OUT = os.path.join(HERE, '..', 'public', 'scaling')
# (nama, x0, y0, x1, y1) dalam koordinat imej asal 1060x1838 (dalam bingkai, tanpa garisan)
P = [
    ('p01', 50, 207, 437, 420),
    ('p02', 50, 444, 295, 656), ('p02b', 305, 444, 437, 656),
    ('p03', 570, 207, 957, 420),
    ('p04', 570, 444, 832, 656), ('p04b', 842, 444, 957, 656),
    ('p05', 50, 1116, 295, 1328), ('p05b', 305, 1116, 437, 1328),
    ('p06', 50, 1353, 437, 1565),
    ('p07', 570, 1116, 957, 1328),
    ('p08', 570, 1353, 957, 1565),
]
im = Image.open(SRC).convert('RGB')
for name, *box in P:
    c = im.crop(tuple(box))
    c = c.resize((c.width * 5 // 2, c.height * 5 // 2), Image.LANCZOS)
    c = c.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))
    c.save(os.path.join(OUT, name + '.png'))
    print(name, c.size)
