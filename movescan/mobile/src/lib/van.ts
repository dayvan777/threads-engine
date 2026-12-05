import type { Vehicle } from "@/domain/inventory";

/**
 * The van hero: an isometric vehicle with its side walls removed, the load space filled with one stack of
 * cartons per room, each as long as the room's share of the load space. Pure geometry, no drawing: the result is
 * a list of flat polygons and lines in pixels, ready for react-native-svg (painter's order, back to front).
 *
 * World axes: x along the load space from the bulkhead (0) to the back door (L), y across it (the near side is
 * y = W), z up. The camera looks from +x +y +z, so the open back is drawn on the left and the cab on the right.
 */

export type VanKind = "car" | "van" | "truck";
type P2 = [number, number];
type P3 = [number, number, number];

export type VanShape =
  | { k: "poly"; pts: P2[]; fill: string; stroke?: string; sw?: number }
  | { k: "line"; a: P2; b: P2; stroke: string; sw: number; dash?: string };

/** One room's cartons: `room` is its index (front to back), `layer` counts from the floor. */
export type CargoGroup = { room: number; layer: number; shapes: VanShape[] };

export type CargoRoom = { room: string; m3: number; color: string };

export type VanScene = {
  width: number;
  height: number;
  /** Body, cab and back walls: drawn first. */
  back: VanShape[];
  /** The cartons, room by room front to back, each room bottom layer first: the order they may land in. */
  groups: CargoGroup[];
  /** The open door, the outline of the removed walls and the near wheels: drawn last. */
  front: VanShape[];
  /** Middle of the empty floor, for the "x m³ frei" tag; null when the load space is (nearly) full. */
  free: { x: number; y: number } | null;
  /** Top of the cab, for the "2 ×" badge. */
  cab: { x: number; y: number };
};

type Cab = {
  /** Side profile in x/z, any winding, plus a point inside it. */
  profile: P2[];
  centre: P2;
  window: P2[];
  /** Door seam (x) from z0 to z1, and the belt line (z) from x0 to the seam. */
  door: { x: number; z0: number; z1: number };
  belt: { x0: number; z: number };
  handle: { x0: number; x1: number; z0: number; z1: number };
  mirror: { x0: number; x1: number; z0: number; z1: number; d: number };
};

export type Body = {
  kind: VanKind;
  /** Load space in metres. */
  L: number;
  W: number;
  H: number;
  /** Height of the load floor. */
  F: number;
  /** Carton edge length. */
  cell: number;
  wheelR: number;
  wheels: { front: number; rear: number[] };
  chassis: { x0: number; z0: number; z1: number };
  /** Where the hard shadow starts in front of the cab. */
  nose: number;
  cab: Cab;
};

