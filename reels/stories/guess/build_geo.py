"""Data of the reel "guess": outlines of the five answers (walls of the slabs), rivers as a distance picture for the shader, the green valley of the Nile.
Run after calc/relief_tex.py: python3 -I stories/guess/build_geo.py -> stories/guess/outlines.json, out/guess/riv_<map>.png
riv: red = distance to the nearest river in steps of 1/8 pixel of the relief picture (255 = 32 px and more), green = farmland along the Nile, blue = lakes."""
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as nd
from rasterio.features import rasterize
from rasterio.transform import from_origin
import shapely, shapely.geometry as sg
R = os.path.dirname(os.path.abspath(__file__)); ROOT = R + '/../..'; sys.path.insert(0, ROOT + '/calc'); import ids
OUT = ROOT + '/out/guess/'; M = json.load(open(OUT + 'tex/tex.json'))
# ---------- outlines
KEEP = {'Italy': .15, 'Japan': .25, 'Egypt': 1, 'Czechia': 1, 'France': .5}; O = {}
for _, n, ps in ids.geoms():
    if n not in KEEP: continue
    P = [sg.Polygon(p[0]) for p in ps if len(p[0]) > 3]; P = [p for p in P if p.area > KEEP[n]]
    O[n] = [np.round(np.array(sg.polygon.orient(shapely.simplify(p, .004)).exterior.coords), 4).tolist() for p in P]; print(n, [len(r) for r in O[n]])
json.dump(O, open(R + '/outlines.json', 'w'), separators=(',', ':'))
# ---------- rivers
RV = json.load(open(ROOT + '/data/ne_10m_rivers_lake_centerlines.geojson'))['features']; LK = json.load(open(ROOT + '/data/ne_50m_lakes.geojson'))['features']
DROP = {'Suez Canal', 'Ismailiya Canal'}
for n in ('ita', 'jap', 'egy', 'cze', 'gui'):
    m = M[n]; w, h, st = m['w'], m['h'], m['dlon'] / m['w']; tr = from_origin(m['lon0'], m['lat1'], st, st); box = sg.box(m['lon0'], m['lat1'] - m['dlat'], m['lon0'] + m['dlon'], m['lat1'])
    L = [(sg.shape(f['geometry']), f['properties'].get('name')) for f in RV if f['geometry']]; L = [(g, q) for g, q in L if g.intersects(box) and q not in DROP]
    if n == 'egy':   # dry hollows below sea level (Qattara, Siwa, Faiyum) are not coast: lift them to 3 m, or the shader would draw a shore line in the desert
        z = np.fromfile(OUT + 'tex/egy.h16', '<f2').reshape(h, w).astype('f4'); lab, k = nd.label(z < 0); big = np.flatnonzero(np.bincount(lab.ravel())[1:] > 250000) + 1; sea = np.isin(lab, big); hol = (z < 3) & (nd.distance_transform_edt(~sea) > 4) & ~sea; z[hol] = 3; z.astype('<f2').tofile(OUT + 'tex/egy.h16'); print('sea parts', len(big), 'hollow cells lifted', int(hol.sum()))
    a = rasterize([(g, 1) for g, _ in L], (h, w), transform=tr, dtype='uint8', all_touched=False); d = nd.distance_transform_edt(a == 0); rd = np.clip(nd.gaussian_filter(d, .8) * 8, 0, 255)
    lk = [sg.shape(f['geometry']) for f in LK if sg.shape(f['geometry']).intersects(box)]; b = rasterize([(g, 1) for g in lk], (h, w), transform=tr, dtype='uint8') if lk else np.zeros((h, w), 'uint8'); g = np.zeros((h, w))
    if n == 'egy':
        z = np.fromfile(OUT + 'tex/egy.h16', '<f2').reshape(h, w).astype('f4'); nile = rasterize([(q, 1) for q, k in L if k in ('Nile', 'Rosetta Branch', 'Damietta Branch')], (h, w), transform=tr, dtype='uint8'); low = nd.minimum_filter(z, 9)
        lat = m['lat1'] - (np.arange(h) + .5) * st; lon = m['lon0'] + (np.arange(w) + .5) * st; lo, la = np.meshgrid(lon, lat); dn, ix = nd.distance_transform_edt(nile == 0, return_indices=True); hr = low[ix[0], ix[1]]
        val = (z - hr < 16) & (dn * st * 111 < 21) & (la > 24.0) & (la < 30.2); delta = rasterize([(sg.Polygon([(31.2, 29.9), (30.75, 30.35), (29.95, 30.95), (30.0, 31.3), (31.2, 31.7), (32.0, 31.6), (32.35, 31.1), (32.2, 30.55), (31.55, 30.15)]), 1)], (h, w), transform=tr, dtype='uint8').astype(bool) & (z < 24)
        fay = (z < 26) & (lo > 30.38) & (lo < 31.12) & (la > 29.05) & (la < 29.62); q = val | delta | fay; lab, k = nd.label(nd.binary_closing(q, iterations=2)); keep = np.unique(lab[(nile > 0) & (la > 24)]); q = (np.isin(lab, keep[keep > 0]) | fay); q &= b == 0; g = np.clip(nd.gaussian_filter(q.astype('f4'), .9), 0, 1) * 255; print('green km2', round(float((q * (st * 111.2) ** 2 * np.cos(np.radians(la))).sum())))
    Image.fromarray(np.dstack([rd, g, nd.gaussian_filter(b.astype('f4'), .7) * 255]).astype('uint8')).save(OUT + f'riv_{n}.png', optimize=True); print(n, len(L), os.path.getsize(OUT + f'riv_{n}.png'))
