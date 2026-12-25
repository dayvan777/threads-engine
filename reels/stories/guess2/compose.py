"""Music and sound list of the reel "guess2": writes out/guess2/music.wav and stories/guess2/score.json.
The count, the chord of an answer and the tune of the frame come from quiz_band.py. The tunes of the answers are ours, only the manner is borrowed: a bush band, a sea shanty,
a cueca, a cumbia, a tarantella. That tarantella is the joke of the round: it opens the reel and is torn off at "NOT", it starts again at "And this is Italy" over a map nobody
recognises and is torn off again, and it is allowed to finish only when land and sea are back in their places."""
import json, os, re, sys
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(D)); sys.path.insert(0, R)
from quiz_band import Band, B
END = 52.2; TM = json.load(open(f'{D}/timing.json')); w = lambda l, pat, k=0: [x['s'] for x in TM['lines'][l]['words'] if re.match(pat, x['w'])][k]
CUT, CUT2, SEA = w(0, 'NOT') - .04, 41.70, 43.8; M = Band(f'{R}/out/guess2', END, [(CUT, 1.16), (CUT2, 42.5)]); n = M.n; C0, RV = [1.2, 12.6, 20.4, 28.2, 37.8], [4.2, 15.6, 23.4, 31.2, 40.8]
for i, c in enumerate(C0): M.guess(i, c, i == 4)
for f in (6.6, 10.8, 19.8, 27.6, 37.2, 45.6): M.flip(f)
T3 = B / 3
# ---------- the tarantella: triplets of 0.2 s, mandolin in thirds and sixths, accordion, tambourine
def tarantella(t0, r, tune, chords, v=1.0):
    for j, (k, lo) in enumerate(tune):
        if k is not None: n('mand', t0 + j * T3, T3 * .95, r + 24 + k, (112 - 14 * (j % 3 > 0)) * v); n('mandl', t0 + j * T3 + .012, T3 * .9, r + 24 + lo, 84 * v); n('acc2', t0 + j * T3, T3 * .8, r + 24 + k, 46 * v)
    for k, (b, ch) in enumerate(chords):
        n('bass', t0 + k * B, .3, r + b, 104 * v); n('drm', t0 + k * B, .1, 36, 92 * v)
        for h in range(3): n('drm', t0 + (k + h / 3) * B, .1, 54, (96, 60, 78)[h] * v)
        for h in (1, 2): [n('acc', t0 + (k + h / 3) * B, .12, r + 24 + c, 70 * v) for c in ch]
I, V = (0, 4, 7), (-1, 2, 7); OPEN = [(16, 12), (17, 14), (16, 12), (12, 7), (16, 12), (19, 16)]
T0 = .045   # the first 43 ms of the file are the run-in of the AAC encoder, so the first chord waits for them
tarantella(T0, 38, OPEN, [(0, I), (0, I)], 1.08); [n('acc', T0, .5, 62 + c, 78) for c in I]; n('drm', T0, .8, 49, 70)
tarantella(END - B, 38, [(11, 7), (12, 9), (14, 11)], [(-5, V)], .92)   # the way back into the first frame
n('timp', CUT + .04, .4, 38, 112); n('taiko', CUT + .04, .4, 41, 112)
# ---------- 1. Australia: a bush band, a reel in sixteenths over D D G-A D
t0, r = RV[0], 38; M.stab(t0, r); M.run(t0, r); H = [(0, 0, I), (1, 0, I), (2, 5, (0, 5, 9)), (2.5, -5, V), (3, 0, I)]
for j, k in enumerate((7, 9, 7, 4, 0, 2, 4, 7, 9, 5, 2, -1, 0, 0, 0)): t, d = t0 + j * B / 4, B / 4 * (1.9 if j == 14 else .95); n('fid', t, d, r + 36 + k, 112 - 12 * (j % 2)); n('acc2', t, d, r + 24 + k, 104 - 12 * (j % 2)); n('pic', t, d, r + 48 + k, 84)
for b, lo, ch in H:
    d = .5 if b >= 2 and b < 3 else 1; n('bass', t0 + b * B, .26, r + lo, 110)
    for q in range(int(4 * d)): n('banjo', t0 + (b + q / 4) * B, .16, r + 24 + (ch[0], ch[2], ch[1] + 12, ch[2])[q], 104 - 16 * (q % 2))
    for c in ch: n('acc', t0 + (b + .25 if d < 1 else b + .5) * B, .12, r + 24 + c, 76)
