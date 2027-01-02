import { country } from '@/data/countries';
import { CROSSINGS, type Crossing, crossing } from '@/data/crossings';
import { type Day, toDay } from '@/lib/dates';
import { dayMonth } from '@/lib/uk';
import type { QueueSession } from './changes';
import { isObj } from './read';
import type { Place } from './scan';
import { currentTrip, nextTrip, type Traveler, type Trip, tripsOf, tripStart } from './travel';
import { countryAt } from './where';

/** iPhone стежить щонайбільше за двадцятьма місцями на застосунок. */
export const MAX_ZONES = 20;
/** Метри від пункту. Координати відомі з похибкою до двох кілометрів, тож менше коло могло б його не накрити. */
export const RADIUS = 2000;

/** Кілометри між двома точками. На таких відстанях Земля майже пласка. */
const apart = (a: Place, b: Place) =>
  Math.hypot((b.lon - a.lon) * 111.32 * Math.cos(((a.lat + b.lat) * Math.PI) / 360), (b.lat - a.lat) * 111.32);

type Pick = {
  at: Place | null;
  trips: readonly Trip[];
  me: Traveler;
  today: Day;
  /** Пункти, де людина вже стояла в черзі. */ used?: readonly string[];
};

/** Двадцять пунктів, біля яких людина найімовірніше опиниться: поруч із нею, на її дорозі й найлюдніші. */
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

/** Що застосунок пам'ятає між подіями. Лежить лише в телефоні. */
export type Fences = {
  /** За чим стежимо. */
  zones: string[];
  /** Коли зони поставлено. */
  armedAt: number;
  /** У яких зонах людина зараз, відколи і з якого боку прийшла. */
  inside: Record<string, { at: number; from: Side | null }>;
  /** Про що й коли вже питали. */
  said: Partial<Record<'near' | 'in' | 'out', { id: string; at: number }>>;
  /** Дні, коли людина була біля пункту. */
  visits: Record<string, Day[]>;
};
export const newFences = (): Fences => ({ zones: [], armedAt: 0, inside: {}, said: {}, visits: {} });

export const arm = (state: Fences, zones: string[], at: number): Fences => ({
  ...state,
  zones,
  armedAt: at,
  inside: Object.fromEntries(Object.entries(state.inside).filter(([id]) => zones.includes(id))),
});

/** Стан із диска. Зіпсоване відкидаємо: найгірше, що станеться, це одне зайве питання. */
export function readFences(raw: string | null): Fences {
  try {
    const x: unknown = JSON.parse(raw ?? '');
    if (isObj(x) && Array.isArray(x.zones) && typeof x.armedAt === 'number' && isObj(x.inside) && isObj(x.said) && isObj(x.visits))
      return x as Fences;
  } catch {
    // Починаємо спочатку.
  }
  return newFences();
}

export type FenceEvent = { id: string; kind: 'enter' | 'exit'; at: number; /** Де телефон тепер, якщо він це знає. */ place: Place | null };
export type FenceContext = { trips: readonly Trip[]; me: Traveler; today: Day; queue: QueueSession | null };
/** Одне питання на екрані блокування. Дотик веде за `href`, а записує завжди людина. */
export type Word = { id: string; title: string; body: string; href: string };
type Outcome = { state: Fences; say: Word | null };

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** Одразу після встановлення iPhone розповідає про кожну зону: це не події. */
const SETTLE = MIN;
/** Про той самий пункт і той самий перетин удруге не питаємо шість годин. */
const QUIET = 6 * HOUR;
/** Після питання в одного пункту сусідній мовчить годину. */
const NEIGHBOUR = HOUR;
/** Якщо телефон не знає, де він, менша зупинка на кордон не схожа. */
const LINGER = 20 * MIN;
/** Хто за два тижні був тут три різні дні й нікуди не поїхав, той живе поруч. */
const WEEKS = 14;
const LOCAL = 3;
/** Скільки днів тому міг бути записаний виїзд, щоб варто було його звірити. */
const LATE = 7;

export function onFence(state: Fences, event: FenceEvent, context: FenceContext): Outcome {
  const c = crossing(event.id);
  if (!c) return { state, say: null };
  return event.kind === 'enter' ? enter(state, c, event, context) : exit(state, c, event, context);
}

