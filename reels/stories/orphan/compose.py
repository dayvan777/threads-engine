"""Music and sound list of the reel "orphan": writes out/orphan/music.wav and stories/orphan/score.json.
One tune, "Sakura, Sakura" (traditional, Japan, Edo period): koto, shamisen and big drums bring the wave in, and the ninth beat is the moment it hits.
When the scientists run the clock backwards, the recording of the first five seconds really runs backwards, on the same beat, and ends with its first note where the wave began.
The usual suspects get a night-club band, the night in the village gets plain low strings and no quotation, the bedroom gets the tune as a lullaby in the major."""
import json, math, os, random, re, subprocess, sys
import numpy as np, soundfile as sf
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(D)); sys.path.insert(0, R)
from quiz_band import Band, KIT, SR
KIT.update(koto=(107, 1.05, -.18, .16), sham=(106, .80, .25, .12), shak=(77, .80, -.05, .34), low=(48, .66, 0, .25), vlc=(42, .95, .12, .22), vln=(40, .70, -.12, .28), tbn=(57, .62, .1, .2), horn=(60, .95, -.08, .26), tuba=(58, .9, 0, .12), bell=(14, .55, 0, .4), mute=(59, .74, .16, .16),
           brus=(-41, 1.25, .05, .10), wood=(-1, .80, .2, .12), vib=(11, .72, .24, .26), ub=(32, 1.10, 0, .05), mbox=(10, .95, .1, .26), chor=(52, .60, 0, .42), bsn=(70, .9, -.2, .14), sub=(38, .5, 0, 0), cb=(43, .9, 0, .14))
