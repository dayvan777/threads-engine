"""Textures for the 3D relief engine: heights, baked light, country ids, border lines, optional visibility mask.
Run: python3 -I calc/relief_tex.py <etopo.tif 60"> <dir with 15" tiles> <story>|world [names]
 -> out/<story>/tex/<name>.h16 (half floats, m), .png (R light, G hollow, B cast shadow), .id.png (R country id), .ax.png (R border line, G mask), tex.json"""
import sys, os, json, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, rasterio, ids, fake
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as ndi
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.abspath(__file__)) + '/..'; SRC, D15, STORY = sys.argv[1:4]; ONLY = [a for a in sys.argv[4:] if a[:2] != '--']; IDS = '--ids' in sys.argv; FK = '--fake' in sys.argv  # --fake: redo only the invented mountains
#  # --ids: redo only the country rasters
OUT = f'{ROOT}/out/{STORY}/tex'; os.makedirs(OUT, exist_ok=True)
# name: (lon0, lon1, lat0, lat1, arc-seconds, km of height exaggeration in the light, mask file or None)
REG = {'world': {'world': None},
  'slice': {'sa': (-85, -4, -25, 44, 60, .26, None), 'eu': (-20, 62, 18, 62, 60, .20, None), 'as': (46, 128, -14, 57, 60, .24, None), 'oz': (108, 180, -50, 6, 60, .22, None)},
  'summit': {'alp': (2, 30, 37, 57, 15, .070, 'alp'), 'him': (78, 98, 18, 42, 15, .080, 'him')},
  'drop': {'dan': (2, 36, 36, 56, 15, .072, None)},
  'island': {'gui': (-75, -45, -6, 12, 15, .075, None), 'sa': (-100, -20, -34, 28, 60, .24, None)},
  'kong': {'kon': (-15, 16, 1, 19, 15, .080, None), 'afw': (-30, 52, -30, 38, 60, .24, None)},
  'qattara': {'egy': (22, 34, 25, 34, 15, .060, None), 'can': (25.5, 29.9, 26.4, 32.0, 3.75, .040, None)},
  'cut': {'dar': (-80.8, -76.2, 6.6, 11.0, 3.75, .040, None), 'cam': (-125, -55, -8, 44, 60, .24, None)},
  'dam': {'str': (184, 198, 62.5, 69, 7.5, .045, None)},
  'midnights': {'world': None, 'kir': (-158.1, -156.6, 1.2, 2.7, 2.25, .030, None), 'bak': (-176.54, -176.42, .135, .255, .25, .022, None), 'nul': (122, 135, -36, -30, 15, .070, None), 'gbr': (-11, 5, 48, 60, 30, .10, None), 'nyc': (-80, -66, 36, 45, 30, .10, None),
    'asi': (64, 148, -10, 52, 60, .24, None), 'aus': (128, 180, -48, -8, 60, .24, None), 'usa': (-104, -56, 24, 56, 60, .24, None)},
  'stop': {'eur': (-30, 56, 36, 74, 60, .12, None), 'pac': (-136, -66, -24, 22, 60, .15, None), 'den': (1, 20, 50, 62, 15, .085, None), 'cze': (8, 24, 45.5, 54.5, 15, .080, None), 'qui': (-90, -72, -8, 6, 15, .085, None)},
  'guess': {'ibe': (-11.5, 5.5, 34, 45.5, 15, .075, None), 'ita': (4.5, 20.5, 34.5, 48.5, 15, .075, None), 'jap': (126, 148, 30, 47, 15, .085, None), 'egy': (22.5, 39, 20, 33.5, 15, .055, None), 'cze': (8, 23, 45.5, 54, 15, .135, None), 'gui': (-61, -45, -4.5, 10.5, 15, .085, None)},
  'guess2': {'yor': (135.4, 139.6, -36.4, -32.7, 7.5, .060, None), 'aus': (104, 190, -62, 4, 60, .22, None), 'chl': (-102, -42, -66, -4, 60, .22, None), 'pan': (-84.6, -75.4, 4.4, 12.6, 7.5, .050, None), 'ita': (1, 24, 31.5, 52, 30, .13, None)},
  'guess3': {'brd': (-15, 15, 46, 66, 30, .20, None), 'fin': (12, 42, 57, 73.5, 30, .13, None), 'can': (-150, -45, 38, 84, 60, .22, None), 'les': (20, 37, -37, -22.5, 15, .070, None), 'pac': (170, 187, -15, 0, 30, .13, None), 'fun': (178.86, 179.38, -8.80, -8.27, .75, .020, None)},
  'shadow': {'way': (-12, 56, 7, 42, 30, .13, None), 'egy': (22, 39, 20, 33, 15, .060, None), 'gib': (-14, 4, 29, 41, 15, .075, None), 'tri': (12.2, 14.2, 32.2, 33.6, 3.75, .040, None)},
  'sieve': {'col': (-81, -66, -5, 13.5, 15, .075, None), 'rui': (-76.8, -74.0, 3.3, 6.3, 3.75, .040, None), 'gua': (-75.5, -69.8, 8.4, 13.2, 7.5, .050, None), 'ros': (-78.5, -73.2, 6.9, 11.7, 7.5, .050, None)},
  'orphan': {'cas': (-135, -113, 38.5, 54.5, 15, .075, None)},
  'missing': {'sou': (-87, -73, 27.5, 40.5, 12, .070, None), 'njy': (-80, -68, 34, 44.5, 12, .070, None), 'jpw': (108, 152, 14, 46, 60, .20, None), 'phs': (127, 136, 23.5, 31.5, 15, .085, None), 'atl': (-40, -26, 27.5, 39.5, 15, .085, None), 'usa': (-90, -62, 24, 45, 30, .14, None)},
  'yesterday': {'sam': (-174.4, -168.0, -16.6, -11.4, 7.5, .055, None)},
  'sorgel': {'med': (-14, 40, 27, 49, 30, .13, None), 'gib': (-9.5, -.5, 33.5, 38.5, 15, .070, None), 'ita': (6, 21, 33.5, 47.5, 15, .075, None)}}[STORY]
