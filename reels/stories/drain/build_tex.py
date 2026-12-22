"""Height + baked light textures for the 3D relief engine, from ETOPO 2022 (NOAA NCEI).
<dir> holds etopo.tif (60 arc-second surface, global) and the 15 arc-second tiles named N60W015.tif etc.
Run:  python3 -I stories/drain/build_tex.py <dir>  -> out/drain/tex/<name>.h16 (half floats, metres), <name>.png (R light, G hollow, B cast shadow), tex.json"""
import sys, os, json
import numpy as np, rasterio
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as ndi
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
SRC = sys.argv[1]; ROOT = os.path.dirname(os.path.abspath(__file__)) + '/../..'; OUT = ROOT + '/out/drain/tex'; os.makedirs(OUT, exist_ok=True)
ONLY = sys.argv[2:]
g = rasterio.open(SRC + '/etopo.tif').read(1); H, W = g.shape
# --- land below sea level (Netherlands, Caspian, Death Valley...) is not drained sea: lift it to +1 m
t = json.load(open(ROOT + '/node_modules/world-atlas/land-10m.json')); (sx, sy), (tx, ty) = t['transform']['scale'], t['transform']['translate']
arcs = [np.cumsum(np.array(a, float), 0) * [sx, sy] + [tx, ty] for a in t['arcs']]
def ring(ids):
    out = []
    for i in ids: a = arcs[i] if i >= 0 else arcs[~i][::-1]; out += a.tolist()[1 if out else 0:]
    return out
polys = [[ring(r) for r in p] for o in t['objects']['land']['geometries'] for p in (o['arcs'] if o['type'] == 'MultiPolygon' else [o['arcs']])]
land = rasterize([({'type': 'Polygon', 'coordinates': p}, 1) for p in polys], (H, W), transform=from_origin(-180, 90, 1 / 60, 1 / 60), dtype='uint8')
lab, _ = ndi.label(g < 0); sea = lab == lab[int((90 - 30) * 60), int((180 - 40) * 60)]
sea |= np.isin(lab, [lab[int((90 - y) * 60), int((x + 180) * 60)] for x, y in ((-170, 0), (170, 10), (18, 35), (34, 43), (19, 58), (80, -5))])
inner = ndi.binary_erosion(land, iterations=2)
fix = (g < 0) & (~sea | (inner & (g > -12)))   # inland only: the coast itself keeps its real depths
g = np.where(fix, 1, g).astype('float32')
F = lambda h: np.sign(h) * np.abs(h) ** .6
def bake(name, h, lon0, lat1, step, boxes, soft=0):
    """h: heights, row 0 = north. step in degrees."""
    if soft: h = np.where(h > 0, np.maximum(ndi.gaussian_filter(np.maximum(h, 0), soft), 1), h).astype('float32')   # calmer hills up close
    n, m = h.shape; e = F(h); km = step * 111.2
    lat = np.radians(lat1 - (np.arange(n) + .5) * step); kx = km * np.maximum(np.cos(lat), .15)[:, None]
    z = e * boxes[0]                                   # exaggerated height in km for the light
    gx = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / (2 * kx); gy = np.gradient(z, axis=0) / km
    light = 0
    for az, al, w in ((315, 42, .62), (270, 30, .16), (0, 32, .22)):
        a, b = np.radians(az), np.radians(al); sx_, sy_, sz_ = np.sin(a) * np.cos(b), np.cos(a) * np.cos(b), np.sin(b)
        # normal = (-dz/dx, +dz/dy_south, 1), north = up
        light = light + w * np.clip((-gx * sx_ + gy * sy_ + sz_) / np.sqrt(1 + gx ** 2 + gy ** 2), 0, 1)
    hollow = 0
    for s, w in ((4, .3), (14, .4), (45, .3)): hollow = hollow + w * np.tanh((ndi.uniform_filter(ndi.uniform_filter(z, s, mode='nearest'), s, mode='nearest') - z) / (s * km * .33))
    sh = np.zeros_like(z); tan = np.tan(np.radians(30))
    for k in range(1, 40, 1):
        d = k * km * 1.41; q = np.roll(z, (k, k), (0, 1)); q[:k] = -1e9; sh = np.maximum(sh, np.clip((q - d * tan - z) / (km * 2.5), 0, 1))
    sh = ndi.uniform_filter(sh, 3)
    rgb = np.stack([light * 255, (hollow * .5 + .5) * 255, sh * 255], 2).clip(0, 255).astype('uint8')
    Image.fromarray(rgb).save(f'{OUT}/{name}.png', compress_level=3)
    h.astype('<f2').tofile(f'{OUT}/{name}.h16')
    META[name] = {'w': m, 'h': n, 'lon0': lon0, 'lat1': lat1, 'dlon': m * step, 'dlat': n * step}; print(name, m, n, flush=True)
META = json.load(open(OUT + '/tex.json')) if os.path.exists(OUT + '/tex.json') else {}
want = lambda n: not ONLY or n in ONLY
def tiles(names):
    row = [rasterio.open(f'{SRC}/{n}.tif').read(1) for n in names]; return np.concatenate(row, 1).astype('float32')
def relift(h, lon0, lat1, step):   # same inland fix on 15" data, looked up in the 1' mask
    n, m = h.shape; i = ((90 - lat1 + (np.arange(n) + .5) * step) * 60).astype(int); j = ((lon0 + 180 + (np.arange(m) + .5) * step) * 60).astype(int) % W
    f = fix[i][:, j] | ((inner[i][:, j] > 0) & (h > -12)); return np.where((h < 0) & f, 1, h)
if want('world'):
    G = Image.fromarray(g).resize((8192, 4096), Image.BOX); bake('world', np.array(G), -180, 90, 360 / 8192, [.55])
if want('atlantic'): bake('atlantic', g[(90 - 76) * 60:(90 - 40) * 60, 100 * 60:192 * 60], -80, 76, 1 / 60, [.22])
if want('channel'):
    q = tiles(['N60W015', 'N60E000']); q = q[0:12 * 240, 4 * 240:24 * 240]; bake('channel', relift(q, -11, 60, 1 / 240), -11, 60, 1 / 240, [.10], 3.5)
if want('bering'):
    q = tiles(['N75E165', 'N75W180']); q = q[4 * 240:, :]; q = q[:q.shape[0] // 2 * 2, :7200].reshape(-1, 2, 3600, 2).mean((1, 3)); bake('bering', relift(q, 165, 71, 1 / 120), 165, 71, 1 / 120, [.16], 1.5)
if want('hawaii'):
    q = tiles(['N30W165']); q = q[1500:3120, 600:3000]; bake('hawaii', q, -162.5, 30 - 1500 / 240, 1 / 240, [.12])
json.dump(META, open(OUT + '/tex.json', 'w'), indent=1)
