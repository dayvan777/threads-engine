"""Data of the reel "guess2": outlines of the five answers (walls of the slabs), rivers and lakes of Italy and Panama as a distance picture for the shader, the course of the canal.
Run after calc/relief_tex.py: python3 -I stories/guess2/build_geo.py -> stories/guess2/outlines.json, out/guess2/riv_<map>.png; the course of the canal is printed, it stands in scene.js
riv: red = distance to the nearest river in steps of 1/8 pixel of the relief picture (255 = 32 px and more), blue = lakes."""
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as nd
from rasterio.features import rasterize
from rasterio.transform import from_origin
import shapely, shapely.geometry as sg, shapely.ops as so
R = os.path.dirname(os.path.abspath(__file__)); ROOT = R + '/../..'; sys.path.insert(0, ROOT + '/calc'); import ids
OUT = ROOT + '/out/guess2/'; M = json.load(open(OUT + 'tex/tex.json'))
KEEP = {'Australia': (.3, .02), 'New Zealand': (.1, .006), 'Chile': (.02, .006), 'Panama': (.015, .003), 'Italy': (.15, .004)}; FAR = {'New Zealand': lambda x, y: x < 0 or y < -48, 'Chile': lambda x, y: x < -77}; O = {}   # smallest island, sq. degrees; how far the outline may be simplified
for _, n, ps in ids.geoms():
    if n not in KEEP: continue
    a, tol = KEEP[n]; P = [sg.Polygon(p[0]) for p in ps if len(p[0]) > 3]; P = [p for p in P if p.area > a and not (n in FAR and FAR[n](p.centroid.x, p.centroid.y))]
    O[n] = [np.round(np.array(sg.polygon.orient(shapely.simplify(p, tol)).exterior.coords), 4).tolist() for p in P]; q = np.concatenate(O[n]); b = [*q.min(0), *q.max(0)]; print(n, len(O[n]), 'islands', sum(map(len, O[n])), 'points, box', [round(v, 2) for v in b])
json.dump(O, open(R + '/outlines.json', 'w'), separators=(',', ':'))
RV = json.load(open(ROOT + '/data/ne_10m_rivers_lake_centerlines.geojson'))['features']; LK = json.load(open(ROOT + '/data/ne_50m_lakes.geojson'))['features']
for n in ('ita', 'pan'):
    m = M[n]; w, h, st = m['w'], m['h'], m['dlon'] / m['w']; tr = from_origin(m['lon0'], m['lat1'], st, st); box = sg.box(m['lon0'], m['lat1'] - m['dlat'], m['lon0'] + m['dlon'], m['lat1'])
    L = [(sg.shape(f['geometry']), f['properties'].get('name')) for f in RV if f['geometry']]; L = [g for g, q in L if g.intersects(box) and q not in ('Panama Canal', 'Suez Canal')]
    a = rasterize([(g, 1) for g in L], (h, w), transform=tr, dtype='uint8'); d = nd.distance_transform_edt(a == 0); rd = np.clip(nd.gaussian_filter(d, .8) * 8, 0, 255)
    lk = [sg.shape(f['geometry']) for f in LK if sg.shape(f['geometry']).intersects(box)]; b = rasterize([(g, 1) for g in lk], (h, w), transform=tr, dtype='uint8') if lk else np.zeros((h, w), 'uint8')
    Image.fromarray(np.dstack([rd, np.zeros((h, w)), nd.gaussian_filter(b.astype('f4'), .7) * 255]).astype('uint8')).save(OUT + f'riv_{n}.png', optimize=True); print(n, len(L), 'rivers', len(lk), 'lakes', os.path.getsize(OUT + f'riv_{n}.png'))
c = so.linemerge([g for f in RV if f['geometry'] and f['properties'].get('name') == 'Panama Canal' for g in getattr(sg.shape(f['geometry']), 'geoms', [sg.shape(f['geometry'])])]); print(c.geom_type, [len(g.coords) for g in getattr(c, 'geoms', [c])], c.bounds)
print([[round(x, 3), round(y, 3)] for g in getattr(c, 'geoms', [c]) for x, y in g.coords])
