"""Data for the 'summit' reel: python3 -I stories/summit/build_geo.py <scratch dir with mask_*.u8 and candidate lists>
-> geo.json: farthest visible point per UN member, skyline by bearing, tested peaks; outlines.json"""
import sys, os, json, glob, re, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, R + '/../../calc'); import un, slice_refine as sr, shapely
from PIL import Image
D = sys.argv[1]; TEX = R + '/../../out/summit/tex/'; TJ = json.load(open(TEX + 'tex.json')); RE = 6371 / .87; import ids
def load(n): t = TJ[n]; return t, np.fromfile(TEX + n + '.h16', '<f2').reshape(t['h'], t['w']).astype('float64'), np.array(Image.open(TEX + n + '.id.png'))[..., 1]
def dist(la, lo, A, B): a, b, c, d = map(np.radians, (la, lo, A, B)); return 6371 * np.arccos(np.clip(np.sin(a) * np.sin(c) + np.cos(a) * np.cos(c) * np.cos(d - b), -1, 1))
def look(name, la, lo, RM, top, NA=5760):
    t, h, g = load(name); S = t['dlon'] / t['w']; r = lambda y, x: (((t['lat1'] - y) / S).astype(int), ((x - t['lon0']) / S).astype(int)); h0 = top / 1000 + .002
    d = np.arange(.25, RM, .25); az = np.arange(NA) * 2 * np.pi / NA; sky = []; far = {}; area = {}
    for k, a in enumerate(az):
        q = d / 6371; sl = np.sin(np.radians(la)) * np.cos(q) + np.cos(np.radians(la)) * np.sin(q) * np.cos(a); y = np.degrees(np.arcsin(sl)); x = lo + np.degrees(np.arctan2(np.sin(a) * np.sin(q) * np.cos(np.radians(la)), np.cos(q) - np.sin(np.radians(la)) * sl)); i, j = r(y, x); ok = (i >= 0) & (j >= 0) & (i < t['h']) & (j < t['w']); i, j, dd, yy, xx = i[ok], j[ok], d[ok], y[ok], x[ok]
        z = np.maximum(h[i, j], 0) / 1000; e = (z - h0) / dd - dd / (2 * RE); m = np.maximum.accumulate(np.r_[-9, e[:-1]]); vis = e >= m; cc = g[i, j]; row = {}
        for u in np.unique(cc[vis]):
            n = un.NAME.get(un.LUT[u]) if isinstance(un.NAME, dict) else (un.NAME[un.LUT[u]] if un.LUT[u] >= 0 else None)
            if not n: continue
            w = np.flatnonzero(vis & (cc == u)); row[n] = max(row.get(n, -9), float(e[w].max())); b = w[-1]; far.setdefault(n, []).extend((float(dd[p]), float(yy[p]), float(xx[p]), float(z[p] * 1000), k * 360 / NA) for p in w)
        if k % 4 == 0: sky.append({n: round(np.degrees(v) * 1000) / 1000 for n, v in row.items()})
    return h0, sky, {n: sorted(v)[::-1] for n, v in far.items()}
out = {}
PICK = {'Slovenia': (160, 200), 'Slovakia': (60, 80), 'Czechia': (0, 20), 'Germany': (290, 312), 'Austria': (0, 60)}   # bearings used in the reel; the farthest point elsewhere may lie in another direction
for key, name, la, lo, RM, top in (('hoch', 'alp', 47.6187, 15.1438, 290, 2277), ('ever', 'him', 27.9896, 86.9271, 460, 8849)):
    h0, sky, far = look(name, la, lo, RM, top); print({n: round(v[0][0]) for n, v in far.items()})
    if key == 'hoch': far = {n: [p for p in v if n not in PICK or PICK[n][0] <= p[4] <= PICK[n][1]] for n, v in far.items()}
    far = {n: v for n, v in far.items() if len(v) >= 2}; print(key, round(h0 * 1000), {n: (round(v[0][0]), len(v), round(v[0][4]), round(v[0][3])) for n, v in far.items()})
    out[key] = {'at': [lo, la], 'far': {n: {'km': round(v[0][0]), 'at': [round(v[0][2], 4), round(v[0][1], 4)], 'z': round(v[0][3]), 'az': v[0][4]} for n, v in far.items()}, 'sky': sky if key == 'hoch' else None}
P = set()
for f in glob.glob(D + '/*.txt') + glob.glob(D + '/zz*'):
    L = open(f, errors='ignore').read().split('\n'); L = [l for l in L if l]
    if len(L) > 500 and all(re.fullmatch(r'-?\d+\.\d+ -?\d+\.\d+', l) for l in L[:50]): P |= {tuple(round(float(v), 2) for v in l.split()[:2]) for l in L}; print(os.path.basename(f), len(L), L[0])
P = sorted(P); print('peaks', len(P)); rng = np.random.default_rng(1); q = [P[i] for i in rng.permutation(len(P))[:6000]]; out['peaks'] = [[b, a] for a, b in q]
json.dump(out, open(R + '/geo.json', 'w'), separators=(',', ':'))
O = {}
for n in list(out['hoch']['far']):
    g = sr.GEO[[k for k in sr.K if un.NAME[k] == n][0]]; O[n] = [np.round(np.array(shapely.geometry.polygon.orient(q).exterior.coords), 3).tolist() for q in (shapely.simplify(p, .006) for p in getattr(g, 'geoms', [g]) if p.area > .004) if q.geom_type == 'Polygon']
json.dump(O, open(R + '/outlines.json', 'w'), separators=(',', ':')); print({n: sum(map(len, r)) for n, r in O.items()})
