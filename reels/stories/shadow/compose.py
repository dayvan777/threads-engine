"""Music and sound list of the reel "shadow": writes out/shadow/music.wav and stories/shadow/score.json.
One scale carries the whole flight, D Hijaz (D Eb F# G A Bb C): the scale of flamenco and of Arabic music alike, so the same notes land in Spain and in Egypt.
In the light its third is F#, in the shadow F natural. Between the two landings, 3.72 s apart, lies exactly one round of twelve claps (buleria). Where the shadow
slows down the tune slows down with it, 11 beats from 0.42 to 0.87 s; under the black Sun there is only a drone, a flute and three stars; at the end the tune
gathers speed again and runs into its own beginning."""
import json, math, os, random, re, sys
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(D)); sys.path.insert(0, R)
from quiz_band import Band, KIT
KIT.update(oud=(24, 1.02, -.12, .14), sham=(106, .55, -.05, .12), qan=(15, 1.0, .34, .2), ney=(73, .62, .22, .34), pan=(75, .50, .1, .4), vib=(11, .74, .2, .3), tub=(14, .60, 0, .35), darb=(-1, 1.05, -.18, .10), palm=(-1, .92, .28, .14), riq=(-1, 1.0, .3, .12),
           day=(24, .95, -.85, .12), nig=(8, 1.0, .85, .3), low=(48, .62, 0, .22), sit=(104, .30, .3, .2))
END = 55.6; TM = json.load(open(f'{D}/timing.json')); w = lambda l, pat, k=0: [x['s'] for x in TM['lines'][l]['words'] if re.match(pat, x['w'])][k]
M = Band(f'{R}/out/shadow', END, cuts=[(24.80, 25.0), (34.93, 35.2)]); n = M.n; rn = random.Random(4)
HALL, CHART, HIT, MAP, BOARD = 34.93, 39.52, w(8, '2114'), 42.5, 46.86

class Clock:   # beats of any length: at(b) is the moment of beat b
    def __init__(self, t0, lens): self.t = [t0]; [self.t.append(self.t[-1] + x) for x in lens]
    def __call__(self, b): i = min(max(int(b), 0), len(self.t) - 2); return self.t[i] + (b - i) * (self.t[i + 1] - self.t[i])
def tune(ck, b0, notes, parts, v=1.0, gate=.92):   # notes: (length in sixteenths, key or None); parts: (name, transposition, velocity)
    b = b0
    for q, k in notes:
        a, e = ck(b), ck(b + q / 4)
        if k is not None:
            for p, tr, vel in parts: n(p, a, (e - a) * gate, k + tr, vel * v * (1.06 if abs(b - round(b)) < .01 else .94))
        b += q / 4
def maqsum(ck, b0, bars, v=1.0, fill=True):   # dum tek . tek dum . tek .  with the small strokes of the fingers in between
    for bar in range(bars):
        b = b0 + 4 * bar
        for e, s in enumerate('DT.TD.T.'):
            t = ck(b + e / 2)
            if s == 'D': n('darb', t, .2, 64, 118 * v); n('drm', t, .12, 36, 92 * v); n('taiko', t, .2, 43, 46 * v)
            elif s == 'T': n('darb', t, .1, 60, 104 * v); n('drm', t, .05, 37, 54 * v)
            else: n('darb', t, .08, 62, 60 * v)
            n('riq', t, .06, 54, (66 if e % 2 else 44) * v)
            if fill: n('darb', ck(b + e / 2 + .25), .05, 61, (52 if e in (2, 5, 7) else 34) * v); n('riq', ck(b + e / 2 + .25), .04, 42, 34 * v)
def sung(notes, x):   # the note of the tune that sounds x beats after its beginning
    b = 0
    for q, k in notes:
        if b <= x + 1e-6 < b + q / 4: return k
        b += q / 4
def chop(ck, b, ch, v=1.0, k=None):   # the chord on the second half of the beat, without what would rub against the tune
    for c in ch:
        if k is None or (k - c) % 12 not in (1, 11): n('gtr', ck(b + .5), .13, c, 82 * v)
