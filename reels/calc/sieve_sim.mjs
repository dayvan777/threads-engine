// Physics of the sorting machine: 195 coins fall through eight chambers, whoever fails a gate is pulled to the back wall, the rest drop on.
// Rapier 2D, 240 steps a second, fixed order of calls, so every run gives the same film.
// Run: node calc/sieve_sim.mjs  -> out/sieve/sim.bin (Int16 x, y, angle per coin and frame), stories/sieve/sim.json (rooms, times, who leaves when), out/sieve/hits.json (every audible hit)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import RAPIER from '@dimforge/rapier2d-compat';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), rd = p => JSON.parse(fs.readFileSync(path.join(R, p)));
await RAPIER.init();
const C = rd('stories/sieve/countries.json'), G = rd('stories/sieve/gates.json'), N = C.length, FPS = 60, SUB = 4, DT = 1 / (FPS * SUB), T0 = G.t0, T1 = G.t1;
let seed = G.seed || 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
// ---- rooms: inner width, height; the floor of room 1 is y = 0
const W = G.widths, H = G.heights, F = [0], TH = .34, SH = W.map((w, i) => i ? Math.max(0, (W[i - 1] - w) / 2) * 1.0 : 0);
for (let i = 1; i < W.length; i++) F.push(F[i - 1] - TH - SH[i] - H[i]);
const world = new RAPIER.World({ x: 0, y: -G.grav[0] }); world.timestep = DT; world.integrationParameters.numSolverIterations = 8;
const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()), WALLG = 0x0001ffff, seg = (x0, y0, x1, y1, th = .6) => {   // a thick wall whose inner face runs through the two points
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L; world.createCollider(RAPIER.ColliderDesc.cuboid(L / 2 + .02, th / 2).setTranslation((x0 + x1) / 2 + nx * th / 2, (y0 + y1) / 2 + ny * th / 2).setRotation(Math.atan2(dy, dx)).setFriction(.12).setRestitution(.1), fixed); };
W.forEach((w, i) => { const h = w / 2, top = F[i] + (i ? H[i] : 60), bot = F[i] - TH - .02;
  seg(h, top, h, bot); seg(-h, bot, -h, top); if (i) { const p = W[i - 1] / 2, y = F[i - 1] - TH; seg(p, y, h, top); seg(-h, top, -p, y); } });
