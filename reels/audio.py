"""Procedural score + sound design, mixed under the voiceover.
usage: python audio.py stories/<name>   (reads audio/voice.wav, out/<name>/meta.json for cues)
Everything is synthesized here, except the sounds a story takes from sfx/ (sfx_eleven.py). In its score.json:
  samples  [{f, t, db, from: 0, len, rate: 1, in: .01, out: .3, pan: 0, duck: .45}]   a sound from sfx/<f>.mp3; db 0 = its loudest 0.4 s at -18 dBFS
  pops     [{db, at: [[t, size 0..1, pan], ...]}]   single firework bangs, each exactly at its moment
  stems    [{f, db, duck}]   ready sound tracks as long as the reel, such as the foley made from a physics film (calc/sieve_foley.py)
  mute     [[t0, t1], ...]   the music is cut dead in between
  loop     true: no fade-out, the end runs into the beginning
  punch    [[t, db], ...]    a blow just before a word: the music steps back only when the word comes, and is raised by db until then
  duck_fx  how far the scene's own sounds step back under the voice (0..1);  limit  ceiling of everything but the voice, dB"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
from scipy.ndimage import minimum_filter1d, uniform_filter1d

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
def norm(x, peak=1.0): m = np.abs(x).max(); return x / m * peak if m > 1e-3 else x * 0   # a silent track stays silent: its last bit must not be blown up to a hum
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
    if kind in SAMPLED or kind.startswith('x_'): continue   # x_...: only a time mark for the story's own compose.py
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

# ---------------- recorded sounds of the story ----------------
CFG = json.load(open(f"{story}/score.json")) if os.path.exists(f"{story}/score.json") else {}
import subprocess
_c = {}
def rec(f):   # stereo, its loudest 0.4 s at -18 dBFS
    if f not in _c:
        x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'sfx/{f}.mp3', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], capture_output=True, check=True).stdout, 'f4').reshape(-1, 2)
        w = int(.4 * SR); p = np.cumsum(np.concatenate([[0], (x ** 2).mean(1)])); _c[f] = x * 10 ** (-18 / 20) / np.sqrt((p[w:] - p[:-w]).max() / w)
    return _c[f]
def piece(f, a, d, rate, fin, fout):
    x = rec(f)[int(a * SR):]; n = min(int(d * SR), int((len(x) - 2) / rate)); q = np.arange(n) * rate; k = q.astype(int); u = (q - k)[:, None].astype('f4')
    x = x[k] * (1 - u) + x[k + 1] * u; t = np.arange(n) / SR
    return x * (np.minimum(1, t / max(fin, 1e-4)) * np.clip((n / SR - t) / max(fout, 1e-4), 0, 1))[:, None]
def put(buf, x, t, g, pan):
    if t < 0: x = x[int(-t * SR):]; t = 0
    i = int(round(t * SR)); x = x[:max(0, N - i)]; buf[i:i + len(x)] += x * g * np.array([np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)], 'f4') * 1.414
smp_d, smp = np.zeros((N, 2), np.float32), np.zeros((N, 2), np.float32)   # the first one steps back under the voice
for a in CFG.get('samples', []):
    x = piece(a['f'], a.get('from', 0), a.get('len', 60), a.get('rate', 1), a.get('in', .01), a.get('out', .3))
    put(smp_d if a.get('duck', 1) else smp, x, a['t'], 10 ** (a['db'] / 20), a.get('pan', 0))
for a in CFG.get('stems', []): put(smp_d if a.get('duck', 1) else smp, load(a['f']), 0, 10 ** (a['db'] / 20), 0)
# single bangs cut out of the recorded show: [start, length]; long ones for the big shells
BIG, SMALL = [(3.19, .92), (4.84, 1.3), (.67, .95), (6.17, 1.9)], [(.0, .3), (.32, .32), (1.66, .3), (2.0, .32), (2.34, .36), (2.74, .42), (4.13, .28), (4.43, .38)]
for p in CFG.get('pops', []):
    for i, (t, size, pan) in enumerate(p['at']):
        a, d = (BIG if size > .7 else SMALL)[i % (4 if size > .7 else 8)]; rate = 1.32 - .36 * size + .05 * ((i * 7) % 5 - 2)
        x = piece('fireworks', a, d / rate, rate, .002, d / rate * .7); x = x / np.abs(x).max() * .5
        put(smp_d if p.get('duck', 1) else smp, x, t - .02 / rate, 10 ** (p['db'] / 20) * (.35 + .65 * size), pan)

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
ve = fftconvolve(ve, np.ones(win) / win, 'same'); ve = ve / (ve.max() + 1e-9)
lift = np.ones(N, 'f4')
for t0, db in CFG.get('punch', []):   # the envelope looks 0.12 s ahead, which would swallow the blow itself
    x = np.arange(N) / SR - t0; q = np.clip((.125 - x) / .04, 0, 1); ve = ve * (1 - q * (x > -.2)); lift += ((10 ** (db / 20) - 1) * q * np.clip((x + .012) / .008, 0, 1)).astype('f4')
duck = (1 - .55 * np.clip(ve * 4, 0, 1)) * lift
for a, b in CFG.get('mute', []):   # the music stops as if someone pulled the plug
    t = np.arange(N) / SR; music *= np.clip(np.maximum((a - t) / .006, (t - b) / .02), 0, 1)[:, None].astype('f4')
duck_s = (1 - .5 * np.clip(ve * 4, 0, 1)) * lift; fx *= (1 - CFG.get('duck_fx', 0) * np.clip(ve * 4, 0, 1))[:, None].astype('f4')
bed = music * duck[:, None] * (.85 if ORCH else .55) + fx * .55 + smp_d * duck_s[:, None] + smp
if CFG.get('limit'):   # the loudest bangs are held by a limiter, not squashed together with the voice
    print('bed peak before the limiter %.2f at %.2f s, over it %.2f s' % (np.abs(bed).max(), np.abs(bed).max(1).argmax() / SR, (np.abs(bed).max(1) > 10 ** (CFG['limit'] / 20)).sum() / SR)); k = int(.008 * SR); g = np.minimum(1, 10 ** (CFG['limit'] / 20) / (np.abs(bed).max(1) + 1e-9)); bed = (bed * uniform_filter1d(minimum_filter1d(g, 2 * k + 1), 2 * k + 1)[:, None]).astype('f4')
mix = v + bed
END_ = int(meta['duration'] * SR) if CFG.get('loop') else N
fade = np.clip((END_ - np.arange(N)) / ((.012 if CFG.get('loop') else 1.2) * SR), 0, 1); mix *= fade[:, None]
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
os.makedirs(f"out/{name}", exist_ok=True)
sf.write(f"out/{name}/mix_raw.wav", mix, SR)
sf.write(f"out/{name}/music_only.wav", music, SR)
sf.write(f"out/{name}/stems_bed.wav", bed, SR, subtype="FLOAT"); sf.write(f"out/{name}/stems_smp.wav", smp_d * duck_s[:, None] + smp, SR, subtype="FLOAT"); sf.write(f"out/{name}/stems_voice.wav", v, SR)
print("mixed", round(N / SR, 2), "s")
