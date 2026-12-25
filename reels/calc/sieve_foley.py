"""Foley of the reel "sieve", made from its own physics film: every collision, every coin pulled to the wall, every scan sounds exactly when it is seen.
usage: python3 calc/sieve_foley.py   (after calc/sieve_sim.mjs)  reads out/sieve/hits.json, stories/sieve/sim.json, timing.json  -> out/sieve/foley.wav, taken by audio.py (score.json: stems)"""
import json, re, subprocess
import numpy as np, soundfile as sf
from scipy.signal import stft, istft
from scipy.ndimage import uniform_filter1d
SR, END = 44100, 64.6; N = int(END * SR); rng = np.random.default_rng(7)
SIM, HITS, TM = json.load(open('stories/sieve/sim.json')), json.load(open('out/sieve/hits.json')), json.load(open('stories/sieve/timing.json'))
G, W = SIM['gates'], SIM['W']; PX = [932 / w for w in W]
def w0(line, pat): return next(w['s'] for w in TM['lines'][line]['words'] if re.match(pat, w['w']))
_c = {}
def rec(n):
    if n not in _c: _c[n] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'sfx/{n}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4')
    return _c[n]
def cut(n, a, d, rate=1.):
    x = rec(n)[int((a - .003) * SR):int((a + d) * SR)]; m = int(len(x) / rate); q = np.linspace(0, len(x) - 1.001, m); k = q.astype(int); y = x[k] + (x[k + 1] - x[k]) * (q - k)
    y = y / np.abs(y).max(); f = int(m * .45); y[-f:] *= np.linspace(1, 0, f) ** 2; return y.astype('f4')
DRY = [('clicks', a, .115) for a in (.126, .818, .976, 1.263, 1.519, 1.820, 2.191, 2.393, 2.546)]            # one coin against another
RING = [('clinks', a, d) for a, d in ((.533, .085), (1.038, .25), (2.031, .24), (2.891, .20), (3.105, .32))]      # a big coin that rings
def thud(f, d): t = np.arange(int(d * 5 * SR)) / SR; return (np.sin(2 * np.pi * f * t * (1 - .8 * t)) * np.exp(-t / d) * np.minimum(1, t / .0015)).astype('f4')
def add(buf, x, t, g, pan):
    i = int(round((t % END) * SR)); L, R = np.sqrt((1 - pan * .8) / 2) * g, np.sqrt((1 + pan * .8) / 2) * g; m = min(len(x), N - i); buf[i:i + m, 0] += x[:m] * L; buf[i:i + m, 1] += x[:m] * R
    if m < len(x): r = x[m:]; buf[:len(r), 0] += r * L; buf[:len(r), 1] += r * R   # over the end into the beginning: the reel is a loop
def level(buf, db, hold=.45):   # even out: 195 coins at once against a single one; the loudest 0.4 s at db
    e = np.sqrt(uniform_filter1d((buf ** 2).sum(1), int(.35 * SR)) + 1e-12); ref = np.percentile(e[e > 1e-4], 90); buf *= (np.clip(ref / (e + 1e-3 * ref), .25, 14) ** hold)[:, None]
    e = np.sqrt(uniform_filter1d((buf ** 2).sum(1) / 2, int(.4 * SR)) + 1e-12); buf *= 10 ** (db / 20) / e.max(); return buf
room = lambda t: 0 if t < 0 else sum(t > g['open'] + .05 for g in G[:7])
# 1. collisions
a = np.zeros((N, 2), 'f4')
for t, s, pan, c in HITS:
    r = room(t); z = PX[r] / PX[0]; g = min(1.8, (s / 20) ** .8) * z ** .5 * rng.uniform(.8, 1.15); rate = z ** -.36 * rng.uniform(.88, 1.14); ring = rng.random() < (.10 if r < 2 else .3 if r < 4 else .8) and s > 6
    add(a, cut(*(RING if ring else DRY)[rng.integers(5 if ring else 9)], rate), t, g, pan)
    if s > 14: add(a, thud(150 * rate, .028 * z ** .3), t, .5 * g * min(1, s / 40), pan)
level(a, -17); tt = np.arange(N) / SR; a *= (10 ** (-.13 * np.clip((tt - .15) / .3, 0, 1) * np.clip((2.7 - tt) / .4, 0, 1)))[:, None].astype('f4')   # she speaks over the pour
# 2. the magnet: whoever fails clacks against the back wall
b = np.zeros((N, 2), 'f4')
for c, o in enumerate(SIM['out']):
    if not o: continue
    r = next(i for i, g in enumerate(G) if o[0] <= g['scan'][1] + .1); z = PX[r] / PX[0]; pan = float(np.clip(o[1] / (W[r] / 2), -1, 1)); few = sum(1 for q in SIM['out'] if q and abs(q[0] - o[0]) < .4) < 6
    t = o[0] + .13; add(b, cut(*DRY[rng.integers(9)], .62 * z ** -.2 * rng.uniform(.92, 1.08)), t, .8 * z ** .4, pan); add(b, thud(105 * z ** -.25, .035 * z ** .4), t, .7 * z ** .4, pan)
    if few: add(b, cut('trapdoor', .180, .16, .8), t, .9, pan)
