"""Music and sound list of the reel "stop": writes stories/stop/score.json and out/stop/waltz.wav.
A fairground waltz in A minor is cut like a record that sits on the Earth's axis: it turns as fast as the Earth does. The brake drags it down, "Full stop" kills it,
and it is wound up again at the end, so that the last bar of the reel runs into its first."""
import json, os, re, subprocess
import numpy as np, mido, soundfile as sf
from scipy.interpolate import PchipInterpolator
from scipy.signal import resample_poly
from pedalboard import Pedalboard, Reverb, LowpassFilter, HighpassFilter, Compressor
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(D)); OUT = f'{R}/out/stop'; TM = json.load(open(f'{D}/timing.json')); M = json.load(open(f'{OUT}/meta.json')); END = M['duration']; SR = 44100
def w(l, pat, k=0): return [x['s'] for x in TM['lines'][l]['words'] if re.match(pat, x['w'])][k]
SPL, DRA = [next(t for t, k in M['cues'] if k == q) for q in ('x_splash', 'x_drain')]
STOP, BRAKE, FULL, BUT, LIKE = w(0, 'stop'), w(1, 'Brake'), w(5, 'stop'), w(6, 'But'), w(10, 'Like')
# ---------- the record: 3 bars of run-up, 16 bars of tune, 4 bars more
BPM = 176; B = 60 / BPM; PRE = 3; CH = {'Am': (45, [57, 60, 64]), 'Dm': (38, [57, 62, 65]), 'E7': (40, [56, 62, 64]), 'F': (41, [57, 60, 65]), 'C': (36, [55, 60, 64]), 'E7b': (47, [56, 62, 64])}
TUNE = [('E7', [(0, 76, .5), (.5, 75, .5), (1, 76, .5), (1.5, 75, .5), (2, 76, .5), (2.5, 78, .5)]), ('E7', [(0, 80, 1), (1, 83, 1), (2, 80, 1)]), ('E7', [(0, 76, .5), (.5, 78, .5), (1, 80, .5), (1.5, 81, .5), (2, 83, .5), (2.5, 86, .5)])] + [
 ('Am', [(0, 88, 1), (1, 81, 1), (2, 84, 1)]), ('Am', [(0, 83, 1.5), (1.5, 81, .5), (2, 76, 1)]), ('Dm', [(0, 77, 1), (1, 81, 1), (2, 86, 1)]), ('Dm', [(0, 84, 1.5), (1.5, 83, .5), (2, 81, 1)]),
 ('E7', [(0, 80, 1), (1, 83, 1), (2, 88, 1)]), ('E7', [(0, 86, .5), (.5, 84, .5), (1, 83, .5), (1.5, 81, .5), (2, 80, .5), (2.5, 83, .5)]), ('Am', [(0, 81, 2), (2, 76, 1)]), ('Am', [(0, 81, 1.5), (2, 81, 1)]),
 ('F', [(0, 81, 1), (1, 84, 1), (2, 89, 1)]), ('F', [(0, 88, 1.5), (1.5, 86, .5), (2, 84, 1)]), ('C', [(0, 79, 1), (1, 84, 1), (2, 88, 1)]), ('C', [(0, 86, 1.5), (1.5, 84, .5), (2, 79, 1)]),
 ('Dm', [(0, 77, 1), (1, 81, 1), (2, 86, 1)]), ('E7', [(0, 80, 1), (1, 83, 1), (2, 88, 1)]), ('Am', [(0, 81, .5), (.5, 84, .5), (1, 83, .5), (1.5, 81, .5), (2, 80, .5), (2.5, 83, .5)]), ('Am', [(0, 81, 2.6)]),
 ('Am', [(0, 88, 1), (1, 81, 1), (2, 84, 1)]), ('Am', [(0, 83, 1.5), (1.5, 81, .5), (2, 76, 1)]), ('Dm', [(0, 77, 1), (1, 81, 1), (2, 86, 1)]), ('Dm', [(0, 84, 1.5), (1.5, 83, .5), (2, 81, 1)])]
def midi(parts, name):   # parts: [(program, volume, pan, [(beat, key, beats, velocity)])]; program -1 = drums
    mid = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM))); ev = []
    for i, (prog, vol, pan, notes) in enumerate(parts):
        ch = 9 if prog < 0 else i
        if prog >= 0: ev.append((0, 0, mido.Message('program_change', channel=ch, program=prog)))
        ev += [(0, 0, mido.Message('control_change', channel=ch, control=c, value=v)) for c, v in ((7, vol), (10, pan), (91, 30))]
        for b, k, d, v in notes: ev += [(b, 2, mido.Message('note_on', channel=ch, note=k, velocity=v)), (b + d * .94, 1, mido.Message('note_off', channel=ch, note=k, velocity=0))]
    last = 0
    for b, _, m in sorted(ev, key=lambda e: (e[0], e[1])): k = round(b * 480); tr.append(m.copy(time=k - last)); last = k
    p = f'{OUT}/{name}.mid'; mid.save(p); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', p[:-3] + 'wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', p], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    x, _ = sf.read(p[:-3] + 'wav', dtype='float32'); return x
