"""Music and sound list of the reel "missing": writes out/missing/music.wav, out/missing/geiger.wav and stories/missing/score.json.
One own tune in the manner of a spy film: a phrase of six notes, one for each lost weapon (D F A B-flat G C-sharp). In the overview all six fall in with the bombs; then every loss puts down its own note, in the moment when its slot on the card is filled.
The sixth note wants to go home and never does: NOT FOUND is the chord before the last one, cut short. The note it asks for, a low D, sounds once: under the field in North Carolina, where a part of the seventh bomb still lies.
The Geiger counter is made here: single clicks at random moments, more of them the closer a hand, a shovel or the picture comes to a bomb. The sonar sounds when the beam on the card passes a lit echo."""
import json, math, os, random, re, sys
import numpy as np, soundfile as sf
from scipy.interpolate import PchipInterpolator
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(D)); sys.path.insert(0, R)
from quiz_band import Band, KIT
KIT.update(cim=(15, 1.75, -.16, .22), vib=(11, 1.62, .16, .24), ub=(32, 1.06, 0, .04), brus=(-41, 2.1, .05, .08), gt=(27, .84, -.28, .16), mt=(59, 0.86, .22, .22), bc=(71, 1.05, -.2, .16), bsn=(70, .86, -.2, .14), flu=(73, 0.8, .22, .22), harm=(22, 1.15, -.06, .28), sg=(24, .86, .2, .16), low=(48, .62, 0, .26), vlc=(42, .95, .12, .22), vln=(40, 0.8, -.12, .28),
           cb=(43, .95, 0, .14), sub=(38, 0.85, 0, 0), tuba=(58, .95, 0, .12), tbn=(57, .72, .12, .18), bar=(67, 0.92, -.14, .12), horn=(60, .92, -.08, .24), orch=(-49, 1.05, .04, .14), mbox=(10, 1.0, .1, .30), pic=(72, 1, .3, .22), glo=(9, 0.92, .35, .26), chor=(52, 0.7, 0, .42), perc=(-1, 1.55, .16, .10), bell=(14, .55, 0, .4), xyl=(13, 1.9, .3, .14), trem=(44, .76, .2, .22), harp=(46, 1.0, -.3, .25))
TM = json.load(open(f'{D}/timing.json')); END = TM['duration']; w = lambda l, pat, k=0: [x['s'] for x in TM['lines'][l]['words'] if re.match(pat, x['w'])][k]
# ---------- the moments of the picture (the same sums as in scene.js)
FALL = (1.50, 2.96); DNT = w(0, 'not') - .03; OUT0, IN1, TO2, TO4, TO5, TO6, TO8 = 5.18, 10.12, 18.14, 25.40, 34.04, 40.84, 55.44; POP = [w(1, 'US') - .04, 6.06, 6.18, 6.42, 6.54, w(1, 'six')]; NEVER, ZERO = w(1, 'never'), w(1, 'never') - .10
HIT, DROP, SPL1, NOTH = w(2, 'collide') + .20, w(2, 'drops') + .02, w(2, 'sea') - .02, w(2, 'Nothing') - .03; SWEEP = (16.55, NOTH - .09); E1, E2 = w(3, 'loses') + .10, w(3, 'engines') + .02; D2 = w(3, '2$', 1) + .02; D3, S2, S3 = D2 + .60, D2 + .86, D2 + 1.46; NJY = w(3, 'Off') - .02
ROLL = (w(4, 'rolls') - .06, w(4, 'off') + .30); SPL4 = ROLL[1] + .34; PENT, N500, IT, N80, JAP = w(4, 'Pentagon'), w(4, '500'), w(4, 'It'), w(4, '80'), w(4, 'Japan'); OPEN = (34.72, 35.36); SINK = (w(5, 'down') - .08, w(5, 'miles') + .25); MEN, TOR2, TORP = w(5, 'men'), w(5, '2') + .02, w(5, 'torpedoes') + .02
TO7 = w(6, 'field') - .70; NIGHT = w(6, 'North') + .1; BRK, CH0 = w(7, 'breaks') + .04, w(7, 'One') - .16; SWI, SW, EXPL = w(7, 'one') - .18, w(7, 'switch'), w(7, 'exploding'); DAY7 = w(7, 'Part') - .22; UP7 = (w(7, 'other') - .06, w(7, 'still') + .10); STILL, THERE, DIG = w(7, 'still'), w(7, 'there'), w(7, 'Digging') - .05
LIST = w(8, 'closest') - .42; LIKE, FOL = w(8, 'Like'), w(8, 'follow'); SLOT = [SPL1, S2, S3, SPL4, TOR2, TORP]
M = Band(f'{R}/out/missing', END, cuts=[(DNT + .36, OUT0 + .10), (EXPL + .54, DAY7 + .02)]); n = M.n; rn = random.Random(11)
# ---------- the tune: (beat, length, semitones above D), one bar, one turn of the beam
TUNE = [(0, .5, 0), (.5, .5, 3), (1, 1, 7), (2, .5, 8), (2.5, .5, 5), (3, 1, 11)]; NOTE = [q[2] for q in TUNE]; SUN = {3: 4, 8: 9}; grid = lambda t0, b: lambda x: t0 + x * b; DIM = lambda j: 3 * j
def tune(at, parts, tr=0, scale={}, frm=0, to=6):   # parts: (instrument, the D it starts from, loudness, how long it holds)
    for b, l, k in TUNE[frm:to]:
        for p, d, v, g in parts: n(p, at(b), (at(b + l) - at(b)) * g, d + tr + scale.get(k, k), v)
def crash(t, r, ch, v=1.0, cym=49, d=.5):
    for k in ch: n('tbn', t, d, k, 104 * v); n('low', t, d * 1.6, k, 92 * v)
    for k in (ch[0] - 12, *ch[1:3]): n('hit', t, .5, k, 90 * v)
    n('timp', t, 1.3, r + (12 if r < 36 else 0), 122 * v); n('taiko', t, .9, 36, 120 * v); n('bass', t, .6, r, 114 * v); n('tuba', t, d, r if r > 30 else r + 12, 104 * v); cym and n('drm', t, 1.8, cym, 92 * v)
def nope(t, v=1.0):   # NOT FOUND: the chord that wants to go home, cut short
    for k in (55, 61, 64): n('tbn', t, .15, k, 106 * v); n('hit', t, .2, k, 72 * v)
    for k in (67, 73): n('pizz', t, .14, k, 92 * v)
    n('tuba', t, .2, 33, 114 * v); n('timp', t, .5, 45, 112 * v); n('taiko', t, .4, 38, 108 * v); n('bc', t, .16, 57, 96 * v)
