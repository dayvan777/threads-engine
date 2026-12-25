"""Small islands for the 3D maps from OpenStreetMap (© OpenStreetMap contributors, ODbL): land, lagoons and lights.
Run: python3 -I calc/atoll.py <dir with .osm files> <out.json> <file.osm> [more.osm]  -> {land: [rings...], water: [rings...], houses: [[lon, lat]...], places: [[name, lon, lat, kind]...]}
Data: https://api.openstreetmap.org/api/0.6/map?bbox=..."""
import sys, json
import xml.etree.ElementTree as ET
from shapely.geometry import LineString, Polygon, mapping
from shapely.ops import linemerge, polygonize, unary_union
def load(files):
    N, Wy, R = {}, {}, {}
    for f in files:
        for e in ET.parse(f).getroot():
            t = {c.get('k'): c.get('v') for c in e if c.tag == 'tag'}
            if e.tag == 'node': N[e.get('id')] = (float(e.get('lon')), float(e.get('lat')), t)
            elif e.tag == 'way': Wy[e.get('id')] = ([c.get('ref') for c in e if c.tag == 'nd'], t)
            elif e.tag == 'relation': R[e.get('id')] = ([(c.get('type'), c.get('ref'), c.get('role')) for c in e if c.tag == 'member'], t)
    return N, Wy, R
def build(files):
    N, W, R = load(files); xy = lambda refs: [N[r][:2] for r in refs if r in N]
    coast = [LineString(xy(r)) for r, t in W.values() if t.get('natural') == 'coastline' and len(xy(r)) > 1]
    rings = [p for p in polygonize(unary_union(coast))] ; big = sorted(rings, key=lambda p: -p.area)
    land = unary_union([p.buffer(0) for p in big]) if big else Polygon()
    # a ring inside another ring is the lagoon side of the coast: OSM draws the coast with land on the left
    ccw = [Polygon(l.coords) for l in ([linemerge(coast)] if len(coast) == 1 else getattr(linemerge(coast), 'geoms', [linemerge(coast)])) if l.is_ring]
    land = unary_union([p.buffer(0) for p in ccw if p.exterior.is_ccw]); holes = [p.buffer(0) for p in ccw if not p.exterior.is_ccw]
    if holes: land = land.difference(unary_union(holes))
    wat = [Polygon(xy(r)).buffer(0) for r, t in W.values() if t.get('natural') == 'water' and len(xy(r)) > 3 and r[0] == r[-1]]
    for m, t in R.values():
        if t.get('natural') == 'water':
            o = [LineString(xy(W[r][0])) for k, r, role in m if k == 'way' and r in W and role != 'inner' and len(xy(W[r][0])) > 1]; i = [LineString(xy(W[r][0])) for k, r, role in m if k == 'way' and r in W and role == 'inner' and len(xy(W[r][0])) > 1]
            po = unary_union(list(polygonize(unary_union(o)))) if o else None
            if po is not None and not po.is_empty: wat.append(po.difference(unary_union(list(polygonize(unary_union(i))))) if i else po)
    water = unary_union(wat) if wat else Polygon()
    houses = [[round(sum(q[0] for q in p) / len(p), 6), round(sum(q[1] for q in p) / len(p), 6)] for p in (xy(r) for r, t in W.values() if 'building' in t) if p]
    places = [[t.get('name:en') or t.get('name'), round(x, 5), round(y, 5), t['place']] for x, y, t in N.values() if 'place' in t and t.get('name')] + [[t.get('name:en') or t.get('name'), round(xy(r)[0][0], 5), round(xy(r)[0][1], 5), t['place']] for r, t in W.values() if 'place' in t and t.get('name')]
    rn = lambda g: [[[ [round(a, 6), round(b, 6)] for a, b in r.coords] for r in [p.exterior, *p.interiors]] for p in getattr(g, 'geoms', [g]) if not p.is_empty]
    return {'land': rn(land), 'water': rn(water), 'houses': houses, 'places': places}
if __name__ == '__main__':
    d, out, *fs = sys.argv[1:]; J = build([f'{d}/{f}' for f in fs]); json.dump(J, open(out, 'w'))
    km2 = lambda L: sum(Polygon(p[0], p[1:]).area for p in L) * 111.2 ** 2; print(out, 'land parts', len(J['land']), f"{km2(J['land']):.1f} km2", 'water', len(J['water']), f"{km2(J['water']):.1f} km2", 'houses', len(J['houses'])); print(J['places'])