const BODIES: Record<VanKind, Body> = {
  // Transporter 3,5 t: 4 × 2 × 2 m, 16 m³.
  van: {
    kind: "van", L: 4, W: 2, H: 2, F: 0.8, cell: 0.5, wheelR: 0.4,
    wheels: { front: -1.25, rear: [3.05] },
    chassis: { x0: -1.75, z0: 0.36, z1: 0.64 },
    nose: -2.0,
    cab: {
      profile: [[-0.1, 0.5], [-1.9, 0.5], [-1.97, 0.78], [-1.93, 1.18], [-1.5, 1.36], [-0.9, 2.32], [-0.1, 2.42]],
      centre: [-1.0, 1.4],
      window: [[-0.2, 1.52], [-1.2, 1.52], [-0.9, 2.2], [-0.2, 2.27]],
      door: { x: -0.15, z0: 0.62, z1: 2.3 },
      belt: { x0: -1.25, z: 1.36 },
      handle: { x0: -0.6, x1: -0.35, z0: 1.22, z1: 1.3 },
      mirror: { x0: -1.05, x1: -0.95, z0: 1.62, z1: 1.9, d: 0.22 },
    },
  },
  // LKW 7,5 t: 6,2 × 2,45 × 2,5 m, about 38 m³, with a cab over the engine and a tandem rear axle.
  truck: {
    kind: "truck", L: 6.2, W: 2.45, H: 2.5, F: 1.05, cell: 0.5, wheelR: 0.5,
    wheels: { front: -1.25, rear: [5.15, 4.05] },
    chassis: { x0: -1.9, z0: 0.45, z1: 0.85 },
    nose: -2.3,
    cab: {
      profile: [[-0.1, 0.7], [-2.05, 0.7], [-2.12, 1.1], [-2.1, 2.95], [-1.85, 3.3], [-0.1, 3.35]],
      centre: [-1.1, 2.0],
      window: [[-0.35, 2.25], [-1.75, 2.25], [-1.92, 3.05], [-0.35, 3.12]],
      door: { x: -0.25, z0: 0.85, z1: 3.2 },
      belt: { x0: -1.95, z: 2.15 },
      handle: { x0: -0.8, x1: -0.5, z0: 2.0, z1: 2.09 },
      mirror: { x0: -2.2, x1: -2.1, z0: 2.25, z1: 2.8, d: 0.28 },
    },
  },
  // PKW / Kombi with the tailgate open: 1,2 × 1,25 × 1,0 m, 1,5 m³ behind the seats.
  car: {
    kind: "car", L: 1.2, W: 1.25, H: 1.0, F: 0.55, cell: 0.42, wheelR: 0.31,
    wheels: { front: -2.05, rear: [0.65] },
    chassis: { x0: -2.5, z0: 0.24, z1: 0.42 },
    nose: -2.9,
    cab: {
      profile: [[-0.1, 0.38], [-2.62, 0.38], [-2.76, 0.55], [-2.72, 0.84], [-2.2, 0.98], [-1.55, 1.05], [-0.95, 1.55], [-0.1, 1.6]],
      centre: [-1.3, 0.9],
      window: [[-0.2, 1.1], [-1.4, 1.1], [-0.98, 1.47], [-0.2, 1.51]],
      door: { x: -0.95, z0: 0.45, z1: 1.5 },
      belt: { x0: -1.5, z: 1.06 },
      handle: { x0: -0.55, x1: -0.35, z0: 0.92, z1: 0.98 },
      mirror: { x0: -1.5, x1: -1.4, z0: 1.08, z1: 1.24, d: 0.15 },
    },
  },
};

/** The body drawn for the suggested vehicle. */
export function bodyFor(vehicle: Vehicle): Body {
  return BODIES[vehicle === "car" ? "car" : vehicle === "van_3_5t" ? "van" : "truck"];
}

/**
 * Each room's stretch of the load length `L`, front to back: proportional to its m³ against the capacity, so
 * the filled length is the load share. An overfull load is scaled to exactly full. A room too small to see gets
 * `minLen`, taken from the larger rooms so the filled length stays true; only when every room is tiny can the
 * filled length grow, and never past `L`.
 */
export function cargoSlabs(m3: number[], capacityM3: number, L: number, minLen = 0): { x0: number; x1: number }[] {
  const total = m3.reduce((s, v) => s + Math.max(0, v), 0);
  if (m3.length === 0) return [];
  const scale = total > capacityM3 ? capacityM3 / total : 1;
  let len = m3.map((v) => (Math.max(0, v) * scale * L) / capacityM3);
  const filled = len.reduce((s, v) => s + v, 0);
  const live = len.filter((v) => v > 0).length;

  if (minLen > 0 && live > 0) {
    if (live * minLen >= filled) {
      // Every room is tiny: all equal, as small as allowed, within the load length.
      const each = Math.min(minLen, L / live);
      len = len.map((v) => (v > 0 ? each : 0));
    } else {
      // Raise the small rooms to the minimum and take the difference from the larger ones, in proportion to
      // what each has above the minimum (so none drops below it).
      const deficit = len.reduce((s, v) => s + (v > 0 && v < minLen ? minLen - v : 0), 0);
      const spare = len.reduce((s, v) => s + (v > minLen ? v - minLen : 0), 0);
      len = len.map((v) => (v <= 0 ? 0 : v < minLen ? minLen : v - ((v - minLen) / spare) * deficit));
    }
  }

  let at = 0;
  return len.map((l) => {
    const s = { x0: at, x1: at + l };
    at += l;
    return s;
  });
}

/** Lighter (k > 0) or darker (k < 0) shade of a #rrggbb colour. */
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, "0")).join("");
}

export type VanColors = {
  body: string; bodySide: string; bodyEnd: string; bodyTop: string;
  inner: string; innerEnd: string; floor: string;
  cab: string; cabSide: string; cabTop: string;
  glass: string; tyre: string; hub: string; chassis: string; shadow: string; arch: string; rail: string;
  ghost: string;
};

