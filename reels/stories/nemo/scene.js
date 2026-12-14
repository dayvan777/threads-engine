// Point Nemo — the farthest place from land. Times in seconds of voice.wav (see timing.json)
// Point Nemo 48°52.6′S 123°23.6′W, 2,688 km from Ducie Island, Motu Nui (Easter Island) and Maher Island (NOAA).
const NEMO = [-123.393, -48.877], DUCIE = [-124.787, -24.677], EASTER = [-109.35, -27.12], MAHER = [-126.37, -72.97];
const R_NEMO = 2688 / 6371;  // radians

// point at angular distance d (rad) and bearing b (deg) from [lon, lat]
const dest = ([lon, lat], b, d) => {
  const r = Math.PI / 180, la1 = lat * r, lo1 = lon * r, br = b * r;
  const la2 = Math.asin(Math.sin(la1) * Math.cos(d) + Math.cos(la1) * Math.sin(d) * Math.cos(br));
  const lo2 = lo1 + Math.atan2(Math.sin(br) * Math.sin(d) * Math.cos(la1), Math.cos(d) - Math.sin(la1) * Math.sin(la2));
  return [lo2 / r, la2 / r];
};
const RING = { type: 'LineString', coordinates: Array.from({ length: 181 }, (_, i) => dest(NEMO, i * 2, R_NEMO)) };

// ISS ground track (51.6° inclination) through Point Nemo; earth rotation ignored for one pass
const INC = 51.6 * Math.PI / 180, U0 = Math.asin(Math.sin(NEMO[1] * Math.PI / 180) / Math.sin(INC));
const NODE = NEMO[0] - Math.atan2(Math.cos(INC) * Math.sin(U0), Math.cos(U0)) * 180 / Math.PI;
const orbit = u => [NODE + Math.atan2(Math.cos(INC) * Math.sin(u), Math.cos(u)) * 180 / Math.PI, Math.asin(Math.sin(INC) * Math.sin(u)) * 180 / Math.PI];
const ISS_A = orbit(U0 - .62), ISS_B = orbit(U0 + .62), ISS_IN = orbit(U0 - .9);

// spacecraft cemetery: deterministic scatter of wrecks around Point Nemo
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const WRECKS = Array.from({ length: 34 }, (_, i) => ({
  at: dest(NEMO, rnd() * 360, (.15 + .85 * Math.sqrt(rnd())) * .13), t: 35.6 + i * .1 + rnd() * .2 }));

