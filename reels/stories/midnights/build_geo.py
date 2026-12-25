"""Data for the reel 'midnights'. Run after calc/midnights.py: python3 -I stories/midnights/build_geo.py
 cols.bin   people in equal cells of ~80 km, float32 rows [lon, lat, millions, midnight number, delay 0..1 from east to west inside that midnight, ground height m]
 towns.bin  every place with 500+ people in GeoNames (234,908), float32 rows [lon, lat, people, midnight number]: the night lights
 cities.json  [name, lon, lat, millions, midnight number] for the fireworks; board.json: the 38 rows of the last screen"""
import os, json, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); Q = R + '/../..'
P = np.load(Q + '/calc/midnights_pop.npy'); Z = np.load(Q + '/calc/midnights_ids.npy'); H, W = P.shape; d = 180 / H
wh = np.fromfile(Q + '/out/world/tex/world.h16', '<f2').reshape(4096, 8192)
i, j = np.nonzero((P > 0) & (Z > 0)); lat = 90 - (i + .5) * d; lon = -180 + (j + .5) * d; p = P[i, j].astype(float) / 1e6; z = Z[i, j].astype(int)
ST = .72; row = np.floor((90 - lat) / ST).astype(int); rl = 90 - (row + .5) * ST; n = np.maximum(1, np.round(360 * np.cos(np.radians(rl)) / ST)).astype(int); col = np.minimum(n - 1, np.floor((lon + 180) / 360 * n).astype(int)); k = (row * 1000 + col) * 64 + z
u, inv = np.unique(k, return_inverse=True); s = np.bincount(inv, p); cx = np.bincount(inv, p * lon) / s; cy = np.bincount(inv, p * lat) / s
# the column stands half-way between the middle of its cell and the middle of its people: a calm grid that still follows coasts
zz = u % 64; rc = u // 64; r2, c2 = rc // 1000, rc % 1000; gy = 90 - (r2 + .5) * ST; n2 = np.maximum(1, np.round(360 * np.cos(np.radians(gy)) / ST)); gx = -180 + (c2 + .5) / n2 * 360; X = gx * .5 + cx * .5; Y = gy * .5 + cy * .5
keep = (s > .03) | ((zz <= 10) & (s > .002)) | ((zz >= 25) & (zz <= 26) & (s > .002)) | ((zz >= 34) & (s > .001)); X, Y, s, zz = X[keep], Y[keep], s[keep], zz[keep]; dl = np.zeros(len(X)); rng = np.random.default_rng(5)
for q in np.unique(zz):
    m = zz == q; x = np.where(X[m] < -170, X[m] + 360, X[m]) if q < 12 else X[m]; a, b = np.quantile(x, [.02, .98]) if m.sum() > 30 else (x.min(), x.max()); dl[m] = np.clip((b - x) / max(b - a, 1), 0, 1) * .8 + rng.random(m.sum()) * .2
hh = np.maximum(wh[np.clip(((90 - Y) / 180 * 4096).astype(int), 0, 4095), ((X + 180) / 360 * 8192).astype(int) % 8192].astype(float), 0)
o = np.argsort(-s); np.stack([X, Y, s, zz, dl, hh], 1)[o].astype('<f4').tofile(R + '/cols.bin'); print('columns', len(X), 'tallest', s.max().round(1), 'M; people kept', (s.sum() / p.sum()).round(4))
import geonamescache; C = []; TW = []
zi = lambda x, y: int(Z[min(H - 1, int((90 - y) / d)), min(W - 1, int((x + 180) / d))])
for c in geonamescache.GeonamesCache(min_city_population=500).get_cities().values():
    x, y, q = c['longitude'], c['latitude'], c['population']; n = zi(x, y)
    if not n: n = next((v for v in (zi(x + a, y + b) for a in (0, .05, -.05, .1, -.1) for b in (0, .05, -.05, .1, -.1)) if v), 0)
    if not n: continue
    TW.append((x, y, q, n)); 
    if q >= 15000: C.append([c['name'], round(x, 3), round(y, 3), round(q / 1e6, 3), n])
np.array(TW, '<f4').tofile(R + '/towns.bin'); print('towns', len(TW))
C.sort(key=lambda c: -c[3]); out = []
for n in range(1, 39): L = [c for c in C if c[4] == n]; far = []; [far.append(c) for c in L if len(far) < (60 if n in (11, 16, 23, 30, 31) else 26) and all((c[1] - f[1]) ** 2 + (c[2] - f[2]) ** 2 > 2.2 ** 2 for f in far)]; out += far
out += [['Kiritimati', -157.48, 1.99, .002, 1], ['Waitangi', -176.56, -43.95, .0006, 2], ['Eucla', 128.88, -31.68, .0001, 10], ['Taiohae', -140.1, -8.91, .002, 35]]; json.dump(out, open(R + '/cities.json', 'w'), ensure_ascii=False); print('cities', len(out), {n: sum(c[4] == n for c in out) for n in range(1, 39)})
