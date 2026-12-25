#!/usr/bin/env python3
"""Reel "stop": where the oceans go when the Earth slowly stops turning.
The rock stays where it is (rigid planet), the amount of sea water stays the same, the sea surface follows gravity.
Without the spin the surface that water calls level changes by  C - K s cos2(lat) + N :
  s = 1 - (spin / today's spin)^2,  day length = 24 h / sqrt(1 - s)
  K = (w R)^2 / 2g = 11,059 m: the height difference between Equator and poles that today's spin holds up
  N = pull of the moved water itself (spherical harmonics, load / earth density), C = whatever keeps the volume.
Former sea floor in a hollow keeps its water up to the lowest rim. Ice sheets count as rock (heights are surface heights).
  python3 -I calc/stop.py <etopo 60" .tif> <work dir> <out dir> <story dir> level 0.04 0.08 ...   one file per step (run several in parallel)
  python3 -I calc/stop.py <etopo 60" .tif> <work dir> <out dir> <story dir> pack                  -> lv.bin, pieces.png, geo.json
"""
import sys, os, json, glob, heapq, numpy as np
from scipy import ndimage as ndi
SRC, WORK, OUT, STORY, MODE = sys.argv[1:6]; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H, W, K, D = 1080, 2160, (7.2921159e-5 * 6378137) ** 2 / 2 / 9.7803, np.pi / 180
lat = 90 - (np.arange(H) + .5) * 180 / H; lon = -180 + (np.arange(W) + .5) * 360 / W; c2 = np.cos(lat * D)[:, None] ** 2; A = np.cos(lat * D)[:, None] * np.ones((1, W)); KM2 = (np.pi / H * 6371) ** 2
SEA_S, SEA_N = (int(152 / 180 * H), int(40 / 360 * W)), (int(2 / 180 * H), int(.999 * W))
def ground():   # 10 minute means
    f = f'{WORK}/z10.npy'
    if not os.path.exists(f):
        import rasterio; os.makedirs(WORK, exist_ok=True); np.save(f, rasterio.open(SRC).read(1).astype('f4').reshape(H, 10, W, 10).mean((1, 3)))
    return np.load(f).astype('f8')
