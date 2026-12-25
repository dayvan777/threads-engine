"""Music of the reel "box": the Earth plays itself. Every note of the music box is a pin from stories/box/pins.json (a mountain over 3,000 m): the step of the globe is the
beat, the latitude is the tooth of the comb. Only the tuning of the comb (D minor pentatonic, 24 teeth), the harmony under it and the slowing down at the end are ours.
Writes stories/box/beat.json (when each step sounds: the scene turns the globe by it) and out/box/mix_raw.wav."""
import json, os, subprocess
import numpy as np, mido, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(D)); OUT = f'{R}/out/box'; os.makedirs(OUT, exist_ok=True); SR = 48000; rng = np.random.default_rng(7)
PINS = json.load(open(f'{D}/pins.json'))['pins']
# ---------- time: the drum is let go at GO, runs evenly, and the spring gives out after the Alps
STEP, GO, S0, SLOW, STOP = .222, 1.78, .55, 113.5, 132.3
def speed(s):   # steps a second
    v = 1 / STEP; u = np.clip((s - SLOW) / (131.5 - SLOW), 0, 1); return v * (1 - .60 * u ** 1.35) * np.clip((STOP + .02 - s) / .9, .06, 1)
ts, ss = [GO], [S0]; t, s, dt = GO, S0, 1 / 2000
while s < STOP: s += speed(s) * min(1, (t - GO) / .28 + .05) * dt; t += dt; ts.append(t); ss.append(s)
T = lambda q: float(np.interp(q, ss, ts)); END = round((ts[-1] + .55) * 60) / 60; beat = [round(T(i + .5), 4) for i in range(132)]
N = int(END * SR)
# winding: three strokes of the key on the beat before the music, a click of the ratchet every 10 degrees
g1 = beat[1]; WIND = [[g1 - STEP * k - .325, g1 - STEP * k] for k in (8, 6, 4)]; TURN = 2.5 * (STOP - S0); wind = lambda t: sum(TURN / 3 * (lambda u: 1 - (1 - u) ** 2.2 * (1 + 1.2 * u))(np.clip((t - a) / (b - a), 0, 1)) for a, b in WIND)
tt = np.arange(0, GO, 1 / 4000); aa = np.array([wind(x) for x in tt]); CLICKS = [float(tt[np.searchsorted(aa, q)]) for q in np.arange(5, TURN, 10)]
print(f'length {END:.2f} s, first pin {beat[1]:.2f}, New Zealand {beat[51]:.2f}, Everest {beat[85]:.2f}, last note {beat[131]:.2f}')
# ---------- one tooth of the comb: a steel tongue, plucked
NOTE = {n: i for i, n in enumerate('C C# D D# E F F# G G# A A# B'.split())}; midi = lambda n: 12 * (int(n[-1]) + 1) + NOTE[n[:-1]]
TUNING = 'A2 C3 D3 F3 G3 A3 C4 D4 F4 G4 A4 C5 D5 F5 G5 A5 C6 D6 F6 G6 A6 C7 D7 F7'.split(); HZ = [440 * 2 ** ((midi(n) - 69) / 12) for n in TUNING]
def tooth(f, v, dur=5.0):
    n = int(dur * SR); t = np.arange(n) / SR; tau = float(np.clip(.88 * (700 / f) ** .55, .20, 1.9)); y = np.zeros(n)
    for m, a, k in ((1, 1, tau), (1.0012, .40, tau * .85), (2.0, .30, tau * .55), (3.0, .11, tau * .42), (4.0, .055, tau * .36), (6.27, .10 * v, min(.12, tau * .2)), (11.0, .05 * v, .06), (12.0, .11 * v, .08), (12.8, .04 * v, .05), (17.5, .05 * v, .025)):
        if f * m < SR * .45: y += a * np.exp(-t / k) * np.sin(2 * np.pi * f * m * t + (m * 1.7) % 6.28)
    y *= np.minimum(1, t / .0007); c = rng.standard_normal(int(.012 * SR)) * np.exp(-np.arange(int(.012 * SR)) / SR / .0022); c = sosfilt(butter(2, [2600, 9000], 'band', fs=SR, output='sos'), c); y[:len(c)] += c * .16 * v
    y *= np.clip((dur - t) / .3, 0, 1); return y * (f / 700) ** -.20 * (1 if f < 1500 else (1500 / f) ** .35)
