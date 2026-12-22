"""Textures for the 3D relief engine: heights, baked light, country ids, border lines, optional visibility mask.
Run: python3 -I calc/relief_tex.py <etopo.tif 60"> <dir with 15" tiles> <story>|world [names]
 -> out/<story>/tex/<name>.h16 (half floats, m), .png (R light, G hollow, B cast shadow), .id.png (R country id), .ax.png (R border line, G mask), tex.json"""
import sys, os, json, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, rasterio, ids
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as ndi
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.abspath(__file__)) + '/..'; SRC, D15, STORY = sys.argv[1:4]; ONLY = [a for a in sys.argv[4:] if a != '--ids']; IDS = '--ids' in sys.argv  # --ids: redo only the country rasters
OUT = f'{ROOT}/out/{STORY}/tex'; os.makedirs(OUT, exist_ok=True)
# name: (lon0, lon1, lat0, lat1, arc-seconds, km of height exaggeration in the light, mask file or None)
REG = {'world': {'world': None},
  'slice': {'sa': (-85, -4, -25, 44, 60, .26, None), 'eu': (-20, 62, 18, 62, 60, .20, None), 'as': (46, 128, -14, 57, 60, .24, None), 'oz': (108, 180, -50, 6, 60, .22, None)},
  'summit': {'alp': (2, 30, 37, 57, 15, .070, 'alp'), 'him': (78, 98, 18, 42, 15, .080, 'him')},
  'drop': {'dan': (2, 36, 36, 56, 15, .072, None)}}[STORY]
MASK = {'alp': (0, 60), 'him': (75, 45)}   # corner of the 7200x7200 visibility rasters written by viewmask.c into the 15" dir's parent
F = lambda h: np.sign(h) * np.abs(h) ** .6
GEO = [(k + 1, p) for k, (_, _, ps) in enumerate(ids.geoms()) for p in ps if len(p[0]) > 3]
def idmap(shape, lon0, lat1, step): return rasterize([({'type': 'Polygon', 'coordinates': [r for r in p if len(r) > 3]}, k) for k, p in GEO], shape, transform=from_origin(lon0, lat1, step, step), dtype='uint8')
def bake(name, h, lon0, lat1, step, ex, mask=None):
    n, m = h.shape; e = F(h); km = step * 111.2; lat = np.radians(lat1 - (np.arange(n) + .5) * step); kx = km * np.maximum(np.cos(lat), .15)[:, None]
    z = e * ex; gx = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / (2 * kx); gy = np.gradient(z, axis=0) / km; light = 0
    for az, al, w in ((315, 42, .62), (270, 30, .16), (0, 32, .22)):
        a, b = np.radians(az), np.radians(al); light = light + w * np.clip((-gx * np.sin(a) * np.cos(b) + gy * np.cos(a) * np.cos(b) + np.sin(b)) / np.sqrt(1 + gx ** 2 + gy ** 2), 0, 1)
    hollow = 0
    for s, w in ((4, .3), (14, .4), (45, .3)): hollow = hollow + w * np.tanh((ndi.uniform_filter(ndi.uniform_filter(z, s, mode='nearest'), s, mode='nearest') - z) / (s * km * .33))
    sh = np.zeros_like(z); tan = np.tan(np.radians(30))
    for k in range(1, 40): d = k * km * 1.41; q = np.roll(z, (k, k), (0, 1)); q[:k] = -1e9; sh = np.maximum(sh, np.clip((q - d * tan - z) / (km * 2.5), 0, 1))
    sh = ndi.uniform_filter(sh, 3)
    if not IDS: Image.fromarray(np.stack([light * 255, (hollow * .5 + .5) * 255, sh * 255], 2).clip(0, 255).astype('uint8')).save(f'{OUT}/{name}.png', compress_level=2)
    if not IDS: h.astype('<f2').tofile(f'{OUT}/{name}.h16')
    a = idmap((n, m), lon0, lat1, step); o = np.zeros((n, m, 3), 'uint8'); o[..., 1] = a
    dst, (iy, ix) = ndi.distance_transform_edt(a == 0, return_indices=True); o[..., 0] = np.where(dst < 6, a[iy, ix], 0)   # R: ids grown a little into the sea, so tint reaches the drawn coast; G: as is
    # B: 255 within 2 px of any change of id, 128 within 14 px, 0 deep inside: lets the shader read one id instead of four, and skip whole triangles
    e = np.zeros((n, m), bool)
    for c in (o[..., 0], o[..., 1]): e |= ndi.maximum_filter(c, 3) != ndi.minimum_filter(c, 3)
    o[..., 2] = np.where(ndi.maximum_filter(e, 3), 255, np.where(ndi.maximum_filter(e, 29), 128, 0))
    Image.fromarray(o).save(f'{OUT}/{name}.id.png', compress_level=2)
    b = idmap((n * 2, m * 2), lon0, lat1, step / 2); L = np.zeros(b.shape, bool)
    for ax in (0, 1): c = np.roll(b, -1, ax); x = (c != b) & (c > 0) & (b > 0); L |= x | np.roll(x, 1, ax)
    L = ndi.binary_dilation(L).reshape(n, 2, m, 2).mean((1, 3)); o = np.zeros((n, m, 3), 'uint8'); o[..., 0] = np.clip(ndi.gaussian_filter(L.astype('float32'), .6) * 1.25, 0, 1) * 255
    if mask is not None: o[..., 1] = np.clip(ndi.gaussian_filter(mask.astype('float32') / 255, .8) * 1.35, 0, 1) * 255
    Image.fromarray(o).save(f'{OUT}/{name}.ax.png', compress_level=2)
    META[name] = {'w': m, 'h': n, 'lon0': lon0, 'lat1': lat1, 'dlon': m * step, 'dlat': n * step}; print(name, m, n, flush=True)
