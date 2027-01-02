"""The band of the quiz reels (used from round 2 on): notes are written part by part, played by FluidSynth and mixed into one stereo file.
Times are seconds, keys are MIDI numbers, one beat is 0.6 s (100 a minute): one point of the count.
The count itself, the bright chord of an answer, the turning token and the sneaking tune of the frame are the signature of the series and stay the same in every round."""
import os, subprocess
import numpy as np, mido, soundfile as sf
from concurrent.futures import ThreadPoolExecutor
from pedalboard import Pedalboard, Reverb, HighpassFilter, Compressor, LowShelfFilter
SR, B = 44100, .6
# part: (General MIDI program, -1 = drum kit; gain; pan; share that goes to the hall)
KIT = dict(bass=(32, .74, 0, .02), pizz=(45, .88, -.25, .12), trem=(44, .62, .2, .22), str=(48, .55, 0, .25), xyl=(13, 1.10, .3, .14), glo=(9, .58, .35, .25), mar=(12, .72, -.3, .12), brass=(61, .62, 0, .2),
           timp=(47, .72, 0, .18), hit=(55, .36, .1, .12), rev=(119, .46, 0, .12), mand=(25, 1.0, -.2, .12), mandl=(24, .62, .4, .12), acc=(21, .80, .3, .12), acc2=(21, 1.05, -.12, .12), taiko=(116, .95, 0, .22), clar=(71, .60, -.3, .12),
           fid=(40, .88, -.18, .2), pic=(72, .30, .3, .25), banjo=(105, .80, .32, .08), choir=(52, .55, 0, .3), harp=(46, .80, -.3, .25), gtr=(24, .62, .25, .1), char=(24, .80, -.35, .12), flute=(73, .42, .35, .2), cong=(-1, .95, .15, .08),
           pipe=(109, .62, -.12, .18), dron=(109, .20, .12, .12), cel=(8, .50, -.35, .28), drm=(-1, 1.02, 0, .10))