RAW = {'qattara': (25.5, 29.6, 28.2, 30.62)}.get(STORY)   # dry land below sea level that must keep its true depth
MASK = {'alp': (0, 60), 'him': (75, 45)}   # corner of the 7200x7200 visibility rasters written by viewmask.c into the 15" dir's parent
F = lambda h: np.sign(h) * np.abs(h) ** .6
GEO = [(k + 1, p) for k, (_, _, ps) in enumerate(ids.geoms()) for p in ps if len(p[0]) > 3]
def idmap(shape, lon0, lat1, step):
    k = round((180 - lon0) / step)   # a picture may run on past the date line
    if 0 < k < shape[1]: return np.concatenate([idmap((shape[0], k), lon0, lat1, step), idmap((shape[0], shape[1] - k), -180, lat1, step)], 1)
    return rasterize([({'type': 'Polygon', 'coordinates': [r for r in p if len(r) > 3]}, k) for k, p in GEO], shape, transform=from_origin(lon0, lat1, step, step), dtype='uint8')
ZONES = []
def zonemap(shape, lon0, lat1, step):   # 'midnights' paints by time zone, not by country: index into calc/midnights.json; TZLIB = where timezonefinder is installed
    if not ZONES:
        sys.argv[1:] = [os.environ['TZLIB']]; import midnights as mn
        for n in mn.tf.timezone_names:
            if not n.startswith('Etc/'): ZONES.extend(({'type': 'Polygon', 'coordinates': [r for r in p if len(r) > 3]}, mn.idx[mn.off[n]]) for p in mn.tf.get_geometry(tz_name=n, coords_as_pairs=True) if len(p[0]) > 3)
        ZONES.append(({'type': 'Polygon', 'coordinates': [[(-177, -.2), (-176, -.2), (-176, 1.2), (-177, 1.2), (-177, -.2)]]}, 38))   # Baker and Howland
    return rasterize(ZONES, shape, transform=from_origin(lon0, lat1, step, step), dtype='uint8')