META = {}
g = None
def glob():
    global g
    if g is None:   # inland ground below sea level is not sea: lift it to +1 m
        g = rasterio.open(SRC).read(1).astype('float32'); W = 21600; lab, _ = ndi.label(g < 0)
        big = np.isin(lab, [lab[int((90 - y) * 60), int((x + 180) * 60)] for x, y in ((-40, 30), (-170, 0), (170, 10), (18, 35), (34, 43), (19, 58), (80, -5), (39.5, 46.2))]); g = np.where((g < 0) & ~big, 1, g)
        g = np.where((g < 0) & (g > -12) & ndi.binary_erosion(idmap(g.shape, -180, 90, 1 / 60) > 0, iterations=2), 1, g)
    return g
def tiles15(lo0, lo1, la0, la1):
    rows = []
    for top in range(int(np.ceil(la1 / 15)) * 15, int(np.floor(la0 / 15)) * 15, -15):
        rows.append(np.concatenate([rasterio.open(f'{D15}/N{top:02d}E{lon:03d}.tif').read(1) for lon in range(int(np.floor(lo0 / 15)) * 15, int(np.ceil(lo1 / 15)) * 15, 15)], 1))
    q = np.concatenate(rows, 0).astype('float32'); r, c = round((np.ceil(la1 / 15) * 15 - la1) * 240), round((lo0 - np.floor(lo0 / 15) * 15) * 240)
    return q[r:r + round((la1 - la0) * 240), c:c + round((lo1 - lo0) * 240)]
for name, r in REG.items():
    if ONLY and name not in ONLY: continue
    if name == 'world':
        bake('world', np.array(Image.fromarray(glob()).resize((8192, 4096), Image.BOX)), -180, 90, 360 / 8192, .55); continue
    lo0, lo1, la0, la1, sec, ex, mk = r; st = sec / 3600
    if sec == 60: h = glob()[round((90 - la1) * 60):round((90 - la0) * 60), round((lo0 + 180) * 60):round((lo1 + 180) * 60)]
    else:
        h = tiles15(lo0, lo1, la0, la1); inland = ndi.binary_erosion(idmap(h.shape, lo0, la1, st) > 0, iterations=6); h = np.where((h <= 0) & inland, 1, h)
    m = None
    if mk:
        cx, cy = MASK[mk]; q = np.fromfile(f'{os.path.dirname(D15)}/mask_{mk}.u8', 'uint8').reshape(7200, 7200); m = q[round((cy - la1) * 240):round((cy - la0) * 240), round((lo0 - cx) * 240):round((lo1 - cx) * 240)]
    bake(name, h, lo0, la1, st, ex, m)
J = f'{OUT}/tex.json'; json.dump({**(json.load(open(J)) if os.path.exists(J) else {}), **META}, open(J, 'w'), indent=1)
