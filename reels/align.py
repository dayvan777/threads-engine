"""Word timings for captions, from the real pauses in the voice. Run: python3 align.py stories/<s>
Each line is cut into phrases at punctuation; the longest pauses inside the line are the cuts; words share a phrase by length."""
import sys, json, re, numpy as np, wave
d = sys.argv[1]; T = json.load(open(d + '/timing.json')); w = wave.open(d + '/audio/voice.wav'); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float)
if w.getnchannels() == 2: a = a[::2]
h = int(sr * .01); env = np.sqrt(np.convolve(a ** 2, np.ones(3 * h) / 3 / h, 'same')[::h]); th = env.max() * .022
def weight(x): return len(re.sub(r'[^\w]', '', x)) + 1.5
for l in T['lines']:
    s, e = l['start'], l['end']; i0, i1 = int(s * 100), int(e * 100); q = env[i0:i1] < th; runs = []; k = 0
    while k < len(q):
        if q[k]:
            j = k
            while j < len(q) and q[j]: j += 1
            if j - k >= 7 and k > 5 and j < len(q) - 20: runs.append((j - k, s + k / 100, s + j / 100))
            k = j
        else: k += 1
    def phrases(t): return [p.split() for p in re.findall(r'[^.,?!:]+(?:[.,?!:](?=\d)[^.,?!:]+)*[.,?!:]*', t) if p.strip()]
    sp, cp = phrases(l['text']), phrases(l.get('cap') or l['text'])
    cuts = sorted(sorted(runs, reverse=True)[:len(sp) - 1], key=lambda r: r[1]); seg = []; x = s
    if len(sp) == len(cp) and len(cuts) == len(sp) - 1:
        for _, p, r in cuts: seg.append((x, p)); x = r
        seg.append((x, e))
    else: cp = [sum(cp, [])]; seg = [(s, e)]; print('! no match', l['text'], len(sp), len(cp), len(cuts))
    out = []
    for ws, (p, r) in zip(cp, seg):
        tot = sum(map(weight, ws)); acc = 0
        for x_ in ws: out.append({'w': x_, 's': round(p + (r - p) * acc / tot, 3), 'e': round(p + (r - p) * (acc + weight(x_)) / tot, 3)}); acc += weight(x_)
    l['words'] = out; print(' '.join(f"{o['w']}@{o['s']:.2f}" for o in out))
json.dump(T, open(d + '/timing.json', 'w'), indent=1, ensure_ascii=False)
