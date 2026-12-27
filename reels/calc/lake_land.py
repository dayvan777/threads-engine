"""Distance fields of Lake Peigneur for the cut-open model (engine/diorama.js, reel "lake").
In: stories/lake/geo.json = shore, island, canal and roads in metres round 91.983 W 29.977 N, taken from OpenStreetMap (c) OpenStreetMap contributors, ODbL.
Out: out/lake/land.bin = float16 RGBA, N x N, over X -18..20 (north), Z -20.5..17.5 (east), 1 unit = 100 m, Z = 0 is the cut through the drill hole:
R = distance to the shore before 20 November 1980 (+ in the water), G = after it, B = distance to the canal, A = smooth random relief 0..1.
The shore before the accident is a reconstruction: today's shore less 65 acres on the bank next to the hole."""
import json, numpy as np
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter
from matplotlib.path import Path
g = json.load(open('stories/lake/geo.json')); N, M = 640, 1920; X0, Z0, L = -18., -20.5, 38.
P = lambda pts: np.array([[y / 100, (x - 400) / 100] for x, y in pts])   # metres (east, north) -> X, Z
a = (np.arange(M) + .5) / M * L; X, Z = np.meshgrid(X0 + a, Z0 + a); Q = np.c_[X.ravel(), Z.ravel()]
ins = lambda pts: Path(P(pts)).contains_points(Q).reshape(M, M)
after = ins(g['lake']) & ~ins(g['isl'])
slip = ins([(40, -1000), (330, -1000), (330, -1300), (40, -1300)]) & (Z < 0.0) & (X < -10.2); after &= ~slip   # the narrow boat slip is left out
def patch(k): return after & ins([(150 - 95 * k, -1090), (140 - 95 * k, -800), (190 - 60 * k, -690 + 30 * k), (300, -668 + 45 * k), (400, -700 + 50 * k), (560, -668 + 50 * k), (800, -640 + 50 * k), (800, -1100)])
ac = lambda m: m.sum() * (L / M) ** 2 * 1e4 / 4046.86; lo, hi = -1.5, 2.5
for _ in range(24):
    k = (lo + hi) / 2; lo, hi = (k, hi) if ac(patch(k)) < 65 else (lo, k)
lost = patch(k); before = after & ~lost; print('acres lost %.1f, lake before %.0f, after %.0f' % (ac(lost), ac(before), ac(after)))
sd = lambda m: (np.where(m, edt(m) - .5, .5 - edt(~m)) * L / M)
can = np.zeros((M, M), bool); c = P(g['canal'])
for p, q in zip(c, c[1:]):
    n = int(np.hypot(*(q - p)) / (L / M)) + 2; s = p + (q - p) * np.linspace(0, 1, n)[:, None]; i = ((s - [X0, Z0]) / L * M).astype(int); ok = ((i >= 0) & (i < M)).all(1); can[i[ok, 1], i[ok, 0]] = True
cd = edt(~can) * L / M
r = np.random.default_rng(5); f = sum(gaussian_filter(r.standard_normal((M, M)), s, mode='wrap') * s * w for s, w in ((150, 1), (60, .6), (24, .28))); f = (f - f.min()) / (f.max() - f.min())
out = np.stack([gaussian_filter(sd(before), 4), gaussian_filter(sd(after), 4), cd, f], -1).reshape(N, M // N, N, M // N, 4).mean((1, 3)).astype('<f2'); out.tofile('out/lake/land.bin'); print(out.shape, out[..., 0].min(), out[..., 0].max())
i = int((0 - Z0) / L * N); row = out[i]; xs = X0 + (np.arange(N) + .5) / N * L
for nm, j in (('before', 0), ('after', 1)): w = row[:, j] > 0; e = np.flatnonzero(np.diff(w.astype(int))); print(nm, 'shores along the cut', xs[e].round(2))
