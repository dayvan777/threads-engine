"""Reel "box": the Earth as a music box. A comb with 24 teeth (5 degrees of latitude each, 50 S to 70 N) reads the globe in 144 steps of 2.5 degrees.
A pin stands in every cell whose highest ground is over 3,000 m. Run: python3 -I calc/musicbox.py <etopo.tif 60"> <ids.npy from calc/ids.py>
The 60" relief is an average and cuts sharp summits down, so summits over 3,000 m that it misses are listed by hand with their official heights.
Writes stories/box/pins.json: pins in playing order (from 60 W westwards), the countries heard with each one."""
import sys, json, os, numpy as np, rasterio
R = os.path.dirname(os.path.abspath(__file__)) + '/..'
TH, NT, LAT0, DL, NS, DS, START = 3000, 24, -50, 5, 144, 2.5, 47   # START: the cell just east of 60 W... the first one under the comb
h = rasterio.open(sys.argv[1]).read(1); ids = np.load(sys.argv[2], mmap_mode='r'); names = [n for _, n in json.load(open(R + '/calc/ids.json'))]
C195 = json.load(open(R + '/stories/sieve/countries.json')); a2 = {c['name']: c['a2'] for c in C195} | {'United States of America': 'us', 'Dem. Rep. Congo': 'cd'}
# country, height of its highest point in metres, where it is. Only these 65 of 195 reach 3,000 m.
TOP = {'np': (8849, 27.99, 86.93), 'cn': (8849, 27.99, 86.93), 'pk': (8611, 35.88, 76.51), 'in': (8586, 27.70, 88.15), 'bt': (7570, 28.05, 90.46), 'tj': (7495, 38.94, 72.02), 'af': (7492, 36.43, 71.83), 'kg': (7439, 42.03, 80.13), 'kz': (7010, 42.21, 80.17), 'uz': (4643, 38.68, 68.18),
 'tm': (3139, 37.80, 66.55), 'ir': (5610, 35.96, 52.11), 'iq': (3611, 36.77, 44.92), 'tr': (5137, 39.70, 44.30), 'ge': (5193, 43.06, 43.12), 'am': (4090, 40.52, 44.20), 'az': (4466, 41.22, 47.86), 'ru': (5642, 43.35, 42.44), 'mn': (4374, 49.15, 87.82), 'mm': (5881, 28.33, 97.53), 'vn': (3143, 22.30, 103.78),
 'jp': (3776, 35.36, 138.73), 'id': (4884, -4.08, 137.16), 'my': (4095, 6.08, 116.56), 'ye': (3666, 15.28, 43.98), 'sa': (3002, 17.93, 43.27), 'om': (3009, 23.24, 57.26), 'lb': (3088, 34.30, 36.12),
 'tz': (5895, -3.07, 37.35), 'ke': (5199, -0.15, 37.31), 'ug': (5109, 0.39, 29.87), 'cd': (5109, 0.39, 29.87), 'rw': (4507, -1.51, 29.45), 'et': (4550, 13.24, 38.37), 'er': (3018, 14.75, 39.54), 'cm': (4040, 4.22, 9.17), 'gq': (3011, 3.58, 8.77), 'ma': (4167, 31.06, -7.92), 'za': (3450, -29.20, 29.36), 'ls': (3482, -29.47, 29.27),
 'td': (3445, 19.79, 18.55), 'sd': (3042, 12.95, 24.27), 'ss': (3187, 3.95, 32.91), 'mw': (3002, -15.95, 35.59),
 'fr': (4806, 45.83, 6.87), 'it': (4806, 45.83, 6.87), 'ch': (4634, 45.94, 7.87), 'at': (3798, 47.07, 12.69), 'es': (3715, 28.27, -16.64),
 'ar': (6961, -32.65, -70.01), 'cl': (6893, -27.11, -68.54), 'pe': (6768, -9.12, -77.60), 'bo': (6542, -18.11, -68.88), 'ec': (6263, -1.47, -78.82), 'co': (5775, 10.84, -73.69), 've': (4978, 8.54, -71.05), 'us': (6190, 63.07, -151.01), 'ca': (5959, 60.57, -140.41), 'mx': (5636, 19.03, -97.27),
 'gt': (4220, 15.04, -91.90), 'cr': (3821, 9.48, -83.49), 'pa': (3475, 8.81, -82.54), 'do': (3101, 19.02, -71.00), 'pg': (4509, -5.78, 145.03), 'nz': (3724, -43.60, 170.14)}
assert len(TOP) == 65 and all(k in a2.values() for k in TOP)
# summits over 3,000 m that the averaged relief shows lower
MORE = [('Pic Toussidé', 3315, 21.03, 16.47, 'td'), ('Etna', 3357, 37.75, 14.99, 'it'), ('Mount Aspiring', 3033, -44.38, 168.73, 'nz'), ('Piton des Neiges', 3070, -21.10, 55.48, 'fr'), ('Gora Pobeda', 3003, 65.18, 146.0, 'ru'), ('Redoubt', 3108, 60.49, -152.74, 'us'), ('Mount Ratz', 3090, 57.39, -132.30, 'ca'),
 ('Nat Ma Taung', 3070, 21.23, 93.90, 'mm'), ('Wutai', 3061, 39.08, 113.57, 'cn'), ('Shennong Ding', 3106, 31.44, 110.27, 'cn'), ('Ontake', 3067, 35.89, 137.48, 'jp'), ('Pik BAM', 3072, 56.92, 117.6, 'ru'), ('Binaiya', 3027, -3.17, 129.47, 'id'), ('Picacho del Diablo', 3096, 31.0, -115.38, 'mx')]
