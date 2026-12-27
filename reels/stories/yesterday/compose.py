"""Music and sound list of the reel "yesterday": writes out/yesterday/music.wav and stories/yesterday/score.json.
Everything is one tune, "Auld Lang Syne" (traditional, printed 1799), F major. It runs forward as long as time does; when the film is wound back, and when the
plane lands seven hours before it left, it is played backwards. The nineteen flights are its first nineteen notes. Samoa goes to sleep to it as a lullaby,
yesterday hears it in the minor, and the two New Years, a day apart, get the same chorus twice: in F and, a day later, a tone higher in G. The last bar of G is
the C chord that leads home to F, so the end runs into the beginning."""
import json, os, random, re, sys
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(D)); sys.path.insert(0, R)
from quiz_band import Band, KIT
KIT.update(koto=(107, 1.05, -.25, .22), slide=(26, .95, .28, .18), uke=(24, .95, .22, .12), vln=(40, .80, -.1, .32), log=(-1, 1.05, -.2, .14), log2=(115, .95, .25, .16), vib=(11, .74, .2, .3), low=(48, .60, 0, .22), mbox=(10, .95, .1, .34), tub=(14, .58, 0, .35), whis=(78, .42, .15, .3), epi=(4, .72, .2, .18), hh=(-1, .9, .2, .08))
END = 56.4; TM = json.load(open(f'{D}/timing.json')); w = lambda l, pat, k=0: [x['s'] for x in TM['lines'][l]['words'] if re.match(pat, x['w'])][k]
CROSS, REW, GO0, GO1, FLIP, SEV, ARC, N19, SP0, SP1 = 3.46, 4.62, 8.72, 10.98, 14.36, w(2, '7'), 17.12, w(3, '19'), w(4, 'cross') - .2, w(4, 'line') + .35
NO, DREW, EVERY, PICK, SW0, SW1, PADIN, WENT, WOKE, SAT, FRI, NEV, HAP, LAW, PAID, BUT, SO = w(4, 'no'), w(4, 'drew'), w(4, 'Every'), w(4, 'picks'), 28.42, 29.72, 29.35, w(5, 'went'), w(5, 'woke'), w(5, 'Saturday'), w(6, 'Friday'), w(6, 'never'), w(6, 'happened'), w(6, 'law'), w(6, 'paid'), w(7, 'But'), w(8, 'So')
NY1, NY2, HOP0, HOP1, LIKE, FOL = w(8, 'New') + .02, w(8, 'all') - .06, w(8, 'fly') - .22, 48.92, w(9, 'Like'), w(9, 'follow')
M = Band(f'{R}/out/yesterday', END, cuts=[(REW, REW + .06), (HAP + .16, HAP + .62)]); n = M.n; rn = random.Random(7); T0 = .045

# ---------- the tune: (beats, key), in F, from the first strong beat; the upbeat stands at the end
V1 = [(1.5, 65), (.5, 65), (1, 65), (1, 69), (1.5, 67), (.5, 65), (1, 67), (1, 69), (1.5, 65), (.5, 65), (1, 69), (1, 72), (3, 74), (1, 74)]
CH = [(1.5, 72), (.5, 69), (1, 69), (1, 65), (1.5, 67), (.5, 65), (1, 67), (1, 74), (1.5, 72), (.5, 69), (1, 69), (1, 72), (3, 74), (1, 60)]
ALL = [60] + [k for _, k in V1] + [72, 69, 69, 65, 67, 65, 67, 69]
F, C7, Bb, Dm, Gm = (60, 65, 69), (60, 64, 67, 70), (62, 65, 70), (62, 65, 69), (62, 67, 70)
class Clock:
    def __init__(self, t0, lens): self.t = [t0]; [self.t.append(self.t[-1] + x) for x in lens]
    def __call__(self, b): i = min(max(int(b), 0), len(self.t) - 2); return self.t[i] + (b - i) * (self.t[i + 1] - self.t[i])