for k in range(4): n('drm', t0 + k * B, .1, 36, 104); n('drm', t0 + (k + .5) * B, .1, 39, 88); [n('drm', t0 + (k + q / 4) * B, .06, 54, (70, 40, 86, 48)[q]) for q in range(4)]
n('timp', t0 + 2 * B, .7, 43, 112); n('drm', t0 + 2 * B, 1, 57, 72); [n('brass', t0 + 2 * B, .3, r + 12 + c, 92) for c in (0, 5, 9)]   # the flag comes up
# ---------- the rules: four blows on the words, strings that creep upwards between them
hits = [w(2, 'Round') + .03, w(2, 'borders') - .03, w(2, 'names') - .03, w(2, 'mercy') - .03]; CH = [(38, (0, 7, 12, 15)), (34, (0, 7, 12, 16)), (43, (0, 3, 7, 12)), (33, (0, 7, 10, 16))]
for i, (t, (r, ch)) in enumerate(zip(hits, CH)):
    e = hits[i + 1] if i < 3 else 10.85; v = (100, 104, 108, 122)[i]
    for c in ch: n('brass', t, .32, r + 12 + c, v); n('hit', t, .4, r + 12 + c, v - 20); n('trem', t + .04, e - t - .04, r + 24 + c, 46 + 12 * i)
    n('bass', t, .5, r, 116); n('timp', t, .8, r + (12 if r < 36 else 0), v + 4); n('taiko', t, .5, 45 - 4 * (i == 3), v)
    if i < 3: [n('timp', e - .30 + q * .10, .1, r + (12 if r < 36 else 0), 54 + 16 * q) for q in range(3)]
for j, k in enumerate((74, 77, 81, 86, 89)): n('glo', hits[0] + .09 + j * .13, .4, k, 84); n('xyl', hits[0] + .09 + j * .13, .2, k - 12, 76)   # five beads
n('drm', hits[3], 1, 55, 84)
# ---------- "one country is missing": two beats on tiptoe into the count
for b, k in ((0, 0), (.5, 3), (1, 2), (1.5, -1)): n('pizz', 11.4 + b * B, .22, 39 + 36 + k, 92); n('mar', 11.4 + b * B, .24, 39 + 24 + k, 88)
n('bass', 11.4, .3, 39, 100); n('bass', 12.0, .3, 34, 100); [n('drm', 11.4 + b * B, .1, 37, 60) for b in (.5, 1.5)]
# ---------- 2. New Zealand: a harp climbs with the islands, then boots on the deck, a shanty over Eb Eb Ab Bb Eb
t0, r = RV[1], 39; M.stab(t0, r)
for j, k in enumerate((0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23)): n('harp', t0 + j * 1.2 / 14, .5, r + 24 + k, 66 + 4 * j); n('str', t0 + j * 1.2 / 14, .12, r + 24 + k, 58 + 3 * j)
for c in (-1, 2, 5, 7): n('trem', t0 + B, B, r + 24 + c, 92)
for q in range(8): n('timp', t0 + B + q * B / 8, .1, 46, 56 + 8 * q)
n('rev', t0 + 2 * B - 1.2, 1.2, 60, 92); t0 += 2 * B; M.stab(t0, r, 104); M.run(t0, r)
for b, k, d in ((0, 7, .5), (.5, 7, .5), (1, 9, .5), (1.5, 7, .25), (1.75, 4, .25), (2, 5, .5), (2.5, 9, .5), (3, 7, .5), (3.5, 2, .5), (4, 0, .9)):
    t, l = t0 + b * B, d * B * .92; n('acc2', t, l, r + 24 + k, 106); n('fid', t, l, r + 36 + k, 88); n('choir', t, l * 1.05, r + 12 + k, 104); n('choir', t, l * 1.05, r + 24 + k, 84)
