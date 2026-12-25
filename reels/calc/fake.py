"""Mountains that only existed on maps, and the raster of the Guiana 'island'. Used by relief_tex.py."""
import os, json, numpy as np
from scipy import ndimage as ndi
R = os.path.dirname(os.path.abspath(__file__)) + '/..'
# where the maps put them (lon, lat), half-width in degrees, height in m; schematic, not traced from one map
RANGE = {'kong': ([(-13.2, 12.3), (-11, 11.3), (-8, 10.4), (-5, 9.9), (-2, 9.8), (1, 10.0), (4, 10.1), (7, 9.8), (11, 9.2), (15, 8.6), (19, 7.8), (23, 6.4), (27, 4.2), (30, 1.4)], .62, 3900),
  'island': ([(-71.5, 4.3), (-69.4, 3.3), (-67.4, 2.75), (-65.6, 2.45), (-63.8, 1.9), (-62.0, 1.3)], .42, 3300)}
def spline(p, k=40):
    p = np.array(p, float); t = np.arange(len(p)); u = np.linspace(0, len(p) - 1, k * len(p)); from scipy.interpolate import CubicSpline; return CubicSpline(t, p)(u)
def noise(X, Y, cell, seed):   # smooth value noise on a lattice fixed to the globe, so every map scale gets the same peaks
    r = np.random.RandomState(seed).rand(400, 1400).astype('f4'); return ndi.map_coordinates(r, [((Y + 40) / cell) % 390 + 4, ((X + 90) / cell) % 1390 + 4], order=3, mode='wrap', prefilter=True)
# the nuclear canal of the reel 'cut': Route 17 of the 1970 study, from Caledonia Bay to the Gulf of San Miguel; schematic, and far wider than planned so that it can be seen
CANAL = [(-77.70, 8.985), (-77.80, 8.915), (-77.92, 8.835), (-78.03, 8.74), (-78.11, 8.63), (-78.145, 8.52), (-78.165, 8.42), (-78.20, 8.34)]
def canal(h, lon0, lat1, step):   # what the blasts take away (negative), with a low rim of thrown-out earth
    from scipy.spatial import cKDTree; c = spline(CANAL, 400); kx = 111.2 * np.cos(np.radians(8.65)); n, m = h.shape; out = np.zeros((n, m), 'f4'); r0, r1, c0, c1 = [round(v / step) for v in (lat1 - 9.1, lat1 - 8.24, -78.34 - lon0, -77.58 - lon0)]
    X = (lon0 + (np.arange(c0, c1) + .5) * step)[None, :].repeat(r1 - r0, 0); Y = (lat1 - (np.arange(r0, r1) + .5) * step)[:, None].repeat(c1 - c0, 1); d, i = cKDTree(c * [kx, 111.2]).query(np.stack([X * kx, Y * 111.2], -1)); u = i / (len(c) - 1); q = h[r0:r1, c0:c1]
    e = d + .22 * (noise(X, Y, .012, 5) - .5) + .05 * np.cos(u * 2 * np.pi * 42); w = np.clip((e - 1.1) / 2.2, 0, 1); w = w * w * (3 - 2 * w); q0, q = q, ndi.gaussian_filter(q, 12) * (1 - w) + q * w;   # calm banks
    cut = np.where(e < .95, -20, -20 + (e - .95) * 110); rim = 45 * np.exp(-((e - 1.9) / .5) ** 2) * (q > 3); w = np.clip(np.minimum(u, 1 - u) * 25, 0, 1); z = np.minimum(q + rim, np.maximum(cut, -20)); z = np.where(q0 < 0, np.minimum(q0, z), z)
    out[r0:r1, c0:c1] = (z - q0) * w * (e < 3.3) * np.clip((q0 + 5) / 5, 0, 1); print('  canal cut', name_max(out), flush=True); return out
name_max = lambda a: (round(float(a.min())), round(float(a.max())))
# the reel 'guess2': New Zealand goes under, down to the drowned plateau it stands on; what was taken away comes back as the added relief
TRUE = {}
def sink(h, lon0, lat1, step):
    n, m = h.shape; x = lon0 + (np.arange(m) + .5) * step; y = lat1 - (np.arange(n) + .5) * step; e = lambda v, a, b: np.clip(np.minimum(v - a, b - v) / 1.5, 0, 1); w = e(x, 163.5, 187)[None, :] * e(y, -56, -32.5)[:, None]; w = w * w * (3 - 2 * w)
    z = np.where(h > -1200, -1200 + 450 * (1 - np.exp(-(np.maximum(h, -1200) + 1200) / 450)), h); TRUE['h'] = h.astype('f4'); out = (h * (1 - w) + z * w).astype('f4'); print('  sunk: highest left there', round(float(out[(w > .99)].max()))); return out
