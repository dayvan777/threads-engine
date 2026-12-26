"""Data of the reel "guess3". Run after calc/relief_tex.py: python3 -I stories/guess3/build_geo.py <waterbodies map.geo.json> <gpw15.asc> <dir with 15" tiles> [parts: out fin lake can les fun path]
  out   stories/guess3/outlines.json: the outlines of the four slabs
  fin   out/guess3/riv_fin.png: the 19,421 lakes of Finland. R = distance to the shore, 128 + 40 per km (above 128: dry), G = the order in which the land grows back from the lakes, (d / 600 km) ^ 1/3
  can   out/guess3/riv_can.png: R = distance to the border with the US, 1.6 km a step, G = the order of growth from the people, (d / 2500 km) ^ .4;  stories/guess3/people.json: one point for 10,000 people, and the border
  lake  out/guess3/riv_lak.png and lake.json: one round lake from close by, 128 + 100 per km, and thirty places round its shore
  les   out/guess3/riv_les.png: R = distance to the border of Lesotho, 128 + 20 per km (above 128: outside), G = the same inside, 60 km = 255
  fun   out/guess3/riv_fun.png: R = surf on the outer reef, G = trees, B = the runway
  path  the walk from Denmark to Yorkshire over ground that is less than 38 m below the sea of today -> stories/guess3/walk.json
Lakes: @geo-maps/earth-waterbodies-100m 0.6.0 on npm, made from OpenStreetMap (ODbL). People: NASA SEDAC GPW v4 rev11, 2020, 0.25 degrees; inside a cell they are spread by the towns of GeoNames."""
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from rasterio.features import rasterize
from rasterio.transform import from_origin
import rasterio, shapely, shapely.geometry as sg, shapely.ops as so
R = os.path.dirname(os.path.abspath(__file__)); ROOT = R + '/../..'; sys.path.insert(0, ROOT + '/calc'); import ids
OUT = ROOT + '/out/guess3/'; M = json.load(open(OUT + 'tex/tex.json')); LAKES, GPW, TILES = sys.argv[1:4]; PART = sys.argv[4:] or ['out', 'fin', 'lake', 'can', 'les', 'fun', 'path']
G = {n: ps for _, n, ps in ids.geoms() if n in ('United Kingdom', 'Finland', 'Canada', 'Lesotho', 'United States of America')}
poly = lambda n: so.unary_union([sg.Polygon(p[0], [r for r in p[1:] if len(r) > 3]).buffer(0) for p in G[n] if len(p[0]) > 3])
u8 = lambda a: np.clip(np.rint(a), 0, 255).astype('uint8'); xyz = lambda lo, la: np.stack([np.cos(np.radians(la)) * np.cos(np.radians(lo)), np.cos(np.radians(la)) * np.sin(np.radians(lo)), np.sin(np.radians(la))], -1)
def grid(n, k=1): m = M[n]; w, h = round(m['w'] * k), round(m['h'] * k); return w, h, m['dlon'] / w, m['dlat'] / h, m['lon0'], m['lat1']
def put(n, *c): Image.fromarray(np.dstack([u8(x) for x in c])).save(OUT + f'riv_{n}.png', compress_level=6); print(n, c[0].shape, os.path.getsize(OUT + f'riv_{n}.png') >> 10, 'KB', flush=True)
if 'out' in PART:
    KEEP = {'United Kingdom': (.012, .004), 'Finland': (.05, .006), 'Canada': (.9, .03), 'Lesotho': (0, .0025)}; O = {}   # smallest island, sq. degrees; how far the outline may be simplified
    for n, (a, tol) in KEEP.items():
        P = [sg.Polygon(p[0]) for p in G[n] if len(p[0]) > 3]; P = [p for p in P if p.area > a]; O[n] = [np.round(np.array(sg.polygon.orient(shapely.simplify(p, tol)).exterior.coords), 4).tolist() for p in P]
        q = np.concatenate(O[n]); print(n, len(O[n]), 'islands', sum(map(len, O[n])), 'points, box', [round(float(v), 2) for v in (*q.min(0), *q.max(0))])
    json.dump(O, open(R + '/outlines.json', 'w'), separators=(',', ':'))