/** The vehicle on the yellow hero block (Colour blocks): white body, ink details, a warm inside. */
export const HERO_COLORS: VanColors = {
  body: "#FFFFFF", bodySide: "#FFFFFF", bodyEnd: "#ECE6D8", bodyTop: "#FFFFFF",
  inner: "#FFF6D6", innerEnd: "#F7E7AE", floor: "#E9D78F",
  cab: "#FFFFFF", cabSide: "#F3F1EA", cabTop: "#FFFFFF",
  glass: "#111114", tyre: "#111114", hub: "#FFD23F", chassis: "#111114",
  shadow: "#F0BE1A", arch: "#111114", rail: "rgba(17,17,20,0.12)", ghost: "#111114",
};

const rad = (d: number) => (d * Math.PI) / 180;
const PHI = 63;
const ELEV = 25;
/** Wall thickness, carton gap, the smallest room stretch shown (m). */
const T = 0.07;
const GAP = 0.05;
const MIN_SLAB = 0.18;
/** Below this share of free load length there is no "frei" tag. */
const FREE_MIN = 0.03;

export function vanScene(o: {
  vehicle: Vehicle;
  capacityM3: number;
  /** In load order: the first room sits against the cab. */
  rooms: CargoRoom[];
  width: number;
  /** Fit inside this height too (the drawing is then centred in the width). */
  maxHeight?: number;
  pad?: number;
  colors?: VanColors;
}): VanScene {
  const b = bodyFor(o.vehicle);
  const C = o.colors ?? HERO_COLORS;
  const pad = o.pad ?? 10;
  const { L, W, H, F } = b;

  const ph = rad(PHI), el = rad(ELEV);
  const V: P3 = [Math.cos(el) * Math.cos(ph), Math.cos(el) * Math.sin(ph), Math.sin(el)];
  const R: P3 = [-Math.sin(ph), Math.cos(ph), 0];
  const U: P3 = [V[1] * R[2] - V[2] * R[1], V[2] * R[0] - V[0] * R[2], V[0] * R[1] - V[1] * R[0]];
  const dot = (a: P3, c: P3) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
  const pr = (p: P3): P2 => [dot(p, R), -dot(p, U)];

  type Raw = { k: "poly"; pts: P3[]; fill: string } | { k: "line"; a: P3; b: P3; stroke: string; sw: number; dash?: string };
  const poly = (list: Raw[], pts: P3[], fill: string) => list.push({ k: "poly", pts, fill });
  const line = (list: Raw[], a: P3, c: P3, stroke: string, sw: number, dash?: string) => list.push({ k: "line", a, b: c, stroke, sw, dash });

  /** The three faces of a box the camera sees: back end (+x), near side (+y), top (+z). */
  function box(list: Raw[], x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, top: string, side: string, end: string) {
    poly(list, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], end);
    poly(list, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], side);
    poly(list, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], top);
  }
  const circle = (cx: number, y: number, cz: number, r: number, n = 36): P3[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)] as P3;
    });
  /** A wheel arch: the part of a circle above `zmin`, closed along `zmin`. */
  const arch = (cx: number, y: number, cz: number, r: number, zmin: number): P3[] => {
    const half = Math.sqrt(Math.max(0, r * r - (zmin - cz) ** 2));
    const arc = circle(cx, y, cz, r, 48).filter((p) => p[2] > zmin).sort((p, q) => q[0] - p[0]);
    return [[cx + half, y, zmin], ...arc, [cx - half, y, zmin]];
  };

  const back: Raw[] = [];
  const front: Raw[] = [];
  const r = b.wheelR;
  const wheelXs = [...b.wheels.rear, b.wheels.front];

  // Hard flat shadow, far wheels, chassis.
  const so = 0.2;
  poly(back, [[b.nose + so, -0.1 + so, 0], [L + 0.15 + so, -0.1 + so, 0], [L + 0.15 + so, W + 0.1 + so, 0], [b.nose + so, W + 0.1 + so, 0]], C.shadow);
  wheelXs.forEach((cx) => poly(back, circle(cx, 0.05, r, r), C.tyre));
  box(back, b.chassis.x0, 0.2, b.chassis.z0, L - 0.2, W - 0.2, b.chassis.z1, C.chassis, C.chassis, C.chassis);

  // Cab: the profile extruded across the width; only faces turned to the camera.
  const cab = b.cab;
  const y0c = 0.06, y1c = W - 0.06;
  cab.profile.forEach((a, i) => {
    const c = cab.profile[(i + 1) % cab.profile.length]!;
    let n: P3 = [c[1] - a[1], 0, -(c[0] - a[0])];
    const mid: P2 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    if ((mid[0] - cab.centre[0]) * n[0] + (mid[1] - cab.centre[1]) * n[2] < 0) n = [-n[0], 0, -n[2]];
    if (dot(n, V) > 0) {
      const len = Math.hypot(n[0], n[2]);
      poly(back, [[a[0], y0c, a[1]], [c[0], y0c, c[1]], [c[0], y1c, c[1]], [a[0], y1c, a[1]]], n[2] / len > 0.5 ? C.cabTop : C.cabSide);
    }
  });
  poly(back, cab.profile.map(([x, z]) => [x, y1c, z] as P3), C.cab);
  poly(back, arch(b.wheels.front, y1c + 0.001, r, r + 0.1, cab.profile[0]![1]), C.arch);
  poly(back, cab.window.map(([x, z]) => [x, y1c + 0.002, z] as P3), C.glass);
  line(back, [cab.door.x, y1c + 0.003, cab.door.z0], [cab.door.x, y1c + 0.003, cab.door.z1], "rgba(17,17,20,0.25)", 1);
  line(back, [cab.belt.x0, y1c + 0.003, cab.belt.z], [cab.door.x, y1c + 0.003, cab.belt.z], "rgba(17,17,20,0.18)", 1);
  const h = cab.handle;
  poly(back, [[h.x1, y1c + 0.004, h.z1], [h.x0, y1c + 0.004, h.z1], [h.x0, y1c + 0.004, h.z0], [h.x1, y1c + 0.004, h.z0]], C.tyre);
  const m = cab.mirror;
  box(back, m.x0, y1c, m.z0, m.x1, y1c + m.d, m.z1, C.tyre, C.tyre, C.tyre);

  // Load space: floor slab, bulkhead, far wall and its lashing rails.
  box(back, -T, -T, F - 0.2, L, W + T, F, C.floor, C.bodySide, C.bodyEnd);
  box(back, -T, -T, F, 0, W + T, F + H + T, C.bodyTop, C.bodySide, C.innerEnd);
  box(back, 0, -T, F, L, 0, F + H + T, C.bodyTop, C.inner, C.bodyEnd);
  [0.35, 0.7].forEach((k) => {
    line(back, [0.05, 0.001, F + H * k], [L, 0.001, F + H * k], C.rail, 2);
    line(back, [0.001, 0, F + H * k], [0.001, W, F + H * k], C.rail, 2);
  });

  // Cartons: per room a block of cells across the full width and height, as long as its share.
  const ny = Math.max(1, Math.round(W / b.cell)), nz = Math.max(1, Math.round(H / b.cell));
  const cy = W / ny, cz = H / nz;
  const slabs = cargoSlabs(o.rooms.map((x) => x.m3), o.capacityM3, L, MIN_SLAB);
  const groups: { room: number; layer: number; raw: Raw[] }[] = [];
  slabs.forEach((s, ri) => {
    const len = s.x1 - s.x0;
    if (len <= 0) return;
    const ncol = Math.max(1, Math.round(len / b.cell));
    const cw = len / ncol;
    const gp = Math.min(GAP, cw * 0.18, cy * 0.18);
    const base = o.rooms[ri]!.color;
    const top = shade(base, 0.32), end = shade(base, -0.2), tape = shade(base, -0.1);
    for (let iz = 0; iz < nz; iz++) {
      const cells: { d: number; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; iy: number }[] = [];
      for (let k = 0; k < ncol; k++)
        for (let iy = 0; iy < ny; iy++) {
          const x0 = s.x0 + k * cw + gp, x1 = s.x0 + (k + 1) * cw - gp;
          const y0 = iy * cy + gp, y1 = (iy + 1) * cy - gp;
          const z0 = F + iz * cz, z1 = F + (iz + 1) * cz - gp * 1.6;
          cells.push({ d: dot([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], V), x0, x1, y0, y1, z0, z1, iy });
        }
      cells.sort((p, q) => p.d - q.d);
      const raw: Raw[] = [];
      for (const c of cells) {
        box(raw, c.x0, c.y0, c.z0, c.x1, c.y1, c.z1, top, base, end);
        // Packing tape over the lid and down the near side: only where it can be seen.
        const xm = (c.x0 + c.x1) / 2, w = Math.min(0.035, (c.x1 - c.x0) * 0.12);
        if (iz === nz - 1) poly(raw, [[xm - w, c.y0, c.z1], [xm + w, c.y0, c.z1], [xm + w, c.y1, c.z1], [xm - w, c.y1, c.z1]], tape);
        if (c.iy === ny - 1) poly(raw, [[xm - w, c.y1, c.z1 - 0.13], [xm + w, c.y1, c.z1 - 0.13], [xm + w, c.y1, c.z1], [xm - w, c.y1, c.z1]], tape);
      }
      groups.push({ room: ri, layer: iz, raw });
    }
  });
  const filled = slabs.length ? slabs[slabs.length - 1]!.x1 : 0;

  // Open back door, the outline of the removed walls, near wheels.
  const dw = Math.min(0.98, W / 2);
  box(front, L, -T - 0.06, F - 0.05, L + dw, -T, F + H, C.bodyTop, C.innerEnd, C.bodyEnd);
  line(front, [L + dw * 0.8, -T + 0.002, F + H * 0.48], [L + dw * 0.8, -T + 0.002, F + H * 0.6], C.chassis, 3);
  const zt = F + H + T;
  const ghost = (a: P3, c: P3) => line(front, a, c, C.ghost, 2, "2 6");
  ghost([-T, W + T, zt], [L, W + T, zt]);
  ghost([L, -T, zt], [L, W + T, zt]);
  ghost([L, W + T, F], [L, W + T, zt]);
  ghost([-T, W + T, F], [-T, W + T, zt]);
  ghost([0, -T, zt], [L, -T, zt]);
  b.wheels.rear.forEach((cx) => poly(front, arch(cx, W + T + 0.002, r, r + 0.1, F - 0.2), C.arch));
  wheelXs.forEach((cx) => {
    poly(front, circle(cx, W - 0.1, r, r), C.tyre);
    poly(front, circle(cx, W + T + 0.01, r, r), C.tyre);
    poly(front, circle(cx, W + T + 0.02, r, r * 0.5), C.hub);
    poly(front, circle(cx, W + T + 0.03, r, r * 0.18), C.tyre);
  });

  // Fit to the width (and height limit), centred.
  const every = [...back, ...groups.flatMap((g) => g.raw), ...front];
  let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
  for (const it of every)
    for (const p of it.k === "poly" ? it.pts : [it.a, it.b]) {
      const [x, y] = pr(p);
      minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y);
    }
  let s = (o.width - 2 * pad) / (maxx - minx);
  if (o.maxHeight !== undefined) s = Math.min(s, (o.maxHeight - 2 * pad) / (maxy - miny));
  const height = (maxy - miny) * s + 2 * pad;
  const ox = (o.width - (maxx - minx) * s) / 2;
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const P = (p: P3): P2 => {
    const [x, y] = pr(p);
    return [r1((x - minx) * s + ox), r1((y - miny) * s + pad)];
  };
  const out = (list: Raw[]): VanShape[] =>
    list.map((it) =>
      it.k === "poly"
        ? { k: "poly", pts: it.pts.map(P), fill: it.fill }
        : { k: "line", a: P(it.a), b: P(it.b), stroke: it.stroke, sw: it.sw, ...(it.dash ? { dash: it.dash } : {}) },
    );

  const freeAt = (L - filled) / L >= FREE_MIN ? P([(filled + L) / 2, W / 2, F]) : null;
  const cabTop = P([(cab.profile[cab.profile.length - 1]![0] + cab.belt.x0) / 2, W / 2, Math.max(...cab.profile.map((p) => p[1]))]);
  return {
    width: o.width,
    height: r1(height),
    back: out(back),
    groups: groups.map((g) => ({ room: g.room, layer: g.layer, shapes: out(g.raw) })),
    front: out(front),
    free: freeAt ? { x: freeAt[0], y: freeAt[1] } : null,
    cab: { x: cabTop[0], y: cabTop[1] },
  };
}
