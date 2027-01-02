import { CROSSINGS, type Crossing } from '@/data/crossings';
import type { Day } from '@/lib/dates';
import type { Place } from './scan';
import { currentTrip, nextTrip, type Traveler, type Trip, tripsOf } from './travel';
import { countryAt } from './where';

/** iPhone стежить щонайбільше за двадцятьма колами на застосунок. Одне з них ходить за самим телефоном. */
export const MAX_ZONES = 19;
/** Метри від пункту. Координати відомі з похибкою до двох кілометрів, тож менше коло могло б його не накрити. */
export const RADIUS = 2000;

/** Кілометри між двома точками. На таких відстанях Земля майже пласка. */
export const apart = (a: Place, b: Place) =>
  Math.hypot((b.lon - a.lon) * 111.32 * Math.cos(((a.lat + b.lat) * Math.PI) / 360), (b.lat - a.lat) * 111.32);

type Pick = {
  at: Place | null;
  trips: readonly Trip[];
  me: Traveler;
  today: Day;
  /** Пункти, де людина вже стояла в черзі. */ used?: readonly string[];
};

/** Пункти, біля яких людина найімовірніше опиниться: поруч із нею, на її дорозі й найлюдніші. */
export function pickZones({ at, trips, me, today, used = [] }: Pick): string[] {
  const own = tripsOf([...trips], me);
  const been = new Set([...used, ...own.map((t) => t.crossingId)]);
  const ahead = [currentTrip([...trips], me, today), nextTrip([...trips], me, today)];
  const scored = CROSSINGS.map((c) => {
    const far = at ? apart(at, c) : Infinity;
    const near = far <= 50 ? 8 : far <= 150 ? 4 : far <= 300 ? 1 : 0;
    const planned = ahead.some((t) => t?.crossingId === c.id) ? 10 : ahead.some((t) => t?.country === c.country) ? 3 : 0;
    return { id: c.id, far, score: c.load + near + planned + (been.has(c.id) ? 4 : 0) };
  });
  const best = new Set(
    scored
      .sort((a, b) => b.score - a.score || a.far - b.far || 0)
      .slice(0, MAX_ZONES)
      .map((s) => s.id),
  );
  // Порядок завжди той самий: якщо набір не змінився, зони не треба переставляти.
  return CROSSINGS.filter((c) => best.has(c.id)).map((c) => c.id);
}

export type Side = 'home' | 'away';

/** Далі від пункту вистачає мапи країн, ближче вона помиляється на кілька кілометрів. */
const MAP_FROM = 10;
/** Майже вздовж кордону: з якого боку людина, вже не сказати. */
const VAGUE = 0.2;

/** Куди від пункту дивиться сусідня країна: одиничний вектор на схід і на північ. */
const outward = new Map<string, readonly [number, number]>();
function away(c: Crossing): readonly [number, number] {
  const known = outward.get(c.id);
  if (known) return known;
  let [x, y] = [0, 0];
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    const code = countryAt(
      c.lat + (Math.sin(a) * MAP_FROM) / 111.32,
      c.lon + (Math.cos(a) * MAP_FROM) / (111.32 * Math.cos((c.lat * Math.PI) / 180)),
    );
    const sign = code === null ? 0 : code === 'UA' ? -1 : 1;
    x += sign * Math.cos(a);
    y += sign * Math.sin(a);
  }
  const size = Math.hypot(x, y) || 1;
  const fresh = [x / size, y / size] as const;
  outward.set(c.id, fresh);
  return fresh;
}

/** З якого боку кордону людина біля цього пункту. null: не вгадуємо. */
export function sideOf(c: Crossing, place: Place): Side | null {
  const far = apart(c, place);
  if (far > MAP_FROM) {
    const code = countryAt(place.lat, place.lon);
    return code === null ? null : code === 'UA' ? 'home' : 'away';
  }
  const [x, y] = away(c);
  const cos = (((place.lon - c.lon) * Math.cos((c.lat * Math.PI) / 180) * x + (place.lat - c.lat) * y) * 111.32) / (far || 1);
  return Math.abs(cos) < VAGUE ? null : cos > 0 ? 'away' : 'home';
}