box = np.zeros((N + 6 * SR, 2)); last = {}; hits = []
for i in range(132):
    q = sorted((p for p in PINS if p['i'] == i), key=lambda p: p['k']); m = len(q); gap = min(.011, .075 / max(1, m - 1)) if m > 1 else 0
    for r, p in enumerate(q):
        at = beat[i] + r * gap; v = .50 + .50 * max(0, (p['h'] - 3000) / 5849) ** .7; v *= 1.0 if (i - 3) % 6 == 0 else .90 if (i - 3) % 3 == 0 else .80; v *= min(1, 1.9 / m ** .5) * (1.25 if m == 1 else 1) * (1.55 if i in (38, 51, 52, 126, 131) else 1); a = int(at * SR); y = tooth(HZ[p['k']], v) * v; pan = (p['k'] - 11.5) / 11.5 * .38
        if p['k'] in last:   # a tooth that is struck again stops ringing first
            b, z = last[p['k']]; e = max(0, a - int(.012 * SR)); L_ = b + z.shape[0]
            if e < L_: w = np.ones(z.shape[0]); c0 = max(0, e - b); f = np.exp(-np.arange(z.shape[0] - c0) / SR / .010); box[b:L_] -= z * (1 - np.concatenate([w[:c0], f]))[:, None]
        st = np.stack([y * np.cos((pan + 1) * np.pi / 4), y * np.sin((pan + 1) * np.pi / 4)], 1); box[a:a + len(st)] += st; last[p['k']] = (a, st); hits.append((round(at, 4), p['k'], round(min(1, v), 2), PINS.index(p)))
json.dump({'go': GO, 's0': S0, 'stop': round(ts[-1], 4), 's1': STOP, 'end': END, 'wind': [[round(x, 4) for x in w] for w in WIND], 'beat': beat, 'hits': hits}, open(f'{D}/beat.json', 'w'), separators=(',', ':'))
# ---------- the room: a small wooden case and a hall
def hall(rt, n, lo, seed, pre):
    r = np.random.default_rng(seed); t = np.arange(int(n * SR)) / SR; x = r.standard_normal((len(t), 2)) * np.exp(-6.9 * t / rt)[:, None]; a = sosfilt(butter(1, lo, fs=SR, output='sos'), x, axis=0); b = sosfilt(butter(2, lo * 3.2, fs=SR, output='sos'), x, axis=0) * np.exp(-t / (rt * .16))[:, None]; y = np.concatenate([np.zeros((int(pre * SR), 2)), a + b * .8]); return sosfilt(butter(2, 180, 'high', fs=SR, output='sos'), y, axis=0) / np.sqrt((y ** 2).sum(0)).mean()
