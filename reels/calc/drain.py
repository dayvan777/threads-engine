"""How far must the sea drop before you can walk from A to B?
ETOPO 2022 60 arc-second surface elevation (NOAA NCEI). Walkable at level L = every cell with elevation >= L,
8-connected, wrapping at 180 degrees. The answer for a pair is the highest L at which both ends lie in one connected piece.
Antarctica: the surface grid includes floating ice shelves, so they count as land.
Run:  python3 -I calc/drain.py <etopo.tif> [--no-bering]  -> calc/drain.json"""
import sys, json, os, time
import numpy as np, rasterio
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__))
z = rasterio.open(sys.argv[1]).read(1); H, W = z.shape
z = np.round(z).astype(np.int16)
P = {'London': (-0.13, 51.51), 'Paris': (2.35, 48.86), 'Dublin': (-6.3, 53.35), 'New York': (-73.9, 40.8), 'Chukotka': (-172, 66.3), 'Alaska': (-162, 65.5),
 'Morocco': (-6, 34), 'Iceland': (-19, 64.8), 'Faroe': (-7.0, 62.1), 'Greenland': (-42, 70), 'Baffin': (-70, 68), 'Labrador': (-65, 54), 'Australia': (134, -25), 'New Guinea': (142, -6), 'Bali': (115.1, -8.4), 'Lombok': (116.4, -8.6), 'Timor': (125.5, -9),
 'Tasmania': (146.6, -42), 'Japan': (138.5, 36.2), 'Hokkaido': (143, 43.3), 'Sakhalin': (143, 50), 'Taiwan': (121, 23.7), 'Philippines': (121, 16), 'Borneo': (114, 1), 'Sri Lanka': (80.7, 7), 'Madagascar': (47, -19), 'New Zealand': (170.5, -44), 'NZ North': (176, -39),
 'Cuba': (-79, 22), 'Hawaii': (-155.5, 19.7), 'Antarctica': (0, -80), 'Patagonia': (-70, -50), 'Svalbard': (16, 78.7), 'Fiji': (178, -17.8), 'Easter': (-109.35, -27.12), 'Azores': (-28.35, 38.47), 'Bermuda': (-64.78, 32.3), 'St Helena': (-5.7, -15.96), 'Tristan': (-12.28, -37.11), 'Mauritius': (57.55, -20.3), 'Kerguelen': (69.5, -49.4), 'Canary': (-16.6, 28.25), 'Cape Verde': (-23.6, 15.05), 'Galapagos': (-91.2, -0.4), 'Tahiti': (-149.45, -17.65), 'Diego Ramirez': (-68, -54.8), 'Bouvet': (3.4, -54.42), 'Socotra': (53.9, 12.5), 'Maldives': (73.5, 4.2), 'Guam': (144.75, 13.45), 'Samoa': (-172.4, -13.6), 'Marquesas': (-139.0, -9.75), 'South Georgia': (-36.8, -54.4), 'Jan Mayen': (-8.3, 71.03)}
ij = {}
for n, (lo, la) in P.items():
    i, j = int((90 - la) * 60), int((lo + 180) * 60) % W; w = 6
    s = z[i - w:i + w + 1, max(0, j - w):j + w + 1]; a, b = np.unravel_index(s.argmax(), s.shape); ij[n] = (i - w + a, max(0, j - w) + b)
names = list(P)
def comps(L, zz=None):
    lab, n = ndi.label((z if zz is None else zz) >= L, np.ones((3, 3), int))
    a, b = lab[:, 0], lab[:, -1]; par = {}
    def f(x):
        while par.get(x, x) != x: x = par[x]
        return x
    for d in (-1, 0, 1):
        q = np.roll(b, d); m = (a > 0) & (q > 0)
        for u, v in set(zip(a[m].tolist(), q[m].tolist())): par[f(u)] = f(v)
    top = lab[0][lab[0] > 0]
    return {k: f(int(lab[p])) for k, p in ij.items()}
cache = {}
def C(L):
    if L not in cache: cache[L] = comps(L)
    return cache[L]
def solve(a, b, C=C):
    lo, hi = -9000, 0   # connected at lo, not at hi
    if C(0)[a] == C(0)[b]: return 0
    while hi - lo > 1:
        m = (lo + hi) // 2; c = C(m)
        if c[a] == c[b]: lo = m
        else: hi = m
    return lo
if __name__ == '__main__':
    t = time.time(); out = {}
    for b in names[1:]:
        out[b] = solve('London', b); print(b, out[b], len(cache), round(time.time() - t), flush=True)
    # pairs that matter on their own
    for a, b in [('Chukotka', 'Alaska'), ('Morocco', 'Paris'), ('Greenland', 'Iceland'), ('Iceland', 'Faroe'), ('Greenland', 'Baffin'), ('Greenland', 'New York'), ('Bali', 'Lombok'), ('Timor', 'Australia'), ('New Guinea', 'Australia'), ('Antarctica', 'Patagonia'), ('Tasmania', 'Australia'), ('NZ North', 'New Zealand'), ('Antarctica', 'Australia')]:
        out[a + ' - ' + b] = solve(a, b); print(a, b, out[a + ' - ' + b], len(cache), round(time.time() - t), flush=True)
    # the direct way: no Bering Strait. A wall along 169W between 60N and 75N, and across the Pacific (180W..., everything west of it stays)
    json.dump(out, open(HERE + '/drain.json', 'w'), indent=1)
