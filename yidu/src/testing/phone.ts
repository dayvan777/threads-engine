import { crossing } from '@/data/crossings';
import type { Data } from '@/domain/changes';
import { dismiss, type FenceContext, type Fences, type Fix, LEASH, newFences, onFence, type Outcome, type Word } from '@/domain/fences';
import { type Pass, recordPocket } from '@/domain/pocket';
import { RADIUS } from '@/domain/zones';
import { toISO } from '@/lib/dates';

const MIN = 60_000;
const DAY = 86_400_000;

/** «25 08:30»: грудень 2026 за київським годинником, узимку це UTC+2. */
export const kyiv = (text: string): number => {
  const [day, hour, minute] = text.split(/[ :]/).map(Number);
  return Date.UTC(2026, 11, day, hour - 2, minute);
};
const clock = (at: number) => new Date(at + 120 * MIN).toISOString().slice(8, 16).replace('T', ' ');

export type Spot = readonly [lat: number, lon: number];
type Span = readonly [from: string, to: string];

export type Journey = {
  /** Де телефон і коли. Між точками їде рівно. */
  road: readonly (readonly [time: string, spot: Spot])[];
  data: Data;
  /** Записувати самостійно. */
  write?: boolean;
  /** Телефон вимкнено. */
  off?: readonly Span[];
  /** Телефон не знає, де він. */
  blind?: readonly Span[];
  /** Видно лише вишки: місце з похибкою у вісім кілометрів. */
  rough?: readonly Span[];
  /** Телефон помиляється: скажімо, GPS підмінено під час тривоги. */
  fooled?: readonly (readonly [from: string, to: string, spot: Spot])[];
  /** Коли людина відкривала застосунок. */
  opens?: readonly string[];
  /** Що людина зробила руками. */
  hands?: readonly (readonly [time: string, change: (data: Data) => Data])[];
  /** Що людина відповідає на питання, щойно його побачила. null: «ні, помилка», undefined: ще не бачила. */
  reply?: (word: Word, at: number, data: Data) => Data | null | undefined;
};

const km = (a: Spot, b: Spot) => Math.hypot((b[1] - a[1]) * 111.32 * Math.cos(((a[0] + b[0]) * Math.PI) / 360), (b[0] - a[0]) * 111.32);

/**
 * Телефон, який їде дорогою й поводиться, як iPhone: стежить за колами, будить застосунок на вході й виході,
 * а після кожного переставляння зон розповідає про кожну наново. Крок одна хвилина.
 */
export function travel({
  road,
  data: first,
  write = false,
  off = [],
  blind = [],
  rough = [],
  fooled = [],
  opens = [],
  hands = [],
  reply,
}: Journey) {
  let data = first;
  let state: Fences = newFences();
  const wait: { for: Outcome['later'] } = { for: null };
  let inside = new Set<string>();
  let wakes = 0;
  const said: string[] = [];
  const wrote: string[] = [];
  const cards: (string | null)[] = [];
  const passes: Pass[] = [];
  const replied = new Set<number>();

  const way = road.map(([time, spot]) => ({ at: kyiv(time), spot }));
  const during = ([from, to]: readonly [from: string, to: string, ...rest: unknown[]]) => {
    const [a, b] = [kyiv(from), kyiv(to)];
    return (at: number) => at >= a && at < b;
  };
  const dead = off.map(during);
  const lost = blind.map(during);
  const vague = rough.map(during);
  const lies = fooled.map((f) => ({ on: during(f), spot: f[2] }));
  const spotAt = (at: number): Spot => {
    const lie = lies.find((l) => l.on(at));
    if (lie) return lie.spot;
    const i = way.findIndex((w) => w.at > at);
    if (i <= 0) return way[i === 0 ? 0 : way.length - 1].spot;
    const [a, b] = [way[i - 1], way[i]];
    const share = (at - a.at) / (b.at - a.at);
    return [a.spot[0] + (b.spot[0] - a.spot[0]) * share, a.spot[1] + (b.spot[1] - a.spot[1]) * share];
  };
  const fixAt = (at: number): Fix | null => {
    if (lost.some((on) => on(at))) return null;
    const [lat, lon] = spotAt(at);
    return { lat, lon, acc: vague.some((on) => on(at)) ? 8 : 0.1 };
  };
  const circles = (): { id: string; spot: Spot; radius: number }[] => [
    ...state.zones.map((id) => ({ id, spot: [crossing(id)!.lat, crossing(id)!.lon] as const, radius: RADIUS })),
    ...(state.leash ? [{ id: LEASH, spot: [state.leash.lat, state.leash.lon] as const, radius: state.leash.radius }] : []),
  ];

  const contextAt = (at: number): FenceContext => ({
    trips: data.trips,
    me: data.travelers.find((t) => t.id === data.activeId)!,
    today: Math.floor((at + 120 * MIN) / DAY),
    queue: null,
    write,
  });
  /** Відповісти можна лише в застосунку, тож заразом він і роззирнеться. */
  const hear = (word: Word, at: number) => {
    const next = reply?.(word, at, data);
    if (next === undefined) return;
    if (next) data = next;
    else state = dismiss(state, contextAt(at));
    replied.add(at + MIN);
  };

  const happen = (id: string, kind: 'enter' | 'exit' | 'look', at: number, depth = 0) => {
    if (depth > 8) throw new Error(`Зони переставляються по колу: ${clock(at)}`);
    const out = onFence(state, { id, kind, at, place: fixAt(at) }, contextAt(at));
    state = out.state;
    if (out.drop) wait.for = null;
    if (out.later) wait.for = out.later;
    if (out.write) {
      data = recordPocket(data, [data.activeId], out.write);
      passes.push(...out.write);
      wrote.push(...out.write.map((p) => `${clock(at)} ${p.kind} ${p.country} ${toISO(p.on).slice(8)}${p.doubt ? '?' : ''}`));
    }
    if (out.say && kind !== 'look') said.push(`${clock(at)} ${out.say.title}`);
    if (out.say) hear(out.say, at);
    if (!out.arm) return;
    // Одразу після встановлення iPhone каже про кожне коло, всередині людина чи ні.
    const spot = spotAt(at);
    const now = circles().map((c) => ({ id: c.id, within: km(c.spot, spot) * 1000 <= c.radius }));
    inside = new Set(now.filter((c) => c.within).map((c) => c.id));
    for (const c of now) happen(c.id, c.within ? 'enter' : 'exit', at, depth + 1);
  };

  const open = new Set([road[0][0], ...opens].map(kyiv));
  const acts = new Map(hands.map(([time, change]) => [kyiv(time), change]));
  for (let at = way[0].at; at <= way[way.length - 1].at; at += MIN) {
    if (wait.for && wait.for.at <= at) {
      said.push(`${clock(wait.for.at)} ${wait.for.word.title}`);
      hear(wait.for.word, at);
      wait.for = null;
    }
    const change = acts.get(at);
    if (change) data = change(data);
    if (dead.some((on) => on(at))) continue;
    if (replied.has(at)) happen(LEASH, 'look', at);
    if (open.has(at)) {
      happen(LEASH, 'look', at);
      cards.push(state.ask && state.ask.word.title);
    }
    const spot = spotAt(at);
    for (const c of circles()) {
      const now = km(c.spot, spot) * 1000 <= c.radius;
      if (now === inside.has(c.id)) continue;
      if (now) inside.add(c.id);
      else inside.delete(c.id);
      wakes++;
      happen(c.id, now ? 'enter' : 'exit', at);
    }
  }
  return { said, wrote, passes, cards, wakes, state, data };
}
