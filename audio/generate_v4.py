"""
Muzik latar + SFX video komik "Dah berus, masih ada?" (V4). Disintesis sendiri — bebas hak cipta.

  python3 audio/generate_v4.py        (perlu numpy + scipy)

Ceria & ringan: pluck/e-piano C-G-Am-F (100 BPM), bass, kick lembut + shaker.
Masa SFX dibaca terus dari src/v4/timeline.ts (dur setiap panel):
  - hentakan pada tajuk intro, whoosh setiap kali panel masuk,
  - chime pada setiap babak baharu dan pada CTA outro.
Output: public/audio/v4-music.wav
"""
import os
import re
import numpy as np
from scipy.signal import butter, lfilter
from scipy.io import wavfile

SR = 44100
FPS = 30
HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, '..', 'public', 'audio', 'v4-music.wav')
TL = open(os.path.join(HERE, '..', 'src', 'v4', 'timeline.ts')).read()
INTRO = int(re.search(r'INTRO4 = (\d+)', TL).group(1))
OUTRO = int(re.search(r'OUTRO4 = (\d+)', TL).group(1))
BABAK = []
for blk in re.split(r"\n  \{\n    title:", TL)[1:]:
    BABAK.append([int(x) for x in re.findall(r'dur: (\d+)', blk)])
TOTAL = INTRO + sum(sum(b) for b in BABAK) + OUTRO
DUR = TOTAL / FPS
rng = np.random.default_rng(11)
N = int(SR * DUR)

BPM = 100
BEAT = 60 / BPM
BAR = BEAT * 4


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def lp(x, c, o=2):
    b, a = butter(o, c / (SR / 2), 'low')
    return lfilter(b, a, x)


def place(buf, sig, at, pan=0.0):
    i = int(at * SR)
    if i < 0 or i >= buf.shape[1]:
        return
    j = min(buf.shape[1], i + len(sig))
    s = sig[: j - i]
    buf[0, i:j] += s * (1 - max(0, pan))
    buf[1, i:j] += s * (1 + min(0, pan))


def epiano(freq, dur=1.2, amp=0.2):
    n = int(dur * SR)
    t = np.arange(n) / SR
    mod = np.sin(2 * np.pi * freq * 2 * t) * 1.4 * np.exp(-t / 0.18)  # FM lembut
    x = np.sin(2 * np.pi * freq * t + mod) * np.exp(-t / 0.55)
    x += 0.25 * np.sin(2 * np.pi * freq * 2 * t) * np.exp(-t / 0.2)
    x[: int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR))
    return x * amp


def bell(freq, dur=2.2, amp=0.22):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * freq * m * t) * g * np.exp(-t / d)
            for m, g, d in ((1, 1, 1.4), (2.76, 0.35, 0.5), (5.4, 0.15, 0.2), (2, 0.3, 0.9)))
    return x * amp


def pad(freqs, dur, amp=0.07):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for f in freqs:
        for d in (-0.004, 0.0, 0.005):
            x += np.sin(2 * np.pi * f * (1 + d) * t + rng.random() * 6.28)
            x += 0.3 * np.sin(2 * np.pi * f * 2 * (1 + d) * t)
    x = lp(x / (len(freqs) * 3), 2200)
    a = np.minimum(1, np.arange(n) / (0.9 * SR))
    r = np.minimum(1, (n - np.arange(n)) / (0.9 * SR))
    return x * a * r * amp * 3


def bass(freq, dur, amp=0.22):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * freq * t) + 0.2 * np.sin(2 * np.pi * freq * 2 * t)
    env = np.minimum(1, t / 0.03) * np.exp(-t / (dur * 0.9))
    return x * env * amp


def reverb(buf, wet=0.28):
    """Gema ringkas (beberapa delay + low-pass) untuk rasa ruang."""
    out = buf.copy()
    for ch in (0, 1):
        for k, (d, g) in enumerate(((0.043, 0.5), (0.071, 0.4), (0.109, 0.3), (0.163, 0.22), (0.241, 0.15))):
            d += 0.004 * ch
            i = int(d * SR)
            out[ch, i:] += lp(buf[ch], 3500)[: buf.shape[1] - i] * g * wet
    return out




