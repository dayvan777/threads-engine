"""Music and sound list of the reel "lost": writes out/lost/music.wav and stories/lost/score.json.
One own tune in the manner of a milk commercial of the 1950s: vibraphone, whistle, guitar, brushes. It starts on the word "Like" at the end of the reel, runs over the seam and breaks off at the stamp DO NOT TOUCH, one note before its end.
It never gets that last note: every NOT FOUND is the same short chord that wants to go home and is left standing. In the dark the tune is a music box in the minor, over the field a mouth organ; over the submarine there is no tune and no joke, only one falling note for every thousand feet."""
import json, math, os, random, re, sys
from scipy.interpolate import PchipInterpolator
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(D)); sys.path.insert(0, R)
from quiz_band import Band, KIT
KIT.update(vib=(11, 1.55, .14, .22), ub=(32, 1.02, 0, .04), brus=(-41, 1.25, .05, .08), jg=(26, .92, -.26, .10), whi=(78, .46, .18, .24), bsn=(70, .92, -.2, .14), flu=(73, .62, .2, .2), harm=(22, 1.15, -.06, .26), sg=(25, .74, .22, .14), low=(48, .66, 0, .25), vlc=(42, .95, .12, .22), vln=(40, .62, -.12, .28),
           cb=(43, .95, 0, .14), sub=(38, .5, 0, 0), tuba=(58, .95, 0, .12), tbn=(57, .66, .1, .18), horn=(60, .95, -.08, .24), orch=(-49, 1.05, .04, .14), mbox=(10, 1.0, .1, .30), pic=(72, .62, .3, .22), glo=(9, .82, .35, .25), chor=(52, .58, 0, .42), wood=(-1, .80, .2, .12), bell=(14, .5, 0, .4))
