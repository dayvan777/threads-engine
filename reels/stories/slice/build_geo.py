"""Line and country outlines for the 'slice' reel. Run: python3 -I stories/slice/build_geo.py <etopo.tif> -> geo.json (line, order, profile), outlines.json"""
import sys, os, json, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, R + '/../../calc'); import slice_refine as sr, un, shapely
POLE = (44.14, -151.13); m = sr.meet(*POLE, .002); order = sorted(m, key=lambda n: m[n][1]); x, y = sr.circle(*POLE, .25)
first = {n: m[n][1] * .002 / 360 for n in order}; print(len(order), [(n, round(first[n], 4)) for n in order])
out = {}
for n in order:
    g = sr.GEO[[k for k in sr.K if un.NAME[k] == n][0]]; line = shapely.LineString(np.c_[x, y][:]) if False else None; rs = []
    for p in getattr(g.buffer(.004).buffer(-.004) if n == 'Ukraine' else g, 'geoms', [g]):
        if p.area < (.02 if g.area > 2 else .0005): continue
        q = shapely.simplify(p, .02 if g.area > 2 else .004)
        if q.geom_type == 'Polygon' and len(q.exterior.coords) > 3: rs.append(np.round(np.array(shapely.geometry.polygon.orient(q).exterior.coords), 3).tolist())
    out[n] = rs
import rasterio
g = rasterio.open(sys.argv[1]).read(1); X, Y = sr.circle(*POLE, .3); prof = [int(max(0, g[min(10799, int((90 - b) * 60)), int((a + 180) * 60) % 21600])) for a, b in zip(X, Y)]
fine = sr.circle(*POLE, .02); seg = {}
for n in order:
    G_ = sr.GEO[[k for k in sr.K if un.NAME[k] == n][0]]; f = shapely.contains_xy(G_, *fine); d = np.flatnonzero(np.diff(np.r_[0, f.astype(int), 0])); seg[n] = [[round(a / len(f), 5), round(b / len(f), 5)] for a, b in d.reshape(-1, 2) if b - a > 2] or [[round(a / len(f), 5), round(b / len(f), 5)] for a, b in d.reshape(-1, 2)]
json.dump({'prof': prof, 'seg': seg, 'pole': POLE, 'order': order, 'first': first, 'km': {n: round(m[n][0]) for n in order}, 'pts': np.round(np.c_[x, y], 3).tolist()}, open(R + '/geo.json', 'w')); json.dump(out, open(R + '/outlines.json', 'w')); print({n: sum(map(len, r)) for n, r in out.items()})