# what the highest points are called, and a few famous ones the relief already shows
PEAK = dict(np='Everest', cn='Everest', pk='K2', bt='Gangkhar Puensum', tj='Ismoil Somoni', af='Noshaq', kg='Jengish Chokusu', kz='Khan Tengri', uz='Khazret Sultan', tm='Ayrybaba', ir='Damavand', iq='Cheekha Dar', tr='Ararat', ge='Shkhara', am='Aragats', az='Bazardüzü', ru='Elbrus', mn='Khüiten Peak', mm='Hkakabo Razi', vn='Fansipan', jp='Fuji',
 id='Puncak Jaya', my='Kinabalu', ye='Jabal an-Nabi Shu’ayb', sa='Jabal Ferwa', om='Jebel Shams', lb='Qurnat as Sawda', tz='Kilimanjaro', ke='Mount Kenya', ug='Margherita Peak', cd='Margherita Peak', rw='Karisimbi', et='Ras Dashen', er='Emba Soira', cm='Mount Cameroon', gq='Pico Basilé', ma='Toubkal', za='Mafadi', ls='Thabana Ntlenyana', td='Emi Koussi', sd='Deriba', ss='Kinyeti',
 mw='Sapitwa', fr='Mont Blanc', it='Mont Blanc', ch='Monte Rosa', at='Grossglockner', es='Teide', ar='Aconcagua', cl='Ojos del Salado', pe='Huascarán', bo='Sajama', ec='Chimborazo', co='Pico Cristóbal Colón', ve='Pico Bolívar', us='Denali', ca='Mount Logan', mx='Pico de Orizaba', gt='Tajumulco', cr='Chirripó', pa='Volcán Barú', do='Pico Duarte', pg='Mount Wilhelm', nz='Aoraki / Mount Cook')
PEAK['in'] = 'Kangchenjunga'; assert set(PEAK) == set(TOP)
FAMOUS = [('Mauna Kea', 4207, 19.82, -155.47, 'us'), ('Mount Rainier', 4392, 46.85, -121.76, 'us'), ('Mount Whitney', 4421, 36.58, -118.29, 'us'), ('Klyuchevskaya Sopka', 4754, 56.06, 160.64, 'ru'), ('Yushan', 3952, 23.47, 120.96, None), ('Semeru', 3676, -8.11, 112.92, 'id'), ('Rinjani', 3726, -8.41, 116.46, 'id'), ('Kerinci', 3805, -1.70, 101.26, 'id'),
 ('Gunnbjørn Fjeld', 3694, 68.92, -29.90, None), ('Mulhacén', 3479, 37.05, -3.31, 'es'), ('Aneto', 3404, 42.63, 0.66, 'es'), ('Nanga Parbat', 8126, 35.24, 74.59, 'pk')]
cell = lambda la, lo: (int((la - LAT0) // DL), int((lo + 180) // DS)); G = {}
for k in range(NT):
    r0 = int(round((90 - (LAT0 + DL * (k + 1))) * 60)); H = h[r0:r0 + DL * 60]; I = np.asarray(ids[r0:r0 + DL * 60])
    for j in range(NS):
        c0 = int(j * DS * 60); a = H[:, c0:c0 + 150]; m = a.max()
        if m < TH: continue
        r, c = np.unravel_index(a.argmax(), a.shape); b = I[:, c0:c0 + 150]; who = []
        for i in np.unique(b[a >= TH]):
            if i: n = a2.get(names[i - 1]); who.append((float(a[b == i].max()), n or names[i - 1]))
        G[k, j] = dict(h=float(m), lat=90 - (r0 + r + .5) / 60, lon=-180 + (c0 + c + .5) / 60, who=[n for _, n in sorted(who, reverse=True)])
for k in [k for k, v in G.items() if k[0] == 23 and k[1] < 60 and k[1] > 50]: del G[k]   # Greenland's ice sheet is no mountain; Gunnbjørn Fjeld (68.9 N, 29.9 W) stays
for n, H_, la, lo, cc in MORE + FAMOUS + [(PEAK[k], *v, k) for k, v in TOP.items()]:
    q = G.setdefault(cell(la, lo), dict(h=0, lat=la, lon=lo, who=[])); 
    if H_ > q['h']: q.update(h=H_, lat=la, lon=lo)
    if H_ >= q.get('nh', 0): q['name'], q['nh'] = n, H_
    if cc and cc not in q['who']: q['who'].insert(0, cc)
P, seen = [], []
for i in range(NS):
    j = (START - i) % NS
    for k in range(NT):
        if (k, j) in G:
            g = G[k, j]; new = [c for c in g['who'] if c in TOP and c not in seen]; seen += new; P.append(dict(i=i, k=k, j=j, h=round(g['h']), lat=round(g['lat'], 2), lon=round(g['lon'], 2), who=[c for c in g['who'] if c in TOP], new=new, **({'name': g['name']} if 'name' in g else {})))
other = sorted({w for g in G.values() for w in g['who'] if w not in TOP})
print(len(P), 'pins;', len(seen), 'countries heard; not found:', [k for k in TOP if k not in seen], '; over 3,000 m outside the list:', other)
json.dump(dict(pins=P, heard=seen, top={k: v[0] for k, v in TOP.items()}), open(R + '/stories/box/pins.json', 'w'), separators=(',', ':'))
for i in range(NS):
    q = [p for p in P if p['i'] == i]
    if q: print(i, f'{-180 + DS * ((START - i) % NS):.1f}', ' '.join(f"{p['k']}:{p['h']}" for p in q), '|', ' '.join(c for p in q for c in p['new']))