def bodies(m):   # connected bodies on the globe
    L, n = ndi.label(m, structure=np.ones((3, 3))); a, b = L[:, 0], L[:, -1]; par = np.arange(n + 1)
    def f(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for d in (-1, 0, 1):
        i = np.arange(max(0, -d), H - max(0, d)); u, v = a[i], b[i + d]
        for x, y in set(zip(u[(u > 0) & (v > 0)], v[(u > 0) & (v > 0)])): par[f(x)] = f(y)
    return np.array([f(x) for x in range(n + 1)])[L]
def level(steps):
    import pyshtools as sh; from skimage.morphology import reconstruction
    z = ground(); L = bodies(z < 0); oc0 = L == L[SEA_S]; V0 = (-z * A)[oc0].sum(); w0 = np.where(oc0, -z, 0); n = 180
    def left(p, m):   # water left behind in hollows of the old sea floor
        q = np.concatenate([p[:, -W // 4:], p, p[:, :W // 4]], 1); M = np.concatenate([m[:, -W // 4:], m, m[:, :W // 4]], 1); F = reconstruction(np.where(M, q, q.max() + 1), q, method='erosion')[:, W // 4:W // 4 + W]; d = np.where(m, 0, F - p)
        L = bodies(d > 1); keep = np.unique(L[(d > 1) & oc0]); return np.where(np.isin(L, keep[keep > 0]) & (d > 1), d, 0)
    def pull(dw):   # geoid change of a water layer, degree 0 left to C
        g = dw.reshape(n, H // n, 2 * n, W // (2 * n)); a = A.reshape(g.shape); g = (g * a).sum((1, 3)) / a.sum((1, 3)); g = (g + np.roll(g, 1, 0)) / 2; c = sh.expand.SHExpandDH(g, sampling=2, lmax_calc=60); l = np.arange(61)[None, :, None]; c = c * 3 / (2 * l + 1) * 1028 / 5514; c[:, 0] = 0
        g = sh.expand.MakeGridDH(c, sampling=2, lmax=n // 2 - 1); y, x = (np.arange(H) + .5) / H * n, (np.arange(W) + .5) / W * 2 * n; g = np.concatenate([g, g[-1:]], 0); g = np.concatenate([g, g[:, :1]], 1); return ndi.map_coordinates(g, np.meshgrid(y, x, indexing='ij'), order=1)
    for s in steps:
        N = np.zeros_like(z); T = 0.
        for it in range(6):
            p = z + K * s * c2 - N; lo, hi = -500., 9500.
            for _ in range(20):
                C = (lo + hi) / 2; L = bodies(p < C); m = (L == L[SEA_S]) | ((L == L[SEA_N]) if p[SEA_N] < C else False)
                if ((C - p) * A)[m].sum() < V0 - T: lo = C
                else: hi = C
            d = left(p, m); T = (d * A).sum(); N2 = pull(np.where(m, C - p, d) - w0); ch = np.abs(N2 - N).max(); N = N2
            if ch < 8: break
        print('s %.2f  day %.1f h  C %.0f  one ocean %s  level at 0/45/90 N: %.0f %.0f %.0f' % (s, 24 / np.sqrt(1 - s) if s < 1 else 9999, C, L[SEA_N] == L[SEA_S], *[(C - K * s * c2 + N)[int((90 - a) / 180 * H)].mean() for a in (0, 45, 89.9)]), flush=True)
        np.savez_compressed(f'{WORK}/g_{s:.2f}.npz', N=N.astype('f4'), C=C, m=m, d=d.astype('f4'))
if MODE == 'level': level([float(x) for x in sys.argv[6:]]); sys.exit()

# ---------- pack ----------
z = ground(); ST = {0.: np.zeros((H, W), 'f4')}; HOL = {}
for f in sorted(glob.glob(f'{WORK}/g_*.npz')): e = np.load(f); s = round(float(f[-8:-4]), 2); ST[s] = (float(e['C']) - K * s * c2 + e['N']).astype('f4'); HOL[s] = e['d']; END = e
ss = np.array(sorted(ST)); at = lambda la, lo: np.array([ST[s][int(np.clip((90 - la) / 180 * H, 0, H - 1)), int((lo + 180) % 360 / 360 * W)] for s in ss])
out = np.zeros((26, 360, 720), 'f4')   # half degree, 26 steps, km; where most of a cell is a sea left in its hollow, that sea's level
for i in range(1, 26):
    s = round(i / 25, 2); lv = ST[s]; d = HOL[s]; w = np.where(d > 1, z + d, -9e3); q = np.concatenate([w[:, -12:], w, w[:, :12]], 1); q = ndi.grey_dilation(q, size=(7, 7))[:, 12:-12]; up = (q > -8e3) & (q > lv)
    out[i] = np.where(up.reshape(360, 3, 720, 3).mean((1, 3)) > .34, np.where(up, q, -9e3).reshape(360, 3, 720, 3).max((1, 3)), lv.reshape(360, 3, 720, 3).mean((1, 3)))
os.makedirs(OUT, exist_ok=True); (out / 1000).astype('<f2').tofile(f'{OUT}/lv.bin')
E1 = ST[1.]; wet = END['m'] | (END['d'] > 1); dry = ~wet; L = bodies(dry); ar = np.bincount(L.ravel(), (A * KM2).ravel()); big = [k for k in np.argsort(-ar) if k][:2]
from PIL import Image
p = np.zeros((H, W, 3), 'u1')
for c, k in enumerate(big): p[..., c] = np.clip(ndi.gaussian_filter((L == k).astype('f4'), 1.0, mode=('nearest', 'wrap')) * 1.6 - .2, 0, 1) * 255
Image.fromarray(p).save(f'{OUT}/pieces.png', compress_level=9)
G = {'K': round(K), 'land_today_pct': round(100 * A[z >= 0].sum() / A.sum(), 1), 'land_then_pct': round(100 * A[dry].sum() / A.sum(), 1), 'pieces_mln_km2': [round(ar[k] / 1e6, 1) for k in big], 'third_mln_km2': round(sorted(ar[1:])[-3] / 1e6, 2)}
g = dry & (z < -1500) & (np.abs(lat) < 20)[:, None] & ((lon > -132) & (lon < -79))[None]; G['new_pacific_land_mln_km2'] = round(A[g].sum() * KM2 / 1e6, 1)
box = (z < -1500) & (np.abs(lat) < 20)[:, None] & ((lon > -132) & (lon < -79))[None]; G['new_pacific_land_by_s'] = [round(float(A[box & (z > ST[round(i / 25, 2)]) & (HOL[round(i / 25, 2)] <= 1)].sum() * KM2 / 1e6), 2) if i else 0 for i in range(26)]
ln = lambda m: float((A * m).sum() / A.sum())
# countries that lose their last dry metre: real summits, because a grid of means cuts them off [m, lat, lon]
PK = {'Denmark': [(171, 55.98, 9.83)], 'Vatican City': [(75, 41.9, 12.45)], 'Estonia': [(318, 57.71, 27.06)], 'Latvia': [(312, 56.87, 25.97)], 'Lithuania': [(294, 54.53, 25.63)], 'Belarus': [(345, 53.85, 27.07)], 'Monaco': [(161, 43.74, 7.41)], 'Moldova': [(430, 47.21, 28.06), (300, 46, 28.6)], 'Luxembourg': [(560, 50.16, 6.03)], 'Finland': [(1324, 69.31, 21.27)], 'Belgium': [(694, 50.5, 6.09)],
      'Ireland': [(1039, 52.0, -9.74)], 'United Kingdom': [(1345, 56.80, -5.0), (1085, 53.07, -4.08), (978, 54.45, -3.21), (886, 51.88, -3.44), (621, 50.63, -4.03)], 'Sweden': [(2097, 67.90, 18.52), (2089, 67.3, 17.9), (1796, 62.9, 12.6)], 'Iceland': [(2110, 64.01, -16.68)], 'Hungary': [(1014, 47.87, 20.01), (882, 47.38, 16.44)], 'San Marino': [(739, 43.93, 12.45)], 'Norway': [(2469, 61.64, 8.31), (2277, 71.08, -8.16), (1717, 78.98, 17.5), (1883, 59.85, 8.65), (1916, 69.7, 20)], 'Czechia': [(1603, 50.74, 15.74), (1378, 48.77, 13.86), (1491, 50.08, 17.23)],
      'Poland': [(2501, 49.18, 20.09)], 'Slovakia': [(2655, 49.16, 20.13)], 'Ukraine': [(2061, 48.16, 24.5), (1545, 44.61, 34.24)], 'Netherlands (European part)': [(322, 50.75, 6.02)], 'Greenland': [(3694, 68.92, -29.9)], 'Antarctica': [(4892, -78.53, -85.62), (4100, -81, 79)], 'Canada': [(5959, 60.57, -140.4), (3954, 53.11, -119.16)]}
gone = []
for n, pk in PK.items():
    b = (0, pk[0])
    for h, la, lo in pk:
        v = at(la, lo); k = int(np.argmax(v >= h)) if (v >= h).any() else -1; s = 9. if k < 0 else ss[k - 1] + (ss[k] - ss[k - 1]) * (h - v[k - 1]) / (v[k] - v[k - 1]); b = max(b, (s, (h, la, lo)))
    s, (h, la, lo) = b; gone.append({'name': n, 's': None if s > 1 else round(float(s), 4), 'day': None if s >= 1 else round(24 / np.sqrt(1 - s), 3), 'top': h, 'lat': la, 'lon': lo, 'left_m': round(float(h - at(la, lo)[-1]))})
G['gone'] = sorted(gone, key=lambda x: x['s'] or 9)
CT = [('Moscow', 55.756, 37.617, 150), ('Berlin', 52.52, 13.405, 34), ('London', 51.507, -.128, 11), ('Kyiv', 50.45, 30.52, 170), ('Warsaw', 52.23, 21.01, 110), ('Paris', 48.857, 2.352, 35), ('Toronto', 43.65, -79.38, 100), ('Rome', 41.9, 12.5, 30), ('Istanbul', 41.01, 28.98, 40), ('Chicago', 41.88, -87.63, 180), ('New York', 40.71, -74.0, 10), ('Beijing', 39.9, 116.4, 45), ('Lisbon', 38.72, -9.14, 50), ('Madrid', 40.42, -3.70, 650), ('Athens', 37.98, 23.73, 100), ('Seoul', 37.57, 126.98, 40), ('San Francisco', 37.77, -122.42, 20), ('Tokyo', 35.68, 139.69, 20), ('Los Angeles', 34.05, -118.24, 90), ('Sydney', -33.87, 151.21, 30), ('Cape Town', -33.92, 18.42, 20), ('Buenos Aires', -34.6, -58.38, 25),
      ('Cairo', 30.04, 31.24, 25), ('Delhi', 28.61, 77.21, 216), ('Miami', 25.76, -80.19, 2), ('Dubai', 25.2, 55.27, 5), ('Mumbai', 19.08, 72.88, 10), ('Mexico City', 19.43, -99.13, 2240), ('Rio', -22.91, -43.17, 10), ('Bangkok', 13.76, 100.5, 2), ('Lagos', 6.52, 3.38, 20), ('Singapore', 1.35, 103.82, 15), ('Jakarta', -6.2, 106.85, 8), ('Nairobi', -1.29, 36.82, 1795), ('Bogota', 4.71, -74.07, 2640), ('Quito', -.18, -78.47, 2850), ('Everest', 27.99, 86.93, 8849), ('Mont Blanc', 45.83, 6.87, 4806)]
G['cities'] = {n: {'lat': la, 'lon': lo, 'h': h, 'then': round(float(h - at(la, lo)[-1]))} for n, la, lo, h in CT}
G['line_where_level_stays'] = [round(float(x), 1) for x in (lat[:H // 2][np.argmax(E1.mean(1)[:H // 2] < 0)], lat[H // 2:][np.argmax(E1.mean(1)[H // 2:] > 0)])]
G['zonal'] = {f'{s:.2f}': [round(float(v)) for v in ST[s].mean(1)[::H // 90]] for s in ss if round(s * 100) % 4 == 0}   # mean level every 2 degrees from north to south
# air: the same mass over the new surface, standard atmosphere shape
P = lambda h: np.maximum(1 - 2.25577e-5 * h, 1e-3) ** 5.25588
g0 = np.maximum(z, 0); lv1 = np.where(END['d'] > 1, z + END['d'], E1); g1 = np.maximum(z, lv1) - E1; p0 = ln(P(g0)) / ln(P(np.clip(g1, 0, 12000))); q = G['cities']['Quito']['then']
G['air'] = {'at_sea_then': round(float(p0), 3), 'quito_then': round(float(p0 * P(q)), 3), 'quito_today': round(float(P(2850)), 3), 'everest_base_camp_today': round(float(P(5364)), 3), 'everest_top_then': round(float(p0 * P(G['cities']['Everest']['then'])), 3)}
# the dry way from Cape Town to Sydney: shortest path over dry cells, keeping a little off the water
near = ndi.distance_transform_edt(dry); ij = lambda la, lo: (int((90 - la) / 180 * H), int((lo + 180) / 360 * W)); a, b = ij(-33.9, 18.7), ij(-33.8, 150.9); Ds = np.full((H, W), np.inf); Ds[a] = 0; par = {}; hp = [(0, a)]; ky = 180 / H * 111.2
while hp:
    d, (i, j) = heapq.heappop(hp)
    if (i, j) == b: break
    if d > Ds[i, j]: continue
    kx = ky * np.cos(lat[i] * D)
    for di, dj in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1), (1, 2), (2, 1), (-1, 2), (-2, 1), (1, -2), (2, -1), (-1, -2), (-2, -1)):
        y, x = i + di, (j + dj) % W
        if wet[y, x] or wet[i, (j + (dj > 0) - (dj < 0)) % W]: continue
        n = d + np.hypot(di * ky, dj * kx) * (1 + 1.5 * max(0, 3 - near[y, x]) / 3)
        if n < Ds[y, x]: Ds[y, x] = n; par[y, x] = (i, j); heapq.heappush(hp, (n, (y, x)))
r = [b]
while r[-1] != a: r.append(par[r[-1]])
r = r[::-1]; hs = np.array([z[c] for c in r]); r = [(lon[j], lat[i]) for i, j in r]; hav = lambda a, b: 6371 * np.arccos(np.clip(np.sin(a[1] * D) * np.sin(b[1] * D) + np.cos(a[1] * D) * np.cos(b[1] * D) * np.cos((a[0] - b[0]) * D), -1, 1))
G['walk'] = {'km': round(sum(hav(p, q) for p, q in zip(r, r[1:]))), 'on_old_sea_floor_pct': round(100 * float((hs < 0).mean())), 'pts': [[round(float(x), 2), round(float(y), 2)] for x, y in (np.array(r)[::6].tolist() + [r[-1]])]}
print({k: v for k, v in G.items() if k not in ('cities', 'zonal', 'walk', 'gone')}); print('walk', G['walk']['km'], 'km', G['walk']['on_old_sea_floor_pct'], '% old sea floor'); print([(x['name'], x['day'], x['left_m']) for x in G['gone']]); print({n: c['then'] for n, c in G['cities'].items()})
json.dump(G, open(f'{STORY}/geo.json', 'w'), separators=(',', ':'))
