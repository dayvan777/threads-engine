"""Shortest walks at a given sea level on a 6-minute grid, and how much water the drop takes out.
Run: python3 -I calc/drain_route.py <etopo.tif>  -> calc/drain_route.json"""
import sys, json, os
import numpy as np, rasterio
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
HERE = os.path.dirname(os.path.abspath(__file__)); K = 6
z = rasterio.open(sys.argv[1]).read(1); H, W = z.shape
lat = 90 - (np.arange(H) + .5) / 60; area = (np.radians(1 / 60) * 6371.0088) ** 2 * np.cos(np.radians(lat))
sea = z < 0; A = area[:, None]
vol = lambda L: float((np.where(z < L, L - z, 0) * A).sum() / 1000)   # km3 left below L
V0 = vol(0); S0 = float((sea * A).sum())
stats = {'volume_km3': V0, 'sea_area_km2': S0, 'mean_depth_m': V0 / S0 * 1000}
for L in (-30, -44, -50, -120, -284, -609, -1344, -2812, -3346): stats[str(L)] = {'removed_pct': 100 * (1 - vol(L) / V0), 'new_land_km2': float((((z < 0) & (z >= L)) * A).sum())}
stats['curve'] = [[L, round(100 * (1 - vol(L) / V0), 2)] for L in (0, -10, -20, -35, -50, -75, -100, -200, -400, -600, -829, -1000, -1344, -1700, -2100, -2500, -3000, -3346, -3700, -4000, -4400, -4800, -5196, -5600)]
print(stats['curve'])
h, w = H // K, W // K
zc = z[:h * K, :w * K].reshape(h, K, w, K).transpose(0, 2, 1, 3).reshape(h, w, K * K); zm = np.median(zc, 2); zx = zc.max(2)
la = np.radians(90 - (np.arange(h) + .5) * K / 60); dl = np.radians(K / 60)
def route(a, b, L, wall=None, loose=False, sea_pen=1.0):
    m = (zx if loose else zm) >= L
    if wall is not None: m[:, int((wall + 180) * 60 / K)] = False
    idx = np.arange(h * w).reshape(h, w); R, Cc, D = [], [], []
    for di, dj in ((0, 1), (1, 0), (1, 1), (1, -1)):
        i0 = np.arange(h - di); src = idx[:h - di]; dst = np.roll(idx, -dj, 1)[di:]; ok = m[:h - di] & np.roll(m, -dj, 1)[di:]
        d = 6371 * np.sqrt((di * dl) ** 2 + (dj * dl * np.cos((la[:h - di] + la[di:]) / 2)) ** 2)[:, None] * np.ones(w)
        R.append(src[ok]); Cc.append(dst[ok]); D.append(d[ok])
    g = coo_matrix((np.concatenate(D), (np.concatenate(R), np.concatenate(Cc))), (h * w, h * w)).tocsr()
    q = lambda p: int(idx[int((90 - p[1]) * 60 / K), int((p[0] + 180) * 60 / K)])
    d, pr = dijkstra(g, directed=False, indices=q(a), return_predecessors=True); n = q(b)
    if not np.isfinite(d[n]): return None
    pts = []; km = float(d[n])
    while n >= 0: pts.append([(n % w + .5) * K / 60 - 180, 90 - (n // w + .5) * K / 60, float(zm[n // w, n % w]), float(d[n])]); n = pr[n]
    return {'km': km, 'pts': [[round(x, 3) for x in p] for p in pts[::-1]]}
LON, NYC = (-0.35, 51.55), (-74.2, 41.0)
out = {'stats': stats}
for n, a in {'long': (LON, NYC, -50), 'direct': (LON, NYC, -845, -169)}.items():
    r = route(*a) or route(*a, loose=True); out[n] = r; print(n, r and round(r['km']), r and len(r['pts']))
json.dump(out, open(HERE + '/drain_route.json', 'w'))
