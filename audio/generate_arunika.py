"""Runut bunyi 25s "Raka & Momo": suara + muzik + SFX disintesis -> public/arunika/mix.wav
Masa mesti sepadan dengan src/arunika/timeline.ts. Perlu numpy, scipy, soundfile."""
import os
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR, D = 48000, 25
A = os.path.join(os.path.dirname(__file__), '..', 'public', 'arunika')
rng = np.random.default_rng(7)
music, sfx, vo = (np.zeros((SR*D, 2)) for _ in range(3))

def filt(x, f, kind, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def T(d): return np.arange(int(SR*d))/SR
def put(bus, x, t, g=1., pan=0.):
    i = int(t*SR); x = x[:max(0, len(bus)-i)]
    bus[i:i+len(x), 0] += x*g*np.sqrt((1-pan)/2)*1.414
    bus[i:i+len(x), 1] += x*g*np.sqrt((1+pan)/2)*1.414
def hz(m): return 440*2**((m-69)/12)
def gong(m, d=1.6):   # gamelan / kalimba
    t = T(d); f = hz(m)
    return (np.sin(2*np.pi*f*t)*np.exp(-3*t)+.35*np.sin(2*np.pi*2.76*f*t)*np.exp(-8*t)+.12*np.sin(2*np.pi*5.4*f*t)*np.exp(-18*t))*np.minimum(1, t/.003)
def pizz(m, d=.35):
    t = T(d); f = hz(m)
    return sum(np.sin(2*np.pi*f*k*t)/k**1.4*np.exp(-(9+4*k)*t) for k in range(1, 6))*np.minimum(1, t/.002)
def pad(notes, d):
    t = T(d); x = sum(np.sin(2*np.pi*hz(n)*t+np.sin(2*np.pi*.4*t+n)*.8)+.3*np.sin(4*np.pi*hz(n)*t) for n in notes)
    return x*np.minimum(1, t/.8)*np.minimum(1, (d-t)/.5)

# --- MUZIK (120 BPM, pentatonik) ---
put(music, pad([50, 57, 62, 66], 6.2), 0, .035)
for i, n in enumerate([74, 78, 81, 86, 83, 81, 78, 81, 74, 76, 78, 83]):
    put(music, gong(n), i*.5, .13, .4*(-1)**i)
bass = [50, None, 57, None, 53, None, 57, 56]          # langkah mengendap
for i in range(23):
    n = bass[i % 8]
    if n: put(music, pizz(n), 6+i*.25, .30)
    elif i % 4 == 3: put(music, pizz(74+(i % 3)*3, .2), 6+i*.25, .09, .4)
# 12-14.6s: muzik berhenti (kejutan), kemudian masuk semula
for i in range(17):
    n = [45, None, 45, 48, 51, None, 48, 44][i % 8]
    if n: put(music, pizz(n, .3), 14.75+i*.1912, .26)
for i in range(18):                                     # Raka vs Momo, makin jarang
    n = [50, None, 53, None, 56, None, 53, None][i % 8]
    if n: put(music, pizz(n), 18+i*.25, .28-.006*i)
for i, n in enumerate([62, 66, 69, 74]): put(music, pizz(n, .5), 23.3+i*.16, .24)
put(music, gong(86, 1.3), 23.98, .2); put(music, pizz(50, .6), 23.98, .4)

# --- SFX ---
def noise(d): return rng.standard_normal(int(SR*d))
def whoosh(d=.55):
    t = T(d)/d; return filt(noise(d), [500, 3800], 'band')*np.sin(np.pi*t)**2.5
for c in (6.0, 12.0, 18.0): put(sfx, whoosh(), c-.3, .20)
wind = filt(noise(D), 420, 'low'); wind *= .5+.5*np.sin(2*np.pi*.13*np.arange(len(wind))/SR)**2
put(sfx, wind, 0, .035)
def bird(f0, k):
    out = []
    for j in range(k):
        t = T(.09); out += [np.sin(2*np.pi*(f0*t+(900 if j % 2 else -700)*t*t*4))*np.sin(np.pi*t/.09)**2, np.zeros(int(.05*SR))]
    return np.concatenate(out)
for t, f, k, p in [(.3, 3100, 4, .6), (2.2, 3600, 3, -.5), (5.1, 2900, 3, .7), (22.1, 3300, 3, .6)]: put(sfx, bird(f, k), t, .035, p)
def chew():
    x = np.zeros(int(.2*SR))
    for _ in range(7):
        i = rng.integers(0, int(.11*SR)); n = noise(.035)*np.exp(-np.linspace(0, 7, int(.035*SR))); x[i:i+len(n)] += n*rng.uniform(.4, 1)
    t = T(.2); return filt(x, [350, 4200], 'band')+.25*np.sin(2*np.pi*(150-200*t)*t)*np.exp(-25*t)
for i in range(16): put(sfx, chew(), 6.45+i*.34, .16 if i > 1 else .28, .15)
for i in range(7): put(sfx, chew(), 19.9+i*.42, .22, .3)
def thump(f=70, d=.3): t = T(d); return np.sin(2*np.pi*(f*t+25*np.exp(-t*30)/10))*np.exp(-12*t)
for k in range(3): put(sfx, filt(noise(.09)*np.exp(-np.linspace(0, 9, int(.09*SR))), 900, 'low')+thump(120, .09), 3.62+k*.11, .30, -.4)  # ketuk pintu
for n, g in [(59, .16), (65, .16), (71, .14), (77, .1)]: put(sfx, pizz(n, .9), 12.12, g*1.3)
put(sfx, thump(60, .5), 12.12, .6)
t = T(.45); put(sfx, np.sin(2*np.pi*(260*t+330*t*t)+3*np.sin(2*np.pi*13*t))*np.exp(-5*t), 12.2, .14)   # boing
t = T(1.1); g = filt(np.sign(np.sin(2*np.pi*(88+6*np.sin(2*np.pi*5*t))*t))*(.6+.4*np.sin(2*np.pi*24*t)), [120, 900], 'band'); put(sfx, g*np.sin(np.pi*t/1.1), 18.5, .12, -.3)  # geram
t = T(.16); put(sfx, np.sin(2*np.pi*(420*t-900*t*t))*np.sin(np.pi*t/.16), 22.95, .32, .3)   # telan
for k in range(2): t = T(.06); put(sfx, np.sin(2*np.pi*(900*t+5000*t*t))*np.sin(np.pi*t/.06), 21.3+k*.35, .09, .3)  # kelip mata

# --- SUARA ---
def load(n): x, sr = sf.read(f'{A}/vo-{n}.wav'); assert sr == SR; return filt(x, 80, 'high')/np.sqrt(np.mean(x**2))*.115
ir = noise(.7)*np.exp(-np.linspace(0, 8, int(.7*SR))); ir /= np.sqrt((ir**2).sum())
put(vo, load('n1'), .15); put(vo, load('n2'), 6.5)
j = filt(load('jara'), 3400, 'low'); j = np.pad(j, (0, SR//2)); put(vo, j*1.1+.28*fftconvolve(j, ir)[:len(j)], 4.05, 1, -.35)
put(vo, load('raka'), 12.55, 1.15)

env = np.abs(vo).max(1); k = int(.15*SR); env = np.convolve(env, np.ones(k)/k, 'same')
duck = 1-.62*np.clip(env/.05, 0, 1)
mix = vo+music*duck[:, None]*.9+sfx*(1-.45*np.clip(env/.05, 0, 1))[:, None]
mix[-int(.5*SR):] *= np.linspace(1, 0, int(.5*SR))[:, None]
mix = np.tanh(mix*1.5); mix *= .84/np.abs(mix).max()
sf.write(f'{A}/mix.wav', mix, SR, subtype='PCM_16')
