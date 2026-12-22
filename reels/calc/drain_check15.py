"""Second opinion on the shallow sills from the 15 arc-second tiles: Dover-Calais and Chukotka-Alaska."""
import sys, numpy as np, rasterio
from scipy import ndimage as ndi
D = sys.argv[1]; R = lambda n: rasterio.open(f'{D}/{n}.tif').read(1)
def solve(h, a, b):
    lo, hi = -500, 0
    while hi - lo > .5:
        m = (lo + hi) / 2; lab, _ = ndi.label(h >= m, np.ones((3, 3), int))
        if lab[a] == lab[b] and lab[a]: lo = m
        else: hi = m
    return lo
q = np.concatenate([R('N60W015')[2000:2700, 3200:], R('N60E000')[2000:2700, :700]], 1)       # 51.67..48.75 N, 1.67 W..2.9 E
p = lambda lo, la: (int((60 - la) * 240) - 2000, int((lo + 15) * 240) - 3200)
print('England - France', solve(q, p(-.5, 51.2), p(2.3, 50.0)))
q = np.concatenate([R('N75E165')[4 * 240:, 1200:], R('N75W180')[4 * 240:]], 1); p = lambda lo, la: (int((71 - la) * 240), int(((lo - 170) % 360) * 240))
print('Chukotka - Alaska', solve(q, p(-173, 66.2), p(-165.2, 65.2)))
