"""Music and sound list of the reel "sieve": writes stories/sieve/score.json from the gate times (sim.json) and the voice (timing.json).
A minor clockwork while the machine runs, faster from gate to gate; each sign plays one note of a rising scale, each opened floor a run that tumbles down with the coins.
Colombia wins in C major with a cumbia, the eight ticks climb the same scale; then the clockwork starts again and the end runs into the beginning."""
import json, os, re
D = os.path.dirname(os.path.abspath(__file__)); G = json.load(open(f'{D}/sim.json'))['gates']; TM = json.load(open(f'{D}/timing.json'))['lines']; END = 64.6
w = lambda line, pat, end=False: next(x['e' if end else 's'] for x in TM[line]['words'] if re.match(pat, x['w']))
S, HIT, DROP, POST, BACK = [g['sign'] for g in G], w(9, 'Colombia') + .02, G[7]['open'], 57.2, 62.25
MAR, PIZ, GLO, BSN, TRE, ACC, CEL = 12, 45, 9, 70, 44, 21, 8
notes, drums = {}, []
def n(prog, t, key, vel, ln=.4): notes.setdefault((prog, ln), []).append([round(t, 4), int(key), int(max(1, min(127, vel)))])
def dr(t, key, vel): drums.append([round(t, 4), key, int(max(1, min(127, vel)))])
CH = {'Am': (45, [57, 60, 64, 69, 72, 76]), 'F': (41, [57, 60, 65, 69, 72, 77]), 'Dm': (38, [57, 62, 65, 69, 74, 77]), 'E7': (40, [56, 59, 64, 68, 71, 74]), 'C': (36, [55, 60, 64, 67, 72, 76]), 'G': (43, [55, 59, 62, 67, 71, 74]), 'G7': (43, [55, 59, 65, 67, 71, 77])}
SCALE = [72, 74, 76, 79, 81, 84, 86, 88]
def clock(t0, t1, chords, lv=1., thin=False):   # chords [(name, beats)]: oom-pah bass, marimba wheels, tick-tock
    nb = sum(b for _, b in chords); q = (t1 - t0) / nb; k = 0
    for name, beats in chords:
        r, v = CH[name]
        for b in range(beats):
            t = t0 + (k + b) * q; lo = r if b % 2 == 0 else (r + 7 if r < 43 else r - 5); n(PIZ, t, lo, (96 if b % 2 == 0 else 78) * lv); n(PIZ, t, lo + 12, (70 if b % 2 == 0 else 52) * lv)
            if b % 2: [n(PIZ, t, x, 54 * lv, .25) for x in v[2:5]]
            for h in range(2 if thin else 4):
                i = [0, 3, 2, 4, 3, 5, 2, 4, 1, 3, 2, 5, 4, 3, 2, 1][((b * 4 + h * (2 if thin else 1))) % 16]; n(MAR, t + h * q / (2 if thin else 4), v[i], ([74, 40, 56, 42][h] if not thin else [66, 48][h]) * lv, .22)
            dr(t, 76, 60 * lv); dr(t + q / 2, 77, 44 * lv)
            if b % 2 == 0: dr(t, 36, 74 * lv)
            else: dr(t, 37, 46 * lv)
        k += beats
    return q
def tumble(t0, lv=1.):   # the floor opens: a run falls with the coins and lands in the bass
    run = [88, 86, 84, 83, 81, 79, 77, 76, 74, 72, 71, 69, 68, 64]
    for j, x in enumerate(run): t = t0 + .03 + .62 * (j / len(run)) ** .82; n(MAR, t, x, (92 - 2 * j) * lv, .2); n(13, t, x, (62 - j) * lv, .2)
    n(PIZ, t0 + .68, 33, 118 * lv, .9); n(PIZ, t0 + .68, 45, 96 * lv, .9); dr(t0 + .68, 36, 104 * lv); dr(t0 + .68, 41, 84 * lv)
