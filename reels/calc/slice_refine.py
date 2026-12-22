"""List the UN members met by a great circle given by its pole, with vector borders (Natural Earth 1:10m). Run: python3 -I calc/slice_refine.py lat lon [...]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, ids, un, shapely, json
from shapely.geometry import shape, Polygon, MultiPolygon
G = {}
for k, (i, n, ps) in enumerate(ids.geoms()):
    u = un.LUT[k + 1]
    if u >= 0: G.setdefault(u, []).extend(Polygon(p[0], [q for q in p[1:] if len(q) > 3]).buffer(0) for p in ps if len(p[0]) > 3)
K = sorted(G); GEO = [shapely.union_all(G[k]) for k in K]; [shapely.prepare(g) for g in GEO]
def circle(la, lo, ds=.01):
    a, b = np.radians(la), np.radians(lo); q = np.radians(np.arange(0, 360, ds)); e = np.array([-np.sin(b), np.cos(b), 0]); k = np.array([-np.sin(a) * np.cos(b), -np.sin(a) * np.sin(b), np.cos(a)])
    p = np.cos(q)[:, None] * e + np.sin(q)[:, None] * k; return np.degrees(np.arctan2(p[:, 1], p[:, 0])), np.degrees(np.arcsin(p[:, 2]))
def meet(la, lo, ds=.01):
    x, y = circle(la, lo, ds); out = {}
    for k, g in zip(K, GEO):
        m = shapely.contains_xy(g, x, y); n = int(m.sum())
        if n: out[un.NAME[k]] = (n * ds * 111.195, int(np.argmax(m)))
    return out
if __name__ == '__main__':
    P = [(float(a), float(b)) for a, b in zip(sys.argv[1::2], sys.argv[2::2])]
    for la, lo in P:
        r = meet(la, lo, .005); print(la, lo, len(r), 'shortest', sorted((round(v[0]), k) for k, v in r.items())[:6])
        if len(P) == 1: print(', '.join(f'{k} {v[0]:.0f}' for k, v in sorted(r.items(), key=lambda z: z[1][1])))
