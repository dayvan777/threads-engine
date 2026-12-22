"""Smooth walking routes for the scene, from calc/drain_route.json -> stories/drain/routes.json"""
import json, os
import numpy as np
from scipy.ndimage import gaussian_filter1d
H = os.path.dirname(os.path.abspath(__file__)); R = json.load(open(H + '/../../calc/drain_route.json')); out = {'curve': R['stats']['curve']}
for k, n, s in (('long', 700, 14), ('direct', 420, 7)):
    p = np.array(R[k]['pts']); lo, la = np.radians(p[:, 0]), np.radians(p[:, 1]); v = np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], 1)
    v = gaussian_filter1d(v, s, axis=0, mode='nearest'); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(v, axis=0), axis=1))]; q = np.linspace(0, d[-1], n)
    w = np.stack([np.interp(q, d, v[:, i]) for i in range(3)], 1); w /= np.linalg.norm(w, axis=1)[:, None]
    out[k] = {'km': round(R[k]['km']), 'pts': [[round(float(np.degrees(np.arctan2(y, x))), 3), round(float(np.degrees(np.arcsin(z))), 3)] for x, y, z in w]}
p = np.array(R['direct']['pts']); q = np.linspace(0, p[-1, 3], 300); out['profile'] = [round(float(x)) for x in np.interp(q, p[:, 3], gaussian_filter1d(p[:, 2], 1))]
json.dump(out, open(H + '/routes.json', 'w'), separators=(',', ':')); print(os.path.getsize(H + '/routes.json'), min(out['profile']))
