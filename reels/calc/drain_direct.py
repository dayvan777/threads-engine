"""London to New York straight over the Atlantic: the Bering way is closed by a wall down 169 W; and Gibraltar with Suez closed.
Run: python3 -I calc/drain_direct.py <etopo.tif>  -> calc/drain_direct.json"""
import sys, json, os
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import drain as D
def solver(lon):
    zz = D.z.copy(); j = int((lon + 180) * 60); zz[:, j - 1:j + 2] = -32000; cache = {}
    def C(L):
        if L not in cache: cache[L] = D.comps(L, zz)
        return cache[L]
    return lambda a, b: D.solve(a, b, C)
s = solver(-169)
r = {f'{a} - {b}': s(a, b) for a, b in [('London', 'Faroe'), ('Faroe', 'Iceland'), ('Iceland', 'Greenland'), ('Greenland', 'New York'), ('London', 'New York'), ('London', 'Iceland')]}
r['Gibraltar (Suez closed)'] = solver(32.5)('Morocco', 'Paris')
print(r); json.dump(r, open(HERE + '/drain_direct.json', 'w'), indent=1)