level(b, -17, .3)
# 3. air: noise whose pitch, loudness and place move
def air(d, f0, f1, width, shape, p0, p1, tone=()):
    n = int(d * SR); x = rng.standard_normal(n + 4096); f, tt, Z = stft(x, SR, nperseg=1024, noverlap=768); u = np.clip(tt / d, 0, 1); fc = f0 * (f1 / f0) ** u
    Z *= np.exp(-.5 * (np.log2(np.maximum(f, 20)[:, None] / fc[None]) / width) ** 2) * (np.maximum(f, 60)[:, None] / 1000) ** -.35; y = istft(Z, SR, nperseg=1024, noverlap=768)[1][:n]; y /= np.sqrt((y ** 2).mean()); u = np.arange(n) / n
    for h, k in tone: y += k * np.sin(2 * np.pi * h * np.arange(n) / SR) * (.6 + .4 * np.sin(2 * np.pi * 15 * np.arange(n) / SR))
    y *= shape(u); p = p0 + (p1 - p0) * u; return np.stack([y * np.sqrt((1 - p * .8) / 2), y * np.sqrt((1 + p * .8) / 2)], 1).astype('f4')
def lay(buf, x, t, db): i = int(t * SR); m = min(len(x), N - i); buf[i:i + m] += x[:m] * 10 ** (db / 20)
c_ = np.zeros((N, 2), 'f4'); swell = lambda k: (lambda u: np.sin(np.pi * u ** k) ** 1.6); T = {k: w0(l, p) for k, l, p in (('des', 9, 'desert'), ('sea', 9, 'sea'), ('cor', 9, 'coral'), ('vol', 9, 'volcanoes'), ('gla', 9, 'glaciers'), ('col', 9, 'Colombia'))}
for i, g in enumerate(G):
    s0, s1 = g['scan']; root = 440 * 2 ** ([3, 5, 7, 10, 12, 15, 17, 19][i] / 12); lay(c_, air(s1 - s0 + .16, 1700, 5200, .30, lambda u: np.sin(np.pi * u) ** .5, -1, 1, ((root * 2, .9), (root * 3, .5))), s0 - .08, -37)
HIT, DROP = T['col'] + .02, G[7]['open']
lay(c_, air(HIT - DROP + .04, 2600, 260, .42, lambda u: np.minimum(1, u * 6) * (.35 + .65 * u) * np.minimum(1, (1 - u) * 40), .1, 0), DROP, -27)                        # the winner falls
for t0, t1, db, p in ((T['des'] - .3, T['des'] + .85, -29, .5), (T['sea'] + .30, T['cor'] + .80, -30, -.5), (T['vol'] - .3, T['gla'] + .2, -29, .3), (55.25, 56.40, -29, 0), (45.36, 46.0, -34, 0)): lay(c_, air(t1 - t0, 320, 900, .55, swell(.9), -p, p), t0, db)   # the camera flies
for i, g in enumerate(G[:7]): lay(c_, air(.85, 420, 230, .5, swell(.8), 0, 0), g['open'], -33 + i * .3)                                                                     # and drops one floor
lay(c_, air(1.25, 1500, 260, .5, swell(.6), 0, 0), 62.2, -29)                                                                                                             # the poster falls away
# 4. the poster: 194 coins snap on, one row after another
d_ = np.zeros((N, 2), 'f4'); POST, X = 57.2, [(j % 18) / 8.5 - 1 for j in range(194)]
for j in range(194): u = j / 194; add(d_, cut(*DRY[rng.integers(9)], .9 + .65 * u + rng.uniform(-.05, .05)), POST + .28 + .95 * u + rng.uniform(0, .05), .55 + .3 * u, X[j])
for j in range(195): add(d_, cut(*DRY[rng.integers(9)], 1.35 - .6 * j / 195), 62.25 + j / 195, .20, rng.uniform(-.8, .8))
add(d_, cut('coin_land', .064, .34), POST + .76, 1.1, .5); add(d_, cut('clinks', 2.031, .4, .8), POST + .76, .6, .5)
level(d_, -20, .2)
mix = a + b + c_ + d_; pk = np.abs(mix).max(); sf.write('out/sieve/foley.wav', mix, SR, subtype='FLOAT')
rms = lambda t0, t1: 20 * np.log10(np.sqrt((mix[int(t0 * SR):int(t1 * SR)] ** 2).mean()) + 1e-9)
print('peak %.2f' % pk, {k: round(float(rms(*v)), 1) for k, v in {'pour': (0, 2), 'gate1': (6.1, 6.8), 'fall1': (8, 9), 'fall2': (14.5, 15.3), 'fall4': (23.8, 24.6), 'fall6': (32.4, 33.2), 'fall7': (37.8, 38.6), 'poster': (57.5, 58.5), 'end': (63.8, 64.6)}.items()})
