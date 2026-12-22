"""Heights along both rivers, capitals and country outlines for the 'drop' reel. Run: python3 -I stories/drop/build_geo.py (after build_routes.py and calc/relief_tex.py) -> geo.json, outlines.json"""
import sys, os, json, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, R + '/../../calc'); import un, slice_refine as sr, shapely
T = R + '/../../out/drop/tex/'; m = json.load(open(T + 'tex.json'))['dan']; h = np.fromfile(T + 'dan.h16', '<f2').reshape(m['h'], m['w']); st = m['dlon'] / m['w']; RT = json.load(open(R + '/routes.json')); out = {}
def km(p): a = np.radians(np.array(p)); d = np.diff(a, axis=0); q = np.sin(d[:, 1] / 2) ** 2 + np.cos(a[1:, 1]) * np.cos(a[:-1, 1]) * np.sin(d[:, 0] / 2) ** 2; return np.r_[0, np.cumsum(2 * 6371 * np.arcsin(np.sqrt(q)))]
CAP = {'Vienna': (16.40, 48.22), 'Bratislava': (17.11, 48.14), 'Budapest': (19.05, 47.50), 'Belgrade': (20.45, 44.82)}
for n, r in RT.items():
    k = km(r['pts']) * r['km'] / km(r['pts'])[-1]; p = np.array(r['pts']); z = []
    for x, y in p: i, j = int((m['lat1'] - y) / st), int((x - m['lon0']) / st); z.append(float(h[max(0, i - 2):i + 3, max(0, j - 2):j + 3].min()))     # the river runs in the lowest cell nearby
    z = np.minimum.accumulate(np.maximum(z, 0)); g = np.linspace(0, r['km'], 281); out[n] = {'km': round(r['km']), 'prof': [round(float(v)) for v in np.interp(g, k, z)], 'first': {c: v[0] for c, v in sorted(r['countries'].items(), key=lambda q: q[1][0])}}; print(n, out[n]['prof'][::28], out[n]['first'])
    if n == 'danube': out['cap'] = {c: {'at': q, 'km': round(float(k[np.hypot((p[:, 0] - q[0]) * .7, p[:, 1] - q[1]).argmin()]))} for c, q in CAP.items()}; print(out['cap'], [round(float(np.interp(v, k, p[:, i])), 3) for v in (2664,) for i in (0, 1)])
json.dump(out, open(R + '/geo.json', 'w'), separators=(',', ':')); O = {}
for n in {*out['danube']['first'], *out['rhine']['first']}:
    g = sr.GEO[[k for k in sr.K if un.NAME[k] == n][0]]; g = g.buffer(.004).buffer(-.004) if n == 'Ukraine' else g
    O[n] = [np.round(np.array(shapely.geometry.polygon.orient(q).exterior.coords), 3).tolist() for q in (shapely.simplify(p, .008) for p in getattr(g, 'geoms', [g]) if p.area > .01 and p.centroid.x > -6 and p.centroid.y > 35) if q.geom_type == 'Polygon']
json.dump(O, open(R + '/outlines.json', 'w'), separators=(',', ':')); print({n: sum(map(len, r)) for n, r in O.items()})