def tune(ck, b0, notes, parts, v=1.0, gate=.92, till=1e9, tr=0):
    b = b0
    for q, k in notes:
        a, e = ck(b), ck(b + q)
        if a < till - .02:
            for p, o, vel in parts: n(p, a, (min(e, till) - a) * gate, k + o + tr, vel * v * (1.05 if abs(b % 2) < .01 else .94))
        b += q
def groove(ck, b0, beats, roots, chords, v=1.0, till=1e9, tr=0, hat=True):   # a light polka-like step: bass on the beat, chord after it
    for i in range(beats):
        t, h, r, ch = ck(b0 + i), ck(b0 + i + .5), roots[i // 2 % len(roots)] + tr, chords[i // 2 % len(chords)]
        if t < till: n('bass', t, (h - t) * .9, r if i % 2 == 0 else r + (7 if r < 38 else -5), 110 * v); n('drm', t, .1, 36 if i % 2 == 0 else 38, (108 if i % 2 == 0 else 84) * v)
        if h < till: [n('uke', h, .14, k + tr, 78 * v) for k in ch]; n('pizz', h, .1, ch[0] + tr, 60 * v)
        if hat:
            for q in range(4):
                x = ck(b0 + i + q / 4)
                if x < till: n('hh', x, .05, 42, (52, 28, 42, 30)[q] * v)
LEAD = [('brass', 0, 88), ('str', 0, 92), ('glo', 12, 74), ('xyl', 12, 66)]
def boom(t, root, ch, v=1.0, cym=49): [n('brass', t, .7, k, 104 * v) for k in ch]; [n('hit', t, .5, k, 88 * v) for k in (ch[0] - 12, ch[1], ch[2])]; n('timp', t, 1.4, root + (12 if root < 36 else 0), 122 * v); n('taiko', t, .9, 40, 114 * v); n('bass', t, .5, root, 120 * v); n('drm', t, 1.6, cym, 92 * v); n('drm', t, .3, 36, 118 * v)

# ---------- 1. the hook: two bars of it, the third begins as the plane goes through the line; then the tape is stopped
bt = (CROSS - T0) / 8; H = Clock(T0, [bt] * 13); boom(T0, 41, (65, 69, 72), .82); tune(H, 0, V1, LEAD, 1, till=REW); groove(H, 0, 11, (41, 41, 36, 36, 41), (F, F, C7, C7, F), 1, till=REW)
[n('trem', H(b), bt * 4, k, 60) for b, ch in ((0, F), (4, C7)) for k in ch]; n('rev', CROSS - 1.3, 1.3, 60, 116); n('timp', CROSS, 1.1, 41, 100); n('drm', CROSS, 1.5, 57, 74); n('taiko', CROSS, .6, 38, 92); [n('glo', CROSS + .03 * j, .8, k, 92 - 5 * j) for j, k in enumerate((77, 81, 84, 89, 93, 96))]; [n('hit', CROSS, .4, k, 66) for k in (53, 65, 69)]
back = [k for _, k in V1[:11]][::-1]
for j, k in enumerate(back): t = REW + .06 + .70 * (j / 11) ** .9; n('whis', t, .06, k + 12, 92); n('pizz', t, .06, k + 12, 84); n('cel', t, .06, k + 12, 80)
# ---------- 2. Tokyo on the koto, the flight, Los Angeles on the slide guitar
A = Clock(5.42, [(GO0 - 5.42) / 7] * 7 + [(GO1 - GO0) / 5] * 5 + [(FLIP - GO1) / 7] * 7); n('timp', 5.42, .6, 41, 96); n('drm', 5.42, .8, 49, 58)
tune(A, 0, [(1.5, 65), (.5, 65), (1, 65), (1, 69), (1.5, 67), (.5, 65), (.5, 67), (.5, 69)], [('koto', 0, 122), ('koto', 12, 78), ('pizz', 0, 60)]); groove(A, 0, 7, (41, 41, 36, 36), (F, F, C7, C7), .80)
for j in range(4): n('koto', A(3) + j * .055, .3, (84, 81, 77, 74)[j], 62)
RUN = (53, 57, 60, 62, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89, 86, 84, 81, 79, 77)
for j, k in enumerate(RUN): t = A(7) + (GO1 - A(7)) * j / len(RUN); n('harp', t, .16, k, 78 + 2 * min(j, 14)); n('mar', t, .1, k, 74); n('pizz', t, .08, k, 72)
[n('trem', GO0, GO1 - GO0, k, 66) for k in (58, 62, 65)]; [n('bass', A(7 + i), .3, (34, 34, 36, 36, 36)[i], 96) for i in range(5)]; [n('drm', A(7 + i / 2), .06, 42, 56) for i in range(10)]; n('rev', GO1 - 1.2, 1.2, 60, 92)
tune(A, 12, [(1.5, 65), (.5, 65), (1, 69), (1, 72), (2, 74), (1, 74)], [('slide', 0, 122), ('slide', -12, 70), ('epi', 0, 74)]); groove(A, 12, 7, (41, 41, 34, 36), (F, F, Bb, C7), .84); [n('drm', A(12 + i), .1, 39, 86) for i in (1, 3, 5)]; n('drm', GO1, .8, 49, 60); n('timp', GO1, .5, 41, 92)
# ---------- 3. the pass turns over; seven notes of the tune, backwards, one for each hour
[n('trem', FLIP, SEV - FLIP, k, 62) for k in (58, 64, 67)]; n('rev', SEV - .9, .9, 60, 96)
for j, k in enumerate((74, 72, 69, 67, 65, 62, 60)): t = SEV + .02 + j * .150; n('xyl', t, .12, k + 12, 104); n('pizz', t, .12, k, 108); n('clar', t, .13, k, 78); n('mar', t, .12, k, 96); n('drm', t, .05, 76 if j % 2 == 0 else 77, 82); n('bass', t, .1, 48 - j * 2, 82)
n('timp', SEV + 1.08, .7, 41, 108); n('taiko', SEV + 1.08, .5, 41, 92); [n('hit', SEV + 1.08, .3, k, 74) for k in (53, 57, 60)]; [n('low', SEV + 1.08, .9, k, 58) for k in (41, 53)]
# ---------- 4. nineteen planes, nineteen notes
for j, k in enumerate(ALL[:18]): t = 17.22 + (N19 - .10 - 17.22) * j / 18; v = 74 + 2.6 * j; n('xyl', t, .10, k + 12, v); n('pizz', t, .09, k, v); n('glo', t, .3, k + 12, v * .8); n('drm', t, .04, 42, 50 + 2 * j)
[n('trem', 17.2, N19 - 17.2, k, 60) for k in (60, 65, 69)]; [n('taiko', 17.22 + i * .43, .3, 40, 80 + 8 * i) for i in range(4)]; n('rev', N19 - 1.3, 1.3, 60, 118); boom(N19, 41, (65, 69, 72, 77), .96); n('glo', N19, .8, ALL[18] + 24, 100)
Q = Clock(N19, [.43] * 4); groove(Q, 1, 2, (41, 36), (F, C7), .84); n('bass', Q(3), .3, 36, 100)
# ---------- 5. the spark runs along the rope; the rope goes slack; nobody signed
GL = [k for o in range(4) for k in (53 + 12 * o, 55 + 12 * o, 57 + 12 * o, 60 + 12 * o, 62 + 12 * o)] + [101]
for j, k in enumerate(GL): t = SP0 + (SP1 - SP0) * j / (len(GL) - 1); n('harp', t, .3, min(k, 101), 74 + 2 * j); n('glo', t, .3, k, 48 + 2 * j) if j > 6 else None
[n('low', SP0, SP1 - SP0 + .3, k, 66) for k in (41, 48)]; [n('choir', SP0, SP1 - SP0 + .3, k, 62) for k in (60, 65, 69)]; n('tub', SP1, .7, 77, 88); n('timp', SP1, .5, 41, 80)
for j, (k, d) in enumerate(((65, .24), (64, .24), (63, .24), (62, .24), (61, .20))): t = NO + .02 + j * .262; n('clar', t, d, k, 88); n('pizz', t, .12, k, 100); n('bass', t, .16, k - 24, 100); n('drm', t + .131, .05, 37, 62)
ST = DREW + .10; n('timp', ST, .7, 36, 118); n('taiko', ST, .5, 38, 110); [n('hit', ST, .3, k, 90) for k in (48, 58, 64)]; n('drm', ST, .2, 36, 112); n('pizz', ST + .38, .12, 60, 92); n('pizz', ST + .52, .12, 53, 96)
# ---------- 6. four countries, four chords; Kiribati pulls
CARD = [EVERY + .04, EVERY + .64, PICK + .12, w(5, 'switched') - .02]
for t, r, ch in zip(CARD[:3], (41, 38, 34), ((65, 69, 72), (62, 65, 69), (62, 65, 70))): [n('brass', t, .22, k, 88) for k in ch]; [n('glo', t + .02 * j, .4, k + 12, 82) for j, k in enumerate(ch)]; n('bass', t, .22, r, 112); n('drm', t, .1, 36, 104); n('taiko', t, .2, 42, 74)
for i in range(4): n('uke', EVERY + .04 + .30 * i + .15, .1, 65, 60); n('drm', EVERY + .04 + .30 * i + .15, .05, 42, 50)
for j in range(12): t = PICK - .28 + j * .070; n('trem', t, .08, 58 + j, 60 + 4 * j); n('drm', t, .05, 38, 40 + 5 * j)
[n('trem', PICK + .56, .5, k, 80) for k in (64, 67, 70, 72)]
# ---------- 7. down to Samoa; hollow logs; the rope goes over the island and the chord turns
for j in range(22): k = (89, 86, 84, 81, 79, 77, 74, 72, 69, 67, 65, 62, 60, 57, 55, 53, 50, 48, 45, 43, 41, 38)[j]; t = 26.72 + 1.05 * (j / 22) ** .9; n('harp', t, .1, k, 88 - j); n('pizz', t, .07, k, 70)
[n('trem', 26.7, 1.75, k, 58) for k in (50, 57, 62)]; n('low', 26.7, 1.75, 38, 70)
def logs(a, b, v=1.0, step=.1075):   # the wooden slit drums of the island
    i = 0
    while a + i * step < b - .02:
        t = a + i * step; s = (1, 0, .6, 1, 0, .7, .9, 0)[i % 8]
        if s: n('log', t, .06, (76, 77, 77, 76, 76, 77, 76, 77)[i % 8], 104 * s * v); n('log2', t, .1, (67, 62, 62, 67, 67, 62, 65, 62)[i % 8], 96 * s * v)
        if i % 4 == 0: n('taiko', t, .2, 43, 78 * v); n('cong', t, .1, 64, 84 * v)
        i += 1
logs(27.28, SW1 - .1); [n('trem', SW0, SW1 - SW0, k, 70) for k in (55, 60, 64, 70)]; n('rev', SW1 - 1.35, 1.35, 60, 124); [n('timp', SW1 - .44 + q * .073, .08, 48, 50 + 11 * q) for q in range(6)]; n('hit', CARD[3], .3, 60, 90); [n('brass', CARD[3], .2, k, 86) for k in (60, 64, 67)]
boom(SW1, 41, (65, 69, 72, 77), .86)
# ---------- 8. the lullaby, a tooth of the comb for every step; it is torn off twice
for t, d, k in ((WENT - .14, .62, 72), (WENT + .33, .22, 69), (WENT + .55, .44, 69), (WENT + .99, .50, 65), (WENT + 1.42, 1.0, 67)):
    n('mbox', t, d, k + 12, 104); n('cel', t, d, k + 12, 74); n('vib', t, d, k, 44)
[n('low', SW1 + .35, WOKE - SW1 - .45, k, 52) for k in (41, 53, 57)]; [n('mbox', WENT - .14 + i * .47, .4, k, 64) for i, k in enumerate((65, 60, 64, 58))]
n('pizz', WOKE + .02, .1, 60, 96); n('rev', SAT - .9, .9, 60, 108); [n('brass', SAT, .35, k, 100) for k in (60, 65, 69, 77)]; n('timp', SAT, .7, 41, 112); n('drm', SAT, 1.2, 49, 80); [n('glo', SAT + j * .04, .6, k, 92) for j, k in enumerate((77, 81, 84, 89))]; n('bass', SAT, .4, 41, 116); [n('uke', SAT + .30 + .15 * j, .12, k, 72) for j, k in enumerate((69, 72, 77))]
# ---------- 9. the Friday: a slow drum, a stamp, nothing
for i, t in enumerate((FRI, FRI + .46, FRI + .92, FRI + 1.38)): n('timp', t, .4, 38, 84 + 8 * i); n('low', t, .44, 38, 74); n('pizz', t + .23, .1, (62, 65, 64, 61)[i], 88); n('drm', t, .1, 36, 80)
[n('trem', FRI, NEV - FRI, k, 52 + 12 * i) for i, k in enumerate((62, 65, 68))]; n('rev', NEV - 1.0, 1.0, 60, 104)
SL = NEV + .05; boom(SL, 38, (62, 65, 68), .9, 57)
# ---------- 10. pay day
PB = (PAID - .02 - (LAW + .02)) / 4; Y = Clock(LAW + .02, [PB] * 7); groove(Y, 0, 6, (41, 34, 36), (F, Bb, C7), .92); tune(Y, 0, [(1.5, 65), (.5, 65), (1, 65), (1, 69), (1.5, 67), (.5, 65)], [('clar', 0, 96), ('mar', 0, 88), ('banjo', 0, 66)], 1)
[n('hit', PAID, .3, k, 82) for k in (55, 60, 64)]; n('timp', PAID, .4, 48, 100); [n('glo', PAID + .03 * j, .5, k, 90) for j, k in enumerate((79, 84, 88, 91))]
# ---------- 11. the island next door: the same tune in the minor, on one violin
N = Clock(BUT + .02, [(SO - .06 - BUT) / 8] * 8); tune(N, 0, [(1.5, 62), (.5, 62), (1, 62), (1, 65), (1.5, 64), (.5, 62), (1, 64), (1, 65)], [('vln', 0, 112), ('whis', 12, 40), ('cel', 12, 52)], .95, .98)
for b, r, ch in ((0, 38, (57, 62, 65)), (4, 33, (57, 61, 64))): [n('trem', N(b), N(b + 4) - N(b), k, 56) for k in ch]; n('low', N(b), N(b + 4) - N(b), r + 12, 64); n('bass', N(b), .8, r, 92); n('bass', N(b + 2), .6, r, 76)
for b in range(8): n('drm', N(b), .04, 76 if b % 2 == 0 else 77, 58); n('harp', N(b + .5), .3, (62, 65, 69, 65, 61, 64, 69, 64)[b], 58)
# ---------- 12. two New Years: the chorus in F, a roll of drums over the water, and the same chorus in G, a day later
[n('timp', SO + .02 + q * .075, .08, 48, 40 + 4 * q) for q in range(11)]; [n('drm', SO + .02 + q * .0375, .04, 38, 24 + 2.4 * q) for q in range(22)]; [n('trem', SO, NY1 - SO, k, 64) for k in (60, 64, 67, 70)]; n('rev', NY1 - 1.35, 1.35, 60, 126)
bt1 = (HOP0 + .02 - NY1) / 3.5; X = Clock(NY1, [bt1] * 5); boom(NY1, 41, (65, 69, 72, 77), .58); tune(X, 0, CH, LEAD + [('fid', 0, 72)], .95, till=HOP0 + .1); groove(X, 0, 4, (41, 41), (F, F), 1, till=HOP0 + .1); [n('choir', NY1, HOP0 - NY1, k, 78) for k in (65, 69, 72)]
r0, r1 = HOP0 + .10, NY2; [n('trem', r0, r1 - r0, k, 54 + 5 * i) for i, k in enumerate((57, 62, 66, 69, 72))]; logs(r0, r1 - .5, .8)
for j in range(16): n('harp', r0 + (r1 - r0) * j / 16, .16, (62, 66, 69, 72, 74, 78, 81, 84)[j % 8] + (0 if j < 8 else 2), 66 + 2 * j)
[n('drm', r1 - .62 + q * .0385, .04, 38, 24 + 3.8 * q) for q in range(16)]; [n('timp', r1 - .46 + q * .077, .08, 50, 44 + 8 * q) for q in range(6)]; n('rev', NY2 - 1.35, 1.35, 60, 127)
Z = Clock(NY2, [(END - NY2) / 16] * 16); boom(NY2, 43, (67, 71, 74, 79), 1.0); [n('choir', NY2, Z(4) - NY2, k, 80) for k in (67, 71, 74)]
G, D7, C = (59, 62, 67), (60, 62, 66, 69), (60, 64, 67)
b = 0
for q, k in CH: [n(p, Z(b), (Z(b + q) - Z(b)) * .92, k + o + (2 if b < 15 else 0), v * (1.05 if b < 4 else .90)) for p, o, v in LEAD + [('fid', 0, 74)]]; b += q
groove(Z, 0, 15, (43, 43, 38, 38, 43, 43, 36, 36), (G, G, D7, D7, G, G, C, C), .95); [n('drm', Z(i), .1, 39, 78) for i in (1, 3, 5, 7, 9, 11, 13)]; n('bass', Z(15), .36, 36, 108); [n('uke', Z(15.5), .12, k, 76) for k in (60, 64, 67, 70)]
for q in range(4): n('drm', Z(15 + q / 4), .06, (38, 38, 41, 41)[q], 60 + 14 * q)
n('rev', END - 1.1, 1.05, 60, 74)
M.save(f'{R}/out/yesterday/music.wav', TM['lines'], swells=[(REW + .8, 5.6, 1.1), (SW1, SW1 + .9, 1.15), (NY1, NY1 + 1.0, 1.15), (NY2, NY2 + 1.0, 1.15), (55.2, END, 1.12)],
       sections=[(0, 3.4, 'hook'), (3.46, 4.6, 'cross'), (4.68, 5.4, 'rewind'), (5.42, 8.7, 'tokyo'), (8.72, 10.9, 'flight'), (10.98, 14.3, 'la'), (15.1, 16.9, 'seven'), (17.2, 18.9, 'nineteen'), (18.94, 20.2, 'n19'), (20.5, 21.9, 'spark'), (22.1, 24.2, 'treaty'), (24.4, 26.6, 'sides'), (26.7, 28.4, 'dive'), (28.4, 29.7, 'switch'), (29.8, 32.1, 'lullaby'), (33.0, 34.3, 'saturday'), (34.4, 36.2, 'friday'), (36.2, 37.2, 'never'), (37.5, 40.3, 'pay'), (40.4, 44.6, 'minor'), (45.5, 47.0, 'ny1'), (47.1, 49.4, 'hop'), (49.5, 51.0, 'ny2'), (51.1, 56.4, 'cta')])

# ================= the sounds
SM = []; s = lambda f, t, db, **o: SM.append(dict(f=f, t=round(t, 3), db=db, **o))
s('jet_by', CROSS - 1.75, -11, len=3.0, out=.5, duck=.55); s('whoosh', CROSS - .55, -9, duck=.5, out=.3); s('sand_wind', T0, -21, len=2.4, out=.5, duck=.5, **{'from': .8}); s('page_flip', T0, -12, duck=.5)
s('marker', w(0, '2027') + .12, -8, duck=.5); s('marker', w(0, '2026') + .10, -8, duck=.5, rate=1.08); s('box_note', CROSS, -14, len=1.1, out=.5, duck=.5, rate=1.5)
s('rewind', REW - .02, -7, len=.86, out=.05, duck=.4, **{'from': .22}); s('swoosh', REW + .1, -13, duck=.5, rate=1.1, pan=-.3)
s('pop', w(1, 'Tokyo'), -14, duck=.5); s('relay', w(1, '12:50') - .02, -18, duck=.5, rate=1.3); s('jet_by', GO0 - .55, -11, len=3.2, out=.7, duck=.5, rate=1.12, **{'from': .5}); s('tyre_chirp', GO1 - .04, -10, duck=.5); s('touchdown', GO1, -13, len=.7, out=.4, duck=.5); s('pop', w(1, 'Los') - .02, -14, duck=.5, rate=.88)
s('page_flip', FLIP - .02, -9, duck=.45, rate=.9); s('whoosh', FLIP - .1, -18, duck=.55, out=.3, rate=1.2); [s('tick', SEV + .02 + j * .150, -13, duck=.5, rate=1.1 - .03 * j, pan=round(.35 - .1 * j, 2)) for j in range(7)]; s('stamp_slam', SEV + 1.06, -19, duck=.5)
s('swoosh', 16.72, -11, duck=.5, pan=.2); [s('swoosh', 17.24 + j * .42, -16, duck=.5, rate=1.05 + .07 * j, pan=(-.5, .4, -.2, .5)[j]) for j in range(4)]; s('jet_by', 17.5, -19, len=2.6, out=.8, duck=.5, rate=1.25, **{'from': .6}); s('ship_horn', N19, -26, len=.8, out=.4, duck=.6, rate=1.5)
s('whoosh', 20.25, -12, duck=.55, out=.3); s('shadow_rush', SP0 - .1, -15, len=1.3, out=.35, duck=.5, rate=1.6, **{'from': 1.2}); s('box_note', SP1, -11, len=1.2, out=.5, duck=.5, rate=1.8)
s('page_flip', NO - .30, -12, duck=.5); s('rope_creak', 22.62, -14, len=1.2, out=.4, duck=.5, rate=.8); s('stamp_slam', DREW + .06, -4, duck=.35)
[s('tile_clack', t, -9, duck=.5, rate=1 + .05 * j, pan=round(-.45 + .3 * j, 2)) for j, t in enumerate(CARD)]; s('rope_creak', PICK - .34, -6, len=1.25, out=.3, duck=.45, rate=1.1); s('whoosh', PICK - .1, -12, duck=.55, out=.3)
s('whoosh', 26.50, -12, duck=.5, out=.3, rate=.9); s('waves', 27.6, -22, len=9.6, out=1.0, duck=.5, **{'in': 1.0}); s('rope_creak', SW0 - .05, -5, duck=.4, len=1.4, out=.3, rate=.92); s('moon_pass', SW0 + .25, -10, len=1.7, out=.5, duck=.5, rate=1.15); s('slot_thud', SW1 - .02, -9, len=.8, out=.5, duck=.45)
s('whoosh', 29.28, -13, duck=.55, out=.3, rate=1.1); s('latch', 29.92, -10, duck=.5); s('crickets', 30.4, -20, len=1.85, out=.12, duck=.4, **{'in': .5, 'from': .6}); [s('relay', WENT + i * .16, -23, duck=.5, rate=1.25 - .05 * i, pan=(-.4, .1, .4, 0)[i]) for i in range(4)]
s('page_tear', WOKE - .02, -5, duck=.4); s('rooster', WOKE + .10, -15, len=1.35, out=.35, duck=.45, pan=.3); s('page_tear', SAT - .42, -5, duck=.4, rate=1.08); s('swoosh', SAT + .1, -14, duck=.5, rate=.9)
s('stamp_slam', NEV + .03, -2, duck=.3); s('crumple', HAP + .14, -4, duck=.3); s('swoosh', HAP + .60, -10, duck=.5, rate=1.15); s('glug', 37.32, -15, len=.6, out=.2, duck=.5)
s('page_flip', 37.42, -12, duck=.5); [s('marker', 37.70 + i * .09, -19, len=.12, out=.03, duck=.5, rate=1.25 + .05 * i) for i in range(5)]; s('stamp_slam', PAID - .02, -5, duck=.35, rate=1.1); s('coin_land', PAID + .06, -10, duck=.5, len=1.0, out=.3)
s('whoosh', 39.95, -12, duck=.55, out=.3, rate=.9); s('waves', 40.4, -22, len=10.6, out=.7, duck=.5, **{'in': .6, 'from': 2}); s('pop', BUT, -14, duck=.5); s('pop', w(7, 'American') + .30, -12, duck=.5, rate=.85)
s('latch', SO + .30, -11, duck=.5); s('latch', SO + .42, -11, duck=.5, rate=1.1); s('whoosh', SO - .05, -13, duck=.55, out=.3)
s('firework_one', NY1 - .42, -12, duck=.4, len=2.2, out=.5, pan=-.3); s('fireworks', NY1 - .05, -13, len=2.4, out=.8, duck=.45, pan=-.2); s('joy_far', NY1 + .10, -14, len=2.2, out=1.0, duck=.5, **{'in': .08}); s('page_tear', NY1 - .10, -12, duck=.4, pan=-.3); s('page_tear', NY1 - .06, -14, duck=.4, pan=.3, rate=1.1)
s('prop_by', HOP0 - .1, -6, len=2.5, out=.5, duck=.45); s('tyre_chirp', HOP1 + .02, -13, duck=.5, rate=1.15, pan=.3)
s('firework_one', NY2 - .42, -7, duck=.4, len=2.2, out=.5, pan=.3); s('fireworks', NY2 - .05, -8, len=2.6, out=1.0, duck=.45, pan=.2, **{'from': .8}); s('cheer', NY2 + .02, -14, len=1.9, out=.9, duck=.5, **{'in': .08}); s('page_tear', NY2 - .10, -8, duck=.4, pan=-.3); s('page_tear', NY2 - .06, -10, duck=.4, pan=.3, rate=1.1)
s('whoosh', 50.62, -9, duck=.5, out=.4, rate=.85); s('swoosh', 51.6, -14, duck=.5); s('pop', w(9, 'same'), -13, duck=.5); s('pop', w(9, 'same') + .22, -13, duck=.5, rate=.86)
s('pop', LIKE + .1, -9, duck=.4, rate=1.1); s('key_press', FOL + .15, -9, duck=.4); s('page_flip', END - 1.12, -11, duck=.5); s('sand_wind', END - 1.9, -21, len=1.86, out=.05, duck=.5, **{'in': .5, 'from': .2})
json.dump({'bpm': 100, 'gain': .5, 'end': END, 'loop': True, 'sections': [{'t': 0, 'style': 'rest', 'chords': ['F']}], 'accents': [], 'samples': SM, 'stems': [{'f': 'out/yesterday/music.wav', 'db': 1.5, 'duck': 1}], 'duck_fx': .3, 'limit': -3,
           'punch': [[CROSS, 2], [round(SEV + 1.08, 2), 2], [round(N19, 2), 3], [round(ST, 2), 3], [SW1, 3], [round(SAT, 2), 2.5], [round(SL, 2), 3], [round(PAID, 2), 2.5], [round(NY2, 2), 3]]}, open(f'{D}/score.json', 'w'), indent=0)
print('samples', len(SM), 'notes', sum(map(len, M.P.values())))