def loss(t, i, v=1.0):   # the note of bomb i, when its slot is filled
    k = NOTE[i]; n('vib', t, 1.3, 74 + k, 116 * v); n('glo', t, .9, 86 + k, 82 * v); n('cim', t, .7, 62 + k, 108 * v); n('pizz', t, .2, 50 + k, 92 * v)
def fallrun(a, b, hi, lo, m=12, v0=52, v1=92, parts=('trem', 'pizz')):   # one note for every step of height lost: slow at first, then fast
    for j in range(m):
        t = a + (b - a) * math.sqrt(j / m); k = round(hi + (lo - hi) * j / (m - 1)); k += {1: 1, 4: 1, 6: -1, 9: 1}.get((k - 50) % 12, 0) * 0
        for p in parts: n(p, t, max(.06, (b - a) * (math.sqrt((j + 1) / m) - math.sqrt(j / m))), k, v0 + (v1 - v0) * j / m)
SNAP = []
def bed(at, bars, v=1.0, bongo=True, chords=True, b0=0, b1=None):   # bass, snaps on two and four, bongos, a chord on the off-beat
    b1 = bars * 4 if b1 is None else b1
    for h in range(2 * b0, 2 * b1):
        b = h / 2; t = at(b); d = at(b + .5) - t; q = h % 8; r = {0: 38, 1: None, 2: 41, 3: 38, 4: 40, 5: None, 6: 37, 7: 33}[q]
        if r: n('ub', t, d * (1.5 if q in (0, 2, 4) else .8), r, (116 if q in (0, 4) else 100 if q in (2, 6) else 74) * v)
        if chords and q in (1, 3): [n('vib', t, d * .5, k, 60 * v) for k in (57, 60, 65)]; [n('gt', t, d * .42, k, 74 * v) for k in (57, 60, 65)]
        if chords and q in (5, 7): [n('vib', t, d * .5, k, 60 * v) for k in (58, 61, 67)]; [n('gt', t, d * .42, k, 74 * v) for k in (58, 61, 67)]
        if q in (2, 6): SNAP.append((t, v))
        n('brus', t, .2, 42, (44 if h % 2 == 0 else 62) * v); h % 4 == 0 and n('brus', t, .3, 40, 50 * v)
        if bongo:
            n('perc', t, .08, 61 if q in (6, 7) else 60, (78, 50, 92, 50, 78, 50, 96, 74)[q] * v); n('perc', t + d / 2, .06, 60, 34 * v); q in (3, 7) and n('perc', t + d * .75, .06, 60, 40 * v)