def light_of(h, lat1, step, ex):
    n, m = h.shape; e = F(h); km = step * 111.2; lat = np.radians(lat1 - (np.arange(n) + .5) * step); kx = km * np.maximum(np.cos(lat), .15)[:, None]
    z = e * ex; gx = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / (2 * kx); gy = np.gradient(z, axis=0) / km; light = 0
    for az, al, w in ((315, 42, .62), (270, 30, .16), (0, 32, .22)):
        a, b = np.radians(az), np.radians(al); light = light + w * np.clip((-gx * np.sin(a) * np.cos(b) + gy * np.cos(a) * np.cos(b) + np.sin(b)) / np.sqrt(1 + gx ** 2 + gy ** 2), 0, 1)
    hollow = 0
    for s, w in ((4, .3), (14, .4), (45, .3)): hollow = hollow + w * np.tanh((ndi.uniform_filter(ndi.uniform_filter(z, s, mode='nearest'), s, mode='nearest') - z) / (s * km * .33))
    sh = np.zeros_like(z); tan = np.tan(np.radians(30))
    for k in range(1, 40): d = k * km * 1.41; q = np.roll(z, (k, k), (0, 1)); q[:k] = -1e9; sh = np.maximum(sh, np.clip((q - d * tan - z) / (km * 2.5), 0, 1))
    sh = ndi.uniform_filter(sh, 3)
    return np.stack([light * 255, (hollow * .5 + .5) * 255, sh * 255], 2).clip(0, 255).astype('uint8')
def bake(name, h, lon0, lat1, step, ex, mask=None):
    n, m = h.shape
    L = None if IDS else light_of(np.maximum(h, -14) if name == 'bak' else h, lat1, step, ex)   # the abyss round a tiny island: no light play down there
    if name in ('str', 'yor') and not IDS: L = (.42 * L + .58 * light_of(ndi.gaussian_filter(h, 5), lat1, step, .19)).astype('uint8')   # a close map of low hills: the big forms are kept as strong as on the wide map around it
    if not IDS: Image.fromarray(L).save(f'{OUT}/{name}.png', compress_level=2)
    if not IDS: h.astype('<f2').tofile(f'{OUT}/{name}.h16')
    fk = fake.added(STORY, name, h, lon0, lat1, step)   # mountains that only ever existed on maps
    if fk is not None and not IDS: fk.astype('<f2').tofile(f'{OUT}/{name}.fh.h16'); Image.fromarray(light_of(h + fk, lat1, step, ex)).save(f'{OUT}/{name}.fl.png', compress_level=2)
    a = idmap((n, m), lon0, lat1, step)
    if STORY == 'island': a = fake.island(a, lon0, lat1, step, ids)
    if STORY == 'midnights': a = zonemap((n, m), lon0, lat1, step)
    o = np.zeros((n, m, 3), 'uint8'); o[..., 1] = a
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
    META[name] = {'w': m, 'h': n, 'lon0': lon0, 'lat1': lat1, 'dlon': m * step, 'dlat': n * step, **({'fake': 1} if fk is not None else {})}; print(name, m, n, flush=True)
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
        rows.append(np.concatenate([rasterio.open(f"{D15}/{'S' if top < 0 else 'N'}{abs(top):02d}{'W' if lon < 0 else 'E'}{abs(lon):03d}.tif").read(1) for lon in ((x + 180) % 360 - 180 for x in range(int(np.floor(lo0 / 15)) * 15, int(np.ceil(lo1 / 15)) * 15, 15))], 1))
    q = np.concatenate(rows, 0).astype('float32'); r, c = round((np.ceil(la1 / 15) * 15 - la1) * 240), round((lo0 - np.floor(lo0 / 15) * 15) * 240)
    return q[r:r + round((la1 - la0) * 240), c:c + round((lo1 - lo0) * 240)]
