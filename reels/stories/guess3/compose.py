"""Music and sound list of the reel "guess3": writes out/guess3/music.wav and stories/guess3/score.json.
The count, the chord of an answer and the tune of the frame come from quiz_band.py. The tunes of the answers are ours, only the manner is borrowed: a jig for pipes and side drum,
a polka in minor, a reel over tapping feet, a choir with accordion and oil-can drum, an island choir that claps faster and faster. The delete key is heard every time something goes,
the tape runs backwards when it comes back, and on level 5, where nothing is missing, there is only a sonar over an empty sea."""
import json, os, random, re, sys
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(D)); sys.path.insert(0, R)
from quiz_band import Band, B
END = 55.2; TM = json.load(open(f'{D}/timing.json')); w = lambda l, pat, k=0: [x['s'] for x in TM['lines'][l]['words'] if re.match(pat, x['w'])][k]
M = Band(f'{R}/out/guess3', END); n = M.n; C0, RV = [1.2, 12.6, 21.0, 29.4, 37.8], [4.2, 15.6, 24.0, 32.4, 40.8]
for i, c in enumerate(C0): M.guess(i, c, i == 4)
for f in (7.8, 10.8, 19.2, 28.2, 36.6, 45.0, 48.6): M.flip(f)
T3, Q = B / 3, B / 4; I, V7 = (0, 4, 7), (-1, 2, 5)
# ---------- 1. Britain: a jig, six eighths, pipes over a drone, fiddle, side drum
def jig(t0, r, tune, chords, v=1.0):
    for j, k in enumerate(tune):
        if k is not None: n('pipe', t0 + j * T3, T3 * .93, r + 24 + k, 100 * v); n('fid', t0 + j * T3, T3 * .9, r + 24 + k, (104 - 14 * (j % 3 > 0)) * v); n('pic', t0 + j * T3, T3 * .8, r + 36 + k, 84 * v)
    for k, (b, ch) in enumerate(chords):
        t = t0 + k * B; n('bass', t, .3, r + b, 108 * v); n('drm', t, .1, 36, 96 * v); n('taiko', t, .3, 41, 66 * v)
        for h in range(3): n('drm', t + h * T3, .08, 38, (92, 44, 66)[h] * v)
        n('drm', t + 2.5 * T3, .06, 38, 52 * v); [n('acc', t + 2 * T3, .12, r + 24 + c, 78 * v) for c in ch]
T0 = .045   # the first 43 ms of the file are the run-in of the AAC encoder, so the first chord waits for them
jig(T0, 38, (12, 7, 12, 16, 14, 12), [(0, I), (0, I)], 1.06); [n('brass', T0, .4, 50 + c, 88) for c in (0, 7, 12, 16)]; n('drm', T0, .8, 49, 72); n('timp', T0, .6, 38, 104); [n('dron', T0, 1.12, k, 80) for k in (50, 57)]
jig(END - B, 38, (7, 9, 11), [(-5, (-1, 2, 7))], .92)   # the way back into the first frame
t0, r = RV[0], 38; M.stab(t0, r); M.run(t0, r); [n('dron', t0 + .05, d, k, 74) for k, d in ((50, 2.3), (57, 3.4))]
jig(t0, r, (12, None, 14, 16, 14, 12, 17, 16, 14, 12, 9, 7, 11, 14, 11, 12, 12, None), [(0, I), (0, I), (5, (0, 5, 9)), (0, I), (-5, (-1, 2, 7)), (0, I)])
for j in range(18): n('drm', w(1, 'walk') + .02 + j * .08, .05, 76 + j % 2, 58)   # small quick feet on the dry sea bed
# ---------- the rules: two blows, five lines come in, four are struck out, the fifth stays a question
hits = [w(2, 'Round') + .03, w(2, 'level') - .03]; dl = w(2, 'delete') + .02; SP = [(38, (0, 7, 12, 15), hits[1], 100), (34, (0, 7, 12, 16), dl, 112)]
for t, (r, ch, e, v) in zip(hits, SP):
    for c in ch: n('brass', t, .32, r + 12 + c, v); n('hit', t, .4, r + 12 + c, v - 20); n('trem', t + .04, e - t - .04, r + 24 + c, 50)
    n('bass', t, .5, r, 116); n('timp', t, .8, r + (12 if r < 36 else 0), v + 4); n('taiko', t, .5, 45, v)
