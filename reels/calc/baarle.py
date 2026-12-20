"""Baarle-Nassau (NL) / Baarle-Hertog (BE): enclaves, border length, buildings and roads cut by the border.

Input: raw OpenStreetMap XML saved from api.openstreetmap.org (ODbL, (c) OpenStreetMap contributors):
  <osm>/rel_53137.osm   relation Baarle-Hertog  /full
  <osm>/rel_47798.osm   relation Baarle-Nassau  /full
  <osm>/tiles/*.osm     /api/0.6/map tiles covering 4.83..4.96 E, 51.395..51.46 N
Run:  python3 -I calc/baarle.py <osm dir>
Writes calc/baarle.json (numbers) and calc/baarle_work.json (geometry for stories/baarle/build_geo.py).
"""
import sys, os, glob, json, math, re
import xml.etree.ElementTree as ET
from shapely.geometry import LineString, Polygon, MultiPolygon, Point, mapping, shape
from shapely.ops import polygonize, unary_union, transform
from shapely.strtree import STRtree

OSM = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
LON0, LAT0 = 4.93, 51.44
KX, KY = 111320 * math.cos(math.radians(LAT0)), 111194.0
tom = lambda g: transform(lambda x, y, z=None: ((x - LON0) * KX, (y - LAT0) * KY), g)   # degrees -> metres
tod = lambda g: transform(lambda x, y, z=None: (x / KX + LON0, y / KY + LAT0), g)

def load(path, nodes, ways, rels, ntags):
    r = ET.parse(path).getroot()
    for n in r.findall('node'):
        nodes[n.get('id')] = (float(n.get('lon')), float(n.get('lat')))
        tg = {x.get('k'): x.get('v') for x in n.findall('tag')}
        if tg: ntags[n.get('id')] = tg
    for w in r.findall('way'):
        ways[w.get('id')] = ([nd.get('ref') for nd in w.findall('nd')], {x.get('k'): x.get('v') for x in w.findall('tag')})
    for rel in r.findall('relation'):
        rels[rel.get('id')] = ({x.get('k'): x.get('v') for x in rel.findall('tag')}, [(m.get('type'), m.get('ref'), m.get('role')) for m in rel.findall('member')])

nodes, ways, rels, ntags = {}, {}, {}, {}
for p in [OSM + '/rel_53137.osm', OSM + '/rel_47798.osm'] + sorted(glob.glob(OSM + '/tiles/*.osm')):
    load(p, nodes, ways, rels, ntags)
print('nodes', len(nodes), 'ways', len(ways), 'rels', len(rels))
coords = lambda wid: [nodes[n] for n in ways[wid][0] if n in nodes]

def rings(rid, role):
    lines = [LineString(coords(ref)) for typ, ref, ro in rels[rid][1] if typ == 'way' and ro == role and ref in ways]
    return list(polygonize(unary_union(lines)))

h_outer, h_inner = rings('53137', 'outer'), rings('53137', 'inner')
n_outer, n_inner = rings('47798', 'outer'), rings('47798', 'inner')
n_main = max(n_outer, key=lambda p: p.area)
nl_small = sorted([p for p in n_outer if p is not n_main], key=lambda p: -p.area)       # 7 counter-enclaves + N8
be_encl = sorted(n_inner, key=lambda p: -p.area)                                          # 22 Belgian enclaves
be_other = [p for p in h_outer if not any(p.representative_point().within(e) for e in be_encl)]  # parts attached to Belgium
ha = lambda p: tom(p).area / 1e4
assert len(be_encl) == 22 and len(nl_small) == 8, (len(be_encl), len(nl_small))

# names from OSM boundary=exclave relations (H1..H22, N1..N8) where mapped, matched by a member way
names = {}
for rid, (tg, mem) in rels.items():
    m = re.search(r'enclave ([HN]\d+)', tg.get('name', ''))
    if not m: continue
    ls = [LineString(coords(ref)) for typ, ref, ro in mem if typ == 'way' and ref in ways and len(coords(ref)) > 1]
    if ls: names[m.group(1)] = unary_union(ls)
def name_of(poly, prefix):
    best = None
    for k, g in names.items():
        if not k.startswith(prefix): continue
        inter = tom(g).intersection(tom(poly).boundary.buffer(1.0)).length
        frac = inter / tom(poly).length
        if frac > .6 and (best is None or frac > best[1]): best = (k, frac)
    return best[0] if best else None

