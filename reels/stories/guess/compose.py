"""Music and sound list of the reel "guess": writes out/guess/music.wav and stories/guess/score.json.
100 beats a minute, so one beat is 0.6 s: one point of the count. Every guess is five beats of a nervous ostinato that climbs from D minor by a semitone a level;
every answer breaks into the music of its country (tunes are ours, only the manner is borrowed): a tarantella, a koto, a Hijaz run with a goblet drum, a polka.
The fifth answer starts a musette and is torn off by a scratch; the same musette comes back under "No, really"."""
import json, os, re, subprocess
import numpy as np, mido, soundfile as sf
from pedalboard import Pedalboard, Reverb, HighpassFilter, Compressor, LowShelfFilter
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(D)); OUT = f'{R}/out/guess'; os.makedirs(OUT, exist_ok=True); SR, B, END = 44100, .6, 51.0; N = int((END + 3) * SR)
TM = json.load(open(f'{D}/timing.json')); w = lambda l, pat, k=0: [x['s'] for x in TM['lines'][l]['words'] if re.match(pat, x['w'])][k]
FL, RV = [5.4, 11.4, 17.4, 24.0, 31.2], [9.0, 15.0, 21.0, 27.6, 34.8]; CUT = 35.76
P = {}   # part -> [(start, end, key, velocity)]
def n(part, t, d, key, vel=90): P.setdefault(part, []).append((t, t + d, int(key), int(max(1, min(127, vel)))))
PROG = dict(bass=32, pizz=45, trem=44, str=48, xyl=13, glo=9, mar=12, brass=61, timp=47, hit=55, rev=119, mand=25, mandl=24, acc=21, acc2=21, koto=107, shaku=77, taiko=116, oud=24, sit=15, tuba=58, clar=71, trpt=56, cel=8, drm=-1)
# ---------- the count: five beats
def guess(i, c0):
    r = 38 + i; last = i == 4; arp = [[0, 3, 7, 12], [0, 3, 7, 12], [-4, 0, 3, 8], [5, 8, 12, 17], [7, 11, 14, 17]]; low = [0, 0, -4, 5, 7]
    for k in range(5):
        t = c0 + k * B; v = 70 + 9 * k; b = r + low[k]; b = b - 12 if b > 43 else b
        for h in (0, .5): n('bass', t + h * B, .24, b, v + 14 - 10 * h)
        n('timp', t, .5, b + (12 if b < 36 else 0), 62 + 11 * k)
        for q in range(4):   # plucked sixteenths, up and down in turn
            a = arp[k]; j = q if k % 2 == 0 else 3 - q; n('pizz', t + q * B / 4, .13, r + 24 + a[j], (v if q == 0 else v - 14)); n('drm', t + q * B / 4, .05, 42, 34 + 7 * k - 8 * (q % 2))
        n('drm', t, .1, 76, 92); n('drm', t + B / 2, .1, 77, 74); n('xyl', t, .3, r + 36 + [0, 2, 3, 7, 11][k], 92 + 6 * k); n('glo', t, .5, r + 48 + [0, 2, 3, 7, 11][k], 70 + 7 * k)
        for a in arp[k][:3]: n('trem', t, B * 1.02, r + 24 + a, 26 + 15 * k + (12 if last else 0))
    for q in range(4): n('drm', c0 + 4 * B + q * B / 4, .06, 38, 48 + 18 * q)
    n('rev', c0 + 5 * B - 1.35, 1.35, 60, 96)
for i, f in enumerate(FL): guess(i, f + B)
def stab(t, r, v=108, tones=(0, 4, 7, 12)):   # the answer: a bright chord of everything
    for k in tones: n('brass', t, .5, r + 12 + k, v); n('hit', t, .4, r + k, v - 22)
    n('bass', t, .5, r, 118); n('timp', t, .9, r + (12 if r < 38 else 0), 118); n('drm', t, 1.5, 49, 96); n('drm', t, .2, 36, 118)
def run(t, r): 
    for j, k in enumerate((0, 4, 7, 12, 16, 19)): n('glo', t + j * .05, .5, r + 36 + k, 78)