def atoll(name, lo0, lo1, la0, la1, st):   # a flat coral island: outline, lagoon and ponds from OpenStreetMap (calc/atoll.py), sea floor from the 60" grid, heights invented (a few metres)
    n, m = round((la1 - la0) / st), round((lo1 - lo0) / st); J = json.load(open(f'{ROOT}/stories/{STORY}/{name}.json')); km = st * 111.2; T = from_origin(lo0, la1, st, st); ra = lambda L: rasterize([({'type': 'Polygon', 'coordinates': p}, 1) for p in L], (n, m), transform=T, dtype='uint8') > 0
    Y, X = np.meshgrid((90 - (la1 - (np.arange(n) + .5) * st)) * 60 - .5, (lo0 + (np.arange(m) + .5) * st + 180) * 60 - .5, indexing='ij'); base = np.minimum(ndi.map_coordinates(glob(), [Y, X], order=1), -3)
    land = ra(J['land']); pond = ra(J['water']) if J['water'] else np.zeros_like(land); dry = land & ~pond; di = ndi.distance_transform_edt(dry) * km; do = ndi.distance_transform_edt(~land) * km
    g = land
    r = round(5 / km); hull = (ndi.distance_transform_edt(ndi.distance_transform_edt(~land) <= r) > r + .5) & ~land   # water the island wraps round: the lagoon
    nz = fake.noise((lo0 + (np.arange(m) + .5) * st)[None, :].repeat(n, 0), (la1 - (np.arange(n) + .5) * st)[:, None].repeat(m, 1), (lo1 - lo0) / 75, 7) - .5; h = np.where(dry, .9 + 3.4 * (1 - np.exp(-di / .22)) + 1.6 * nz * np.clip(di / .3, 0, 1), 0)
    out = np.minimum(-1.5, np.maximum(base, -1.5 - 60 * np.maximum(do - .25, 0) ** 1.5)); lag = -1.2 - 4.5 * (1 - np.exp(-do / 1.2)) + 2.5 * nz * np.clip(do, 0, 1); k = np.clip(ndi.gaussian_filter(hull.astype('float32'), .35 / km), 0, 1); out = out * (1 - k) + lag * k
    if name == 'bak':   # one small steep island: a reef flat .17 km wide whose depth, 1 to 7 m, tells the shader how far the beach is (surf lines), then straight down
        rf = .17; out = np.where(do < rf, -1 - 6 * do / rf, np.maximum(base, -7 - 620 * np.maximum(do - rf, 0) ** 1.25)); h = np.where(dry, .9 + 3.6 * (1 - np.exp(-di / .10)) + (2.6 * nz + 1.5 * (fake.noise((lo0 + (np.arange(m) + .5) * st)[None, :].repeat(n, 0), (la1 - (np.arange(n) + .5) * st)[:, None].repeat(m, 1), (lo1 - lo0) / 260, 11) - .5)) * np.clip(di / .12, 0, 1), 0)
    h = np.where(dry, h, np.where(pond, -.8 - 1.2 * np.clip(ndi.distance_transform_edt(pond) * km / .15, 0, 1), out))
    # towards the edge of the map the sea floor becomes that of the coarse world map, so no frame shows
    w8 = np.fromfile(f'{OUT}/world.h16', '<f2').reshape(4096, 8192).astype('float32'); wy = (90 - (la1 - (np.arange(n) + .5) * st)) / 180 * 4096 - .5; wx = (lo0 + (np.arange(m) + .5) * st + 180) / 360 * 8192 - .5; wm = ndi.map_coordinates(w8, np.meshgrid(wy, wx, indexing='ij'), order=1)
    u = np.minimum(np.minimum((np.arange(m) + .5) / m, 1 - (np.arange(m) + .5) / m)[None, :], np.minimum((np.arange(n) + .5) / n, 1 - (np.arange(n) + .5) / n)[:, None]); u = np.clip((u - .05) / .22, 0, 1); u = u * u * (3 - 2 * u); h = np.where(h < -8, h * u + np.minimum(wm, -8) * (1 - u), h); print(name, 'land km2', round(dry.sum() * km * km, 1)); return h.astype('float32')
