#!/usr/bin/env python3
"""Reel "shadow": the lights that come on inside the shadow -> stories/shadow/lights.bin, float32 rows [lon, lat, size, when 0..1].
  python3 -I calc/shadow_lights.py <earth-night.jpg, 4096 x 2048, NASA Black Marble as shipped by the npm package three-globe>
NASA's picture has cells of 10 km. Inside each lit cell the lights are strewn at random over the ground, low and level ground first (the Nile valley, coasts, basins),
and every place with 500+ people of GeoNames (stories/midnights/towns.bin) gets its own cluster at its true spot. Only the strip and 60 km round it are kept."""
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
R = os.path.dirname(os.path.abspath(__file__)) + '/..'; rng = np.random.default_rng(2027)
J = json.load(open(R + '/out/shadow/tex/tex.json'))['way']; H = np.fromfile(R + '/out/shadow/tex/way.h16', '<f2').reshape(J['h'], J['w']).astype('f4'); lon0, lat1, st = J['lon0'], J['lat1'], J['dlon'] / J['w']
S = np.fromfile(R + '/out/shadow/strip.bin', '<f2').reshape(525, 1050, 4).astype('f4')
def cross(lo, la): return ndi.map_coordinates(S[..., 0], [(42 - la) * 15 - .5, (lo + 14) * 15 - .5], order=1, mode='nearest')
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype('f4'); L = np.clip(im[..., 0] - .55 * im[..., 2] - 9, 0, None); L = .7 * L + .3 * ndi.gaussian_filter(L, .8); L = L / np.percentile(L[L > 3], 99.5); d = 360 / 4096
out = []; slope = ndi.maximum_filter(H, 3) - ndi.minimum_filter(H, 3)
for y in range(int((90 - 42) / d), int((90 - 7) / d)):
    for x in range(int((lon0 + 180) / d), int((lon0 + J['dlon'] + 180) / d)):
        v = min(L[y, x], 1.3)
        if v < .025: continue
        a, b = x * d - 180, 90 - (y + 1) * d
        if abs(cross(np.array([a + d / 2]), np.array([b + d / 2]))[0]) > 1.5: continue
        c0, r0 = int((a - lon0) / st), int((lat1 - b - d) / st); h = H[r0:r0 + 11, c0:c0 + 11]; s = slope[r0:r0 + 11, c0:c0 + 11]
        if h.size < 121 or (h > 0).sum() < 6: continue
        lo = np.percentile(h[h > 0], 12); w = np.where(h > 0, np.exp(-np.maximum(h - lo - 6, 0) / 14) * np.exp(-s / 25) + .004, 0); w = w * rng.gamma(.55, 1, w.shape); w /= w.sum(); n = rng.poisson(170 * v ** .95)
        k = rng.choice(121, n, p=w.ravel()); q = rng.random((n, 2)); out.append(np.stack([lon0 + (c0 + k % 11 + q[:, 0]) * st, lat1 - (r0 + k // 11 + q[:, 1]) * st, np.clip(rng.lognormal(-.35, .55, n) * (.55 + .6 * v), .25, 2.2), rng.random(n)], 1))
A = np.concatenate(out); print('from the picture', len(A))
T = np.fromfile(R + '/stories/midnights/towns.bin', '<f4').reshape(-1, 4); k = (T[:, 0] > -13.5) & (T[:, 0] < 55.5) & (T[:, 1] > 7.5) & (T[:, 1] < 41.5); T = T[k]; T = T[np.abs(cross(T[:, 0], T[:, 1])) < 1.5]; B = []
for lo, la, pop, _ in T:
    n = int(np.clip((pop / 1500) ** .68, 2, 420)); r = .9 * (pop / 1e5) ** .42; g = rng.normal(0, 1, (n, 2)) * r * .55; g[0] = 0; B.append(np.stack([lo + g[:, 0] / 111.3 / np.cos(np.radians(la)), la + g[:, 1] / 110.9, np.clip(rng.lognormal(-.2, .5, n) * (.6 + .16 * np.log10(max(pop, 1000) / 1000)), .3, 2.6), rng.random(n)], 1))
B = np.concatenate(B); hb = ndi.map_coordinates(H, [(lat1 - B[:, 1]) / st - .5, (B[:, 0] - lon0) / st - .5], order=1); B = B[hb > .5]; print('towns', len(T), 'lights', len(B)); A = np.concatenate([A, B]); A = A[np.abs(cross(A[:, 0], A[:, 1])) < 1.45]
# the villages along the Nile between Aswan and Beni Suef: one unbroken ribbon in every photo from space
for f in json.load(open(R + '/data/ne_10m_rivers_lake_centerlines.geojson'))['features']:
    if (f['properties'].get('name_en') or f['properties'].get('name')) != 'Nile' or f['geometry'] is None: continue
    for l in ([f['geometry']['coordinates']] if f['geometry']['type'] == 'LineString' else f['geometry']['coordinates']):
        l = np.array(l)[:, :2]; k = (l[:, 1] > 23.9) & (l[:, 1] < 29.2)
        if k.sum() < 4: continue
        l = l[k]; g = np.r_[0, np.cumsum(np.hypot(np.diff(l[:, 0]) * .9, np.diff(l[:, 1])) * 111)]; n = int(g[-1] * 9); u = np.sort(rng.random(n)) * g[-1]; dens = .5 + .5 * np.sin(u / 23) * np.sin(u / 7.3 + 1); u = u[rng.random(n) < .35 + .65 * dens]; n = len(u)
        x, y = np.interp(u, g, l[:, 0]) + rng.normal(0, .034, n), np.interp(u, g, l[:, 1]) + rng.normal(0, .034, n); h = ndi.map_coordinates(H, [(lat1 - y) / st - .5, (x - lon0) / st - .5], order=1); k = (h > 1) & (h < 105); A = np.concatenate([A, np.stack([x[k], y[k], np.clip(rng.lognormal(-.55, .5, k.sum()), .25, 1.5), rng.random(k.sum())], 1)]); print('along the Nile', k.sum())
A = A[np.abs(cross(A[:, 0], A[:, 1])) < 1.45]; A.astype('<f4').tofile(R + '/stories/shadow/lights.bin'); print(len(A), 'lights', os.path.getsize(R + '/stories/shadow/lights.bin') // 1024, 'KB; in Egypt', ((A[:, 0] > 24.7) & (A[:, 0] < 36) & (A[:, 1] > 22)).sum())
