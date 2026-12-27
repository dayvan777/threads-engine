"""The date line of the reel "yesterday", in three versions: before 1995, with Kiribati (1995) and with Samoa and Tokelau (2011).
There is no official line: this one simply runs between islands that keep different dates (their time zones), with straight stretches over open sea.
Run: python3 calc/dateline.py stories/yesterday -> line.json (points of the three versions, matched one to one, longitudes 0..360),
out/yesterday/side.f16 / sider.f16 (signed distance in degrees to each version, + = the side that is a day ahead; whole Pacific and close to Samoa), towns.bin (lights round the Pacific)"""
import sys, json, struct, os
import numpy as np
from matplotlib.path import Path
from scipy import ndimage as ndi
OUT = sys.argv[1]; BIG = 'out/' + os.path.basename(OUT.rstrip('/')); os.makedirs(BIG, exist_ok=True)
N0 = [(180, 84), (180, 75), (191.02, 68), (191.02, 64.2), (187.2, 63.75), (170.0, 53.0), (180, 48), (180, -1.3)]          # Bering Strait, between St Lawrence and Chukotka, west of Attu
A1 = [(180, -1.3), (180, -5), (181.6, -7.24)]; A2 = [(181.6, -7.24), (187.5, -15.5), (187.5, -16.6)]                       # as it was drawn until 1994
B1 = [(180, -1.3), (200.6, -1.3), (200.6, 1.6), (198.6, 3.4), (198.6, 5.6), (201, 8.0), (206, 8.0), (211.5, -6.5), (211.5, -13.0), (206.5, -13.0), (203.2, -8.2)]   # round the Line Islands; Jarvis, Palmyra, Penrhyn stay a day behind
B2 = [(203.2, -8.2), (190.5, -7.0), (181.6, -7.24), (187.5, -15.5), (187.5, -16.6)]
C2 = [(203.2, -8.2), (190.0, -7.6), (189.4, -9.9), (188.3, -10.7), (188.3, -11.6), (188.87, -13.2), (188.87, -14.6), (187.5, -16.6)]                              # Tokelau and Samoa a day ahead, Swains and Tutuila behind
S3 = [(187.5, -16.6), (187.5, -45), (180, -51.2), (180, -80)]
def rnd(p, r=.9, n=9):   # corners rounded with a radius of about r degrees; the ends stay
    p = [np.array(q, float) for q in p]; o = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        u, v = a - b, c - b; ru = min(r, np.linalg.norm(u) * .45); rv = min(r, np.linalg.norm(v) * .45); s, e = b + u / np.linalg.norm(u) * ru, b + v / np.linalg.norm(v) * rv
        for k in np.linspace(0, 1, n): o.append((1 - k) ** 2 * s + 2 * k * (1 - k) * b + k * k * e)
    return np.array(o + [p[-1]])
def even(p, n):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; q = np.linspace(0, d[-1], n); return np.stack([np.interp(q, d, p[:, 0]), np.interp(q, d, p[:, 1])], 1)
n0, n1, n2, n3 = 130, 170, 420, 110
north, south = even(rnd(N0, 1.6), n0), even(rnd(S3, 2.5), n3)
ver = [np.concatenate([north, even(rnd(p1), n1)[1:], even(rnd(p2, .7), n2)[1:], south[1:]]) for p1, p2 in ((A1, A2), (B1, B2), (B1, C2))]
json.dump({'n': len(ver[0]), 'v': [np.round(v, 4).tolist() for v in ver]}, open(f'{OUT}/line.json', 'w'))
def sdf(p, lo0, lo1, la0, la1, st):   # positive on the side that is a day ahead (west)
    n, m = round((la1 - la0) / st), round((lo1 - lo0) / st); X, Y = np.meshgrid(lo0 + (np.arange(m) + .5) * st, la1 - (np.arange(n) + .5) * st)
    poly = np.concatenate([[(180, 95), *p.tolist(), (180, -95)], [(20, -95), (20, 95)]]); ins = Path(poly).contains_points(np.stack([X.ravel(), Y.ravel()], 1)).reshape(n, m)
    return np.where(ins, ndi.distance_transform_edt(ins) - .5, .5 - ndi.distance_transform_edt(~ins)) * st, ins
isl = dict(Kiritimati=(202.5, 1.9, 0, 1, 1), Jarvis=(200, -.37, 0, 0, 0), Palmyra=(197.9, 5.88, 0, 0, 0), Teraina=(199.6, 4.69, 0, 1, 1), Baker=(183.5, .2, 0, 0, 0), Kanton=(188.3, -2.8, 0, 1, 1), Caroline=(209.8, -10, 0, 1, 1), Penrhyn=(202, -9, 0, 0, 0), Fakaofo=(188.75, -9.38, 0, 0, 1),
    Swains=(188.92, -11.06, 0, 0, 0), Apia=(188.23, -13.83, 0, 0, 1), Savaii=(187.2, -13.52, 0, 0, 1), PagoPago=(189.3, -14.28, 0, 0, 0), Wallis=(183.8, -13.3, 1, 1, 1), Niuatoputapu=(186.2, -15.95, 1, 1, 1), Tonga=(184.8, -21.1, 1, 1, 1), Niue=(190.1, -19, 0, 0, 0), Fiji=(181.5, -18, 1, 1, 1), Chatham=(183.5, -44, 1, 1, 1),
    Kermadec=(182.1, -29.2, 1, 1, 1), Funafuti=(179.2, -8.5, 1, 1, 1), Tarawa=(173, 1.4, 1, 1, 1), Attu=(172.9, 52.9, 0, 0, 0), Commander=(166.2, 55, 1, 1, 1), StLawrence=(189.4, 63.4, 0, 0, 0), Provideniya=(186.8, 64.4, 1, 1, 1), BigDiomede=(190.94, 65.78, 1, 1, 1), LittleDiomede=(191.07, 65.75, 0, 0, 0), Wrangel=(180.6, 71.2, 1, 1, 1), Honolulu=(202.1, 21.3, 0, 0, 0), Tokyo=(139.7, 35.7, 1, 1, 1))
bad = [(k, i) for i, p in enumerate(ver) for k, (x, y, *w) in isl.items() if Path(np.concatenate([[(180, 95), *p.tolist(), (180, -95)], [(20, -95), (20, 95)]])).contains_point((x, y)) != bool(w[i])]
print('islands on the wrong side:', bad)
for name, box in (('side', (100, 280, -90, 90, .125)), ('sider', (183, 194, -19, -8, .0125))):
    q = np.stack([np.clip(sdf(p, *box)[0], -30, 30) for p in ver] + [np.zeros((round((box[3] - box[2]) / box[4]), round((box[1] - box[0]) / box[4])))], 2).astype('<f2'); q.tofile(f'{BIG}/{name}.f16'); print(name, q.shape)
a = open(f'{OUT}/../midnights/towns.bin', 'rb').read(); T = np.frombuffer(a, '<f4').reshape(-1, 4); lon = np.where(T[:, 0] < 0, T[:, 0] + 360, T[:, 0]); keep = (lon > 96) & (lon < 290); T[keep].astype('<f4').tofile(f'{BIG}/towns.bin'); print('towns', keep.sum(), 'of', len(T))
