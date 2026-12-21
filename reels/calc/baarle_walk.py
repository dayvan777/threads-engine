"""One street, many borders: walk down Visweg (Baarle) and count the times you change country.
Reads calc/baarle_work.json (from calc/baarle.py), writes stories/baarle/walk.json.
The street is sampled every 0.5 m; a stretch shorter than 3 m in one country is merged into its
neighbours, so a line that only grazes a corner is not counted.
Run:  python3 -I calc/baarle_walk.py"""
import json, math, os
from shapely.geometry import shape, LineString, Point
from shapely.ops import unary_union, linemerge, substring
from shapely.prepared import prep
HERE = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(HERE + '/baarle_work.json'))
BE = unary_union([shape(e['geo']) for e in W['encl'] if e['c'] == 'BE'] + [shape(g) for g in W['be_other']]).difference(
    unary_union([shape(e['geo']) for e in W['encl'] if e['c'] == 'NL']))
P = prep(BE)
KX, KY = 111320 * math.cos(math.radians(51.44)), 111194
STREET, MIN, END = 'Visweg', 3.0, 800.0   # walk the first 800 m from the south end; the last crossing is at 770 m
# the street itself (not the cycle path beside it): car and residential ways only, merged into one line;
# Visweg splits in two at the Kapelstraat crossing and we walk the southern, 970 m part
CAR = {'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'pedestrian', 'service'}
u = unary_union([LineString(r['geo']['coordinates']) for r in W['roads'] if r['name'] == STREET and r['hw'] in CAR])
m = linemerge(u) if u.geom_type == 'MultiLineString' else u
line = min(m.geoms if hasattr(m, 'geoms') else [m], key=lambda g: Point(4.93624, 51.43423).distance(g))
if line.coords[0][1] > line.coords[-1][1]: line = LineString(line.coords[::-1])   # walk south to north
pts = list(line.coords)
cum = [0.0]
for a, b in zip(pts, pts[1:]): cum.append(cum[-1] + math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY))
L = cum[-1]
def at(d):  # point at distance d metres along the street
    i = max(0, min(len(cum) - 2, next((k for k in range(len(cum) - 1) if cum[k + 1] >= d), len(cum) - 2)))
    f = (d - cum[i]) / ((cum[i + 1] - cum[i]) or 1)
    return (pts[i][0] + f * (pts[i + 1][0] - pts[i][0]), pts[i][1] + f * (pts[i + 1][1] - pts[i][1]))
step = .5; n = int(L / step)
runs = []
for i in range(n + 1):
    d = min(L, i * step); v = P.contains(Point(*at(d)))
    if runs and runs[-1][0] == v: runs[-1][2] = d
    else: runs.append([v, d, d])
# merge stretches shorter than MIN metres (the first and last ones are trimmed instead)
changed = True
while changed:
    changed = False
    for i, r in enumerate(runs):
        if r[2] - r[1] < MIN:
            if 0 < i < len(runs) - 1: runs[i - 1][2] = runs[i + 1][2]; del runs[i:i + 2]
            else: del runs[i]
            changed = True; break
d0, d1 = runs[0][1], min(runs[-1][2], END)
runs = [r for r in runs if r[1] < d1]; runs[-1][2] = d1
out = {'street': STREET, 'length_m': round(d1 - d0, 1), 'crossings': len(runs) - 1,
       'runs': [{'be': r[0], 'from': round(r[1] - d0, 1), 'to': round(r[2] - d0, 1)} for r in runs],
       'path': [[round(x, 7), round(y, 7)] for x, y in [at(d0 + k * (d1 - d0) / 400) for k in range(401)]]}
json.dump(out, open(HERE + '/../stories/baarle/walk.json', 'w'), separators=(',', ':'))
print(STREET, out['length_m'], 'm,', out['crossings'], 'crossings')
print(' '.join(('BE' if r['be'] else 'NL') + ' %d-%d' % (r['from'], r['to']) for r in out['runs']))