# ---------- the tune, four bars, sixteenths
T1 = [(2, 74), (1, 75), (1, 74), (2, 72), (1, 70), (1, 69), (2, 70), (1, 69), (1, 67), (4, 69)]; T2 = [(2, 67), (1, 69), (1, 67), (2, 66), (1, 67), (1, 66), (2, 63), (1, 66), (1, 63), (4, 62)]
T3 = [(2, 69), (2, 74), (2, 78), (1, 79), (1, 78), (2, 75), (1, 74), (1, 72), (4, 74)]; T4 = [(2, 72), (1, 74), (1, 72), (2, 70), (1, 72), (1, 70), (2, 69), (1, 70), (1, 69), (1, 66), (1, 67), (1, 69), (1, 72)]
Dj, D7, Gm, Ebm, Cm, Eb = (62, 66, 69), (60, 66, 69), (62, 67, 70), (63, 66, 70), (60, 63, 67), (63, 67, 70)
B1 = [(38, Dj), (36, D7), (43, Gm), (38, Dj)]; B2 = [(43, Gm), (38, Dj), (39, Ebm), (38, Dj)]; B3 = [(38, Dj), (42, Dj), (36, Cm), (38, Dj)]; B4 = [(36, Cm), (43, Gm), (45, Dj), (42, D7)]
def bars(ck, b0, rows, v=1.0, over=()):
    for i, (r, ch) in enumerate(rows): b = b0 + i; n('bass', ck(b), (ck(b + .45) - ck(b)), r, 112 * v); n('bass', ck(b + .75), (ck(b + .95) - ck(b + .75)), r + (12 if r < 40 else 0), 70 * v); chop(ck, b, ch, v, sung(over, i + .5))
LEAD = [('oud', 0, 122), ('sham', 0, 96), ('qan', 12, 74)]; FULL = LEAD + [('str', 0, 86), ('ney', 12, 76)]
T0 = .045   # the first 43 ms of the file are the run-in of the AAC encoder
# ---------- 1. one in the afternoon: a bar of the tune, a beat of drums, and at 2.62 the night: F# turns into F
A = Clock(0, [.5233] * 11); n('bass', T0, .4, 38, 118); [n('hit', T0, .4, k, 84) for k in (50, 57, 62)]; n('timp', T0, .7, 38, 108); n('drm', T0, 1.0, 49, 62)
tune(A, 0, T1, LEAD + [('str', 0, 70)]); maqsum(A, 0, 1); bars(A, 0, B1, 1, T1)
for q in range(4): n('darb', A(4 + q / 4), .08, (60, 61, 60, 64)[q], 84 + 10 * q); n('drm', A(4 + q / 4), .06, (38, 38, 41, 41)[q], 58 + 14 * q)
n('rev', A(5) - 1.3, 1.3, 60, 100); NI = A(5)
n('timp', NI, 1.6, 38, 124); n('taiko', NI, 1.0, 38, 122); n('drm', NI, 1.6, 57, 66); n('drm', NI, .3, 36, 120); [n('brass', NI, .9, k, 86) for k in (38, 45, 50)]; [n('hit', NI, .5, k, 74) for k in (38, 50, 53)]
for a, e, r, ch in ((5, 7, 38, (50, 57, 62, 65, 69)), (7, 9, 34, (50, 58, 62, 65, 70)), (9, 11, 31, (50, 55, 62, 67, 70))):
    t, d = A(a), A(e) - A(a); [n('trem', t, d * 1.02, k, 62) for k in ch[1:]]; [n('low', t, d * 1.02, k, 70) for k in (r + 12, ch[0])]
    for b in range(a, e): n('bass', A(b), .30, r if r > 33 else r + 12, 104); n('taiko', A(b), .3, 40, 76); n('taiko', A(b) + .17, .2, 40, 46)
