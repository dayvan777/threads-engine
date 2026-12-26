#!/usr/bin/env python3
"""Reel "shadow": the green of Egypt (valley, delta, Faiyum) as a mask for the shader -> stories/shadow/green.png, 30" cells, lon 22..39, lat 33..20.
  python3 -I calc/shadow_green.py
Flat ground close to the river (Natural Earth, 10m) and little higher than it; the delta and the Faiyum by outline and height."""
import os, json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
R = os.path.dirname(os.path.abspath(__file__)) + '/..'; W, H_, LO, LA, ST = 2040, 1560, 22., 33., 1 / 120
J = json.load(open(R + '/out/shadow/tex/tex.json'))['way']; H = np.fromfile(R + '/out/shadow/tex/way.h16', '<f2').reshape(J['h'], J['w']).astype('f4'); st = J['dlon'] / J['w']; r0, c0 = round((J['lat1'] - LA) / st), round((LO - J['lon0']) / st); h = H[r0:r0 + H_, c0:c0 + W]; assert abs(st - ST) < 1e-9 and h.shape == (H_, W)
px = lambda p: ((p[0] - LO) / ST, (LA - p[1]) / ST); river = Image.new('L', (W, H_)); d = ImageDraw.Draw(river)
G = json.load(open(R + '/data/ne_10m_rivers_lake_centerlines.geojson')); n = 0
for f in G['features']:
    nm = str(f['properties'].get('name') or f['properties'].get('name_en') or ''); g = f['geometry']
    if g is None: continue
    if 'Nile' not in nm and 'Nil' not in nm and 'Rosetta' not in nm and 'Damietta' not in nm: continue
    for L in ([g['coordinates']] if g['type'] == 'LineString' else g['coordinates']):
        q = [p for p in L if 20 < p[1] < 32 and 28 < p[0] < 34]
        if len(q) > 1: d.line([px(p) for p in q], fill=255, width=2); n += len(q)
print('river points', n); riv = np.asarray(river) > 0; dist, (i, j) = ndi.distance_transform_edt(~riv, return_indices=True); base = ndi.minimum_filter(h, 9)[i, j]; lat = LA - (np.arange(H_) + .5)[:, None] * ST
reach = np.interp(lat, [24, 25.2, 26, 28, 30.1], [4, 6, 13, 17, 14]) * 1.08; g = (dist < reach) & (h < base + 20) & (lat > 23.95) & (lat < 30.4)
def poly(P): m = Image.new('L', (W, H_)); ImageDraw.Draw(m).polygon([px(p) for p in P], fill=255); return np.asarray(m) > 0
g |= poly([(31.2, 30.02), (30.62, 30.25), (29.95, 30.95), (29.85, 31.15), (30.4, 31.45), (31.1, 31.6), (31.9, 31.5), (32.2, 31.15), (32.15, 30.75), (31.75, 30.5)]) & (h > .3) & (h < 24); g |= poly([(30.35, 29.45), (30.6, 29.52), (31.0, 29.45), (31.02, 29.2), (30.75, 29.08), (30.45, 29.15)]) & (h > -48) & (h < 32)
a = ndi.gaussian_filter(ndi.median_filter(g.astype('f4'), 5), 1.3); print('green area, 1000 km2: %.1f' % ((a * np.cos(np.radians(lat))).sum() * (ST * 111.2) ** 2 / 1000)); Image.fromarray((a * 255).clip(0, 255).astype('uint8')).save(R + '/stories/shadow/green.png', optimize=True)
