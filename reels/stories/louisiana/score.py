"""Orchestral score + percussive hits as MIDI, rendered with FluidSynth (FluidR3 GM samples).
usage: python score.py stories/<name>  -> out/<name>/score.wav, out/<name>/hits.wav
The section plan below is per-story (Louisiana); timings match scene.js."""
import json, os, subprocess, sys
import mido

story = sys.argv[1].rstrip('/'); name = os.path.basename(story)
OUT = f"out/{name}"; os.makedirs(OUT, exist_ok=True)
SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
meta = json.load(open(f"{OUT}/meta.json"))
TPB, BPM = 480, 100
SPB = 60 / BPM  # seconds per beat
BAR = 4 * SPB

class Song:
    def __init__(self):
        self.ev = []  # (time_s, msg)
        self.chan = {}
    def program(self, ch, prog, vol=100, pan=64, rev=60):
        self.ev += [(0, mido.Message('program_change', channel=ch, program=prog)),
                    (0, mido.Message('control_change', channel=ch, control=7, value=vol)),
                    (0, mido.Message('control_change', channel=ch, control=10, value=pan)),
                    (0, mido.Message('control_change', channel=ch, control=91, value=rev))]
    def note(self, ch, t, dur, n, vel):
        self.ev += [(t, mido.Message('note_on', channel=ch, note=n, velocity=max(1, min(127, int(vel))))),
                    (t + dur, mido.Message('note_off', channel=ch, note=n, velocity=0))]
    def cc(self, ch, t, c, v): self.ev.append((t, mido.Message('control_change', channel=ch, control=c, value=int(v))))
    def ramp(self, ch, t0, t1, v0, v1, c=11, steps=24):
        for i in range(steps + 1): self.cc(ch, t0 + (t1 - t0) * i / steps, c, v0 + (v1 - v0) * i / steps)
    def save(self, path):
        mid = mido.MidiFile(ticks_per_beat=TPB); tr = mido.MidiTrack(); mid.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM)))
        last = 0
        for t, m in sorted(self.ev, key=lambda e: (e[0], e[1].type == 'note_on')):
            tick = int(round(t / SPB * TPB)); tr.append(m.copy(time=tick - last)); last = tick
        mid.save(path)

