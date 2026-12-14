"""Half-of-humanity circle (Quah 2015): 3,300 km around Mong Khet, Myanmar.
Writes circle + the land inside it, from Natural Earth 50m map subunits (public domain).
usage: python3 build_geo.py <ne_50m_admin_0_map_subunits.geojson>
Rivers come from data/ne_50m_rivers_lake_centerlines.geojson."""
import json, math, sys, os
from shapely.geometry import shape, mapping, Polygon, MultiPolygon, LineString
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
C, R = (99.38, 21.70), 3300 / 6371.0
def dest(lon, lat, brg, d):
    la1, lo1, b = math.radians(lat), math.radians(lon), math.radians(brg)
    la2 = math.asin(math.sin(la1) * math.cos(d) + math.cos(la1) * math.sin(d) * math.cos(b))
    lo2 = lo1 + math.atan2(math.sin(b) * math.sin(d) * math.cos(la1), math.cos(d) - math.sin(la1) * math.sin(la2))
    return (math.degrees(lo2), math.degrees(la2))
ring = [dest(*C, 360 - i, R) for i in range(0, 361)]  # counter-bearing order
circ = Polygon(ring)
src = json.load(open(sys.argv[1]))
land = unary_union([shape(f['geometry']).buffer(0) for f in src['features']])
inside = land.intersection(circ)
ps = [p for p in (inside.geoms if hasattr(inside, 'geoms') else [inside]) if isinstance(p, Polygon)]
feat = lambda g: {'type': 'Feature', 'properties': {}, 'geometry': mapping(g)}
out = {'inside': feat(MultiPolygon([orient(p, sign=-1.0) for p in ps])),
       'ring': feat(LineString(circ.exterior.coords))}
# land outside the circle, simplified, without Antarctica (the whole-world shot)
rest = land.difference(circ).simplify(0.05)
rs = [q for q in (rest.geoms if hasattr(rest, 'geoms') else [rest]) if isinstance(q, Polygon) and q.area > 0.05 and q.bounds[1] > -60]
out['outside'] = feat(MultiPolygon([orient(q, sign=-1.0) for q in rs]))
from shapely.ops import linemerge
riv = json.load(open(os.path.join(os.path.dirname(__file__), '../../data/ne_50m_rivers_lake_centerlines.geojson')))
for key, names in [('ganges', ['Ganges', 'Brahmaputra']), ('yangtze', ['Yangtze', 'Chang Jiang']), ('huang', ['Huang']), ('mekong', ['Mekong'])]:
    ls = unary_union([shape(f['geometry']) for f in riv['features'] if (f['properties'].get('name') or '') in names])
    out[key] = feat(linemerge(ls) if ls.geom_type == 'MultiLineString' else ls)
json.dump(out, open(os.path.join(os.path.dirname(__file__), 'geo.json'), 'w'), separators=(',', ':'))
print('inside polys', len(ps), 'bounds', inside.bounds)