mel = [(i * 3 + b, k, d, 104 if b == 0 else 92) for i, (_, m) in enumerate(TUNE) for b, k, d in m]; bass, pah, tri, sn, bd = [], [], [], [], []
for i, (c, _) in enumerate(TUNE):
    r, v = CH[c]; bass.append((i * 3, r if i % 2 == 0 else (r + 7 if r < 43 else r - 5), .9, 108)); bd.append((i * 3, 36, .2, 92)); tri.append((i * 3, 81, .5, 70))
    for b in (1, 2): pah += [(i * 3 + b, k, .42, 78) for k in v]; sn.append((i * 3 + b, 38, .15, 34)); tri.append((i * 3 + b, 80, .2, 52))
L = {'mel': midi([(82, 92, 58, mel), (72, 70, 74, mel), (9, 84, 80, [(b, k, d, v - 12) for b, k, d, v in mel])], 'w_mel'), 'har': midi([(58, 112, 60, bass), (21, 84, 44, pah), (20, 60, 86, pah)], 'w_har'), 'drm': midi([(-1, 88, 64, tri + sn + bd)], 'w_drm'), 'box': midi([(10, 118, 64, mel), (8, 80, 50, [(b, k - 12, d, v - 26) for b, k, d, v in mel])], 'w_box')}
# ---------- how fast the record turns
rate = PchipInterpolator(*zip((0, 1), (STOP, 1), (STOP + .45, .80), (3.5, .74), (BRAKE, .72), (BRAKE + .7, .635), (11, .60), (15.3, .57), (21, .535), (26.1, .475), (FULL - .12, .47), (FULL + .02, .33), (FULL + .33, 0)))
Q = 8; N = int(END * SR); t = np.arange(N) / SR; r = np.where(t < FULL + .33, rate(np.minimum(t, FULL + .33)), 0) * (1 + .004 * np.sin(2 * np.pi * .55 * t) * np.clip((t - 1.2) / 2, 0, 1)); e0 = LIKE - .02; up = np.clip((t - e0) / (END - e0), 0, 1) ** 1.2; P0 = PRE * 3 * B
fwd = P0 + np.concatenate([[0], np.cumsum(r)[:-1]]) / SR; back = np.cumsum(up[::-1])[::-1] / SR; pos = np.where(t < FULL + 1, fwd, P0 - back); spin = np.where(t < FULL + 1, r, up); print('record used: to bar %.1f, run-up %.2f bars' % ((fwd[int((FULL + .33) * SR)] - P0) / (3 * B), back[int(e0 * SR)] / (3 * B)))
g = lambda *k: np.interp(t, *zip(*k)); late = t > FULL + 1
G = {'mel': np.where(late, 1, g((0, 1), (4, .9), (BRAKE, .62), (11, .20), (15, .12), (FULL, .16))), 'har': np.where(late, 1, g((0, 1), (11, .92), (FULL, .95))), 'drm': np.where(late, 1, g((0, 1), (4, .85), (BRAKE, .7), (BRAKE + 1.2, .12), (FULL, .1))), 'box': np.where(late, 0, g((0, 0), (4, .25), (BRAKE, .55), (11, .85), (FULL, .9)))}
x = np.zeros((N, 2), 'f8'); gate = np.clip(spin / .10, 0, 1)
for k, a in L.items():
    a4 = resample_poly(a, 4, 1, axis=0)
    for c in (0, 1): x[:, c] += np.interp(pos * SR * 4, np.arange(len(a4)), a4[:, c]) * G[k] * gate
