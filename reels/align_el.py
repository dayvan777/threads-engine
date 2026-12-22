"""Word timings from ElevenLabs forced alignment on the finished voice track. Run: python3 align_el.py stories/<s>
More exact than align.py (which guesses from pauses). The network proxy adds the API key. Caption words that stand for several
spoken ones ("213" for "Two hundred and thirteen") are matched by the words around them."""
import sys, json, re, subprocess, difflib
d = sys.argv[1]; T = json.load(open(d + '/timing.json')); text = ' '.join(l['text'] for l in T['lines'])
r = subprocess.run(['curl', '-sS', '-m', '90', '-H', 'xi-api-key: proxy-injected', '-F', f'file=@{d}/audio/voice.wav', '--form-string', f'text={text}', 'https://api.elevenlabs.io/v1/forced-alignment'], capture_output=True, text=True)
j = json.loads(r.stdout); W = [w for w in j.get('words', []) if w['text'].strip()]
if not W: sys.exit('no alignment: ' + r.stdout[:300])
n = [len(l['text'].split()) for l in T['lines']]; assert sum(n) == len(W), (sum(n), len(W)); k = 0; norm = lambda x: re.sub(r'[^\w]', '', x).lower()
for l, m in zip(T['lines'], n):
    sp = W[k:k + m]; k += m; cp = (l.get('cap') or l['text']).split(); out = [None] * len(cp)
    for tag, a0, a1, b0, b1 in difflib.SequenceMatcher(None, [norm(w['text']) for w in sp], [norm(c) for c in cp], False).get_opcodes():
        if tag == 'equal':
            for a, b in zip(range(a0, a1), range(b0, b1)): out[b] = (sp[a]['start'], sp[a]['end'])
        elif b1 > b0:
            s, e = sp[a0]['start'], sp[max(a0, a1 - 1)]['end']; q = b1 - b0
            for i in range(q): out[b0 + i] = (s + (e - s) * i / q, s + (e - s) * (i + 1) / q)
    l['words'] = [{'w': c, 's': round(s, 3), 'e': round(e, 3)} for c, (s, e) in zip(cp, out)]
json.dump(T, open(d + '/timing.json', 'w'), indent=1, ensure_ascii=False); print(d, 'loss', round(j.get('loss', 0), 3))
for i, l in enumerate(T['lines']): print(i, ' '.join(f"{w['w']}@{w['s']:.2f}" for w in l['words']), '|', l['end'])
