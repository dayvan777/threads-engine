"""Reel "sieve": at which of the eight gates does each of the 195 countries stop? Writes the gate (1..8, 9 = passed all) into stories/sieve/countries.json.
usage: python3 -I calc/sieve_gates.py <kmz_int_reshape.png>     the Köppen-Geiger raster of the PyPI package kgcpy 1.1.8 (100 arc seconds)
195 = 193 UN members + Vatican City + Palestine. Only a country's own states, provinces, departments and municipalities count, not its dependencies:
Hawaii, the Azores, the Canaries, Martinique, Réunion, Jan Mayen, Marion Island, Saba count; Montserrat, Tristan da Cunha, New Caledonia, Aruba do not.
Gates 3 and 4 are calculated from the climate map, the others are lists checked against the sources in stories/sieve/facts.md."""
import json, os, sys
import numpy as np
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, R + '/calc')
import common as C
from PIL import Image
from rasterio.features import rasterize
from rasterio.transform import from_origin
from shapely.geometry import mapping
Image.MAX_IMAGE_PIXELS = None
G, N = C.load(); K = sorted(set(C.UN) | {'VAT', 'PSX'}); assert len(K) == 195
a = np.array(Image.open(sys.argv[1])); H, W = a.shape
Z = rasterize([(mapping(G[k]), i + 1) for i, k in enumerate(K)], (H, W), transform=from_origin(-180, 90, 360 / W, 180 / H), dtype='uint8')
h = np.bincount(Z.ravel().astype(int) * 40 + np.minimum(a, 39).ravel(), minlength=196 * 40).reshape(-1, 40)[1:]
has = lambda *cls: {k for i, k in enumerate(K) if h[i, list(cls)].sum() > 0}
S = lambda s: set(s.split())
LANDLOCKED = S('AFG AND ARM AUT AZE BDI BFA BLR BOL BTN BWA CAF CHE CZE ETH HUN KAZ KGZ LAO LIE LSO LUX MDA MKD MLI MNG MWI NER NPL PRY RWA SDS SMR SRB SVK SWZ TCD TJK TKM UGA UZB VAT ZMB ZWE')
# a volcano active in the Holocene on own soil: Smithsonian Global Volcanism Program, countries table of 2026
VOLCANO = S('ARG ARM AUS AZE BOL CAN CHL CHN CMR COD COL COM CPV CRI DEU DJI DMA DZA ECU ERI ESP ETH FJI FRA GEO GNQ GRC GRD GTM HND IDN IND IRN ISL ITA JOR JPN KEN KNA KOR LCA MEX MMR MNG NIC NLD NOR NZL PAN PER PHL PNG PRK PRT RUS RWA SAU SDN SLB SLV SYR TON TUR TZA UGA USA VCT VNM VUT WSM YEM ZAF')
DESERT = has(7, 8) | {'CPV'}          # BWh, BWk; the low coasts of Sal and Boa Vista are smaller than the raster shows
RAINFOREST = has(1, 2)                # Af, Am
NO_REEF = S('CMR PER')                # of those that are still in: cold upwelling water, river mouths
ICE = S('CHN COL ECU IND KEN MEX USA PER')   # of those that are still in: a glacier left in 2026
TWO = S('COL MEX USA IDN')            # of those that are still in: coasts on two oceans
EQUATOR = S('COL ECU IDN KEN COD BRA UGA SOM GAB COG STP')   # the line crosses land
GATES = [('coast', lambda k: k not in LANDLOCKED), ('volcano', lambda k: k in VOLCANO), ('desert', lambda k: k in DESERT), ('rainforest', lambda k: k in RAINFOREST), ('reef', lambda k: k not in NO_REEF), ('glacier', lambda k: k in ICE), ('two oceans', lambda k: k in TWO), ('equator', lambda k: k in EQUATOR)]
p = R + '/stories/sieve/countries.json'; L = json.load(open(p)); assert sorted(c['a3'] for c in L) == K
stop = {k: next((i + 1 for i, (_, f) in enumerate(GATES) if not f(k)), 9) for k in K}; changed = [c['name'] for c in L if c['gate'] != stop[c['a3']]]
left = 195
for i, (name, _) in enumerate(GATES):
    out = [c['name'] for c in L if stop[c['a3']] == i + 1]; left -= len(out); print(f'{name:11s} out {len(out):3d}  left {left:3d}  {", ".join(out)}')
print('passed all:', [c['name'] for c in L if stop[c['a3']] == 9], ' changed against the file:', changed)
for c in L: c['gate'] = stop[c['a3']]
json.dump(L, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