x = (x / np.abs(x).max()).astype('f4'); loop = np.concatenate([x[-4 * SR:], x]); wet = Pedalboard([Reverb(room_size=.72, damping=.45, wet_level=1, dry_level=0, width=1)])(loop.T, SR).T[4 * SR:]; wg = np.where(late, .10, g((0, .10), (4, .16), (11, .34), (26, .42), (END, .42)))[:, None]
y = x + wet * wg; y = Pedalboard([HighpassFilter(38), Compressor(threshold_db=-16, ratio=2.2, attack_ms=12, release_ms=180)])(y.T.astype('f4'), SR).T; y = y / np.abs(y).max() * .5; sf.write(f'{OUT}/waltz.wav', y.astype('f4'), SR)
# ---------- the rest
c7, now, two, walk, syd, good, air, quito, camp, where, under, outof = w(7, '7'), w(7, 'now'), w(7, '2'), w(7, 'walk'), w(7, 'Sydney'), w(8, 'Good'), w(8, 'air'), w(8, 'Quito'), w(8, 'Camp'), w(9, 'where'), w(9, 'under'), w(9, 'out')
bpm = 118; BAR = 240 / bpm; sec = lambda a, b, style, ch, lv: {'t': round(a, 3), 'style': style, 'chords': ch, 'bars': (b - a) / len(ch) / BAR, 'level': lv}; rest = lambda a: {'t': round(a, 3), 'style': 'rest', 'chords': ['Am']}
S = []; s = lambda f, at, db, **k: S.append({'f': f, 't': round(at, 3), 'db': db, **k})
s('lever', STOP - .55, 1, len=1.9, duck=0); s('train_brake', STOP + .06, -10, **{'from': 1.0, 'len': 3.5, 'in': .08, 'out': 1.2}); s('chain', 4.15, -9, **{'from': .4, 'len': 1.0}); s('waves', 4.9, -9, **{'from': 1, 'len': 3.2, 'in': 1.2, 'out': 1.2})
s('train_brake', BRAKE - .02, -12, **{'from': 3.2, 'len': 1.7, 'rate': 1.18, 'in': .03, 'out': .6}); s('drain_away', BRAKE + .85, -10, **{'from': .1, 'len': 2.6, 'in': .3, 'out': 1.0}); s('waves', 11.2, -11, **{'from': 3, 'len': 4.6, 'in': .6, 'out': .8}); s('waves', 21.4, -10, **{'from': 1.5, 'len': 5.2, 'in': .8, 'out': .8, 'rate': .85})
pan = {'ie': -.5, 'gb': -.4, 'is': -.6, 'be': -.1, 'lu': -.1, 'fi': .3, 'se': .2, 'ee': .5, 'lv': .5, 'lt': .45, 'by': .5}; last = -9
for at, k in M['cues']:   # every flag that goes under: one gulp, deeper for the big moments
    if k.startswith('x_') and len(k) == 4:
        big = k in ('x_dk', 'x_cz'); near = at - last < .2; last = at; s('glug', at - .33 / (.72 if big else 1), -6 if big else -11 - 3 * near, rate=.72 if big else 1.0 + .06 * ((len(S) * 5) % 7 - 3), pan=pan.get(k[2:], 0), duck=0)
s('chain', 26.0, -8, **{'from': .4, 'len': 1.1}); s('lever', FULL - .55, 3, len=1.9, duck=0); s('plunge', SPL - .02, 0, len=3.2, out=1.4); s('deep', SPL + .1, -7, **{'from': .6, 'len': BUT - SPL - .3, 'in': .5, 'out': .5}); s('sonar', 28.98, -8, pan=.3); s('sonar', 30.02, -11, pan=-.3, len=1.0)
s('drain_away', DRA - .35, -1.5, **{'from': 0, 'len': 3.9, 'out': 1.6}); s('waves', 32.4, -12, **{'from': 2, 'len': 3.4, 'in': .8, 'out': 1.2}); s('steps', walk - .30, -5, **{'from': .1, 'len': syd - walk + .75, 'rate': 1.12, 'out': .5})
s('gasp', good - .66, -3, len=.95, duck=0); s('thin_wind', good - .2, -7, **{'from': .4, 'len': 6.4, 'in': .8, 'out': 1.0}); s('waves', camp + .55, -9, **{'from': 2, 'len': 2.2, 'in': .4, 'out': .9}); s('clicks', camp + 1.2, -14, len=1.3); s('glug', under - .12, -8, rate=.8, duck=0); s('thin_wind', outof - .15, -8, **{'from': 3.4, 'len': 1.5, 'in': .2, 'out': .5})
s('chain', LIKE - .28, -9, **{'from': .35, 'len': 1.3}); s('chain', END - 1.0, -12, **{'from': .5, 'len': .8, 'rate': 1.1})
run = [72, 74, 76, 77, 79, 81, 83]; chimes = [{'prog': 9, 'len': 1.2, 'at': [[round(c7 + .08 + i * .06, 3), k, 74] for i, k in enumerate(run)] + [[round(two, 3), k, 96] for k in (72, 79, 84)]}, {'prog': 10, 'len': 1.4, 'at': [[round(camp + 1.27 + i * .05, 3), 88 - 2 * i, 60] for i in range(8)] + [[round(camp + 1.6 + i * .06, 3), 69 + [0, 3, 7, 12, 15][i % 5] + 12 * (i // 5), 62] for i in range(13)]}]
score = {'bpm': bpm, 'gain': .5, 'end': END + 1, 'loop': True, 'mute': [[0, BUT - .15], [LIKE - .06, END + 1]], 'sections': [rest(0), sec(BUT, c7, 'wonder', ['F', 'C', 'G', 'Am'], 1.25), sec(c7, good - .75, 'pulse', ['C', 'G', 'Am', 'F'], 1.2), rest(good - .75), sec(air, where - .3, 'hush', ['Dm', 'Am', 'E7'], 1.1), sec(where - .3, LIKE - .06, 'tension', ['Am', 'F', 'E7'], 1.1), rest(LIKE - .06)],
         'chimes': chimes, 'accents': [{'t': FULL, 'kind': 'taiko'}, {'t': w(6, 'land'), 'kind': 'cymbal', 'vel': 84}, {'t': two, 'kind': 'taiko'}], 'samples': S, 'stems': [{'f': 'out/stop/waltz.wav', 'db': -1.0, 'duck': 1}], 'duck_fx': .35, 'limit': -3}
json.dump(score, open(f'{D}/score.json', 'w'), separators=(',', ':')); print(len(S), 'samples, end', END)
