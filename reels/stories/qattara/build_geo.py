"""The Qattara flood on ETOPO 2022 15" heights: shoreline, area and volume for each water level, the canal line and its profile, New Jersey for scale.
Run: python3 -I stories/qattara/build_geo.py (after calc/relief_tex.py) -> stories/qattara/geo.json"""
import sys, os, json, numpy as np, shapely
from scipy import ndimage as ndi
from rasterio.features import shapes; from rasterio.transform import from_origin
from shapely.geometry import shape, Polygon
R = os.path.dirname(os.path.abspath(__file__)); T = R + '/../../out/qattara/tex/'; m = json.load(open(T + 'tex.json'))['egy']; h = np.fromfile(T + 'egy.h16', '<f2').reshape(m['h'], m['w']).astype('f4'); st = m['dlon'] / m['w']
r0, r1, c0, c1 = [round(v / st) for v in (m['lat1'] - 30.62, m['lat1'] - 28.2, 25.5 - m['lon0'], 29.6 - m['lon0'])]; d = h[r0:r1, c0:c1]; lat = 30.62 - (np.arange(d.shape[0]) + .5) * st; cell = (111.195 * st) ** 2 * np.cos(np.radians(lat))[:, None] * np.ones(d.shape)
lab, _ = ndi.label(d < 0); at = lambda x, y: (round((30.62 - y) / st), round((x - 25.5) / st)); q = lab == lab[at(27.3, 29.6)]; print('deepest', d[q].min())
def basin(L): l, _ = ndi.label(q & (d < L)); s = ndi.sum(cell, l, range(1, l.max() + 1)); return l == 1 + int(np.argmax(s)) if len(s) else l > 0
tab = []
for L in range(-133, 1): g = q & (d < L); tab.append([L, round(float(cell[g].sum())), round(float(((L - d[g]) * cell[g]).sum() / 1e3), 1)])
print([r for r in tab if r[0] in (-133, -100, -80, -60, -50, 0)])
def outline(g, tol, least):
    P = [shape(s) for s, v in shapes(ndi.binary_closing(g, iterations=2).astype('uint8'), transform=from_origin(25.5, 30.62, st, st)) if v]; return [np.round(np.array(shapely.simplify(p.buffer(.004).buffer(-.004), tol).exterior.coords), 3).tolist() for p in sorted(P, key=lambda p: -p.area) if p.area > least]
sh60, sh0 = outline(q & (d < -60), .006, .01), outline(q, .008, .05); print('outlines', [len(p) for p in sh60], [len(p) for p in sh0])
A, B = (28.0167, 31.0916), (28.0167, 30.4042); n = 401; end = (26.746, 29.408)   # canal: the shortest line from the sea to ground at -60 m; the section then runs on into the deep part
z = lambda x, y: float(ndi.map_coordinates(h, [[(m['lat1'] - y) / st - .5], [(x - m['lon0']) / st - .5]], order=1)[0]); km = lambda a, b: 111.195 * np.hypot((a[0] - b[0]) * np.cos(np.radians(30.5)), a[1] - b[1])
S0 = (28.0167, 31.24); P = [S0, A, B, end]; K = np.r_[0, np.cumsum([km(a, b) for a, b in zip(P, P[1:])])]; g = np.r_[np.linspace(0, K[1], 25)[:-1], np.linspace(K[1], K[2], 201)[:-1], np.linspace(K[2], K[3], 177)];   # the canal gets half of the drawing
X, Y = np.interp(g, K, [p[0] for p in P]), np.interp(g, K, [p[1] for p in P]); pr = [round(z(x, y), 1) for x, y in zip(X, Y)]
i, j = 24, 224; print('canal', round(K[2] - K[1], 1), 'km; highest ground on it', max(pr[i:j + 1]), 'mean', np.mean(np.maximum(pr[i:j + 1], 0)))
sys.path.insert(0, R + '/../../calc'); t = json.load(open(R + '/../../node_modules/us-atlas/states-10m.json')); sc, tr = t['transform']['scale'], t['transform']['translate']; arcs = [np.cumsum(np.array(a), 0) * sc + tr for a in t['arcs']]
s = next(x for x in t['objects']['states']['geometries'] if x['properties']['name'] == 'New Jersey'); ring = lambda r: np.concatenate([(arcs[a] if a >= 0 else arcs[~a][::-1])[:-1] for a in r]); polys = [Polygon(ring(p[0])) for p in (s['arcs'] if s['type'] == 'MultiPolygon' else [s['arcs']])]
def flat(p, lo, la):
    c = np.radians(np.array(p)); lo, la = np.radians([lo, la]); k = np.sqrt(2 / (1 + np.sin(la) * np.sin(c[:, 1]) + np.cos(la) * np.cos(c[:, 1]) * np.cos(c[:, 0] - lo))) * 6371.0072; return np.round(np.c_[k * np.cos(c[:, 1]) * np.sin(c[:, 0] - lo), -k * (np.cos(la) * np.sin(c[:, 1]) - np.sin(la) * np.cos(c[:, 1]) * np.cos(c[:, 0] - lo))], 1)
big = max(polys, key=lambda p: p.area); nj = flat(shapely.simplify(big, .01).exterior.coords, *big.centroid.coords[0]); print('New Jersey', round(sum(Polygon(flat(p.exterior.coords, -74.6, 40)).area for p in polys)), 'km2')
json.dump({'tab': tab, 'sea60': sh60, 'sea0': sh0, 'canal': [A, B], 'kmCanal': float(K[2] - K[1]), 'prof': pr, 'i0': i, 'i1': j, 'kmProf': float(K[-1]), 'deep': [26.746, 29.408], 'nj': nj.tolist(), 'qat': flat(sh0[0], 27.4, 29.6).tolist()}, open(R + '/geo.json', 'w'), separators=(',', ':')); print(os.path.getsize(R + '/geo.json'))