[n('timp', hits[1] - .30 + q * .10, .1, 46, 54 + 16 * q) for q in range(3)]
for j, k in enumerate((74, 77, 81, 86, 89)): n('glo', hits[0] + .13 + j * .13, .4, k, 84); n('xyl', hits[0] + .13 + j * .13, .2, k - 12, 76)   # five beads
for j, k in enumerate((70, 74, 77, 82, 86)): n('mar', w(2, 'level') + .16 + j * .12, .2, k, 88); n('glo', w(2, 'level') + .16 + j * .12, .3, k + 12, 62)   # five lines
for j, k in enumerate((79, 74, 70, 67)):   # G minor falls, one step for every stroke
    t = dl + j * .15; n('pizz', t, .14, k, 108); n('pizz', t, .14, k - 12, 100); n('xyl', t, .12, k + 12, 88); n('drm', t, .06, 37, 88); n('bass', t, .13, (43, 41, 39, 38)[j], 104)
for c in (0, 7, 10, 16): n('trem', dl + .60, 10.80 - dl - .60, 57 + c, 74); n('brass', dl + .60, .16, 45 + c, 92)
for k in (81, 85): n('glo', dl + .66, .8, k, 90)
n('bass', dl + .60, .3, 33, 110); n('timp', dl + .60, .5, 45, 104)
# ---------- "now the land": two beats on tiptoe into the count
for b, k in ((0, 0), (.5, 3), (1, 2), (1.5, -1)): n('pizz', 11.4 + b * B, .22, 39 + 36 + k, 92); n('mar', 11.4 + b * B, .24, 39 + 24 + k, 88)
n('bass', 11.4, .3, 39, 100); n('bass', 12.0, .3, 34, 100); [n('drm', 11.4 + b * B, .1, 37, 60) for b in (.5, 1.5)]
# ---------- 2. Finland: the land grows back up a harp, then a polka in E flat minor; one xylophone note for every second person
t0, r = RV[1], 39; m3, d7 = (0, 3, 7), (-1, 2, 5, 8); M.stab(t0, r, 108, (0, 3, 7, 12))
for j, k in enumerate((0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27)): n('harp', t0 + .04 + j * .045, .4, r + 24 + k, 68 + 4 * j); n('glo', t0 + .04 + j * .045, .3, r + 36 + k, 40 + 3 * j)
P = [(0, 2, 3, 7), (12, 7, 8, 7), (5, 2, 5, 8), (7, 5, 3, 2), (0, 7, 0, None)]; H = [(0, m3), (0, m3), (-5, d7), (-5, d7), (0, m3)]
for b, (q4, (lo, ch)) in enumerate(zip(P, H)):
    t = t0 + (b + 1) * B; n('bass', t, .20, r + lo, 94); n('bass', t + B / 2, .14, r + lo + (7 if b % 2 else 0) - (12 if lo + r + 7 > 46 and b % 2 else 0), 64); n('drm', t, .1, 36, 104); n('drm', t + B / 2, .1, 36, 70)
    for j, k in enumerate(q4):
        if k is not None: n('acc2', t + j * Q, Q * .88, r + 24 + k, 126 - 14 * (j % 2)); n('acc', t + j * Q, Q * .8, r + 36 + k, 112 - 12 * (j % 2)); n('fid', t + j * Q, Q * .85, r + 36 + k, 98); n('pic', t + j * Q, Q * .7, r + 36 + k, 82)
        n('drm', t + j * Q, .05, 42, (72, 42, 62, 42)[j]); n('drm', t + j * Q, .05, 54, (58, 0, 74, 0)[j] or 1)
    for h in (.25, .75): n('drm', t + h * B, .08, 38, 70); [n('acc', t + h * B, .10, r + 24 + c, 70) for c in ch]; [n('gtr', t + h * B, .10, r + 12 + c, 80) for c in ch]
