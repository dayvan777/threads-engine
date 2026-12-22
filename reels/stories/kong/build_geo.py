"""The Niger (OpenStreetMap, (c) OpenStreetMap contributors), the invented range and the ground under it. Run: python3 -I stories/kong/build_geo.py <osm dir with nigr_full.osm> -> stories/kong/geo.json"""
import sys, os, json, heapq, numpy as np, xml.etree.ElementTree as E
D = sys.argv[1]; R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, R + '/../../calc'); import fake, shapely
from shapely.geometry import LineString
RD = np.pi / 180
def km(a, b): return 12742 * np.arcsin(np.sqrt(np.sin((b[1] - a[1]) * RD / 2) ** 2 + np.cos(a[1] * RD) * np.cos(b[1] * RD) * np.sin((b[0] - a[0]) * RD / 2) ** 2))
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

P = path(['nigr_full'], (-10.658, 9.146), (6.07, 4.27)); L = float(sum(km(a, b) for a, b in zip(P, P[1:]))); print('Niger', round(L), 'km', P[0], P[-1])
T = R + '/../../out/kong/tex/'; m = json.load(open(T + 'tex.json'))['kon']; h = np.fromfile(T + 'kon.h16', '<f2').reshape(m['h'], m['w']).astype('f4'); f = np.fromfile(T + 'kon.fh.h16', '<f2').reshape(m['h'], m['w']).astype('f4'); st = m['dlon'] / m['w']
c = fake.spline(fake.RANGE['kong'][0]); c = c[(c[:, 0] >= -13.2) & (c[:, 0] <= 14)]; k = np.r_[0, np.cumsum([km(a, b) for a, b in zip(c, c[1:])])]; q = np.linspace(0, k[-1], 301); X, Y = np.interp(q, k, c[:, 0]), np.interp(q, k, c[:, 1])
def top(a, w):   # the highest ground within w degrees of the line: what a traveller would call the mountains
    return [float(a[max(0, int((m['lat1'] - y - w) / st)):int((m['lat1'] - y + w) / st), max(0, int((x - w - m['lon0']) / st)):int((x + w - m['lon0']) / st)].max()) for x, y in zip(X, Y)]
real, fk = top(h, .12), top(h + f, .12); print('length', round(k[-1]), 'real: median', np.median(real), 'max', max(real), 'at', X[int(np.argmax(real))], '| invented max', max(fk))
i, j = int((m['lat1'] - 9.15) / st), int((-4.61 - m['lon0']) / st); print('Kong town', h[i, j], 'highest within 50 km', h[i - 108:i + 108, j - 108:j + 108].max())
from scipy.ndimage import gaussian_filter1d as sm; fk = sm(np.array(fk), 1.6)   # drawn as peaks, not as a comb
json.dump({'niger': np.round(np.array(shapely.simplify(LineString(P), .01).coords), 3).tolist(), 'km': L, 'len': float(k[-1]), 'lon': np.round(X, 2).tolist(), 'real': np.round(real).tolist(), 'fake': np.round(fk).tolist(), 'range': np.round(fake.spline(fake.RANGE['kong'][0], 12), 3).tolist()}, open(R + '/geo.json', 'w'), separators=(',', ':'))