clock(0, S[0], [('Am', 4), ('F', 4), ('E7', 3)], .92)
PLAN = [[('Am', 4), ('F', 4), ('E7', 2)], [('Dm', 4), ('Am', 4), ('F', 4), ('E7', 2)], [('C', 4), ('G', 4), ('E7', 3)], [('C', 4), ('F', 4), ('E7', 3)], [('F', 4), ('G', 4)], [('Am', 4), ('F', 3), ('E7', 2)]]
for i, p in enumerate(PLAN): clock(S[i], S[i + 1], p, .92 + .03 * i)
three = w(8, '3') - .05; clock(S[6], three, [('G', 4), ('Am', 4), ('E7', 2)], 1.1)
# three flags left: only a heartbeat and one note for each of them
q = (S[7] - three) / 11
for b in range(11): t = three + b * q; dr(t, 41, 92 + 2 * b); dr(t + q * .32, 41, 60 + 2 * b); dr(t, 76, 40 + 2 * b)
for t, key in ((w(8, 'United'), 76), (w(8, 'Mexico'), 79), (w(8, 'Colombia'), 84)): n(CEL, t, key, 104, 1.6); n(GLO, t, key, 60, 1.6)
for key, v in ((55, 96), (59, 90), (62, 90), (65, 96), (67, 104), (79, 74)): n(TRE, S[7] + .06, key, v, round((DROP - S[7]) / 2 - .06, 2)); n(TRE, (S[7] + DROP) / 2, key, v + 20, round((DROP - S[7]) / 2, 2))   # the last gate
for i, g in enumerate(G):
    for p, v in ((GLO, 96), (CEL, 84)): n(p, g['sign'] + .06, SCALE[i], v, 1.6)
    n(GLO, g['sign'] + .06, SCALE[i] - 12, 50, 1.2); [n(BSN, g['sign'] + .06 + d, k, 84, .16) for d, k in ((0, 45), (.0, 57))]
    if i < 7: tumble(g['open'], .8 + .04 * i)
# Colombia: cumbia, 5 bars; it goes on more quietly under the poster
q = (POST - HIT) / 20; TUNE = [[(0, 79, .5), (.5, 76, .5), (1, 79, .5), (1.5, 84, 1), (2.5, 83, .5), (3, 81, .5), (3.5, 79, .5)], [(0, 74, .75), (.75, 76, .25), (1, 79, 1), (2.5, 74, .5), (3, 71, .5), (3.5, 74, .5)], [(0, 77, .5), (.5, 81, .5), (1, 84, 1), (2.5, 81, .5), (3, 79, .5), (3.5, 77, .5)], [(0, 79, .75), (.75, 77, .25), (1, 74, 1), (2.5, 71, .5), (3, 74, .5), (3.5, 77, .5)], [(0, 76, .5), (.5, 79, .5), (1, 84, 1.4)]]
def cumbia(t0, q, chords, lv, tune=None, skip=lambda t: False):
    k = 0
    for bar, (name, beats) in enumerate(chords):
        r, v = CH[name]
        for b in range(beats):
            t = t0 + (k + b) * q
            if skip(t + .02): continue
            for d, key, vel in ((0, 74, 78), (.5, 73, 62), (.75, 73, 70), (0, 70, 34), (.5, 70, 46)):
                if not skip(t + d * q): dr(t + d * q, key, vel * lv)
            if b == 0: dr(t, 36, 96 * lv)
            if b == 2: dr(t, 36, 84 * lv); dr(t + .5 * q, 62, 74 * lv)
            if b == 1: dr(t, 62, 82 * lv)
            if b == 3: dr(t, 64, 92 * lv); dr(t + .5 * q, 64, 82 * lv)
            if b in (0, 2, 3): lo = {0: r, 2: r + 7 if r < 43 else r - 5, 3: r + 4 if name in 'CFG' else r + 3}[b]; n(PIZ, t, lo, 112 * lv, .45); n(PIZ, t, lo + 12, 82 * lv, .45)
            if not skip(t + .5 * q): [n(ACC, t + .5 * q, x, 62 * lv, .16) for x in v[2:5]]
        if tune and bar < len(tune): [(n(ACC, t0 + (k + b0) * q, key, 84 * lv, round(ln * q * .95, 2)), n(MAR, t0 + (k + b0) * q, key, 62 * lv, .3)) for b0, key, ln in tune[bar]]
        k += beats
