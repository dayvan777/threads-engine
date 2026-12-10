"""Builds stories/manhattan/geo.json: a high-detail NYC-area land layer (Natural Earth 10m land with the
five boroughs cut in from city borough outlines) + Manhattan itself. Needs: node_modules/world-atlas, data/nyc_boroughs.geojson
(from github.com/codeforgermany/click_that_hood, public/data/new-york-city-boroughs.geojson)."""
import json, subprocess
from shapely.geometry import shape, mapping, box
from shapely.ops import unary_union
from shapely.geometry.polygon import orient
from shapely.geometry import MultiPolygon, Polygon
land = json.loads(subprocess.check_output(['node', '-e', '''
const t=require("topojson-client"),w=require("world-atlas/land-10m.json");
process.stdout.write(JSON.stringify(t.feature(w,w.objects.land)))''']))
B = json.load(open('data/nyc_boroughs.geojson'))
boro = {f['properties']['name']: shape(f['geometry']).buffer(0) for f in B['features']}
allb = unary_union(list(boro.values()))
win = box(-77.0, 38.3, -70.8, 43.2)
L = unary_union([shape(f['geometry']).buffer(0) for f in land['features']]).intersection(win)
# carve water around the boroughs (Hudson / East River / harbor), then put the detailed boroughs back
moat = allb.buffer(0.0075)
detail = L.difference(moat).union(allb).simplify(0.00012)
man = boro['Manhattan'].simplify(0.00008)
def cw(g):
    ps = list(g.geoms) if hasattr(g, 'geoms') else [g]
    return MultiPolygon([orient(p, sign=-1.0) for p in ps if isinstance(p, Polygon)])
def gj(g): g = cw(g); return {'type': 'Feature', 'properties': {}, 'geometry': mapping(g)}
json.dump({'detailLand': gj(detail), 'manhattan': gj(man),
           'boroughs': gj(unary_union([g for n, g in boro.items() if n != 'Manhattan']).simplify(0.0001))},
          open('stories/manhattan/geo.json', 'w'), separators=(',', ':'))
print('ok', len(json.dumps(mapping(detail))) // 1024, 'KB')