def render(mid, wav, gain=0.6):
    subprocess.run(["fluidsynth", "-ni", "-g", str(gain), "-r", "44100", "-F", wav, SF2, mid], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

# ---------------- harmony ----------------
CH = {  # bass root, chord tones (mid register)
    'Dm': (38, [62, 65, 69]), 'Bb': (34, [62, 65, 70]), 'F': (41, [60, 65, 69]), 'C': (36, [60, 64, 67]),
    'Gm': (43, [62, 67, 70]), 'A': (45, [61, 64, 69]), 'Asus': (45, [62, 64, 69]),
}
STR, PIZZ, CELLO, HARP, PIANO, HORN, TIMP, BASS = 0, 1, 2, 3, 4, 5, 6, 7
s = Song()
s.program(STR, 48, 92, 64, 90)     # string ensemble
s.program(PIZZ, 45, 92, 44, 60)    # pizzicato
s.program(CELLO, 42, 96, 80, 60)   # cello
s.program(HARP, 46, 88, 36, 80)    # harp
s.program(PIANO, 0, 82, 70, 70)    # piano
s.program(HORN, 60, 92, 84, 90)    # french horns
s.program(TIMP, 47, 112, 64, 70)   # timpani
s.program(BASS, 43, 90, 64, 50)    # contrabass

def pad(t0, bars, chord, vel, ch=STR):
    root, tones = CH[chord]
    for n in tones: s.note(ch, t0, bars * BAR - .05, n, vel)
    s.note(ch, t0, bars * BAR - .05, root + 12, vel * .9)

# 0-12  wonder: harp arpeggios + soft strings + piano motif
for i, c in enumerate(['Dm', 'Bb', 'F', 'C', 'Dm']):
    t0 = i * BAR; root, tones = CH[c]
    pad(t0, 1, c, 52)
    for k in range(8):  # harp 8ths up and down
        seq = [root + 12, tones[0], tones[1], tones[2], tones[0] + 12, tones[2], tones[1], tones[0]]
        s.note(HARP, t0 + k * SPB / 2, SPB * 1.5, seq[k], 62 - (k % 4) * 4)
    s.note(BASS, t0, BAR - .1, root, 60)
s.ramp(STR, 0, 2.5, 40, 100)
motif = [(0, 74, 1.5), (1.5, 72, .5), (2, 69, 2), (4, 70, 1.5), (5.5, 69, .5), (6, 65, 2)]  # beats
for rep in (2 * BAR, 6 * BAR):
    for b, n, d in motif: s.note(PIANO, rep + b * SPB, d * SPB, n, 70)

# 12-24  offer + problem: pizzicato ostinato, cello stabs, timpani build
for i, c in enumerate(['Dm', 'Gm', 'Bb', 'A', 'Gm']):
    t0 = 12 + i * BAR; root, tones = CH[c]
    pad(t0, 1, c, 58 + i * 5)
    pat = [tones[0], tones[1], tones[2], tones[1]] * 2
    for k in range(8): s.note(PIZZ, t0 + k * SPB / 2, SPB / 2, pat[k] - 12, 76 + (8 if k % 2 == 0 else 0) + i * 4)
    for k in (0, 1.5, 2.5): s.note(CELLO, t0 + k * SPB, SPB * .45, root + 12, 88 + i * 4)
    s.note(BASS, t0, BAR - .1, root, 72)
    s.note(TIMP, t0, SPB, root if root >= 36 else root + 12, 70 + i * 8)
# timpani roll building into "war with Britain" (21.0)
t = 19.6
while t < 21.0:
    s.note(TIMP, t, .07, 45, 50 + (t - 19.6) / 1.4 * 60); t += .07
s.note(TIMP, 21.0, 1.5, 38, 127)
# "Cash. Fast." accent at 24.15
s.note(TIMP, 24.15, 1.2, 38, 120); s.note(CELLO, 24.15, .4, 38, 110); s.note(STR, 24.15, .5, 50, 100)

# 24-29.2  hush under the quote: low sustained strings, single piano notes
pad(24.6, 2, 'Asus', 46)
s.ramp(STR, 24.6, 29.0, 70, 105)
for i, n in enumerate([69, 64, 62, 64]): s.note(PIANO, 25.4 + i * 0.9, 1.6, n, 58)
s.note(BASS, 24.6, 4.5, 45, 55)

# 29.2-47  reveal: full strings + horns + harp glissando, then resolution
REV = 29.2
for k in range(16): s.note(HARP, REV - .45 + k * .028, 1.2, [53, 57, 60, 65, 69, 72, 77, 81][k % 8] + (12 if k >= 8 else 0), 70 + k * 3)
s.note(TIMP, REV, 2, 41, 127)
plan = [('F', 1), ('C', 1), ('Dm', 1), ('Bb', 1), ('F', 1), ('C', 1), ('Bb', 1), ('F', 1.5)]
t0 = REV
for j, (c, bars) in enumerate(plan):
    root, tones = CH[c]
    pad(t0, bars, c, 84 if j < 4 else 78)
    for n in tones[:2]: s.note(HORN, t0, bars * BAR - .1, n - 12, 76 if j < 4 else 70)
    s.note(BASS, t0, bars * BAR - .1, root, 84)
    s.note(CELLO, t0, bars * BAR - .1, root + 12, 76)
    for k in range(int(8 * bars)):  # harp keeps moving
        seq = [tones[0], tones[1], tones[2], tones[0] + 12]
        s.note(HARP, t0 + k * SPB / 2, SPB, seq[k % 4] + (12 if k % 8 >= 4 else 0), 56)
    t0 += bars * BAR
# piano motif returns, higher, at the reveal and at the ending line
for rep in (REV + BAR, 42.6):
    for b, n, d in [(0, 77, 1.5), (1.5, 76, .5), (2, 72, 2), (4, 74, 1.5), (5.5, 72, .5), (6, 69, 2)]:
        s.note(PIANO, rep + b * SPB, d * SPB, n, 74)
s.ramp(STR, 44.0, 47.2, 100, 120)
s.ramp(HORN, 44.0, 47.2, 90, 120)
end = t0
s.note(TIMP, 46.1, 1.5, 41, 96)
for ch in (STR, HORN): s.ramp(ch, 47.0, 48.2, 120, 0)
s.save(f"{OUT}/score.mid"); render(f"{OUT}/score.mid", f"{OUT}/score.wav", .55)

# ---------------- percussive hits from cues (channel 10 = GM drums) ----------------
h = Song()
DR = 9
h.program(0, 116, 110, 64, 50)   # taiko
h.program(1, 47, 110, 64, 60)    # timpani
h.program(2, 119, 90, 64, 70)    # reverse cymbal
h.program(3, 55, 70, 64, 70)     # orchestra hit
h.ev.append((0, mido.Message('control_change', channel=DR, control=7, value=110)))
h.ev.append((0, mido.Message('control_change', channel=DR, control=91, value=60)))
for t, kind in meta['cues']:
    if kind == 'stamp':
        h.note(0, t, 1, 50, 127); h.note(DR, t, .5, 36, 120); h.note(DR, t, .3, 39, 90)
    elif kind == 'hit':
        h.note(0, t, 1, 50, 118); h.note(DR, t, .5, 36, 110)
    elif kind == 'drum':
        h.note(0, t, 1.5, 45, 127); h.note(0, t + .32, 1.2, 45, 90)
    elif kind == 'click':
        h.note(DR, t, .2, 75, 56)   # claves
    elif kind == 'reveal':
        h.note(DR, t, 3, 49, 118); h.note(DR, t, 3, 57, 90); h.note(DR, t, .6, 36, 110)
    elif kind == 'riser':
        h.note(DR, t, .6, 36, 80); h.note(1, t, 2, 38, 90)
    elif kind == 'swell':
        h.note(DR, t + 1.9, 3, 49, 80)
# reverse cymbal leading into the reveal
h.note(2, 27.45, 1.75, 60, 110)
h.save(f"{OUT}/hits.mid"); render(f"{OUT}/hits.mid", f"{OUT}/hits.wav", .6)
print("score + hits rendered")