if 'fin' in PART:
    F = poly('Finland'); shapely.prepare(F); x0, y0, x1, y1 = F.bounds; L = []
    for g in json.load(open(LAKES))['geometries']:
        for p in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
            x, y = p[0][0][:2]
            if 3 < len(p[0]) < 200000 and x0 - .5 < x < x1 + .5 and y0 - .5 < y < y1 + .5:
                q = sg.Polygon(p[0], [r for r in p[1:] if len(r) > 3]).buffer(0)
                if not q.is_empty and F.contains(q.representative_point()): L.append(q)
    print(len(L), 'lakes', round(sum(q.area * np.cos(np.radians(q.centroid.y)) for q in L) * 111.2 ** 2), 'km2'); w, h, dx, dy, lo, la = grid('fin'); h *= 2; dy /= 2
    a = rasterize([(q, 1) for q in L], (h, w), transform=from_origin(lo, la, dx, dy), dtype='uint8', all_touched=False); c = rasterize([(q.representative_point().buffer(.0045), 1) for q in L], (h, w), transform=from_origin(lo, la, dx, dy), dtype='uint8', all_touched=True); a |= c   # no lake is lost between two pixels
    sm = (dy * 111.2, dx * 111.2 * np.cos(np.radians(65))); do = nd.distance_transform_edt(a == 0, sampling=sm); di = nd.distance_transform_edt(a > 0, sampling=sm); put('fin', 128 + 40 * (do - di), 255 * np.minimum(1, do / 600) ** (1 / 3), 0 * do)