# ---------- 1. the hook: the tune, the fall, the splash, a few steps on tiptoe, the stamp
A = grid(0, FALL[1] / 5.5); A2 = lambda b: FALL[1] + (b - 5.5) * (DNT - FALL[1]) / 3
bed(A, 1); tune(A, [('cim', 62, 116, 1.1), ('gt', 50, 104, .95), ('vib', 74, 78, .9), ('mt', 62, 70, .8)]); n('timp', 0, .8, 38, 92); n('hit', 0, .3, 50, 60)
fallrun(FALL[0] + .10, FALL[1], 86, 50, 15, 30, 72); fallrun(FALL[0] + .10, FALL[1], 98, 62, 15, 28, 56, ('cel',)); [n('timp', FALL[1] - .62 + .0476 * q, .05, 38, 26 + 6 * q) for q in range(13)]; n('ub', A(4), .5, 38, 92); n('ub', A(4.5), .3, 33, 70)
crash(FALL[1], 38, (53, 57, 62, 64), .92, 0, .34); [n('cel', FALL[1] + .22 + .05 * j, .3, 74 + (0, 3, 7, 9, 12, 14)[rn.randrange(6)], 72 - 4 * j) for j in range(9)]
for j, (b, k) in enumerate(((6.5, 45), (7, 46), (7.5, 47), (7.75, 48), (8, 49), (8.25, 49))): n('pizz', A2(b), .1, k + 12, 84 + 4 * j); n('bc', A2(b), .1, k, 78 + 5 * j); n('ub', A2(b), .16, k - 12 if k > 47 else k, 84 + 4 * j); n('perc', A2(b), .05, 76, 56 + 5 * j)
[n('trem', A2(7), A2(8.5) - A2(7), k, 40) for k in (61, 67, 70)]; n('rev', DNT - .9, .9, 60, 64)
crash(DNT, 33, (55, 61, 64, 70), .86, 49, .22)
# ---------- 2. six bombs, six notes; the tape runs round the Earth; the zero
B = grid(POP[0], (ZERO - POP[0]) / 6.5)
for i, t in enumerate(POP): k = NOTE[i]; v = 1 if i < 5 else 1.1; n('cim', t, min(.7, ([*POP, 9][i + 1] - t) * .9), 62 + k, 108 * v); n('xyl', t, .18, 74 + k, 96 * v); n('glo', t, .6, 86 + k, 74 * v); n('pizz', t, .14, 50 + k, 100 * v); n('mt', t, .12 if i < 5 else .5, 62 + k, 78 * v)
for b, k, d in ((0, 38, .9), (1, 41, .9), (2, 45, .9), (3, 37, .6)): n('ub', B(b), B(1) - B(0) - .06, k, 112); SNAP.append((B(b + .5), .8)) if b in (1, 2) else None
for q in range(12): n('perc', B(q / 4), .06, 60, (78, 36, 52, 40)[q % 4])
n('timp', POP[5], .8, 37, 104); n('ub', POP[5], .44, 37, 112); [n('trem', POP[5], ZERO - POP[5] - .03, k, 52) for k in (61, 67, 70)]
for q in range(26): t = POP[5] + .28 + q * (ZERO - POP[5] - .30) / 26; n('orch', t, .05, 38, 22 + 2.6 * q)
C2 = grid(POP[5] + (ZERO - POP[5]) * .285, (ZERO - POP[5]) * .715 / 3)
for b, k in ((0, 38), (.5, 41), (1, 44), (1.5, 47), (2, 50), (2.5, 53)): n('ub', C2(b), .16, k - 12 if k > 47 else k, 98); n('bc', C2(b), .16, k, 84); n('pizz', C2(b), .1, k + 12, 82)
nope(ZERO, .95); n('pizz', w(1, 'got'), .2, 55, 88); n('pizz', w(1, 'back'), .3, 49, 92); n('bc', w(1, 'got'), .2, 55, 66); n('bc', w(1, 'back'), .3, 49, 70); n('rev', IN1 - .55, .9, 60, 70)
# ---------- 3. in the dark: the tune and its mirror run into each other; a limping heart; the fall; the first note
n('cb', IN1, HIT - IN1, 38, 62); n('sub', IN1, HIT - IN1, 26, 54); n('rev', HIT - 1.3, 1.3, 60, 90); m = 12
for j in range(m): t = IN1 + .30 + (HIT - IN1 - .30) * j / m; d = (HIT - IN1 - .30) / m; v = 46 + 5 * j; [(n(p, t, d, 86 - j, v), n(p, t, d, 62 + j, v)) for p in ('trem', 'vln')]; n('low', t, d, 50 + j, v); n('timp', t, .1, 38, v - 8); j % 2 == 0 and n('perc', t, .05, 60, 50 + 4 * j)
crash(HIT, 26, (50, 56, 59, 65, 70), 1.0, 57, .26)
H3 = grid(SPL1, .56)
for b in (-6.5, -5.5, -4.5, -3.5): n('taiko', H3(b), .3, 36, 76); n('taiko', H3(b) + .17, .3, 36, 52); n('bass', H3(b), .14, 38, 84); n('bass', H3(b) + .17, .12, 38, 60)
for b, l, k in TUNE: t = 12.02 + b * .56; n('mbox', t, l * .54, 74 + k, 98); n('harp', t, l * .54, 62 + k, 60); n('cel', t, l * .5, 74 + k, 50)
n('trem', 12.2, DROP - 12.25, 57, 40); n('trem', 12.9, DROP - 12.95, 61, 40); n('low', 11.95, DROP - 12.0, 38, 52); n('low', 11.95, DROP - 12.0, 45, 46)
fallrun(DROP + .04, SPL1, 89, 50, 17, 44, 92); fallrun(DROP + .04, SPL1, 101, 62, 17, 36, 70, ('cel',)); [n('timp', SPL1 - .66 + .0475 * q, .05, 38, 34 + 5 * q) for q in range(14)]
crash(SPL1, 38, (50, 57, 62, 65), .92, 0, .4); loss(SPL1 + .12, 0)
# ---------- 4. ten weeks: up one lane and down the next
S4 = grid(SPL1 + 1.5 * (NOTH - SPL1) / 4, (NOTH - SPL1) / 4); LANE = [0, 3, 7, 10, 8, 5, 2, 5, 8, 11]
for j, k in enumerate(LANE): t = S4(j / 4); n('pizz', t, .07, 62 + k, 90 + 2 * j); n('xyl', t, .07, 74 + k, 70 + 3 * j); n('bc', t, .07, 50 + k, 62 + 2 * j); j % 2 == 0 and n('ub', t, .2, (38, 41, 40, 37, 33)[j // 2], 104); n('perc', t, .05, 60, 84 if j % 4 == 2 else 46)
nope(NOTH); n('pizz', NOTH + .30, .1, 50, 50)
# ---------- 5. a cargo plane: a swinging band, and with every engine that dies it sinks by a step and loses its players
BL = .56; W5 = grid(E1 - 3 * BL, BL); sw5 = lambda b: W5(int(b) + {0: 0, .5: .66}[b % 1])
RIFF = [(0, .5, 0), (.5, .5, 3), (1, .9, 7), (2, .5, 8), (2.5, .5, 5), (3, 1.2, 11), (4.5, .4, 8), (5, .9, 5), (6, .8, 2)]; sink = lambda b: 0 if b < 3 else -1 if b < 4.5 else -3
for b, l, k in RIFF:
    t = sw5(b) if b != 4.5 else E2; o = sink(b); d = l * BL * .8; v = 1 if b < 3 else .84 if b < 4.5 else .6
    n('bar', t, d, 50 + k + o, 104 * v); n('tbn', t, d, 62 + k + o, (94 if b < 3 else 0) * v); n('mt', t, d, 74 + k + o, 84 * v if b < 4.5 else 1); n('ub', t, .3, 38 + (k if k < 8 else k - 12) + o, 60)
for b in range(0, 7):
    t = W5(b); o = sink(b); n('ub', t, .42, (38, 41, 45, 44, 43, 40, 38)[b] + (o if b > 3 else 0), 112)
    if b < 5: n('brus', t, .1, 51, 92); b % 2 and (n('brus', t + BL * .66, .1, 51, 66), n('brus', t, .1, 38, 84), SNAP.append((t, .9)))
    if b < 3: [n('gt', t, .12, k, 76) for k in ((57, 60, 65) if b < 2 else (58, 61, 67))]
n('brus', W5(-.34), .1, 38, 70); n('ub', W5(-.34), .16, 37, 84); n('bar', W5(-.34), .12, 49, 80)
for t, k in ((E1, 49), (E2, 47)): n('hit', t, .25, k, 72); n('timp', t, .5, k - 11, 88); [n('tbn', t + .09 * j, .11, k + 12 - j, 90 - 6 * j) for j in range(6)]
n('cb', W5(7), D2 - W5(7) + .2, 37, 68); [n('trem', W5(7) + .2 * j, .22, 55 + j, 42 + 6 * j) for j in range(6)]; [n('trem', W5(7) + .2 * j, .22, 61 + j, 40 + 6 * j) for j in range(6)]
for i, (a, b) in enumerate(((D2, S2), (D3, S3))):
    fallrun(a + .03, b, 86 - 3 * i, 50, 11, 52, 90); fallrun(a + .03, b, 98 - 3 * i, 62, 11, 40, 66, ('cel',)); r = (41, 45)[i]; n('timp', b, .9, r, 118); n('taiko', b, .6, 36, 112); n('bass', b, .5, r, 112); [n('hit', b, .3, r + 12 + k, 80) for k in ((0, 7, 12), (0, 8, 12))[i]]; [n('tbn', b, .18, k, 88) for k in ((53, 57, 62), (57, 60, 65))[i]]; loss(b + .10, 1 + i)
[n('pizz', t, .12, k, 94) for t, k in ((NJY, 62), (w(3, 'New'), 65), (w(3, 'Jersey'), 69))]; [n('cim', t, .4, k, 74) for t, k in ((NJY, 62), (w(3, 'New'), 65), (w(3, 'Jersey'), 69))]; n('ub', NJY, .5, 38, 92)
# ---------- 6. the navy: a march in the sun that stops when the jet begins to roll
BN = (ROLL[0] - TO4 - .06) / 4; N6 = grid(TO4 + .06, BN)
tune(N6, [('pic', 74, 88, .7), ('flu', 62, 80, .7), ('horn', 50, 84, .8)], 0, SUN, 0, 5); n('pic', N6(3), BN * .45, 76, 90); n('pic', N6(3.5), BN * .4, 81, 92); n('horn', N6(3), BN * .8, 52, 84); n('flu', N6(3), BN * .45, 64, 80); n('flu', N6(3.5), BN * .4, 69, 80)
for b in range(4):
    n('tuba', N6(b), .2, (38, 33)[b % 2], 106); n('orch', N6(b), .2, 36, 90); [n('horn', N6(b + .5), .1, k, 62) for k in ((57, 62, 66), (57, 61, 67))[b // 2]]
    for q, v in ((0, 84), (.5, 62), (.75, 50), (.875, 44)) if b < 3 else ((0, 84), (.25, 56), (.5, 64), (.75, 70)): n('orch', N6(b + q), .06, 38, v)
n('cb', ROLL[0], 1.1, 33, 84); n('low', ROLL[0], ROLL[1] - ROLL[0], 45, 58); n('trem', ROLL[0], SPL4 - ROLL[0], 61, 54); n('trem', ROLL[0] + .2, SPL4 - ROLL[0] - .2, 64, 54); n('trem', ROLL[0] + .4, SPL4 - ROLL[0] - .4, 67, 54)
for q in range(16): n('orch', ROLL[0] + .0463 * q, .05, 38, 26 + 4 * q)
fallrun(ROLL[1], SPL4, 86, 58, 7, 60, 92, ('trem', 'pizz', 'cel')); crash(SPL4, 34, (53, 58, 62, 65), .82, 0, .3); loss(SPL4 + .10, 3)
# ---------- 7. a statement with trumpets, and a ring that has to shrink
for t, d, ch, r in ((PENT - .22, .42, (57, 62, 66), 38), (w(4, 'said') - .06, .40, (55, 59, 62, 67), 43), (N500 - .24, .24, (57, 61, 64, 67), 33)): [n('horn', t, d * .9, k, 90) for k in ch]; [n('brass', t, d * .8, k, 60) for k in ch]; n('tuba', t, d * .8, r, 94); n('timp', t, .5, r + (12 if r < 36 else 0), 84); n('orch', t, .1, 38, 66)
RING = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
for j, k in enumerate(RING): t = N500 - .06 + .50 * j / 10; n('mar', t, .12, 62 + k, 88 + 3 * j); n('harp', t, .3, 62 + k, 76); n('pizz', t, .1, 50 + k, 84); j % 2 == 0 and n('horn', t, .1, 50 + k, 60 + 3 * j)
L7 = w(4, 'land'); [(n('horn', L7, .48, k, 84), n('brass', L7, .42, k, 92), n('hit', L7, .3, k, 62)) for k in (50, 57, 62, 66, 69)]; n('tuba', L7, .5, 38, 108); n('timp', L7, .8, 38, 110); n('orch', L7, .8, 49, 70); n('orch', L7, .2, 36, 96); [n('horn', w(4, 'miles'), .3, k, 74) for k in (50, 57, 62)]; n('tuba', w(4, 'miles'), .2, 38, 90)
for j, k in enumerate(RING[::-1]): t = IT + (N80 + .06 - IT) * (j / 11) ** .6; n('mar', t, .08, 62 + k, 96); n('pizz', t, .07, 62 + k, 92); n('xyl', t, .06, 74 + k, 60)
X8 = N80 + .04; n('tuba', X8, .6, 32, 112); n('bc', X8, .5, 50, 100); n('timp', X8, .9, 44, 100); n('hit', X8, .3, 44, 76); [n('tbn', X8, .22, k, 84) for k in (54, 60, 62)]; n('trem', X8, .5, 62, 58); n('trem', X8, .5, 68, 58); n('cb', X8, .7, 32, 82)
for j in range(9): t = w(4, 'From') - .06 + (JAP + .28 - w(4, 'From')) * j / 9; n('harp', t, .3, 50 + (0, 5, 7, 9, 12, 17, 19, 21, 24)[j], 74 + 3 * j); n('vib', t, .2, 62 + (0, 5, 7, 9, 12, 17, 19, 21, 24)[j], 46)
n('glo', JAP + .24, .7, 86, 84); n('cel', JAP + .24, .6, 74, 84); [n('horn', JAP + .18, .5, k, 76) for k in (50, 57, 62)]; n('timp', JAP + .18, .6, 38, 84)
# ---------- 8. down: no beat, one falling note for every Empire State Building; the torpedoes put down notes five and six
dep = PchipInterpolator([SINK[0], SINK[0] + .7, MEN, TORP - .02, SINK[1]], [0, .10, .36, .68, 1]); G = np.arange(SINK[0], SINK[1], .005); floors = [float(G[np.argmax(dep(G) * 6.74 >= k)]) for k in range(1, 7)]
for a, b, r, ch in ((34.45, w(5, '99'), 38, (50, 57)), (w(5, '99'), TOR2 - .02, 34, (50, 53, 62)), (TOR2 - .02, TORP, 31, (50, 55, 58)), (TORP, SINK[1], 33, (49, 55, 61)), (SINK[1], 41.1, 33, (45, 52, 57))): n('cb', a, b - a, r, 80); [n('low', a, b - a, k, 58) for k in ch]; [n('chor', a, b - a, k, 46) for k in ch if r < 38]
for t, k in zip(floors, (74, 69, 65, 62, 57, 53)): n('harp', t, .62, k, 84); n('cim', t, .5, k - 12, 58); n('vlc', t, .5, k - 12, 52)
loss(TOR2 + .03, 4, .96); loss(TORP + .03, 5, .96); n('timp', TOR2, .7, 43, 72); n('timp', TORP, .7, 37, 76)
n('vib', SINK[1], 1.0, 45, 92); n('harp', SINK[1], 1.2, 33, 92); n('timp', SINK[1], 1.4, 33 + 12, 76); n('low', SINK[1], .7, 33, 66)
# ---------- 9. that makes six: the whole phrase
for i in range(6): t = TO6 + .28 + .035 * i; n('cim', t, .09, 62 + NOTE[i], 78 + 4 * i); n('pizz', t, .08, 62 + NOTE[i], 64)
I9 = grid(w(6, 'That') + .04, .40 / 1.0 * 1.16 / 1.0); SIX = w(6, 'six'); J9 = lambda b: w(6, 'That') + .02 + (SIX - w(6, 'That') - .02) * b
for b, k in ((0, 0), (.33, 3), (.66, 7)): n('cim', J9(b), .14, 62 + k, 104); n('gt', J9(b), .14, 50 + k, 96); n('vib', J9(b), .14, 74 + k, 76)
nope(SIX - .02, .92); [n('pizz', w(6, p), .2, k, 74) for p, k in (('And', 38), ('then', 45))]
# ---------- 10. a field in the sun: the tune as a song, until the light goes
F10 = grid(TO7 + .22, .42)
tune(F10, [('harm', 62, 92, .96)], 0, SUN, 0, 5); n('harm', F10(3), .42, 78, 84)
for b, r, ch in ((0, 38, (57, 62, 66)), (2, 43, (59, 62, 67)), (4, 38, (57, 62, 66))): b < 5 and n('sg', F10(b), .9, r + 12, 92); [n('sg', F10(b + .5 + .5 * j), .5, k, 66) for j, k in enumerate(ch) if F10(b + .5 + .5 * j) < NIGHT + .05]
# ---------- 11. the second night: it breaks, one falls, one floats, one switch
n('cb', NIGHT + .2, BRK - NIGHT - .2, 38, 74); n('sub', NIGHT + .2, BRK - NIGHT - .2, 26, 54); n('rev', BRK - 1.1, 1.1, 60, 84)
for j in range(8): t = 45.36 + (BRK - 45.36) * j / 8; [n('trem', t, .12, k + j, 44 + 6 * j) for k in (62, 68)]; n('low', t, .12, 50 + j, 50 + 6 * j); n('timp', t, .1, 38, 42 + 6 * j)
crash(BRK, 26, (50, 56, 59, 65, 73), .92, 49, .24); fallrun(BRK + .30, BRK + .92, 74, 38, 8, 54, 88, ('pizz', 'trem')); n('timp', BRK + .92, .9, 38, 112); n('taiko', BRK + .92, .6, 36, 104); [n('tbn', BRK + .92, .16, k, 72) for k in (50, 56, 59)]
FLOAT = [86, 81, 77, 82, 79, 73, 81, 77, 74, 79, 76, 73]; f11 = grid(CH0 + .42, (SWI - .05 - CH0 - .42) / 12)
for j, k in enumerate(FLOAT): n('mbox', f11(j), .34, k, 104 - 2 * j); n('cel', f11(j), .24, k, 62); j % 3 == 0 and n('harp', f11(j), 1.0, (50, 46, 43, 45)[j // 3], 72)
n('low', CH0 + .4, SWI - CH0 - .4, 50, 40); n('low', CH0 + .4, SWI - CH0 - .4, 53, 40)
for t in (SWI + .02, SWI + .54, SWI + 1.02, SWI + 1.42, SWI + 1.74): n('taiko', t, .3, 36, 96); n('taiko', t + .15, .3, 36, 70); n('bass', t, .14, 38, 96); n('bass', t + .15, .12, 38, 70)
m = 15; a, b = SWI + .30, EXPL + .52
for j in range(m): t = a + (b - a) * j / m; d = (b - a) / m * 1.05; v = 34 + 6 * j; [n('trem', t, d, k + j, v) for k in (61, 62, 68)]; n('low', t, d, 49 + j, v); n('orch', t, .05, 38, 20 + 5 * j); n('orch', t + d / 2, .05, 38, 18 + 5 * j)
for i, k in enumerate((50, 53, 56, 59)): t = w(7, 'one') + .55 + .22 * i; n('tbn', t, .20, k, 88 + 5 * i); n('tbn', t, .20, k + 6, 76 + 5 * i); n('pizz', t, .1, k + 12, 92)
# ---------- 12. under the field: steps down, then the note the tune has been asking for
for j, k in enumerate((57, 55, 53, 52, 50, 49)): t = DAY7 + .06 + (UP7[1] - DAY7 - .06) * j / 6; n('vlc', t, .30, k - 12, 88); n('cb', t, .30, k - 24 if k > 51 else k - 12, 84); n('bc', t, .24, k, 64); n('pizz', t, .1, k, 70)
HOME = UP7[1]; n('sub', HOME, DIG - HOME - .02, 26, 84); n('cb', HOME, DIG - HOME - .02, 38, 96); n('timp', HOME, 1.2, 38, 96); n('bell', HOME, 1.6, 50, 58); n('tuba', HOME, .7, 26 + 12, 84); [n('low', HOME, DIG - HOME - .02, k, 56) for k in (38, 45, 50)]; n('chor', HOME, .95, 50, 44); n('harp', HOME, 1.2, 38, 92)
for i in range(3): t = HOME + .36 * i; n('bass', t, .16, 26, 92); n('bass', t + .14, .12, 26, 66)
nope(DIG + .03, 1.05); [n('pizz', w(7, p), .1, k, 88) for p, k in (('not', 50), ('allowed', 38))]; [n('bc', w(7, p), .14, k, 74) for p, k in (('not', 50), ('allowed', 49))]
# ---------- 13. which one? the band again, over the seam into the first picture
Z = lambda b: END + b * A(1); n('rev', Z(-9) - .8, .8, 62, 76)
for j in range(10): n('harp', Z(-10) + .052 * j, .09, 57 + (0, 1, 4, 7, 10, 12, 13, 16, 19, 22)[j], 54 + 4 * j)
for b, k in ((-10, 45), (-9, 33), (-8.5, 37)): n('ub', Z(b), .24, k, 106); n('bc', Z(b), .2, k + 12, 62)
SNAP.append((Z(-9), .9)); bed(lambda b: Z(b - 8), 2); G8 = lambda b: Z(b - 8); G4 = lambda b: Z(b - 4)
tune(G8, [('cim', 62, 108, 1.0), ('gt', 50, 92, .9), ('vib', 74, 70, .9)])
for b, l, k in ((0, .5, 20), (.5, .5, 19), (1, .5, 17), (1.5, .5, 15), (2, .5, 14), (2.5, .5, 17), (3, 1, 11)): [n(p, G4(b), (G4(b + l) - G4(b)) * .9, d + k, v) for p, d, v in (('cim', 62, 108), ('gt', 50, 92), ('vib', 74, 70), ('mt', 62, 64))]
for i in range(12): t = LIST + .085 * i; n('xyl', t, .06, 74 + (0, 3, 7, 12, 10, 7, 3, 7, 10, 15, 12, 19)[i], 74 + 3 * i); n('pizz', t, .05, 62 + (0, 3, 7, 12, 10, 7, 3, 7, 10, 15, 12, 19)[i], 62)
for i, t in enumerate((LIKE + .10, FOL + .15)): n('glo', t, (.5, .24)[i], (88, 91)[i], 96); n('cel', t, (.4, .24)[i], (76, 79)[i], 92)
for q in range(8): n('perc', Z(-1 + q / 8), .05, 60 if q < 5 else 61, 56 + 7 * q)
SEC = [(0, 1.5, 'hook'), (1.6, 2.9, 'fall'), (2.96, 3.3, 'splash'), (3.3, 4.5, 'tiptoe'), (4.6, 5.0, 'stamp'), (5.8, 7.2, 'six'), (7.4, 8.9, 'tape'), (9.0, 9.3, 'zero'), (10.4, 11.5, 'jets'), (11.5, 11.9, 'hit'), (12, 14.3, 'mbox'), (14.4, 15.7, 'drop'), (15.76, 16.3, 'splash1'), (16.5, 17.7, 'search'), (17.8, 18.1, 'nope'), (18.4, 20, 'swing'), (20, 21.8, 'dying'), (23, 23.8, 'dump'), (25.5, 27.4, 'navy'), (27.4, 28.4, 'roll'), (29.4, 30.5, 'brass'), (30.5, 31.6, 'ring'), (31.8, 32.3, 'land'), (32.6, 33.1, 'eighty'), (34.5, 40.8, 'sub'), (41.2, 42, 'makes6'), (43, 44.4, 'field'), (45, 46.1, 'night'), (46.2, 46.6, 'break'), (47.2, 49.4, 'float'), (49.6, 51.3, 'switch'), (51.6, 53, 'cut'), (53.1, 54.1, 'home'), (55.5, 57.8, 'which'), (57.9, 60.8, 'end')]
M.save(f'{R}/out/missing/music.wav', TM['lines'], [(0, .42, 1.2), (12.0, DROP - .05, 1.5), (34.3, 41.1, 1.5), (TO7 + .1, 45.0, 1.35), (CH0 + .4, SWI, 1.5), (HOME - .05, DIG, 1.3), (TO8, END, 1.08)], SEC)

# ---------- the Geiger counter and the finger snaps: two tracks made here
SR = 44100; N = int((END + .05) * SR); rg = np.random.default_rng(5); T_ = lambda d: np.arange(int(d * SR)) / SR
rate = PchipInterpolator([0, 1.4, 2.4, 2.96, 3.5, 3.86, 4.30, 4.60, 4.72, 5.0, 5.2, 5.7, 7.3, 9.0, 10.0, 10.4, 15.7, 15.9, 17.7, 18.2, 23.7, 24.0, 25.3, 25.8, 28.5, 28.8, 29.5, 30.5, 37.5, 37.7, 38.6, 39.6, 41.1, 41.6, 42.8, 46.9, 47.2, 48.4, 49.4, 50.0, 50.9, 51.3, 51.5, 52.1, 53.0, 53.3, 53.8, 54.10, 54.2, 54.8, 55.4, 56.2, 57.8, 59.9, 60.4, END],
                         [5, 7, 13, 20, 10, 14, 34, 62, 40, 14, 6, 4, 9, 9, 3, 0, 0, 10, 9, 2, 0, 9, 7, 1, 2, 9, 4, 0, 0, 7, 12, 8, 5, 9, 2, 0, 9, 5, 7, 16, 40, 52, 0, 3, 12, 30, 62, 70, 6, 3, 2, 2, 3, 3, 5, 5])
CL = []
for q in range(3): t = T_(.018); CL.append((np.sin(2 * np.pi * (2350, 2750, 3100)[q] * t) * np.exp(-t / .0016) + .7 * np.sin(2 * np.pi * (4700, 5300, 6100)[q] * t) * np.exp(-t / .0009) + .30 * np.sin(2 * np.pi * 860 * t) * np.exp(-t / .003)) * np.minimum(1, t / .0001))
x = np.zeros((N, 2)); t = 0
while True:
    t += rg.exponential(1 / 72)   # even rain of moments at the highest rate, thinned out to the rate of the moment
    if t >= END - .03: break
    if rg.random() * 72 > float(rate(t)): continue
    c = CL[rg.integers(3)] * (.55 + .45 * rg.random()); i = int(t * SR); p = .18 * (rg.random() - .5); x[i:i + len(c)] += c[:, None] * [1 - p, 1 + p]
x *= .5 / np.abs(x).max(); sf.write(f'{R}/out/missing/geiger.wav', x.astype('f4'), SR)
y = np.zeros((N, 2)); s_ = T_(.22); b_ = rg.standard_normal(len(s_)); F_ = np.fft.rfftfreq(len(s_), 1 / SR); b_ = np.fft.irfft(np.fft.rfft(b_) * (np.exp(-((F_ - 2100) / 520) ** 2) + .55 * np.exp(-((F_ - 3600) / 700) ** 2) + .25 * np.exp(-((F_ - 1250) / 260) ** 2)), len(s_)); sn = b_ * (np.exp(-s_ / .011) * np.minimum(1, s_ / .0006) + .55 * (s_ > .012) * np.exp(-np.maximum(0, s_ - .012) / .020) + .05 * np.exp(-s_ / .07)); sn /= np.abs(sn).max()
for t, v in SNAP:
    i = int(max(0, t - .002) * SR); c = sn[:max(0, N - i)] * v * .5; y[i:i + len(c)] += c[:, None] * [.9, 1.1]
sf.write(f'{R}/out/missing/snap.wav', y.astype('f4'), SR)

# ---------- sounds
SM = []
def s(f, t, db, len=None, fi=None, out=None, duck=None, rate=None, pan=None, fr=None):
    q = {'f': f, 't': round(t, 3), 'db': db}
    for k, v in (('len', len), ('in', fi), ('out', out), ('duck', duck), ('rate', rate), ('pan', pan), ('from', fr)):
        if v is not None: q[k] = v
    SM.append(q)
poke = lambda t, db=-6, r=1.0, p=0: s('flag_poke', t - .02, db, len=.3, out=.1, duck=.5, rate=r, pan=p, fr=.08); pop = lambda t, db=-9, r=1.0, p=0: s('pop_bright', t - .01, db, len=.17, out=.05, duck=.5, rate=r, pan=p, fr=.065); ping = lambda t, db=-14, ln=1.3, r=1.134: s('sonar', t, db, len=ln, out=ln * .6, duck=.5, rate=r)
# the beam: 28 turns in the reel; the echo lights up when it passes
TURN = END / 28; pas = lambda deg_, k: (deg_ / 360 + k) * TURN
ping(pas(52, 0), -2, 1.6); ping(pas(52, 1), -13, .7)
# 1. the hook
s('thin_wind', 0, -14, len=2.6, fi=.02, out=.5, duck=.6, fr=2.2); s('bomb_whistle', FALL[0] + .02, -13, len=FALL[1] - FALL[0] - .05, fi=.25, out=.03, duck=.5, fr=.02, rate=.94); s('wave_crash', FALL[1] - .04, -4, len=2.0, out=1.1, duck=.42, rate=1.12); s('milk_splash', FALL[1] - .03, 1, duck=.42); s('plunge', FALL[1] - .16, -8, len=1.8, out=.9, duck=.45, rate=1.1)
poke(FALL[1] + .18, -11, 1.0, .1); s('swoosh', w(0, 'found') - .06, -15, duck=.5, rate=.8); s('stamp_slam', DNT - .07, -4, duck=.4); s('buzzer', DNT, -14, len=.34, out=.08, duck=.45, rate=.92)
# 2. six bombs, the tape
s('swoosh', OUT0 + .02, -6, duck=.45, rate=.72); s('tray_turn', OUT0 + .2, -11, len=3.6, fi=.3, out=.6, duck=.55)
for i, t in enumerate(POP): s('tile_clack', t + .04, -10, duck=.5, rate=.86 + .06 * i, pan=(-.35, -.1, .15, -.25, .2, .3)[i])
s('marker', POP[5] + .28, -12, len=.6, out=.1, duck=.5, rate=.8); s('tape_out', NEVER - .12 - .78, -8, len=1.1, out=.1, duck=.5, rate=1.0); s('ratchet', POP[5] + .5, -19, len=.7, fi=.1, out=.3, duck=.5, rate=1.2); s('stamp_slam', ZERO - .07, -6, duck=.45, rate=.92); s('tape_snap', 9.70 - .36, -11, duck=.5)
# 3. night
s('swoosh', IN1 - .10, -9, duck=.5, rate=.8); s('crickets', 10.45, -17, len=5.2, fi=.6, out=.4, duck=.6); s('jet_by', IN1 + .08, -9, len=HIT - IN1 - .10, fi=.3, out=.05, duck=.5, rate=1.15, fr=.35, pan=-.3); s('mid_air', HIT - .11, 1, len=.80, out=.42, duck=.36); s('house_crash', HIT + .42, -13, len=.9, out=.5, duck=.5, rate=1.15, pan=.2); s('thin_wind', HIT + .3, -15, len=3.0, fi=.4, out=.4, duck=.55)
s('jet_by', HIT + .12, -12, len=2.7, fi=.2, out=.7, duck=.55, rate=.78, fr=1.25, pan=-.15); s('chute_open', w(2, 'dark') - .08 + .0, -14, duck=.5, pan=.3); poke(w(2, 'land') - .06, -13, 1.1, -.2)
s('latch', DROP - .30, -8, duck=.5); s('bomb_whistle', DROP + .05, -11, len=SPL1 - DROP - .08, fi=.2, out=.03, duck=.5, fr=.05); s('wave_crash', SPL1 - .04, -4, len=2.0, out=1.1, duck=.42, rate=1.08); s('milk_splash', SPL1 - .03, 0, duck=.42); s('plunge', SPL1 - .16, -8, len=1.9, out=.9, duck=.45)
s('swoosh', 15.98, -16, duck=.5, rate=.8)
# 4. the search: pings from the boats, water
for i in range(3): ping(16.60 + .36 * i, -10, .5, 1.134 * 2 ** (i * 3 / 12)); s('waves', 16.2, -20, len=1.8, fi=.3, out=.5, duck=.6, fr=1.1); s('tyre_chirp', 17.27, -13, len=.5, out=.2, duck=.5); s('stamp_slam', NOTH - .07, -2, duck=.42)
# 5. a cargo plane
s('swoosh', TO2 + .02, -8, duck=.5, rate=.85); s('prop_fly', TO2 + .25, -5, len=E1 - TO2 - .2, fi=.4, out=.12, duck=.55, rate=1.3); s('prop_fly', E1, -7, len=E2 - E1 + .1, fi=.08, out=.12, duck=.55, rate=1.12, fr=2); s('prop_fly', E2, -9, len=TO4 - E2 + .2, fi=.1, out=.9, duck=.55, rate=.94, fr=1)
for t, r, p in ((E1, 1.0, .3), (E2, .92, .15)): s('engine_die', t - .02, -4, duck=.45, rate=r, pan=p); s('sizzle', t + .05, -14, len=.8, out=.5, duck=.5, rate=.8, pan=p)
for i, (a, b) in enumerate(((D2, S2), (D3, S3))): r = (1.25, 1.1)[i]; s('latch', a - .32, -10, duck=.5); s('bomb_whistle', a + .06, -12, len=b - a - .09, fi=.15, out=.03, duck=.5, fr=.25, rate=r); s('milk_splash', b - .03, -1, duck=.45, rate=(1.12, 1.0)[i], pan=(-.2, .2)[i]); s('wave_crash', b - .04, -7, len=1.4, out=.9, duck=.45, rate=1.25, pan=(-.2, .2)[i])
poke(NJY, -12, .9, -.2); s('swoosh', NJY + .10, -12, duck=.5, rate=.9); poke(w(3, 'New') - .02, -12, 1.1)
# 6. a jet rolls off a carrier
s('swoosh', TO4 + .02, -8, duck=.5, rate=.85); s('waves', TO4 + .3, -18, len=3.9, fi=.5, out=.7, duck=.6, fr=1.1); s('ship_horn', TO4 + .36, -12, len=1.7, out=.5, duck=.5); s('chain', ROLL[0] - .46, -13, len=.9, out=.3, duck=.5); s('deck_roll', ROLL[0] + .03, -8, duck=.45, rate=.95); s('rig_groan', ROLL[0] + .15, -13, len=.9, out=.3, duck=.5, rate=1.25)
s('swoosh', ROLL[1] - .05, -10, len=.5, out=.1, duck=.5, rate=1.1); s('milk_splash', SPL4 - .03, 0, duck=.42, rate=.95); s('wave_crash', SPL4 - .04, -5, len=1.8, out=1.0, duck=.45, rate=1.15); s('plunge', SPL4 - .16, -9, len=1.8, out=.9, duck=.5, rate=1.05)
# 7. five hundred, eighty
s('swoosh', PENT - .26, -9, duck=.5, rate=.8); s('page_flip', PENT - .12, -12, duck=.5); s('swoosh', N500 - .14, -7, duck=.5, rate=.95); s('marker', IT - .08, -4, len=.5, out=.1, duck=.5, rate=1.3); s('rewind', IT + .02, -5, len=.28, fi=.02, out=.04, duck=.5, rate=1.25); s('stamp_slam', N80 - .06, -3, duck=.42, rate=1.05)
s('lift_up', JAP - .24, -12, len=.9, out=.4, duck=.5); poke(JAP - .02, -11, 1.1, .15)
# 8. the hole in the sea
s('swoosh', TO5 + .02, -8, duck=.5, rate=.85); s('drain_away', OPEN[0] - .12, -6, len=1.9, fi=.06, out=.9, duck=.5); s('whirlpool', OPEN[0] + .3, -16, len=5.2, fi=.6, out=.9, duck=.6, fr=1.5); s('deep', 35.4, -14, len=5.2, fi=.6, out=.5, duck=.6, fr=1.0); s('hull_groan', 35.7, -9, len=5.0, fi=.5, out=.6, duck=.55); s('glug', SINK[0] + .1, -12, duck=.5, rate=.8)
for t, p in ((TOR2, -.2), (TORP, .2)): s('tile_clack', t + .02, -9, duck=.5, pan=p, rate=.95); ping(t + .03, -13, .9)
s('sign_thud', SINK[1] - .01, -4, duck=.45, rate=.7); s('mud_suck', SINK[1] - .10, -9, len=.9, out=.4, duck=.5, rate=.85)
# 9. six
s('swoosh', TO6 + .02, -8, duck=.5, rate=.8)
for i in range(6): s('tile_clack', TO6 + .28 + .035 * i, -15, len=.2, out=.08, duck=.5, rate=.9 + .05 * i)
s('stamp_slam', SIX - .08, -5, duck=.42)
# 10. the field, the second night
s('swoosh', TO7 + .02, -10, duck=.5, rate=.85); s('sand_wind', TO7 + .2, -14, len=2.0, fi=.5, out=.6, duck=.6, fr=1.1); s('birds_rush', TO7 + .35, -11, len=1.3, fi=.1, out=.5, duck=.55, fr=.35); s('crickets', NIGHT + .2, -18, len=6.6, fi=.5, out=.35, duck=.6); s('jet_by', NIGHT + .45, -9, len=BRK - NIGHT - .42, fi=.4, out=.05, duck=.5, fr=.4, rate=.85)
s('mid_air', BRK - .11, -2, len=1.1, out=.6, duck=.36, rate=.90); s('house_crash', BRK + .14, -10, len=1.2, out=.5, duck=.5, rate=1.05); s('bomb_whistle', BRK + .34, -9, len=.56, fi=.1, out=.03, duck=.5, fr=.6, rate=1.1, pan=.15); s('sign_thud', BRK + .91, 1, duck=.42, rate=.85); s('earth_slide', BRK + .78, -10, len=1.0, out=.6, duck=.5)
s('chute_open', CH0 + .16, -4, duck=.45, pan=-.15); s('thin_wind', BRK + .9, -15, len=2.6, fi=.4, out=.5, duck=.55, rate=1.1); s('rope_creak', CH0 + .8, -10, duck=.5, pan=-.1)
# 11. one switch
s('swoosh', SWI - .06, -12, duck=.5, rate=.9); s('relay', SWI - .02, -9, duck=.5); s('switch_shake', SW - .10, -4, len=1.05, out=.06, duck=.5); s('sand_wind', SW + .0, -8, len=1.52, fi=.8, out=.05, duck=.5, fr=.8); s('windup', EXPL - .75, -8, len=1.25, fi=.5, out=.04, duck=.5, fr=1.55)
for i in range(4): poke(w(7, 'one') + .55 + .22 * i, -12, .9 + .08 * i, -.2 + .14 * i)
s('lever', DAY7 - .02, -3, len=.3, out=.12, duck=.42); s('latch', DAY7 - .27, -8, duck=.45)
# 12. a block of the field
s('swoosh', DAY7 + .04, -10, duck=.5, rate=.8); s('rock_strain', UP7[0] - .10, -4, len=1.5, fi=.08, out=.5, duck=.5, rate=1.25); s('earth_slide', UP7[0] + .02, -7, len=1.6, out=.6, duck=.5, rate=.95); s('sign_thud', UP7[1] - .01, -3, duck=.45, rate=.8); s('deep', HOME, -13, len=1.3, fi=.1, out=.3, duck=.55, fr=3.8); s('swoosh', STILL - .22, -14, duck=.5, rate=.7)
s('stamp_slam', DIG - .04, -2, duck=.42, rate=.95); s('sign_thud', DIG + .03, -2, duck=.42)
# 13. the list and the call
s('swoosh', TO8 + .02, -7, duck=.45, rate=.72); s('tray_turn', TO8 + .1, -14, len=4.2, fi=.3, out=.8, duck=.55)
for i in range(12): s('tick', LIST + .085 * i - .035, -11, len=.11, out=.04, duck=.5, rate=.92 + .04 * i, fr=.50, pan=(-.25 if i < 6 else .25))
pop(LIKE + .10, -5, 1.0); s('key_press', FOL + .15 - .28, -8, duck=.4); s('swoosh', END - .98, -8, duck=.5, rate=.85); s('swoosh', END - .66, -4, duck=.5, rate=.7); s('thin_wind', END - .62, -14, len=.62, fi=.3, out=.01, duck=.6, fr=1.58)
SM = [x for x in SM if x['t'] >= 0]; miss = {x['f'] for x in SM if not os.path.exists(f"{R}/sfx/{x['f']}.mp3")}; assert not miss, miss
json.dump({'bpm': 110, 'gain': .5, 'end': END, 'loop': True, 'sections': [{'t': 0, 'style': 'rest', 'chords': ['Dm']}], 'accents': [], 'samples': SM, 'stems': [{'f': 'out/missing/music.wav', 'db': 1.5, 'duck': 1}, {'f': 'out/missing/geiger.wav', 'db': -9, 'duck': 1}, {'f': 'out/missing/snap.wav', 'db': -11, 'duck': 1}], 'duck_fx': .3, 'limit': -3,
           'punch': [[round(HIT, 2), 3.5], [round(FALL[1], 2), 3], [round(SPL1, 2), 3], [round(BRK, 2), 4], [round(DNT, 2), 2.5]]}, open(f'{D}/score.json', 'w'), indent=0)
print('samples', len(SM), 'notes', sum(map(len, M.P.values())), 'clicks rate max', float(rate(np.linspace(0, END, 2000)).max()), 'floors', [round(f, 2) for f in floors])
