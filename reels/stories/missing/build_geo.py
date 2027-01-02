"""Data of the reel "missing". Run after calc/relief_tex.py: python3 -I stories/missing/build_geo.py [parts: states japan towns table]
  states  out/missing/st_<region>.png: R (and B for a second state) = distance to the edge of the state that is lit up (128 + 12 per km, more = inside; the coast is no edge, so the colour runs out to the drawn shore),
          G = distance to the nearest border between two states, 0..255 = 0..8 km
  japan   stories/missing/outlines.json: the outline of Japan, for the slab that rises
  towns   stories/missing/towns.bin: the towns of the American East with their people, for the lights at night (float32: lon, lat, people)
  table   stories/missing/near.json: for some cities the nearest lost bomb and the distance
Borders: us-atlas 3.0.1 (Census Bureau) and world-atlas 2.0.2 (Natural Earth); towns: GeoNames (stories/midnights/towns.bin)."""
import sys, os, json, numpy as np, shapely, shapely.geometry as sg, shapely.ops as so
from PIL import Image
from scipy import ndimage as nd
from rasterio.features import rasterize
from rasterio.transform import from_origin
R = os.path.dirname(os.path.abspath(__file__)); ROOT = R + '/../..'; sys.path.insert(0, ROOT + '/calc'); OUT = ROOT + '/out/missing/'; PART = sys.argv[1:] or ['states', 'japan', 'towns', 'table']
if 'states' in PART:
    t = json.load(open(ROOT + '/node_modules/us-atlas/states-10m.json')); (sx, sy), (tx, ty) = t['transform']['scale'], t['transform']['translate']; arcs = [np.cumsum(np.array(a, float), 0) * [sx, sy] + [tx, ty] for a in t['arcs']]
    def ring(ids):
        o = []
        for i in ids: a = arcs[i] if i >= 0 else arcs[~i][::-1]; o += a.tolist()[1 if o else 0:]
        return o
    ST = {}; use = {}
    for g in t['objects']['states']['geometries']:
        P = [g['arcs']] if g['type'] == 'Polygon' else g['arcs']; ST[g['properties']['name']] = so.unary_union([sg.Polygon(ring(p[0]), [ring(q) for q in p[1:]]).buffer(0) for p in P])
        for p in P:
            for q in p:
                for i in q: use.setdefault(i if i >= 0 else ~i, set()).add(g['properties']['name'])
    inner = [arcs[i] for i, s in use.items() if len(s) > 1]   # an arc that two states share is a border on land
    M = json.load(open(OUT + 'tex/tex.json'))
    for reg, name, name2 in (('sou', 'Georgia', 'North Carolina'), ('njy', 'New Jersey', None), ('usa', 'North Carolina', None)):
        m = M[reg]; k = 2 if reg != 'usa' else 1; w, h, lo, la = m['w'] // k, m['h'] // k, m['lon0'], m['lat1']; dx, dy = m['dlon'] / w, m['dlat'] / h; box = sg.box(lo - 1, la - m['dlat'] - 1, lo + m['dlon'] + 1, la + 1); cos = np.cos(np.radians(la - m['dlat'] / 2)); T = from_origin(lo, la, dx / 2, dy / 2); s2 = (dy * 55.6, dx * 55.6 * cos)   # drawn twice as fine, then halved
        ra = lambda g, **q: rasterize([(x, 1) for x in g], (h * 2, w * 2), transform=T, dtype='uint8', **q); half = lambda a: a.reshape(h, 2, w, 2).mean((1, 3))
        def inside(nm):   # distance to the other states from inside the state and the sea off its coast, and the other way round
            rest = so.unary_union([g for n, g in ST.items() if n != nm and g.intersects(box)]); near = ST[nm].buffer(.35).difference(rest); a, b = ra([near]), ra([rest])
            return np.clip(128 + 12 * half(np.where(a > 0, nd.distance_transform_edt(b == 0, sampling=s2), -nd.distance_transform_edt(a == 0, sampling=s2))), 0, 255)
        e = half(nd.distance_transform_edt(ra([sg.LineString(x) for x in inner if len(x) > 1 and sg.LineString(x).intersects(box)], all_touched=True) == 0, sampling=s2))
        r = inside(name); q = np.dstack([r, np.clip(e / 8 * 255, 0, 255), inside(name2) if name2 else 0 * r]).astype('uint8'); Image.fromarray(q).save(OUT + f'st_{reg}.png', compress_level=4); print(reg, name, name2, w, h, os.path.getsize(OUT + f'st_{reg}.png') >> 10, 'KB', flush=True)