for b, (lo, ch) in enumerate(((0, I), (-5, I), (5, (0, 5, 9)), (-5, V), (0, I))):
    n('bass', t0 + b * B, .3, r + lo, 110); n('drm', t0 + b * B, .1, 36, 112); n('taiko', t0 + b * B, .3, 43, 92); n('drm', t0 + (b + .5) * B, .1, 39, 98); n('drm', t0 + (b + .5) * B, .1, 54, 60); [n('acc', t0 + (b + .5) * B, .14, r + 24 + c, 82) for c in ch]
# ---------- 3. Chile: a cueca, six eighths against three quarters, guitar, harp, tambourine, clapping hands
t0, r = RV[2], 40; M.stab(t0, r); M.run(t0, r); V7 = (-1, 2, 5, 9); E1 = (0, 4, 7, 12)
for s_, k, lo, d in ((0, 7, 4, 2), (2, 9, 5, 1), (3, 7, 4, 2), (5, 4, 0, 1), (6, 5, 2, 2), (8, 5, 2, 1), (9, 4, 0, 2), (11, 2, -1, 1), (12, 2, -1, 2), (14, 5, 2, 2), (16, -1, -5, 2), (18, 0, 4, 2.6)):
    t, l = t0 + s_ * T3, d * T3 * .93; n('mand', t, l, r + 36 + k, 108); n('gtr', t, l, r + 24 + lo, 92); n('acc2', t, l, r + 24 + k, 78); n('acc', t, l, r + 24 + lo, 62)
for b, ch in enumerate((E1, E1, V7, V7, V7, V7, E1)):
    lo = (0, -5, -5, 2, -5, -1, 0)[b]; n('bass', t0 + b * B, .4, r + lo, 108); n('harp', t0 + b * B, .5, r + 12 + lo, 96); n('drm', t0 + b * B, .1, 41, 104); n('drm', t0 + b * B, .1, 36, 90)
    for e, up, v in ((0, 0, 92), (1, 1, 62), (2, 0, 78)):
        for j, c in enumerate(ch if not up else ch[::-1]): n('gtr', t0 + (b + e / 3) * B + j * .009, .17, r + 12 + c, v); n('char', t0 + (b + e / 3) * B + j * .007, .12, r + 36 + c, v - 4)
        n('drm', t0 + (b + e / 3) * B, .06, 54, (88, 46, 68)[e]); 
        if e == 1 and b % 2 or e == 2 and b % 2 == 0: n('drm', t0 + (b + e / 3) * B, .1, 39, 86)
for j, k in enumerate((88, 95)): n('glo', w(5, 'phones') + .02 + j * .11, .9, k, 104)   # the telephone is there
# ---------- 4. Panama: a cumbia over F minor, C7 and home again
t0, r = RV[3], 41; m = (0, 3, 7); M.stab(t0, r, 104, (0, 3, 7, 12)); [n('glo', t0 + j * .05, .5, r + 36 + k, 78) for j, k in enumerate((0, 3, 7, 12, 15, 19))]
for b, k, lo, d in ((1, 7, 3, .5), (1.5, 8, 5, .25), (1.75, 7, 3, .25), (2.5, 5, 2, .25), (2.75, 7, 3, .25), (3, 5, 2, .5), (3.5, 3, 0, .25), (3.75, 2, -1, .25), (4.5, 5, 2, .25), (4.75, 5, 2, .25), (5, 7, 2, .5), (5.5, 5, 2, .25), (5.75, 2, -1, .25),
                    (6, 5, 2, .5), (6.5, 2, -1, .25), (6.75, 5, 2, .25), (7, 2, -1, .5), (7.5, -1, -5, .5), (8, 0, -5, .5), (8.5, -5, None, .25), (8.75, 0, -5, .25), (9, 3, 0, .25), (9.25, 2, -1, .25), (9.5, 0, -5, .4)):
    t, l = t0 + b * B, d * B * .88; n('acc2', t, l, r + 24 + k, 112); n('flute', t, l, r + 36 + k, 88)
    if lo is not None: n('acc', t, l, r + 24 + lo, 84)