encl = []
for p in be_encl:
    inside = [q for q in nl_small if q.representative_point().within(p)]
    encl.append({'id': name_of(p, 'H'), 'c': 'BE', 'ha': round(ha(p) - sum(ha(q) for q in inside), 4), 'gross_ha': round(ha(p), 4),
                 'holes': len(inside), 'poly': Polygon(p.exterior, [q.exterior for q in inside])})
for q in nl_small:
    host = next((e for e in encl if e['c'] == 'BE' and q.representative_point().within(Polygon(e['poly'].exterior))), None)
    encl.append({'id': name_of(q, 'N'), 'c': 'NL', 'ha': round(ha(q), 4), 'in': host['id'] if host else 'Belgium (Zondereigen)', 'counter': bool(host), 'poly': q})
for e in encl: print(e['c'], e['id'], e['ha'], e.get('holes', ''), e.get('in', ''), '%.4f,%.4f' % (e['poly'].centroid.x, e['poly'].centroid.y))

# territory: Belgium (Baarle-Hertog) vs the Netherlands, in metres
BE = unary_union([tom(e['poly']) for e in encl if e['c'] == 'BE'] + [tom(p) for p in be_other]).difference(unary_union([tom(q) for q in nl_small]))
NLs = unary_union([tom(q) for q in nl_small])
# the enclave border: outlines of the 22 Belgian enclaves (their holes are the 7 counter-enclaves) + N8
enc_lines = unary_union([tom(e['poly']).boundary for e in encl if e['c'] == 'BE'] + [tom(e['poly']).boundary for e in encl if e['c'] == 'NL' and not e['counter']])
all_border = unary_union([BE.boundary, NLs.boundary])
km_encl = enc_lines.length / 1000
h1 = max((e for e in encl if e['c'] == 'BE'), key=lambda e: e['ha'])
print('enclave border km %.2f' % km_encl, ' H1 perimeter incl holes km %.2f' % (tom(h1['poly']).length / 1000))

# buildings
blds = []
for wid, (nd, tg) in ways.items():
    if 'building' in tg and len(nd) >= 4 and nd[0] == nd[-1]:
        c = coords(wid)
        if len(c) >= 4:
            p = Polygon(c)
            if p.is_valid and p.area > 0: blds.append((wid, tg, tom(p)))
print('buildings', len(blds))
split, be_n, nl_n = [], 0, 0
for wid, tg, p in blds:
    a = p.area; b = p.intersection(BE).area if p.intersects(BE) else 0
    if b > .5 and a - b > .5 and min(b, a - b) / a > .01:
        split.append({'id': wid, 'm2': round(a, 1), 'be_m2': round(b, 1), 'be_share': round(b / a, 3), 'tags': {k: v for k, v in tg.items() if k in ('name', 'shop', 'amenity', 'building', 'addr:street', 'addr:housenumber', 'tourism')}})
    elif b > a / 2: be_n += 1
    else: nl_n += 1
big = [s for s in split if min(s['be_m2'], s['m2'] - s['be_m2']) >= 10]
print('split buildings', len(split), ' with >=10 m2 on each side', len(big), ' BE-only', be_n)
# pairs of separate footprints that touch across the border (a building drawn as two halves)
tree = STRtree([p for _, _, p in blds]); side = {}
for i, (wid, tg, p) in enumerate(blds):
    b = p.intersection(BE).area if p.intersects(BE) else 0
    side[i] = 'BE' if b > .99 * p.area else 'NL' if b < .01 * p.area else 'X'
pairs = set()
for i, (wid, tg, p) in enumerate(blds):
    if side[i] != 'BE': continue
    for j in tree.query(p.buffer(.3)):
        if side[j] == 'NL' and p.buffer(.3).intersection(blds[j][2].buffer(.3)).area > 1.0 and p.buffer(.3).intersection(blds[j][2].buffer(.3)).intersects(all_border.buffer(.5)):
            pairs.add((i, int(j)))
print('touching BE/NL footprint pairs', len(pairs))

