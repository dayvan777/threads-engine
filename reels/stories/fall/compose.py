"""Music and sound list of the reel "fall": writes out/fall/music.wav and stories/fall/score.json.
One tune, "In the Hall of the Mountain King" (Edvard Grieg, 1875). It speeds up exactly the way the ball does: the tempo is a straight line of time, 102 beats a minute at the top, 282 at the bottom.
Ten rounds of sixteen beats. The seventh begins in the instant the ball outruns sound (34.91 s), the tenth ends on the impact (49.96 s). After the sonic boom there is one second without any music."""
import json, math, os, re, sys
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(D)); sys.path.insert(0, R)
from quiz_band import Band, KIT
KIT.update(tuba=(58, .95, 0, .12), bsn=(70, 1.0, -.2, .14), vln=(40, .80, -.12, .28), low=(48, .66, 0, .25), tbn=(57, .66, .1, .2), sub=(38, .5, 0, 0), snare=(-1, .85, .05, .12), wood=(-1, .70, .2, .12), vlc=(42, .85, .15, .16), obo=(68, .55, .25, .2), tpt=(56, .60, .15, .22), chor=(52, .62, 0, .4))
END = 50.0; G = 9.825; at = lambda d: math.sqrt(2 * d / G); HIT, MACH = at(12262), 343 / G; TM = json.load(open(f'{D}/timing.json')); w = lambda l, pat, k=0: [x['s'] for x in TM['lines'][l]['words'] if re.match(pat, x['w'])][k]
# beat b sounds at K(b): beats = a t + c t^2, 96 of them until the sound barrier, 160 until the bottom
c = (160 / HIT - 96 / MACH) / (HIT - MACH); a = 96 / MACH - c * MACH; K = lambda b: (-a + math.sqrt(a * a + 4 * c * b)) / (2 * c); bpm = lambda t: 60 * (a + 2 * c * t); print('tempo', round(bpm(0)), round(bpm(MACH)), round(bpm(HIT)), 'rounds at', [round(K(16 * i), 2) for i in range(11)])
QUIET = (MACH + .05, K(100) - .03); M = Band(f'{R}/out/fall', END, cuts=[QUIET]); n = M.n
A = [(0, .5, 0), (.5, .5, 2), (1, .5, 3), (1.5, .5, 5), (2, .5, 7), (2.5, .5, 3), (3, 1, 7), (4, .5, 6), (4.5, .5, 2), (5, 1, 6), (6, .5, 5), (6.5, .5, 1), (7, 1, 5), (8, .5, 0), (8.5, .5, 2), (9, .5, 3), (9.5, .5, 5), (10, .5, 7), (10.5, .5, 3), (11, .5, 7), (11.5, .5, 12), (12, .5, 10), (12.5, .5, 7), (13, .5, 3), (13.5, .5, 7), (14, 2, 10)]
B_ = [(0, .5, 7), (.5, .5, 9), (1, .5, 11), (1.5, .5, 12), (2, .5, 14), (2.5, .5, 11), (3, 1, 14), (4, .5, 15), (4.5, .5, 11), (5, 1, 15), (6, .5, 14), (6.5, .5, 11), (7, 1, 14), (8, .5, 7), (8.5, .5, 9), (9, .5, 11), (9.5, .5, 12), (10, .5, 14), (10.5, .5, 11), (11, 1, 14), (12, .5, 15), (12.5, .5, 11), (13, 1, 15), (14, 2, 14)]
CA = lambda b: ((35, (59, 62, 66)) if b % 16 < 4 or 8 <= b % 16 < 12 else (37, (56, 59, 65)) if b % 16 < 6 else (36, (55, 60, 64)) if b % 16 < 8 else (38, (57, 62, 66)))
CB = lambda b: ((42, (58, 61, 66)) if b % 16 not in (4, 5, 12, 13) else (42, (58, 62, 66)))
def tune(r, T, parts, key=47, v=1.0, g=.72, frm=0):
    for b, l, k in T:
        if b < frm: continue
        t, e = K(16 * r + b), K(16 * r + b + l)
        for p, o, vel in parts: n(p, t, max(.05, (e - t) * (g if l <= .5 else .62)), key + k + o, vel * v * (1.08 if b % 2 == 0 else .93) * (1.06 if l >= 1 else 1))
