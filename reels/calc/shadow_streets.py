#!/usr/bin/env python3
"""Reel "shadow": the streets of Tripoli (OpenStreetMap) -> stories/shadow/streets.bin, float32 rows [lon0, lat0, lon1, lat1, class], class 3 = main roads, 2 = middle, 1 = small streets.
  python3 -I calc/shadow_streets.py <dir with .osm files of the map API>"""
import sys, os, glob, numpy as np, xml.etree.ElementTree as ET
K = dict(motorway=3, trunk=3, primary=3, motorway_link=2, trunk_link=2, primary_link=2, secondary=2, tertiary=2, secondary_link=2, residential=1, unclassified=1, living_street=1, tertiary_link=1); seen, out = set(), []
for f in sorted(glob.glob(sys.argv[1] + '/*.osm')):
    N, W = {}, []
    for _, e in ET.iterparse(f):
        if e.tag == 'node': N[e.get('id')] = (float(e.get('lon')), float(e.get('lat'))); e.clear()
        elif e.tag == 'way':
            h = next((t.get('v') for t in e.findall('tag') if t.get('k') == 'highway'), None)
            if h in K and e.get('id') not in seen: seen.add(e.get('id')); W.append((K[h], [n.get('ref') for n in e.findall('nd')]))
            e.clear()
    for c, r in W:
        p = [N[i] for i in r if i in N]
        out += [(*a, *b, c) for a, b in zip(p[:-1], p[1:])]
A = np.array(out, '<f4'); R = os.path.dirname(os.path.abspath(__file__)) + '/..'; A.tofile(R + '/stories/shadow/streets.bin'); km = np.hypot((A[:, 2] - A[:, 0]) * 93.4, (A[:, 3] - A[:, 1]) * 110.9)
print(len(seen), 'streets,', len(A), 'pieces, %.0f km;' % km.sum(), 'by class', [int((A[:, 4] == c).sum()) for c in (1, 2, 3)], 'box', A[:, 0].min(), A[:, 1].min(), A[:, 2].max(), A[:, 3].max(), os.path.getsize(R + '/stories/shadow/streets.bin') // 1024, 'KB')
