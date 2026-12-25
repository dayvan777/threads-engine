"""How many people enter 2027 at each of the world's midnights.
Time zone polygons: timezone-boundary-builder via the PyPI package timezonefinder; clock rules: IANA tzdata; people: GPW v4 2020 on a
0.05 deg grid (calc/hundred.py), each country rescaled to its UN WPP 2024 figure where calc/wpp.json has one.
Run: python3 calc/midnights.py <dir where timezonefinder and tzdata are installed>  ->  calc/midnights.json, calc/midnights_ids.npy (offset index on the 0.05 deg grid)"""
import sys, os, json, datetime as dt
sys.path.insert(0, sys.argv[1])
import numpy as np
from rasterio.features import rasterize
from rasterio.transform import from_origin
os.environ['PYTHONTZPATH'] = ''
import zoneinfo; zoneinfo.reset_tzpath([])   # only the tzdata package, never an older system copy
from timezonefinder import TimezoneFinder
R = os.path.dirname(os.path.abspath(__file__)); UTC = dt.timezone.utc
tf = TimezoneFinder(); NY = dt.datetime(2027, 1, 1)
def offset(name):   # minutes east of Greenwich in force at that place's own midnight
    return int(NY.replace(tzinfo=zoneinfo.ZoneInfo(name)).utcoffset().total_seconds() // 60)
off = {n: offset(n) for n in tf.timezone_names}
off['Asia/Urumqi'] = 480   # Xinjiang keeps Beijing time officially; +6 is only a local habit
OFFS = sorted({o for n, o in off.items() if not n.startswith('Etc/')} | {-720}, reverse=True); idx = {o: i + 1 for i, o in enumerate(OFFS)}
if __name__ == '__main__':
    import warnings; warnings.filterwarnings('ignore'); d = .05; T = from_origin(-180, 90, d, d); shapes = []
    for n in tf.timezone_names:
        if n.startswith('Etc/'): continue
        for poly in tf.get_geometry(tz_name=n, coords_as_pairs=True): shapes.append((({'type': 'Polygon', 'coordinates': [r for r in poly if len(r) > 3]}), idx[off[n]]))
    Z = rasterize(shapes, (3600, 7200), transform=T, dtype='uint8'); Z1 = rasterize(shapes, (3600, 7200), transform=T, dtype='uint8', all_touched=True); Z = np.where(Z == 0, Z1, Z)
    np.save(R + '/midnights_ids.npy', Z)
    P = np.load(R + '/hundred_fine.npy').astype('float64'); lost = P[Z == 0].sum(); print('people', P.sum() / 1e9, 'outside any zone', lost / 1e6, 'M')
    C = None; W = {}
    if os.path.exists(R + '/wpp.json'):
        import ids; W = json.load(open(R + '/wpp.json')); G = ids.geoms(); C = rasterize([({'type': 'Polygon', 'coordinates': [r for r in p if len(r) > 3]}, k + 1) for k, (_, _, ps) in enumerate(G) for p in ps if len(p[0]) > 3], (3600, 7200), transform=T, dtype='uint8', all_touched=True)
        nm = [g[1] for g in G]; C[C == nm.index('Somaliland') + 1] = nm.index('Somalia') + 1   # the UN counts them together
        for k, (_, n, _) in enumerate(G):
            if n in W: m = C == k + 1; s = P[m].sum(); P[m] *= W[n] * 1e6 / s; abs(W[n] * 1e6 / s - 1) > .22 and print(f'{n:22s} {s / 1e6:8.1f} -> {W[n]:8.1f}  x{W[n] * 1e6 / s:.3f}')
        print('people now', P.sum() / 1e9)
    np.save(R + '/midnights_pop.npy', P.astype('float32')); N = np.bincount(Z.ravel(), P.ravel(), len(OFFS) + 1); tot = N[1:].sum(); c = 0; rows = []
    for i, o in enumerate(OFFS):
        c += N[i + 1]; u = NY - dt.timedelta(minutes=o); ny = u.replace(tzinfo=UTC).astimezone(zoneinfo.ZoneInfo('America/New_York')); names = [n for n in off if off[n] == o and not n.startswith('Etc/')]
        rows.append({'n': i + 1, 'off': o, 'utc': u.strftime('%d %H:%M'), 'people': round(N[i + 1]), 'cum': round(c), 'share': c / tot, 'zones': names}); print(f"{i + 1:2d} {o / 60:+6.2f} {u:%d %H:%M} UTC  NY {ny:%d %H:%M}  {N[i + 1] / 1e6:9.3f} M   {100 * c / tot:5.1f} %  {', '.join(x.split('/')[-1] for x in names)[:110]}")
    json.dump({'iana': __import__('tzdata').IANA_VERSION, 'total': tot, 'rows': rows}, open(R + '/midnights.json', 'w'), indent=0)
