"""Ruler borders: how much of the world's land borders are dead-straight lines?
Input: world-atlas countries-10m.json (Natural Earth 1:10m admin-0, TopoJSON). An arc used by two
different countries is a land border; an arc used by one is coast.
A border stretch counts as straight when every vertex on it stays within TOL km of the chord between its
ends, measured on a local flat map (x = lon * cos(lat), y = lat), and the stretch is at least LMIN km long.
Straight on that map means straight on an ordinary flat map: lines of latitude and longitude count.
Run:  python3 -I calc/straight.py [TOL_km LMIN_km]   writes calc/straight.json (with default settings)"""
import json, math, sys, os
from collections import defaultdict
HERE = os.path.dirname(os.path.abspath(__file__))
TOL = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0
LMIN = float(sys.argv[2]) if len(sys.argv) > 2 else 50.0
t = json.load(open(HERE + '/../node_modules/world-atlas/countries-10m.json'))
sx, sy = t['transform']['scale']; tx, ty = t['transform']['translate']
arcs = []
for a in t['arcs']:
    x = y = 0; pts = []
    for dx, dy in a: x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
    arcs.append(pts)
geoms = t['objects']['countries']['geometries']
use = defaultdict(set)
def walk(o, cid):
    if isinstance(o, int): use[o if o >= 0 else ~o].add(cid)
    else:
        for x in o: walk(x, cid)
for i, g in enumerate(geoms): walk(g.get('arcs', []), i)
name = lambda i: geoms[i]['properties']['name']
R = 6371.0
def km(a, b):
    la = math.radians((a[1] + b[1]) / 2)
    return math.hypot((b[0] - a[0]) * math.cos(la), b[1] - a[1]) * math.pi / 180 * R
def dev(p, a, b, la):  # distance (km) of p from the chord a-b on the local flat map
    c = math.cos(la); ax, ay, bx, by, px, py = a[0] * c, a[1], b[0] * c, b[1], p[0] * c, p[1]
    dx, dy = bx - ax, by - ay; L2 = dx * dx + dy * dy
    if L2 == 0: return math.hypot(px - ax, py - ay) * math.pi / 180 * R
    u = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L2))
    return math.hypot(px - ax - u * dx, py - ay - u * dy) * math.pi / 180 * R
def straight_runs(pts):
    """greedy: from i, extend j while all points between stay within TOL of chord i..j"""
    runs, i, n = [], 0, len(pts)
    while i < n - 1:
        j = i + 1; best = i + 1
        while j < n:
            la = math.radians((pts[i][1] + pts[j][1]) / 2)
            if all(dev(pts[k], pts[i], pts[j], la) <= TOL for k in range(i + 1, j)): best = j; j += 1
            else: break
        L = km(pts[i], pts[best])
        if L >= LMIN: runs.append((i, best, L))
        i = best
    return runs
borders = []   # (arc index, country a, country b, length km, straight runs)
for ai, users in use.items():
    if len(users) != 2: continue
    a, b = sorted(users); pts = arcs[ai]
    L = sum(km(p, q) for p, q in zip(pts, pts[1:]))
    rs = straight_runs(pts)
    borders.append({'arc': ai, 'a': name(a), 'b': name(b), 'km': L, 'runs': [{'km': r[2], 'from': pts[r[0]], 'to': pts[r[1]]} for r in rs]})
tot = sum(b['km'] for b in borders); st = sum(r['km'] for b in borders for r in b['runs'])
print(f'TOL {TOL} km, LMIN {LMIN} km: land borders {tot:,.0f} km, straight {st:,.0f} km = {st / tot:.1%}')
# per country
pc = defaultdict(lambda: [0.0, 0.0])
for b in borders:
    s = sum(r['km'] for r in b['runs'])
    for c in (b['a'], b['b']): pc[c][0] += b['km']; pc[c][1] += s
# continents from Natural Earth country names via a small lookup on centroid of the country's arcs
import statistics
cont = {}
def centroid(i):
    xs, ys = [], []
    def w(o):
        if isinstance(o, int):
            for p in arcs[o if o >= 0 else ~o][::10]: xs.append(p[0]); ys.append(p[1])
        else:
            for x in o: w(x)
    w(geoms[i].get('arcs', [])); return (statistics.median(xs), statistics.median(ys)) if xs else (0, 0)
AF = set()
for i, g in enumerate(geoms):
    x, y = centroid(i)
    if -20 <= x <= 52 and -36 <= y <= 38 and not (x > 34 and y > 12) and not (y > 30 and x > 33): AF.add(name(i))
for extra in ('Egypt', 'Libya', 'Algeria', 'Tunisia', 'Morocco', 'W. Sahara', 'Somalia', 'Somaliland', 'Djibouti', 'Eritrea', 'Sudan', 'Ethiopia'): AF.add(extra)
for drop in ('Israel', 'Palestine', 'Jordan', 'Saudi Arabia', 'Yemen', 'Lebanon', 'Syria', 'Cyprus', 'N. Cyprus', 'Spain', 'Portugal', 'Italy', 'Greece', 'Malta', 'Gibraltar'): AF.discard(drop)
afr = [b for b in borders if b['a'] in AF and b['b'] in AF]
atot = sum(b['km'] for b in afr); ast = sum(r['km'] for b in afr for r in b['runs'])
print(f'Africa: borders {atot:,.0f} km, straight {ast:,.0f} km = {ast / atot:.1%} of Africa; {ast / st:.1%} of the world\'s straight km')
rank = sorted(((v[1] / v[0], c, v[0], v[1]) for c, v in pc.items() if v[0] > 300), reverse=True)
print('straightest:', [(c, f'{s:.0%}', round(L)) for s, c, L, _ in rank[:14]])
print('no straight:', len([1 for s, *_ in rank if s == 0]), 'of', len(rank))
runs = sorted(((r['km'], b['a'], b['b'], r['from'], r['to']) for b in borders for r in b['runs']), reverse=True)
print('longest:', [(round(k), a, b, [round(v, 2) for v in f], [round(v, 2) for v in to]) for k, a, b, f, to in runs[:12]])
if len(sys.argv) == 1:
    json.dump({'tol_km': TOL, 'lmin_km': LMIN, 'land_border_km': round(tot), 'straight_km': round(st), 'africa_border_km': round(atot), 'africa_straight_km': round(ast),
               'africa': sorted(AF), 'countries': {c: {'border_km': round(v[0]), 'straight_km': round(v[1])} for c, v in pc.items()},
               'borders': [{**b, 'km': round(b['km'], 1), 'runs': [{**r, 'km': round(r['km'], 1)} for r in b['runs']]} for b in borders]},
              open(HERE + '/straight.json', 'w'))
