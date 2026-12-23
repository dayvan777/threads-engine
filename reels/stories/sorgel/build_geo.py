"""What a 100 m (west) and 200 m (east) lower Mediterranean uncovers, on ETOPO 2022 (30"): new land by basin, the Adriatic, how far Venice ends up from the sea, shorelines.
Run: python3 -I stories/sorgel/build_geo.py (after calc/relief_tex.py) -> stories/sorgel/geo.json"""
import os, json, numpy as np
from scipy import ndimage as ndi
R = os.path.dirname(os.path.abspath(__file__)); T = R + '/../../out/sorgel/tex/'; m = json.load(open(T + 'tex.json'))['med']; h = np.fromfile(T + 'med.h16', '<f2').reshape(m['h'], m['w']).astype('f4'); st = m['dlon'] / m['w']
lon = m['lon0'] + (np.arange(m['w']) + .5) * st; lat = m['lat1'] - (np.arange(m['h']) + .5) * st; X, Y = np.meshgrid(lon, lat); cell = (111.195 * st) ** 2 * np.cos(np.radians(Y))
XY = [[30, 8.8], [36.6, 10.4], [37.05, 11.05], [37.8, 12.45], [37.95, 14.4], [38.2, 15.62], [38.35, 15.9], [39, 16.4], [40, 16.2], [40.5, 16], [41, 15], [41.5, 14], [42, 13], [43, 12], [44, 11.2], [46.2, 11]]   # the line between the basins: lat, lon; the same list is in scene.js
sea = np.where((X < -5.6) | ((Y > 42.9) & (X < 1)) | (Y > 46.1) | ((Y < 30.4) & (X > 32.2)) | (X > 36.6) | ((Y > 40) & (X > 26.15 + np.minimum(np.maximum(Y - 40, 0), .5) * 1.5)), 0, np.where(X > np.interp(Y, [a for a, _ in XY], [b for _, b in XY]), 2, 1))
W = (h < 0) & (sea > 0); lab, _ = ndi.label(W); at = lambda x, y: (int((m['lat1'] - y) / st), int((x - m['lon0']) / st)); W = lab == lab[at(5, 38.5)]; lv = np.where(sea == 2, -200, -100); dry = W & (h >= lv)
km = lambda g: float(cell[g].sum()); print('sea', km(W), 'new land', km(dry), 'west', km(dry & (sea == 1)), 'east', km(dry & (sea == 2)))
adr = W & (sea == 2) & (Y > 40.1) & (X < 19.9) & (X > 11.9); print('Adriatic', km(adr), 'dry', km(dry & adr), km(dry & adr) / km(adr))
wet = W & (h < lv); lw, _ = ndi.label(wet); s = ndi.sum(cell, lw, range(1, lw.max() + 1)); big = np.argsort(-s)[:4] + 1; print('waters left', [round(float(s[b - 1])) for b in big], [tuple(np.round([X[lw == b].mean(), Y[lw == b].mean()], 1)) for b in big])
V = (12.34, 45.44); d = 111.195 * np.hypot((X - V[0]) * np.cos(np.radians(44)), Y - V[1])
for n, g in (('any water left', wet), ('the main sea', np.isin(lw, big[:2]))): e = np.where(g, d, 1e9); j = np.unravel_index(e.argmin(), e.shape); print('Venice to', n, round(float(e[j])), 'km at', X[j], Y[j])