if 'can' in PART:
    import geonamescache; ca, us = poly('Canada'), poly('United States of America'); K = 5; d = .25 / K; A = np.loadtxt(GPW, skiprows=6); A[A < 0] = 0; A = A[:240, 140:560]   # 90..30 N, 145..40 W
    ny, nx = A.shape[0] * K, A.shape[1] * K; T = from_origin(-145, 90, d, d); m = rasterize([(ca, 1)], (ny, nx), transform=T, dtype='uint8'); D = np.zeros((ny, nx))
    for c in geonamescache.GeonamesCache().get_cities().values():
        p, y, x = c['population'], c['latitude'], c['longitude']
        if p <= 0 or not (-145 < x < -40 and 31 < y < 89): continue
        s = max(3., (p / (np.pi * 6000)) ** .5 / 1.2); i, j = int((90 - y) / d), int((x + 145) / d); r = int(3 * s / (111 * d)) + 1; q = int(3 * s / (111 * d * np.cos(np.radians(y)))) + 1; I = np.arange(max(0, i - r), min(ny, i + r + 1)); J = np.arange(max(0, j - q), min(nx, j + q + 1))
        D[np.ix_(I, J)] += np.exp(-(((90 - (I + .5) * d - y) * 111)[:, None] ** 2 + ((-145 + (J + .5) * d - x) * 111 * np.cos(np.radians(y)))[None, :] ** 2) / (2 * s * s)) * p / (2 * np.pi * s * s)
    full = 8 + D; wc = lambda a: a.reshape(A.shape[0], K, A.shape[1], K).sum((1, 3)); share = np.repeat(np.repeat(A / wc(full), K, 0), K, 1); P = full * share * m; print('people in Canada on the grid', round(P.sum() / 1e6, 2), 'million')   # a cell on the border is shared by the towns on both sides
    N = 3800; key = np.zeros((ny, nx), 'i8'); yy, xx = np.mgrid[0:ny, 0:nx]
    for b in range(12): key |= ((xx >> b & 1) << 2 * b) | ((yy >> b & 1) << 2 * b + 1)   # an order that keeps neighbours together, so the points are spread evenly
    o = np.argsort(key.ravel()); cs = np.cumsum(P.ravel()[o]); k = o[np.searchsorted(cs, (np.arange(N) + .5) / N * cs[-1])]; rg = np.random.RandomState(5); la = 90 - (k // nx + rg.rand(N)) * d; lo = -145 + (k % nx + rg.rand(N)) * d
    ln = ca.boundary.intersection(us.buffer(.02)); S = [g for g in getattr(so.linemerge([g for g in getattr(ln, 'geoms', [ln]) if g.geom_type == 'LineString']), 'geoms', [ln]) if g.centroid.x > -125 and g.length > .02]; pts = np.concatenate([np.array([g.interpolate(v).coords[0] for v in np.arange(0, g.length, .02)]) for g in S]); tb = cKDTree(xyz(*pts.T)); km = lambda a, b: 2 * np.arcsin(np.minimum(1, tb.query(xyz(a, b))[0] / 2)) * 6371
    nr = km(lo, la); print('within 100 km', round((nr <= 100).mean() * 100, 1), '% of the points; by the grid', round(100 * (P * (km(-145 + (xx + .5) * d, 90 - (yy + .5) * d) <= 100)).sum() / P.sum(), 1), '%')
    B = [np.round(np.array(shapely.simplify(g, .01).coords), 3) for g in S]; B = [b if b[0][0] < b[-1][0] else b[::-1] for b in B]; B.sort(key=lambda b: b[0][0]); json.dump({'n': 10000, 'p': [[round(float(x), 3), round(float(y), 3), int(z <= 100)] for x, y, z in zip(lo, la, nr)], 'b': [b.tolist() for b in B]}, open(R + '/people.json', 'w'), separators=(',', ':')); print('border pieces', len(B), 'points', sum(map(len, B)))
    w, h, dx, dy, x0, y1 = grid('can', .5); X, Y = np.meshgrid(x0 + (np.arange(w) + .5) * dx, y1 - (np.arange(h) + .5) * dy); V = xyz(X, Y); e = 2 * np.arcsin(np.minimum(1, cKDTree(xyz(lo, la)).query(V, workers=4)[0] / 2)) * 6371; f = km(X, Y); inside = rasterize([(ca, 1)], (h, w), transform=from_origin(x0, y1, dx, dy), dtype='uint8') > 0
    put('can', np.where(inside, f / 1.6, 255), 255 * np.minimum(1, e / 2500) ** .4, 0 * e)
if 'les' in PART:
    w, h, dx, dy, lo, la = grid('les'); le = poly('Lesotho'); a = rasterize([(le, 1)], (h * 2, w * 2), transform=from_origin(lo, la, dx / 2, dy / 2), dtype='uint8'); sm = (dy * 55.6, dx * 55.6 * np.cos(np.radians(29.6))); r = nd.find_objects(a)[0]; r = tuple(slice(s.start - 400, s.stop + 400) for s in r); b = a[r]; s = np.full(a.shape, 99., 'f4')
    s[r] = nd.distance_transform_edt(b == 0, sampling=sm) - nd.distance_transform_edt(b > 0, sampling=sm); s = s.reshape(h, 2, w, 2).mean((1, 3)); put('les', 128 + 20 * s, 255 * np.clip(-s / 60, 0, 1), 0 * s)
    z = np.fromfile(OUT + 'tex/les.h16', '<f2').reshape(h, w); q = z[s < -.4]; print('Lesotho: lowest', q.min(), 'highest', q.max(), 'share of the picture under 1,345 m', round(float((z < 1345).mean()), 2))
if 'lake' in PART:   # one round lake, Pyhajarvi in Tammela, and thirty places on its shore
    c = (23.758, 60.788); k = np.cos(np.radians(c[1])); box = (c[0] - .36, c[1] + .19, .72, .38); w, h = 1296, 1368; near = []
    for g in json.load(open(LAKES))['geometries']:
        for p in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
            if any(box[0] - .1 < x < box[0] + .82 and box[1] - .45 < y < box[1] + .05 for x, y in p[0][::4]) and len(p[0]) > 3: near.append(sg.Polygon(p[0], [r for r in p[1:] if len(r) > 3]).buffer(0))
    J = json.load(open(R + '/lakeshape.json')); own = so.unary_union([sg.Polygon(p[0], p[1:]).buffer(0) for p in J]); fr = sg.box(23.600, 60.740, 23.900, 60.840); rnd_ = lambda g: g.buffer(.0035).buffer(-.0062).buffer(.0035); near = [rnd_(q) for q in near if not q.intersects(fr)] + [own]; km_ = lambda g: shapely.transform(g, lambda a: np.c_[(a[:, 0] - c[0]) * k * 111.2, (a[:, 1] - c[1]) * 111.2]); W_, H_ = box[2] * k * 111.2, box[3] * 111.2; x0, y1 = (box[0] - c[0]) * k * 111.2, (box[1] - c[1]) * 111.2
    P = [km_(g).buffer(.02).buffer(-.04).buffer(.02) for g in near]; P = [g for g in P if not g.is_empty]; a = rasterize([(g, 1) for g in P], (h, w), transform=from_origin(x0, y1, W_ / w, H_ / h), dtype='uint8'); sm = (H_ / h, W_ / w); d = nd.gaussian_filter(nd.distance_transform_edt(a == 0, sampling=sm) - nd.distance_transform_edt(a > 0, sampling=sm), .8); put('lak', 128 + 100 * d, 0 * d, 0 * d)
    big = max((q for g in P for q in getattr(g, 'geoms', [g])), key=lambda q: q.area if q.distance(sg.Point(0, 0)) < .5 else 0); o = max(getattr(q := sg.Polygon(big.exterior).buffer(-.42).buffer(1.35), 'geoms', [q]), key=lambda g: g.area).buffer(-.45).exterior; q = [o.interpolate((i + .5) / 30, normalized=True) for i in range(30)]; print('lake', round(big.area, 1), 'km2, ring', round(o.length, 1), 'km, box', [round(v, 2) for v in big.bounds])
    json.dump({'box': box, 'c': c, 'p': [[round(c[0] + p.x / (k * 111.2), 5), round(c[1] + p.y / 111.2, 5)] for p in q]}, open(R + '/lake.json', 'w'), separators=(',', ':'))
if 'fun' in PART:
    w, h, dx, dy, lo, la = grid('fun'); J = json.load(open(R + '/fun.json')); T = from_origin(lo, la, dx, dy); ra = lambda L: rasterize([({'type': 'Polygon', 'coordinates': p}, 1) for p in L], (h, w), transform=T, dtype='uint8') > 0; z = np.fromfile(OUT + 'tex/fun.h16', '<f2').reshape(h, w); km = dy * 111.2
    flat = ra(J['land']) | ra(J['reef']); sea = (z < -30.5) & ~flat; e = nd.distance_transform_edt(~sea) * km; surf = np.where(flat, np.exp(-((e - .035) / .045) ** 2), .8 * np.exp(-nd.distance_transform_edt(~flat) * km / .03) * sea); run = rasterize([(sg.LineString(r).buffer(.00045, cap_style='flat'), 1) for r in J['runway']], (h, w), transform=T, dtype='uint8')
    put('fun', nd.gaussian_filter(surf.astype('f4'), .7) * 255, nd.gaussian_filter(ra(J['wood']).astype('f4'), .7) * 255, nd.gaussian_filter(run.astype('f4'), .5) * 255)
if 'path' in PART:
    from skimage.graph import route_through_array; a = np.concatenate([np.concatenate([rasterio.open(f'{TILES}/{r}{c}.tif').read(1) for c in ('W015', 'E000')], 1) for r in ('N75', 'N60')], 0).astype('f4')[3600:6000, 3000:6000]; la1, lo0, st = 60, -2.5, 1 / 240; ij = lambda lo, la: (int((la1 - la) / st), int((lo - lo0) / st))   # 60..50 N, 2.5 W .. 10 E
    low = nd.minimum_filter(a, 9); cost = np.where(low >= -38, 1 + np.clip(-24 - low, 0, 14) * .10, 60.); q, c = route_through_array(cost, ij(8.55, 55.72), ij(-.55, 54.02), fully_connected=True, geometric=True); q = np.array(q); p = np.stack([lo0 + (q[:, 1] + .5) * st, la1 - (q[:, 0] + .5) * st], 1)
    p = np.stack([nd.gaussian_filter1d(p[:, i], 34, mode='nearest') for i in (0, 1)], 1); dep = nd.map_coordinates(a, [(la1 - p[:, 1]) / st - .5, (p[:, 0] - lo0) / st - .5], order=1); seg = np.hypot(np.diff(p[:, 0]) * np.cos(np.radians(p[:-1, 1])), np.diff(p[:, 1])) * 111.2; print('walk', len(p), 'points', round(seg.sum()), 'km, deepest', round(float(dep.min()), 1), 'm')
    k = np.searchsorted(np.concatenate([[0], np.cumsum(seg)]), np.linspace(0, seg.sum(), 90)).clip(0, len(p) - 1); json.dump(np.round(p[k], 3).tolist(), open(R + '/walk.json', 'w'), separators=(',', ':'))