function visit(state: Fences, id: string, { today }: FenceContext, nights: number): Fences['visits'] {
  const days = new Set((state.visits[id] ?? []).filter((d) => d > today - WEEKS));
  for (let d = today - nights; d <= today; d++) days.add(d);
  return { ...state.visits, [id]: [...days].sort((a, b) => a - b).slice(-WEEKS) };
}

function livesNear(state: Fences, id: string, { trips, me, today }: FenceContext): boolean {
  if ((state.visits[id]?.length ?? 0) < LOCAL) return false;
  const lately = (d: Day) => d > today - WEEKS && d <= today;
  return !tripsOf([...trips], me).some((t) => lately(tripStart(t)) || (t.end !== null && lately(toDay(t.end))));
}

function enter(state: Fences, c: Crossing, { at, place }: FenceEvent, context: FenceContext): Outcome {
  if (state.inside[c.id]) return { state, say: null };
  const from = place && sideOf(c, place);
  const next: Fences = { ...state, visits: visit(state, c.id, context, 0), inside: { ...state.inside, [c.id]: { at, from } } };
  const asked = state.said.near;
  const hush =
    at - state.armedAt < SETTLE ||
    context.queue !== null ||
    livesNear(next, c.id, context) ||
    (asked !== undefined && at - asked.at < (asked.id === c.id ? QUIET : NEIGHBOUR));
  if (hush) return { state: next, say: null };
  const home = from ? from === 'home' : !currentTrip([...context.trips], context.me, context.today);
  return {
    state: { ...next, said: { ...next.said, near: { id: c.id, at } } },
    say: {
      id: 'fence-near',
      title: `Ти біля пункту «${home ? c.ua : c.foreign}»`,
      body: 'Засікти чергу? Потім буде видно, скільки часу вона забрала.',
      href: `/crossing/${c.id}`,
    },
  };
}

function exit(state: Fences, c: Crossing, { at, place }: FenceEvent, context: FenceContext): Outcome {
  const was = state.inside[c.id];
  // iPhone каже «вийшли» і про зони, у яких людини не було.
  if (!was) return { state, say: null };
  const { [c.id]: _, ...inside } = state.inside;
  const next: Fences = { ...state, inside, visits: visit(state, c.id, context, Math.round((at - was.at) / DAY)) };
  const silent: Outcome = { state: next, say: null };

  const { trips, me, today } = context;
  const abroad = currentTrip([...trips], me, today) !== undefined;
  const to = place && sideOf(c, place);
  if (to !== null && to === was.from) return silent;
  if (to === null && (at - was.at < LINGER || livesNear(next, c.id, context))) return silent;

  const kind = to === null ? (abroad ? 'out' : 'in') : to === 'away' ? 'in' : 'out';
  const asked = state.said[kind];
  if (asked && at - asked.at < QUIET) return silent;
  const say = (title: string, body: string, href = `/stamp?kind=${kind}&crossing=${c.id}`): Outcome => ({
    state: { ...next, said: { ...next.said, [kind]: { id: c.id, at } } },
    say: { id: `fence-${kind}`, title, body, href },
  });

  if (to === null) return say('Кордон уже позаду?', 'Якщо так, постав штамп. Один дотик, і поїздку записано.');
  if (to === 'away')
    return abroad
      ? silent
      : say(`Схоже, ти вже ${country(c.country).in.replace(/^у /, 'в ')}`, 'Поставити штамп? Один дотик, і поїздку записано.');
  if (abroad) return say('Схоже, ти вже в Україні', 'Поставити штамп про виїзд? Один дотик, і поїздку закрито.');
  // У записах людина вдома вже кілька днів, а кордон перетнула щойно.
  const late = tripsOf([...trips], me)
    .filter((t) => t.end !== null && toDay(t.end) < today && toDay(t.end) >= today - LATE)
    .sort((a, b) => toDay(b.end!) - toDay(a.end!))[0];
  if (was.from !== 'away' || !late) return silent;
  return say(
    'Схоже, ти вже в Україні',
    `Виїзд записано на ${dayMonth(toDay(late.end!))}. Звір день, від нього залежить рахунок.`,
    `/trip?id=${late.id}`,
  );
}
