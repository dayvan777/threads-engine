"""Coasts as biscuits: a round cut-out of the map in units of a dish (radius 12), for the milk sea of the reel `lost`.
Run: python3 -I calc/biscuit.py <dir with 15" ETOPO tiles> <out dir>
 -> <name>.f16: half floats, 3 per point: distance to the coast (+ = land), distance to the nearest state or country border, height in m; <name>.json: outlines of the biscuits for their side walls, size of the grid"""
import sys, os, json, math
import numpy as np, rasterio
from scipy import ndimage as ndi
from skimage import measure, draw
ROOT = os.path.dirname(os.path.abspath(__file__)) + '/..'; D15, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)
R, RIM, N = 12.0, 11.55, 1280      # radius of the milk, radius where the biscuit is cut off, points per side of the grid
# name: centre, km from the centre to the rim, blur in grid points, smallest island (units^2) that is not thickened
DISH = {'ga': (-80.90, 31.955, 47, 3.0, 0), 'nj': (-73.95, 39.60, 190, 2.2, .01), 'jp': (131.32, 27.5533, 900, 1.4, .10)}
tiles = {}
def tile(lon, lat):
    k = (int(math.floor(lon / 15) * 15), int(math.ceil(lat / 15) * 15))
    if k not in tiles:
        f = f"{D15}/{'N' if k[1] >= 0 else 'S'}{abs(k[1]):02d}{'E' if k[0] >= 0 else 'W'}{abs(k[0]):03d}.tif"; tiles[k] = rasterio.open(f).read(1).astype('f4') if os.path.exists(f) else None
        if tiles[k] is None: print('  no tile', f, '(taken as sea)')
    return k, tiles[k]
def borders():
    t = json.load(open(f'{ROOT}/node_modules/us-atlas/states-10m.json')); (sx, sy), (tx, ty) = t['transform']['scale'], t['transform']['translate']; use = {}
    def walk(a, g):
        for q in a:
            if isinstance(q, list): walk(q, g)
            else: use.setdefault(q if q >= 0 else ~q, set()).add(g)
    for i, g in enumerate(t['objects']['states']['geometries']): walk(g.get('arcs', []), i)
    return [np.cumsum(np.array(t['arcs'][k], float), 0) * [sx, sy] + [tx, ty] for k, v in use.items() if len(v) > 1]
LINES = borders()
for name, (lon0, lat0, km, blur, small) in DISH.items():
    half = R * 1.02; u = (np.arange(N) + .5) / N * 2 * half - half; X, Y = np.meshgrid(u, -u)      # row 0 = north
    k = km / R; lat = lat0 + Y * k / 110.95; lon = lon0 + X * k / (111.32 * np.cos(np.radians(lat))); H = np.full(lat.shape, -2000., 'f4')
    for a in sorted({(int(math.floor(x / 15)), int(math.ceil(y / 15))) for x, y in zip(lon.ravel()[::997], lat.ravel()[::997])}):
        m = (np.floor(lon / 15) == a[0]) & (np.ceil(lat / 15) == a[1]); key, z = tile(a[0] * 15 + 1, a[1] * 15 - 1)
        if z is None: continue
        H[m] = ndi.map_coordinates(z, [(key[1] - lat[m]) * 240 - .5, (lon[m] - key[0]) * 240 - .5], order=1, mode='nearest')
    px = 2 * half / N; S = ndi.gaussian_filter(np.clip(H, -12, 12), blur); land = S > .15; lab, n = ndi.label(land); area = ndi.sum(land, lab, range(1, n + 1)) * px * px; rr = np.hypot(X, Y)
    for i, a in enumerate(area, 1):
        if a >= max(small, .004): continue
        m = lab == i
        if small and a > .0012: cy, cx = ndi.center_of_mass(m); land |= (np.hypot(X - X[0, int(cx)], Y - Y[int(cy), 0]) < .5 * math.sqrt(a / math.pi) + .5 * math.sqrt(small / math.pi))
        else: land[m] = False
    lab, n = ndi.label(~land); area = ndi.sum(~land, lab, range(1, n + 1)) * px * px       # ponds too small to see are filled
    for i, a in enumerate(area, 1):
        if a < .03: land[lab == i] = True
    soft = ndi.gaussian_filter(land.astype('f4'), max(1.2, blur * .8)) - .5; sgn = soft > 0; d = (ndi.distance_transform_edt(sgn) - ndi.distance_transform_edt(~sgn)) * px; d = np.sign(d) * np.maximum(np.abs(d) - .5 * px, 0); d = ndi.gaussian_filter(d, 1.1); d = np.minimum(d, RIM - rr)
    B = np.zeros((N, N), bool)
    for L in LINES:
        x = (L[:, 0] - lon0) * 111.32 * np.cos(np.radians(L[:, 1])) / k; y = (L[:, 1] - lat0) * 110.95 / k
        if x.max() < -half or x.min() > half or y.max() < -half or y.min() > half: continue
        for i in range(len(x) - 1):
            c0, r0, c1, r1 = (x[i] + half) / px, (half - y[i]) / px, (x[i + 1] + half) / px, (half - y[i + 1]) / px
            if max(abs(c0), abs(r0), abs(c1), abs(r1)) > 9 * N: continue
            r, c = draw.line(int(r0), int(c0), int(r1), int(c1)); q = (r >= 0) & (r < N) & (c >= 0) & (c < N); B[r[q], c[q]] = True
    line = ndi.distance_transform_edt(~B) * px if B.any() else np.full((N, N), 9.)
    out = np.stack([d, np.minimum(line, 9), ndi.gaussian_filter(np.maximum(H, 0), 1.5)], -1).astype('<f2'); out.tofile(f'{OUT}/{name}.f16')
    rings = []
    for c in measure.find_contours(np.pad(d, 1, constant_values=-1.), 0.):
        c = measure.approximate_polygon(c - 1, .35)
        if len(c) < 4: continue
        rings.append([[round(float(-half + (p[1] + .5) * px), 3), round(float(-half + (p[0] + .5) * px), 3)] for p in c])   # x, z (z to the south)
    json.dump({'n': N, 'half': half, 'km': k, 'rings': rings}, open(f'{OUT}/{name}.json', 'w'), separators=(',', ':'))
    print(name, 'rings', len(rings), 'points', sum(map(len, rings)), 'land', round(float((d > 0).mean()), 3), 'km per unit', round(k, 2))
