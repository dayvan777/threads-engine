#!/usr/bin/env python3
"""Reel "shadow": the total eclipse of 2 August 2027, worked out from the JPL ephemeris DE421 (skyfield), nothing taken from a map.
  python3 -I calc/eclipse.py <dir with skyfield, skyfield_data> <story dir> path     centre line and cities -> eclipse.json
  ... axis     the cone every 10 s for the shader, both edges of the strip, first landfalls -> axis.json
  ... sky <stars.6.json of d3-celestial>     the sky over Luxor in the middle of the darkness -> sky.json
  ... next <dir of the package de405>     every total eclipse up to 2114 with its longest darkness -> next.json
  ... strip <out dir>     for the shader, 4' grid over lon -14..56, lat 7..42: how far from the middle of the path (-1 and 1 = its edges), when the shadow passes, how long it is dark -> strip.bin (half floats)
The cone: from the Sun (radius 696,000 km) over the edge of the Moon (0.272281 Earth radii, the figure NASA uses for totality) to the ground (WGS84).
Every point of the ground is treated on its own: distance m from the axis of the cone against the radius of the cone there; dark while m < radius."""
import sys, os, json, numpy as np
LIB, STORY, MODE = sys.argv[1:4]; sys.path.insert(0, LIB)
from skyfield.api import load, load_file; from skyfield.framelib import itrs; from skyfield_data import get_skyfield_data_path
import skyfield
A, F = 6378.137, 1 / 298.257223563; E2 = F * (2 - F); RS, KU, KP = 696000., .2722810 * A, .2725076 * A
ts = load.timescale(builtin=True); eph = load_file(os.path.join(get_skyfield_data_path(), 'de421.bsp')); earth, sun, moon = eph['earth'], eph['sun'], eph['moon']
def ut(sec): return ts.utc(2027, 8, 2, 0, 0, np.asarray(sec, 'f8'))
def cone(sec):   # for seconds after 0 h UTC: unit vector of the axis (away from the Sun), Moon (km, Earth-fixed), tangents and lengths of the two cones
    t = ut(sec); s = earth.at(t).observe(sun).apparent().frame_xyz(itrs).km; m = earth.at(t).observe(moon).apparent().frame_xyz(itrs).km; d = m - s; D = np.sqrt((d ** 2).sum(0)); d = d / D
    s2, s1 = (RS - KU) / D, (RS + KP) / D; t2, t1 = s2 / np.sqrt(1 - s2 ** 2), s1 / np.sqrt(1 - s1 ** 2); return d, m, t2, KU / s2, t1, KP / s1, s
def ecef(lon, lat, h=0.):
    la, lo = np.radians(lat), np.radians(lon); n = A / np.sqrt(1 - E2 * np.sin(la) ** 2); return np.stack([(n + h) * np.cos(la) * np.cos(lo), (n + h) * np.cos(la) * np.sin(lo), (n * (1 - E2) + h) * np.sin(la)])
def geod(p):
    x, y, z = p; r = np.hypot(x, y); la = np.arctan2(z, r * (1 - E2))
    for _ in range(6): n = A / np.sqrt(1 - E2 * np.sin(la) ** 2); la = np.arctan2(z + E2 * n * np.sin(la), r)
    return np.degrees(np.arctan2(y, x)), np.degrees(la)
def hit(d, m):   # where the axis first meets the ellipsoid
    k = np.array([1, 1, 1 / (1 - F)])[:, None]; a, b = d * k, m * k; q = (a * b).sum(0); c = (b * b).sum(0) - A * A; aa = (a * a).sum(0); D = q * q - aa * c; u = np.where(D >= 0, (-q - np.sqrt(np.maximum(D, 0))) / aa, np.nan); return m + d * u, u
def state(P, C):   # m, umbra radius, penumbra radius at the ground points P (3, n) for one moment or point by point
    d, m, t2, c2, t1, c1, s = C; v = P - m; u = (v * d).sum(0); r = np.sqrt(np.maximum(((v - u * d) ** 2).sum(0), 0)); return r, (c2 - u) * t2, (c1 + u) * t1