for j in range(15): n('xyl', 17.53 + j * .064, .1, (58, 62, 65, 68, 70, 74, 77, 80, 82, 86, 89, 92, 94, 98, 99)[j], 70 + 2 * j)
# ---------- "now the whole map": the lights come on one by one
rn = random.Random(5); K5 = (76, 79, 81, 83, 86, 88, 91, 93, 95)
for j in range(30): t = 19.62 + 1.16 * (j / 30) ** .72; k = rn.choice(K5 if t < 20.36 else (78, 83, 87, 90, 95)); d = min(.5, max(.12, 20.36 - t)) if t < 20.36 else .4; n('glo' if j % 3 else 'harp', t, d, k, 52 + j); n('cel', t + .02, d * .8, k + (12 if k < 84 else 0), 44 + j)
for b, k in ((0, 0), (.5, 7), (1, 3), (1.5, -1)): n('pizz', 19.8 + b * B, .2, 64 + k, 84); n('mar', 19.8 + b * B, .22, 52 + k, 84)
n('bass', 19.8, .3, 40, 100); n('bass', 20.4, .3, 35, 100); [n('drm', 19.8 + b * B, .1, 37, 56) for b in (.5, 1.5)]
# ---------- 3. Canada: a reel in E, sixteenths on the fiddle, feet on a wooden floor
t0, r = RV[2], 40; M.stab(t0, r); M.run(t0, r); IV, Vc = (0, 5, 9), (-1, 2, 7)
P = [(12, 7, 4, 7), (12, 14, 16, 12), (17, 14, 12, 9), (11, 7, 11, 14), (16, 12, 7, 12), (14, 11, 7, 11), (12, 7, 12, None)]; H = [(0, I), (0, I), (5, IV), (-5, Vc), (0, I), (-5, Vc), (0, I)]
for b, (q4, (lo, ch)) in enumerate(zip(P, H)):
    t = t0 + b * B; n('bass', t, .26, r + lo, 110); n('bass', t + B / 2, .16, r + lo + (0 if lo else 7) - (0 if lo else 12), 74)
    for j, k in enumerate(q4):
        if k is not None: n('fid', t + j * Q, Q * .95, r + 24 + k, 116 - 14 * (j % 2)); n('acc2', t + j * Q, Q * .9, r + 24 + k, 82 - 10 * (j % 2)); n('pic', t + j * Q, Q * .8, r + 36 + k, 80)
    for h, v in ((0, 104), (.5, 78), (.75, 92)): n('drm', t + h * B, .06, 37, v); n('drm', t + h * B, .06, 36, v - 26)   # tap, ta-tap
    for c in ch: n('acc', t + B / 2, .14, r + 24 + c, 82); n('banjo', t + B / 2, .12, r + 24 + c, 70); n('banjo', t + .75 * B, .10, r + 24 + c, 58)
n('timp', 24.45, .6, 40, 104); n('drm', 24.45, 1, 57, 66)   # the flag comes up
for j, k in enumerate((88, 92, 95)): n('glo', w(6, 'close') + j * .07, .24, k, 92)   # two of three turn red
# ---------- "now, the country itself": something is gone under the feet
for b, k in ((0, 0), (.5, -1)): n('pizz', 28.8 + b * B, .22, 65 + k, 96); n('mar', 28.8 + b * B, .24, 53 + k, 92)
n('bass', 28.8, .5, 29, 112); n('taiko', 28.8, .6, 36, 104); n('timp', 28.8, .7, 41, 96)
# ---------- 4. Lesotho: the piece falls into place; choir, accordion, oil-can drum over F Bb F/C C7 F; the last chord stands when the mountain is under water
t0, r = RV[3], 41; M.stab(t0, r, 112); M.run(t0, r); n('taiko', t0, .8, 34, 122); n('timp', t0, 1, 41, 124)
for j in range(9): n('flute', t0 - .44 + j * .048, .06, 101 - 3 * j, 88)   # the whistle of the falling piece
CH = [(33.0, (-7, 0, 5, 9), 34), (34.2, (-5, 0, 4, 7), 36)]
for t, ch, lo in CH:
    for u, d, v in ((0, 2.7, 108), (3, 2.7, 98), (6, 1.8, 104)): [n('choir', t + u * Q, d * Q, r + 12 + c, v) for c in ch]; [n('choir', t + u * Q, d * Q, r + 24 + c, v - 26) for c in ch[1:]]
    for u, v in ((0, 114), (3, 92), (6, 100)): n('bass', t + u * Q, .3, lo, v)