cumbia(HIT, q, [('C', 4), ('G', 4), ('F', 4), ('G', 4), ('C', 4)], 1., TUNE)
ticks = [w(9, 'Two') + .02, w(9, 'oceans') + .06, w(9, 'Amazon') + .02, w(9, 'desert') + .02, w(9, 'coral') + .02, w(9, 'volcanoes') + .02, w(9, 'glaciers') + .02, w(10, '8') + .02]
for i, t in enumerate(ticks): n(GLO, t, SCALE[i], 116, 1.6); n(CEL, t, SCALE[i], 100, 1.6); dr(t, 76, 70)
for d, key in ((0, 76), (0, 79), (0, 84), (0, 72)): n(CEL, ticks[7] + d, key, 92, 1.6)
pa, pb = w(11, 'Pause'), w(11, 'find') - .02; quiet = lambda t: pa - .01 <= t < pb   # she says "Pause": everything stops
cumbia(POST, (BACK - POST) / 9, [('F', 4), ('G', 4), ('C', 1)], .74, None, quiet)
clock(BACK, END, [('Dm', 2), ('E7', 3)], .95)
hush = lambda t, chords, bars=1, level=.9: {'t': round(t, 3), 'style': 'hush', 'chords': chords, 'bars': bars, 'level': level}
rest = lambda t: {'t': round(t, 3), 'style': 'rest', 'chords': ['Am']}
sections = [rest(0), hush(S[2], ['C', 'G'], (S[3] - S[2]) / 2 / 1.875, .7), hush(S[3], ['C', 'F'], (S[4] - S[3]) / 2 / 1.875, .75), hush(S[4], ['F', 'G'], (S[5] - S[4]) / 2 / 1.875, .8), hush(S[5], ['Am', 'E7'], (S[6] - S[5]) / 2 / 1.875, .85), hush(S[6], ['G', 'Am'], (three - S[6]) / 2 / 1.875, .9),
  hush(three, ['Dm', 'F'], (S[7] - three) / 2 / 1.875, 1.), {'t': S[7], 'style': 'hush', 'chords': ['G7'], 'bars': 1, 'level': 1.35}, rest(DROP), {'t': round(HIT, 3), 'style': 'triumph', 'chords': ['C'], 'bars': 1.18, 'level': 1.12}, hush(HIT + 4 * q, ['G', 'F', 'G', 'C'], 4 * q / 1.875, .9), rest(POST)]
hall = lambda t: round(t, 3)
samples = [{'f': 'chips_pour', 't': END - .80, 'from': .20, 'len': .80, 'db': -17, 'in': .5, 'out': .008}, {'f': 'chips_pour', 't': 0, 'from': 1.0, 'len': 3.0, 'db': -17, 'in': .008, 'out': 1.2}, {'f': 'chips_pour', 't': hall(G[0]['open'] + .30), 'from': 3.9, 'len': 1.5, 'db': -19, 'in': .1, 'out': .8}, {'f': 'chips_pour', 't': hall(G[1]['open'] + .32), 'from': 4.3, 'len': 1.0, 'db': -22, 'in': .08, 'out': .6}]
for i, g in enumerate(G):
    r = 1.04 - .035 * i; samples += [{'f': 'sign_flap', 't': hall(g['sign'] + .06 - .072 / r), 'db': -11 + .3 * i, 'rate': r, 'out': .3}, {'f': 'trapdoor', 't': hall(g['open'] - .18 / r), 'db': -10 + .5 * i, 'rate': r, 'len': 1.2, 'out': .4}]