export default {
  duration: 52.54,
  focusY: 900,
  rivers: false,
  camera: [
    [0, -123.393, -48.877, 9000],
    [4.7, -123.393, -48.877, 7400, 'lin'],
    [6.6, -121.5, -46.2, 900, 'io'],
    [14.4, -121.5, -46.2, 950, 'lin'],
    [20.4, -121.5, -46.2, 980, 'lin'],
    [21.9, -118, -42, 600, 'io'],
    [29.7, -118, -42, 640, 'lin'],
    [30.9, -123.393, -47.6, 1900, 'io'],
    [42.4, -123.393, -47.6, 2050, 'lin'],
    [43.5, -116, -42, 640, 'io'],
    [48.0, -116, -42, 670, 'lin'],
    [49.8, -123.393, -48.877, 7600, 'io'],
    [52.54, -123.393, -48.877, 9000, 'lin'],
  ],
  shakes: [[33.0, 9], [40.2, 6]],
  outlines: [
    { geo: RING, show: [10.5, 20.6], trace: [10.6, 12.6], width: 5, color: '#b23b2b', dash: '16 10' },
  ],
  routes: [
    { from: NEMO, to: DUCIE, show: [14.8, 20.6], draw: [14.8, 15.9], width: 4.5 },
    { from: NEMO, to: EASTER, show: [16.7, 20.6], draw: [16.7, 17.8], width: 4.5 },
    { from: NEMO, to: MAHER, show: [18.6, 20.6], draw: [18.6, 19.7], width: 4.5 },
    { from: ISS_A, to: ISS_B, show: [21.4, 29.7], draw: [21.5, 29.3], width: 5, color: '#24425e' },
    { from: ISS_IN, to: NEMO, show: [43.6, 48.1], draw: [43.8, 46.8], width: 6, color: '#b23b2b' },
  ],
  marks: [
    { at: NEMO, kind: 'pulse', show: [0.3, 10.4] },
    { at: NEMO, kind: 'x', show: [10.4, 30.0], size: 14 },
    { at: DUCIE, kind: 'x', show: [15.8, 20.6], size: 12 },
    { at: EASTER, kind: 'x', show: [17.7, 20.6], size: 12 },
    { at: MAHER, kind: 'x', show: [19.6, 20.6], size: 12 },
    ...WRECKS.map(w => ({ at: w.at, kind: 'x', show: [w.t, 48.0], size: 9 })),
    { at: dest(NEMO, 250, .07), kind: 'xred', show: [40.0, 48.0], size: 20 },
    { at: NEMO, kind: 'pulse', show: [46.6, 52.54] },
  ],
  labels: [
    { text: 'SOUTH PACIFIC OCEAN', at: [-123.4, -47.3], size: 34, cls: 'sea', show: [0.6, 4.8] },
    { text: 'SOUTH PACIFIC', at: [-104, -40], size: 32, cls: 'sea', show: [6.6, 14.3] },
    { text: 'DUCIE ISLAND', at: [-124.8, -22.6], size: 30, cls: 'big', show: [15.8, 20.6] },
    { text: 'EASTER ISLAND', at: [-109.4, -25.0], size: 30, cls: 'big', show: [17.6, 20.6] },
    { text: 'ANTARCTICA', at: [-118, -76.5], size: 34, cls: 'big', show: [19.4, 20.6] },
    { text: 'SOUTH AMERICA', at: [-68, -32], size: 34, cls: 'big', show: [6.6, 20.6] },
    { text: 'NEW ZEALAND', at: [-188, -41], size: 30, cls: 'big', show: [21.5, 29.7] },
    { text: 'SOUTH AMERICA', at: [-68, -32], size: 34, cls: 'big', show: [21.5, 29.7] },
  ],
  tags: [
    { text: 'YOU ARE HERE', at: NEMO, dx: -190, dy: -120, cls: 'xl', rot: -4, show: [0.7, 4.8] },
    { text: 'NEAREST HUMANS: ↑ IN ORBIT', at: NEMO, dx: -420, dy: 130, cls: 'dark xl', rot: 2, show: [2.8, 4.8] },
    { text: 'POINT NEMO', at: NEMO, dx: 26, dy: -40, cls: 'xl', rot: -3, show: [6.8, 14.3] },
    { text: '1,670 MI · 2,688 KM', at: NEMO, dx: -250, dy: 130, cls: 'paper xl', rot: -3, show: [12.0, 14.4] },
    { text: 'NO LAND INSIDE', at: NEMO, dx: -180, dy: 210, cls: 'red', rot: 2, show: [12.9, 14.4] },
    { text: 'EVERY WAY: 2,688 KM', at: NEMO, dx: 20, dy: 70, cls: 'dark', show: [19.8, 20.6] },
    { text: 'ISS · ~250 MI UP', at: NEMO, dx: 40, dy: -90, cls: 'xl', rot: -4, show: [23.0, 29.7] },
    { text: 'LAND · 1,670 MI AWAY', at: NEMO, dx: -330, dy: 110, cls: 'paper', rot: 2, show: [24.3, 29.7] },
    { text: 'NEAREST NEIGHBORS', at: NEMO, dx: -230, dy: 190, cls: 'red xl', rot: -3, show: [27.0, 29.7] },
    { text: t => `≈ ${Math.round(260 * Math.min(1, Math.max(0, (t - 35.8) / 3.2)))} SPACECRAFT`, at: NEMO, dx: -300, dy: -260, cls: 'xl', rot: -3, show: [35.6, 39.6] },
    { text: 'MIR · 2001', at: dest(NEMO, 250, .07), dx: -260, dy: 70, cls: 'red xl', rot: -4, show: [40.2, 42.5] },
    { text: 'ISS · EARLY 2030s', at: NEMO, dx: -200, dy: -150, cls: 'xl', rot: -4, show: [45.6, 48.1] },
    { text: 'POINT NEMO', at: NEMO, dx: -170, dy: -120, cls: 'xl', rot: -4, show: [50.0, 52.54] },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'You are here.', sub: 'Nearest humans: in orbit', show: [0.25, 5.05] },
    { fig: 'FIG. 02', text: 'Point Nemo.', sub: '48°52′S · 123°23′W', show: [5.1, 10.3] },
    { fig: 'FIG. 03', text: '1,670 miles.', sub: 'To the nearest land', show: [10.35, 14.5] },
    { fig: 'FIG. 04', text: 'Three specks.', sub: 'Ducie · Motu Nui · Maher', show: [14.55, 20.8] },
    { fig: 'FIG. 05', text: 'Overhead.', sub: 'The Space Station', show: [20.85, 29.95] },
    { fig: 'FIG. 06', text: 'Perfect for…', show: [30.0, 32.8] },
    { fig: 'FIG. 07', text: 'Crash site.', sub: 'Spacecraft cemetery', show: [32.85, 39.55] },
    { fig: 'FIG. 08', text: 'Mir, 2001.', sub: 'Russia’s space station', show: [39.6, 42.5] },
    { fig: 'FIG. 09', text: 'Next: the ISS.', sub: 'Early 2030s', show: [42.55, 48.1] },
    { fig: 'FIG. 10', text: 'Would you go?', show: [48.15, 52.54] },
  ],
  stamps: [
    { html: 'CRASH<small>ZONE</small>', x: 540, y: 1100, rot: -9, show: [33.0, 35.5] },
  ],
  cues: [
    [0.25, 'card'], [0.3, 'riser'], [0.7, 'tape'], [2.9, 'tape'],
    [5.1, 'card'], [4.9, 'whoosh'], [6.8, 'tape'],
    [10.35, 'card'], [10.6, 'pen_long'], [12.0, 'tape'], [12.9, 'tape'],
    [14.55, 'card'], [14.8, 'pen'], [15.8, 'click'], [16.7, 'pen'], [17.7, 'click'], [18.6, 'pen'], [19.6, 'click'], [19.8, 'tape'],
    [20.85, 'card'], [20.9, 'whoosh'], [21.5, 'swell'], [23.0, 'tape'], [24.3, 'tape'], [27.0, 'hit'],
    [30.0, 'card'], [30.0, 'whoosh_s'],
    [32.85, 'card'], [33.0, 'stamp'], [35.6, 'counter'], [36.2, 'click'], [37.0, 'click'], [37.8, 'click'], [38.6, 'click'],
    [39.6, 'card'], [40.0, 'drum'], [40.2, 'tape'],
    [42.55, 'card'], [43.4, 'whoosh'], [44.0, 'riser'], [46.6, 'hit'], [45.6, 'tape'],
    [48.15, 'card'], [48.3, 'whoosh'], [50.0, 'tape'], [50.2, 'swell'],
  ],
};
