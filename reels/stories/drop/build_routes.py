"""The two rivers of the 'drop' reel, joined from OpenStreetMap ways (c) OpenStreetMap contributors.
Run: python3 -I stories/drop/build_routes.py <osm dir with breg_full, dan_full, elz_full, rhi_full .osm> -> stories/drop/routes.json"""
import sys, os, json, heapq, numpy as np, xml.etree.ElementTree as E
D = sys.argv[1]; ROOT = os.path.dirname(os.path.abspath(__file__)) + '/../..'; sys.path.insert(0, ROOT + '/calc'); import ids, un, shapely
from shapely.geometry import Polygon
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
SRC_W, SRC_E = (8.158, 48.098), (8.1545, 48.0945)
G = {}
for k, (i, n, ps) in enumerate(ids.geoms()):
    if un.LUT[k + 1] >= 0: G.setdefault(un.NAME[un.LUT[k + 1]], []).extend(Polygon(p[0]).buffer(0) for p in ps if len(p[0]) > 3)
G = {n: shapely.union_all(g) for n, g in G.items() if shapely.union_all(g).intersects(shapely.box(3, 42, 31, 54))}
res = {}
for name, files, a, b in (('danube', ['breg_full', 'dan_full'], (8.1545, 48.0948), (29.76, 45.155)), ('rhine', ['elz_full', 'rhi_full'], (8.158, 48.0985), (4.05, 52.0))):
    p = path(files, a, b); L = np.r_[0, np.cumsum([km(x, y) for x, y in zip(p, p[1:])])]; print(name, len(p), 'km', L[-1])
    s = np.arange(0, L[-1], 1.); q = np.c_[np.interp(s, L, p[:, 0]), np.interp(s, L, p[:, 1])]
    keep = np.array(shapely.simplify(shapely.LineString(p), .004).coords)
    first = {}; near = {n: shapely.distance(g, shapely.points(q)) * 111 for n, g in G.items()}
    for n, d in near.items():
        t = d < 1.2
        if t.sum() >= 1: first[n] = (int(np.argmax(t)), int(t.sum()))
    print(sorted(first.items(), key=lambda z: z[1]))
    res[name] = {'km': float(L[-1]), 'pts': np.round(keep, 4).tolist(), 'countries': first}
json.dump(res, open(ROOT + '/stories/drop/routes.json', 'w')); print({k: len(v['pts']) for k, v in res.items()})
