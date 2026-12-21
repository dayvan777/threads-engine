"""Builds stories/straight/geo.json from calc/straight.json (straight stretches, Natural Earth 10m) and
world-atlas countries-50m (all land borders, for drawing). Straight stretches are densified every 0.2 degrees
along the flat map, so d3 draws them as straight map lines rather than great circles.
Run:  python3 -I stories/straight/build_geo.py"""
import json, os, math
from collections import defaultdict
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(HERE + '/../../calc/straight.json'))
AF = set(S['africa'])
US = {'United States of America', 'Canada'}  # the two long US-Canada lines are drawn on their own
r3 = lambda v: round(v, 3)
def dens(a, b, step=.2):
    n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / step))
    return [[r3(a[0] + (b[0] - a[0]) * k / n), r3(a[1] + (b[1] - a[1]) * k / n)] for k in range(n + 1)]
runs = [(r, b) for b in S['borders'] for r in b['runs']]
ml = lambda rs: {'type': 'MultiLineString', 'coordinates': [dens(r['from'], r['to']) for r, b in sorted(rs, key=lambda x: min(x[0]['from'][0], x[0]['to'][0]))]}
out = {
  'straight_all': ml(runs),
  'straight_af': ml([x for x in runs if x[1]['a'] in AF and x[1]['b'] in AF]),
  'straight_rest': ml([x for x in runs if not (x[1]['a'] in AF and x[1]['b'] in AF) and not (x[1]['a'] in US and x[1]['b'] in US and x[0]['km'] > 900)]),
}
def pick(a, b, lo=None):
    rs = [x for x in runs if {x[1]['a'], x[1]['b']} == {a, b} and (lo is None or lo(x[0]))]
    return ml(rs)
out['us49'] = pick('United States of America', 'Canada', lambda r: abs(r['from'][1] - 49) < .1 and abs(r['to'][1] - 49) < .1 and r['km'] > 1000)
out['us141'] = pick('United States of America', 'Canada', lambda r: abs(r['from'][0] + 141) < .1 and r['km'] > 900)
out['egypt'] = ml([x for x in runs if 'Egypt' in (x[1]['a'], x[1]['b'])])
# all land borders at 50m, west to east, for the sweep
t = json.load(open(HERE + '/../../node_modules/world-atlas/countries-50m.json'))
sx, sy = t['transform']['scale']; tx, ty = t['transform']['translate']
arcs = []
for a in t['arcs']:
    x = y = 0; pts = []
    for dx, dy in a: x += dx; y += dy; pts.append([r3(x * sx + tx), r3(y * sy + ty)])
    arcs.append(pts)
use = defaultdict(set)
def walk(o, cid):
    if isinstance(o, int): use[o if o >= 0 else ~o].add(cid)
    else:
        for x in o: walk(x, cid)
for i, g in enumerate(t['objects']['countries']['geometries']): walk(g.get('arcs', []), i)
bl = [arcs[i] for i, u in use.items() if len(u) == 2]
out['borders_all'] = {'type': 'MultiLineString', 'coordinates': sorted(bl, key=lambda p: min(q[0] for q in p))}
json.dump(out, open(HERE + '/geo.json', 'w'), separators=(',', ':'))
print({k: len(v['coordinates']) for k, v in out.items()}, os.path.getsize(HERE + '/geo.json') // 1024, 'KB')