def oom(r, H, v=1.0, off='pizz', bass=('bass',), frm=0, drums=0, o=0):   # low note on the beat, chord after it
    for b in range(frm, 16):
        t, h, e = K(16 * r + b), K(16 * r + b + .5), K(16 * r + b + 1); root, ch = H(b)
        for p in bass: n(p, t, (h - t) * .9, root + (7 if b % 2 else 0) + (12 if p in ('vlc', 'pizz') else 0), (104 if b % 2 == 0 else 88) * v)
        if off: [n(off, h, (e - h) * .7, k + o, 74 * v) for k in ch]
        if drums: n('drm', t, .1, 36 if b % 2 == 0 else 38, (98 if b % 2 == 0 else 84) * drums); [n('drm', K(16 * r + b + q), .05, 42, (52, 34)[int(q * 2)] * drums) for q in (0, .5)]
def crash(t, v=1.0, root=35, ch=(59, 62, 66, 71), cym=49): [n('brass', t, .5, k, 108 * v) for k in ch]; [n('hit', t, .45, k, 92 * v) for k in (ch[0] - 12, ch[1], ch[2])]; [n('low', t, .5, k, 104 * v) for k in ch]; n('timp', t, 1.2, root + 12, 124 * v); n('taiko', t, .9, 40, 118 * v); n('bass', t, .5, root, 118 * v); n('drm', t, 1.6, cym, 100 * v); n('drm', t, .3, 36, 120 * v); n('tuba', t, .5, root, 108 * v)
# 1. it lets go: basses and one bassoon on tiptoe
crash(.0, .66); tune(0, A, [('bsn', 0, 92), ('pizz', 0, 70)], frm=0); oom(0, CA, .74, off=None, bass=('bass', 'vlc')); [n('wood', K(b + .5), .05, 76 if b % 2 else 77, 46 + b) for b in range(16)]
# 2. the Eiffel Tower is gone: one octave higher, a clarinet joins
crash(K(16), .34, cym=57); tune(1, A, [('bsn', 0, 88), ('pizz', 12, 92), ('clar', 12, 62)], v=.98); oom(1, CA, .82, off='mandl', bass=('bass', 'vlc')); [n('wood', K(16 + b + .5), .05, 76, 60) for b in range(16)]; [n('drm', K(16 + b), .05, 42, 30 + b) for b in range(16)]
# 3. - 4. no oil, no gold: the second half of the tune, in the major
tune(2, B_, [('bsn', 0, 94), ('mar', 12, 86), ('xyl', 24, 44)]); oom(2, CB, .84, off='pizz', bass=('bass', 'vlc')); [n('drm', K(32 + b + q), .05, 42, (44, 26)[int(q * 2)]) for b in range(16) for q in (0, .5)]; [n('drm', K(32 + b), .1, 37, 60) for b in range(1, 16, 2)]
tune(3, B_, [('bsn', 0, 90), ('pizz', 12, 98), ('obo', 12, 74), ('xyl', 24, 56)], v=1.02); oom(3, CB, .9, off='mand', bass=('bass', 'vlc'), drums=.62); [n('trem', K(48 + b), K(48 + b + 2) - K(48 + b), k, 44 + 2 * b) for b in range(0, 16, 2) for k in CB(b)[1]]
# 5. - 6. below everybody: the bows, then the brass
crash(K(64), .5); tune(4, A, [('vln', 12, 96), ('pizz', 12, 92), ('vlc', 0, 92), ('xyl', 24, 62)], v=1.02); oom(4, CA, .96, off='pizz', bass=('bass', 'tuba'), drums=.78)
tune(5, A, [('vln', 12, 104), ('vlc', 0, 98), ('clar', 24, 78), ('xyl', 24, 70)], v=1.04); oom(5, CA, 1.0, off='tbn', bass=('bass', 'tuba'), drums=.9); [n('trem', K(80 + b), K(80 + b + 1) - K(80 + b), k + 12, 56 + 4 * b) for b in range(16) for k in CA(b)[1]]; [n('snare', K(92 + q / 6), .05, 38, 40 + 3.2 * q) for q in range(24)]; [n('timp', K(92 + q / 4), .2, 42, 60 + 4 * q) for q in range(16)]
# 7. faster than sound: a bang, a second of nothing, and everybody
crash(MACH, 1.12); crash(K(100), .92, 37, (61, 65, 68, 73)); tune(6, A, [('vln', 24, 108), ('vln', 12, 100), ('tpt', 12, 92), ('pic', 36, 66), ('xyl', 24, 84), ('vlc', 0, 98)], v=1.05, frm=4); oom(6, CA, 1.06, off='brass', bass=('bass', 'tuba'), frm=4, drums=1.0)
# 8. ten seconds: the major once more, with bells
crash(K(112), .8, 42, (58, 61, 66, 70)); tune(7, B_, [('vln', 12, 108), ('vln', 24, 98), ('tpt', 12, 88), ('xyl', 24, 90), ('pic', 24, 70)], v=1.05); oom(7, CB, 1.06, off='brass', bass=('bass', 'tuba'), drums=1.0)
# 9. as fast as it goes
crash(K(128), .95); tune(8, A, [('vln', 24, 112), ('vln', 12, 108), ('tpt', 12, 100), ('pic', 36, 78), ('xyl', 24, 96), ('vlc', 0, 104)], v=1.06); oom(8, CA, 1.1, off='brass', bass=('bass', 'tuba'), drums=1.06); [n('drm', K(128 + b), .5, 49 if b % 8 == 0 else 51, 74 if b % 8 == 0 else 46) for b in range(16)]
# 10. two blows, then everything climbs in semitones until the floor
crash(K(144), 1.0); crash(K(146), .9, 35, (59, 62, 66, 71))
for b in range(148, 160):
    t, e = K(b), K(b + 1); s = b - 148; v = 50 + 5 * s; [n('trem', t, e - t, k + s, v) for k in (59, 62, 65)]; n('vln', t, (e - t) * .9, 71 + s, v + 8); n('low', t, e - t, 35 + s, v + 14); n('low', t, e - t, 47 + s, v + 10); [n('timp', K(b + q / 4), .15, 35 + 12, 54 + 5 * s) for q in range(4)]; [n('snare', K(b + q / 4), .05, 38, 34 + 6 * s) for q in range(4)]
