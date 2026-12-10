"""Procedural score + sound design, mixed under the voiceover.
usage: python audio.py stories/<name>   (reads audio/voice.wav, out/<name>/meta.json for cues)
Everything is synthesized here: no licensed samples."""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly

story = sys.argv[1].rstrip('/')
name = os.path.basename(story)
SR = 44100
rng = np.random.default_rng(3)
meta = json.load(open(f"out/{name}/meta.json"))
voice, vsr = sf.read(f"{story}/audio/voice.wav", dtype='float32')
voice = resample_poly(voice, SR, vsr).astype(np.float32)
DUR = max(meta['duration'], len(voice) / SR) + 0.6
N = int(DUR * SR)

def T(d): return np.arange(int(d * SR)) / SR
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)
def env(n, a, r, curve=4):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-curve * np.maximum(0, t - a) / max(r, 1e-4))
def norm(x, peak=1.0): return x / (np.abs(x).max() + 1e-9) * peak
def place(buf, x, t, gain=1.0, pan=0.0):
    i = int(t * SR); x = x[: max(0, N - i)]
    if i >= N or len(x) == 0: return
    l, r = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
    buf[i:i + len(x), 0] += x * gain * l * 1.414; buf[i:i + len(x), 1] += x * gain * r * 1.414

# synthetic room for reverb
ir_t = T(2.2)
IR = rng.standard_normal((len(ir_t), 2)) * np.exp(-3.2 * ir_t)[:, None]
IR[:, 0] = lp(IR[:, 0], 6000); IR[:, 1] = lp(IR[:, 1], 6000)
def reverb(x, wet=.3):
    out = np.stack([fftconvolve(x[:, c], IR[:, c])[: len(x)] for c in range(2)], 1)
    return x * (1 - wet) + norm(out, np.abs(x).max()) * wet

# ---------------- score ----------------
def hz(m): return 440 * 2 ** ((m - 69) / 12)
CH = {  # midi notes
    'Dm': [50, 57, 62, 65, 69], 'Bb': [46, 58, 62, 65, 70], 'F': [41, 57, 60, 65, 69], 'C': [48, 55, 60, 64, 67],
    'Gm': [43, 58, 62, 67, 70], 'A': [45, 57, 61, 64, 69], 'Asus': [45, 57, 62, 64, 69], 'Dm9': [50, 57, 64, 65, 69],
}
BAR = 2.4  # 100 bpm, 4/4
plan = []  # (start, dur, chord, intensity)
def seq(t0, names, inten):
    for i, c in enumerate(names): plan.append((t0 + i * BAR, BAR, c, inten))
seq(0.0, ['Dm', 'Bb', 'F', 'C', 'Dm'], .55)           # 0 - 12
seq(12.0, ['Dm', 'Gm', 'Bb', 'A', 'Gm'], .7)            # 12 - 24
plan.append((24.0, 5.2, 'Asus', .45))                     # hush before the reveal
seq(29.2, ['F', 'C', 'Dm', 'Bb'], 1.0)                    # reveal
seq(38.8, ['F', 'C', 'Bb'], .9)
plan.append((46.0, 3.0, 'F', .8))

music = np.zeros((N, 2), np.float32)
for (t0, d, c, inten) in plan:
    n = int((d + 1.2) * SR); t = np.arange(n) / SR
    pad = np.zeros(n)
    for m in CH[c]:
        for det in (-0.07, 0.0, 0.08):
            f = hz(m) * 2 ** (det / 12)
            ph = rng.uniform(0, 2 * np.pi)
            saw = 2 * ((f * t + ph / 6.283) % 1) - 1
            pad += 0.5 * saw + 0.5 * np.sin(2 * np.pi * f * t + ph)
    pad = lp(pad, 900 + 1400 * inten)
    e = np.minimum(1, t / 0.6) * np.minimum(1, np.maximum(0, (d + 1.2 - t)) / 1.2)
    sub = np.sin(2 * np.pi * hz(CH[c][0] - 12) * t) * 0.9 * np.minimum(1, t / .05) * np.exp(-t / 2.5)
    x = norm(pad * e, .18 * inten) + sub * .16 * inten
    place(music, x.astype(np.float32), t0, 1.0, 0)
    # plucked arpeggio (felt-piano-ish)
    if inten >= .55:
        notes = CH[c][1:] + [CH[c][2] + 12]
        step = BAR / 8
        for k in range(8 if inten > .6 else 4):
            m = notes[[0, 2, 1, 3, 2, 4, 1, 3][k] % len(notes)] + 12
            if k % (2 if inten < .9 else 1): continue
            tn = T(1.4); f = hz(m)
            pl = (np.sin(2 * np.pi * f * tn) + .35 * np.sin(4 * np.pi * f * tn) + .12 * np.sin(6 * np.pi * f * tn)) * env(len(tn), .004, .5, 3)
            place(music, (pl * .07 * inten).astype(np.float32), t0 + k * step, 1, rng.uniform(-.5, .5))
