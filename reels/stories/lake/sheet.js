// The printed sheet on top of the model: an old survey map, land everywhere; the shader gives the lake its own colour and keeps the ink.
import { fonts } from '/engine/pad.js';
const X0 = -17, Z0 = -19.5, MW = 36, PX = 4096, K = PX / MW, INK = '#3a2f22';
export async function sheet(geo) {
  await fonts(); await Promise.all(["italic 600 40px 'EB Garamond'", "600 40px 'EB Garamond'", "40px 'Special Elite'"].map(f => document.fonts.load(f)));
  const c = document.createElement('canvas'); c.width = c.height = PX; const g = c.getContext('2d'), x = v => (v - X0) * K, z = v => (v - Z0) * K, M = ([e, n]) => [x(n / 100), z((e - 400) / 100)], line = (p, w, col, dash) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...M(q))); g.lineWidth = w; g.strokeStyle = col; g.setLineDash(dash || []); g.stroke(); };
  g.fillStyle = 'rgb(231,220,185)'; g.fillRect(0, 0, PX, PX); g.lineCap = g.lineJoin = 'round';
  // long narrow fields, the French way, kept out of the lake
  g.save(); g.beginPath(); g.rect(0, 0, PX, PX); geo.lake.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...M(q))); g.closePath(); g.clip('evenodd'); g.translate(PX / 2, PX / 2); g.rotate(-.62); g.strokeStyle = 'rgba(122,96,58,.34)'; g.lineWidth = 3; for (let i = -32; i < 32; i++) { const r = Math.sin(i * 91.7) * 43758.5, f = r - Math.floor(r); g.beginPath(); g.moveTo(i * 92 + f * 40, -3400); g.lineTo(i * 92 + f * 40, 3400); g.stroke(); } for (let j = -7; j < 8; j++) { g.beginPath(); g.moveTo(-3400, j * 430 + 60); g.lineTo(3400, j * 430 + 60); g.stroke(); }
  g.restore();
  for (const [h, p] of geo.roads) { const big = /primary|secondary|tertiary/.test(h); line(p, big ? 17 : 10, 'rgba(74,50,30,.95)'); } for (const [h, p] of geo.roads) { const big = /primary|secondary|tertiary/.test(h); line(p, big ? 10 : 5, big ? '#d4553a' : '#fbf3e4'); }
  const text = (s, X, Z, size, font, o = {}) => { g.save(); g.translate(x(X), z(Z)); g.rotate(o.rot || 0); g.font = `${font.replace('%', size * K)}`; g.fillStyle = o.col || INK; g.textAlign = 'center'; g.textBaseline = 'middle'; if (g.letterSpacing !== undefined) g.letterSpacing = (o.sp || 0) * K + 'px'; if (o.halo) { g.lineWidth = o.halo * K; g.strokeStyle = 'rgb(231,220,185)'; g.strokeText(s, 0, 0); } g.fillText(s, 0, 0); g.restore(); };
  const SER = "italic 600 %px 'EB Garamond'", BAR = "600 %px 'Barlow Condensed'";
  text('LAKE', 3.7, -7.3, 1.9, SER, { sp: .55, col: '#1c4552', rot: -.05 }); text('PEIGNEUR', 4.3, -4.7, 1.9, SER, { sp: .40, col: '#1c4552', rot: -.05 });
  text('JEFFERSON ISLAND', -4.6, 7.3, .78, BAR, { sp: .10, halo: .16 }); text('Delcambre Canal', -13.0, -6.55, .72, SER, { col: '#1c4552', halo: .12, rot: .05 }); text('DELCAMBRE', -14.1, -11.2, .86, BAR, { sp: .12, halo: .16 }); text('salt mine', -9.9, 5.2, .6, SER, { halo: .12 });
  // north, a scale and the neat line of the sheet
  g.save(); g.translate(x(15.6), z(-15.4)); g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 1.25 * K, 0, 7); g.stroke(); g.fillStyle = INK; g.beginPath(); g.moveTo(1.7 * K, 0); g.lineTo(-.9 * K, -.42 * K); g.lineTo(-.5 * K, 0); g.lineTo(-.9 * K, .42 * K); g.fill(); g.font = `600 ${.9 * K}px 'Barlow Condensed'`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(1.02 * K, -1.0 * K); g.fillText('N', 0, 0); g.restore(); g.restore();
  g.fillStyle = INK; for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fbf3e4' : INK; g.fillRect(x(9.4 + i * 2.012), z(12.9), 2.012 * K, .22 * K); } g.strokeStyle = INK; g.lineWidth = 5; g.setLineDash([]); g.strokeRect(x(9.4), z(12.9), 8.047 * K, .22 * K); text('HALF A MILE', 13.4, 12.35, .62, BAR, { sp: .05, halo: .12 });
  const X1 = 19, Z1 = 15; g.setLineDash([]); g.lineWidth = 8; g.strokeStyle = INK; g.strokeRect(x(X0 + .42), z(Z0 + .42), (X1 - X0 - .84) * K, (Z1 - Z0 - .84) * K); g.lineWidth = 4; g.strokeRect(x(X0 + .14), z(Z0 + .14), (X1 - X0 - .28) * K, (Z1 - Z0 - .28) * K);
  for (let i = 0; i < 18; i++) if (i % 2) { g.fillStyle = INK; const a = X0 + .28 + i * 1.95; g.fillRect(x(a), z(Z0 + .14), 1.95 * K, .28 * K); g.fillRect(x(a), z(Z1 - .42), 1.95 * K, .28 * K); g.fillRect(x(X0 + .14), z(Z0 + .28 + i * 1.88), .28 * K, 1.88 * K); g.fillRect(x(X1 - .42), z(Z0 + .28 + i * 1.88), .28 * K, 1.88 * K); }
  return c;
}