mex, usa = sorted(o[0] for o in json.load(open(f'{D}/sim.json'))['out'] if o)[-2:]
samples += [{'f': 'ooh', 't': hall(w(2, 'Britain') + .10), 'db': -17, 'out': .8}, {'f': 'aww', 't': hall(w(6, 'Australia') + .35), 'len': 1.6, 'db': -19, 'out': .7}, {'f': 'snare_roll', 't': hall(DROP - 2.03), 'len': 2.03, 'db': -7, 'in': 1.2, 'out': .012, 'duck': .5},
  {'f': 'buzzer', 't': hall(mex + .06), 'len': .22, 'db': -20, 'out': .05}, {'f': 'buzzer', 't': hall(usa + .06), 'len': .34, 'db': -18, 'rate': .9, 'out': .08}, {'f': 'ooh', 't': hall(usa + .12), 'len': .52, 'db': -15, 'out': .10},
  {'f': 'coin_land', 't': hall(HIT - .062), 'db': 5, 'duck': 0}, {'f': 'cheer', 't': hall(HIT + .03), 'from': 1.1, 'len': 4.2, 'db': -11, 'in': .02, 'out': 3.0}, {'f': 'jackpot', 't': hall(ticks[7] + .02), 'len': 2.6, 'db': -17, 'out': 1.8}, {'f': 'cheer', 't': hall(ticks[7] + .05), 'from': 1.4, 'len': 2.0, 'db': -20, 'in': .1, 'out': 1.4}]
accents = [{'t': HIT, 'kind': 'cymbal', 'vel': 118}, {'t': HIT, 'kind': 'timp', 'note': 36}, {'t': HIT, 'kind': 'taiko'}, {'t': S[7] + .4, 'kind': 'roll', 't2': DROP - .02, 'note': 43}, {'t': ticks[7], 'kind': 'cymbal', 'vel': 84}, {'t': ticks[7], 'kind': 'timp', 'note': 36, 'vel': 104}, {'t': END, 'kind': 'revcym'}, {'t': 0, 'kind': 'timp', 'note': 45, 'vel': 96}]
json.dump({'bpm': 128, 'gain': .5, 'end': END + 1.4, 'loop': True, 'mute': [[round(DROP + .015, 3), round(HIT - .005, 3)], [round(pa - .03, 3), round(pb, 3)]], 'sections': sections, 'chimes': [{'prog': p, 'len': ln, 'at': sorted(v)} for (p, ln), v in sorted(notes.items())], 'drums': sorted(drums), 'drum_vol': 92,
  'mixer': {str(MAR): {'vol': 92, 'pan': 48, 'rev': 40}, '13': {'vol': 78, 'pan': 80, 'rev': 40}, str(PIZ): {'vol': 108, 'pan': 62, 'rev': 40}, str(GLO): {'vol': 74, 'pan': 74, 'rev': 90}, str(CEL): {'vol': 96, 'pan': 54, 'rev': 90}, str(BSN): {'vol': 80, 'pan': 40, 'rev': 40}, str(TRE): {'vol': 104, 'pan': 64, 'rev': 70}, str(ACC): {'vol': 86, 'pan': 82, 'rev': 40}}, 'share': [[13, ACC]],
  'accents': accents, 'samples': samples, 'stems': [{'f': 'out/sieve/foley.wav', 'db': 2.5, 'duck': 1}], 'duck_fx': .35, 'limit': -5}, open(f'{D}/score.json', 'w'), separators=(',', ':'))
print(len(drums), 'drum notes', sum(map(len, notes.values())), 'notes', os.path.getsize(f'{D}/score.json') // 1024, 'KB; beat', [round((b - a) / x, 3) for a, b, x in ((0, S[0], 11), (S[0], S[1], 10), (S[1], S[2], 14), (S[2], S[3], 11), (S[3], S[4], 11), (S[4], S[5], 8), (S[5], S[6], 9), (S[6], three, 10), (HIT, POST, 20), (BACK, END, 5))])
