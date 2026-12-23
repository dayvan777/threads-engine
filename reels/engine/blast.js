// paper-cut mushroom clouds on a 2D canvas under the captions, farthest first (first drawn for 'qattara').
// layer(ctx) -> 2D context; blasts(g, t, P, { at: [[lon, lat], ...], when: i => time, dots: 0..1, seen: i => bool, clouds: i => scale or 0, spread: lon step that measures the scale })
import { cl, pr, lerp, out, INK, PAPER, RED } from '/engine/kit.js';
const rnd = i => (i * .618034) % 1;
export function layer(ctx) { const n = ctx.div(''); n.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px'; const c = document.createElement('canvas'); c.width = 1620; c.height = 2880; c.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px'; n.appendChild(c); ctx.overlay.insertBefore(n, ctx.overlay.firstChild); return c.getContext('2d'); }
export function blasts(g, t, P, { at, when, dots = 1, seen = () => true, clouds, size = 1, life = 2.3 }) {
  g.setTransform(1.5, 0, 0, 1.5, 0, 0); g.clearRect(0, 0, 1080, 1920); const L = []; for (let i = 0; i < at.length; i++) { if (!seen(i)) continue; const u = t - when(i); if (!dots && !(u > 0 && u < life)) continue; const p = P(...at[i]), e = P(at[i][0] + .0209, at[i][1]); if (p[2] > 1) continue; L.push([p[0], p[1], i, u, cl(Math.hypot(e[0] - p[0], e[1] - p[1]) / 17, .3, 1.9)]); }
  L.sort((a, b) => a[1] - b[1]); g.lineJoin = g.lineCap = 'round';
  if (dots) for (const [x, y, i, u, z] of L) { if (u > .15) continue; const s = Math.sqrt(z); g.globalAlpha = dots; g.beginPath(); g.ellipse(x, y, 7.2 * s, 5.2 * s, 0, 0, 7); g.fillStyle = RED; g.fill(); g.lineWidth = 2; g.strokeStyle = PAPER; g.stroke(); }
  for (const [x, y, i, u, z] of L) { const c = clouds(i); if (!c || u <= 0 || u > life) continue; const s = (.95 + .45 * rnd(i)) * 1.25 * z * c * size, k = out(cl(u / 1.1)), a = 1 - pr(u, life * .5, life), hgt = 205 * s * k, r = 46 * s * (.35 + .65 * k), hot = 1 - pr(u, .1, .8);
    if (u < .3) { g.globalAlpha = (1 - u / .3) * .9; g.fillStyle = '#fff6d8'; g.beginPath(); g.ellipse(x, y, (30 + 330 * u) * size, (18 + 190 * u) * size, 0, 0, 7); g.fill(); }
    const mix = (c, d) => `rgb(${c.map((v, j) => Math.round(lerp(d[j], v, hot))).join(',')})`, body = mix([255, 190, 80], [214, 198, 170]), dark = mix([214, 92, 40], [150, 128, 102]);
    if (u < 1.2) { g.fillStyle = '#6b4a32'; for (let q = 0; q < 11; q++) { const w = (rnd(i * 7 + q * 3) - .5) * 2.4, v = 150 + 150 * rnd(i * 5 + q), xx = x + Math.sin(w) * v * u * s * 1.3, yy = y - Math.cos(w) * v * u * s * 1.7 + 260 * u * u * s; g.globalAlpha = a * (1 - pr(u, .8, 1.2)); g.beginPath(); g.arc(xx, yy, (3 + 5 * rnd(q + i)) * s, 0, 7); g.fill(); } }   // clods of earth
    g.globalAlpha = a; g.strokeStyle = 'rgba(42,38,32,.75)'; g.lineWidth = 3; g.fillStyle = dark; g.beginPath(); g.moveTo(x - r * .52, y); g.quadraticCurveTo(x - r * .12, y - hgt * .35, x - r * .26, y - hgt * .8); g.lineTo(x + r * .26, y - hgt * .8); g.quadraticCurveTo(x + r * .12, y - hgt * .35, x + r * .52, y); g.closePath(); g.fill(); g.stroke();
    const cy = y - hgt * .86; g.beginPath(); for (let q = 0; q < 9; q++) { const w = q / 9 * 2 * Math.PI + i, rr = r * (.42 + .10 * Math.sin(i * 3 + q * 2)), cx2 = x + Math.cos(w) * r * .82, cy2 = cy + Math.sin(w) * r * .40; g.moveTo(cx2 + rr, cy2); g.arc(cx2, cy2, rr, 0, 7); } g.stroke(); g.fillStyle = body; g.fill(); g.beginPath(); g.ellipse(x, cy, r * .95, r * .5, 0, 0, 7); g.fill();
    g.fillStyle = dark; g.globalAlpha = a * .55; g.beginPath(); g.ellipse(x + r * .1, cy + r * .42, r * .8, r * .2, 0, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
