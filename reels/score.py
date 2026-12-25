"""Generic orchestral score from stories/<name>/score.json, rendered with FluidSynth (FluidR3 GM samples).
usage: python score.py stories/<name>  -> out/<name>/score.wav, out/<name>/hits.wav

score.json:
  bpm            tempo
  sections       [{t, style, chords: ["Em","C",...], bars: 1}]   styles: wonder | pulse | tension | hush | triumph | resolve | spanish | rest (silence)
                 a section can carry a tune: mel: ["M1", "M2"] (names from phrases, one a bar), lead: GM program or list, mvel, oct: semitones, mbars
  phrases        {"M1": [[beat, midi, beats], ...]}   one bar of a tune, stretched with the bars of its section
  chimes         [{prog: 9, len: 1.6, at: [[t, midi, velocity], ...]}]
  drums          [[t, GM drum key, velocity], ...]
  accents        [{t, kind}]  kinds: timp | taiko | roll (t..t2) | cymbal | revcym (peak at t) | stab
  motif          {notes: [[beat, midi, beats], ...], at: [t, ...], lead: GM program}
  end            seconds; everything fades out by then
"""
import json, os, re, subprocess, sys
import mido

story = sys.argv[1].rstrip('/'); name = os.path.basename(story)
OUT = f"out/{name}"; os.makedirs(OUT, exist_ok=True)
SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
cfg = json.load(open(f"{story}/score.json"))
meta = json.load(open(f"{OUT}/meta.json"))
# scene/score authored against timing_authored.json? map those times onto the current voice timing
if os.path.exists(f"{story}/timing_authored.json"):
    TA, TN = json.load(open(f"{story}/timing_authored.json")), json.load(open(f"{story}/timing.json"))
    XA = [0] + [x for l in TA["lines"] for x in (l["start"], l["end"])]; XN = [0] + [x for l in TN["lines"] for x in (l["start"], l["end"])]
    XA.append(XA[-1] + 30); XN.append(XN[-1] + 30)
    def warp(x):
        i = 1
        while i < len(XA) - 1 and x > XA[i]: i += 1
        return XN[i - 1] + (x - XA[i - 1]) / ((XA[i] - XA[i - 1]) or 1) * (XN[i] - XN[i - 1])
    for sec in cfg["sections"]: sec["t"] = warp(sec["t"])
    for a in cfg.get("accents", []):
        a["t"] = warp(a["t"])
        if "t2" in a: a["t2"] = warp(a["t2"])
    if "motif" in cfg: cfg["motif"]["at"] = [warp(x) for x in cfg["motif"]["at"]]
    if "end" in cfg: cfg["end"] = warp(cfg["end"])
BPM = cfg.get("bpm", 100); SPB = 60 / BPM; BAR = 4 * SPB; TPB = 480
END = cfg.get("end", meta["duration"] + 1)

PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def chord(sym):
    m = re.match(r'([A-G])([b#]?)(m|sus|7|m7|maj7)?$', sym)
    root = PC[m[1]] + {'b': -1, '#': 1, '': 0}[m[2]]; q = m[3] or ''
    iv = {'': [0, 4, 7], 'm': [0, 3, 7], 'sus': [0, 5, 7], '7': [0, 4, 10], 'm7': [0, 3, 10], 'maj7': [0, 4, 11]}[q]
    bass = 36 + (root % 12)
    if bass > 43: bass -= 12
    tones = sorted(((60 + (root + i) % 12) if (60 + (root + i) % 12) >= 58 else (72 + (root + i) % 12)) for i in iv)
    return bass, tones

class Song:
    def __init__(self): self.ev = []
    def program(self, ch, prog, vol=100, pan=64, rev=60):
        for c, v in ((None, prog), (7, vol), (10, pan), (91, rev)):
            self.ev.append((0, mido.Message('program_change', channel=ch, program=v) if c is None else mido.Message('control_change', channel=ch, control=c, value=v)))
    def note(self, ch, t, dur, n, vel):
        if t >= END: return
        dur = min(dur, END + 1.5 - t)
        self.ev += [(t, mido.Message('note_on', channel=ch, note=int(n), velocity=max(1, min(127, int(vel))))),
                    (t + dur, mido.Message('note_off', channel=ch, note=int(n), velocity=0))]
    def cc(self, ch, t, c, v): self.ev.append((t, mido.Message('control_change', channel=ch, control=c, value=int(max(0, min(127, v))))))
    def ramp(self, ch, t0, t1, v0, v1, c=11, steps=24):
        for i in range(steps + 1): self.cc(ch, t0 + (t1 - t0) * i / steps, c, v0 + (v1 - v0) * i / steps)
    def save(self, path):
        mid = mido.MidiFile(ticks_per_beat=TPB); tr = mido.MidiTrack(); mid.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM))); last = 0
        for t, m in sorted(self.ev, key=lambda e: (e[0], e[1].type == 'note_on')):
            tick = int(round(t / SPB * TPB)); tr.append(m.copy(time=tick - last)); last = tick
        mid.save(path)