crash(HIT, 1.15)
P = lambda i: round(K(16 * i), 2)
M.save(f'{R}/out/fall/music.wav', TM['lines'], [(0, 3.0, 1.15), (P(4), P(5), 1.05), (P(6), P(7), 1.10), (P(7), P(8), 1.12), (P(8), P(9), 1.18), (P(9), END, 1.2)], [(P(i), P(i + 1) if i < 9 else END, f'round{i + 1}') for i in range(10)])

# ---------- sounds
SM = []
def s(f, t, db, len=None, fi=None, out=None, duck=None, rate=None, pan=None, fr=None):
    q = {'f': f, 't': round(t, 3), 'db': db}
    for k, v in (('len', len), ('in', fi), ('out', out), ('duck', duck), ('rate', rate), ('pan', pan), ('from', fr)):
        if v is not None: q[k] = v
    SM.append(q)
STOPS = dict(lib=(93, -.4), eif=(330, .4), bur=(828, -.4), cave=(2212, .35), tit=(3800, -.35), mine=(4000, .4), fos=(6000, 0), eve=(8849, .4), mar=(10935, .4))
s('ball_hit', 0, -9, len=2.6, out=1.4, duck=.5, fr=.16); s('ball_drop', .03, -8, duck=.5)
s('fall_wind', .15, 7, len=34.7, fi=.5, out=.06, duck=.6, rate=.56); s('fall_wind', 18.0, 2, len=16.86, fi=5, out=.06, duck=.6, fr=3.0, rate=1.0)
for t, p in ((1.62, -.5), (4.68, .5), (8.38, -.5)): s('swoosh', t, -12, duck=.5, pan=p, rate=1 if p < 0 else 1.1)
for k, (d, p) in STOPS.items(): s('gate_by', at(d) - .16, -9 if k not in ('mine', 'fos') else -14, duck=.45, pan=p, rate=1 + .02 * at(d) / 5); k in ('mine', 'fos') or s('pop', at(d), -13, duck=.5, rate=1.1)
s('page_flip', 4.93, -15, duck=.5); s('pop', w(2, '9') - .05, -12, duck=.5); s('marker', w(2, 'wide') - .1, -15, duck=.5)
s('page_flip', w(4, 'Soviets') - .1, -13, duck=.5); s('stamp_slam', w(4, '1970') - .02, -13, duck=.5)
s('pop', w(6, 'No') - .05, -12, duck=.5); s('marker', w(6, 'oil') + .10, -10, duck=.5, pan=-.3); s('pop', w(6, 'gold') - .36, -12, duck=.5, rate=1.1); s('marker', w(6, 'gold') + .10, -10, duck=.5, rate=1.1, pan=.1)
s('whale_call', 18.75, -9, len=3.4, out=.8, duck=.6, pan=-.5); s('glug', at(2212) + .05, -13, len=.6, out=.2, duck=.5, rate=.8, pan=.3)
s('pop', w(8, 'no') - .14, -12, duck=.5); s('marker', w(8, 'air') + .10, -10, duck=.5, pan=-.3); s('sonar', at(3800) - .25, -13, len=1.6, out=.6, duck=.5, pan=-.4); s('pick_cave', at(4000) + .06, -10, duck=.5, pan=.4)
s('buzzer', w(11, 'no') - .04, -17, len=.35, out=.1, duck=.45, rate=.8); s('stamp_slam', w(11, 'no') - .02, -13, duck=.5)
for i in range(6): s('tick', w(12, 'found') + .12 * i, -15, duck=.5, rate=1 + .12 * i, pan=(-.5, .4, -.2, .5, -.4, .2)[i])
s('sonic_boom', MACH - .03, -2.5, len=3.3, out=1.2, duck=.45); s('whoosh', MACH - .75, -9, duck=.4, rate=1.1)
s('page_flip', w(14, '19') - .15, -13, duck=.5); [s('tick', w(14, '19') + 1.15 * (i + .5) / 19, -14, duck=.5, rate=.9 + .03 * i) for i in range(19)]; s('page_flip', w(14, 'Then') - .12, -13, duck=.5); s('sizzle', w(14, 'hot') - .06, 9, duck=.5); s('magma', 36.4, -15, len=9.6, fi=2.5, out=1.0, duck=.55); s('magma', 44.8, -11, len=5.2, fi=1.0, out=.02, duck=.55, fr=.6, rate=1.1)
for k in range(10, 0, -1): s('count_beep', HIT - k, -15 + .5 * (10 - k), duck=.45, rate=1 if k > 3 else 1.26)
s('pop', w(15, 'Like') - .5, -13, duck=.5); s('pop', w(15, 'Like') + .1, -8, duck=.4, rate=1.1); s('key_press', w(15, 'follow') + .15, -8, duck=.4)
s('page_flip', w(17, 'And') - .1, -13, duck=.5); s('marker', w(17, '1%') - .05, -12, duck=.5); s('sonar', at(10935) - .2, -14, len=1.2, out=.5, duck=.5, rate=.8, pan=.4)
s('page_flip', w(18, 'So') - .12, -13, duck=.5); s('pop', w(18, 'drop') - .05, -12, duck=.5); s('fall_wind', 46.4, 9, len=3.55, fi=1.6, out=.03, duck=.5, fr=15.4, rate=1.25); s('ball_hit', HIT - .02, -3, len=.06, out=.01, duck=1)
SM = [x for x in SM if x['t'] >= 0]; miss = {x['f'] for x in SM if not os.path.exists(f"{R}/sfx/{x['f']}.mp3")}; assert not miss, miss
json.dump({'bpm': 120, 'gain': .5, 'end': END, 'loop': True, 'sections': [{'t': 0, 'style': 'rest', 'chords': ['Bm']}], 'accents': [], 'samples': SM, 'stems': [{'f': 'out/fall/music.wav', 'db': 1.5, 'duck': 1}], 'duck_fx': .3, 'limit': -3,
           'punch': [[round(MACH, 2), 4], [round(K(100), 2), 2.5], [round(K(144), 2), 2.5]]}, open(f'{D}/score.json', 'w'), indent=0)
print('samples', len(SM), 'notes', sum(map(len, M.P.values())))