for t, d, ch, lo in ((35.4, .56, (-5, -1, 2, 5), 36), (36.0, .56, (-12, 0, 4, 7), 41)): [n('choir', t, d, r + 12 + c, 112) for c in ch]; [n('choir', t, d, r + 24 + c, 88) for c in ch[1:]]; n('bass', t, .4, lo, 116)
for t, u, k, lo, d in ((33.0, 0, 12, 9, 2), (33.0, 2, 9, 5, 1), (33.0, 3, 12, 9, 2), (33.0, 5, 14, 9, 1), (33.0, 6, 12, 9, 1), (33.0, 7, 9, 5, 1), (34.2, 0, 12, 7, 2), (34.2, 2, 7, 4, 1), (34.2, 3, 12, 7, 2), (34.2, 5, 14, 9, 1), (34.2, 6, 16, 12, 1), (34.2, 7, 12, 7, 1),
                       (35.4, 0, 14, 11, 1), (35.4, 1, 11, 7, 1), (35.4, 2, 14, 11, 1), (35.4, 3, 17, 14, 1), (36.0, 0, 16, 12, 3.4)): n('acc2', t + u * Q, d * Q * .9, r + 24 + k, 104); n('acc', t + u * Q, d * Q * .9, r + 24 + lo, 88)
for q in range(24):
    t = 33.0 + q * Q; n('drm', t, .05, 70, (84, 46, 62, 50)[q % 4]); u = q % 8
    if t < 36.5:
        if u in (0, 3, 6): n('drm', t, .1, 41 if u else 36, 100 if u == 0 else 88); n('taiko', t, .25, 45, 72)
        if u in (2, 6): n('drm', t, .08, 39, 88)
        if u in (4, 5): n('drm', t, .06, 54, 66)
for j in range(12): n('harp', 35.42 + j * .045, min(.2, .55 - j * .045), (60, 64, 67, 70, 72, 76, 79, 82, 84, 88, 91, 94)[j], 60 + 4 * j)
for j, k in enumerate((84, 89, 93, 96)): n('glo', 35.97 + j * .05, .9, k, 96)
# ---------- "and here": two heartbeats
for b, v in ((0, 104), (.28, 78), (1, 0)):
    if v: n('timp', 37.2 + b * B, .3, 42, v); n('taiko', 37.2 + b * B, .3, 38, v - 10)
for c in (0, 1, 7): n('trem', 37.2, .62, 54 + c, 64)
# ---------- 5. Tuvalu: nine rings, then an island choir over a wooden box; hands clap on beats, on halves, on quarters
t0, r = RV[4], 42; M.stab(t0, r, 110); [n('choir', t0, .56, r + 12 + c, 108) for c in (0, 4, 7, 12)]
for j, k in enumerate((0, 2, 4, 7, 9, 12, 14, 16, 19)): n('glo', t0 + .25 + j * .056, .5, r + 36 + k, 82 + 2 * j); n('xyl', t0 + .25 + j * .056, .12, r + 24 + k, 84)
VO = [(41.4, (-12, 0, 4, 7), 0), (42.0, (-7, 0, 5, 9), 5), (42.6, (-5, 2, 7, 11), -5), (43.2, (0, 4, 7, 12), 0), (43.8, (-5, 5, 11, 14), -5), (44.4, (0, 7, 12, 16), 0)]
for i, (t, ch, lo) in enumerate(VO):
    v = 92 + 4 * i; n('bass', t, .4, r + lo, 108); n('drm', t, .1, 36, 100)
    for c in ch: n('choir', t, B * (.97 if i < 5 else .85), r + 12 + c, v); n('choir', t, B * (.97 if i < 5 else .85), r + 24 + c, v - 28)
    tri = sorted({(c % 12) for c in ch})
    for h, vv in ((0, 92), (.5, 74), (.75, 82)):
        if i < 5 or h == 0:
            for j, c in enumerate(tri): n('char', t + h * B + j * .010, .14, r + 24 + c, vv); n('gtr', t + h * B + j * .010, .14, r + 12 + c, vv - 14)
    k = 1 if i < 2 else 2 if i < 4 else 4 if i < 5 else 1
    for q in range(k): n('drm', t + q * B / k, .1, 39, 92 - 14 * (q % 2)); n('drm', t + q * B / k, .1, 41, 96 - 10 * (q % 2)); n('taiko', t + q * B / k, .2, 47, 84)
