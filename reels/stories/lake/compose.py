"""Music and sound list of the reel "lake": writes out/lake/music.wav and stories/lake/score.json.
Everything is one tune, "Row, Row, Row Your Boat" (words printed 1852, this melody 1881), as a Cajun two-step: accordion, fiddle, triangle. In the hook it is in the minor.
Its line "merrily, merrily, merrily, merrily" has twelve notes, and the hole swallows twelve vessels, eleven barges and a tugboat: one note each. When the canal runs
backwards, so does the tune. Nine barges come back up on the first nine of the twelve notes; the last three never sound. The film ends in the middle of the verse and
begins with its first line, so it turns round like the water."""
import json, math, os, random, re, sys
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(D)); sys.path.insert(0, R)
from quiz_band import Band, KIT
KIT.update(tri=(-1, 1.05, .32, .12), tuba=(58, .95, 0, .12), bsn=(70, .85, -.2, .12), org=(19, .42, 0, .4), vib=(11, .80, .22, .28), vln=(40, .86, -.12, .3), tub=(14, .62, 0, .4), low=(48, .62, 0, .25), tbn=(57, .62, .1, .2), whis=(78, .42, .15, .3), men=(52, .72, 0, .38), brs=(-1, .85, -.1, .1), hrp=(46, .85, -.3, .3), ac=(21, .95, .18, .12), sub=(38, .55, 0, 0))
END = 60.9; TM = json.load(open(f'{D}/timing.json')); w = lambda l, pat, k=0: [x['s'] for x in TM['lines'][l]['words'] if re.match(pat, x['w'])][k]
REW, LOU, SCAN, ABOUT, FEET, STUCK, TIPS, TEN, HOLE, BUT, SO, HOUSE, ACRE = 3.72, w(1, 'Louis'), 6.87, w(1, 'About'), w(2, '1,200'), w(2, 'stuck'), w(3, 'tips'), w(3, '10'), w(4, 'hole'), w(4, 'But'), w(4, 'So'), w(5, 'house'), w(5, '65')
G0, TUG, FL, GET, EVERY, DOES, HOURS, GONE, CANAL, BACKW, NOW, SEA, D2, AGAIN, NINE, POPPED = 25.5, 27.72, w(6, '3') - .02, w(6, 'Get'), w(6, 'every'), w(6, 'does'), w(7, 'hours'), w(7, 'gone'), w(7, 'canal'), w(7, 'backw'), w(7, 'Now'), w(7, 'sea'), w(8, '2'), w(8, 'again'), w(8, '9'), w(8, 'popped')
WAS, MAP, OR, CRACK, PROVE, WHO, PLUG, LIKE, FOL = w(9, 'Was'), w(9, 'map'), w(9, 'Or'), w(9, 'cracking'), w(9, 'proved'), w(10, 'who'), w(10, 'plug'), w(10, 'Like'), w(10, 'follow')
GULP = [G0 + .17 * i for i in range(11)] + [TUG]; POP = [POPPED - .24 + .118 * j for j in range(9)]; T0 = .045
M = Band(f'{R}/out/lake', END, cuts=[(REW, REW + .05), (STUCK - .27, STUCK - .05), (GONE + .26, GONE + .75)]); n = M.n; rn = random.Random(5)

# ---------- the tune in beats of three: (start, length, step above the keynote)
q3 = 1 / 3
ROW = [(0, 1, 0), (1, 1, 0), (2, 2 * q3, 0), (2 + 2 * q3, q3, 2), (3, 1, 4), (4, 2 * q3, 4), (4 + 2 * q3, q3, 2), (5, 2 * q3, 4), (5 + 2 * q3, q3, 5), (6, 2, 7)]
MER = [(b + i * q3, q3, k) for b, k in ((8, 12), (9, 7), (10, 4), (11, 0)) for i in range(3)]; LIFE = [(12, 2 * q3, 7), (12 + 2 * q3, q3, 5), (13, 2 * q3, 4), (13 + 2 * q3, q3, 2), (14, 2, 0)]
moll = lambda k: {4: 3, 9: 8, 16: 15}.get(k, k)
class Clock:
    def __init__(self, t0, lens, b0=0): self.b0, self.t = b0, [t0]; [self.t.append(self.t[-1] + x) for x in lens]
    def __call__(self, b): b -= self.b0; i = min(max(int(b + 1e-9), 0), len(self.t) - 2); return self.t[i] + (b - i) * (self.t[i + 1] - self.t[i])