TM = json.load(open(f'{D}/timing.json')); END = TM['duration']; w = lambda l, pat, k=0: [x['s'] for x in TM['lines'][l]['words'] if re.match(pat, x['w'])][k]
# ---------- the moments of the picture (the same sums as in scene.js)
TURN1, PIN, TURN2, DNT = w(0, 'Last') + .02, w(0, 'beach'), w(0, 'If') - .10, w(0, 'do') + .10; NO = [5.72, 6.04, 6.36, 6.68, 7.00, w(1, 'six') + .04]; SIX, ZERO = w(1, 'never') - .20, w(1, 'back')
COL, REL, SEA, TEN, NOTH = w(2, 'collide') + .10, w(2, 'drops') + .05, w(2, 'sea') + .02, w(2, '10'), w(2, 'Nothing'); STAMP = [NOTH + .06, 25.02, 25.20, 33.88, 41.38, 41.56]
E1, E2, DUMP, SPL = w(3, 'loses') + .06, w(3, 'engines'), w(3, 'dumps') + .02, (w(3, 'bombs') - .02, w(3, 'bombs') + .36); FLAG = [w(3, 'Off') - .10 + .15 * i for i in range(3)]; ROLL, FALL = w(4, 'rolls') - .16, 28.16
PENT, N500, LAND_, IT, N80, FROM, JAP = w(4, 'Pentagon'), w(4, '500'), w(4, 'land'), w(4, 'It'), w(4, '80'), w(4, 'From'), w(4, 'Japan'); DOWN, MEN, TORP = w(5, 'down'), w(5, '99'), w(5, 'torpedoes'); KSIX, FIELD, NORTH = w(6, 'six'), w(6, 'field'), w(6, 'North')
BRK, PARA, TOUCH, ONE, SWI, EXPL, PART, STILL, DIG = w(7, 'breaks') + .06, 46.7, w(7, 'parachute') + .28, w(7, 'one'), w(7, 'switch'), w(7, 'exploding') + .06, w(7, 'Part'), w(7, 'still'), w(7, 'Digging') + .16; WHICH, CLOSE, YOU, LIKE, FOL = w(8, 'Which'), w(8, 'closest'), w(8, 'you'), w(8, 'Like'), w(8, 'follow')
M = Band(f'{R}/out/lost', END, cuts=[(DNT + .42, NO[0] - .30), (EXPL + .02, 51.40)]); n = M.n; rn = random.Random(5)
# ---------- the tune: (beat, length, semitones above F)
TUNE = [(0, .95, 7), (1, .6, 4), (1.66, .3, 7), (2, .95, 12), (3, .9, 9), (4, .95, 7), (5, .6, 4), (5.66, .3, 2), (6, 1.5, 4), (7.66, .3, 5), (8, .95, 7), (9, .6, 9), (9.66, .3, 7), (10, .9, 5), (11, .5, 2)]
MIN = {4: 3, 9: 8, 11: 10}; mi = lambda k: 12 * (k // 12) + MIN.get(k % 12, k % 12); MAJ = [0, 2, 4, 5, 7, 9, 11]; PEN = [0, 3, 5, 7, 10]; PMA = [0, 2, 4, 7, 9]; deg = lambda i, S=MAJ: 12 * (i // len(S)) + S[i % len(S)]
def crash(t, r, ch, v=1.0, cym=49, d=.6):
    for k in ch: n('brass', t, d, k, 100 * v); n('low', t, d * 1.6, k, 92 * v)
    for k in (ch[0] - 12, *ch[1:3]): n('hit', t, .5, k, 88 * v)
    n('timp', t, 1.3, r + (12 if r < 36 else 0), 122 * v); n('taiko', t, .9, 36, 120 * v); n('bass', t, .6, r, 114 * v); n('tuba', t, d, r if r > 30 else r + 12, 104 * v); cym and n('drm', t, 1.8, cym, 92 * v)
def nope(t, v=1.0):   # NOT FOUND: the chord before the last one, cut short
    for k in (48, 58, 64, 67): n('tbn', t, .17, k, 104 * v); n('pizz', t, .14, k + 12, 92 * v)
    for k in (52, 58, 64): n('hit', t, .2, k, 70 * v)
    n('tuba', t, .2, 36, 112 * v); n('timp', t, .5, 36, 112 * v); n('taiko', t, .4, 38, 108 * v); n('bsn', t, .17, 48, 96 * v)
def gliss(p, t, d, a, b, v0=60, v1=90, S=MAJ, ln=.3):   # degrees a to b above F3
    m = abs(b - a) + 1
    for j in range(m): n(p, t + d * j / m, ln, 53 + deg(a + (j if b > a else -j), S), v0 + (v1 - v0) * j / m)
# ---------- 12 and 1. from "Like" over the seam to the stamp: the whole band
B0, BL = DNT / 11, (END - LIKE) / 7; at = lambda b: b * B0 if b >= -1e-9 else END + b * BL
def lead(b, l, k, v=1.0):
    t, d = at(b), l * B0; n('vib', t, d, 65 + k, 112 * v); n('glo', t, d * .6, 77 + k, 58 * v); n('whi', t, d * .86, 77 + k, 84 * v); n('clar', t, d * .8, 65 + k - 12 if k > 9 else 65 + k, 50 * v)
PICK = [(-7, .7, 9), (round((FOL - END) / BL, 3), 1.05, 12), (-5, .6, 9), (-4.34, .3, 7), (-4, .6, 4), (-3.34, .3, 7), (-3, .6, 9), (-2.34, .3, 5), (-2, .6, 7), (-1.34, .3, 9), (-1, .6, 11), (-.34, .3, 14)]
for q in PICK + TUNE[:-1]: lead(*q)
CHD = {-7: (58, 62, 65, 67), -6: (58, 62, 65, 67), -5: (59, 62, 65, 68), -4: (57, 60, 65, 67), -3: (57, 60, 62, 66), -2: (58, 62, 65, 69), -1: (58, 60, 64, 69), 0: (57, 60, 62, 65), 1: (57, 60, 62, 65), 2: (57, 60, 62, 65), 3: (57, 60, 62, 65), 4: (57, 60, 62, 65), 5: (57, 60, 62, 66), 6: (58, 62, 65, 69), 7: (58, 62, 64, 69), 8: (57, 60, 62, 65), 9: (57, 60, 62, 66), 10: (58, 62, 65, 67)}
BASS = {-7: 34, -6: 46, -5: 35, -4: 36, -3: 38, -2: 43, -1: 36, 0: 41, 1: 45, 2: 38, 3: 41, 4: 45, 5: 42, 6: 43, 7: 36, 8: 41, 9: 38, 10: 43}
for b in range(-7, 11):
    t, d = at(b), (B0 if b >= 0 else BL); n('ub', t, d * .92, BASS[b], 112); n('pizz', t, .12, BASS[b] + 12, 46)
    for k in CHD[b]: n('jg', t, d * (.55 if b % 2 else .30), k, 80 if b % 2 else 52)
    n('brus', t, .2, 51, 84); b % 2 and (n('brus', t + d * .66, .1, 51, 62), n('brus', t, .1, 38, 84), n('brus', t, .05, 44, 84)); n('brus', t, .3, 40, 42)
n('wood', at(7.66), .1, 56, 54); n('wood', at(-.34), .1, 56, 60); n('wood', at(3.66), .1, 56, 40)   # a cow bell, far away
gliss('harp', TURN1, .46, 0, 9, 54, 84); gliss('cel', TURN1 + .05, .40, 7, 14, 50, 70); n('glo', PIN, .8, 89, 96); n('glo', PIN + .09, .8, 93, 84); n('cel', PIN, .6, 84, 84); gliss('harp', TURN2, .46, 9, 1, 80, 56)
crash(DNT, 37, (55, 59, 65, 71), .84, 49, .30); n('tbn', DNT, .36, 49, 112); n('cb', DNT, 1.0, 37, 92)
# ---------- 2. six cartons, six notes
B2 = .64; s2 = lambda b: NO[0] + b * B2
for i, t in enumerate(NO): k = (62, 64, 65, 67, 69, 70)[i]; n('xyl', t, .22, k + 12, 104 + 3 * i); n('pizz', t, .12, k, 104); n('glo', t, .4, k + 24, 62 + 3 * i); n('bsn', t, .12, k - 12, 72); n('wood', t, .05, 76, 72)
for b, r, ch in ((-.5, 38, ()), (0, 38, (57, 59, 62)), (1, 45, (57, 59, 62, 65)), (2, 38, (62, 65)), (3, 43, (55, 58, 62, 64)), (4, 45, (55, 58, 61, 64))):
    n('ub', s2(b), .5, r, 112); n('ub', s2(b) + B2 * .66, .12, r + 7 if r < 43 else r - 5, 60); n('brus', s2(b), .2, 40, 62); n('brus', s2(b) + B2 / 2, .1, 38, 70)
    for k in ch: n('jg', s2(b) + B2 / 2, .13, k, 78); n('clar', s2(b) + B2 / 2, .10, k, 40)
    for q in range(4): n('brus', s2(b) + q * B2 / 4, .05, 42, 52 if q % 2 == 0 else 34)
for t, k in ((w(1, 'nuclear'), 62), (w(1, 'weapons'), 61), (w(1, 'weapons') + .26, 64)): n('bsn', t, .24, k - 12, 88); n('pizz', t, .2, k, 78)
for k in (45, 52, 58, 61): n('trem', SIX - .62, .62, k, 60)
for j in range(6): n('xyl', SIX + .045 * j, .07, 69 + (0, 1, 4, 7, 10, 13)[j], 88 + 5 * j); n('pizz', SIX + .045 * j, .06, 57 + (0, 1, 4, 7, 10, 13)[j], 90)
for k in (50, 57, 62, 65): n('hit', SIX + .28, .3, k, 84); n('brass', SIX + .28, .18, k, 92)
n('timp', SIX + .28, .6, 38, 104); n('ub', SIX + .28, .3, 38, 112)
n('tuba', ZERO, .34, 38, 104); n('bsn', ZERO, .34, 50, 104); n('pizz', ZERO, .3, 38, 112); n('timp', ZERO, .7, 38, 84); n('mar', ZERO, .3, 50, 92)
# ---------- 3. in the dark: two lines run into each other, then the tune as a music box, then the fall
n('cb', 10.2, SEA - 10.2, 29, 72); n('sub', 10.2, SEA - 10.2, 29, 54); n('low', 10.2, 1.26, 41, 54); n('rev', COL - 1.35, 1.35, 60, 88)
for j in range(9): t = 10.50 + (COL - 10.50) * j / 9; d = .115; v = 44 + 7 * j; n('trem', t, d, 89 - j, v); n('vln', t, d, 89 - j, v - 8); n('trem', t, d, 65 + j, v); n('low', t, d, 53 + j, v + 4); n('timp', t, .1, 41, v - 4)
crash(COL, 29, (53, 59, 64, 68, 73), 1.05, 57, .5); n('hit', COL, .5, 82, 84)
for t in [COL + .62 + .52 * i for i in range(6)]: n('taiko', t, .3, 36, 74); n('taiko', t + .17, .3, 36, 52); n('bass', t, .14, 29, 82); n('bass', t + .17, .12, 29, 60)
BM = .47; M0 = 12.0
for b, l, k in TUNE[:7]: t = M0 + b * BM; t < REL - .1 and (n('mbox', t, .9, 77 + mi(k), 104), n('cel', t, .7, 77 + mi(k), 62), n('harp', t, .8, 65 + mi(k), 42))
for j in range(7): t = 13.35 + .15 * j; n('trem', t, .16, 65 + j, 36 + 6 * j); n('trem', t, .16, 68 + j, 34 + 6 * j); n('trem', t, .16, 71 + j, 32 + 6 * j)
m = 19
for j in range(m): x = j / m; t = REL + (SEA - REL) * (1 - (1 - x) ** 1.25); n('trem', t, .10, 96 - j * 2, 50 + 2.2 * j); n('vln', t, .09, 96 - j * 2, 46 + 2 * j); n('cel', t, .2, 96 - j * 2, 56)
for q in range(14): n('timp', SEA - .70 + .05 * q, .06, 36, 36 + 5 * q)
crash(SEA, 36, (48, 55, 60), .92, 0, .4)
for j in range(16): t = SEA + .30 + .055 * j + rn.random() * .03; k = 77 + deg(rn.randrange(0, 9), PMA); n('cel', t, .3, k, 84 - 2 * j); j % 2 == 0 and n('glo', t, .3, k, 58); n('pizz', t, .06, k - 12, 52)
# ---------- 4. ten weeks: one note for every four days, faster and slower with the counter
day = [TEN + (NOTH - .06 - TEN) * math.acos(1 - 2 * (j / 17)) / math.pi for j in range(18)]
for j, t in enumerate(day): k = deg((0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 6, 8, 7, 9, 8, 10)[j]); n('pizz', t, .07, 60 + k, 88 + j); n('xyl', t, .07, 72 + k, 74 + 2 * j); n('clar', t, .07, 60 + k, 58 + j); n('bsn', t, .07, 48, 62); n('brus', t, .05, 42, 58)
for j in range(4): n('ub', TEN + .36 * j, .3, 36 if j % 2 == 0 else 43, 104); n('brus', TEN + .36 * j + .18, .1, 38, 70)
nope(STAMP[0]); n('pizz', STAMP[0] + .36, .1, 48, 54)
# ---------- 5. a freighter on a sunny day; with every engine that dies the band sinks by a step and loses a player
B5 = (E2 - E1) / 2; f5 = lambda b: E1 + (b - 4) * B5 + (.02 * max(0, b - 6) ** 2 if b > 6 else 0); drop = lambda b: 0 if b < 4 else -1 if b < 6 else -3
for b, l, k in TUNE[:9]:
    t = f5(b); o = drop(b); d = l * B5; kk = k if b < 6 else mi(k)
    if t < 22.4: n('flu', t, d * .85, 82 + kk + o, 92 if b < 6 else 62); n('vib', t, d, 70 + kk + o, 92 if b < 4 else 66); b < 4 and n('whi', t, d * .8, 82 + kk, 70); b < 6 and n('clar', t, d * .8, 70 + kk + o, 62); n('bsn', t, d * .8, 58 + kk + o - 12, 50 if b < 6 else 76)
for b in range(0, 9):
    t = f5(b); o = drop(b)
    if t > 22.3: break
    n('ub', t, .3, (46, 41, 43, 46, 46, 41, 43, 41, 39)[b] + o, 108)
    if b < 6: n('brus', t, .1, 51, 76); b % 2 and n('brus', t, .1, 38, 80); [n('jg', t + B5 / 2, .10, k + o, 72) for k in (58, 62, 65, 67)]
    else: [n('jg', t, .5, k + o, 58) for k in (58, 61, 65)]
for t, k in ((E1, 45), (E2, 43)): n('hit', t, .25, k, 74); n('timp', t, .5, k - 2, 88); [n('tbn', t + .11 * j, .13, k + 12 - j, 84 - 6 * j) for j in range(5)]
n('cb', 21.75, 2.0, 41, 70); [n('trem', 21.75 + .2 * j, .22, 53 + j, 42 + 6 * j) for j in range(5)]; [n('trem', 21.75 + .2 * j, .22, 60 + j, 40 + 6 * j) for j in range(5)]
for a, b in ((DUMP, SPL[0]), (DUMP + .40, SPL[1])):
    for j in range(13): t = a + (b - a) * (1 - (1 - j / 13) ** 1.3); n('cel', t, .15, 89 - 2 * j, 70 + j); n('pizz', t, .06, 77 - 2 * j, 60 + 2 * j); n('trem', t, .08, 77 - 2 * j, 46 + 3 * j)
for t, r in zip(SPL, (41, 36)): n('timp', t, .9, r, 118); n('taiko', t, .6, 36, 112); n('bass', t, .5, r, 112); [n('hit', t, .3, r + 12 + k, 80) for k in (0, 7, 12)]; [n('cel', t + .22 + .06 * j, .3, 77 + deg(rn.randrange(0, 8), PMA), 66 - 3 * j) for j in range(7)]
for t, k in zip(FLAG, (72, 77, 81)): n('pizz', t, .12, k - 12, 96); n('xyl', t, .15, k, 92); n('glo', t, .4, k + 12, 58); n('clar', t, .1, k - 12, 60)
nope(STAMP[1]); nope(STAMP[2], 1.06)
# ---------- 6. the navy: a march that stops when the jet begins to roll. From here to the splash there is only one low note
B6 = (ROLL - 25.62) / 4; g6 = lambda b: 25.62 + b * B6
for b, l, k in TUNE[:5]: n('pic', g6(b), l * B6 * .7, 77 + k, 92); n('flu', g6(b), l * B6 * .7, 65 + k, 76); n('horn', g6(b), l * B6 * .7, 53 + k, 66)
for b in range(4):
    n('tuba', g6(b), .2, (41, 36)[b % 2], 104); n('orch', g6(b), .2, 36, 88); [n('horn', g6(b + .5), .1, k, 62) for k in (57, 60, 65)]
    for q, v in ((0, 84), (.5, 62), (.75, 50), (.875, 44)) if b < 3 else ((0, 84), (.25, 56), (.5, 64), (.75, 70)): n('orch', g6(b + q), .06, 38, v)
n('cb', ROLL, 1.9, 36, 82); n('low', ROLL, .84, 48, 58); n('trem', ROLL, FALL - ROLL, 60, 50); n('trem', ROLL + .2, FALL - ROLL - .2, 61, 50)
for j in range(8): t = FALL - .42 + .42 * j / 8; n('trem', t, .07, 84 - 3 * j, 56 + 5 * j)
n('timp', FALL, 1.4, 36, 96); n('taiko', FALL, .7, 36, 88); n('bell', FALL + .04, 1.5, 60, 62); n('low', FALL, 1.3, 36, 66)
# ---------- 7. a statement with trumpets and a tape measure: one note for every fifty miles, out and back
for t, d, ch, r in ((PENT - .30, .50, (53, 60, 65), 41), (PENT + .24, .50, (53, 58, 65, 70), 34), (N500 - .24, .24, (55, 60, 64, 67), 36)): [n('horn', t, d * .9, k, 88) for k in ch]; n('tuba', t, d * .8, r, 92); n('timp', t, .5, r + (12 if r < 36 else 0), 84); n('orch', t, .1, 38, 66)
tape = [N500 - .25 + 1.20 * (lambda x: x)(j / 10) for j in range(11)]
for j, t in enumerate(tape): k = 60 + deg(j); n('mar', t, .12, k, 90 + 2 * j); n('pizz', t, .1, k, 88); n('horn', t, .11, k - 12, 56 + 3 * j)
for q in range(20): n('orch', N500 - .25 + .06 * q, .05, 38, 26 + 2.6 * q)
for k in (53, 60, 65, 69, 72): n('horn', LAND_, .5, k, 82); n('brass', LAND_, .42, k, 92); n('hit', LAND_, .3, k, 62)
n('tuba', LAND_, .5, 41, 108); n('timp', LAND_, .8, 41, 110); n('orch', LAND_, .8, 49, 74); n('orch', LAND_, .2, 36, 96)
for j in range(9): t = IT + .02 + (N80 + .04 - IT) * (1 - (1 - j / 9) ** .6); n('mar', t, .08, 77 - deg(j), 94); n('pizz', t, .07, 77 - deg(j), 90); n('xyl', t, .06, 89 - deg(j), 62)
n('tuba', N80 + .05, .6, 35, 110); n('bsn', N80 + .05, .5, 47, 104); n('timp', N80 + .05, .9, 35 + 12, 96); n('hit', N80 + .05, .3, 47, 74); n('trem', N80 + .05, .62, 59, 62); n('trem', N80 + .05, .62, 65, 62); n('cb', N80 + .05, .7, 35, 82)
for j in range(9): t = FROM - .10 + .062 * j; n('harp', t, .3, 53 + deg(j, PEN), 76 + 2 * j); n('vib', t, .2, 65 + deg(j, PEN), 46)
n('glo', JAP, .7, 84, 84); n('cel', JAP, .6, 72, 84); nope(STAMP[3])
# ---------- 8. ninety-nine men: one note for every thousand feet
dep = PchipInterpolator([34.9, DOWN, 36.6, 38.5, 39.6, 40.42], [0, .035, .22, .55, .78, 1]); G = [34.9 + i * .01 for i in range(553)]; feet = [next(t for t in G if dep(t) >= min(.999, f * 1000 / 9800)) for f in range(1, 10)]
for a, b, r, ch in ((34.5, MEN, 41, (53, 60)), (MEN, 38.04, 37, (53, 56, 65)), (38.04, 39.5, 34, (53, 58, 65)), (39.5, 40.42, 36, (53, 56, 60)), (40.42, 41.3, 41, (48, 53, 56))): n('cb', a, b - a, r, 78); [n('low', a, b - a, k, 56) for k in ch]; [n('chor', a, b - a, k, 46) for k in ch if a > 36]
for t, k in zip(feet, (72, 70, 68, 65, 63, 60, 58, 56, 53)): n('vib', t, 1.5, k, 88); n('harp', t, 1.4, k, 70); n('vlc', t, .55, k - 12, 50)
n('vib', 40.42, 1.3, 48, 96); n('harp', 40.42, 1.4, 41, 90); n('timp', 40.42, 1.4, 41, 74); n('low', 40.42, .9, 41, 66); n('sub', 40.42, .9, 29, 66)
for t in STAMP[4:]: n('timp', t, .8, 36, 82); n('low', t, .18, 48, 72); n('low', t, .18, 58, 58); n('taiko', t, .4, 36, 78)
for i in range(6): n('mar', KSIX + .05 * i, .1, 60 + (0, 4, 7, 10, 12, 16)[i], 72 + 4 * i); n('pizz', KSIX + .05 * i, .08, 60 + (0, 4, 7, 10, 12, 16)[i], 58)
n('pizz', w(6, 'And'), .2, 36, 74); n('pizz', w(6, 'then'), .2, 43, 66)
# ---------- 9. the field: a mouth organ and a guitar, until the light goes
B9 = (NORTH - 43.06) / 2; h9 = lambda b: 43.06 + b * B9
for b, l, k in TUNE[:5]: n('harm', h9(b), l * B9 * (1 if b < 3 else .7), 65 + k, 92)
for b, r, ch in ((-1, 41, (60, 65, 69)), (0, 41, (60, 65, 69)), (1, 41, (60, 65, 69)), (2, 46, (58, 62, 65)), (3, 46, (58, 62, 65))): n('sg', h9(b), .6, r, 88); [n('sg', h9(b + .33 * (j + 1)), .4, k, 62) for j, k in enumerate(ch[:2])]
# ---------- 10. the second night: it breaks, it floats down, one switch
n('cb', 45.1, PARA - 45.1 + 2.3, 29, 78); n('sub', 45.1, 4.2, 29, 54); n('rev', BRK - 1.1, 1.1, 60, 84)
for j in range(8): t = 45.35 + (BRK - 45.35) * j / 8; n('trem', t, .12, 65 + j, 44 + 6 * j); n('trem', t, .12, 71 + j, 42 + 6 * j); n('low', t, .12, 53 + j, 50 + 6 * j); n('timp', t, .1, 41, 42 + 6 * j)
crash(BRK, 29, (53, 59, 64, 68, 76), .96, 49, .5)
FLOAT = [72, 68, 65, 73, 70, 65, 72, 67, 64, 68, 65]; B10 = (TOUCH - PARA - .12) / 11
for j, k in enumerate(FLOAT): t = PARA + .12 + j * B10; n('mbox', t, .34, k + 12, 102 - 2 * j); n('cel', t, .24, k + 12, 60); j % 3 == 0 and n('harp', t, 1.0, (53, 49, 48, 53)[j // 3], 70)
n('mbox', TOUCH, 1.0, 72, 88); n('harp', TOUCH, 1.0, 41, 84); n('timp', TOUCH, .7, 41, 62); n('pizz', TOUCH, .2, 53, 70)
for t in (ONE - .10, ONE + .36, ONE + .78, ONE + 1.14): t < EXPL and (n('taiko', t, .3, 36, 96), n('taiko', t + .16, .3, 36, 70), n('bass', t, .14, 29, 96), n('bass', t + .16, .12, 29, 70))
m = 13
for j in range(m): t = ONE + .10 + (EXPL - ONE - .10) * j / m; d = (EXPL - ONE - .10) / m * 1.05; v = 34 + 7 * j; [n('trem', t, d, k + j, v) for k in (64, 65, 71)]; n('low', t, d, 52 + j, v)
for j in range(9): n('wood', ONE + .14 + .125 * j, .04, 76, 60 + 6 * j)
# ---------- 11. below the field
for j, r in enumerate((41, 40, 39, 38, 37, 36)): t = 51.52 + .26 * j; n('vlc', t, .30, r, 84); n('cb', t, .30, r - 12 if r - 12 >= 28 else r, 84); n('bsn', t, .24, r, 66)
for j in range(8): n('harp', 51.45 + .05 * j, .5, 77 - 3 * j, 66)
for k in (49, 53, 56, 61): n('low', STILL - .05, DIG - STILL, k, 54)
n('sub', STILL - .05, DIG - STILL, 29, 72); n('chor', STILL - .05, 1.3, 53, 44)
for i in range(4): t = STILL + .02 + .55 * i; t < DIG - .2 and (n('bass', t, .16, 29, 88), n('bass', t + .15, .12, 29, 64), n('pizz', t, .2, 41, 70))
n('vlc', STILL, .84, 53, 72); n('vlc', STILL + .88, .34, 51, 76)
nope(DIG, 1.05); n('pizz', w(7, 'not'), .1, 48, 86); n('pizz', w(7, 'allowed'), .1, 36, 90); n('bsn', w(7, 'not'), .12, 48, 74); n('bsn', w(7, 'allowed'), .2, 36, 80)
# ---------- 12. which one? Five names, five notes, and a question that waits for an answer
gliss('harp', 55.48, .52, 0, 14, 50, 86); n('rev', 55.98 - .8, .8, 64, 70); [n('trem', 55.98, LIKE - 56.0, k, 46) for k in (58, 62, 65, 67)]; n('ub', 55.98, .8, 36, 104); n('timp', 55.98, .8, 36, 76)
for i in range(5): t = WHICH + .12 + .09 * i; k = (60, 65, 69, 72, 77)[i]; n('mar', t, .2, k, 98); n('xyl', t, .15, k + 12, 76); n('pizz', t, .1, k, 88)
for t, d, k in ((CLOSE, .34, 69), (w(8, 'to'), .17, 70), (YOU, .36, 74)): n('vib', t, d, k, 92); n('clar', t, d, k, 74); n('ub', t, .2, 36 if k != 74 else 43, 84)
gliss('cel', 57.52, .36, 4, 12, 60, 88); gliss('harp', 57.50, .38, 1, 10, 56, 84)
for i, t in enumerate((LIKE, FOL)): n('glo', t, .8, (86, 89)[i], 92); n('cel', t, .5, (74, 77)[i], 92); n('pizz', t, .12, (62, 65)[i], 84)
for j in range(12): n('brus', END - 1.28 + .105 * j, .08, 38, 30 + 5 * j)   # the tray comes round
SEC = [(0, 4.5, 'jingle'), (4.6, 5.0, 'stamp'), (5.6, 8.7, 'six'), (8.9, 9.9, 'score'), (10.4, 11.4, 'jets'), (11.5, 11.9, 'hit'), (12, 14.3, 'mbox'), (14.4, 15.7, 'fall'), (15.8, 16.3, 'splash'), (16.4, 17.8, 'search'), (17.9, 18.1, 'nope'), (18.4, 21.7, 'cargo'), (21.8, 23.6, 'dump'), (23.7, 24.3, 'plops'), (25.6, 27.3, 'navy'), (27.4, 29, 'roll'), (29.4, 31.7, 'tape'), (31.8, 32.3, 'land'), (32.4, 33.3, 'eighty'), (34.5, 41.3, 'sub'), (43, 45, 'field'), (45.2, 46.2, 'night'), (46.2, 46.6, 'break'), (46.8, 49, 'float'), (49.7, 50.8, 'switch'), (51.5, 53, 'cut'), (53, 54.3, 'below'), (55.5, 57.4, 'which'), (57.9, 60.8, 'pickup')]
M.save(f'{R}/out/lost/music.wav', TM['lines'], [(0, DNT + .3, 1.10), (LIKE, END, 1.10), (12.0, 14.3, 1.5), (34.3, 41.3, 1.5), (42.6, 45.1, 1.45), (PARA, TOUCH + .3, 1.5), (51.4, 54.2, 1.15), (55.4, 57.5, 1.1)], SEC)

# ---------- sounds
SM = []
def s(f, t, db, len=None, fi=None, out=None, duck=None, rate=None, pan=None, fr=None):
    q = {'f': f, 't': round(t, 3), 'db': db}
    for k, v in (('len', len), ('in', fi), ('out', out), ('duck', duck), ('rate', rate), ('pan', pan), ('from', fr)):
        if v is not None: q[k] = v
    SM.append(q)
poke = lambda t, db=-6, r=1.0, p=0: s('flag_poke', t - .02, db, len=.3, out=.1, duck=.5, rate=r, pan=p, fr=.08); pop = lambda t, db=-9, r=1.0, p=0: s('pop_bright', t - .01, db, len=.17, out=.05, duck=.5, rate=r, pan=p, fr=.065)
s('kitchen', 0, -14, len=4.5, fi=.02, out=.1, duck=.6); s('carton_turn', TURN1 - .02, -6, duck=.5); s('swoosh', TURN1, -16, duck=.5, rate=1.1); poke(PIN, -8, 1.0, .1); s('sonar', PIN + .02, -16, len=1.0, out=.5, duck=.5, rate=1.3); s('carton_turn', TURN2 - .02, -6, duck=.5, rate=.95); s('stamp_slam', DNT - .07, -5, duck=.4)
s('tray_turn', 5.20, -4, len=3.9, fi=.15, out=.5, duck=.5, rate=1.0); s('tray_turn', 8.6, -7, len=1.8, fi=.3, out=.6, duck=.5, fr=1.7)
for i, t in enumerate(NO): s('tile_clack', t - .02, -12, duck=.5, rate=.9 + .05 * i, pan=(-.3, -.1, .1, .1, .2, .3)[i])
s('swoosh', w(1, 'never') - .32, -13, duck=.5); s('flaps_line', SIX - .03, -9, len=.4, out=.1, duck=.5); s('stamp_slam', ZERO - .05, -10, duck=.5, rate=.85)
s('crickets', 10.35, -19, len=5.6, fi=.6, out=.4, duck=.6); s('jet_by', 10.2, -8, len=1.3, fi=.3, out=.06, duck=.5, rate=1.15, fr=.45, pan=-.3); s('mid_air', COL - .11, 1, duck=.42); s('thin_wind', COL + .3, -14, len=3.9, fi=.4, out=.4, duck=.55); s('jet_by', COL + .25, -15, len=2.6, fi=.3, out=.5, duck=.55, rate=.8, fr=1.3)
s('latch', REL - .03, -8, duck=.5); s('bomb_whistle', REL + .05, -12, len=SEA - REL - .06, fi=.25, out=.03, duck=.5, fr=.10); s('milk_splash', SEA - .03, 0, duck=.42); s('plunge', SEA, -7, len=2.6, out=1.0, duck=.45, rate=.95); s('swoosh', 16.1, -17, duck=.5, rate=.8)
s('sonar', 16.45, -13, len=1.3, out=.3, duck=.5); s('flaps_line', TEN + .1, -15, len=1.1, out=.1, duck=.5, rate=1.1); s('stamp_slam', STAMP[0] - .06, -2, duck=.42)
s('tray_turn', 18.30, -6, len=.95, fi=.08, out=.25, duck=.5, fr=2.2, rate=1.15); s('prop_fly', 18.45, -8, len=E1 - 18.45 + .1, fi=.5, out=.12, duck=.55, rate=1.06); s('prop_fly', E1, -10, len=E2 - E1 + .1, fi=.08, out=.12, duck=.55, rate=.93, fr=2); s('prop_fly', E2, -12, len=4.1, fi=.1, out=.9, duck=.55, rate=.80, fr=1)
s('engine_die', E1 - .12, -5, duck=.45, pan=-.35); s('engine_die', E2 - .12, -5, duck=.45, rate=.92, pan=-.15); s('relay', E1 + .14, -12, duck=.5); s('relay', E2 + .14, -12, duck=.5, rate=.92)
for a, b, r in ((DUMP, SPL[0], 1.25), (DUMP + .40, SPL[1], 1.1)): s('latch', a - .03, -11, duck=.5); s('bomb_whistle', a + .1, -11, len=b - a - .12, fi=.2, out=.03, duck=.5, fr=.25, rate=r); s('milk_splash', b - .03, -2, duck=.45, rate=1.2 * r / 1.1); s('plunge', b, -12, len=1.6, out=.8, duck=.5, rate=1.15)
for i, t in enumerate(FLAG): poke(t, -12, 1 + .1 * i, (.1, -.4, 0)[i])
s('stamp_slam', STAMP[1] - .06, -3, duck=.42, pan=-.3); s('stamp_slam', STAMP[2] - .06, -2, duck=.42, pan=.3, rate=1.06); s('tray_turn', 25.40, -6, len=.95, fi=.08, out=.25, duck=.5, fr=2.2, rate=1.15)
s('waves', 25.7, -19, len=3.6, fi=.5, out=.7, duck=.6, fr=1.1); s('ship_horn', 25.72, -12, len=1.9, out=.5, duck=.5); s('deck_roll', ROLL + .05, -9, duck=.45, rate=.95); s('milk_plop', FALL - .22, -7, duck=.45, rate=.95); s('plunge', FALL, -7, len=2.0, out=.9, duck=.5, rate=1.05); s('deep', FALL + .15, -20, len=1.5, fi=.3, out=.6, duck=.5, fr=3)
s('page_flip', PENT - .16, -9, duck=.5); s('tape_out', N500 - .30, -7, len=1.3, out=.1, duck=.5); s('tape_snap', N80 - .31, -3, duck=.42); s('marker', IT - .06, -5, duck=.5, rate=1.2); s('stamp_slam', N80 - .04, -6, duck=.5, rate=1.1)
[s('milk_plop', FROM - .12 + .13 * j, -15 - j % 2 * 3, len=.35, out=.15, duck=.5, rate=1.2 + .13 * j, pan=.3 - .15 * j, fr=.17) for j in range(5)]; poke(JAP, -10, 1.1); s('stamp_slam', STAMP[3] - .06, -2, duck=.42); s('tray_turn', 34.10, -7, len=.9, fi=.08, out=.25, duck=.5, fr=2.2, rate=1.15)
s('glug', 34.95, -11, duck=.5, rate=.8); s('deep', 35.2, -12, len=5.6, fi=.6, out=.5, duck=.6, fr=1.0); s('hull_groan', 35.5, -10, len=5.2, fi=.5, out=.6, duck=.55); s('slot_thud', 40.38, -15, duck=.5, rate=.7); s('mud_suck', 40.42, -9, len=.8, out=.4, duck=.5, rate=.8); s('swoosh', 40.75, -13, duck=.5, rate=.8)
for t, p in zip(STAMP[4:], (-.25, .25)): s('stamp_slam', t - .06, -8, duck=.45, pan=p, rate=.92)
for i in range(6): s('tick', KSIX + .05 * i - .01, -12, len=.12, out=.04, duck=.5, rate=.9 + .05 * i, fr=.49)
s('tray_turn', 42.28, -6, len=1.0, fi=.08, out=.25, duck=.5, fr=2.2, rate=1.1); s('sand_wind', 43.0, -19, len=2.6, fi=.5, out=.6, duck=.6, fr=1.1); s('birds_rush', 43.15, -15, len=1.3, fi=.1, out=.5, duck=.55, fr=.35); poke(NORTH, -11, .8)
s('crickets', 45.0, -17, len=6.2, fi=.5, out=.35, duck=.6); s('jet_by', 45.1, -9, len=1.2, fi=.4, out=.05, duck=.5, fr=.6, rate=.85); s('mid_air', BRK - .05, -2, duck=.36, rate=.88); s('house_crash', BRK + .24, -11, len=1.2, out=.5, duck=.5, rate=1.1); s('thin_wind', BRK + .3, -14, len=2.6, fi=.4, out=.5, duck=.55, rate=1.1)
s('chute_open', PARA + .02, -3, duck=.45); s('rope_creak', 47.9, -13, duck=.5); s('sign_thud', TOUCH - .01, -7, duck=.5, rate=1.2)
s('switch_shake', SWI - .10, -4, len=EXPL - SWI + .08, out=.03, duck=.5); s('windup', EXPL - 1.1, -13, len=1.1, fi=.5, out=.03, duck=.5, fr=1.7); s('relay', EXPL, -2, duck=.4, rate=.85); s('latch', EXPL + .02, -7, duck=.4)
s('cake_cut', 51.42, -4, duck=.45, rate=.92); s('swoosh', 51.32, -11, duck=.5, rate=.8); s('deep', STILL - .1, -14, len=2.0, fi=.3, out=.5, duck=.55, fr=3.5); s('sizzle', STILL, -2, len=1.5, fi=.3, out=.4, duck=.5, rate=.7); s('swoosh', STILL - .18, -15, duck=.5)
s('sign_thud', DIG - .02, 2, duck=.4); s('stamp_slam', DIG - .07, -9, duck=.45, rate=.85); s('swoosh', 55.36, -5, duck=.45, rate=.7)
for i in range(5): pop(WHICH + .12 + .09 * i, -8, .85 + .1 * i, (.35, 0, -.35, -.3, 0)[i])
s('swoosh', 57.36, -11, duck=.5); s('tray_turn', 57.30, -8, len=.8, fi=.08, out=.2, duck=.5, fr=2.2, rate=1.2); s('milk_plop', 57.50, -8, duck=.5, rate=1.3); pop(LIKE + .10, -5, 1.0); s('key_press', FOL + .14, -8, duck=.4)
s('tray_turn', 58.78, -5, len=2.0, fi=.15, out=.35, duck=.5, fr=1.5)
SM = [x for x in SM if x['t'] >= 0]; miss = {x['f'] for x in SM if not os.path.exists(f"{R}/sfx/{x['f']}.mp3")}; assert not miss, miss
json.dump({'bpm': 145, 'gain': .5, 'end': END, 'loop': True, 'sections': [{'t': 0, 'style': 'rest', 'chords': ['F']}], 'accents': [], 'samples': SM, 'stems': [{'f': 'out/lost/music.wav', 'db': 1.5, 'duck': 1}], 'duck_fx': .3, 'limit': -3,
           'punch': [[round(COL, 2), 3.5], [round(SEA, 2), 3], [round(BRK, 2), 4], [round(DNT, 2), 2.5]]}, open(f'{D}/score.json', 'w'), indent=0)
print('samples', len(SM), 'notes', sum(map(len, M.P.values())))