def render(mid, wav, gain):
    subprocess.run(["fluidsynth", "-ni", "-g", str(gain), "-r", "44100", "-F", wav, SF2, mid], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

STR, PIZZ, CELLO, HARP, LEAD, HORN, TIMP, BASS, GTR = 0, 1, 2, 3, 4, 5, 6, 7, 8
s = Song()
s.program(STR, 48, 92, 64, 90); s.program(PIZZ, 45, 92, 44, 60); s.program(CELLO, 42, 96, 80, 60)
s.program(HARP, 46, 88, 36, 80); s.program(LEAD, cfg.get("motif", {}).get("lead", 0), 84, 70, 70)
s.program(HORN, 60, 92, 84, 90); s.program(TIMP, 47, 112, 64, 70); s.program(BASS, 43, 90, 64, 50)
s.program(GTR, 24, 100, 54, 50)  # nylon guitar
s.cc(STR, 0, 11, 100); s.cc(HORN, 0, 11, 100)

def pad(t0, d, ch_, vel, ch=STR):
    b, tones = ch_
    for n in tones: s.note(ch, t0, d - .05, n, vel)
    s.note(ch, t0, d - .05, b + 12, vel * .9)

VOICES, FREE, NOW = {48: STR, 60: HORN}, [10, 11, 12, 13, 14, 15] + ([] if cfg.get("motif") else [LEAD]), {}
def solo(prog, t):   # a channel for every solo instrument; those listed together in cfg.share take turns on one channel
    key = next((tuple(g) for g in cfg.get("share", []) if prog in g), prog)
    if key not in VOICES: VOICES[key] = FREE.pop(0)
    ch = VOICES[key]
    if prog not in (48, 60) and NOW.get(ch) != prog:
        v = cfg.get("mixer", {}).get(str(prog), {}); at = max(0, t - .03) if ch in NOW else 0; NOW[ch] = prog; s.ev.append((at, mido.Message('program_change', channel=ch, program=prog)))
        for c, x in ((7, v.get("vol", 96)), (10, v.get("pan", 64)), (91, v.get("rev", 80))): s.cc(ch, at, c, x)
    return ch

for si, sec in enumerate(cfg["sections"]):
    nxt = cfg["sections"][si + 1]["t"] if si + 1 < len(cfg["sections"]) else END
    bars = sec.get("bars", 1); st = sec["style"]; t0 = sec["t"]; i = 0
    while t0 < nxt - .05:
        c = sec["chords"][i % len(sec["chords"])]; b, tones = chord(c)
        d = min(bars * BAR, nxt - t0); lvl = sec.get("level", 1.0)
        n8 = int(round(d / (SPB / 2)))
        if st == "wonder":
            pad(t0, d, (b, tones), 52 * lvl)
            for k in range(n8):
                seq = [b + 12, tones[0], tones[1], tones[2], tones[0] + 12, tones[2], tones[1], tones[0]]
                s.note(HARP, t0 + k * SPB / 2, SPB * 1.5, seq[k % 8], (62 - (k % 4) * 4) * lvl)
            s.note(BASS, t0, d - .1, b, 60 * lvl)
        elif st in ("pulse", "tension"):
            ten = st == "tension"; grow = 1 + .06 * i
            pad(t0, d, (b, tones), (58 if ten else 48) * lvl * grow)
            pat = [tones[0], tones[1], tones[2], tones[1]]
            for k in range(n8): s.note(PIZZ, t0 + k * SPB / 2, SPB / 2, pat[k % 4] - 12, ((76 if ten else 64) + (8 if k % 2 == 0 else 0)) * lvl * grow)
            if ten:
                for k in (0, 1.5, 2.5):
                    if k * SPB < d: s.note(CELLO, t0 + k * SPB, SPB * .45, b + 12, 88 * lvl * grow)
                s.note(TIMP, t0, SPB, b if b >= 36 else b + 12, (70 + i * 6) * lvl)
            s.note(BASS, t0, d - .1, b, 70 * lvl)
        elif st == "rest": pass
        elif st == "hush":
            pad(t0, d, (b, tones), 46 * lvl); s.note(BASS, t0, d - .1, b, 55 * lvl)
        elif st in ("triumph", "resolve"):
            tr = st == "triumph"
            pad(t0, d, (b, tones), (84 if tr else 76) * lvl)
            for n in tones[:2]: s.note(HORN, t0, d - .1, n - 12, (76 if tr else 68) * lvl)
            s.note(BASS, t0, d - .1, b, 84 * lvl); s.note(CELLO, t0, d - .1, b + 12, 76 * lvl)
            for k in range(n8):
                seq = [tones[0], tones[1], tones[2], tones[0] + 12]
                s.note(HARP, t0 + k * SPB / 2, SPB, seq[k % 4] + (12 if k % 8 >= 4 else 0), 56 * lvl)
        elif st == "spanish":
            pad(t0, d, (b, tones), 44 * lvl); s.note(BASS, t0, d - .1, b, 66 * lvl)
            gt = [b + 12] + [n - 12 for n in tones] + [tones[0]]
            for beat in range(int(round(d / SPB))):  # strummed guitar: fast up-strum on each beat, accent on 1 and 3
                for j, n in enumerate(gt): s.note(GTR, t0 + beat * SPB + j * .018, SPB * .9, n, (88 if beat % 2 == 0 else 66) * lvl)
                s.note(GTR, t0 + beat * SPB + SPB / 2 + .01, SPB * .4, gt[2], 54 * lvl)
        t0 += d; i += 1
    # the tune of this section, bar by bar; it never runs into the next section
    leads = sec.get("lead", 73); mb = sec.get("mbars", bars) * BAR
    for j, name_ in enumerate(sec.get("mel", [])):
        for beat, n, dur in cfg["phrases"].get(name_, []) if name_ else []:
            at = sec["t"] + j * mb + beat * mb / 4
            if at >= nxt - .03: continue
            for q, prog in enumerate(leads if isinstance(leads, list) else [leads]):
                s.note(solo(prog, at), at, min(dur * mb / 4 * .97, nxt - at + .04), n + sec.get("oct", 0), sec.get("mvel", 90) * (1 if q == 0 else .85))

m = cfg.get("motif")
if m:
    for at in m["at"]:
        for beat, n, dur in m["notes"]: s.note(LEAD, at + beat * SPB, dur * SPB, n, m.get("vel", 72))
for a in cfg.get("accents", []):
    t = a["t"]; k = a["kind"]
    if k == "timp": s.note(TIMP, t, 1.6, a.get("note", 41), a.get("vel", 120))
    elif k == "roll":
        x = t
        while x < a["t2"]: s.note(TIMP, x, .07, a.get("note", 45), 50 + (x - t) / (a["t2"] - t) * 65); x += .07
    elif k == "stab": s.note(CELLO, t, .4, a.get("note", 38), 110); s.note(STR, t, .5, a.get("note", 38) + 12, 100)
    elif k == "gliss":
        for j in range(16): s.note(HARP, t - .45 + j * .028, 1.2, [53, 57, 60, 65, 69, 72, 77, 81][j % 8] + a.get("shift", 0) + (12 if j >= 8 else 0), 70 + j * 3)
for c in cfg.get("chimes", []):
    for t, n, v in c["at"]: s.note(solo(c.get("prog", 9), t), t, c.get("len", 1.6), n, v)
if cfg.get("drums"):   # a drum kit played as part of the music
    s.cc(9, 0, 7, cfg.get("drum_vol", 96)); s.cc(9, 0, 91, 36)
    for t, n, v in cfg["drums"]: s.note(9, t, .12, n, v)
for ch in (STR, HORN, HARP, CELLO, BASS, GTR, PIZZ): s.ramp(ch, END - 1.4, END, 100, 0)
s.save(f"{OUT}/score.mid"); render(f"{OUT}/score.mid", f"{OUT}/score.wav", cfg.get("gain", .55))

# ---------------- percussive hits: scene cues + score accents ----------------
h = Song(); DR = 9
h.program(0, 116, 110, 64, 50); h.program(1, 47, 110, 64, 60); h.program(2, 119, 90, 64, 70)
h.ev += [(0, mido.Message('control_change', channel=DR, control=7, value=110)), (0, mido.Message('control_change', channel=DR, control=91, value=60))]
for t, kind in meta['cues']:
    if kind == 'stamp': h.note(0, t, 1, 50, 127); h.note(DR, t, .5, 36, 120); h.note(DR, t, .3, 39, 90)
    elif kind == 'hit': h.note(0, t, 1, 50, 118); h.note(DR, t, .5, 36, 110)
    elif kind == 'drum': h.note(0, t, 1.5, 45, 127); h.note(0, t + .32, 1.2, 45, 90)
    elif kind == 'click': h.note(DR, t, .2, 75, 56)
    elif kind == 'reveal': h.note(DR, t, 3, 49, 118); h.note(DR, t, 3, 57, 90); h.note(DR, t, .6, 36, 110)
    elif kind == 'riser': h.note(DR, t, .6, 36, 80); h.note(1, t, 2, 38, 90)
    elif kind == 'swell': h.note(DR, t + 1.9, 3, 49, 80)
    elif kind == 'castanets':
        for j, dt in enumerate((0, .09, .14, .19, .3)): h.note(DR, t + dt, .1, 85, 90 - j * 6)
for a in cfg.get("accents", []):
    if a["kind"] == "taiko": h.note(0, a["t"], 1.5, 45, 127)
    elif a["kind"] == "cymbal": h.note(DR, a["t"], 3, 49, a.get("vel", 110))
    elif a["kind"] == "revcym": h.note(2, a["t"] - 1.75, 1.75, 60, 110)
h.save(f"{OUT}/hits.mid"); render(f"{OUT}/hits.mid", f"{OUT}/hits.wav", .6)
print("score + hits rendered", name)
