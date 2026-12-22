// small helpers shared by the 3D reel scenes
export const J = u => fetch(u).then(r => r.json());
export const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), pr = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k, sine = k => .5 - .5 * Math.cos(Math.PI * k), out = k => 1 - Math.pow(1 - k, 3), back = k => { const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
export const D = Math.PI / 180, fmt = v => Math.round(v).toLocaleString('en-US');
// a smooth curve through [t, value] keys that never overshoots
export const mono = K => { const n = K.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0])); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return t => { if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * K[i + 1][1] + (u3 - u2) * h * m[i + 1]; }; };
export const words = TM => ({ w0: (l, re) => { const w = TM.lines[l].words.find(w => re.test(w.w)); if (!w) throw Error(`no word ${re} in line ${l}`); return w.s; } });
// a path by share of its length: at(k) and at_(k, s) = the same averaged over a window s, for the camera
export const track = pts => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot((pts[i][0] - pts[i - 1][0]) * Math.cos(pts[i][1] * D), pts[i][1] - pts[i - 1][1])); const n = L.at(-1);
  const at = k => { const x = cl(k) * n; let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m] <= x) a = m; else b = m; } const u = cl((x - L[a]) / (L[b] - L[a] || 1)); return [lerp(pts[a][0], pts[b][0], u), lerp(pts[a][1], pts[b][1], u)]; };
  return { at, soft: (k, s) => { let x = 0, y = 0; for (let i = -8; i <= 8; i++) { const p = at(k + i / 8 * s); x += p[0]; y += p[1]; } return [x / 17, y / 17]; } }; };
export const show = (e, v, y = -50, r = -1) => { e.style.display = v > 0 ? '' : 'none'; e.style.opacity = v; e.style.transform = `translateY(${(1 - out(v)) * y}px) rotate(${r}deg)`; };
export const pop = (e, t, s, r = 0, d = .4) => { const k = back(pr(t, s, s + d)); e.style.transform = `scale(${Math.max(0, k)}) rotate(${r}deg)`; e.style.opacity = cl(k * 2); };
export const INK = '#2a2620', PAPER = '#fbf3e4', RED = '#c2432f', BLU = '#1f6d9e', GOLD = '#e0a52c', TEAL = '#2f7d74';
export const T = { big: `font:600 74px/64px 'EB Garamond',serif;font-variant-numeric:lining-nums tabular-nums;color:${INK}`, type: `font:26px 'Special Elite',monospace;letter-spacing:.04em;color:rgba(42,38,32,.72)`, mono: `font:600 30px 'IBM Plex Mono',monospace;letter-spacing:-.04em;color:${INK}` };