# ticking pulse during the problem section (clock / urgency)
for i in range(int((24.0 - 12.0) / (BAR / 4))):
    tick = hp(rng.standard_normal(int(.03 * SR)), 5000) * env(int(.03 * SR), .001, .02, 5)
    place(music, (tick * (.05 if i % 2 else .09)).astype(np.float32), 12.0 + i * BAR / 4, 1, .3 if i % 2 else -.3)
# low heartbeat under the "hush"
for i, tb in enumerate(np.arange(24.0, 29.0, 0.8)):
    tn = T(.4); beat = np.sin(2 * np.pi * 52 * tn * (1 - .3 * tn)) * env(len(tn), .005, .12, 5)
    place(music, (beat * .3).astype(np.float32), tb)
music = reverb(music, .35).astype(np.float32)

# ---------------- sound effects ----------------
def noise(d): return rng.standard_normal(int(d * SR))
def sfx(kind):
    if kind == 'card':
        x = bp(noise(.28), 900, 5000) * env(int(.28 * SR), .02, .09, 3)
        th = np.sin(2 * np.pi * 110 * T(.12)) * env(int(.12 * SR), .002, .04, 4)
        x[: len(th)] += th * .6; return norm(x, .5)
    if kind in ('whoosh', 'whoosh_s'):
        d = .9 if kind == 'whoosh' else .5; n = int(d * SR); x = noise(d)
        out = np.zeros(n); seg = 512
        for s in range(0, n, seg):
            k = s / n; f = 300 + 2600 * np.sin(np.pi * k) ** 2
            out[s:s + seg] = bp(x[s:s + seg + 0], f * .7, f * 1.4)[: len(out[s:s + seg])]
        out = lp(out, 4000) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
        return norm(out, .55 if kind == 'whoosh' else .3)
    if kind == 'tape':
        d = .22; x = hp(noise(d), 2500) * (rng.random(int(d * SR)) > .6) * env(int(d * SR), .005, .12, 2)
        return norm(x, .3)
    if kind in ('pen', 'pen_long', 'scratch'):
        d = {'pen': .5, 'pen_long': 1.8, 'scratch': .45}[kind]; n = int(d * SR)
        x = bp(noise(d), 2500, 7000) * (.5 + .5 * np.sin(2 * np.pi * (9 if kind != 'scratch' else 14) * T(d)) ** 2)
        x *= np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / (.05 * SR))
        return norm(x, .16 if kind == 'pen_long' else .25)
    if kind == 'counter':
        out = np.zeros(int(1.7 * SR)); tt = 0; gap = .03
        while tt < 1.55:
            c = hp(noise(.012), 3000) * env(int(.012 * SR), .0005, .006, 5)
            i = int(tt * SR); out[i:i + len(c)] += c; tt += gap; gap *= 1.07
        return norm(out, .22)
    if kind == 'reveal':
        d = 2.6; t = T(d)
        boom = np.sin(2 * np.pi * 45 * t * (1 - .15 * t)) * env(len(t), .01, .9, 3)
        shim = sum(np.sin(2 * np.pi * f * t) for f in (1318, 1760, 2093, 2637)) * env(len(t), .4, 1.2, 2.5) * .12
        return norm(boom + shim + lp(noise(d), 2000) * env(len(t), .005, .3, 6) * .3, .9)
    if kind in ('stamp', 'hit'):
        d = .7; t = T(d)
        thump = np.sin(2 * np.pi * 70 * t * (1 - .4 * t)) * env(len(t), .001, .16, 4)
        click = bp(noise(d), 400, 3000) * env(len(t), .0005, .03, 6)
        return norm(thump + click * (.8 if kind == 'stamp' else .4), 1.0 if kind == 'stamp' else .75)
    if kind == 'drum':
        d = 1.2; t = T(d)
        x = np.sin(2 * np.pi * 62 * t * (1 - .2 * t)) * env(len(t), .002, .4, 3) + lp(noise(d), 800) * env(len(t), .001, .08, 5) * .5
        return norm(x, .8)
    if kind == 'click':
        x = bp(noise(.05), 1500, 6000) * env(int(.05 * SR), .0005, .015, 5)
        return norm(x, .18)
    if kind == 'riser':
        d = 1.6; t = T(d)
        return norm(np.sin(2 * np.pi * 48 * t) * env(len(t), .01, .8, 3) + lp(noise(d), 1200) * env(len(t), .002, .25, 5) * .3, .6)
    if kind == 'swell':
        d = 3.0; t = T(d)
        x = sum(np.sin(2 * np.pi * hz(m) * t) for m in (65, 69, 72, 77)) * np.sin(np.pi * np.minimum(1, t / 2.2) / 2) ** 2 * np.minimum(1, (d - t) / .8)
        return norm(x, .25)
    if kind == 'water':
        d = 4.5; t = T(d)
        x = bp(noise(d), 300, 1400) * (.6 + .4 * np.sin(2 * np.pi * .7 * t)) * np.sin(np.pi * t / d)
        return norm(x, .12)
    raise ValueError(kind)