for j in range(24): t = NI + .10 + j * .125; n('cel' if j % 2 else 'glo', t, .5, rn.choice((74, 77, 81, 86, 89, 93) if t < A(7) - .3 else (74, 77, 82, 86, 89) if t < A(9) - .3 else (74, 79, 82, 86, 91)), 46 + rn.randrange(16))   # the lamps of the towns
# ---------- 2. up to the Moon, and the strip with its lamps
FL = A(11)
for j, k in enumerate((50, 51, 54, 55, 57, 58, 60, 62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79, 81, 82)): t = FL + (7.48 - FL) * (j / 20) ** .85; n('harp', t, .10, k, 74 + 2 * j); n('pizz', t, .08, k, 60 + 2 * j)
[n('trem', FL, 7.48 - FL, k, 70) for k in (58, 62, 67)]; n('rev', 7.48 - 1.35, 1.35, 60, 118); [n('timp', 7.48 - .52 + q * .087, .1, 41, 50 + 11 * q) for q in range(6)]
S = Clock(7.48, [.5218] * 11); [n('brass', 7.48, 1.0, k, 104) for k in (46, 53, 58, 65, 70)]; [n('hit', 7.48, .6, k, 92) for k in (46, 58, 62)]; n('timp', 7.48, 1.8, 46, 122); n('taiko', 7.48, 1.0, 41, 118); n('drm', 7.48, 2.0, 49, 84); n('bass', 7.48, 1.2, 34, 120)
for a, e, r, ch, ar in ((0, 4, 34, (58, 62, 65, 70), (58, 62, 65, 70, 74, 70, 65, 62)), (4, 6.5, 39, (58, 63, 67, 70), (63, 67, 70, 75, 79)), (6.5, 11, 38, (57, 62, 66, 72), (62, 66, 69, 72, 74, 78, 81, 84, 78))):
    t, d = S(a), S(e) - S(a); [n('choir', t, d, k, 78) for k in ch]; [n('low', t, d, k, 64) for k in (r + 12, r + 19)]
    for j, k in enumerate(ar): x = min(.55, t + d - S(a + j / 2)); n('harp', S(a + j / 2), x, k, 84); n('qan', S(a + j / 2), min(.3, x), k + 12, 56)
    for b in [x for x in [*range(11), 6.5] if a <= x < e and not (x == 7)]: n('bass', S(b), .24, r, 92)
    for b in range(math.ceil(a), math.ceil(e)): n('riq', S(b + .5), .06, 54, 44); n('drm', S(b), .1, 36, 62)