# ---------- 1. Italy: a tarantella, triplets of 0.2 s
t0, r = RV[0], 38; stab(t0, r); run(t0, r); T3 = B / 3
for j, k in enumerate((16, 17, 16, 12, 16, 19, 17, 14, 11, 12, 12, 12)): n('mand', t0 + j * T3, T3 * .95, r + 24 + k, 112 - 14 * (j % 3 > 0)); n('mandl', t0 + j * T3 + .012, T3 * .9, r + 24 + k - (4, 3, 4, 5, 4, 3, 3, 3, 4, 5, 5, 8)[j], 84)   # thirds and sixths below
for k, ch in enumerate(((0, 4, 7), (0, 4, 7), (-1, 2, 7), (0, 4, 7))):
    n('bass', t0 + k * B, .3, r + (0, 7, 7, 0)[k] - (0, 0, 0, 0)[k], 104)
    for h in (1, 2):
        for c in ch: n('acc', t0 + (k + h / 3) * B, .12, r + 24 + c, 70)
    for h in range(3): n('drm', t0 + (k + h / 3) * B, .1, 54, (96, 60, 78)[h])
    n('drm', t0 + k * B, .1, 36, 92)
# ---------- 2. Japan: a koto in the miyako scale, big drums
t0, r = RV[1], 39; stab(t0, r, 96, (0, 7, 12)); SC = [0, 1, 5, 7, 8]
for j in range(9): n('koto', t0 + .02 + j * .026, .8, r + 24 + SC[j % 5] + 12 * (j // 5), 74 + 4 * j)
for b, k, d in ((.5, 32, .5), (1, 31, .25), (1.25, 32, .25), (1.5, 31, .25), (1.75, 29, .25), (2, 25, .5), (2.5, 24, .25), (2.75, 20, .25), (3, 19, .5), (3.5, 24, .7)): n('koto', t0 + b * B, d * B + .35, r + k, 112 if b % 1 == 0 else 94)
for b, v in ((0, 124), (.75, 84), (1, 112), (2, 120), (2.5, 88), (2.75, 96), (3, 122)): n('taiko', t0 + b * B, .5, 45, v); 
for b in (.5, 1.5, 2.25, 3.5): n('drm', t0 + b * B, .1, 37, 86)
n('shaku', t0 + 1 * B, 1.7 * B, r + 36, 74); n('shaku', t0 + 2.75 * B, 1.0 * B, r + 31, 66); n('bass', t0 + 2 * B, 1.0, r, 96)
# ---------- 3. Egypt: the Hijaz scale, a goblet drum, tambourine
t0, r = RV[2], 40; stab(t0, r, 100)
for b, k, d in ((0, 24, .25), (.25, 25, .25), (.5, 28, .25), (.75, 29, .25), (1, 31, .5), (1.5, 29, .125), (1.625, 31, .125), (1.75, 29, .25), (2, 28, .25), (2.25, 29, .25), (2.5, 28, .25), (2.75, 25, .25), (3, 24, .75), (3.75, 23, .25), (4, 24, .8)): n('oud', t0 + b * B, d * B + .12, r + k, 118 if b % 1 == 0 else 100); n('sit', t0 + b * B, d * B + .1, r + k - 12, 72)
for b, k, v in ((0, 'D', 120), (.5, 'T', 96), (1.5, 'T', 100), (2, 'D', 114), (3, 'T', 104), (3.5, 'T', 74), (4, 'D', 118), (4.5, 'T', 90)): n('drm', t0 + b * B, .2, 64 if k == 'D' else 60, v); n('drm', t0 + b * B, .2, 41 if k == 'D' else 62, v - 14)
for q in range(20): n('drm', t0 + q * B / 4, .06, 54, 34 + 26 * (q % 4 == 2)); 
for k in (0, 7): n('str', t0, 5 * B, r + 12 + k, 66)
# ---------- 4. Czechia: a polka, six beats
t0, r = RV[3], 41; stab(t0, r); run(t0, r); H = [(0, 4, 7), (0, 4, 7), (-1, 2, 5), (-5, -1, 2), (0, 4, 7), (0, 4, 7)]
for k in range(6):
    n('tuba', t0 + k * B, .24, r + (0, -5, -10, -5, 0, -5)[k], 112); n('bass', t0 + k * B, .2, r + (0, -5, -10, -5, 0, -5)[k], 88); n('drm', t0 + k * B, .1, 36, 96)
    for h in (.5,):
        for c in H[k]: n('acc', t0 + (k + h) * B, .13, r + 24 + c, 84); n('trpt', t0 + (k + h) * B, .10, r + 24 + c, 48)
        n('drm', t0 + (k + h) * B, .1, 38, 74); n('drm', t0 + (k + h) * B, .1, 42, 70)
for b, k, d in ((0, 36, .25), (.25, 35, .25), (.5, 36, .25), (.75, 40, .25), (1, 43, .5), (1.5, 40, .5), (2, 41, .25), (2.25, 40, .25), (2.5, 38, .25), (2.75, 41, .25), (3, 40, .25), (3.25, 38, .25), (3.5, 35, .25), (3.75, 31, .25), (4, 36, .5), (4.5, 40, .25), (4.75, 43, .25), (5, 48, .5), (5.5, 43, .25)): n('clar', t0 + b * B, d * B * .9, r + k, 116 if b % 1 == 0 else 100); n('acc2', t0 + b * B, d * B * .85, r + k, 70)
# ---------- 5. France: a musette that is torn off, and comes back
Q = .4   # a quarter of the waltz: a bar is two beats of the reel
def waltz(t0, bars, v=1.0, start=0):
    CH = {'C': (36, (52, 55, 60)), 'G7': (43, (53, 55, 59)), 'F': (41, (53, 57, 60)), 'Am': (45, (52, 57, 60)), 'D7': (38, (54, 57, 60))}
    M = [('C', ((0, 76, 1), (1, 79, 1), (2, 84, 1))), ('G7', ((0, 83, 1.5), (1.5, 81, .5), (2, 79, 1))), ('Am', ((0, 81, 1), (1, 84, .5), (1.5, 83, .5), (2, 81, 1))), ('D7', ((0, 78, .5), (.5, 81, .5), (1, 84, 1), (2, 81, 1))), ('G7', ((0, 79, 1), (1, 77, .5), (1.5, 76, .5), (2, 74, 1))), ('C', ((0, 72, 3),))]
    for b in range(bars):
        c, m = M[(b + start) % 6]; a, h = CH[c]; t = t0 + b * 3 * Q; n('bass', t, .34, a, 92 * v); n('tuba', t, .2, a, 48 * v)
        for q in (1, 2):
            for k in h: n('acc', t + q * Q, .20, k, 62 * v)
            n('drm', t + q * Q, .08, 42, 40 * v)
        for x, k, d in m: n('acc2', t + x * Q, d * Q * .93, k, 100 * v); n('mand', t + x * Q, d * Q * .9, k - 12, 44 * v); n('clar', t + x * Q, d * Q * .85, k - 12, 40 * v)
stab(RV[4], 36, 112); run(RV[4], 36); waltz(RV[4] + .02, 1, 1.22)
waltz(36.6, 5, .92); t0 = 42.6
for k in (48, 55, 60, 64, 67): n('acc', t0, .9, k, 74)
for k in (72, 76, 84): n('acc2', t0, .9, k, 84)
n('bass', t0, .8, 36, 100); n('drm', t0, .8, 55, 66)
for j, k in enumerate((84, 88, 91, 96, 100, 103, 108)): n('glo', 42.98 + j * .055, .9, k, 84); n('cel', 42.98 + j * .055, .9, k - 12, 70)
# ---------- the sneaking tune of the frame: the opening and the score
def sneak(t0, beats, v=1.0, tune=True):
    RIFF = [(0, 62, .5), (.5, 65, .25), (.75, 69, .25), (1, 68, .5), (1.5, 69, .5), (2, 65, .5), (2.5, 62, .5), (3, 61, .5), (3.5, 62, .5), (4, 70, .5), (4.5, 69, .25), (4.75, 65, .25), (5, 67, .5), (5.5, 65, .5), (6, 64, .5), (6.5, 61, .5), (7, 62, .5), (7.5, 57, .5)]
    for b, k, d in RIFF:
        if b >= beats: break
        if tune: n('pizz', t0 + b * B, d * B * .8, k + 12, 104 * v); n('mar', t0 + b * B, d * B * .9, k, 92 * v); n('clar', t0 + b * B, d * B * .7, k, 46 * v)
    for b in range(beats):
        n('bass', t0 + b * B, .28, (38, 45, 41, 45, 34, 41, 45, 33)[b % 8], 106 * v); n('bass', t0 + (b + .5) * B, .16, (38, 45, 41, 44, 34, 41, 45, 37)[b % 8] + 12, 62 * v); n('drm', t0 + (b + .5) * B, .1, 37, 64 * v)
        if b % 2: n('drm', t0 + b * B, .1, 39, 84 * v)
        for q in range(4): n('drm', t0 + (b + q / 4) * B, .05, 42, (40, 22, 32, 24)[q] * v)
sneak(0, 5); n('drm', 0, .2, 36, 100)
for j in range(5): n('glo', w(0, '5') + .02 + j * .13, .4, (86, 88, 89, 91, 93)[j], 96); n('xyl', w(0, '5') + .02 + j * .13, .2, (74, 76, 77, 79, 81)[j], 80)
for j in range(13): n('xyl', w(0, 'no$') + .02 + j * .052, .12, 93 - 2 * j + (j % 3), 92 - 3 * j)   # the letters come down
for q in range(5): n('timp', 3.6 + q * .36, .3, 38, 104 - 6 * (q % 2)); 
for k in (62, 65, 68, 71): n('trem', 3.6, 1.75, k, 62); n('str', 3.6, .5, k - 12, 92)
n('timp', 3.6, .6, 38, 124); n('hit', 3.6, .5, 50, 84); n('rev', 5.55 - 1.3, 1.3, 60, 82)
S0 = 44.4; sneak(S0, 10, .96)
for k in (62, 65, 69, 74): n('brass', S0 + .3, .22, k, 92)
for j in range(4): t = w(7, 'How') + .30 + j * .42; n('glo', t, .5, (74, 77, 81, 86)[j] + 12, 78); n('xyl', t, .2, (74, 77, 81, 86)[j], 66)
t = w(7, 'Like') + .12; [n('glo', t + j * .06, .7, k, 90) for j, k in enumerate((86, 89, 93))]; t = w(7, 'follow') + .15; [n('glo', t + j * .06, .8, k, 96) for j, k in enumerate((88, 93, 98))]
for q in range(4): n('drm', 50.4 + q * B / 4, .06, 38, 44 + 14 * q); n('pizz', 50.4 + q * B / 4, .12, (69, 73, 76, 81)[q], 84 + 6 * q)
for f in FL[1:] + [44.4]:   # one beat of drums while the token turns
    for q in range(4): n('drm', f + q * B / 4, .06, 40 if q < 3 else 38, 52 + 13 * q)
# ---------- players
def play(name, notes, gain=.7):
    mid = mido.MidiFile(ticks_per_beat=1000); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=1000000)); ch = 9 if PROG[name] < 0 else 0
    if ch == 0: tr.append(mido.Message('program_change', program=PROG[name]))
    if name == 'acc2': tr += [mido.Message('control_change', control=101, value=0), mido.Message('control_change', control=100, value=0), mido.Message('control_change', control=6, value=2)]
    ev = sorted([(a, 1, k, v) for a, b, k, v in notes] + [(b, 0, k, 0) for a, b, k, v in notes]); now = 0
    for a, on, k, v in ev: q = max(0, round(a * 1000)); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=k, velocity=v, time=q - now)); now = q
    p = f'{OUT}/_{name}'; mid.save(p + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', str(gain), '-r', str(SR), '-R', '0', '-C', '0', '-F', p + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', p + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    x, _ = sf.read(p + '.wav', dtype='float32'); os.remove(p + '.wav'); os.remove(p + '.mid'); y = np.zeros((N, 2), 'f4'); m = min(len(x), N); y[:m] = x[:m]; return y
G = dict(bass=.74, pizz=.88, trem=.62, str=.55, xyl=1.10, glo=.58, mar=.72, brass=.62, timp=.72, hit=.36, rev=.46, mand=1.0, mandl=.62, acc=.80, acc2=.62, koto=1.10, shaku=.50, taiko=.95, oud=1.0, sit=.62, tuba=.66, clar=.60, trpt=.50, cel=.55, drm=1.02)
PAN = dict(pizz=-.25, trem=.2, xyl=.3, glo=.35, mar=-.3, mand=-.2, mandl=.4, acc=.3, acc2=-.12, koto=-.15, shaku=.35, oud=-.12, sit=.4, tuba=.12, clar=-.3, trpt=.4, cel=-.4, hit=.1, rev=0)
WET = dict(bass=.02, tuba=.05, drm=.10, timp=.18, taiko=.22, koto=.22, shaku=.34, brass=.2, str=.25, trem=.22, glo=.25, xyl=.14)
dry, wet = np.zeros((N, 2)), np.zeros((N, 2)); from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(3) as ex: Y = dict(zip(P, ex.map(lambda k: play(k, P[k]), P)))
t = np.arange(N) / SR
def cut(y): return y * np.where((t > CUT) & (t < 36.55), np.exp(-np.maximum(0, t - CUT) / .012), 1)[:, None]   # the record is torn off
for k, y in Y.items():
    y = cut(y) * G[k]; p = PAN.get(k, 0); y = y * np.array([np.sqrt((1 - p) / 2), np.sqrt((1 + p) / 2)]) * 1.414; e = WET.get(k, .12); dry += y * (1 - e * .4); wet += y * e
if os.environ.get('LEV'):   # loudness of each part where it plays, by section
    for a, b, nm in ((0, 3, 'open'), (3.6, 5.4, 'last'), (6, 9, 'guess1'), (9, 11.4, 'italy'), (15, 17.4, 'japan'), (21, 24, 'egypt'), (27.6, 31.2, 'czech'), (31.8, 34.8, 'guess5'), (34.8, 35.7, 'france'), (36.6, 42.6, 'musette'), (44.4, 50.4, 'score')):
        q = {k: 20 * np.log10(np.sqrt(((cut(y) * G[k])[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9) for k, y in Y.items()}; print(nm, ' '.join(f'{k}{v:.0f}' for k, v in sorted(q.items(), key=lambda z: -z[1]) if v > -62))
rv = Pedalboard([Reverb(room_size=.42, damping=.5, wet_level=1, dry_level=0, width=1)]); W = np.stack(rv(np.concatenate([wet[-SR * 3:] * 0, wet]).T.astype('f4'), SR), 1)[SR * 3:]; W *= np.where((t > CUT + .02) & (t < 36.55), np.exp(-np.maximum(0, t - CUT) / .16), 1)[:, None]; x = dry + W * 1.6
e = int(END * SR); x[:N - e] += x[e:]; x = x[:e]   # what still rings at the end is heard at the start: the reel is a loop
x = np.stack(Pedalboard([HighpassFilter(34), LowShelfFilter(110, 1.5), Compressor(threshold_db=-17, ratio=2.4, attack_ms=9, release_ms=140)])(x.T.astype('f4'), SR), 1); x = x / np.abs(x).max() * .62
g = np.ones(e)   # the tune steps back before a line starts and returns after it (audio.py ducks it once more)
for l in TM['lines']: a, b = l['start'], l['end']; g = np.minimum(g, 1 - .40 * np.clip(np.minimum((t[:e] - a + .12) / .12, (b + .30 - t[:e]) / .30), 0, 1))
for a, b, k in ((0, 3.6, 1.3), (36.6, 42.55, 1.55), (44.4, 46.4, .86), (46.4, 50.4, 1.08)): g *= 1 + (k - 1) * np.clip(np.minimum((t[:e] - a + .05) / .05, (b - t[:e]) / .15), 0, 1)   # the parts under the voice alone are thin, so they come up
x *= g[:, None]; sf.write(f'{OUT}/music.wav', x.astype('f4'), SR)
# ---------- recorded sounds and the score sheet for audio.py
S = []; s = lambda f, at, db, **k: S.append({'f': f, 't': round(at, 3), 'db': db, **k})
for i, r in enumerate(RV):
    for k in range(5): s('tick', FL[i] + B * (1 + k) - .035, -11 + (1.5 if i == 4 else 0), **{'from': .5, 'len': .5, 'out': .2, 'duck': 0, 'rate': 1 + .02 * k})
    if i < 4: s('cheer', r - .05, -9, **{'from': .42, 'len': min(2.4, (FL + [0])[i + 1] - r + .1), 'in': .02, 'out': 1.1, 'duck': 1})
s('snare_roll', 31.80, -7, **{'from': .02, 'len': 3.0, 'out': .03, 'duck': 0}); s('scratch_stop', CUT - .075, 1, **{'from': .5, 'len': .7, 'duck': 0}); s('gasp', CUT - .02, -2, len=1.1, duck=0)
s('clinks', 2.76, -10, **{'from': .55, 'len': 1.1, 'out': .5, 'rate': 1.15}); s('coin_land', 42.88, -4, **{'from': .02, 'len': 1.7, 'out': .6, 'duck': 0}); s('thin_wind', 39.0, -10, **{'from': .5, 'len': 3.4, 'in': .5, 'out': .8})
json.dump({'bpm': 100, 'gain': .5, 'end': END + 1, 'loop': True, 'sections': [{'t': 0, 'style': 'rest', 'chords': ['Dm']}], 'accents': [], 'samples': S, 'stems': [{'f': 'out/guess/music.wav', 'db': 1.5, 'duck': 1}], 'duck_fx': .3, 'limit': -3}, open(f'{D}/score.json', 'w'), separators=(',', ':')); print(len(S), 'samples;', {k: len(v) for k, v in P.items()})