ORCH = os.path.exists(f"out/{name}/score.wav")
SAMPLED = {'stamp', 'hit', 'drum', 'click', 'reveal', 'riser', 'swell', 'castanets'} if ORCH else set()
fx = np.zeros((N, 2), np.float32)
for (t, kind) in meta['cues']:
    if kind in SAMPLED: continue
    pan = {'tape': .25, 'pen': -.2, 'pen_long': -.15, 'click': rng.uniform(-.4, .4)}.get(kind, 0.0)
    place(fx, sfx(kind).astype(np.float32), t, 1.0, pan)
fx = reverb(fx, .18).astype(np.float32)

def load(p):
    x, sr = sf.read(p, dtype='float32')
    if x.ndim == 1: x = np.stack([x, x], 1)
    if sr != SR: x = resample_poly(x, SR, sr, axis=0).astype(np.float32)
    out = np.zeros((N, 2), np.float32); out[: min(N, len(x))] = x[:N]; return out
if ORCH:
    music = norm(load(f"out/{name}/score.wav"), .5)        # replaces the synth score
    fx += norm(load(f"out/{name}/hits.wav"), .75)

# ---------------- voice polish (broadcast chain) ----------------
from pedalboard import Pedalboard, HighpassFilter, PeakFilter, HighShelfFilter, Compressor, Reverb, Limiter, Gain
vchain = Pedalboard([HighpassFilter(85), PeakFilter(220, -2.0, .9), PeakFilter(3200, 2.5, 1.0), HighShelfFilter(9000, 1.5),
                     Compressor(threshold_db=-22, ratio=3.2, attack_ms=4, release_ms=90), Gain(4),
                     Reverb(room_size=.12, wet_level=.05, dry_level=.95, width=.6), Limiter(-1.0)])
voice = vchain(voice.reshape(1, -1), SR).reshape(-1).astype(np.float32)

# ---------------- mix ----------------
v = np.zeros((N, 2), np.float32); v[: len(voice), 0] = voice[:N]; v[: len(voice), 1] = voice[:N]
v = norm(v, .9)
# duck the music under speech (smoothed voice envelope)
ve = np.abs(v[:, 0]); win = int(.25 * SR)
ve = np.convolve(ve, np.ones(win) / win, 'same'); ve = ve / (ve.max() + 1e-9)
duck = 1 - .55 * np.clip(ve * 4, 0, 1)
mix = v + music * duck[:, None] * (.85 if ORCH else .55) + fx * .55
fade = np.minimum(1, (N - np.arange(N)) / (1.2 * SR)); mix *= fade[:, None]
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
os.makedirs(f"out/{name}", exist_ok=True)
sf.write(f"out/{name}/mix_raw.wav", mix, SR)
sf.write(f"out/{name}/music_only.wav", music, SR)
sf.write(f"out/{name}/stems_bed.wav", music * duck[:, None] * (.85 if ORCH else .55) + fx * .55, SR); sf.write(f"out/{name}/stems_voice.wav", v, SR)
print("mixed", round(N / SR, 2), "s")
