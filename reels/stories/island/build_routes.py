"""The water ring round the Guiana 'island': Orinoco, Casiquiare, Rio Negro, Amazon (OpenStreetMap, (c) OpenStreetMap contributors) and the coast (Natural Earth).
Run: python3 -I stories/island/build_routes.py <osm dir with ori_full, cas_full, neg_full, ama_full .osm> -> stories/island/routes.json"""
import sys, os, json, heapq, numpy as np, xml.etree.ElementTree as E
D = sys.argv[1]; ROOT = os.path.dirname(os.path.abspath(__file__)) + '/../..'; sys.path.insert(0, ROOT + '/calc'); import ids, shapely
from shapely.geometry import Polygon, LineString, Point
R = np.pi / 180
def km(a, b): return 12742 * np.arcsin(np.sqrt(np.sin((b[1] - a[1]) * R / 2) ** 2 + np.cos(a[1] * R) * np.cos(b[1] * R) * np.sin((b[0] - a[0]) * R / 2) ** 2))
def graph(files):
    P, G = {}, {}
    for f in files:
        r = E.parse(f'{D}/{f}.osm').getroot()
        for n in r.iter('node'): P[n.get('id')] = (float(n.get('lon')), float(n.get('lat')))
        for w in r.iter('way'):
            q = [n.get('ref') for n in w.iter('nd')]
            for a, b in zip(q, q[1:]):
                if a in P and b in P: d = km(P[a], P[b]); G.setdefault(a, []).append((b, d)); G.setdefault(b, []).append((a, d))
    return P, G
def path(files, a, b):
    P, G = graph(files); near = lambda q, S: min(S, key=lambda n: km(P[n], q)); keys = list(G)
    # bridge small gaps between ways (dams, relation holes) so the river is one graph
    s, e = near(a, keys), near(b, keys); ends = [n for n in keys if len(G[n]) == 1]
    for i, n in enumerate(ends):
        c = sorted((km(P[n], P[m]), m) for m in ends[i + 1:] if abs(P[m][0] - P[n][0]) < .05 and abs(P[m][1] - P[n][1]) < .05)[:3]
        for d, m in c:
            if d < 3: G[n].append((m, d * 4)); G[m].append((n, d * 4))
    # and tributary ends that join mid-way
    X = np.array([P[k] for k in keys])
    for n in ends:
        d = np.hypot((X[:, 0] - P[n][0]) * .67, X[:, 1] - P[n][1]) * 111; d[[keys.index(n)]] = 9
        for j in np.argsort(d)[:4]:
            if d[j] < .3: G[n].append((keys[j], d[j] * 4 + .01)); G[keys[j]].append((n, d[j] * 4 + .01))
    dist, prev, h = {s: 0}, {}, [(0, s)]
    while h:
        d, n = heapq.heappop(h)
        if n == e: break
        if d > dist[n]: continue
        for m, w in G[n]:
            if d + w < dist.get(m, 1e9): dist[m] = d + w; prev[m] = n; heapq.heappush(h, (d + w, m))
    print(files, 'start', P[s], 'end', P[e], 'reached', e in prev)
    if e not in prev: far = max(dist, key=dist.get); print('stuck at', P[far], dist[far]); e = far
    out = [e]
    while out[-1] != s: out.append(prev[out[-1]])
    return np.array([P[n] for n in out[::-1]])

BIF = (-65.879, 3.14); JOIN = (-67.118, 2.001); MEET = (-59.893, -3.119)
legs = {'orinoco': path(['ori_full'], (-60.7, 8.71), BIF), 'casiquiare': path(['cas_full'], BIF, JOIN), 'negro': path(['neg_full'], JOIN, MEET), 'amazon': path(['ama_full'], MEET, (-51.068, -.657))}
# the last stretch: the northern arm past Macapa, out to sea (hand-placed, open water)
legs['amazon'] = np.r_[legs['amazon'], [(-51.00, -.05), (-50.55, .55), (-49.95, 1.05), (-49.4, 1.6)]]
km_of = {}
for n, p in legs.items(): km_of[n] = float(sum(km(a, b) for a, b in zip(p, p[1:]))); print(n, len(p), round(km_of[n]), 'km', p[0], p[-1])
river = np.concatenate([legs[n] for n in ('orinoco', 'casiquiare', 'negro', 'amazon')])
ring = Polygon(np.r_[river, [(-46, 4), (-50, 9), (-58, 11), (-60.2, 9.2)]]).buffer(0)
def area(g):   # km2 on the sphere
    t = 0
    for q in getattr(g, 'geoms', [g]):
        for r, s in [(q.exterior, 1)] + [(i, -1) for i in q.interiors]:
            c = np.radians(np.array(shapely.segmentize(r, .05).coords)); t += s * abs(np.sum((c[1:, 0] - c[:-1, 0]) * (np.sin(c[1:, 1]) + np.sin(c[:-1, 1]))) / 2) * 6371.0072 ** 2
    return t
