"""Shapes for the reel "guess3" from OpenStreetMap (© OpenStreetMap contributors, ODbL), https://api.openstreetmap.org/api/0.6/map?bbox=...
  python3 -I stories/guess3/osm.py <179.00,-8.66,179.23,-8.40>  -> fun.json: Funafuti: coast, reef, woods, beaches, the runway
  python3 -I stories/guess3/osm.py lake <23.690,60.755,23.760,60.822> <23.760,60.755,23.832,60.822> <relation/10180937/full>  -> lakeshape.json: Pyhajarvi in Tammela and the waters round it"""
import sys, os, json
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, R + '/../../calc'); import atoll
import shapely
from shapely.geometry import LineString, Polygon
from shapely.ops import polygonize, unary_union
LAKE = sys.argv[1] == 'lake'; N, W, Rl = atoll.load(sys.argv[2:] if LAKE else sys.argv[1:2]); xy = lambda r: [N[q][:2] for q in r if q in N]
def kind(k):
    g = [Polygon(xy(r)).buffer(0) for r, t in W.values() if t.get('natural') == k and len(r) > 3 and r[0] == r[-1]]
    for m, t in Rl.values():
        if t.get('natural') == k: o, i = ([LineString(xy(W[r][0])) for a, r, ro in m if a == 'way' and r in W and (ro == 'inner') == x and len(xy(W[r][0])) > 1] for x in (False, True)); p, q = (unary_union(list(polygonize(unary_union(z)))) if z else Polygon() for z in (o, i)); g.append(p.difference(q).buffer(0))
    return unary_union([x for x in g if not x.is_empty])
if LAKE: g = kind('water'); json.dump([[[[round(a, 6), round(b, 6)] for a, b in r.coords] for r in [p.exterior, *p.interiors]] for p in getattr(g, 'geoms', [g]) if p.area > 1e-7], open(R + '/lakeshape.json', 'w'), separators=(',', ':')); print(len(getattr(g, 'geoms', [g])), 'waters', os.path.getsize(R + '/lakeshape.json')); sys.exit()
land = unary_union([Polygon(p[0], p[1:]) for p in atoll.build([sys.argv[1]])['land']])
rings = lambda g: [[[[round(a, 5), round(b, 5)] for a, b in r.coords] for r in [p.exterior, *p.interiors]] for p in getattr(shapely.simplify(g, 3e-5), 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 2e-8]
J = {'land': rings(land), 'reef': rings(kind('reef')), 'wood': rings(unary_union([kind('wood'), kind('scrub')])), 'sand': rings(unary_union([kind('sand'), kind('beach')])), 'runway': [[[round(a, 5), round(b, 5)] for a, b in xy(r)] for r, t in W.values() if t.get('aeroway') == 'runway']}
json.dump(J, open(R + '/fun.json', 'w'), separators=(',', ':')); print({k: len(v) for k, v in J.items()}, os.path.getsize(R + '/fun.json'))