def tune(ck, notes, parts, key=72, mi=True, v=1.0, gate=.90, a=-1e9, till=1e9):
    for b, l, k in notes:
        t, e = ck(b), ck(b + l)
        if a <= t < till - .02:
            for p, o, vel in parts: n(p, t, (min(e, till) - t) * gate, key + (moll(k) if mi else k) + o, vel * v * (1.06 if abs(b - round(b)) < .01 else .92))
CM = {0: (36, (60, 63, 67)), 4: (32, (60, 63, 68)), 5: (41, (60, 65, 68)), 6: (43, (59, 62, 67)), 8: (36, (60, 63, 67)), 9: (35, (59, 62, 67)), 10: (32, (60, 63, 68)), 11: (41, (60, 65, 68)), 12: (43, (59, 65, 67)), 14: (36, (60, 63, 67))}
CJ = {0: (36, (60, 64, 67)), 4: (36, (60, 64, 67)), 5: (41, (60, 65, 69)), 6: (43, (59, 62, 67)), 8: (36, (60, 64, 67)), 9: (35, (59, 62, 67)), 10: (33, (60, 64, 69)), 11: (41, (60, 65, 69)), 12: (43, (59, 65, 67)), 14: (36, (60, 64, 67))}
harm = lambda b, mi: (CM if mi else CJ)[max(k for k in CM if k <= b % 16)]
def step(ck, b0, b1, mi=True, v=1.0, till=1e9, tri=1.0, chick='banjo', kick=True, a=-1e9):   # boom on the beat, the chord on the last third, the triangle never stops
    for b in range(b0, b1):
        t, u, e = ck(b), ck(b + 2 * q3), ck(b + 1); r, ch = harm(b, mi)
        if a <= t < till:
            n('bass', t, (u - t) * .9, r if b % 2 == 0 or b % 16 in (5, 9, 11) else (r + 7 if r < 37 else r - 5), 112 * v)
            if kick: n('drm', t, .1, 36 if b % 2 == 0 else 38, (110 if b % 2 == 0 else 78) * v)
        if a <= u < till: [n(chick, u, (e - u) * .8, k, 84 * v) for k in ch]; [n('mand', u, .1, k + 12, 54 * v) for k in ch[:2]]
        for j in range(3):
            x = ck(b + j * q3)
            if a <= x < till: n('tri', x, .08, 81 if j == 0 else 80, (74, 40, 62)[j] * v * tri)
def boom(t, root, ch, v=1.0, cym=49): [n('brass', t, .6, k, 100 * v) for k in ch]; [n('hit', t, .5, k, 86 * v) for k in (ch[0] - 12, ch[1], ch[2])]; n('timp', t, 1.3, root + (12 if root < 36 else 0), 120 * v); n('taiko', t, .9, 40, 112 * v); n('bass', t, .5, root, 118 * v); n('drm', t, 1.6, cym, 88 * v); n('drm', t, .3, 36, 116 * v)
LEAD = [('ac', 0, 100), ('vln', 0, 90), ('xyl', 12, 58)]

# ---------- 1. the hook: the first line in the minor, then the tape runs back
H = Clock(T0, [(REW - T0) / 8] * 9); boom(T0, 36, (63, 67, 72), .85); tune(H, ROW, LEAD, till=REW); step(H, 0, 8, till=REW); [n('trem', H(b), H(b + d) - H(b), k, 56) for b, d in ((0, 4), (4, 1), (5, 1), (6, 2)) for k in harm(b, True)[1]]; [n('low', H(b), H(b + 1) - H(b), k, 70) for b in range(8) for k in (harm(b, True)[0], harm(b, True)[0] + 12)]
back = [k for _, _, k in ROW][::-1] + [k for _, _, k in LIFE][::-1]
for j, k in enumerate(back): t = REW + .05 + .66 * (j / len(back)) ** .9; n('whis', t, .06, 84 + moll(k), 90); n('pizz', t, .06, 72 + moll(k), 84); n('cel', t, .06, 84 + moll(k), 78)
# ---------- 2. Louisiana: the same line in the sun
bt = (SCAN - LOU) / 6; A = Clock(LOU, [bt] * 8); tune(A, ROW, [('ac', 0, 104), ('vln', 0, 92), ('mandl', 0, 60)], mi=False, till=SCAN + .02); step(A, 0, 6, mi=False, v=.96, till=SCAN); n('drm', LOU, 1.2, 57, 50); [n('fid', A(b), bt * .9, k, 62) for b, k in ((0, 64), (1, 64), (2, 64), (3, 67), (4, 67), (5, 69))]
# ---------- 3. the scanner goes through: one chord that opens
for j, k in enumerate((48, 55, 60, 63, 67, 72, 75, 79)): n('trem', SCAN + .18 * j, ABOUT - SCAN - .18 * j - .1, k, 38 + 5 * j)
for j in range(14): n('hrp', SCAN + .10 * j, .7, 48 + [0, 3, 7, 10, 12, 15, 19, 22, 24, 27, 31, 34, 36, 39][j], 62 + 2 * j)
n('bass', SCAN, 1.6, 36, 84); n('glo', w(1, 'salt') + .02, 1.0, 91, 70); n('timp', w(1, 'mine'), 1.0, 36, 84)
# ---------- 4. the men in the mine: a work song, one pickaxe on every other beat
B4 = (FEET - ABOUT) / 4; W = Clock(ABOUT, [B4] * 5)
for b, l, k in ROW[:5]: [n('men', W(b), B4 * l * .94, 48 + moll(k) + o, v) for o, v in ((0, 104), (12, 74))]; n('bsn', W(b), B4 * l * .8, 48 + moll(k), 66)
for b in range(4): n('bass', W(b), .3, (36, 43)[b % 2], 92); n('taiko', W(b), .5, 40 if b % 2 == 0 else 45, 74 if b % 2 == 0 else 52)
# ---------- 5. the drill: a semitone for every hundred feet, twelve of them, one octave down; then nothing
d0, d1 = FEET - .10, STUCK - .28
for j in range(1, 13):
    f = min(1, (j * 100 / 1228)); t = d0 + (d1 - d0) * math.acos(1 - 2 * f) / math.pi; k = 84 - j; n('xyl', t, .1, k, 78 + 3 * j); n('pizz', t, .1, k - 12, 62 + 2 * j); n('mar', t, .1, k - 12, 70 + 2 * j); n('drm', t, .06, 76, 60 + 4 * j); n('bass', t, .1, 48 - j if j < 12 else 36, 90)