END = 59.2; TM = json.load(open(f'{D}/timing.json')); w = lambda l, pat, k=0: [x['s'] for x in TM['lines'][l]['words'] if re.match(pat, x['w'])][k]
T0, HIT, NONE, OUT = .045, w(0, 'hits'), 5.32, 6.12; B0 = (OUT - T0) / 16
QM, YR, LAMP, COLD, STAMP, DARK = 6.95, 8.57, (9.35, 10.22), w(2, 'cold'), w(2, 'orphan'), 13.25
SPOT = [w(3, 'South') - .06, w(3, 'Kam') - .05, w(3, 'Alaska') - .08]; ALI = [w(3, 'alibi') - .62, w(3, 'alibi') - .32, w(3, 'alibi') - .02]; DESK2, RET, IN, SRC = 19.15, 20.40, 21.5, 25.50
NORTH, NINE, WOOD, DEAD, LAST, Y99, NOT = w(5, 'North'), w(5, '9'), 29.2, w(6, 'Dead'), w(6, 'Last'), w(6, '1699'), 35.10
NIGHT, SHOOK, SEA, LIGHT, OVER = 36.32, w(7, 'ground') + .26, w(7, 'sea'), (42.22, 42.40, 42.58, 42.80), 43.06
SNAP, LOAD, GRID, P10, P15, ZOOM, CITY = w(8, '9'), w(8, 'loading'), 47.28, w(8, '10') + .02, w(8, '15'), 50.62, 51.35
PIN = [w(9, 'Vanc'), w(9, 'Seat'), w(9, 'Port')]; WOULD, ROOM, LIKE, FOL = w(9, 'Would'), 55.06, w(9, 'Like'), w(9, 'follow'); STEP = [56.72, 56.86, 57.02, w(9, 'shoes') + .02, 57.44, w(9, 'bed') + .04]; PUSH = 57.96
M = Band(f'{R}/out/orphan', END, cuts=[(NONE + .06, OUT - .02)]); rn = random.Random(7)
# (beat, length, semitones above A): bars 1 to 6 of the tune
SAK = [(0, 1, 0), (1, 1, 0), (2, 2, 2), (4, 1, 0), (5, 1, 0), (6, 2, 2), (8, 1, 0), (9, 1, 2), (10, 1, 3), (11, 1, 2), (12, 1, 0), (13, .5, 2), (13.5, .5, 0), (14, 2, -4), (16, 1, -5), (17, 1, -9), (18, 1, -5), (19, 1, -4), (20, 1, -5), (21, .5, -5), (21.5, .5, -9), (22, 2, -10)]
IN_ = [0, 2, 3, 7, 8]   # A B C E F: the scale of the tune
deg = lambda i: 12 * (i // 5) + IN_[i % 5]
def crash(n, t, root, ch, v=1.0, cym=49, d=.6):
    for k in ch: n('brass', t, d, k, 104 * v); n('low', t, d * 1.6, k, 96 * v)
    for k in (ch[0] - 12, ch[1], ch[2]): n('hit', t, .5, k, 88 * v)
    n('timp', t, 1.3, root + (12 if root < 36 else 0), 122 * v); n('taiko', t, .9, 38, 120 * v); n('bass', t, .6, root, 116 * v); n('drm', t, .3, 36, 116 * v); cym and n('drm', t, 1.8, cym, 92 * v); n('tuba', t, d, root, 100 * v)
def drums(n, t, bt, v=1.0, fill=False):   # one bar of four on the big drums: don - ko don doko don ko don ka
    for b, k, x in ((0, 38, 122), (.5, 50, 66), (1, 42, 98), (1.5, 50, 60), (1.75, 50, 70), (2, 38, 116), (2.5, 50, 66), (3, 42, 100), (3.5, 50, 72), (3.75, 50, 80)): n('taiko', t + b * bt, .5, k, x * v)
    for b in (.5, 1.5, 2.5, 3.5): n('wood', t + b * bt, .05, 37, 62 * v)
    if fill: [n('taiko', t + (3 + q / 4) * bt, .3, 45, (70 + 14 * q) * v) for q in range(4)]
# ---------- 1. the wave: bars 1 to 4, loud until nobody feels anything
def hook(n, v=1.0):
    t = lambda b: T0 + b * B0
    crash(n, T0, 33, (57, 64, 69), .82 * v)
    for b, l, k in SAK:
        if b >= 16: continue
        q = .62 if b >= 12 else 1; n('koto', t(b), l * B0 * .96, 69 + k, 118 * v * q); n('koto', t(b), l * B0 * .96, 57 + k, 92 * v * q); b < 12 and n('sham', t(b), l * B0 * .8, 69 + k, 96 * v)
        if b < 12: n('vln', t(b), l * B0 * .9, 81 + k, 66 * v)
        if l == 2 and b < 12: [n('koto', t(b + 1 + j / 4), .2, 81 + (2, 0, -4, -5)[j], 78 * v) for j in range(4)]
    for b in range(0, 12):   # the restless string under it
        for h in range(4): n('sham', t(b + h / 4), B0 / 4 * .8, (45, 57, 52, 57)[h], (74 if h == 0 else 52) * v)
        n('trem', t(b), B0 * 1.02, 57 if b < 8 else 53, (44 + 4 * b) * v); n('trem', t(b), B0 * 1.02, 64 if b < 8 else 60, (40 + 4 * b) * v)
        if b % 2 == 0: n('bass', t(b), B0 * 1.5, 33 if b < 8 else 41, 106 * v); n('low', t(b), B0 * 2, 45 if b < 8 else 41, 84 * v)
    drums(n, t(0), B0, v); drums(n, t(4), B0, v, True); crash(n, HIT, 41, (53, 60, 64, 69), .92 * v, 57, .8); drums(n, t(8), B0, .8 * v)
    for b in (12, 13, 14): n('pizz', t(b), .1, 45, 70 * v)   # but: only a plucked string is left, and it stops
hook(M.n); n = M.n; n('wood', NONE, .1, 76, 118); n('wood', NONE, .1, 77, 104); n('pizz', NONE, .1, 33, 96); n('timp', NONE, .25, 45, 80)
# ---------- 2. out of the stamp: a harp falls, the question mark asks
for j in range(15): n('harp', OUT + .085 * j, .9, 57 + deg(14 - j), 84 - 2 * j); n('koto', OUT + .085 * j, .5, 45 + deg(14 - j), 50)
n('low', OUT, 2.2, 45, 62); n('low', OUT, 2.2, 52, 50); n('vlc', OUT, 2.1, 33 + 12, 58)
for p, o in (('pizz', 0), ('clar', 0), ('xyl', 12)): n(p, QM, .10, 71 + o, 92); n(p, QM + .13, .34, 77 + o, 104)
for t, k in ((w(1, 'sent'), 64), (w(1, 'it'), 65)): n('pizz', t, .15, k, 84); n('bsn', t, .2, k - 24, 78)
n('pizz', 8.1, .3, 57, 70)
# ---------- 3. three hundred years in eight beats, every one colder than the last
B3 = (10.86 - YR) / 8; y = lambda b: YR + b * B3
for b, l, k in SAK[:6]: n('cel', y(b), l * B3, 81 + k, 100); n('glo', y(b), l * B3, 81 + k, 62); n('koto', y(b), l * B3, 69 + k, 72)
for h in range(18): n('wood', y(h / 2), .04, 76 if h % 2 == 0 else 77, 62 if h % 2 == 0 else 44); n('pizz', y(h / 2), .08, 57 if h % 2 == 0 else 64, 62)
for a, b, r, ch in ((YR, LAMP[0], 45, (60, 64, 69)), (LAMP[0], LAMP[1], 41, (60, 65, 69)), (LAMP[1], STAMP, 40, (59, 65, 71))): n('low', a, b - a, r, 72); n('cb', a, b - a, r - 12 + (12 if r < 40 else 0), 70); [n('trem', a, b - a, k, 46) for k in ch]; n('pizz', a, .3, r, 96); n('timp', a, .6, r, 62)
for j in range(16): t = COLD + .078 * j; n('cel', t, .4, 84 + deg(rn.randrange(0, 9)), 34 + 3 * (j % 5)); j % 3 == 0 and n('glo', t, .5, 84 + deg(rn.randrange(3, 10)), 42)
n('vln', COLD, STAMP - COLD, 88, 50); n('vln', COLD, STAMP - COLD, 89, 44)
crash(n, STAMP, 33, (57, 64, 65, 69), .92, 49, .7); n('koto', STAMP, .5, 45, 110); n('bell', w(2, 'tsunami'), 1.6, 57, 76); n('low', STAMP + .6, .9, 45, 60)
# ---------- 4. the usual suspects: brushes, a walking bass, a trumpet with a hat on it
N0, BN = 13.30, .5; sw = lambda b: N0 + BN * (math.floor(b) + (2 / 3 if b % 1 > .3 else 0))
for b, k in enumerate((33, 36, 38, 39, 40, 43, 45, 46, 45, 40, 36)): t = N0 + b * BN; n('ub', t, .44, k, 112); n('ub', sw(b + .5), .12, k, 56)
for b in range(11):
    t = N0 + b * BN; n('brus', t, .2, 51, 92); b % 2 and (n('brus', sw(b + .5), .1, 51, 66), n('brus', t, .05, 44, 84), n('wood', t, .06, 37, 84)); n('brus', t, .2, 38, 44 if b % 2 == 0 else 70)
for b, ch in ((1.5, (60, 64, 66)), (3.5, (60, 64, 66)), (5.5, (61, 65, 67)), (7.5, (62, 66, 68))): [n('vib', sw(b), .22, k, 74) for k in ch]
for b, l, k in ((.0, .5, 0), (.5, .4, 0), (1, 1.2, 2), (2, .5, 0), (2.5, .35, 0)): n('mute', sw(b), l * BN, 69 + k, 92)
for s_, (t, o) in enumerate(zip(SPOT, (0, 1, 2))):
    for k in (57, 60, 64, 68): n('brass', t, .16, k + o, 100); n('hit', t, .25, k + o, 78)
    n('timp', t, .6, 45 + o, 110); n('drm', t, .5, 57, 62); [n('mute', t + .42 + j * .11, .10, 76 - j + o, 84) for j in range(4)]
for t, ch, r in zip(ALI, ((60, 64, 67), (62, 65, 69), (64, 68, 71)), (36, 38, 40)):
    for k in ch: n('pizz', t, .12, k, 100); n('xyl', t, .12, k + 12, 92); n('clar', t, .13, k + 12, 84); n('mandl', t, .2, k, 70)
    n('ub', t, .2, r, 104); n('brus', t, .1, 38, 92)
n('bsn', 18.66, .16, 45, 96); n('bsn', 18.84, .26, 44, 90); n('ub', 18.84, .26, 32, 100)
# ---------- 5. the ice breaks, the letter goes back
for j in range(7): t = DESK2 + .05 + j * .17; n('trem', t, .18, 52 + j, 50 + 6 * j); n('trem', t, .18, 59 + j, 46 + 6 * j); n('pizz', t, .1, 64 + j, 62 + 6 * j); n('pizz', t + .085, .06, 64 + j, 44 + 5 * j)
for q in range(12): n('timp', RET - .72 + .06 * q, .07, 40, 44 + 6 * q)
crash(n, RET, 40, (52, 59, 64, 68), .95, 57, .35)
z = lambda b: SRC - b * B0   # beat b of the first bars, counted back from the source
for b, l, k in SAK:
    if b + l <= 13: t, d = z(b + l), l * B0; v = .70 + .30 * (1 - b / 13); n('koto', t, d * .9, 69 + k, 110 * v); n('mar', t, d * .7, 69 + k, 92 * v); n('xyl', t, d * .5, 81 + k, 74 * v); b < 8 and n('sham', t, d * .8, 69 + k, 92 * v)
for b in range(13, 0, -1):
    t = z(b); g = (13 - b) / 12; r = 41 if 8 < b <= 12 else 45
    n('taiko', t, .5, 38 if b % 2 else 42, 72 + 48 * g); n('taiko', t + B0 * .5, .3, 50, 50 + 30 * g); n('taiko', t + B0 * .75, .3, 50, 46 + 36 * g); n('drm', t, .1, 36, 66 + 46 * g)
    for h in range(4): n('drm', t + h * B0 / 4, .04, 42, (40 if h % 2 == 0 else 26) + 26 * g)
    for h in (0, .5): n('bass', t + h * B0, B0 * .42, (r - 12 if r > 43 else r) + (12 if h else 0), 84 + 28 * g)
    for k in ((57, 60, 65) if 8 < b <= 12 else (57, 60, 64)): n('trem', t, B0 * 1.02, k + (12 if g > .6 else 0), 40 + 44 * g)
for q in range(16): n('drm', SRC - .76 + q * .76 / 16, .04, 38, 36 + 5 * q)
n('rev', SRC - 1.35, 1.35, 60, 104)
# ---------- 6. it ends here
crash(n, SRC, 41, (53, 60, 65, 69), .98, 49, .9); crash(n, NORTH, 43, (55, 62, 67, 71), .80, 57, .8); crash(n, NINE + .02, 33, (57, 64, 69, 72), .74, 0, 1.0); n('bell', 27.78, 1.6, 69, 92)
for t, d, k in ((SRC, .48, 69), (SRC + .5, .48, 72), (NORTH, .6, 74), (NORTH + .62, .5, 71), (NINE + .02, 1.3, 76)): n('horn', t, d, k, 108); n('horn', t, d, k - 12, 84); n('vln', t, d, k + 12, 70)
for a, b, ch in ((SRC, NORTH, (53, 60, 65, 69)), (NORTH, NINE, (55, 62, 67, 71)), (NINE, 29.0, (57, 64, 69, 72))): [n('trem', a, b - a, k, 52) for k in ch]
# ---------- 7. the forest: one bamboo flute in the fog, then ten rings and an eleventh that never grew
n('chor', 29.3, 3.4, 57, 52); n('chor', 29.3, 3.4, 64, 46); n('low', 29.3, 2.3, 45, 50); n('low', 31.6, 1.8, 41, 54); n('chor', 32.4, 1.2, 65, 50)
for t, d, k in ((29.55, .55, 69), (30.10, .5, 71), (30.60, .62, 72), (31.25, .6, 71), (31.90, .5, 69), (32.40, .26, 71), (32.66, .28, 69), (32.95, .7, 65)): n('shak', t, d, k, 84)
for t, k in ((29.55, 57), (30.6, 64), (31.9, 53), (32.95, 60)): n('harp', t, 1.4, k, 66); n('harp', t + .07, 1.2, k + 7, 50)
ring = [LAST - .15 + (Y99 + .05 - LAST + .15) * math.acos(1 - 2 * j / 10) / math.pi for j in range(1, 10)] + [Y99]
for j, t in enumerate(ring[:-1]): n('mar', t, .2, 57 + deg(j), 78 + 3 * j); n('pizz', t, .12, 57 + deg(j), 70 + 3 * j); n('cel', t, .3, 69 + deg(j), 52 + 3 * j)
for k in (45, 52, 57): n('low', Y99, 1.0, k, 84)
n('bell', Y99, 1.5, 57, 112); n('timp', Y99, 1.2, 33 + 12, 104); n('taiko', Y99, .8, 38, 96); n('mar', Y99, .5, 45, 104); n('wood', NOT, .08, 77, 100); n('pizz', NOT, .1, 33, 78)
# ---------- 8. the night: low strings, nothing borrowed
for a, b, r, ch in ((36.35, 37.66, 45, (52, 57, 60)), (37.66, 38.84, 41, (53, 57, 60)), (38.84, 40.16, 48, (52, 55, 60)), (40.16, SEA - .3, 40, (52, 53, 59))): n('cb', a, b - a, r - 12 if r > 43 else r, 74); [n('low', a, b - a, k, 56) for k in (r, *ch)]; n('harp', a, 1.2, r, 64); n('harp', a + .24, 1.0, ch[1], 50); n('harp', a + .48, 1.0, ch[2], 46)
for t, d, k in ((36.56, 1.0, 64), (37.72, 1.05, 65), (38.86, .55, 67), (39.44, .70, 64)): n('vlc', t, d, k - 7 if k > 66 else k, 88)
for q in range(30): t = SHOOK - .2 + q * .05; n('timp', t, .06, 40, 52 + 24 * math.sin(min(1, q / 10) * 1.57)); q % 2 == 0 and n('taiko', t, .2, 36, 56 + (q % 4) * 6)
n('cb', SHOOK - .2, 1.3, 28, 96); n('cb', SHOOK - .2, 1.3, 29, 88)
for j in range(12): t = SEA - .30 + j * .128; n('trem', t, .14, 45 + j, 54 + 5 * j); n('trem', t, .14, 52 + j, 50 + 5 * j); n('low', t, .14, 33 + j, 60 + 5 * j); n('timp', t, .12, 40, 50 + 5 * j); n('timp', t + .064, .1, 40, 44 + 5 * j)
for t, k in zip(LIGHT, (76, 72, 69, 64)): n('chor', SEA - .3, t - SEA + .3, k, 74); n('low', SEA - .3, t - SEA + .3, k, 62); n('pizz', t, .1, k, 96); n('cel', t, .5, k + 12, 70)   # four windows, four voices
n('rev', OVER - 1.35, 1.35, 60, 110); n('timp', OVER, 1.5, 40, 116); n('taiko', OVER, 1.0, 36, 120); n('bass', OVER, 1.4, 28, 110)
# ---------- 9. under the sea: waiting, then the snap, then it loads again
n('cb', 43.3, 1.56, 28, 76); n('sub', 43.3, 1.5, 28, 70); [n('trem', 44.1 + .1 * j, .11, 64 + (j % 2), 34 + 7 * j) for j in range(8)]; n('rev', SNAP - .9, .9, 64, 92)
crash(n, SNAP, 28, (52, 59, 64, 65), 1.15, 49, .8); [n('taiko', SNAP + .19 * (j + 1), .4, 38, 104 - 15 * j) for j in range(5)]
L0 = w(8, 'And')
for h in range(9): t = L0 + h * .19; n('pizz', t, .09, 52 if h % 2 == 0 else 53, 82); n('ub', t, .12, 40 if h % 2 == 0 else 41, 92); n('wood', t, .04, 76 if h % 2 == 0 else 77, 52)
seg = [LOAD - .30 + (47.72 - LOAD + .30) * math.acos(1 - 2 * min(1, i / 22 / .88)) / math.pi for i in range(20)]
for i, t in enumerate(seg):
    if t < GRID + .05: n('xyl', t, .07, 64 + i, 70 + 3 * i); n('mar', t, .08, 52 + i, 78 + 3 * i); n('trem', t, .12, 52 + i, 44 + 4 * i); n('low', t, .1, 40 + i, 60 + 3 * i)
# ---------- 10. a hundred stamps: bars 1 and 2 once more
for j in range(15): n('koto', GRID + .10 + .034 * j, .2, 57 + deg(14 - j if j % 2 else 15 - j // 2), 90); n('pizz', GRID + .10 + .034 * j, .08, 57 + deg(j), 76); n('xyl', GRID + .10 + .034 * j, .08, 69 + deg(j), 58)
BG = (P15 - P10); g10 = lambda b: P10 + b * BG
crash(n, P10, 33, (57, 64, 69), .86, 57, .3); crash(n, P15, 41, (53, 60, 65, 69), .90, 49, .5)
for b, l, k in SAK[:6]:
    if g10(b) < ZOOM - .1: n('koto', g10(b), l * BG * .95, 69 + k, 112); n('sham', g10(b), l * BG * .8, 69 + k, 88); n('vln', g10(b), l * BG * .9, 81 + k, 64)
for b in range(7):
    for h in range(4): t = g10(b + h / 4); t < ZOOM and n('sham', t, BG / 4 * .8, ((45, 57, 52, 57) if b < 1 or b > 3 else (41, 53, 48, 53))[h], 66 if h == 0 else 48)
    n('bass', g10(b), BG * .8, 33 if b < 1 or b > 3 else 41, 104); [n('trem', g10(b), BG, k, 46 + 3 * b) for k in (57, 60, 64 if b < 1 or b > 3 else 65)]
drums(n, g10(0), BG, .8); [n('taiko', g10(4 + b), .5, k, v) for b, k, v in ((0, 38, 118), (.5, 50, 66), (1, 42, 98), (1.5, 50, 64), (1.75, 50, 74), (2, 38, 114), (2.25, 50, 72), (2.5, 50, 84))]
# ---------- 11. into the stamp: three towns, three lights, one heartbeat
for j in range(10): t = ZOOM + .073 * j; n('trem', t, .09, 57 + deg(j), 54 + 5 * j); n('harp', t, .6, 57 + deg(j), 74)
n('rev', CITY - 1.35, 1.35, 60, 84); n('timp', CITY, 1.4, 33 + 12, 96); n('cb', CITY, 3.6, 33, 82); n('sub', CITY, 3.5, 33, 60)
for t, r, ch in zip(PIN, (45, 41, 40), ((64, 69, 72), (65, 69, 77), (64, 71, 80))): n('pizz', t, .2, r, 108); n('timp', t, .9, r, 92); n('low', t, .9, r, 84); [n('harp', t + .03 * j, 1.0, k, 88) for j, k in enumerate(ch)]; n('glo', t + .06, .8, ch[2] + 12, 80); n('horn', t, .8, ch[0], 76)
t = CITY + .1
while t < ROOM - .1: n('bass', t, .1, 33, 74); n('bass', t + .17, .1, 33, 58); t += .62
for k in (64, 65, 71, 76): n('trem', WOULD - .1, ROOM - WOULD + .05, k, 54)
# ---------- 12. good night
BR = (FOL - LIKE) / 2; r12 = lambda b: LIKE + b * BR
for b, l, k in ((0, 1, 0), (1, 1, 0), (2, 2, 2), (4, 1, 0), (5, 1, 0), (6, 2, 2), (8, 1.2, 4)): n('mbox', r12(b), l * BR, 81 + k, 112); n('cel', r12(b), l * BR, 81 + k, 70); n('pizz', r12(b), .12, 69 + k, 50)
for b, k in ((0, 45), (2, 50), (4, 45), (6, 52), (8, 45)): n('pizz', r12(b), .3, k, 84); [n('mandl', r12(b + 1), .2, k + q, 54) for q in (12, 16, 19)] if b < 8 else None
for j, t in enumerate(STEP): n('wood', t, .05, 76 if j % 2 else 77, 74); n('bsn', t, .09, 45 + (0, 2, 4, 5, 7, 9)[j], 74)
for j in range(9): t = PUSH + .138 * j; [n('trem', t, .15, k, 40 + 8 * j) for k in (57, 60, 64)]; n('low', t, .15, 45, 50 + 7 * j)
for t, v in ((57.98, 60), (58.28, 72), (58.55, 82), (58.77, 92), (58.93, 100), (59.04, 108), (59.12, 116)): n('taiko', t, .4, 40, v); n('timp', t, .3, 45, v - 14)
n('rev', END - 1.35, 1.35, 60, 112)
SEC = [(0, 3.4, 'wave'), (3.4, 5.3, 'hit'), (6.1, 8.3, 'stamp'), (8.5, 11.8, 'years'), (13.3, 17.7, 'suspects'), (17.7, 19, 'alibi'), (20.4, 25.4, 'rewind'), (25.5, 28.9, 'source'), (29.2, 33.2, 'forest'), (33.3, 35.2, 'rings'), (36.3, 40, 'night'), (40.2, 43, 'sea'), (44.9, 45.5, 'snap'), (45.6, 47.2, 'load'), (47.3, 50.6, 'stamps'), (51.3, 55, 'towns'), (55.3, 57.9, 'bed'), (58, 59.2, 'push')]
OUTF = f'{R}/out/orphan/music.wav'; M.save(OUTF, TM['lines'], [(0, 3.4, 1.06), (48.62, 50.6, .84), (29.2, 33.2, 1.12), (36.3, 40.1, 1.2), (SRC, SRC + 1.2, 1.1), (SNAP, SNAP + .6, 1.15)], SEC)
# ---------- the first five seconds, played backwards into the source
H = Band(f'{R}/out/orphan/_hook', 6.2); hook(H.n); H.save(f'{R}/out/orphan/_hook/hook.wav', []); h, _ = sf.read(f'{R}/out/orphan/_hook/hook.wav', dtype='float32'); x, _ = sf.read(OUTF, dtype='float32')
e = int((T0 + SRC - RET - .02) * SR); a = int(T0 * SR); back = h[a:e][::-1].copy(); m = len(back); t = RET + .02 + np.arange(m) / SR; g = np.clip((t - RET) / .35, 0, 1) * np.clip((SRC - t) / .012, 0, 1) * .62
for l in TM['lines']: g = g * (1 - .34 * np.clip(np.minimum((t - l['start'] + .12) / .12, (l['end'] + .30 - t) / .30), 0, 1))
i = int((RET + .02) * SR); x[i:i + m] += back * g[:, None].astype('f4'); sf.write(OUTF, x, SR); print('peak with the backwards tape', round(float(np.abs(x).max()), 2))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '0.5', '-i', f'{R}/sfx/wave_crash.mp3', '-af', 'areverse', '-b:a', '192k', f'{R}/sfx/wave_back.mp3'], check=True)   # the same wave, running back to where it came from

# ---------- sounds
SM = []
def s(f, t, db, len=None, fi=None, out=None, duck=None, rate=None, pan=None, fr=None):
    q = {'f': f, 't': round(t, 3), 'db': db}
    for k, v in (('len', len), ('in', fi), ('out', out), ('duck', duck), ('rate', rate), ('pan', pan), ('from', fr)):
        if v is not None: q[k] = v
    SM.append(q)
s('wave_rise', 0, -9, len=3.6, fi=.03, out=.25, duck=.55, fr=.30, rate=.52); s('wave_crash', HIT - .06, -9, len=2.3, out=1.0, duck=.5, fr=.52); s('page_flip', w(0, 'January') - .10, -14, duck=.5)
s('page_flip', w(0, 'But') - .06, -14, duck=.5); s('marker', w(0, 'nobody'), -17, duck=.5, rate=.6, pan=.2); s('stamp_slam', NONE - .07, -7, duck=.45)
s('swoosh', OUT - .05, -10, duck=.5, rate=.85); s('page_flip', OUT + .5, -11, duck=.5, rate=.8); s('stamp_slam', OUT + .72, -15, duck=.5, rate=1.2); s('pop', QM - .03, -10, duck=.5)
s('clockwork', 8.4, -12, len=2.6, fi=.1, out=.3, duck=.5, rate=1.15); s('ratchet', YR, -18, len=2.3, out=.1, duck=.5, rate=1.1); s('page_flip', YR - .3, -13, duck=.5); s('pop', LAMP[0], -13, duck=.5, rate=.8, pan=.4); s('relay', LAMP[1], -10, duck=.5, pan=.4, rate=1.2)
s('frost_creep', COLD - .25, -8, len=2.45, out=.4, duck=.5); s('thin_wind', 9.8, -17, len=3.3, fi=1.0, out=.5, duck=.5); s('stamp_slam', STAMP - .07, -4, duck=.4)
s('relay', DARK - .05, -9, duck=.5, rate=.8)
for t, p in zip(SPOT, (-.4, 0, .4)): s('relay', t - .02, -4, duck=.45, pan=p); s('lamp_flash', t - .02, 1, duck=.45, pan=p)
for j, t in enumerate(ALI): s('page_flip', t - .06, -11, duck=.5, rate=1 + .08 * j, pan=(-.4, 0, .4)[j]); s('stamp_slam', t - .05, -13, duck=.5, rate=1.25 + .1 * j, pan=(-.4, 0, .4)[j])
s('rock_crack', 19.40, -17, len=1.1, out=.2, duck=.5, rate=1.3); s('ice_burst', 19.52, -11, duck=.5, pan=-.4); s('ice_burst', 19.86, -10, duck=.5, rate=1.15, pan=.4); s('ice_burst', 20.16, -9, duck=.5, rate=.9); s('stamp_slam', RET - .07, -4, duck=.4)
s('rewind', RET + .06, -8, len=1.1, out=.2, duck=.45); s('whoosh', IN - .28, -9, duck=.45); s('wave_back', SRC - 3.5, -10, len=3.5, fi=.5, out=.015, duck=.5); s('jet_by', 23.25, -10, len=2.6, fi=.1, out=.5, duck=.5, rate=1.1)
s('fault_snap', SRC - .01, -8, len=2.0, out=.8, duck=.5); s('land_rise', SRC, -16, len=1.6, out=.5, duck=.5); s('page_flip', NORTH - .08, -9, duck=.5); s('stamp_slam', 27.71, -6, duck=.45, rate=1.12)
s('thin_wind', 28.55, -13, len=1.5, fi=.5, out=.5, duck=.5); s('fog_forest', 29.0, -10, len=7.3, fi=.6, out=.5, duck=.6); s('page_flip', w(6, 'proof'), -14, duck=.5); s('tide_in', 31.25, -14, len=3.1, fi=.2, out=.6, duck=.55, fr=.5)
for j, t in enumerate(ring[:-1]): s('tick', t, -14, duck=.5, rate=.9 + .04 * j, pan=(-.3, .3)[j % 2])
s('page_flip', LAST - .2, -13, duck=.5); s('tile_clack', Y99 - .01, -6, duck=.45, rate=.72); s('stamp_slam', NOT - .07, -12, duck=.5, rate=.92)
s('night_shore', 36.15, -6, len=5.4, fi=.5, out=.8, duck=.6); s('quake_house', SHOOK - .25, -4, len=2.0, out=.6, duck=.5); s('wave_rise', 41.05, -6, len=2.06, fi=.3, out=.04, duck=.5, fr=.35, rate=.92)
for j, t in enumerate(LIGHT): s('sizzle', t, 4, len=.35, out=.15, duck=.5, rate=1.2 - .08 * j, pan=.45 - .3 * j)
s('house_crash', 42.38, -15, len=.75, out=.15, duck=.5, pan=-.2); s('wave_crash', OVER - .06, -2, len=2.4, out=1.5, duck=.45, fr=.5); s('plunge', OVER + .02, -9, duck=.5); s('deep', 43.5, -13, len=1.5, fi=.3, out=.2, duck=.5, fr=3.4)
s('fault_snap', SNAP - .01, 1, len=2.4, out=1.0, duck=.4); s('rock_crack', SNAP, -8, duck=.45); s('wave_in', SNAP + .12, -17, len=1.5, out=.6, duck=.5, fr=.5); s('page_flip', 44.5, -14, duck=.5)
s('rock_strain', 45.78, -9, len=1.5, fi=.2, out=.04, duck=.5, fr=.3)
for i, t in enumerate(seg):
    if t < GRID + .3: s('tick', t, -15, duck=.5, rate=.8 + .035 * i)
s('cards_flip', GRID - .02, -7, len=1.15, out=.1, duck=.5, fr=.34); s('page_flip', P10 - .12, -12, duck=.5); s('stamp_slam', P10 - .06, -11, duck=.45); s('stamp_slam', P15 - .06, -11, duck=.45, rate=1.14); s('wave_in', P10, -24, len=2.2, out=.6, duck=.5, fr=.5)
s('swoosh', ZOOM - .04, -11, duck=.5, rate=.9); s('whoosh', CITY - .22, -9, duck=.45, rate=.9); s('deep', CITY, -13, len=3.5, fi=.2, out=.5, duck=.5, fr=3.0); s('wave_rise', 51.5, -15, len=3.5, fi=.6, out=.4, duck=.5, fr=.3, rate=.5)
for t, p in zip(PIN, (0, .2, .2)): s('pop', t - .02, -8, duck=.45, pan=p); s('tick', t, -12, duck=.5)
s('marker', WOULD - .02, -14, duck=.5); s('swoosh', ROOM - .02, -11, duck=.5, rate=.8); s('pop', LIKE - .22, -13, duck=.5); s('pop', LIKE + .1, -8, duck=.4, rate=1.1); s('key_press', FOL + .15, -8, duck=.4)
for j, t in enumerate(STEP): s('sneaker_step', t - .075, -4, duck=.45, pan=-.45, rate=(1, 1.08)[j % 2])
s('wave_rise', 57.72, -6, len=1.48, fi=.5, out=.01, duck=.5, fr=.55, rate=.95); s('whoosh', 58.72, -12, duck=.5, rate=.8)
SM = [x for x in SM if x['t'] >= 0]; miss = {x['f'] for x in SM if not os.path.exists(f"{R}/sfx/{x['f']}.mp3")}; assert not miss, miss
json.dump({'bpm': 158, 'gain': .5, 'end': END, 'loop': True, 'sections': [{'t': 0, 'style': 'rest', 'chords': ['Am']}], 'accents': [], 'samples': SM, 'stems': [{'f': 'out/orphan/music.wav', 'db': 1.5, 'duck': 1}], 'duck_fx': .3, 'limit': -3,
           'punch': [[round(HIT, 2), 3.5], [round(SRC, 2), 3], [round(SNAP, 2), 4]]}, open(f'{D}/score.json', 'w'), indent=0)
print('samples', len(SM), 'notes', sum(map(len, M.P.values())))