def room(x, rt=2.4, wet=.30, lo=3200, pre=.018, seed=3): h = hall(rt, rt * 1.1, lo, seed, pre); return x + wet * np.stack([fftconvolve(x[:, c], h[:, c])[:len(x)] for c in (0, 1)], 1)
case = np.zeros((int(.05 * SR), 2)); case[0] = 1
for d, g, c in ((.0021, .34, 0), (.0029, .30, 1), (.0047, -.22, 0), (.0056, -.20, 1), (.0083, .15, 0), (.0101, .13, 1), (.0148, .09, 0), (.0171, .08, 1)): case[int(d * SR), c] += g
bx = np.stack([fftconvolve(box[:, c], case[:, c])[:len(box)] for c in (0, 1)], 1); bx = room(bx)
# ---------- harmony: one chord for every six steps; the bars begin at step 3, so the Andes, New Zealand, Kilimanjaro and Mont Blanc fall on the first beat
CH = {'Dm': ('D2', 'A3 D4 F4 A4'), 'Bb': ('A#1', 'A#3 D4 F4 A4'), 'F': ('F2', 'A3 C4 F4 G4'), 'C': ('C2', 'G3 C4 E4 G4'), 'Gm': ('G2', 'A#3 D4 F4 G4'), 'F/C': ('C2', 'A3 C4 F4 A4'), 'Am': ('A1', 'G3 C4 E4 A4'), 'F1': ('F1', 'A3 C4 F4 A4')}
BARS = 'Dm Bb F C Gm Bb - - F/C Dm Gm Bb C Dm Bb F C Dm Bb F Am F1'.split(); bt = lambda b, x=0: T(3 + 6 * b + x + .5)
def synth(name, prog, notes, gain=.7):   # notes: (start, end, midi, velocity)
    mid = mido.MidiFile(ticks_per_beat=1000); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=1000000)); tr.append(mido.Message('program_change', program=prog)); ev = []
    for a, b, n, v in notes: ev += [(a, 1, n, v), (b, 0, n, 0)]
    now = 0
    for a, on, n, v in sorted(ev): k = max(0, round(a * 1000)); tr.append(mido.Message('note_on' if on else 'note_off', note=n, velocity=int(v), time=k - now)); now = k
    p = f'{OUT}/{name}'; mid.save(p + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', str(gain), '-r', str(SR), '-R', '0', '-C', '0', '-F', p + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', p + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    x, _ = sf.read(p + '.wav'); os.remove(p + '.wav'); os.remove(p + '.mid'); y = np.zeros((N + 6 * SR, 2)); m = min(len(x), len(y)); y[:m] = x[:m]; return y
last_bar = len(BARS) - 1; e_ = lambda b: bt(b + 1) if b < last_bar else END + 1.5
pads, choir, celli, bass, harp, piano, tune, timp = [], [], [], [], [], [], [], []
LV = [.34, .40, .44, .46, .40, .28, 0, 0, .46, .46, .52, .60, .76, 1, 1, .98, .90, .66, .56, .54, .44, .40]
for b, c in enumerate(BARS):
    if c == '-': continue
    root, v = CH[c]; v = [midi(n) for n in v.split()]; lv = LV[b]; a, z = bt(b), e_(b) + (.25 if b < last_bar else 0); top = 13 <= b <= 16
    if b != 0 or True:
        for n in v: pads.append((a - .05, z, n, 34 + 60 * lv))
    if b >= 9: bass.append((a - .02, z, midi(root), 40 + 62 * lv)); 
    else: bass.append((a - .02, z, midi(root) + 12, 40 + 50 * lv))
    if top or b == 12: choir += [(a - .05, z, n + 12, 30 + 62 * lv) for n in v[1:]]; celli += [(a, z, midi(root) + 12, 50 + 60 * lv), (a, z, midi(root) + 19, 44 + 60 * lv)]
    # a soft broken chord in eighths keeps the lullaby moving; it leaves the ends of the reel to the box alone
    pat = [0, 2, 3, 1, 3, 2]; r12 = [midi(root) + 24] + v
    if b in (0, 1, 2, 3, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19): 
        for x in range(6): piano.append((bt(b, x), bt(b, x) + .9, r12[pat[x]] - (12 if b >= 13 and x == 0 else 0), (30 + 52 * lv) * (1 if x == 0 else .78 if x == 3 else .62)))
    if 13 <= b <= 18: harp += [(bt(b, x), bt(b, x) + 1.2, v[x % 4] + 12 * (x // 4), 30 + 45 * lv) for x in (0, 1, 2, 3, 4, 5)]
# the strings' own line over the climax: long notes that lean on the chords
for b, x, l, n in ((12, 0, 3, 'G4'), (12, 3, 3, 'C5'), (13, 0, 4, 'F5'), (13, 4, 2, 'E5'), (14, 0, 4, 'D5'), (14, 4, 2, 'F5'), (15, 0, 3, 'A5'), (15, 3, 3, 'G5'), (16, 0, 4, 'E5'), (16, 4, 2, 'G5'), (17, 0, 6, 'F5'), (18, 0, 3, 'D5'), (18, 3, 3, 'A#4'), (19, 0, 6, 'A4')):
    a = bt(b, x); tune += [(a - .03, bt(b, x + l) + .06, midi(n), 52 + 56 * LV[b]), (a - .03, bt(b, x + l) + .06, midi(n) - 12, 42 + 50 * LV[b])]
for b in (13, 14, 15, 16): timp += [(bt(b), bt(b) + 1.4, midi(CH[BARS[b]][0]) + (12 if midi(CH[BARS[b]][0]) < 38 else 0), 112), (bt(b, 4.5), bt(b, 4.5) + .4, 45, 58)]
a, z = bt(12, 1), bt(13); n = int((z - a) / .052); timp += [(a + i * .052, a + i * .052 + .06, 45, 22 + 66 * (i / n) ** 1.5) for i in range(n)]
t = np.arange(N + 6 * SR) / SR; g = lambda *k: np.interp(t, *zip(*k))[:, None]; lp = lambda x, f: sosfilt(butter(2, f, fs=SR, output='sos'), x, axis=0); hp = lambda x, f: sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x, axis=0)
sil = [(bt(5, 3), 1), (bt(6, 2), 0), (bt(8) - .06, 0), (bt(8), 1)]
H = lp(synth('pads', 49, pads), 3800) * .62 * g((0, 1), *sil) + lp(synth('choir', 52, choir), 5200) * .52 + synth('celli', 42, celli) * .42 + lp(synth('bass', 43, bass), 900) * .66 * g((0, 1), *sil) + synth('harp', 46, harp) * .42 + lp(synth('piano', 0, piano), 2600) * .62 * g((0, 1), *sil) + synth('tune', 48, tune) * .60
H = room(H, 2.8, .30, 2600, .03, 5); drums = room(lp(synth('timp', 47, timp), 1800) * .95, 2.2, .25, 1800, .02, 9)
# ---------- the machine: key, latch, clockwork
def smp(f, at, db, frm=0, ln=None, fi=.004, fo=.08, rate=1, pan=0):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{R}/sfx/{f}.mp3', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], capture_output=True, check=True).stdout, 'f4').reshape(-1, 2).astype(float)[int(frm * SR):]
    if rate != 1: x = np.stack([np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
    if ln: x = x[:int(ln * SR)]
    n = len(x); q = np.arange(n) / SR; x = x * np.minimum(1, q / fi)[:, None] * np.clip((n / SR - q) / fo, 0, 1)[:, None] / np.abs(x).max() * 10 ** (db / 20); x = x * [np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414]; y = np.zeros((N + 6 * SR, 2)); a = int(at * SR); s = max(0, -a); a = max(a, 0); y[a:a + n - s] = x[s:][:len(y) - a]; return y
CK = [(.31, 0), (.39, 0), (.45, 0), (1.415, 0), (1.455, 0), (2.05, 0), (2.43, 0), (2.51, 0)]; FX = np.zeros((N + 6 * SR, 2))
for i, c in enumerate(CLICKS): q, _ = CK[(i * 5) % len(CK)]; FX += smp('windup', c - .008, 6 - 2.0 * ((i * 7) % 3), frm=q - .008, ln=.058, fi=.002, fo=.03, rate=.94 + .02 * ((i * 3) % 7), pan=.12)
FX += smp('latch', GO - .10 - .57, 1, ln=.95) + smp('clockwork', GO - .05, -7, ln=10, fi=.05, fo=.5)
for a in (9.2, 18.7, 28.2): FX += smp('clockwork', GO - .05 + a, -7, ln=min(10, ts[-1] - GO + .05 - a), fi=.5, fo=.5 if a < 28 else .15)
# every flag lands in the tray five steps after its note, on the beat (the scene uses the same rule)
bq = lambda q: float(np.interp(q, range(len(beat)), beat)); m = 0
for p in PINS:
    for n, c in enumerate(p['new']): FX += smp('coin_land', bq(p['i'] + 5.5 + (n % 2) * .5) - .008, -9 - 2 * (m % 3), frm=.052, ln=.10, fi=.002, fo=.07, rate=1.0 + .05 * ((m * 5) % 7), pan=-.55 + 1.0 * (m % 22) / 21); m += 1
def out(k, x): sf.write(f'{OUT}/{k}.wav', x[:N].astype('f4'), SR)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
from pedalboard import Pedalboard, Compressor
bx = Pedalboard([Compressor(threshold_db=-20, ratio=2.4, attack_ms=4, release_ms=160)])((bx * .72 / np.abs(bx).max()).T.astype('f4'), SR).T.astype(float); bx *= .72 / np.abs(bx).max(); H *= .5 / np.abs(H).max(); drums *= .5 / np.abs(drums).max(); HG, DG, FG = 1.35, .85, .55
H = H * HG; drums = drums * DG; FX = FX * FG; mix = bx + H + drums + FX
cd = mix[:N].copy(); tail = mix[N:N + 4 * SR]; cd[:len(tail)] += tail; k = np.abs(cd).max(); cd *= .89 / k   # what still rings at the end sounds on under the winding: the reel is a loop
sf.write(f'{OUT}/mix_raw.wav', cd.astype('f4'), SR); out('box', bx); out('harmony', H); out('drums', drums); out('fx', FX)
w = lambda x, a, b: db(x[int(a * SR):int(b * SR)]); print('peak before scaling %.2f' % k); print('sec   box  harm  drum    fx   mix')
for i in range(int(END)): print(f'{i:3d} {w(bx, i, i + 1):6.1f}{w(H, i, i + 1):6.1f}{w(drums, i, i + 1):6.1f}{w(FX, i, i + 1):6.1f}{w(cd, i, i + 1):6.1f}')