# roads
ROAD = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'pedestrian', 'primary_link', 'secondary_link', 'tertiary_link', 'service', 'track', 'cycleway', 'footway', 'path'}
CAR = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'pedestrian', 'primary_link', 'secondary_link', 'tertiary_link'}
roads, cross_car, by_street = [], 0, {}
border_enc = unary_union([enc_lines, NLs.boundary])
for wid, (nd, tg) in ways.items():
    hw = tg.get('highway')
    if hw in ROAD and 'area' not in tg:
        c = coords(wid)
        if len(c) < 2: continue
        l = tom(LineString(c)); roads.append((wid, hw, tg.get('name'), l))
        if hw in CAR and l.intersects(border_enc):
            x = l.intersection(border_enc)
            n = len(x.geoms) if hasattr(x, 'geoms') else 1
            cross_car += n; by_street[tg.get('name')] = by_street.get(tg.get('name'), 0) + n
print('roads', len(roads), ' street/border crossings (car streets x enclave borders)', cross_car)
print(sorted(by_street.items(), key=lambda kv: -kv[1])[:12])

# places of interest
poi = {}
for nid, tg in ntags.items():
    if tg.get('name') == 'Zeeman' or (tg.get('addr:street') == 'Loveren' and tg.get('addr:housenumber') in ('2', '19')) or tg.get('place') in ('village', 'town', 'hamlet'):
        poi.setdefault(tg.get('name') or tg.get('addr:street') + ' ' + tg.get('addr:housenumber'), []).append({'at': nodes[nid], 'tags': tg})
for wid, (nd, tg) in ways.items():
    if tg.get('name') == 'Zeeman' or (tg.get('addr:street') == 'Loveren' and tg.get('addr:housenumber') in ('2', '19')):
        c = Polygon(coords(wid)).centroid
        poi.setdefault(tg.get('name') or tg.get('addr:street') + ' ' + tg.get('addr:housenumber'), []).append({'at': [c.x, c.y], 'way': wid, 'tags': tg})
for k, v in poi.items(): print(k, [(round(x['at'][0], 5), round(x['at'][1], 5), x.get('way'), x['tags'].get('addr:city') or x['tags'].get('place') or '') for x in v][:6])

stats = {
  'source': 'OpenStreetMap (ODbL), api.openstreetmap.org, relations 53137 (Baarle-Hertog) and 47798 (Baarle-Nassau)',
  'belgian_enclaves': 22, 'dutch_counter_enclaves': sum(1 for e in encl if e['c'] == 'NL' and e['counter']), 'dutch_enclave_in_belgium': 1,
  'enclaves': [{k: v for k, v in e.items() if k != 'poly'} | {'centre': [round(e['poly'].centroid.x, 5), round(e['poly'].centroid.y, 5)], 'perimeter_m': round(tom(e['poly']).exterior.length)} for e in encl],
  'belgian_enclaves_ha': round(sum(e['ha'] for e in encl if e['c'] == 'BE'), 2), 'dutch_pieces_ha': round(sum(e['ha'] for e in encl if e['c'] == 'NL'), 2),
  'enclave_border_km': round(km_encl, 2), 'h1_perimeter_km': round(tom(h1['poly']).length / 1000, 2),
  'buildings': len(blds), 'buildings_cut_by_border': len(split), 'buildings_cut_10m2_each_side': len(big), 'touching_cross_border_pairs': len(pairs),
  'street_border_crossings': cross_car, 'crossings_by_street': dict(sorted(((k or '(unnamed)', v) for k, v in by_street.items()), key=lambda kv: -kv[1])[:20]),
  'split_buildings': sorted(split, key=lambda s: -min(s['be_m2'], s['m2'] - s['be_m2'])),
}
json.dump(stats, open(HERE + '/baarle.json', 'w'), indent=1, ensure_ascii=False)
G = lambda g: mapping(tod(g))
work = {
  'encl': [{'id': e['id'], 'c': e['c'], 'ha': e['ha'], 'counter': e.get('counter', False), 'geo': mapping(e['poly'])} for e in encl],
  'be_other': [mapping(p) for p in be_other],
  'blds': [{'id': wid, 's': side[i], 'geo': G(p), 'name': tg.get('name'), 'shop': tg.get('shop')} for i, (wid, tg, p) in enumerate(blds)],
  'roads': [{'hw': hw, 'name': nm, 'geo': G(l)} for wid, hw, nm, l in roads],
  'poi': poi,
}
json.dump(work, open(HERE + '/baarle_work.json', 'w'))
print('ok')
