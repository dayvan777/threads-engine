"""Builds stories/baarle/town.json from calc/baarle_work.json (see calc/baarle.py) and, for the wider
view, Belgium's outline from the @geo-maps/countries-land-10m npm package (OSM-derived, 10 m tolerance).
Run:  python3 -I stories/baarle/build_geo.py <path to geo-maps map.geo.json>
"""
import sys, os, json, math
from shapely.geometry import shape, mapping, box, Polygon, MultiPolygon, Point, LineString
from shapely.ops import unary_union, transform
HERE = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(HERE + '/../../calc/baarle_work.json'))
LON0, LAT0 = 4.93, 51.44
KX, KY = 111320 * math.cos(math.radians(LAT0)), 111194.0
tom = lambda g: transform(lambda x, y, z=None: ((x - LON0) * KX, (y - LAT0) * KY), g)
tod = lambda g: transform(lambda x, y, z=None: (x / KX + LON0, y / KY + LAT0), g)
rnd = lambda ring, n=6: [[round(x, n), round(y, n)] for x, y in ring]
def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon']

encl = []
for e in W['encl']:
    p = shape(e['geo']); c = p.representative_point() if e['id'] not in ('H1', 'H8') else p.centroid
    encl.append({'id': e['id'], 'c': e['c'], 'ha': e['ha'], 'counter': e['counter'], 'at': [round(c.x, 6), round(c.y, 6)],
                 'ring': rnd(p.exterior.coords), 'holes': [rnd(h.coords) for h in p.interiors]})
BE = unary_union([tom(shape(e['geo'])) for e in W['encl'] if e['c'] == 'BE'])
enc_border = unary_union([tom(shape(e['geo'])).boundary for e in W['encl']])

# Belgium proper for the wide view
bel = None
for f in json.load(open(sys.argv[1]))['features']:
    if f['properties'].get('A3') == 'BEL': bel = shape(f['geometry'])
main = max(polys(bel), key=lambda p: p.area)
reg = Polygon(main.exterior).intersection(box(4.45, 51.2, 5.45, 51.6))
be_main = [rnd(p.exterior.coords, 5) for p in polys(reg.simplify(0.00003))]

VIEW = box(4.900, 51.424, 4.960, 51.462)          # street-level scenes stay inside this box
blds, split = [], []
for b in W['blds']:
    p = shape(b['geo']); pm = tom(p)
    if b['s'] == 'X' and pm.intersects(enc_border):
        inb, outb = pm.intersection(BE), pm.difference(BE)
        if min(inb.area, outb.area) >= 10:
            c = p.centroid
            split.append({'id': b['id'], 'at': [round(c.x, 6), round(c.y, 6)], 'm2': round(pm.area), 'name': b.get('name'),
                          'be': [rnd(q.exterior.coords, 7) for q in polys(tod(inb))], 'nl': [rnd(q.exterior.coords, 7) for q in polys(tod(outb))]})
            continue
    if p.intersects(VIEW):
        blds.append({'s': 1 if b['s'] == 'BE' or (b['s'] == 'X' and pm.intersection(BE).area > pm.area / 2) else 0, 'r': rnd(p.exterior.coords, 7)})
print('split by the enclave border, >=10 m2 on each side:', len(split), ' other buildings in view:', len(blds))

WIDTH = {'motorway': 12, 'trunk': 10, 'primary': 9, 'secondary': 8, 'tertiary': 7, 'unclassified': 5.5, 'residential': 5.5, 'living_street': 5, 'pedestrian': 5,
         'primary_link': 6, 'secondary_link': 6, 'tertiary_link': 6, 'service': 3.2, 'track': 2.6, 'cycleway': 2, 'footway': 1.6, 'path': 1.6}
roads = []
for r in W['roads']:
    l = shape(r['geo']); w = WIDTH[r['hw']]
    if w < 3 and not l.intersects(VIEW): continue
    l = tod(tom(l).simplify(0.4))
    roads.append({'w': w, 'k': 2 if w >= 7 else 1 if w >= 5 else 0, 'p': rnd(l.coords, 6)})
print('roads', len(roads))

def bld_at(lon, lat):
    pt = Point(lon, lat); best = None
    for b in W['blds']:
        p = shape(b['geo']); d = p.distance(pt)
        if best is None or d < best[0]: best = (d, b, p)
    return best
poi = {}
for key, name in (('Zeeman', 'zeeman'), ('Loveren 19', 'loveren19'), ('Loveren 2', 'loveren2')):
    for x in W['poi'].get(key, []):
        if key == 'Loveren 2' and abs(x['at'][0] - 4.9183) > .0005: continue
        d, b, p = bld_at(*x['at']); pm = tom(p)
        info = {'at': [round(x['at'][0], 7), round(x['at'][1], 7)], 'building': b['id'], 'dist_deg': round(d, 7), 'side': b['s'], 'm2': round(pm.area),
                'be_m2': round(pm.intersection(BE).area), 'centre': [round(p.centroid.x, 7), round(p.centroid.y, 7)]}
        poi.setdefault(name, []).append(info); print(name, info)
out = {'encl': encl, 'be_main': be_main, 'blds': blds, 'split': split, 'roads': roads, 'poi': poi}
json.dump(out, open(HERE + '/town.json', 'w'), separators=(',', ':'))
print('town.json', os.path.getsize(HERE + '/town.json') // 1024, 'KB')