def kick(amp=0.35):
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    f = 50 + 90 * np.exp(-t / 0.03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.09) * amp


def shaker(amp=0.05):
    n = int(0.07 * SR)
    x = rng.standard_normal(n)
    b, a = butter(2, 6000 / (SR / 2), 'high')
    return lfilter(b, a, x) * np.exp(-np.arange(n) / SR / 0.02) * amp


def whoosh(amp=0.22, d=0.42):
    n = int(d * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n)
    out = np.zeros(n)
    for k in range(8):   # sapuan band-pass naik
        s, e = k * n // 8, (k + 1) * n // 8
        c = 500 + 5000 * (k / 7)
        b, a = butter(2, [c * 0.7 / (SR / 2), min(0.99, c * 1.3 / (SR / 2))], 'band')
        out[s:e] = lfilter(b, a, x)[s:e]
    env = np.sin(np.pi * t / d) ** 2
    return out * env * amp


def impact(amp=0.5):
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    f = 40 + 120 * np.exp(-t / 0.05)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.25)
    x += lp(rng.standard_normal(n), 1500) * np.exp(-t / 0.08) * 0.6
    return x * amp


CHORDS = [
    (36, [60, 64, 67, 72]),
    (43, [59, 62, 67, 71]),
    (45, [57, 60, 64, 69]),
    (41, [57, 60, 65, 69]),
]
ARP = [0, 2, 1, 3, 2, 1, 3, 2]

buf = np.zeros((2, N))
music_from = 0.75  # muzik penuh selepas hentakan tajuk
nbar = int(np.ceil(DUR / BAR)) + 1
for b in range(nbar):
    root, notes = CHORDS[b % 4]
    t0 = music_from + b * BAR
    place(buf, pad([midi(n) for n in notes[:3]], BAR + 0.8, 0.05), t0)
    for q in range(4):
        place(buf, bass(midi(root), BEAT * 0.9, 0.17), t0 + q * BEAT)
        if q in (0, 2):
            place(buf, kick(0.28), t0 + q * BEAT)
        place(buf, shaker(0.045), t0 + q * BEAT + BEAT / 2, pan=0.3)
        place(buf, shaker(0.025), t0 + q * BEAT, pan=-0.3)
    for k, idx in enumerate(ARP):
        place(buf, epiano(midi(notes[idx] + 12), 0.8, 0.11 + (0.03 if k % 4 == 0 else 0)),
              t0 + k * BEAT / 2, pan=-0.25 + 0.5 * (k % 2))

# --- SFX ikut visual ---
place(buf, whoosh(0.25), 0 / FPS)
place(buf, impact(0.5), 12 / FPS)                 # "MASIH ADA?" hentak
place(buf, whoosh(0.2), 22 / FPS)                 # kad panel naik
place(buf, bell(midi(84), 1.4, 0.1), 48 / FPS)    # lencana
place(buf, whoosh(0.3, 0.5), 78 / FPS)            # tirai keluar
f = INTRO
for i, beats in enumerate(BABAK):
    for j, d in enumerate(beats):
        if j == 0:
            place(buf, bell(midi([76, 79, 81, 84][i % 4]), 1.6, 0.11), f / FPS)
        place(buf, whoosh(0.2), f / FPS - 0.05, pan=0.3 if (i * 3 + j) % 2 else -0.3)
        f += d
OUT_T = f / FPS
place(buf, pad([midi(n) for n in (60, 64, 67, 72)], 3.6, 0.1), OUT_T)
for i, n in enumerate((72, 76, 79, 84)):
    place(buf, bell(midi(n), 2.0, 0.12), OUT_T + 0.75 + i * 0.07, pan=-0.2 + 0.13 * i)

buf = reverb(buf, 0.22)
t = np.arange(N) / SR
buf *= np.minimum(1, (DUR - t) / 1.8)
buf *= 0.85 / np.max(np.abs(buf))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
wavfile.write(OUT, SR, (buf.T * 32767).astype(np.int16))
print('OK', os.path.abspath(OUT), f'{DUR:.2f}s', TOTAL, 'frame')