if 'japan' in PART:
    import ids
    P = [sg.Polygon(p[0]) for _, n, ps in ids.geoms() if n == 'Japan' for p in ps if len(p[0]) > 3]; P = [p for p in P if p.area > .0025]; O = {'Japan': [np.round(np.array(sg.polygon.orient(shapely.simplify(p, .004)).exterior.coords), 4).tolist() for p in P]}; json.dump(O, open(R + '/outlines.json', 'w'), separators=(',', ':')); print('Japan', len(P), 'islands', sum(map(len, O['Japan'])), 'points')
if 'towns' in PART:
    a = np.fromfile(ROOT + '/stories/midnights/towns.bin', '<f4').reshape(-1, 4); a = a[(a[:, 0] > -96) & (a[:, 0] < -60) & (a[:, 1] > 23) & (a[:, 1] < 50)][:, :3]; a.astype('<f4').tofile(R + '/towns.bin'); print('towns', len(a), 'people', round(a[:, 2].sum() / 1e6), 'million')
if 'table' in PART:
    B = {'1': ('Georgia', 31.90, -80.92), '2': ('New Jersey', 38.6, -73.4), '4': ('Japan', 27.5533, 131.3217), '5': ('mid-Atlantic', 32.91, -33.15), '+': ('North Carolina', 35.4928, -77.8587)}
    C = {'New York': (40.713, -74.006), 'Washington': (38.907, -77.037), 'Miami': (25.762, -80.192), 'Chicago': (41.878, -87.630), 'Houston': (29.760, -95.370), 'Los Angeles': (34.052, -118.244), 'Toronto': (43.653, -79.383), 'Mexico City': (19.433, -99.133), 'São Paulo': (-23.551, -46.633), 'London': (51.507, -.128), 'Lisbon': (38.722, -9.139), 'Paris': (48.857, 2.352), 'Lagos': (6.455, 3.394), 'Cairo': (30.044, 31.236), 'Delhi': (28.614, 77.209), 'Manila': (14.600, 120.984), 'Tokyo': (35.690, 139.692), 'Shanghai': (31.230, 121.474), 'Sydney': (-33.869, 151.209), 'Seoul': (37.567, 126.978), 'Honolulu': (21.307, -157.858)}
    def gc(a, b): p, q = map(np.radians, a), map(np.radians, b); (la, lo), (lb, mo) = list(p), list(q); return float(6371.0088 * 2 * np.arcsin(np.sqrt(np.sin((lb - la) / 2) ** 2 + np.cos(la) * np.cos(lb) * np.sin((mo - lo) / 2) ** 2)))
    O = {}
    for c, p in C.items(): d = {k: gc(p, v[1:]) for k, v in B.items()}; k = min(d, key=d.get); O[c] = {'at': [p[1], p[0]], 'bomb': k, 'place': B[k][0], 'km': round(d[k]), 'mi': round(d[k] / 1.609344), 'all': {a: round(b) for a, b in d.items()}}; print(f"{c:12s} {B[k][0]:15s} {d[k]:7.0f} km {d[k] / 1.609344:6.0f} mi", {a: round(b) for a, b in d.items()})
    print('Kikai', gc((27.5533, 131.3217), (28.29, 130.03)) , 'km'); json.dump({'bombs': B, 'cities': O}, open(R + '/near.json', 'w'), separators=(',', ':'), ensure_ascii=False)