t = d0
while t < d1 - .05: n('trem', t, .22, 48, 44 + 26 * (t - d0) / (d1 - d0)); n('drm', t, .05, 42, 34); t += .1
[n('hit', STUCK - .04, .5, k, 96) for k in (36, 42, 54, 60)]; n('timp', STUCK - .04, 1.2, 42, 118); n('taiko', STUCK - .04, .8, 36, 112); n('tbn', STUCK - .02, .5, 42, 96); n('tbn', STUCK - .02, .5, 48, 90)
# ---------- 6. the rig goes over: everything slides down with it; ten feet of water: a tuba looks for the bottom
for j in range(13): t = TIPS - .08 + 1.12 * (j / 13) ** .72; [n('trem', t, .16, k - j, 58 + 3 * j) for k in (75, 72, 66)]; n('clar', t, .12, 87 - j, 66)
boom(16.06, 36, (60, 63, 66), .88, 57); n('timp', 16.10, .9, 36, 104)
for j in range(16): n('timp', 16.2 + j * .055, .06, 36, 84 - 4 * j)
for t, k in zip((TEN - .02, TEN + .28, TEN + .52, TEN + .82, TEN + 1.10), (43, 41, 39, 38, 36)): n('tuba', t, .2, k, 108); n('pizz', t, .14, k + 12, 84)
n('drm', TEN + 1.34, .1, 76, 60)
# ---------- 7. fourteen inches: drops, then the line begins again, slowly, and is pulled faster and faster into its twelve quick notes
for j, t in enumerate((HOLE, HOLE + .46, HOLE + .92, HOLE + 1.38)): n('vib', t, .5, (87, 84, 80, 79)[j], 78); n('pizz', t, .12, (63, 60, 56, 55)[j], 78); n('bass', t, .3, (36, 36, 32, 43)[j], 78)
ln = [.70 * (.51 / .70) ** (i / 7) for i in range(8)]; k0 = (G0 - (BUT + .06)) / sum(ln); C = Clock(BUT + .06, [x * k0 for x in ln])
tune(C, ROW, [('clar', 0, 92), ('pizz', 0, 84), ('vib', 0, 54)], v=.95); tune(C, ROW, [('ac', 0, 84), ('vln', 0, 74)], a=SO - .2); step(C, 0, 3, v=.62, kick=False, tri=.8); step(C, 3, 8, v=.86)
for i in range(3, 8): [n('trem', C(i), C(i + 1) - C(i), k, 34 + 9 * (i - 3)) for k in harm(i, True)[1]]
n('rev', G0 - 1.3, 1.3, 60, 78); [n('drm', G0 - .36 + j * .09, .06, 38, 40 + 12 * j) for j in range(4)]
# ---------- 8. twelve vessels, twelve notes; the house, the land
key12 = [k for _, _, k in MER]
for i, t in enumerate(GULP):
    k = 72 + moll(key12[i]); l = .15 if i < 11 else .7; v = 96 + i * 2
    for p, o, f in (('ac', 0, 1), ('vln', 0, .92), ('xyl', 12, .9), ('brass', -12, .66), ('glo', 12, .72)): n(p, t, l, k + o, v * f)
    n('drm', t, .08, 45 if i % 3 else 36, 92 if i % 3 else 114)
    if i % 3 == 0: r, ch = harm(8 + i // 3, True); n('bass', t, .46, r, 120); [n('brass', t, .3, c, 72) for c in ch]; n('timp', t, .5, r + (12 if r < 36 else 0), 104)
swirl = (0, 3, 7, 12, 15, 12, 7, 3); t = 24.4; j = 0
while t < 31.2: g = min(1, (t - 24.4) / 2.2) * (1 if t < 30.6 else (31.2 - t) / .6); r = 0 if t < 28.2 else -4 if t < 29.3 else 5 if t < 30.2 else 0; n('str', t, .1, 60 + r + swirl[j % 8], 46 * g + 20); n('mar', t, .09, 72 + r + swirl[(j + 4) % 8], 40 * g + 18); t += .085; j += 1
n('timp', TUG, .9, 36, 112)
for t, l, k in ((HOUSE - .02, .3, 7), (HOUSE + .30, .2, 5), (ACRE - .02, .4, 4), (w(5, 'acres') - .02, .4, 2), (w(5, 'land') + .02, 1.0, 0)): [n(p, t, l, 72 + moll(k) + o, v) for p, o, v in (('ac', 0, 96), ('vln', 0, 88), ('brass', -12, 80), ('tbn', -24, 84))]
for t, r, ch in ((HOUSE - .02, 32, (60, 63, 68)), (ACRE - .02, 41, (60, 65, 68)), (w(5, 'land') + .02, 36, (60, 63, 67))): boom(t, r, ch, .82, 57)
for j in range(20): n('timp', ACRE + .1 + j * .062, .06, 43, 50 + 2.6 * j)
# ---------- 9. down in the dark: a heart, three flashes, everybody runs
for k in (36, 43): n('low', 31.35, FL - 31.4, k, 78)
n('sub', 31.35, FL - 31.4, 36, 70); [n('trem', 31.8, FL - 31.85, k, 40) for k in (72, 73)]
t = 31.5
while t < FL - .2: n('taiko', t, .3, 36, 92); n('taiko', t + .17, .3, 36, 64); t += .78
for i, t in enumerate((FL, FL + .38, FL + .76)): [n('hit', t, .25, k, 92 + 6 * i) for k in (48, 54, 60, 63)]; [n('brass', t, .16, k, 92 + 6 * i) for k in (60, 66, 72)]; n('tub', t, .9, 78, 96 + 8 * i); n('timp', t, .4, 42, 112); n('drm', t, .2, 38, 92)
r8 = [0, 0, 3, 0, 7, 0, 3, 2]; t = GET - .06; j = 0
while t < DOES + .26: n('pizz', t, .1, 60 + r8[j % 8], 72); n('low', t, .1, 48 + r8[j % 8], 92); n('mar', t, .1, 72 + r8[j % 8], 70); n('drm', t, .05, 42, 60 if j % 2 == 0 else 40); (j % 4 == 0) and (n('taiko', t, .2, 40, 96), n('bass', t, .2, 36 if j % 8 < 4 else 39, 110)); (j % 4 == 2) and n('drm', t, .1, 38, 70); t += .1175; j += 1
for i, t in enumerate((35.35, 35.80, 36.25)): n('glo', t, .8, (84, 88, 91)[i], 104); n('tri', t, .5, 81, 90)
UP = 36.36; [n(p, UP, l, k, v) for p, l, ks, v in (('org', .42, (48, 55, 60, 64, 67, 72), 88), ('men', .42, (60, 64, 67, 72), 92), ('brass', .30, (60, 64, 67, 72), 82), ('str', .40, (60, 64, 67, 76), 78)) for k in ks]; n('timp', UP, .5, 36, 104); n('drm', UP, .8, 49, 66); n('bass', UP, .4, 36, 104)
# ---------- 10. three hours: the scale runs out like a bath, and then there is no lake
sc = [84, 83, 79, 77, 76, 74, 72, 71, 67, 65, 64, 62, 60, 59, 55, 53, 52, 50, 48, 47, 43, 41, 40, 38, 36]
for j, k in enumerate(sc): t = 37.08 + (GONE + .02 - 37.08) * (j / len(sc)) ** 1.18; n('hrp', t, .5, k, 92 - j); n('str', t, .16, k, 66); (j % 2 == 0) and n('vib', t, .3, k + 12 if k < 72 else k, 60)
for i, t in enumerate((37.55, 38.0, 38.42)): n('tub', t, .8, 72, 74); n('glo', t, .5, 96, 60)
n('tuba', GONE, .24, 36, 112); n('drm', GONE, .2, 36, 100)
# ---------- 11. the canal: the line runs out, stops, and comes back backwards
f0, tu = 39.38, BACKW - .30; fw = [(0, 0), (.24, 0), (.48, 0), (.64, 2), (.72, 4)]
for a, k in fw: [n(p, f0 + a, .15, 72 + k + o, v) for p, o, v in (('ac', 0, 92), ('pizz', 0, 84), ('flute', 12, 60))]
rev = [7, 5, 4, 2, 4, 4, 2, 0, 0, 0, 0]
for j, k in enumerate(rev): t = tu + .06 + j * .098; [n(p, t, .11, 72 + k + o, v) for p, o, v in (('ac', 0, 100), ('vln', 0, 84), ('whis', 12, 84), ('pizz', 0, 84))]; n('tri', t, .06, 80, 60)
for j in range(4): n('bass', tu + .06 + j * .294, .2, (43, 41, 38, 36)[j], 100); n('drm', tu + .06 + j * .294, .1, 36 if j % 2 == 0 else 38, 88)
# ---------- 12. the sea comes in
S = NOW - .04; boom(S, 32, (60, 63, 68), .80); n('rev', S - .9, .9, 60, 88)
for t, l, r, ch in ((S, SEA - S, 32, (56, 60, 63, 68)), (SEA, .52, 41, (56, 60, 65, 68)), (w(7, 'falling'), .52, 43, (55, 59, 65, 67)), (w(7, 'in') + .02, .95, 36, (55, 60, 63, 67))):
    [n('trem', t, l, k + 12, 76) for k in ch]; [n('brass', t, l * .95, k, 76) for k in ch]; n('tbn', t, l, r + 12, 88); n('low', t, l, r, 92); n('timp', t, .8, r + (12 if r < 36 else 0), 108); n('taiko', t, .6, 40, 92)
for j in range(12): n('hrp', SEA + j * .075, .6, 96 - [0, 1, 5, 8, 12, 13, 17, 20, 24, 25, 29, 32][j], 74)
# ---------- 13. two days later: the same line as a waltz, and the water climbs back
bw = (AGAIN - D2) / 5.2; Z = Clock(D2 + .02, [bw] * 9); tune(Z, ROW, [('ac', 0, 84), ('vib', 12, 62), ('mandl', 0, 74)], mi=False, till=NINE - .3)
for b in range(7):
    r, ch = harm(b, False); n('bass', Z(b), bw * .5, r, 84); [n('gtr', Z(b + q), bw * .3, k, 60) for q in (q3, 2 * q3) for k in ch]; [n('str', Z(b), bw, k, 34 + 6 * b) for k in ch]
for j in range(16): n('hrp', D2 + .5 + j * .118, .6, 48 + [0, 4, 7, 12, 16, 19, 24, 28, 31, 36, 40, 43, 48, 52, 55, 60][j] * .9 // 1, 50 + 2 * j)
n('glo', AGAIN, .9, 96, 84); n('glo', AGAIN, .9, 91, 70); n('drm', AGAIN, 1.2, 57, 46)
# ---------- 14. nine barges: nine of the twelve notes; three are missing
for q in range(4): n('drm', NINE + q * .24, .06, 37, 46 + 10 * q); n('bass', NINE + q * .24, .1, 43, 70 + 8 * q)
for j, t in enumerate(POP):
    k = 72 + key12[j]
    for p, o, v in (('xyl', 12, 104), ('mar', 0, 108), ('pizz', 0, 100), ('ac', 0, 88), ('glo', 12, 78)): n(p, t, .11, k + o, v)
    if j % 3 == 0: r, ch = harm(8 + j // 3, False); n('bass', t, .3, r, 112); [n('banjo', t, .16, c, 84) for c in ch]; n('drm', t, .1, 36, 100)
n('tuba', POP[-1] + .42, .16, 36, 92)
# ---------- 15. three theories: a detective walks, one key higher for each
wk = [36, 39, 43, 46, 41, 44, 43, 38, 37, 41, 44, 47, 42, 46, 44, 43]; t = WAS - .10; dt = .3; j = 0
while t < PROVE - .30: n('bass', t, .26, wk[j % 16] + (1 if t > MAP - .4 else 0) + (1 if t > OR - .1 else 0), 98); n('brs', t, .1, 51, 56); (j % 2 == 1) and (n('brs', t, .1, 44, 64), n('brs', t, .08, 37, 50)); n('brs', t + .2, .05, 51, 34); t += dt; j += 1
for t, r in ((WAS + .1, 0), (MAP - .3, 1), (OR + .1, 2)): [n('vib', t, 1.1, 60 + r + k, 84) for k in (3, 7, 10, 14)]; n('clar', t + .3, .22, 75 + r, 74); n('clar', t + .52, .5, 74 + r, 70)
for j, t in enumerate((CRACK - .1, CRACK + .22, CRACK + .5, CRACK + .74)): n('trem', t, .3, 74 + j, 60 + 8 * j); n('trem', t, .3, 68 + j, 60 + 8 * j)
P = PROVE - .06; [n('hit', P, .5, k, 98) for k in (36, 48, 55, 63)]; [n('brass', P, .34, k, 96) for k in (60, 63, 66, 71)]; n('timp', P, 1.2, 36, 120); n('taiko', P, .8, 38, 116); n('drm', P, 1.2, 57, 70); [n('vib', P + .28, 1.0, k, 58) for k in (74, 78, 81)]
# ---------- 16. who? the verse goes on where the hook will take it up: merrily, merrily, life is but a dream
E0 = END - 8 * (REW - T0) / 8 + T0; e = (END + T0 - E0) / 8; Q = Clock(E0, [e] * 9, 8); u = Clock(E0 - 4 * e, [e] * 5, 4)
for b in range(5, 8): r, ch = harm(b, True); n('bass', u(b), .3, r, 88); [n('pizz', u(b + 2 * q3), .1, k, 66) for k in ch]; [n('tri', u(b + i * q3), .06, 80 if i else 81, 40 + 4 * b) for i in range(3)]
[n('drm', E0 - .46 + j * .115, .06, 38, 50 + 12 * j) for j in range(4)]
tune(Q, MER + LIFE, LEAD, till=END - .02); step(Q, 8, 16, till=END - .02); [n('trem', Q(b), Q(b + d) - Q(b), k, 40 + 4 * (b - 8)) for b, d in ((8, 1), (9, 1), (10, 1), (11, 1), (12, 2), (14, 2)) for k in harm(b, True)[1]]
t = Q(13); j = 0
while t < END - .05: n('str', t, .09, 60 + swirl[j % 8], 40 + 3 * j); n('mar', t, .09, 72 + swirl[(j + 4) % 8], 34 + 3 * j); t += .085; j += 1
n('rev', END - 1.25, 1.22, 60, 92)
M.save(f'{R}/out/lake/music.wav', TM['lines'], swells=[(REW + .8, LOU + .3, 1.1), (GULP[0], GULP[-1] + .6, 1.12), (FL - .05, FL + 1.0, 1.15), (UP, UP + .8, 1.15), (POP[0], POP[-1] + .4, 1.12)],
       sections=[(0, 3.7, 'hook'), (3.75, 4.2, 'rewind'), (4.24, 6.8, 'louisiana'), (6.9, 8.8, 'scan'), (9, 10.8, 'men'), (10.9, 13.1, 'drill'), (13.3, 14.2, 'stuck'), (14.9, 16.0, 'tips'), (16.1, 17.2, 'crash'), (17.6, 19, 'tuba'), (19.2, 20.8, 'drops'), (21, 25.4, 'pull'), (25.5, 27.9, 'twelve'), (28.2, 31, 'land'), (31.5, 33.3, 'dark'), (33.4, 34.4, 'flash'), (34.5, 36.2, 'run'), (36.36, 37, 'saved'), (37.1, 38.6, 'empty'), (39.3, 41.2, 'canal'), (41.5, 43.2, 'sea'), (43.8, 46.2, 'waltz'), (47.7, 48.8, 'nine'), (49.2, 54.6, 'detective'), (54.7, 55.6, 'stamp'), (57.3, 60.9, 'end')])

# ================= the sounds
SM = []; s = lambda f, t, db, **o: SM.append(dict(f=f, t=round(t, 3), db=db, **{'in' if k == 'fi' else 'from' if k == 'fr' else k: v for k, v in o.items()}))
s('whirlpool', T0, -15, len=REW - T0 + .02, out=.06, duck=.5, fr=1.5, rate=1.05); s('cave_fall', T0, -20, len=REW - T0 + .02, out=.06, duck=.5, fr=1.2); s('page_flip', T0, -12, duck=.5); s('stamp_slam', w(0, 'pulled') + .02, -17, duck=.5)
for i in range(8): s('glug', T0 + (25.5 + .17 * i - 24.6) * 1.745 - .12, -17, len=.4, out=.15, duck=.5, rate=1.25 - .05 * i, pan=.1 if i % 2 else -.1)
s('rewind', REW - .02, -7, len=.80, out=.05, duck=.4, fr=.22); s('swoosh', REW + .12, -13, duck=.5, rate=1.1, pan=-.3)
s('page_flip', LOU - .08, -12, duck=.5); s('bayou', 4.5, -2, len=2.5, fi=.4, out=.5, duck=.7); s('pop', LOU + .32, -14, duck=.5); s('swoosh', 5.62, -13, duck=.5, rate=.92); s('pop', w(1, 'rig') - .48, -13, duck=.5, rate=1.1)
s('scan_sweep', SCAN - .1, -9, len=1.6, out=.2, duck=.5); s('blade', SCAN - .05, -19, duck=.5, pan=.3); s('pop', w(1, 'mine') - .02, -13, duck=.5); s('page_flip', ABOUT - .1, -13, duck=.5); s('chips_pour', w(1, '50'), -19, len=.95, out=.2, duck=.5, rate=1.3)
[s('pick_cave', W(b), -8, duck=.5, rate=(1, 1.12)[i % 2], pan=(-.35, .3)[i % 2]) for i, b in enumerate((1, 3))]
s('page_flip', FEET - .16, -14, duck=.5); s('drill_bore', d0, -12, len=d1 - d0 + .1, fi=.12, out=.06, duck=.5, rate=1.04); s('drill_jam', d1 - .02, -8, len=.62, out=.1, duck=.4, fr=.62); s('lever', d1 + .02, -8, duck=.4); s('stamp_slam', STUCK - .05, -8, duck=.45); s('rope_creak', 13.62, -15, len=.9, out=.3, duck=.5, rate=.7)
s('rig_groan', TIPS - .55, -9, len=1.75, out=.2, duck=.5); s('rig_fall', 15.98, -8, len=2.0, out=.5, duck=.45); s('glug', 17.10, -13, len=.9, out=.3, duck=.5, rate=.75); s('pop', TEN, -12, duck=.5); s('drain_away', 17.6, -21, len=3.4, fi=.6, out=1.0, duck=.5, rate=.8)
s('page_flip', HOLE - .1, -13, duck=.5); s('marker', w(4, 'inches') + .2, -14, duck=.5); s('pop', w(4, '14') - .06, -13, duck=.5); s('fizz' if os.path.exists(f'{R}/sfx/fizz.mp3') else 'sand_wind', w(4, 'dissolves') - .1, -23, len=1.5, fi=.2, out=.5, duck=.5, rate=1.3); s('pop', SO - .05, -12, duck=.5, rate=.85); s('cave_fall', 21.8, -20, len=9.6, fi=1.6, out=.4, duck=.5, rate=.98)
s('whirlpool', 23.6, -14.5, len=7.8, fi=.3, out=.5, duck=.5); s('page_flip', w(5, 'swallows') - .2, -13, duck=.5)
for i, t in enumerate(GULP[:11]): s('glug', t - .06, -10, len=.42, out=.15, duck=.5, rate=1.45 - .05 * i, pan=.25 if i % 2 else -.25)
s('ship_horn', TUG - .46, -12, len=.46, out=.02, duck=.5, rate=1.5, fr=.25); s('gasp' if False else 'glug', TUG - .02, -6, len=.8, out=.3, duck=.45, rate=.72); s('house_crash', HOUSE + .02, -9, len=1.4, out=.4, duck=.5, pan=-.25); s('earth_slide', ACRE - .16, -8, len=1.9, out=.6, duck=.5, pan=-.2); s('deep', ACRE + .1, -14, len=1.8, out=.6, duck=.5)
s('whoosh', 31.2, -14, duck=.5, rate=.7); s('cave_fall', 31.5, -18, len=5.3, fi=.4, out=.6, duck=.5); s('relay', 31.5, -13, duck=.5, rate=.7)
for i in range(3): s('lamp_flash', FL + .38 * i - .02, 3, duck=.4, rate=1 + .04 * i); s('buzzer', FL + .38 * i, -21, len=.2, out=.05, duck=.4, rate=1.3)
s('boots_run', GET - .1, -10, len=2.0, fi=.05, out=.4, duck=.5); s('bell', GET + .02, -16, len=.9, out=.4, duck=.5)
for i, t in enumerate((34.5, 34.95, 35.4)): s('lift_up', t, -13, len=1.0, out=.3, duck=.5, rate=1.25 + .06 * i, pan=-.4); s('latch', t + .85, -13, duck=.5, pan=-.4, rate=1 + .1 * i)
s('page_flip', GET - .15, -13, duck=.5); s('joy_far', UP - .10, -13, len=.9, fi=.03, out=.5, duck=.5)
s('swoosh', 36.42, -14, duck=.5, rate=.85); s('clockwork', 37.1, -17, len=1.4, out=.1, duck=.5, rate=1.4); s('drain_away', 37.0, -10, len=1.8, fi=.5, out=.15, duck=.5, rate=1.1); s('mud_suck', GONE + .30 - 1.72, -9, duck=.5); s('crickets', GONE + .42, -17, len=1.1, fi=.1, out=.4, duck=.6)
s('pop', 39.45, -13, duck=.5); s('drain_away', 39.4, -17, len=2.2, fi=.2, out=.3, duck=.5); s('rewind', BACKW - .34, -13, len=.42, out=.1, duck=.45, fr=.3); s('swoosh', BACKW - .30, -11, duck=.5, rate=1.15, pan=-.4)
s('wave_in', NOW - .5, -12, len=2.6, out=.8, duck=.5); s('cave_fall', SEA - .4, -10, len=2.7, fi=.5, out=.7, duck=.5); s('whoosh', S - .3, -13, duck=.5, rate=.85)
s('swoosh', 43.75, -13, duck=.5, rate=.9); s('wave_in', 44.1, -16, len=2.0, fi=.4, out=.6, duck=.5, rate=.9); s('bayou', 45.2, 0, len=2.4, fi=.5, out=.4, duck=.7); s('pop', AGAIN - .36, -13, duck=.5); s('page_flip', NINE - .25, -13, duck=.5)
for j, t in enumerate(POP): s('barge_up', t - .05, -9, len=.42, out=.15, duck=.5, rate=1.35 - .05 * j, pan=(-.4, .3, -.1, .4, 0, -.3, .2, -.2, .35)[j])
s('rewind', 48.86, -11, len=.62, out=.08, duck=.45, fr=.2); [s('page_flip', t, -11, duck=.5, rate=r) for t, r in ((WAS + .08, 1), (MAP - .32, 1.08), (OR + .08, 1.16))]; s('page_flip', 49.4, -14, duck=.5, rate=.8); s('marker', 49.8, -11, duck=.5); s('marker', MAP + .06, -10, duck=.5, rate=.92)
s('scan_sweep', 51.95, -12, len=1.05, out=.2, duck=.5, rate=1.4); s('rock_crack', CRACK - .12, -5, duck=.5); s('rock_crack', CRACK + .42, -6, duck=.5, rate=.85, pan=-.3); s('rock_crack', CRACK + .9, -8, duck=.5, rate=1.15, pan=.3); s('stamp_slam', P - .01, -6, duck=.45)
s('swoosh', WHO - .3, -14, duck=.5); [s('pop', WHO + .02 + .16 * i, -14, duck=.5, rate=.9 + .1 * i) for i in range(3)]; s('pop', LIKE + .1, -9, duck=.4, rate=1.1); s('key_press', FOL + .15, -9, duck=.4)
s('rig_groan', 58.5, -17, len=.8, out=.2, duck=.5, fr=.5, rate=1.3); s('glug', 59.25, -12, len=.6, out=.2, duck=.5, rate=.8); s('whirlpool', END - 1.85, -15, len=1.85, fi=.7, out=.02, duck=.5, fr=1.4, rate=1.05); s('cave_fall', END - 1.6, -20, len=1.6, fi=.6, out=.02, duck=.5, fr=.8); s('earth_slide', 59.0, -14, len=1.4, out=.4, duck=.5, rate=1.2); s('page_flip', END - .95, -13, duck=.5)
SM = [x for x in SM if x['t'] >= 0]; miss = {x['f'] for x in SM if not os.path.exists(f"{R}/sfx/{x['f']}.mp3")}; assert not miss, miss
json.dump({'bpm': 130, 'gain': .5, 'end': END, 'loop': True, 'sections': [{'t': 0, 'style': 'rest', 'chords': ['Cm']}], 'accents': [], 'samples': SM, 'stems': [{'f': 'out/lake/music.wav', 'db': 1.5, 'duck': 1}], 'duck_fx': .3, 'limit': -3,
           'punch': [[round(STUCK - .04, 2), 3], [16.06, 2.5], [round(TUG, 2), 2.5], [round(FL, 2), 2.5], [round(FL + .38, 2), 2.5], [round(FL + .76, 2), 3], [36.36, 2.5], [round(S, 2), 2.5], [round(P, 2), 3]]}, open(f'{D}/score.json', 'w'), indent=0)
print('samples', len(SM), 'notes', sum(map(len, M.P.values())))
