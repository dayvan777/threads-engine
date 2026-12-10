"""Builds stories/gibraltar/geo.json from @geo-maps/countries-land-100m (OpenStreetMap data, ODbL:
(c) OpenStreetMap contributors). usage: python build_geo.py <path to map.geo.json>"""
import json, sys
from shapely.geometry import shape, mapping, box, MultiPolygon, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
src = json.load(open(sys.argv[1]))
win = box(-8.6, 32.8, -2.3, 39.7)
F = {f['properties']['A3']: shape(f['geometry']).buffer(0).intersection(win) for f in src['features'] if f['properties']['A3'] in ('ESP', 'MAR', 'GIB')}
F['ESP'] = F['ESP'].difference(F['GIB'])  # the OSM Spain polygon also covers Gibraltar
BORDER = F['GIB'].boundary.intersection(F['ESP'].buffer(.0004))
def cw(g, tol, min_area=2e-6):
    g = g.simplify(tol)
    ps = list(g.geoms) if hasattr(g, 'geoms') else [g]
    keep = []
    for p in ps:
        if not isinstance(p, Polygon) or p.area < min_area: continue
        p = Polygon(p.exterior)  # drop reservoirs and lake holes
        keep.append(orient(p, sign=-1.0))
    return {'type': 'Feature', 'properties': {}, 'geometry': mapping(MultiPolygon(keep))}
out = {'detailLand': cw(unary_union(list(F.values())), .00025), 'gibraltar': cw(F['GIB'], .00004, 0),
       'spain': cw(F['ESP'], .0004), 'morocco': cw(F['MAR'], .0004),
       'border': {'type': 'Feature', 'properties': {}, 'geometry': mapping(BORDER)}}
json.dump(out, open('stories/gibraltar/geo.json', 'w'), separators=(',', ':'))
print({k: len(json.dumps(v)) // 1024 for k, v in out.items()}, 'KB')