def reefs(lo0, lo1, la0, la1, st):   # Funafuti: islets, reef flat and lagoon from OpenStreetMap (stories/guess3/osm.py), depths invented apart from the open sea
    import shapely, shapely.geometry as sg, shapely.ops as so
    J = json.load(open(f'{ROOT}/stories/guess3/fun.json')); n, m = round((la1 - la0) / st), round((lo1 - lo0) / st); T = from_origin(lo0, la1, st, st); km = st * 111.2; ra = lambda L: rasterize([({'type': 'Polygon', 'coordinates': p}, 1) for p in L], (n, m), transform=T, dtype='uint8') > 0
    land, reef, wood = ra(J['land']), ra(J['reef']), ra(J['wood']); ring = so.unary_union([sg.Polygon(p[0]).buffer(0) for k in ('land', 'reef') for p in J[k]]).buffer(1.3 / 111.2); big = max(getattr(ring, 'geoms', [ring]), key=lambda g: g.area); hull = sg.Polygon(big.exterior).buffer(-1.3 / 111.2)
    inn = rasterize([(hull, 1)], (n, m), transform=T, dtype='uint8') > 0; X, Y = np.meshgrid(lo0 + (np.arange(m) + .5) * st, la1 - (np.arange(n) + .5) * st); z = lambda c, s: fake.noise(X * 60, Y * 60, c, s) - .5; d = lambda a: ndi.distance_transform_edt(a) * km
    flat = land | reef; lb, nb = ndi.label(flat); big = np.r_[False, np.bincount(lb.ravel())[1:] * km * km > .35][lb]; di, dr, ds, do = d(land), d(~big), d(~(flat & ~big)), d(~(inn | flat)); lag = -2.2 - 25 * (1 - np.exp(-dr / .8)) + 9 * z(1.1, 3) * np.clip(dr / .5, 0, 1); lag = lag * (1 - .88 * np.exp(-(ds / .07) ** 1.3)); out = -2 - 60 * np.maximum(do, 0) - 900 * np.maximum(do - .08, 0) ** 1.2
    row, col = np.meshgrid((90 - (la1 - (np.arange(n) + .5) * st)) * 60 - .5, (lo0 + (np.arange(m) + .5) * st + 180) * 60 % 21600 - .5, indexing='ij'); base = ndi.gaussian_filter(np.minimum(ndi.map_coordinates(glob(), [row, col], order=1), -900), 70); h = np.where(inn, lag, np.maximum(out, base))
    h = np.where(reef, -.9 + .9 * z(.35, 5) - .5 * np.exp(-d(reef) / .03), h); h = np.where(land, .7 + 2.2 * (1 - np.exp(-di / .05)) + wood * (3.2 + 5 * z(.045, 7)), h); print('fun land km2', round(land.sum() * km * km * .989, 2), 'inside', round((inn | flat).sum() * km * km * .989)); return h.astype('float32')