for bar in range(5):
    t = t0 + bar * 2 * B; c7 = bar in (2, 3); root = (36, 40, 43) if c7 else (41, 44, 48); ch = (-1, 2, 7) if c7 else m
    n('bass', t, .5, root[0], 116); n('bass', t + B, .24, root[1], 98); n('bass', t + 1.5 * B, .24, root[2], 104)
    for h in (0, 1):
        n('drm', t + h * B, .1, 36, 100); n('cong', t + h * B, .2, 74, 84); n('cong', t + (h + .5) * B, .1, 73, 78); n('cong', t + (h + .75) * B, .1, 73, 70); n('cong', t + (h + .5) * B, .1, 56, 54); n('cong', t + h * B, .1, 62, 84)
        for c in ch: n('gtr', t + (h + .5) * B, .14, r + 12 + c, 84); n('gtr', t + (h + .75) * B, .10, r + 12 + c, 60)
    for q, k, v in ((.5, 63, 90), (.75, 63, 76), (1.5, 63, 100), (1.75, 64, 104)): n('cong', t + q * B, .2, k, v)
for j in range(6): n('mar', w(6, 'east') - .14 + j * .055, .2, (64, 67, 70, 72, 76, 79)[j], 92 + 4 * j)   # the arrow runs east
# ---------- 5. Italy: starts, stops; land and sea change places over a dominant that swells; now it may finish
r = 42; M.stab(RV[4], r); M.run(RV[4], r); tarantella(RV[4], r, OPEN, [(0, I), (0, I)], 1.1)
for c in (-5, -1, 2, 5, 7, 11): n('trem', SEA - 2 * B, 2 * B, r + 24 + c, 62); n('trem', SEA - B, B, r + 24 + c, 88)
for q in range(16): n('timp', SEA - 2 * B + q * B / 8, .1, 49, 40 + 5 * q)
for j in range(16): n('harp', SEA - 2 * B + j * 1.2 / 16, .5, r + 12 + (-5, -1, 2, 5, 7, 11, 14, 17, 19, 23, 26, 29, 31, 35, 38, 41)[j], 56 + 4 * j)
n('rev', SEA - 1.35, 1.35, 60, 104); M.stab(SEA, r, 112); M.run(SEA, r)
tarantella(SEA, r, [(16, 12), (17, 14), (19, 16), (17, 14), (14, 11), (11, 7), (12, 7), (7, 4), (12, 7)], [(0, I), (-5, V), (0, I)], 1.12)
# ---------- the score
S0 = 45.6; M.sneak(S0, 10, .96); [n('brass', S0 + .3, .22, k, 92) for k in (62, 65, 69, 74)]
for j, k in enumerate((74, 77, 81, 86)): t = w(8, 'How') + .12 + j * .27; n('glo', t, .5, k + 12, 78); n('xyl', t, .2, k, 66)
for j, k in enumerate((81, 86)): n('xyl', w(8, 'Add') + .06 + j * .07, .2, k, 92)
for j, k in enumerate((74, 77, 81, 86, 89, 93)): n('glo', w(8, '50') + j * .06, .7, k, 88); n('xyl', w(8, '50') + j * .06, .15, k, 80)
for l, ks in (('Like', (86, 89, 93)), ('follow', (88, 93, 98))): t = w(8, l) + (.12 if l == 'Like' else .15); [n('glo', t + j * .06, .7, k, 92) for j, k in enumerate(ks)]
M.save(f'{R}/out/guess2/music.wav', TM['lines'], [(0, CUT, 1.35), (6.9, 10.8, 1.1), (45.6, 47.3, .9), (47.3, 51.6, 1.08)], [(0, .7, 'open'), (1.2, 4.2, 'guess1'), (4.2, 6.6, 'bush'), (6.9, 10.8, 'rules'), (11.4, 12.6, 'tiptoe'), (15.6, 16.8, 'rise'), (16.8, 19.8, 'shanty'), (23.4, 27.6, 'cueca'), (31.2, 37.2, 'cumbia'), (37.8, 40.8, 'guess5'), (40.8, 41.7, 'tarant1'), (42.6, 43.8, 'swell'), (43.8, 45.6, 'tarant2'), (45.6, 51.6, 'score')])
# ---------- recorded sounds and the score sheet for audio.py
S = []; s = lambda f, at, db, **k: S.append({'f': f, 't': round(at, 3), 'db': db, **k}); F = 'from'
for i, c in enumerate(C0): [s('tick', c + B * k - .035, -11 + (1.5 if i == 4 else 0), **{F: .5, 'len': .5, 'out': .2, 'duck': 0, 'rate': 1 + .02 * k}) for k in range(5)]
for t, e in ((4.2, 6.7), (16.8, 19.9), (23.4, 26), (31.2, 33.6), (SEA, 45.9)): s('cheer', t - .05, -9, **{F: .42, 'len': min(2.4, e - t), 'in': .02, 'out': 1.1, 'duck': 1})
for t, rate, db in ((hits[0], 1.12, -5), (hits[1], 1.04, -3), (hits[2], 1.0, -3), (hits[3], .80, 2), (CUT + .04, 1.1, -5)): s('stamp_slam', t - .075 / rate, db, rate=rate, duck=0, out=.2)
for t in (CUT, CUT2): s('scratch_stop', t - .075, 1, **{F: .5, 'len': .7, 'duck': 0})
s('gasp', CUT2 - .02, -2, len=1.1, duck=0); s('snare_roll', C0[4], -7, **{F: .02, 'len': 3.0, 'out': .03, 'duck': 0})
s('sign_flap', 5.72 - .05, -9, duck=0, rate=1.1); s('land_rise', 15.50, -5, **{F: .55, 'rate': 1.25, 'len': 2.0, 'in': .1, 'out': .8}); s('rewind', w(4, '6') - .02, -7, **{F: .66, 'len': .94, 'in': .03, 'out': .03, 'duck': 0}); s('ooh', w(4, 'in') + .16, -9, len=1.3, out=.6)
for t in (w(5, 'Finally') + .80, w(6, 'side') + .20): s('ratchet', t - .93 - .02, -5, **{F: .03, 'len': 1.4, 'out': .3, 'duck': 0})
s('ship_horn', 33.96, -15, len=3.2, out=.8, rate=.94, **{'in': .05}); s('sign_flap', w(6, 'east') + .02, -9, duck=0)
s('drain_away', SEA - 1.32, -6, len=2.4, out=1.0, **{'in': .25}); s('land_rise', SEA - 1.36, -7, **{F: .55, 'rate': 1.2, 'len': 2.0, 'in': .1, 'out': .7})
s('sign_flap', w(8, 'Add') + .06, -9, duck=0); [s('sign_flap', w(8, '50') + .06 * j - .05, -11 - j, duck=0, rate=1.2 + .05 * j, len=.3) for j in range(5)]
json.dump({'bpm': 100, 'gain': .5, 'end': END + 1, 'loop': True, 'sections': [{'t': 0, 'style': 'rest', 'chords': ['Dm']}], 'accents': [], 'samples': S, 'stems': [{'f': 'out/guess2/music.wav', 'db': 1.5, 'duck': 1}], 'duck_fx': .3, 'limit': -3}, open(f'{D}/score.json', 'w'), separators=(',', ':')); print(len(S), 'samples;', {k: len(v) for k, v in M.P.items()})
