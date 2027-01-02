import type { CountryCode } from '@/data/countries';
import places from '@/data/places.json';

/** Країна зі списку або Україна. */
export type Land = CountryCode | 'UA';
type Shape = { code: Land; x0: number; x1: number; y0: number; y1: number; ring: readonly number[] };

/** Межі розкладено один раз: далі пошук однієї точки займає частки мілісекунди. */
let lands: Shape[] | null = null;
function read(): Shape[] {
  lands ??= Object.entries(places as Record<string, number[][]>).flatMap(([code, rings]) =>
    rings.map((ring) => {
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (let i = 0; i < ring.length; i += 2) {
        x0 = Math.min(x0, ring[i]);
        x1 = Math.max(x1, ring[i]);
        y0 = Math.min(y0, ring[i + 1]);
        y1 = Math.max(y1, ring[i + 1]);
      }
      return { code: code as Land, x0, x1, y0, y1, ring };
    }),
  );
  return lands;
}

function inside(ring: readonly number[], x: number, y: number): boolean {
  let odd = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const yi = ring[i + 1];
    const yj = ring[j + 1];
    if (yi > y !== yj > y && x < ((ring[j] - ring[i]) * (y - yi)) / (yj - yi) + ring[i]) odd = !odd;
  }
  return odd;
}

/** Скільки тисячних градуса від точки до контуру. Довготу стискаємо: на півночі градус коротший. */
function distance(ring: readonly number[], x: number, y: number, squeeze: number): number {
  let best = Infinity;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const ax = (ring[j] - x) * squeeze;
    const ay = ring[j + 1] - y;
    const dx = (ring[i] - ring[j]) * squeeze;
    const dy = ring[i + 1] - ring[j + 1];
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

/** Берегова лінія спрощена: пляж і причал можуть лежати за нею, але не далі семи кілометрів. */
const SHORE = 65;

/** Країна за координатами, без інтернету. Моря й країни, яких немає в списку, дають null. */
export function countryAt(lat: number, lon: number): Land | null {
  const x = lon * 1000;
  const y = lat * 1000;
  const squeeze = Math.cos((lat * Math.PI) / 180);
  const near = read().filter((l) => x >= l.x0 - SHORE * 2 && x <= l.x1 + SHORE * 2 && y >= l.y0 - SHORE && y <= l.y1 + SHORE);
  const hit = near.find((l) => inside(l.ring, x, y));
  if (hit) return hit.code;
  let best: { code: Land; d: number } | null = null;
  for (const l of near) {
    const d = distance(l.ring, x, y, squeeze);
    if (d <= SHORE && (!best || d < best.d)) best = { code: l.code, d };
  }
  return best?.code ?? null;
}

/** Кілометрів у тисячній градуса. */
const KM = 0.11132;
/** Поруч із ними є земля, якої немає в списку: Білорусь, Росія, Косово, Андорра. «Майже на березі» там може бути вже в іншій країні. */
const EDGED = new Set<Land>(['UA', 'PL', 'LT', 'LV', 'EE', 'FI', 'NO', 'GE', 'TR', 'RS', 'ME', 'AL', 'MK', 'ES', 'FR', 'IT']);

export type Spot = {
  code: Land | null;
  /** Точка справді в цій країні, а не десь біля її межі. */
  firm: boolean;
  /** Кілометри до найближчої іншої країни зі списку. */
  edge: number;
};

/** Країна разом із тим, наскільки далеко до чужої землі: біля межі мапа може помилитись. */
export function spotAt(lat: number, lon: number): Spot {
  const x = lon * 1000;
  const y = lat * 1000;
  const squeeze = Math.cos((lat * Math.PI) / 180);
  const code = countryAt(lat, lon);
  let firm = code !== null && !EDGED.has(code);
  let best = Infinity;
  for (const l of read()) {
    if (l.code === code) {
      firm ||= inside(l.ring, x, y);
      continue;
    }
    // Контури, до яких і найближчий кут далі за знайдене, не перебираємо.
    const dx = Math.max(l.x0 - x, x - l.x1, 0) * squeeze;
    const dy = Math.max(l.y0 - y, y - l.y1, 0);
    if (Math.hypot(dx, dy) < best) best = Math.min(best, inside(l.ring, x, y) ? 0 : distance(l.ring, x, y, squeeze));
  }
  return { code, firm, edge: best * KM };
}
