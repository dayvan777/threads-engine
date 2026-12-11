"""Builds stories/tordesillas/geo.json: 'bulge' (Brazil east of the Tordesillas meridian, 46.6W),
'conus' (the 48 contiguous states, for a true-size comparison) and the two hemisphere bands."""
import json, subprocess
from shapely.geometry import shape, mapping, box, MultiPolygon, Polygon
from shapely.geometry.polygon import orient
LINE = -46.6
js = '''const t=require("topojson-client"),w=require("world-atlas/countries-50m.json"),u=require("us-atlas/states-10m.json");
const skip=new Set(["Alaska","Hawaii","American Samoa","Guam","Commonwealth of the Northern Mariana Islands","Puerto Rico","United States Virgin Islands"]);
process.stdout.write(JSON.stringify({brazil:t.feature(w,w.objects.countries).features.find(f=>f.id==="076").geometry,
 conus:t.merge(u,u.objects.states.geometries.filter(g=>!skip.has(g.properties.name)))}))'''
d = json.loads(subprocess.check_output(['node', '-e', js]))
def cw(g):
    ps = list(g.geoms) if hasattr(g, 'geoms') else [g]
    return {'type': 'Feature', 'properties': {}, 'geometry': mapping(MultiPolygon([orient(p, sign=-1.0) for p in ps if isinstance(p, Polygon)]))}
def band(w, e):  # lon band, clockwise for d3, densified so edges follow meridians/parallels
    ring = [[w, la] for la in range(-80, 81, 5)] + [[lo, 80] for lo in range(int(w) + 5, int(e), 5)] + \
           [[e, la] for la in range(80, -81, -5)] + [[lo, -80] for lo in range(int(e) - 5, int(w), -5)] + [[w, -80]]
    return {'type': 'Feature', 'properties': {}, 'geometry': {'type': 'Polygon', 'coordinates': [ring]}}
br = shape(d['brazil'])
out = {'bulge': cw(br.intersection(box(LINE, -40, -30, 10))), 'conus': cw(shape(d['conus']).simplify(0.02)),
       'west': band(-178, LINE), 'east': band(LINE, 128),
       'meridian': {'type': 'Feature', 'properties': {}, 'geometry': {'type': 'LineString', 'coordinates': [[LINE, la] for la in range(80, -81, -2)]}}}
json.dump(out, open('stories/tordesillas/geo.json', 'w'), separators=(',', ':'))
print('bulge share of Brazil', round(br.intersection(box(LINE, -40, -30, 10)).area / br.area, 2))