class Band:
    def __init__(self, out, end, cuts=()): self.out, self.end, self.cuts, self.P, self.N = out, end, cuts, {}, int((end + 3) * SR); os.makedirs(out, exist_ok=True)
    def n(self, part, t, d, key, vel=90): self.P.setdefault(part, []).append((t, t + d, int(key), int(max(1, min(127, vel)))))
    # ---------- the signature of the series
    def guess(self, i, c0, last=False):   # five beats of a nervous ostinato; every level lies a semitone higher and ends on the dominant
        n = self.n; r = 38 + i; arp = [[0, 3, 7, 12], [0, 3, 7, 12], [-4, 0, 3, 8], [5, 8, 12, 17], [7, 11, 14, 17]]; low = [0, 0, -4, 5, 7]
        for k in range(5):
            t = c0 + k * B; v = 70 + 9 * k; b = r + low[k]; b = b - 12 if b > 43 else b
            for h in (0, .5): n('bass', t + h * B, .24, b, v + 14 - 10 * h)
            n('timp', t, .5, b + (12 if b < 36 else 0), 62 + 11 * k)
            for q in range(4): a = arp[k]; j = q if k % 2 == 0 else 3 - q; n('pizz', t + q * B / 4, .13, r + 24 + a[j], (v if q == 0 else v - 14)); n('drm', t + q * B / 4, .05, 42, 34 + 7 * k - 8 * (q % 2))
            n('drm', t, .1, 76, 92); n('drm', t + B / 2, .1, 77, 74); n('xyl', t, .3, r + 36 + [0, 2, 3, 7, 11][k], 92 + 6 * k); n('glo', t, .5, r + 48 + [0, 2, 3, 7, 11][k], 70 + 7 * k)
            for a in arp[k][:3]: n('trem', t, B * 1.02, r + 24 + a, 26 + 15 * k + (12 if last else 0))
        for q in range(4): n('drm', c0 + 4 * B + q * B / 4, .06, 38, 48 + 18 * q)
        n('rev', c0 + 5 * B - 1.35, 1.35, 60, 96)
    def stab(self, t, r, v=108, tones=(0, 4, 7, 12)):   # the answer: a bright chord of everything
        for k in tones: self.n('brass', t, .5, r + 12 + k, v); self.n('hit', t, .4, r + k, v - 22)
        self.n('bass', t, .5, r, 118); self.n('timp', t, .9, r + (12 if r < 38 else 0), 118); self.n('drm', t, 1.5, 49, 96); self.n('drm', t, .2, 36, 118)
    def run(self, t, r):
        for j, k in enumerate((0, 4, 7, 12, 16, 19)): self.n('glo', t + j * .05, .5, r + 36 + k, 78)
    def flip(self, t):   # one beat of drums while the token turns
        for q in range(4): self.n('drm', t + q * B / 4, .06, 40 if q < 3 else 38, 52 + 13 * q)
    def sneak(self, t0, beats, v=1.0):
        RIFF = [(0, 62, .5), (.5, 65, .25), (.75, 69, .25), (1, 68, .5), (1.5, 69, .5), (2, 65, .5), (2.5, 62, .5), (3, 61, .5), (3.5, 62, .5), (4, 70, .5), (4.5, 69, .25), (4.75, 65, .25), (5, 67, .5), (5.5, 65, .5), (6, 64, .5), (6.5, 61, .5), (7, 62, .5), (7.5, 57, .5)]; n = self.n
        for b, k, d in RIFF:
            if b < beats: n('pizz', t0 + b * B, d * B * .8, k + 12, 104 * v); n('mar', t0 + b * B, d * B * .9, k, 92 * v); n('clar', t0 + b * B, d * B * .7, k, 46 * v)
        for b in range(beats):
            n('bass', t0 + b * B, .28, (38, 45, 41, 45, 34, 41, 45, 33)[b % 8], 106 * v); n('bass', t0 + (b + .5) * B, .16, (38, 45, 41, 44, 34, 41, 45, 37)[b % 8] + 12, 62 * v); n('drm', t0 + (b + .5) * B, .1, 37, 64 * v)
            if b % 2: n('drm', t0 + b * B, .1, 39, 84 * v)
            for q in range(4): n('drm', t0 + (b + q / 4) * B, .05, 42, (40, 22, 32, 24)[q] * v)
    # ---------- players and the mix
    def _play(self, name, gain=.7):
        prog = KIT[name][0]; mid = mido.MidiFile(ticks_per_beat=1000); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=1000000)); ch = 9 if prog < 0 else 0
        if ch == 0 or prog < -1: tr.append(mido.Message('program_change', channel=ch, program=prog if ch == 0 else -prog - 1))   # -1 is the standard drum kit, -41 the brushes (kit 40), -49 the orchestra's drums
        if name == 'acc2': tr += [mido.Message('control_change', control=c, value=v) for c, v in ((101, 0), (100, 0), (6, 2))]
        ev = sorted([(a, 1, k, v) for a, b, k, v in self.P[name]] + [(b, 0, k, 0) for a, b, k, v in self.P[name]]); now = 0
        for a, on, k, v in ev: q = max(0, round(a * 1000)); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=k, velocity=v, time=q - now)); now = q
        p = f'{self.out}/_{name}'; mid.save(p + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', str(gain), '-r', str(SR), '-R', '0', '-C', '0', '-F', p + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', p + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x, _ = sf.read(p + '.wav', dtype='float32'); os.remove(p + '.wav'); os.remove(p + '.mid'); y = np.zeros((self.N, 2), 'f4'); m = min(len(x), self.N); y[:m] = x[:m]; return y
    def save(self, path, lines, swells=(), sections=()):
        """lines: the spoken lines of timing.json, the tune steps back under them; swells: (from, to, factor); sections: (from, to, name) of which the loudness by part is printed when LEV is set"""
        with ThreadPoolExecutor(3) as ex: Y = dict(zip(self.P, ex.map(self._play, self.P)))
        t = np.arange(self.N) / SR; torn = lambda y, late, tau: y * np.prod([np.where((t > a + late) & (t < b), np.exp(-np.maximum(0, t - a) / tau), 1) for a, b in self.cuts] or [np.ones(self.N)], 0)[:, None]   # the record is torn off
        dry, wet = np.zeros((self.N, 2)), np.zeros((self.N, 2))
        for k, y in Y.items(): _, g, p, e = KIT[k]; y = Y[k] = torn(y, 0, .012) * g; y = y * np.array([np.sqrt((1 - p) / 2), np.sqrt((1 + p) / 2)]) * 1.414; dry += y * (1 - e * .4); wet += y * e
        if os.environ.get('LEV'):
            for a, b, nm in sections: q = {k: 20 * np.log10(np.sqrt((y[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9) for k, y in Y.items()}; print(f'{nm:9s}', ' '.join(f'{k}{v:.0f}' for k, v in sorted(q.items(), key=lambda z: -z[1]) if v > -62))
        rv = Pedalboard([Reverb(room_size=.42, damping=.5, wet_level=1, dry_level=0, width=1)]); W = np.stack(rv(np.concatenate([wet[-SR * 3:] * 0, wet]).T.astype('f4'), SR), 1)[SR * 3:]; x = dry + torn(W, .02, .16) * 1.6
        e = int(self.end * SR); x[:self.N - e] += x[e:]; x = x[:e]   # what still rings at the end is heard at the start: the reel is a loop
        x = np.stack(Pedalboard([HighpassFilter(34), LowShelfFilter(110, 1.5), Compressor(threshold_db=-17, ratio=2.4, attack_ms=9, release_ms=140)])(x.T.astype('f4'), SR), 1); x = x / np.abs(x).max() * .62; g = np.ones(e); t = t[:e]
        for l in lines: a, b = l['start'], l['end']; g = np.minimum(g, 1 - .40 * np.clip(np.minimum((t - a + .12) / .12, (b + .30 - t) / .30), 0, 1))   # audio.py ducks it once more
        for a, b, k in swells: g *= 1 + (k - 1) * np.clip(np.minimum((t - a + .05) / .05, (b - t) / .15), 0, 1)
        sf.write(path, (x * g[:, None]).astype('f4'), SR)
