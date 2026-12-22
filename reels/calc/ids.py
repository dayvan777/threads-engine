"""Country-id raster on the ETOPO 60" grid from Natural Earth 1:10m (world-atlas). Run: python3 -I calc/ids.py <out.npy>
ids: 1..n = index+1 into calc/ids.json (name, un flag); 0 = sea."""
import sys, json, os, numpy as np
from rasterio.features import rasterize
from rasterio.transform import from_origin
R = os.path.dirname(os.path.abspath(__file__)) + '/..'
t = json.load(open(R + '/node_modules/world-atlas/countries-10m.json')); (sx, sy), (tx, ty) = t['transform']['scale'], t['transform']['translate']
arcs = [np.cumsum(np.array(a, float), 0) * [sx, sy] + [tx, ty] for a in t['arcs']]
def ring(ids):
    out = []
    for i in ids: a = arcs[i] if i >= 0 else arcs[~i][::-1]; out += a.tolist()[1 if out else 0:]
    return out
def cut(p):
    """A polygon that crosses the 180th meridian (Fiji) would otherwise smear over its whole latitude band."""
    a = np.array(p[0]); 
    if len(a) < 4 or np.abs(np.diff(a[:, 0])).max() < 180: return [p]
    from shapely.geometry import Polygon, box
    from shapely.affinity import translate
    un = lambda r: [(x + 360 if x < 0 else x, y) for x, y in r]
    g = Polygon(un(p[0]), [un(q) for q in p[1:] if len(q) > 3]).buffer(0); out = []
    for h in (g.intersection(box(0, -90, 180, 90)), translate(g.intersection(box(180, -90, 360, 90)), -360)):
        for q in getattr(h, 'geoms', [h]):
            if q.geom_type == 'Polygon' and not q.is_empty: out.append([list(q.exterior.coords)] + [list(i.coords) for i in q.interiors])
    return out
def geoms():
    """Natural Earth draws de facto control; these reels count UN members, so Crimea goes back to Ukraine."""
    L = [list(g) for g in raw()]; ru = next(g for g in L if g[1] == 'Russia'); ua = next(g for g in L if g[1] == 'Ukraine')
    crimea = [p for p in ru[2] if all(32.3 < x < 36.7 and 44.2 < y < 46.3 for x, y in p[0])]; assert crimea; ru[2] = [p for p in ru[2] if p not in crimea]; ua[2] = ua[2] + crimea
    return L
def raw():
    for o in t['objects']['countries']['geometries']:
        if not o.get('arcs'): continue
        ps = o['arcs'] if o['type'] == 'MultiPolygon' else [o['arcs']]
        yield o.get('id'), o['properties']['name'], [c for p in ps for c in cut([ring(r) for r in p])]
if __name__ == '__main__':
    G = list(geoms()); names = [(i, n) for i, n, _ in G]
    a = rasterize([({'type': 'Polygon', 'coordinates': p}, k + 1) for k, (_, _, ps) in enumerate(G) for p in ps], (10800, 21600), transform=from_origin(-180, 90, 1 / 60, 1 / 60), dtype='uint8' if len(G) < 255 else 'uint16')
    np.save(sys.argv[1], a.astype('uint16')); json.dump(names, open(R + '/calc/ids.json', 'w'), ensure_ascii=False); print(len(G)); print([n for n in names])