parts = {}
for i, n, ps in ids.geoms():
    g = shapely.union_all([Polygon(p[0], [q for q in p[1:] if len(q) > 3]).buffer(0) for p in ps if len(p[0]) > 3])
    if not g.intersects(ring): continue
    x = g.intersection(ring); a = area(x)
    if a > 500: parts[n] = (x, a, a / area(g)); print(f'{n:14s} {a:12,.0f} km2  {a / area(g):.1%} of the country')
isl = shapely.union_all([x for x, _, _ in parts.values()]); big = max(getattr(isl, 'geoms', [isl]), key=lambda g: g.area)
print('island', f'{area(isl):,.0f} km2; largest piece {area(big):,.0f}'); 
for n in ('Greenland', 'Madagascar'):
    print(n, f"{sum(area(Polygon(p[0]).buffer(0)) for i, m, ps in ids.geoms() if m == n for p in ps if len(p[0]) > 3):,.0f}")
legs['upper'] = path(['ori_full'], (-63.4, 2.3), BIF)
from shapely.ops import nearest_points
def flat(g, tol):   # Lambert azimuthal equal-area outline in km, north up
    lo, la = np.radians([g.centroid.x, g.centroid.y]); out = []
    for q in sorted(getattr(g, 'geoms', [g]), key=lambda q: -q.area)[:1]:
        c = np.radians(np.array(shapely.simplify(q, tol).exterior.coords)); k = np.sqrt(2 / (1 + np.sin(la) * np.sin(c[:, 1]) + np.cos(la) * np.cos(c[:, 1]) * np.cos(c[:, 0] - lo))) * 6371
        out = np.round(np.c_[k * np.cos(c[:, 1]) * np.sin(c[:, 0] - lo), -k * (np.cos(la) * np.sin(c[:, 1]) - np.sin(la) * np.cos(c[:, 1]) * np.cos(c[:, 0] - lo))]).astype(int).tolist()
    return out
ALL = [Polygon(p[0]).buffer(0) for i, n, ps in ids.geoms() if n in ('Indonesia', 'Papua New Guinea', 'Malaysia', 'Brunei') for p in ps if len(p[0]) > 3]
U = shapely.union_all([g.buffer(.002) for g in ALL]); land = lambda x, y: next(g for g in U.geoms if g.contains(Point(x, y)))
NG, BO = land(141.0, -5.5), land(114.0, 0.5); print('New Guinea', round(area(NG)), 'Borneo', round(area(BO)), 'sum', round(area(NG) + area(BO)))
# the outer edge of the island cut into runs, each belonging to the part it touches, for the slab walls
E_ = shapely.segmentize(shapely.simplify(big.exterior, .004), .5); C = np.array(E_.coords); names = list(parts); tr = [parts[n][0] for n in names]
own = [int(np.argmin([g.distance(Point((a + b) / 2)) for g in tr])) for a, b in zip(C, C[1:])]; W = {}; i = 0; STAND = {'Guyana': 'Monaco', 'Suriname': 'Liechtenstein', 'France': 'San Marino', 'Venezuela': 'Nauru', 'Brazil': 'Andorra'}
if not E_.is_ccw: C = C[::-1]; own = own[::-1]
while i < len(own):
    j = i
    while j < len(own) and own[j] == own[i]: j += 1
    W.setdefault(STAND[names[own[i]]], []).append(np.round(C[i:j + 1], 4).tolist()); i = j
json.dump(W, open(ROOT + '/stories/island/outlines.json', 'w'), separators=(',', ':')); print({k: len(v) for k, v in W.items()})
simp = lambda p, e: np.round(np.array(shapely.simplify(LineString(p), e).coords), 4).tolist()
json.dump({'km': km_of, 'legs': {n: simp(p, .006) for n, p in legs.items()}, 'area': area(isl), 'parts': {n: a for n, (_, a, _) in parts.items()}, 'share': {n: s for n, (_, _, s) in parts.items()},
  'shapes': {'this': flat(big, .05), 'ng': flat(NG, .05), 'bo': flat(BO, .05)}, 'areas': {'ng': area(NG), 'bo': area(BO)}, 'ring': simp(ring.exterior.coords, .003), 'coast': simp(big.exterior.coords, .004)}, open(ROOT + '/stories/island/routes.json', 'w')); print(os.path.getsize(ROOT + '/stories/island/routes.json'))