if MODE == 'path':
    T = np.arange(8 * 3600, 12 * 3600 + 1, 2.); C = cone(T); Q, u = hit(C[0], C[1]); ok = np.isfinite(u); T0, T1 = T[ok][0], T[ok][-1]; lon, lat = geod(Q[:, ok]); ru = ((C[3] - u) * C[2])[ok]; To = T[ok]
    hms = lambda s: '%02d:%02d:%02d' % (s // 3600, s % 3600 // 60, s % 60); print('delta T', round(float(ut([36000]).delta_t[0]), 1), 's; centre line on the ground', hms(T0), 'to', hms(T1), 'UTC')
    # length of the darkness on the centre line: how long the cone needs to pass over a fixed point
    def dark(lon, lat, near, h=0., half=480):
        tt = np.arange(near - half, near + half + .1, 1.); P = ecef(lon, lat, h)[:, None] * np.ones((1, len(tt))); r, a, b = state(P, cone(tt)); g = a - r; i = np.where(g > 0)[0]
        if not len(i): k = int(np.argmin(r)); mag = float(((b - r) / (b - a))[k]); return None, None, tt[k], mag
        f = lambda j: tt[j] + g[j] / (g[j] - g[j + 1]); return f(i[0] - 1), f(i[-1]), tt[int(np.argmin(r))], float((a / 1)[i[0]])
    W = []
    for k in range(0, len(To), 30): a, b, c, _ = dark(lon[k], lat[k], To[k]); W.append((To[k], b - a))
    W = np.array(W); k = W[:, 1].argmax(); i = int(np.where(To == W[k, 0])[0][0]); print('longest on the centre line: %d min %.1f s at %.2f N %.2f E, %s UTC' % (W[k, 1] // 60, W[k, 1] % 60, lat[i], lon[i], hms(To[i])))
    v = np.hypot(np.diff(lon) * np.cos(np.radians(lat[:-1])), np.diff(lat)) * 111.2 / 2 * 3600; print('speed over the ground, km/h: slowest %.0f at %s' % (v.min(), hms(To[v.argmin()])), '| Gibraltar %.0f | Luxor %.0f | Mecca %.0f' % tuple(v[np.abs(lon[:-1] - x).argmin()] for x in (-5.4, 32.6, 39.8)))
    Z = dict(Spain=2, Gibraltar=2, Morocco=0, Algeria=1, Tunisia=1, Libya=2, Egypt=3, Sudan=2, SaudiArabia=3, Yemen=3, Somalia=3, Italy=2, Malta=2)
    CT = [('Cádiz', 'Spain', -6.288, 36.530), ('Málaga', 'Spain', -4.420, 36.721), ('Marbella', 'Spain', -4.886, 36.510), ('Gibraltar', 'Gibraltar', -5.353, 36.140), ('Tarifa', 'Spain', -5.604, 36.013), ('Ceuta', 'Spain', -5.316, 35.889), ('Melilla', 'Spain', -2.938, 35.292), ('Seville', 'Spain', -5.984, 37.389), ('Granada', 'Spain', -3.599, 37.177), ('Tangier', 'Morocco', -5.834, 35.760), ('Tétouan', 'Morocco', -5.368, 35.578), ('Al Hoceima', 'Morocco', -3.937, 35.250), ('Nador', 'Morocco', -2.933, 35.168), ('Oujda', 'Morocco', -1.908, 34.681), ('Oran', 'Algeria', -.633, 35.697), ('Tlemcen', 'Algeria', -1.315, 34.878), ('Batna', 'Algeria', 6.174, 35.555), ('Biskra', 'Algeria', 5.728, 34.850), ('Algiers', 'Algeria', 3.059, 36.754), ('Sfax', 'Tunisia', 10.760, 34.740), ('Gabès', 'Tunisia', 10.098, 33.881), ('Djerba', 'Tunisia', 10.857, 33.876), ('Tunis', 'Tunisia', 10.166, 36.819), ('Sousse', 'Tunisia', 10.637, 35.825), ('Tripoli', 'Libya', 13.180, 32.885), ('Benghazi', 'Libya', 20.069, 32.117), ('Lampedusa', 'Italy', 12.600, 35.500), ('Asyut', 'Egypt', 31.184, 27.181), ('Sohag', 'Egypt', 31.695, 26.557), ('Qena', 'Egypt', 32.716, 26.164), ('Luxor', 'Egypt', 32.640, 25.687), ('Aswan', 'Egypt', 32.899, 24.089), ('Hurghada', 'Egypt', 33.812, 27.257), ('Marsa Alam', 'Egypt', 34.895, 25.067), ('Cairo', 'Egypt', 31.236, 30.044), ('Giza pyramids', 'Egypt', 31.134, 29.979), ('Siwa', 'Egypt', 25.519, 29.203), ('Medina', 'SaudiArabia', 39.614, 24.468), ('Jeddah', 'SaudiArabia', 39.186, 21.543), ('Mecca', 'SaudiArabia', 39.826, 21.423), ('Taif', 'SaudiArabia', 40.415, 21.270), ('Abha', 'SaudiArabia', 42.505, 18.217), ('Sanaa', 'Yemen', 44.207, 15.354), ('Taiz', 'Yemen', 44.021, 13.579), ('Aden', 'Yemen', 45.037, 12.785), ('Mukalla', 'Yemen', 49.124, 14.542), ('Bosaso', 'Somalia', 49.182, 11.284), ('Alula', 'Somalia', 50.750, 11.966)]
    out = []
    for n, c, lo, la in CT:
        near = To[np.hypot((lon - lo) * np.cos(np.radians(la)), lat - la).argmin()]; a, b, mid, x = dark(lo, la, near, half=900); z = Z[c]
        if a is None: print(f'{n:14s} {c:11s} partial, magnitude {x:.4f}, middle {hms(mid + z * 3600)} local'); out.append(dict(n=n, c=c, lon=lo, lat=la, mag=round(x, 4), mid=mid)); continue
        print(f'{n:14s} {c:11s} dark {int((b - a) // 60)} min {(b - a) % 60:4.1f} s   from {hms(a + z * 3600)} local ({hms(a)} UTC)'); out.append(dict(n=n, c=c, lon=lo, lat=la, a=round(a, 1), b=round(b, 1), z=z))
    json.dump(dict(line=[[int(t), round(x, 4), round(y, 4), round(r, 1)] for t, x, y, r in zip(To[::15], lon[::15], lat[::15], ru[::15])], dark=[[int(a), round(b, 1)] for a, b in W], cities=out), open(f'{STORY}/eclipse.json', 'w'), separators=(',', ':'), ensure_ascii=False)

if MODE == 'axis':
    T = np.arange(8.43 * 3600, 11.6 * 3600, 10.); C = cone(T); Q, u = hit(C[0], C[1]); lon, lat = geod(Q); d, m, t2, c2, t1, c1, _ = C
    la, lo = np.radians(lat), np.radians(lon); up = np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)]); alt = np.degrees(np.arcsin(-(d * up).sum(0)))
    sp = np.hypot(np.gradient(np.unwrap(lo)) * np.cos(la) * (A / np.sqrt(1 - E2 * np.sin(la) ** 2)), np.gradient(la) * A * (1 - E2) / (1 - E2 * np.sin(la) ** 2) ** 1.5) / 10 * 3600
    # engine axes: x, z, -y of the Earth-fixed frame
    ax = [[int(T[i]), round(lon[i], 5), round(lat[i], 5), round(d[0, i], 7), round(d[2, i], 7), round(-d[1, i], 7), round((c2[i] - u[i]) * t2[i], 3), round(t2[i], 7), round((c1[i] + u[i]) * t1[i], 2), round(t1[i], 7), round(alt[i], 2), round(sp[i])] for i in range(len(T))]
    # edges of the strip: from each point of the centre line go left and right until no moment of darkness is left
    ii = np.where((lon > -15) & (lon < 57))[0][::4]; tt = np.arange(-600, 601, 4.); E = [[], []]
    for i in ii:
        CC = cone(T[i] + tt); az = np.arctan2((lon[i + 1] - lon[i - 1]) * np.cos(la[i]), lat[i + 1] - lat[i - 1])
        for k, side in enumerate((-1, 1)):
            a, b = 60., 220.
            for _ in range(14):
                r = (a + b) / 2; q = az + side * np.pi / 2; x, y = lon[i] + r * np.sin(q) / (111.32 * np.cos(la[i])), lat[i] + r * np.cos(q) / 110.9; R, U, _p = state(ecef(x, y)[:, None] * np.ones((1, len(tt))), CC); a, b = (r, b) if (U - R).max() > 0 else (a, r)
            E[k].append([round(x, 4), round(y, 4)])
    # who is touched first, in Morocco and in Spain: points of both coasts
    P = dict(Larache=(-6.156, 35.193), Asilah=(-6.034, 35.465), CapSpartel=(-5.920, 35.790), Tangier=(-5.834, 35.760), Chipiona=(-6.441, 36.737), Cadiz=(-6.300, 36.530), Trafalgar=(-6.035, 36.183), Tarifa=(-5.604, 36.013)); tt = np.arange(8.6 * 3600, 8.85 * 3600, .5); CC = cone(tt)
    for n, (x, y) in P.items(): R, U, _p = state(ecef(x, y)[:, None] * np.ones((1, len(tt))), CC); k = np.where(U > R)[0]; print(n, '%02d:%02d:%04.1f UTC' % (tt[k[0]] // 3600, tt[k[0]] % 3600 // 60, tt[k[0]] % 60) if len(k) else 'stays out')
    i = np.abs(lon - 32.64).argmin(); print('ground at Luxor %.0f km/h' % (7.2921159e-5 * A * np.cos(la[i]) * 3600), 'shadow over ground %.0f' % sp[i])
    # the same line in a frame that does not turn: velocity of the shadow itself at Luxor
    e_ = np.array([-np.sin(lo[i]), np.cos(lo[i]), 0]); n_ = np.array([-np.sin(la[i]) * np.cos(lo[i]), -np.sin(la[i]) * np.sin(lo[i]), np.cos(la[i])]); v = (Q[:, i + 1] - Q[:, i - 1]) / 20; ve, vn = v @ e_, v @ n_; print('shadow over ground: east %.0f, north %.0f km/h; not turning with the Earth: %.0f km/h' % (ve * 3600, vn * 3600, np.hypot(ve + 7.2921159e-5 * A * np.cos(la[i]), vn) * 3600))
    print('Sun over the horizon: Gibraltar %.0f, Luxor %.0f, Bosaso %.0f deg' % tuple(alt[np.abs(lon - x).argmin()] for x in (-5.4, 32.6, 49.2))); print('umbra radius at right angles: Gibraltar %.1f, Luxor %.1f km' % tuple(((c2 - u) * t2)[np.abs(lon - x).argmin()] for x in (-5.4, 32.6)))
    json.dump(dict(ax=ax, north=E[0], south=E[1]), open(f'{STORY}/axis.json', 'w'), separators=(',', ':'))
if MODE == 'sky':
    from skyfield.api import wgs84, Star
    t = ts.utc(2027, 8, 2, 10, 5, 18); o = earth + wgs84.latlon(25.719, 32.657); out = dict(planets=[], stars=[])   # the Great Hypostyle Hall of Karnak
    for n, b in (('Sun', 'sun'), ('Moon', 'moon'), ('Mercury', 'mercury'), ('Venus', 'venus'), ('Mars', 'mars'), ('Jupiter', 'jupiter barycenter'), ('Saturn', 'saturn barycenter')):
        q = o.at(t).observe(eph[b]).apparent(); al, az, dist = q.altaz(); el = q.separation_from(o.at(t).observe(sun).apparent()).degrees; print('%-8s altitude %5.1f  azimuth %5.1f  %5.1f deg from the Sun' % (n, al.degrees, az.degrees, el)); out['planets'].append([n, round(al.degrees, 3), round(az.degrees, 3)])
    J = json.load(open(sys.argv[4]))['features']; S_ = [(f['geometry']['coordinates'], f['properties']['mag']) for f in J if f['properties']['mag'] < 4.6]; st = Star(ra_hours=np.array([(c[0] % 360) / 15 for c, _ in S_]), dec_degrees=np.array([c[1] for c, _ in S_])); al, az, _ = o.at(t).observe(st).apparent().altaz(); k = al.degrees > 0
    out['stars'] = [[round(a, 2), round(z, 2), round(m[1], 2)] for a, z, m, ok in zip(al.degrees, az.degrees, S_, k) if ok]; print(len(out['stars']), 'stars brighter than 4.6 over the horizon'); json.dump(out, open(f'{STORY}/sky.json', 'w'), separators=(',', ':'))
if MODE == 'next':   # every total eclipse up to 2114: DE405, axis and cone as above, the Earth turned by sidereal time (which year the clock shows does not matter for a length)
    from jplephem import Ephemeris; import importlib.util as iu
    sp_ = iu.spec_from_file_location('de405', os.path.join(sys.argv[4], '__init__.py')); mod = iu.module_from_spec(sp_); sp_.loader.exec_module(mod); E4 = Ephemeris(mod)
    def geo(jd): m = E4.position('moon', jd); emb = E4.position('earthmoon', jd); s = E4.position('sun', jd - 499. / 86400); return m, s - (emb - m * E4.earth_share)
    def rot(v, jd): th = np.radians((280.46061837 + 360.98564736629 * (jd - 2451545.0)) % 360); return np.stack([v[0] * np.cos(th) + v[1] * np.sin(th), -v[0] * np.sin(th) + v[1] * np.cos(th), v[2]])
    def cone4(jd): m, s = geo(jd); m, s = rot(m, jd), rot(s, jd); d = m - s; D = np.sqrt((d ** 2).sum(0)); d = d / D; q = (RS - KU) / D; return d, m, q / np.sqrt(1 - q ** 2), KU / q
    out = []; j0 = 2461619.92   # 2 August 2027
    for k in range(-1, round(87.2 * 12.3683)):
        t0 = j0 + k * 29.530588; jd = t0 + np.arange(-.75, .75, 1 / 144)
        d, m, t2, c2 = cone4(jd); u = -(m * d).sum(0); r = np.sqrt(((m + d * u) ** 2).sum(0)); i = r.argmin()
        if r[i] > 6500: continue
        jd = jd[i] + np.arange(-.15, .15, 1 / 720); C4 = cone4(jd); Q, u = hit(C4[0], C4[1]); ru = (C4[3] - u) * C4[2]; ok = np.where(np.isfinite(u) & (ru > 0))[0]
        if not len(ok): continue
        best = (0, 0, 0)
        for i in ok[::3]:
            lo_, la_ = geod(Q[:, i:i + 1]); tt = jd[i] + np.arange(-300, 301, 1.) / 86400; dd, mm, tt2, cc2 = cone4(tt); P = ecef(lo_[0], la_[0])[:, None]; v = P - mm; uu = (v * dd).sum(0); R = np.sqrt(np.maximum(((v - uu * dd) ** 2).sum(0), 0)); g = (cc2 - uu) * tt2 - R; w = np.where(g > 0)[0]
            if len(w) and w[0] > 0 and w[-1] < 600: a = w[0] - 1 + g[w[0] - 1] / (g[w[0] - 1] - g[w[0]]); b = w[-1] + g[w[-1]] / (g[w[-1]] - g[w[-1] + 1]); best = max(best, (b - a, lo_[0], la_[0]))
        if best[0] <= 0: continue
        z = jd[ok[len(ok) // 2]] + .5; a = int(z); al = int((a - 1867216.25) / 36524.25); a += 1 + al - al // 4; b = a + 1524; c = int((b - 122.1) / 365.25); dd_ = int(365.25 * c); e = int((b - dd_) / 30.6001); day = b - dd_ - int(30.6001 * e); mo = e - 1 if e < 14 else e - 13; yr = c - 4716 if mo > 2 else c - 4715
        out.append([yr, mo, day, round(float(best[0]), 1), round(float(best[1]), 1), round(float(best[2]), 1)])
    for o in out: print('%d-%02d-%02d  %d:%04.1f  at %.1f E %.1f N' % (o[0], o[1], o[2], o[3] // 60, o[3] % 60, o[4], o[5]))
    json.dump(out, open(f'{STORY}/next.json', 'w'), separators=(',', ':')); print(len(out), 'total eclipses; longer than 383 s:', [o[0] for o in out if o[3] > 383.5])
if MODE == 'strip':
    X, Y = np.meshgrid(-14 + (np.arange(1050) + .5) / 15, 42 - (np.arange(525) + .5) / 15); P = ecef(X, Y); T = np.arange(8.45 * 3600, 11.35 * 3600, 10.); C = cone(T); Q, u = hit(C[0], C[1]); lon, lat = geod(Q)
    R_, G_, B_ = np.where(Y > np.interp(X, lon, lat), 9., -9.), np.zeros(X.shape), np.zeros(X.shape); pa = pc = pw = None; q = cone(T + .5); V = (hit(q[0], q[1])[0] - Q) / .5
    for i in range(len(T)):
        r0, r1 = np.clip([int((42 - lat[i] - 9) * 15), int((42 - lat[i] + 9) * 15)], 0, 525); c0, c1 = np.clip([int((lon[i] + 14 - 11) * 15), int((lon[i] + 14 + 11) * 15)], 0, 1050)
        if r1 - r0 < 2 or c1 - c0 < 2: pa = None; continue
        d, m = C[0][:, i], C[1][:, i]; v = V[:, i] - d * (V[:, i] @ d); sp = np.sqrt(v @ v); e = v / sp; n = np.cross(e, d); w = P[:, r0:r1, c0:c1] - m[:, None, None]; uu = np.tensordot(d, w, 1); a = np.tensordot(e, w, 1); c = np.tensordot(n, w, 1); ru = (C[3][i] - uu) * C[2][i]
        A_ = np.full(X.shape, np.nan); C_ = np.full(X.shape, np.nan); A_[r0:r1, c0:c1] = a; C_[r0:r1, c0:c1] = c / ru
        if pa is not None: k = (pa > 0) & (A_ <= 0); f = pa[k] / (pa[k] - A_[k]); R_[k] = pc[k] * (1 - f) + C_[k] * f; G_[k] = T[i - 1] + 10 * f; rr = np.zeros(X.shape); rr[r0:r1, c0:c1] = ru; B_[k] = 2 * rr[k] * np.sqrt(np.maximum(1 - R_[k] ** 2, 0)) / sp
        pa, pc = A_, C_
    if R_[np.abs(42 - .5 / 15 - np.arange(525) / 15 - 30.044).argmin(), int((31.236 + 14) * 15)] < 0: R_ = -R_   # plus = left of the path, where Cairo is
    for nme, x, y in (('Luxor', 32.64, 25.687), ('Mecca', 39.826, 21.423), ('Ceuta', -5.316, 35.889), ('Sfax', 10.76, 34.74), ('Tripoli', 13.18, 32.885), ('Cairo', 31.236, 30.044), ('Malaga', -4.42, 36.721)): j, i = int((42 - y) * 15), int((x + 14) * 15); print(nme, 'cross %.3f' % R_[j, i], 'passes %d:%02d:%02d' % (G_[j, i] // 3600, G_[j, i] % 3600 // 60, G_[j, i] % 60), 'dark %d:%04.1f' % (B_[j, i] // 60, B_[j, i] % 60))
    np.stack([np.clip(R_, -9, 9), np.where(G_ > 0, (G_ - 30000) / 60, 0), B_ / 60, np.ones(X.shape)], 2).astype('<f2').tofile(sys.argv[4] + '/strip.bin')
