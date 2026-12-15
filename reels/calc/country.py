"""Per-country facts for the "<Country>, measured" format.
usage: python country.py IND 28.61 77.21   (ADM0_A3, capital lat, capital lon)"""
import sys, json, numpy as np, shapely, collections, geonamescache as g
from scipy.spatial import cKDTree
from common import *
A3, clat, clon = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
G, names = load(); geom = G[A3]
# 1. pole of inaccessibility: interior point farthest from the country's own boundary (border or coast)
bp = np.concatenate([dens(r, 2) for r in rings(geom)]); bt = cKDTree(xyz(bp[:, 1], bp[:, 0]))
x0, y0, x1, y1 = geom.bounds; best = None
step = max(.05, (x1 - x0) / 400)
for it in range(3):
    lo, la = np.meshgrid(np.arange(x0, x1, step), np.arange(y0, y1, step)); lo = lo.ravel(); la = la.ravel()
    m = shapely.contains_xy(geom, lo, la); lo, la = lo[m], la[m]
    d, _ = bt.query(xyz(la, lo)); k = d.argmax(); best = (float(2 * np.arcsin(d[k] / 2) * 6371), float(la[k]), float(lo[k]))
    x0, x1, y0, y1 = best[2] - 4 * step, best[2] + 4 * step, best[1] - 4 * step, best[1] + 4 * step; step /= 8
gc = g.GeonamesCache(); C = list(gc.get_cities().values())
cx = xyz(np.array([c['latitude'] for c in C]), np.array([c['longitude'] for c in C]))
near = lambda la, lo, n=3: [(C[i]['name'], C[i]['countrycode'], round(float(np.arccos(np.clip(cx[i] @ xyz(np.array([la]), np.array([lo]))[0], -1, 1)) * 6371))) for i in np.argsort(-(cx @ xyz(np.array([la]), np.array([lo]))[0]))[:n]]
# 2. countries within 1,000 km of the capital
q = xyz(np.array([clat]), np.array([clon])); within = []
for c, gm in G.items():
    pts = np.concatenate([dens(r) for r in rings(gm)]); d, _ = cKDTree(xyz(pts[:, 1], pts[:, 0])).query(q)
    km = 0 if shapely.contains_xy(gm, clon, clat) else float(2 * np.arcsin(d[0] / 2) * 6371)
    if km <= 1000: within.append((round(km), names[c], c in UN))
# 3. people within R km of the capital, and mean distance to every human
K = gc.get_countries(); by = collections.defaultdict(list)
for c in C: by[c['countrycode']].append(c)
P = []
for cc, k in K.items():
    cs = by.get(cc, []); tot = sum(c['population'] for c in cs)
    if cs and tot: P += [(c['latitude'], c['longitude'], c['population'] * k['population'] / tot) for c in cs]
P = np.array(P); D = np.arccos(np.clip(xyz(P[:, 0], P[:, 1]) @ q[0], -1, 1)) * 6371; W = P[:, 2] / P[:, 2].sum()
out = {'a3': A3, 'name': names[A3], 'capital': [clon, clat],
       'remote': {'km': round(best[0]), 'at': [round(best[2], 3), round(best[1], 3)], 'near': near(best[1], best[2])},
       'within1000': sorted(within), 'share_within': {r: round(float(W[D < r].sum()), 3) for r in (1000, 2000, 3000)},
       'avg_km': round(float(D @ W)), 'antipode': [round(clon - 180 if clon > 0 else clon + 180, 2), -clat],
       'area_mkm2': round(float(shapely.area(shapely.ops.transform(lambda x, y: (np.radians(x) * 6371 * np.cos(np.radians(y)), np.radians(y) * 6371), geom)) / 1e6), 2) if False else None}
out['antipode_near'] = near(out['antipode'][1], out['antipode'][0])
print(json.dumps(out, indent=1, ensure_ascii=False))