// ---- floors: two plates each, sliding apart
const doors = W.map((w, i) => [-1, 1].map(s => { const b = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(s * w / 4, F[i] - TH / 2)); world.createCollider(RAPIER.ColliderDesc.cuboid(w / 4, TH / 2).setFriction(.25).setRestitution(.12), b); return b; }));
const io = k => k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k), cl = x => Math.max(0, Math.min(1, x)), open = (i, t) => io(cl((t - G.gates[i].open) / G.slide));
// ---- coins: they pour in from above the picture
const body = [], col = [], born = [], out = new Array(N).fill(null), order = C.map((_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
for (const [a, n] of Object.entries(G.late || {})) { const i = order.indexOf(C.findIndex(c => c.a2 === a)), j = Math.floor(n * N); [order[i], order[j]] = [order[j], order[i]]; }   // some coins get a chosen moment to arrive
order.forEach((c, q) => { born[c] = T0 + .05 + (G.pour) * Math.pow(q / N, G.pourPow || 1); });
const lane = i => ((i * .6180339887) % 1 - .5) * (W[0] - 1.3), frames = Math.round((T1 - T0) * FPS) + 1, buf = new Int16Array(N * frames * 3), hits = [], last = new Array(N).fill(-9), pv = new Array(N).fill(null);
let f = 0; const step = Math.round((T1 - T0) / DT);
for (let s = 0; s <= step; s++) {
  const t = T0 + s * DT; let g = G.grav[0]; G.gates.forEach((q, i) => { if (t >= q.open) g = G.grav[i + 1]; }); world.gravity = { x: 0, y: -g };
  order.forEach((c, q) => { if (!body[c] && t >= born[c]) { body[c] = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(lane(q), G.from + rnd() * .5).setLinvel((rnd() - .5) * 2, -G.v0).setAngvel((rnd() - .5) * 3).setCcdEnabled(true).setAngularDamping(1.2)); col[c] = world.createCollider(RAPIER.ColliderDesc.ball(.5).setFriction(.16).setRestitution(.2).setDensity(1), body[c]); } });
  G.gates.forEach((q, i) => { const k = open(i, t), w = W[i]; doors[i].forEach((b, j) => b.setNextKinematicTranslation({ x: (j ? 1 : -1) * (w / 4 + k * (w / 2 + .1)), y: F[i] - TH / 2 }));
    // the scan runs from left to right; a coin that fails leaves the lane when the light reaches it
    if (t >= q.scan[0] - .001 && t <= q.open - .05) for (let c = 0; c < N; c++) if (C[c].gate === i + 1 && body[c] && !out[c]) { const p = body[c].translation(), own = q.at?.[C[c].a2], due = own ?? q.scan[0] + (q.scan[1] - q.scan[0]) * cl((p.x + w / 2) / w); if (t >= due) { out[c] = { t: +t.toFixed(4), x: p.x, y: p.y, a: body[c].rotation() }; world.removeRigidBody(body[c]); } } });
  for (let c = 0; c < N; c++) if (body[c] && !out[c]) { const b = body[c], v = b.linvel(), a = b.rotation(); b.setAngvel(b.angvel() - Math.sin(a) * 70 * DT - b.angvel() * 3 * DT, true);   // heavy at the bottom: the flags end upright
    if (pv[c]) { const dvx = v.x - pv[c].x, dvy = v.y - pv[c].y + g * DT, m = Math.hypot(dvx, dvy); if (m > 2.2 && t - last[c] > .045) { hits.push([+t.toFixed(4), +m.toFixed(1), +(b.translation().x / 7.7).toFixed(2), c]); last[c] = t; } } pv[c] = { x: v.x, y: v.y }; }
  if (s % SUB === 0) { for (let c = 0; c < N; c++) { const o = out[c], b = body[c], p = o || (b ? b.translation() : { x: 0, y: 40 }), k = (f * N + c) * 3; buf[k] = Math.round(p.x * 1000); buf[k + 1] = Math.round((p.y - (o || b ? 0 : 0)) * 250); buf[k + 2] = Math.round((o ? o.a : b ? Math.atan2(Math.sin(b.rotation()), Math.cos(b.rotation())) : 0) * 10000); } f++; }
  world.step();
  if (process.argv.includes('-v') && s % 240 === 0) { const l = body.filter((b, c) => b && !out[c]); console.log(t.toFixed(2), 'in play', l.length, 'fastest', Math.max(0, ...l.map(b => Math.hypot(b.linvel().x, b.linvel().y))).toFixed(1), 'lowest', Math.min(9, ...l.map(b => b.translation().y)).toFixed(1), 'highest', Math.max(-99, ...l.map(b => b.translation().y)).toFixed(1)); }
}
fs.mkdirSync(path.join(R, 'out/sieve'), { recursive: true }); fs.writeFileSync(path.join(R, 'out/sieve/sim.bin'), Buffer.from(buf.buffer));
fs.writeFileSync(path.join(R, 'out/sieve/hits.json'), JSON.stringify(hits)); fs.writeFileSync(path.join(R, 'stories/sieve/sim.json'), JSON.stringify({ n: N, frames, fps: FPS, t0: T0, W, H, F: F.map(x => +x.toFixed(4)), SH, TH, slide: G.slide, gates: G.gates, out: out.map(o => o && [o.t, +o.x.toFixed(3), +o.y.toFixed(3)]) }));
// ---- checks: everybody left at the right gate, nobody slipped through a closed floor
const bad = C.filter((c, i) => c.gate < 9 ? !out[i] || Math.abs(F.findIndex((y, k) => out[i].y > y - .1) + 1 - c.gate) : out[i]); console.log('coins', N, 'frames', frames, 'hits', hits.length, 'left the lane', out.filter(Boolean).length, 'wrong room:', bad.map(c => c.name + ' ' + JSON.stringify(out[C.indexOf(c)])));
G.gates.forEach((q, i) => { const fr = Math.round((q.scan[0] - T0) * FPS), ys = C.map((c, k) => [c, buf[(fr * N + k) * 3 + 1] / 250, k]).filter(([c]) => c.gate > i).map(a => a[1]); const fr2 = Math.round((q.open - T0) * FPS), y2 = C.map((c, k) => [c, buf[(fr2 * N + k) * 3 + 1] / 250]).filter(([c]) => c.gate > i + 1).map(a => a[1]);
  let still = 0; C.forEach((c, k) => { if (c.gate > i) still = Math.max(still, Math.hypot(buf[(fr * N + k) * 3] - buf[((fr - 6) * N + k) * 3], 4 * (buf[(fr * N + k) * 3 + 1] - buf[((fr - 6) * N + k) * 3 + 1])) / 1000 * 10); });
  console.log(`room ${i + 1}: ${ys.length} coins at the scan, pile from ${(Math.min(...ys) - F[i]).toFixed(2)} to ${(Math.max(...ys) - F[i]).toFixed(2)} of ${H[i]}, fastest then ${still.toFixed(2)} a second; ${y2.length} when the floor opens, up to ${(Math.max(...y2) - F[i]).toFixed(2)}`); });
