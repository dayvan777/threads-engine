"""Route 17 across the Darien on ETOPO 2022: the ground along it, the places of the 294 charges in 14 rows, and a schematic Pan-American Highway with its gap.
Run: python3 -I stories/cut/build_geo.py (after calc/relief_tex.py) -> stories/cut/geo.json"""
import sys, os, json, numpy as np
from scipy import ndimage as ndi
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, R + '/../../calc'); import fake
T = R + '/../../out/cut/tex/'; m = json.load(open(T + 'tex.json'))['dar']; h = ndi.gaussian_filter(np.fromfile(T + 'dar.h16', '<f2').reshape(m['h'], m['w']).astype('f4'), 2); st = m['dlon'] / m['w']
c = fake.spline(fake.CANAL, 200); K = np.array([111.2 * np.cos(np.radians(8.65)), 111.2]); s = np.r_[0, np.cumsum(np.hypot(*(np.diff(c, axis=0) * K).T))]; z = ndi.map_coordinates(h, [(m['lat1'] - c[:, 1]) / st - .5, (c[:, 0] - m['lon0']) / st - .5], order=1)
land = np.where(z > 1)[0]; a, b = land[0], land[-1]; print('whole line', round(s[-1], 1), 'km; first and last land', c[a], c[b], 'km between', round(s[b] - s[a], 1), 'highest', round(float(z.max())))
at = lambda k: [round(float(np.interp(k, s, c[:, j])), 5) for j in (0, 1)]
g = np.linspace(s[a] + .4, s[b] - .4, 294); g2 = np.linspace(0, s[-1], 260); json.dump({'bombs': [at(k) for k in g], 'line': [at(k) for k in np.linspace(s[a], s[b], 90)], 'prof': [round(float(v), 1) for v in np.interp(g2, s, z)], 'ka': float(s[a] / s[-1]), 'kb': float(s[b] / s[-1]), 'km': float(s[b] - s[a]),
  'north': [[-148.5, 70.2], [-147.7, 64.8], [-141, 62.6], [-135, 60.7], [-122.7, 58.8], [-120.2, 55.8], [-114, 51], [-111.9, 40.8], [-106.6, 35.1], [-99.5, 27.5], [-99.1, 19.4], [-92.1, 14.9], [-89.2, 13.7], [-86.3, 12.1], [-84.1, 9.9], [-82.4, 8.4], [-79.5, 9.0], [-77.69, 8.16]],
  'south': [[-68.3, -54.8], [-69.2, -51.6], [-67.5, -45.9], [-65, -40.8], [-58.4, -34.6], [-68.8, -32.9], [-70.7, -33.4], [-71.3, -29.9], [-70.3, -18.5], [-77, -12], [-81.3, -4.9], [-78.5, -.2], [-76.5, 3.4], [-75.6, 6.2], [-76.73, 8.09]]}, open(R + '/geo.json', 'w'))