def added(story, name, h, lon0, lat1, step):
    if story == 'guess2': return TRUE['h'] - h if name == 'aus' else -2 * h if name == 'ita' else None   # ita: turned inside out, sea for land
    if story == 'cut' and name == 'dar': return canal(h, lon0, lat1, step)
    if story not in RANGE or name == 'world': return None
    P, w, top = RANGE[story]; c = spline(P, 400); n, m = h.shape; out = np.zeros((n, m), 'f4'); pad = w * 3.2
    r0, r1 = max(0, int((lat1 - c[:, 1].max() - pad) / step)), min(n, int((lat1 - c[:, 1].min() + pad) / step)); c0, c1 = max(0, int((c[:, 0].min() - pad - lon0) / step)), min(m, int((c[:, 0].max() + pad - lon0) / step))
    from scipy.spatial import cKDTree; f = max(1, round(.04 / step)); ys, xs = np.arange(r0, r1, f), np.arange(c0, c1, f)
    G = np.stack(np.meshgrid(lon0 + (xs + .5) * step, lat1 - (ys + .5) * step), -1); d, i = cKDTree(c).query(G); u = i / (len(c) - 1)
    # smoothed and enlarged with cubic pieces: straight ones left a visible net of creases on the slopes
    z = lambda a: ndi.zoom(ndi.gaussian_filter(a.astype('f4'), 1.2, mode='nearest'), (( r1 - r0) / a.shape[0], (c1 - c0) / a.shape[1]), order=3, grid_mode=True, mode='nearest')
    d, u = z(d), z(u); X = (lon0 + (np.arange(c0, c1) + .5) * step)[None, :].repeat(r1 - r0, 0); Y = (lat1 - (np.arange(r0, r1) + .5) * step)[:, None].repeat(c1 - c0, 1)
    wx, wy = X + .16 * (noise(X, Y, .5, 1) - .5), Y + .16 * (noise(X, Y, .5, 2) - .5); a = 0; amp = 1; prev = 1
    for k, cell in enumerate((.62, .31, .15, .075, .037, .018)):
        if cell < step * 2: break
        q = 1 - np.abs(2 * noise(wx, wy, cell, 10 + k) - 1); q = q ** 2 * prev; a = a + q * amp; prev = np.clip(q * 1.8, 0, 1); amp *= .60
    env = np.exp(-(d / (w * .62)) ** 2) * np.clip(np.minimum(u, 1 - u) * 14, 0, 1) ** .6; a = np.clip(a / 1.55, 0, 1); r = top * env * (.16 + 1.12 * a ** 1.25); land = ndi.uniform_filter((h[r0:r1, c0:c1] > 0).astype('f4'), 5)
    if story == 'kong':   # the Niger, which was supposed to be stopped here, cuts straight through
        g = np.array(json.load(open(R + '/stories/kong/geo.json'))['niger']); g = g[(g[:, 0] > 2) & (g[:, 1] < 13) & (g[:, 1] > 7)]; g = np.concatenate([np.linspace(p, q, 8, endpoint=False) for p, q in zip(g, g[1:])]); e, _ = cKDTree(g).query(G); e = z(e); r = r * (1 - np.exp(-(e / .20) ** 4))
    out[r0:r1, c0:c1] = np.maximum(r - np.maximum(h[r0:r1, c0:c1], 0) * .4 * env, 0) * (r > 25) * land; print('  invented relief', name, 'highest', round(float((h + out)[r0:r1, c0:c1].max())), flush=True); return out
# the ids of tiny far-away countries stand in for the parts of the island, all 255 ids being taken
STAND = {'Guyana': 'Monaco', 'Suriname': 'Liechtenstein', 'France': 'San Marino', 'Venezuela': 'Nauru', 'Brazil': 'Andorra'}
def island(a, lon0, lat1, step, ids):
    from rasterio.features import rasterize; from rasterio.transform import from_origin
    g = json.load(open(R + '/stories/island/routes.json')); names = [n for _, n in json.load(open(R + '/calc/ids.json'))]; k = lambda n: names.index(n) + 1
    m = rasterize([({'type': 'Polygon', 'coordinates': [g['ring']]}, 1)], a.shape, transform=from_origin(lon0, lat1, step, step), dtype='uint8') > 0; b = a.copy()
    for n, s in STAND.items(): b[m & (a == k(n))] = k(s)
    return b
