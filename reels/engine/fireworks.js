// fireworks on a glowing 2D canvas over the 3D map; every spark is a closed formula of time, so any frame can be drawn alone.
// const FW = fireworks(ctx); shows = [{ lon, lat, t0, r (px), up (px), c (palette row), n, seed }]; FW.draw(t, shows, P) draws them and returns the brightest flashes for the ground
import { cl, lerp } from '/engine/kit.js';
const rnd = i => { const x = Math.sin(i * 91.7 + 47.3) * 24634.6345; return x - Math.floor(x); };
export const PAL = [[[255, 214, 120], [255, 160, 50]], [[255, 120, 96], [226, 56, 40]], [[150, 220, 255], [60, 140, 230]], [[190, 255, 214], [60, 190, 150]], [[255, 246, 226], [250, 200, 120]], [[255, 170, 230], [206, 74, 160]]];
const RISE = .42, LIFE = 1.55;
export const fwEnd = RISE + LIFE;
export function fireworks(ctx) {
  const n = ctx.div(''); n.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px'; const c = document.createElement('canvas'); c.width = 1620; c.height = 2880; c.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px'; n.appendChild(c); ctx.overlay.insertBefore(n, ctx.overlay.firstChild); const g = c.getContext('2d');
  // round glow sprites, one per palette colour
  const glow = PAL.map(([a, b]) => { const s = document.createElement('canvas'); s.width = s.height = 256; const q = s.getContext('2d'), r = q.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, `rgba(${a},1)`); r.addColorStop(.12, `rgba(${a},.62)`); r.addColorStop(.4, `rgba(${b},.17)`); r.addColorStop(1, `rgba(${b},0)`); q.fillStyle = r; q.fillRect(0, 0, 256, 256); return s; });
  const spr = (k, x, y, r, a) => { if (a <= .004) return; g.globalAlpha = Math.min(1, a); g.drawImage(glow[k], x - r, y - r, r * 2, r * 2); };
  return { g, glow, spr, clear() { g.setTransform(1.5, 0, 0, 1.5, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 1080, 1920); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; },
    draw(t, shows, P) {
      const F = [];
      for (const s of shows) { const u = t - s.t0; if (u <= 0 || u >= RISE + LIFE * (s.life || 1)) continue; const p = P(s.lon, s.lat); if (!p || p[2] > 1 || p[0] < -300 || p[0] > 1380 || p[1] < -300 || p[1] > 2100) continue; const a0 = p[3] ?? 1; if (a0 <= .01) continue; const [x0, y0] = p, [ca, cb] = PAL[s.c % PAL.length], bend = (rnd(s.seed) - .5) * s.up * .34, X = k => x0 + bend * k * k, Y = k => y0 - s.up * (1 - (1 - k) * (1 - k));
        if (u < RISE + .22) { const k1 = Math.min(1, u / RISE), k0 = Math.max(0, k1 - .34), f = a0 * (u < RISE ? 1 : 1 - (u - RISE) / .22); g.lineWidth = Math.max(1.2, s.r * .018); for (let i = 0; i < 6; i++) { const a = lerp(k0, k1, i / 6), b = lerp(k0, k1, (i + 1) / 6); g.globalAlpha = f * .75 * (i + 1) / 6; g.strokeStyle = `rgb(${ca})`; g.beginPath(); g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)); g.stroke(); } if (u < RISE) spr(s.c % PAL.length, X(k1), Y(k1), Math.max(5, s.r * .10), f * .9); }
        const v = u - RISE; if (v <= 0) continue; const L = LIFE * (s.life || 1), x = X(1), y = Y(1), q = v / L, R = s.r, fade = Math.pow(1 - q, 1.25), N = s.n || 44;
        spr(s.c % PAL.length, x, y, R * (1.15 + 1.1 * v), a0 * .95 * Math.exp(-v * 5.2)); spr(4, x, y, R * .55, a0 * Math.exp(-v * 11));
        const lw = Math.max(1.15, R * .0150), tilt = rnd(s.seed + 5) * 6.283, tail = s.city ? 2 : 4, dt = s.city ? .055 : .042, pos = w => [1 - Math.exp(-3.6 * w), R * .30 * w * w];
        const E_ = Array.from({ length: tail + 1 }, (_, j) => pos(Math.max(0, v - j * dt)));
        for (let i = 0; i < N; i++) { const z = 1 - 2 * (i + .5) / N, a = i * 2.399963 + s.seed, w = Math.sqrt(1 - z * z), inner = i % 4 === 0 ? .55 : 1, m = R * inner * (.90 + .16 * rnd(i + s.seed)), dx = w * Math.cos(a), dy = z, tw = q > .45 ? .45 + .55 * Math.sin(t * 34 + i * 2.7) : 1, al = a0 * fade * tw * (.55 + .45 * Math.abs(w * Math.sin(a))); if (al <= .01) continue;
          const hot = Math.exp(-v * 5), col = `rgb(${inner < 1 ? PAL[(s.c + 4) % PAL.length][0] : ca.map((c_, j) => Math.round(lerp(lerp(cb[j], c_, 1 - q * .8), 255, hot * .8)))})`, X_ = j => x + dx * m * E_[j][0], Y_ = j => y + dy * m * E_[j][0] + E_[j][1];
          g.strokeStyle = col; g.globalAlpha = al * .26; g.lineWidth = lw * 3.6; g.beginPath(); g.moveTo(X_(1), Y_(1)); g.lineTo(X_(0) + .01, Y_(0)); g.stroke();
          for (let j = tail; j > 0; j--) { g.globalAlpha = al * (1 - (j - 1) / tail) * (j === 1 ? 1 : .72); g.lineWidth = lw * (1.3 - .5 * q) * (1 - .12 * (j - 1)); g.beginPath(); g.moveTo(X_(j), Y_(j)); g.lineTo(X_(j - 1) + .01, Y_(j - 1)); g.stroke(); }
          if (R > 90) { g.globalAlpha = al; g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(X_(0), Y_(0), lw * .85, 0, 6.3); g.fill(); } }
        F.push({ lon: s.lon, lat: s.lat, px: R, k: a0 * Math.exp(-v * 3.6) * (s.lum || 1), c: ca.map(c_ => c_ / 255) }); }
      g.globalAlpha = 1; F.sort((a, b) => b.k * b.px - a.k * a.px); return F.slice(0, 8); } };
}