for j, k in enumerate((92, 97)): n('glo', w(10, r'\.tv') + j * .08, .9, k, 104)
n('drm', 44.4, 1, 57, 70); n('timp', 44.4, .7, 42, 112)
# ---------- the four letters: a seventh chord, one note for every row, and the answer in major
n('bass', 45.6, .3, 38, 100); n('bass', 45.9, .2, 41, 84); [n('pizz', 45.6 + j * .3, .2, k, 88) for j, k in enumerate((74, 77))]; [n('mar', 45.6 + j * .3, .2, k - 12, 80) for j, k in enumerate((74, 77))]
for j, k in enumerate((69, 73, 76, 79)): t = 46.2 + j * .3; [n(p, t, .22, k + o, v) for p, o, v in (('pizz', 0, 108), ('xyl', 12, 100), ('mar', 0, 96), ('glo', 12, 70))]; n('bass', t, .2, (45, 43, 40, 37)[j], 104); n('drm', t, .06, 37, 84)
t = w(11, 'Did') - .05; [n('brass', t, .22, 50 + c, 88) for c in (0, 4, 7, 12)]; [n('pizz', t, .2, 74 + c, 100) for c in (0, 4, 7)]; n('bass', t, .4, 38, 112); n('timp', t, .6, 38, 100)
for j, k in enumerate((74, 78, 81, 86, 90)): n('glo', t + j * .05, .6, k, 86); n('xyl', t + j * .05, .12, k, 78)
for b, k in ((0, 0), (.5, 3), (.75, 7)): n('pizz', 48.0 + b * B, .2, 69 + k, 84); n('mar', 48.0 + b * B, .22, 57 + k, 78)
n('bass', 48.0, .3, 33, 92)
# ---------- the score
S0 = 48.6; M.sneak(S0, 10, .96); [n('brass', S0 + .3, .22, k, 92) for k in (62, 65, 69, 74)]; a75 = w(12, '75')
for j, k in enumerate((74, 77, 81, 86)): t = w(12, 'All') + .18 + j * .27; n('glo', t, .22, k + 12, 78); n('xyl', t, .2, k, 66)
for j, k in enumerate((81, 86)): n('xyl', w(12, 'All') + .47 + j * .07, .2, k, 88)
for j, k in enumerate((74, 77, 81, 86, 89, 93)): n('glo', a75 + j * .06, .7, k, 88); n('xyl', a75 + j * .06, .15, k, 80)
for l, ks in (('Like', (85, 88, 93)), ('follow', (88, 93, 98))): t = w(12, l) + (.12 if l == 'Like' else .15); [n('glo', t + j * .06, .7, k, 92) for j, k in enumerate(ks)]
M.save(f'{R}/out/guess3/music.wav', TM['lines'], [(0, 1.2, 1.3), (7.8, 10.8, 1.1), (48.6, 50.3, .9), (50.3, 54.6, 1.08)], [(0, 1.2, 'open'), (1.2, 4.2, 'guess1'), (4.2, 7.8, 'jig'), (8.1, 10.8, 'rules'), (11.4, 12.6, 'tiptoe'), (16.2, 19.2, 'polka'), (19.8, 21, 'lights'), (24, 28.2, 'reel'), (32.4, 36.6, 'choir'), (37.8, 40.8, 'guess5'), (41.4, 45, 'island'), (45.6, 48.6, 'letters'), (48.6, 54.6, 'score')])
# ---------- recorded sounds and the score sheet for audio.py
S = []; s = lambda f, at, db, **k: S.append({'f': f, 't': round(at, 3), 'db': db, **k}); F = 'from'
for i, c in enumerate(C0): [s('tick', c + B * k - .035, -11 + (1.5 if i == 4 else 0), **{F: .5, 'len': .5, 'out': .2, 'duck': 0, 'rate': 1 + .02 * k}) for k in range(5)]
for t, e in ((4.2, 6.3), (15.6, 17.6), (24.0, 26.1), (32.4, 34.5), (40.8, 42.6)): s('cheer', t - .05, -9, **{F: .42, 'len': e - t, 'in': .02, 'out': 1.0, 'duck': 1})
KEY = lambda t, db=-11, rate=1: s('key_press', t - .021 / rate, db, **{F: .255, 'len': .3, 'in': .004, 'out': .12, 'duck': 0, 'rate': rate})
KEY(w(0, 'deleted') + .01, -11, .9); [KEY(t + .06, -11, .9) for t in (11.42, 19.82, 28.82, 37.22)]
s('wave_in', RV[0] + .02, 0, **{F: .76, 'len': 2.0, 'in': .06, 'out': .8}); s('drain_away', 5.42, -9, **{F: .3, 'len': 1.1, 'in': .15, 'out': .5}); s('ship_horn', 4.80, -15, len=1.5, out=.6, rate=1.15, **{'in': .05})
for t, rate, db in ((hits[0], 1.12, -5), (hits[1], 1.0, -3), (47.36, 1.1, -5)): s('stamp_slam', t - .075 / rate, db, rate=rate, duck=0, out=.2)
for j in range(4): s('marker', dl + j * .15 - .01, -3, **{F: .06, 'len': .24, 'in': .01, 'out': .08, 'duck': 0, 'rate': 1.25 + .06 * j})
for t in (RV[1], RV[2]): s('rewind', t + .03, -8, **{F: .66, 'len': .80, 'in': .03, 'out': .12, 'duck': 0})
s('land_rise', RV[1] - .10, -10, **{F: .55, 'rate': 1.25, 'len': 2.0, 'in': .1, 'out': .8}); s('land_rise', RV[2] - .10, -9, **{F: .55, 'rate': 1.15, 'len': 2.0, 'in': .1, 'out': .8})
for j in range(30): s('pop', 17.48 + j * .032 + .045, -13 - 2.5 * (j % 3), **{'len': .09, 'in': .001, 'out': .05, 'duck': 0, 'rate': round(1.55 + .036 * j + .06 * (j % 2), 3), 'pan': round(-.5 + (j * 7 % 11) / 11, 2)})
s('ooh', 28.92, -8, len=1.4, out=.6)
s('whoosh', 32.00, -3, **{F: .03, 'rate': .48, 'len': .95, 'in': .05, 'out': .25, 'duck': 0}); s('slot_thud', RV[3] - .004, -2, **{F: 1.54, 'rate': .72, 'len': .9, 'in': .002, 'out': .4, 'duck': 0}); s('stamp_slam', RV[3] - .075 / .62, -4, rate=.62, duck=0, out=.3)
s('waves', 33.42, -7, **{F: .85, 'len': 2.75, 'in': .5, 'out': .6}); s('glug', 35.95 - .34, -8, len=.62, duck=0, out=.1)
s('sonar', 37.30, -6, len=2.4, out=1.0, duck=0)
s('whoosh', 41.72, -5, **{F: .02, 'rate': .36, 'len': 1.4, 'in': .2, 'out': .4, 'duck': 0}); s('waves', 42.55, -10, **{F: .85, 'len': 2.4, 'in': .4, 'out': .7})
h, tv = w(10, 'home'), w(10, r'\.tv'); [KEY(h + .02 + (j + .5) * (tv - .12 - h - .02) / 8, -20 - 2 * (j % 2), 1.35 + .08 * (j * 5 % 3)) for j in range(8)]; KEY(tv, -12, .95)
for j in range(4): s('tile_clack', 46.2 + j * .3 - .012, -8.5 + .5 * j, **{'len': .35, 'in': .001, 'out': .15, 'duck': 0, 'rate': .92 + .05 * j})
s('sign_flap', w(12, 'All') + .47 - .07, -9, duck=0); [s('sign_flap', a75 + .06 * j - .05, -11 - j, duck=0, rate=1.2 + .05 * j, len=.3) for j in range(5)]
json.dump({'bpm': 100, 'gain': .5, 'end': END + 1, 'loop': True, 'sections': [{'t': 0, 'style': 'rest', 'chords': ['Dm']}], 'accents': [], 'samples': S, 'stems': [{'f': 'out/guess3/music.wav', 'db': 1.5, 'duck': 1}], 'duck_fx': .3, 'limit': -3, 'punch': [[t, 3] for t in RV]}, open(f'{D}/score.json', 'w'), separators=(',', ':')); print(len(S), 'samples;', {k: len(v) for k, v in M.P.items()})