for j, (h, k) in enumerate(((1.5, 70), (2, 74), (2.5, 77), (3, 82))): n('vib', S(h), S(4) - S(h) - .02, k, 112); n('tub', S(h), S(4) - S(h) - .02, k, 54)   # the chime of the station
lamp = lambda m: 10.5 + 1.5 * math.acos(1 - 2 * (m + 60) / 275) / math.pi; LM = [lamp(m) for m in range(0, 180, 10)]; SC = (62, 66, 69, 72, 74, 78, 81, 84, 86, 90)
for j, t in enumerate(LM): k = SC[min(9, j * 10 // len(LM))]; n('glo', t, .5, k + 12, 82); n('xyl', t, .15, k, 84); n('pizz', t, .1, k, 70)
[n('trem', S(6.5), S(11) - S(6.5), k, 58 + 6 * i) for i, k in enumerate((66, 69, 72))]; n('rev', S(11) - 1.3, 1.3, 60, 88)
# ---------- 3. the straits: one buleria from landing to landing; palmas, heels, guitar
C = .31; P0 = 14.46
def strum(t, ch, v=100, up=False, gap=.011, d=.25):
    for j, k in enumerate(reversed(ch) if up else ch): n('oud', t + j * gap, d - j * gap, k, v * .70); n('gtr', t + j * gap + .004, d - .02 - j * gap, k, v * .80)
GmG, FG, EbG, DG, CmG = (43, 50, 55, 58, 62, 67), (41, 48, 53, 57, 60, 65), (46, 51, 58, 63, 67), (45, 50, 57, 62, 66, 74), (48, 51, 55, 60, 67)
for j, (ch, r) in enumerate(((GmG, 43), (FG, 41), (EbG, 39), (EbG, 39))): t = P0 - (4 - j) * C; strum(t, ch, 104, d=.14); strum(t + C / 2, ch[1:], 74, True, d=.14); n('bass', t, .24, r, 108); n('palm', t, .06, 39, 96); n('palm', t + C / 2, .06, 39, 56); n('drm', t, .1, 36, 96)
def round12(t0, cnt, rows):
    for c in range(cnt):
        t = t0 + c * C; acc = c in (0, 3, 6, 8, 10); ch, r = [(h, q) for a, h, q in rows if a <= c][-1]
        n('palm', t, .06, 39, 112 if acc else 60); n('palm', t + C / 2, .05, 39, 48); n('darb', t + C / 2, .05, 85, 46)
        if acc: strum(t, ch, 108); n('drm', t, .1, 36, 104); n('taiko', t, .2, 45, 56); n('bass', t, .26, r, 112)
        else: strum(t, ch[2:], 62, c % 2 == 1)
    return t0 + cnt * C
for t in (P0, P0 + 12 * C): [n('hit', t, .4, k, 96) for k in (50, 57, 62, 66)]; n('timp', t, .8, 38, 120); n('drm', t, 1.2, 49, 78); n('taiko', t, .6, 40, 112); [n('brass', t, .28, k, 78) for k in (50, 57, 62, 66)]
round12(P0, 12, [(0, DG, 38), (3, EbG, 39), (8, CmG, 36), (10, DG, 38)]); round12(P0 + 12 * C, 5, [(0, DG, 38), (3, EbG, 39)])
FA = Clock(P0, [C * 2] * 9); GP = [('oud', 0, 120), ('sham', 0, 84), ('mand', 0, 56)]
tune(FA, 0, [(2, 74), (1, 75), (1, 74), (1, 72), (1, 70), (2, 70), (1, 72), (1, 70), (1, 69), (1, 67), (2, 67), (1, 69), (1, 67), (1, 63), (1, 67), (2, 63), (2, 62), (.5, 62), (.5, 66), (.5, 69), (.5, 72)], GP, .92)
tune(FA, 6, [(2, 74), (1, 78), (1, 75), (1, 74), (1, 72), (2, 70), (1, 69), (1, 67)], GP, .92)
# ---------- 4. the race with the bullet: 28 notes up and down two octaves
RA = P0 + 17 * C; Q = C / 4; RUN = (62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79, 81, 82, 84, 86, 84, 82, 81, 79, 78, 75, 74, 72, 70, 69, 67, 66, 63)
for j, k in enumerate(RUN): t = RA + j * Q; v = 118 if j % 4 == 0 else 98; n('oud', t, Q * .95, k, v); n('sham', t, Q * .9, k, v * .8); n('xyl', t, Q * .8, k, v * .62); n('pizz', t, Q * .8, k - 12, v * .8); n('drm', t, .04, 42, 44 if j % 2 else 62)
for c in range(7): t = RA + c * C; r = 39 if 2 <= c <= 5 else 38; n('bass', t, .14, r, 112); n('bass', t + C / 2, .12, r, 86); n('drm', t, .08, 36, 112); n('drm', t + C / 2, .06, 38, 82); n('palm', t + C / 2, .05, 39, 84); n('taiko', t, .15, 45, 60); [n('trem', t, C * 1.02, k, 58 + 5 * c) for k in ((62, 66, 69) if c < 2 or c > 5 else (63, 67, 70))]
# ---------- 5. off the line it stays day: a light step, F# and a bright bell on "day"; the pyramids are cancelled
O = Clock(21.90, [.385] * 8); n('bass', 21.90, .3, 38, 112); n('drm', 21.90, .2, 36, 100); [n('pizz', 21.90, .2, k, 104) for k in (62, 66, 69, 74)]
tune(O, 0, [(4, 74), (2, 69), (2, 70), (2, 69), (2, 67), (4, 66), (4, 78), (4, 69), (2, 75), (2, 72), (2, 70)], [('pizz', 0, 108), ('mar', 0, 92), ('clar', 0, 66)], 1, .5)
for b, (r, ch) in enumerate(((38, Dj), (43, Gm), (43, Gm), (45, Dj), (38, Dj), (42, Dj), (39, Eb), (36, Cm))):
    if b < 8 and O(b) < 24.75: n('bass', O(b), .18, r, 100); [n('gtr', O(b + .5), .1, k, 74) for k in ch if O(b + .5) < 24.78]; n('drm', O(b), .06, 37, 62); n('riq', O(b + .5), .05, 54, 46)
[n('glo', 23.44 + j * .03, .8, k, 92) for j, k in enumerate((74, 78, 81, 86))]; [n('cel', 23.44, .8, k, 72) for k in (78, 81)]
# ---------- 6. down to Tripoli; the edge: day in the left ear, night in the right
CU = w(5, 'cuts')
for j in range(26): k = (86, 84, 82, 81, 79, 78, 75, 74, 72, 70, 69, 67, 66, 63, 62, 60, 58, 57, 55, 54, 51, 50, 48, 46, 45, 43)[j]; t = 25.0 + (CU - 25.0) * (j / 26) ** .9; n('harp', t, .08, k, 96 - j); n('pizz', t, .07, k, 80)
n('rev', CU - 1.3, 1.3, 60, 116); [n('trem', 25.0, CU - 25.0, k, 62) for k in (57, 63, 66)]
n('timp', CU, 1.0, 38, 122); n('taiko', CU, .8, 38, 118); n('bass', CU, .5, 38, 120); n('drm', CU, 1.0, 55, 84); [n('hit', CU, .4, k, 92) for k in (38, 50, 57)]; [n('brass', CU, .35, k, 92) for k in (38, 50, 57)]
H = Clock(CU + .46, [.46] * 4); DAY, NIG = (62, 66, 69, 74), (62, 65, 69, 74)
for j in range(6):
    t = H(j / 2); on = (j // 2) % 2 == 0
    for k in (DAY if on else NIG): n('day' if on else 'nig', t, .20, k + (0 if on else 12), 112 if on else 96)
for j in range(12): t = CU + .23 * j * .7083; n('bass', t, .1, 38, 84) if t < 28.1 else None; n('drm', t, .04, 42, 40)
[n('low', CU, 28.16 - CU, k, 62) for k in (38, 45)]
# ---------- 7. Egypt: the tune again, and every beat a little longer than the last
E = Clock(28.22, [.42, .44, .46, .49, .53, .58, .64, .70, .76, .82, .87]); SL = [('oud', 0, 122), ('sham', 0, 80), ('qan', 12, 60), ('ney', 12, 84)]
tune(E, 0, T1, SL); tune(E, 4, T2[:-1], SL); bars(E, 0, B1, 1, T1); bars(E, 4, B2[:3], .95, T2); maqsum(E, 0, 1, .95); maqsum(E, 4, 1, .8, False)
n('oud', E(7), .6, 62, 104); n('ney', E(7), .62, 74, 80); n('bass', E(7), .6, 38, 100)
for a, e, r, ch in ((8, 9, 38, (62, 65, 69)), (9, 10, 34, (62, 65, 70)), (10, 11, 33, (61, 64, 69))): t, d = E(a), E(e) - E(a); [n('trem', t, d * 1.02, k, 60 + 8 * (a - 8)) for k in ch]; n('low', t, d * 1.02, r + 12, 84); n('bass', t, .7, r + (12 if r < 34 else 0), 104); n('taiko', t, .8, 38, 92); n('timp', t, .8, r + 12, 70)
tune(E, 8, [(4, 77), (2, 77), (1, 75), (1, 74), (4, 73)], [('ney', 0, 92), ('oud', -12, 84)])
n('rev', HALL - 1.45, 1.45, 60, 124); [n('timp', E(10) + .28 + q * .074, .08, 45, 46 + 9 * q) for q in range(8)]
# ---------- 8. the hush
[n('low', HALL + .34, CHART - HALL - .5, k, v) for k, v in ((38, 58), (45, 46))]; [n('choir', 35.5, 3.5, k, 34) for k in (57, 62)]
for t, k in ((36.0, 81), (36.34, 86), (36.68, 90)): n('cel', t, 2.4, k, 92); n('glo', t, 2.0, k, 62); n('vib', t, 1.8, k - 12, 50)   # Venus, Mercury, Jupiter
for t, d, k, v in ((37.05, .80, 74, 78), (37.85, .16, 76, 70), (38.01, .30, 74, 70), (38.31, .22, 72, 66), (38.53, .55, 69, 72)): n('ney', t, d, k, v); n('pan', t, d, k, v * .8)
for j, k in enumerate((74, 78, 81, 86, 90, 93, 98)): n('glo', 39.10 + j * .035, .9, k, 96); n('cel', 39.10 + j * .035, .9, k, 90); n('harp', 39.10 + j * .035, .7, k - 12, 92)   # the diamond
n('tub', 39.14, 1.2, 74, 110); [n('trem', 38.95, CHART - 38.95, k, 84) for k in (62, 66, 69, 74, 78)]; n('rev', CHART - 1.3, 1.3, 60, 127); [n('timp', CHART - .46 + q * .066, .08, 45, 56 + 11 * q) for q in range(7)]
# ---------- 9. sixty-four columns; the sticks play their heights
K = Clock(CHART, [(HIT - CHART) / 4] * 4 + [(MAP - HIT) / 3] * 3); N = json.load(open(f'{D}/next.json')); HJ = (62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79, 81, 82, 84, 86)
[n('brass', CHART, .4, k, 104) for k in (50, 57, 62, 66, 74)]; [n('hit', CHART, .4, k, 100) for k in (50, 62, 66)]; n('timp', CHART, .9, 38, 122); n('drm', CHART, 1.4, 49, 96); n('bass', CHART, .4, 38, 120); n('taiko', CHART, .6, 40, 110)
for q in range(4):
    for h in (0, .5): n('bass', K(q + h), .16, (38, 38, 43, 45)[q], 104 - 26 * (h > 0)); n('drm', K(q + h), .06, 36 if h == 0 else 38, 100 - 14 * (h > 0)); n('riq', K(q + h), .05, 54, 60)
    for h in range(4): n('darb', K(q + h / 4), .06, (64, 61, 60, 61)[h], (96, 52, 84, 56)[h])
for j in range(18): i = round(1 + j * 61 / 17); t = CHART + .55 + (HIT - .22 - CHART - .55) * j / 17; k = HJ[min(14, int(N[i][3] / 391 * 14.5))]; n('xyl', t, .09, k + 12, 92); n('pizz', t, .08, k, 92); n('mar', t, .09, k, 84)
n('rev', HIT - 1.2, 1.2, 60, 112); [n('brass', HIT, .7, k, 114) for k in (39, 51, 58, 63, 67, 75)]; [n('hit', HIT, .5, k, 104) for k in (39, 51, 63)]; n('timp', HIT, 1.2, 39, 124); n('taiko', HIT, .9, 38, 122); n('bass', HIT, .6, 39, 122); n('drm', HIT, 1.3, 57, 92)
[n('trem', HIT + .05, MAP - HIT - .05, k, 74) for k in (63, 67, 70, 75)]; [n('bass', K(q), .3, 39, 92) for q in (5, 6)]; [n('taiko', K(q), .3, 40, 84) for q in (5, 6)]; n('rev', MAP - .9, .9, 60, 84)
# ---------- 10. three last stops, a caravan that walks away
Y = Clock(MAP, [.36, .36, .40, .40, .42, .42, .42, .42, .42]); MEC, YEM, SOM = (w(9, x) for x in ('Mecca', 'Yemen', 'Somalia'))
TY = [(2, 69), (2, 74), (2, 78), (1, 79), (1, 78), (4, 74), (2, 75), (1, 74), (1, 72), (2, 75), (1, 74), (1, 72), (2, 74), (1, 72), (1, 70), (4, 69), (2, 70), (1, 69), (1, 67), (4, 66)]
tune(Y, 0, TY, LEAD, .92)
for b, (r, ch) in enumerate(((38, Dj), (42, Dj), (38, Dj), (36, Cm), (39, Eb), (43, Gm), (38, Dj), (43, Gm), (38, Dj))): v = 1 - .03 * b; n('bass', Y(b), .26, r, 110 * v); chop(Y, b, ch, v, sung(TY, b + .5)); n('darb', Y(b), .15, 64 if b % 2 == 0 else 60, 112 * v); n('drm', Y(b), .1, 36, (100 if b % 2 == 0 else 40) * v); n('darb', Y(b + .5), .08, 60 if b % 2 == 0 else 62, 84 * v); n('darb', Y(b + .75), .06, 61, 58 * v); n('riq', Y(b + .5), .06, 54, 62 * v)
for t, r, ch in ((MEC, 38, (62, 66, 69, 74)), (YEM, 39, (63, 67, 70, 75)), (SOM, 38, (62, 66, 69, 74))): [n('hit', t, .3, k, 78) for k in ch[:3]]; n('timp', t, .5, r, 100); n('taiko', t, .4, 43, 92); [n('glo', t + j * .03, .36 - j * .03, k + 12, 70) for j, k in enumerate(ch)]
for j, (k, v) in enumerate(((86, 84), (86, 58), (86, 38))): n('cel', 46.14 + j * .21, .5, k, v); n('glo', 46.14 + j * .21, .5, k, v * .6)   # gone
n('low', 46.14, .7, 38, 60)
# ---------- 11. the whole board, the whole band; sixteen beats that gather speed for the first one
L = Clock(BOARD, [.5690 + (.5233 - .5690) * i / 15 for i in range(16)]); n('timp', BOARD, .8, 38, 116); n('drm', BOARD, 1.4, 49, 74); [n('hit', BOARD, .4, k, 80) for k in (50, 57, 62)]; n('taiko', BOARD, .5, 40, 100)
for i, (t, b) in enumerate(((T1, B1), (T2, B2), (T3, B3), (T4, B4))): tune(L, 4 * i, t, FULL, .96 + .02 * i); maqsum(L, 4 * i, 1, .94 + .03 * i); bars(L, 4 * i, b, 1, t); [n('palm', L(4 * i + h), .06, 39, 76) for h in (1, 3, 3.5)]
for q in range(4): n('darb', L(15 + q / 4), .06, (60, 61, 60, 64)[q], 90 + 8 * q)
n('rev', END - 1.1, 1.05, 60, 74)
M.save(f'{R}/out/shadow/music.wav', TM['lines'], swells=[(54.2, END, 1.12), (35.2, 38.9, 1.25)],
       sections=[(0, 2.6, 'noon'), (2.62, 5.75, 'night'), (5.76, 7.45, 'up'), (7.48, 10.4, 'moon'), (10.5, 13.2, 'lamps'), (14.46, 18.1, 'straits'), (19.73, 21.9, 'race'), (21.9, 24.8, 'day'), (25, 26.2, 'dive'), (26.26, 28.1, 'edge'), (28.22, 32.4, 'egypt'), (32.5, 34.9, 'longest'), (35.3, 38.9, 'hush'), (39.0, 39.5, 'ring'), (39.52, 41.2, 'chart'), (41.22, 42.5, '2114'), (42.5, 46.1, 'stops'), (46.2, 46.8, 'gone'), (46.9, 50.8, 'board'), (50.9, 55.6, 'cta')])

# ================= the sounds
SM = []; s = lambda f, t, db, **o: SM.append(dict(f=f, t=round(t, 3), db=db, **o)); TURNS = json.load(open(f'{D}/turns.json'))
last = -9
for t, cells, text in TURNS:   # the board: a burst as long as the line that turns
    if t < 0 or BOARD < t < BOARD + 2: continue
    big = cells >= 5; s('flaps_line', t, (-9 if big else -12) + (0 if t - last > .12 else -4), rate=1 + .05 * rn.uniform(-1, 1), len=round(.16 + .035 * cells, 2), out=.08, pan=round(rn.uniform(-.25, .25), 2), duck=.5, **{'from': 0 if big else .16}); last = t
s('flaps_big', 2.64, -19, len=3.1, out=.4, duck=.6, **{'from': .2}); s('flaps_big', T0, -20, len=2.4, out=.3, duck=.6, **{'from': .4})   # the clocks that run all the time
s('flaps_big', 19.9, -17, len=2.0, out=.3, duck=.6, **{'from': .3}); s('flaps_big', 28.9, -21, len=2.9, out=.4, duck=.6, **{'from': .3}); s('flaps_big', 35.32, -25, len=3.7, out=.3, duck=0); s('flaps_big', 39.95, -13, len=1.27, out=.05, duck=.5, rate=1.1); s('flaps_big', 51.2, -21, len=3.0, out=.6, duck=.6)
s('flaps_big', BOARD + .08, -3, len=2.6, out=.9, duck=.45); s('flaps_line', BOARD + .10, -8, len=.6, out=.2, pan=-.4, duck=.5); s('flaps_line', BOARD + .40, -8, len=.6, out=.2, pan=.4, rate=1.06, duck=.5); s('sign_flap', BOARD + 1.15, -11, duck=.5, out=.2)
s('shadow_rush', -.9, -13, len=3.7, out=.6, duck=.6, **{'from': 0}); s('crickets', 2.7, -21, len=3.2, out=.6, duck=.6, **{'in': .4, 'from': .6})
s('whoosh', 5.72, -11, out=.4, duck=.6); s('moon_pass', 6.42, -5, len=2.3, out=.8, duck=.5, rate=1.0); s('pop', 7.76, -13, duck=.6)
[s('relay', t, -15 + (2 if j % 3 == 0 else 0), rate=.94 + .012 * j, pan=round(-.6 + 1.2 * j / len(LM), 2), len=.45, out=.2, duck=.5) for j, t in enumerate(LM)]
s('whoosh', 12.28, -10, out=.4, duck=.6, rate=.9); s('shadow_rush', 12.7, -15, len=4.2, out=1.2, duck=.6, **{'from': 1.0})
for t in (P0, P0 + 12 * C): s('tyre_chirp', t - .06, -6, duck=.35, out=.2); s('touchdown', t, -7, len=.75, out=.45, duck=.4, rate=1.0)
s('pop', w(3, 'Half') - .05, -14, duck=.6); s('pop', w(3, '10:45') + .02, -15, duck=.6, rate=.85); s('pop', T0, -14, duck=.6, rate=.9)
s('shadow_rush', 19.55, -8, len=3.0, out=.9, duck=.5, rate=1.25, **{'from': 1.2}); s('bullet_by', 19.80, -9, duck=.4); s('bullet_by', w(4, 'bullet') + .36, -7, duck=.3, rate=.82)
[s('pop', 21.90 + .55 + j * .2, -15, duck=.6, rate=1 + .12 * j, pan=-.5 + .1 * j) for j in range(3)]; s('pop', w(5, 'pyramids') - .02, -12, duck=.6, rate=.8); s('buzzer', w(5, 'out') + .02, -6, len=.55, out=.1, duck=.25)
s('whoosh', 24.95, -8, out=.4, duck=.6, rate=.85); s('blade', CU - .06, -8, duck=.35); s('pop', w(5, 'Tripoli') - .08, -14, duck=.6)
s('whoosh', 27.8, -11, out=.4, duck=.6, rate=.8); s('marker', w(6, 'slows') - .1, -13, duck=.6); s('whoosh', 31.95, -15, out=.4, duck=.6, rate=.7); s('crickets', 32.4, -22, len=2.5, out=.05, duck=.6, **{'in': .8, 'from': 1.7})
s('whoosh', 34.22, -6, len=.72, out=.06, duck=.6, rate=1.0)
s('awe', 35.22, -13, len=3.0, out=1.2, duck=.4); s('crickets', 35.5, -15, len=3.75, out=.35, duck=0, **{'in': .5, 'from': .6}); s('thin_wind', 35.0, -25, len=4.4, out=.5, duck=0, **{'in': .3}); s('birds_rush', 35.72, -15, duck=0, out=.5, pan=.35)
s('joy_far', 39.08, -13, len=1.6, out=1.0, duck=.5, **{'in': .12}); s('tile_clack', CHART + .24, -13, duck=.5); s('rope_snap', HIT - .15, -6, duck=.3); s('whoosh', CHART + .55, -14, len=.75, out=.1, duck=.6, rate=1.4)
s('whoosh', MAP - .25, -10, out=.4, duck=.6, rate=1.15); [s('pop', t - .03, -13, duck=.5, rate=1 - .08 * j, pan=-.4 + .4 * j) for j, t in enumerate((MEC, YEM, SOM))]; s('shadow_rush', 42.6, -17, len=3.7, out=.8, duck=.6, **{'from': 1.2})
# what a phone can play of all that: the bright half of each flight
for t, db, rate, pan in ((5.80, -10, 1, -.2), (6.72, -5, .72, .1), (12.36, -10, .95, -.3), (19.62, -11, 1.1, .3), (24.98, -8, .8, 0), (27.92, -11, .95, -.2), (32.2, -14, .8, .2), (34.36, -6, 1.1, 0), (42.30, -9, 1.1, .2), (50.72, -11, .95, -.2)): s('swoosh', t, db, rate=rate, pan=pan, duck=.55, out=.25)
for t, db, a, l in ((T0, -20, 1.0, 2.6), (19.7, -12, .6, 2.6), (42.7, -19, .4, 3.4), (53.9, -20, .2, 1.75)): s('sand_wind', t, db, len=l, out=.5 if t < 53 else .05, duck=.55, **{'from': a, 'in': .25})
s('sign_flap', BOARD - .06, -12, duck=.5, out=.3); s('sign_flap', 50.74, -12, duck=.5, out=.3, rate=.9); s('whoosh', 50.62, -13, out=.4, duck=.6, rate=.85)
s('pop', w(11, 'Like') + .1, -9, duck=.4, rate=1.1); s('key_press', w(11, 'follow') + .15, -9, duck=.4); s('shadow_rush', 53.6, -14, len=2.0, out=.05, duck=.6, **{'in': .8, 'from': 1.0})
json.dump({'bpm': 100, 'gain': .5, 'end': END, 'loop': True, 'sections': [{'t': 0, 'style': 'rest', 'chords': ['Dm']}], 'accents': [], 'samples': SM, 'stems': [{'f': 'out/shadow/music.wav', 'db': 1.5, 'duck': 1}], 'duck_fx': .3, 'limit': -3,
           'punch': [[round(NI, 2), 2.5], [7.48, 3], [round(P0, 2), 3], [round(P0 + 12 * C, 2), 3], [round(CU, 2), 3], [CHART, 3], [round(HIT, 2), 3], [BOARD, 2]]}, open(f'{D}/score.json', 'w'), indent=0)
print('samples', len(SM), 'notes', sum(map(len, M.P.values())))
