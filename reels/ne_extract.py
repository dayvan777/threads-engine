"""Extract Natural Earth features into a story geo.json (d3 winding).
usage: python ne_extract.py <out geo.json> <name>=<file.geojson>:<PROP>=<v1>[|v2...] ...
e.g.   python ne_extract.py stories/darien/geo.json scotland=ne_50m_admin_0_map_subunits.geojson:SU_A3=SCT
Natural Earth: public domain, github.com/nvkelso/natural-earth-vector (geojson/)."""
import json, sys
from shapely.geometry import shape, mapping, MultiPolygon, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
out, cache = {}, {}
for spec in sys.argv[2:]:
    name, rest = spec.split('=', 1); path, cond = rest.split(':', 1); prop, vals = cond.split('=', 1)
    src = cache.setdefault(path, json.load(open(path)))
    g = unary_union([shape(f['geometry']).buffer(0) for f in src['features'] if str(f['properties'].get(prop)) in vals.split('|')])
    ps = list(g.geoms) if hasattr(g, 'geoms') else [g]
    out[name] = {'type': 'Feature', 'properties': {}, 'geometry': mapping(MultiPolygon([orient(p, sign=-1.0) for p in ps if isinstance(p, Polygon)]))}
    print(name, g.bounds, round(g.area, 3))
json.dump(out, open(sys.argv[1], 'w'), separators=(',', ':'))