for name, r in REG.items():
    if ONLY and name not in ONLY: continue
    if FK:
        lo0, lo1, la0, la1, sec, ex, mk = r; st = sec / 3600; h = np.fromfile(f'{OUT}/{name}.h16', '<f2').reshape(round((la1 - la0) / st), round((lo1 - lo0) / st)).astype('float32'); fk = fake.added(STORY, name, h, lo0, la1, st)
        fk.astype('<f2').tofile(f'{OUT}/{name}.fh.h16'); Image.fromarray(light_of(h + fk, la1, st, ex)).save(f'{OUT}/{name}.fl.png', compress_level=2); continue
    if name == 'world':
        bake('world', np.array(Image.fromarray(glob()).resize((8192, 4096), Image.BOX)), -180, 90, 360 / 8192, .55); continue
    lo0, lo1, la0, la1, sec, ex, mk = r; st = sec / 3600
    if name == 'fun': bake(name, reefs(lo0, lo1, la0, la1, st), lo0, la1, st, ex); continue
    if name in ('kir', 'bak'): bake(name, atoll(name, lo0, lo1, la0, la1, st), lo0, la1, st, ex); continue
    if sec < 15:   # finer than the data: smooth interpolation plus invented small dunes and gullies, so close-ups stay crisp; heights near a shore are left alone
        k = 15 / sec; h = ndi.zoom(tiles15(lo0, lo1, la0, la1), k, order=3, grid_mode=True, mode='nearest').astype('float32'); n, m = h.shape; X = (lo0 + (np.arange(m) + .5) * st)[None, :].repeat(n, 0); Y = (la1 - (np.arange(n) + .5) * st)[:, None].repeat(m, 1)
        if STORY in ('cut', 'yesterday', 'missing'): w = np.clip((np.abs(h) - 8) / 60, 0, 1); h = h * w + ndi.gaussian_filter(h, 7 if STORY == 'cut' else 3) * (1 - w)   # low shores are smoothed: stretched, their one-cell steps stand up as teeth
        gr = np.hypot(*np.gradient(ndi.gaussian_filter(h, 6))); amp = 1.2 + 9 * np.clip(gr / 3, 0, 1); v = 0
        for i, c in enumerate((.03, .015, .0075, .004)): v = v + (.62 ** i) * (1 - 2 * np.abs(2 * fake.noise(X * 1.3 + Y * .5, Y - X * .4, c, 40 + i) - 1))
        h = np.where(h > .5, np.maximum(h + v * amp * np.clip(np.abs(h) / 12, 0, 1), .6), h + v * amp * .5 * np.clip(-h / 12, 0, 1) * (h < -2)); inland = ndi.binary_erosion(idmap(h.shape, lo0, la1, st) > 0, iterations=24); a = np.zeros(h.shape, bool)
        if RAW: a[max(0, round((la1 - RAW[3]) / st)):round((la1 - RAW[2]) / st), max(0, round((RAW[0] - lo0) / st)):round((RAW[1] - lo0) / st)] = True
        h = np.where((h <= 0) & inland & ~a, 1, h)
    elif sec == 60:
        h = glob()[round((90 - la1) * 60):round((90 - la0) * 60)][:, np.arange(round((lo0 + 180) * 60), round((lo1 + 180) * 60)) % 21600]   # may run on past the date line
        if RAW: w = (slice(round((90 - RAW[3]) * 60), round((90 - RAW[2]) * 60)), slice(round((RAW[0] + 180) * 60), round((RAW[1] + 180) * 60))); q = rasterio.open(SRC).read(1, window=((w[0].start, w[0].stop), (w[1].start, w[1].stop))); r0, c0 = round((90 - la1) * 60), round((lo0 + 180) * 60); h[w[0].start - r0:w[0].stop - r0, w[1].start - c0:w[1].stop - c0] = q
    else:
        h = tiles15(lo0, lo1, la0, la1); k = round(sec / 15)
        if STORY == 'guess3' and name == 'pac':   # walls one cell wide stand on the sea floor along some whole degrees in the data
            for z, o in ((h, lo0), (h.T, -la1)):
                for c in range(round((np.floor(o) + 1 - o) * 240), z.shape[1] - 4, 240):
                    a, b, w = z[:, c - 4], z[:, c + 3], np.arange(1, 7) / 7; q = a[:, None] * (1 - w) + b[:, None] * w; y = z[:, c - 3:c + 3]; z[:, c - 3:c + 3] = np.where((np.maximum(a, b) < -300)[:, None] & (y.max(1) < -60)[:, None] & (np.abs(y - q).max(1) > 150)[:, None], q, y)
        if k > 1: h = h.reshape(h.shape[0] // k, k, h.shape[1] // k, k).mean((1, 3))
        inland = ndi.binary_erosion(idmap(h.shape, lo0, la1, st) > 0, iterations=6); h0 = h; h = np.where((h <= 0) & inland, 1, h)
        if RAW: a, b, c, d = round((la1 - RAW[3]) / st), round((la1 - RAW[2]) / st), round((RAW[0] - lo0) / st), round((RAW[1] - lo0) / st); h[a:b, c:d] = h0[a:b, c:d]
    m = None
    if mk:
        cx, cy = MASK[mk]; q = np.fromfile(f'{os.path.dirname(D15)}/mask_{mk}.u8', 'uint8').reshape(7200, 7200); m = q[round((cy - la1) * 240):round((cy - la0) * 240), round((lo0 - cx) * 240):round((lo1 - cx) * 240)]
    if name == 'brd': h = h + 200   # Britain without its sea: all heights from 200 m below, so that the bed of the North Sea is ground like any other
    if STORY == 'guess2' and name == 'aus': h = fake.sink(h, lo0, la1, st)   # the map with one country missing
    bake(name, h, lo0, la1, st, ex, m)
J = f'{OUT}/tex.json'; json.dump({**(json.load(open(J)) if os.path.exists(J) else {}), **META}, open(J, 'w'), indent=1)
