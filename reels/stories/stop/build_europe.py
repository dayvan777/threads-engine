#!/usr/bin/env python3
"""The outline of Europe (Natural Earth 1:50m, cut at the Urals, the Ural river and the Kuma-Manych depression), moved over the sphere
to the eastern Pacific without changing its size, for the comparison with the new land there.   python3 -I stories/stop/build_europe.py <ne_50m_admin_0_map_subunits.geojson>"""
import json, sys, os, numpy as np
from shapely.geometry import shape, Polygon, MultiPolygon
from shapely.ops import unary_union
D = np.pi / 180; FROM, TO = (18.0, 53.0), (-104.5, -1.5)
F = json.load(open(sys.argv[1]))['features']; eu = []
cut = Polygon([(-30, 34), (-30, 82), (68, 82), (68, 69), (65.5, 68), (60, 65), (59, 60), (60, 55), (59, 51.5), (55, 51), (51.5, 51.3), (51.8, 47), (47.5, 45), (44, 46), (40, 47), (37, 45.5), (30, 41.5), (26, 40), (24.5, 34)])
for f in F:
    if f['properties'].get('CONTINENT') != 'Europe': continue
    g = shape(f['geometry']).buffer(0).intersection(cut)
    if not g.is_empty: eu.append(g)
g = unary_union([x.buffer(.02) for x in eu]).buffer(-.02); P = list(g.geoms) if isinstance(g, MultiPolygon) else [g]
def area(r):   # km2 on the sphere
    r = np.array(r); lo, la = np.unwrap(r[:, 0] * D), r[:, 1] * D; return abs(np.sum((lo[1:] - lo[:-1]) * (2 + np.sin(la[1:]) + np.sin(la[:-1])) / 2)) * 6371 ** 2
A = sum(area(p.exterior.coords) - sum(area(h.coords) for h in p.interiors) for p in P); print('Europe %.2f million km2, %d pieces' % (A / 1e6, len(P)))
def v(lo, la): return np.array([np.cos(la * D) * np.cos(lo * D), np.cos(la * D) * np.sin(lo * D), np.sin(la * D)])
def frame(c): z = v(*c); e = np.array([-np.sin(c[0] * D), np.cos(c[0] * D), 0]); return np.array([e, np.cross(z, e), z])
M = frame(TO).T @ frame(FROM); out = []
for p in sorted(P, key=lambda p: -area(p.exterior.coords)):
    if area(p.exterior.coords) < 2500: continue
    r = np.array(p.simplify(.10).exterior.coords); q = [r[0]]
    for a, b in zip(r, r[1:]): n = max(1, int(np.ceil(np.hypot(*(b - a)) / 1.5))); q += [a + (b - a) * i / n for i in range(1, n + 1)]
    w = np.array([M @ v(*x) for x in q]); out.append([[round(float(np.arctan2(x[1], x[0]) / D), 2), round(float(np.arcsin(np.clip(x[2], -1, 1)) / D), 2)] for x in w])
print(len(out), 'rings', sum(map(len, out)), 'points; moved area %.2f' % (sum(area(r) for r in out) / 1e6)); json.dump({'km2': round(A), 'rings': out}, open(os.path.dirname(os.path.abspath(__file__)) + '/europe.json', 'w'), separators=(',', ':'))
