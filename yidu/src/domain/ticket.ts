import type { Land } from '@/data/towns';
import { type CountryCode, isSchengen } from '@/data/countries';
import type { Day } from '@/lib/dates';
import { type Leg as Bare, type Place, readRoute, type Stay, tidy } from './ticket-legs';
import { scan } from './ticket-scan';
import type { Transport } from './travel';

export type { Place, Stay } from './ticket-legs';
export type Leg = Bare & { carrier?: string; transport?: Transport };

export type Ticket = {
  /** Відрізки дороги по порядку. */
  legs: Leg[];
  /** Бронювання житла. */
  stay?: Stay;
  carrier?: string;
  transport?: Transport;
  /** Року на квитку не було, його вибрали ми. */
  guessed: boolean;
};

/**
 * Читає квиток. Кожен документ це один або кілька варіантів того самого тексту: PDF можна прочитати рядками
 * або колонками, і який порядок правильний, видно лише зі змісту. null: на дорогу це не схоже.
 */
export function readTicket(documents: readonly (string | readonly string[])[], today: Day): Ticket | null {
  const read = documents.flatMap((doc): Ticket[] => {
    const ways = (typeof doc === 'string' ? [doc] : doc).map((text) => {
      const found = scan(text, today);
      return { ...found, route: readRoute(found) };
    });
    const { carrier, transport, route } = ways.reduce((a, b) => (b.route.score > a.route.score ? b : a));
    if (!route.legs.length && !route.stay) return [];
    const by = { ...(carrier && { carrier }), ...(transport && { transport }) };
    return [{ legs: route.legs.map((l) => ({ ...l, ...by })), stay: route.stay, ...by, guessed: route.guessed }];
  });
  if (!read.length) return null;
  const main = read.find((t) => t.legs.length) ?? read[0];
  return { ...main, legs: tidy(read.flatMap((t) => t.legs)), stay: read.find((t) => t.stay)?.stay, guessed: read.some((t) => t.guessed) };
}

export type Draft = {
  /** Куди: країна поїздки. null: на квитку її не видно. */
  country: CountryCode | null;
  town?: string;
  /** День в'їзду й день виїзду. null: на квитку їх немає. */
  start: Day | null;
  end: Day | null;
  transport?: Transport;
  /** Туди, туди й назад, лише додому, житло або дорога Україною. */
  way: 'there' | 'both' | 'home' | 'stay' | 'inside';
  /** Кордон міг бути будь-якого з цих двох днів. Рахуємо так, щоб днів вийшло більше, а не менше. */
  nightIn?: [Day, Day];
  nightOut?: [Day, Day];
  /** Країни, де лише пересадка, і країни, де спинялись, але довше були деінде. */
  via: CountryCode[];
  also: CountryCode[];
  /** Дорога починається не в Україні. */
  from?: Place;
};

const abroad = (place: Place | undefined): CountryCode | undefined => (place && place.land !== 'UA' ? place.land : undefined);
const span = (from: Day | undefined, to: Day | undefined): [Day, Day] | undefined =>
  from !== undefined && to !== undefined && to > from ? [from, to] : undefined;

/** Пересадка: довше за день це вже перебування. */
const STOP = 1;

/** Де зупинялись і скільки: від приїзду до наступного виїзду. Мета там, де найдовше. */
function route(legs: readonly Leg[]) {
  const origin = legs[0]?.from;
  const last = legs.at(-1)?.to;
  const home = last !== undefined && (last.land === 'UA' || (legs.length > 1 && last.land === origin?.land));
  const visits = legs.flatMap((leg, at) => {
    const next = legs[at + 1];
    if (!leg.to || !abroad(leg.to) || (!next && home)) return [];
    const since = leg.arrive ?? leg.depart;
    const until = next?.depart ?? next?.arrive;
    return [{ at, place: leg.to, days: !next ? Infinity : since === undefined || until === undefined ? 0 : until - since }];
  });
  return { origin, home, visits, goal: visits.length ? visits.reduce((a, b) => (b.days > a.days ? b : a)) : undefined };
}

/** Дві половини паперового квитка: дорога туди й дорога назад. */
export function halvesOf({ legs }: Ticket): { there: Leg[]; back: Leg[] } {
  const { home, goal } = route(legs);
  const turn = !home ? legs.length : goal ? goal.at + 1 : 0;
  return { there: legs.slice(0, turn), back: legs.slice(turn) };
}

/** Що з квитка йде в поїздку: країна, день в'їзду і день виїзду. */
export function draftOf({ legs, stay, transport }: Ticket): Draft {
  if (!legs.length)
    return {
      country: abroad(stay?.place) ?? null,
      town: abroad(stay?.place) && stay?.place?.town,
      start: stay?.from ?? null,
      end: stay?.to ?? null,
      way: 'stay',
      via: [],
      also: [],
    };
  const first = legs[0];
  const last = legs[legs.length - 1];
  const { origin, home, visits, goal: turn } = route(legs);
  const from = abroad(origin) ? origin : undefined;
  const base = { via: [], also: [], ...(transport && { transport }), ...(from && { from }) };
  const known = legs.flatMap((l) => [l.from, l.to]).filter((p): p is Place => p !== undefined);
  if (known.length && known.every((p) => p.land === 'UA'))
    return { ...base, country: null, start: first.depart ?? first.arrive ?? null, end: null, way: 'inside' };

  const goal = turn?.place ?? (home ? origin : undefined);
  const country = abroad(goal) ?? null;
  const way = !home ? 'there' : turn ? 'both' : 'home';

  // Шенген рахує дні разом, тож межа поїздки це його межа. Хто вже всередині, тому межа країна.
  const zone = (land: Land) => (land !== 'UA' && isSchengen(land) ? 'schengen' : land);
  const inner = origin && goal && zone(origin.land) === zone(goal.land) && way !== 'home';
  const inside = (p: Place | undefined) => !!p && !!goal && (inner ? p.land === goal.land : zone(p.land) === zone(goal.land));
  const into =
    way === 'home' ? undefined : (legs.find((l) => inside(l.to) && !inside(l.from)) ?? legs.find((l) => l.depart !== undefined) ?? first);
  const out = way === 'there' ? undefined : legs.findLast((l) => inside(l.from) && !inside(l.to));
  const fly = (l: Leg | undefined) => l?.transport === 'plane';
  const second = !home && legs.length > 1 && !known.length ? last.depart : undefined;
  const end = (fly(out) ? (out?.depart ?? out?.arrive) : (out?.arrive ?? out?.depart)) ?? second ?? null;
  const others = (here: (days: number) => boolean) => [
    ...new Set(visits.flatMap(({ place, days }) => (abroad(place) !== country && here(days) ? [place.land as CountryCode] : []))),
  ];
  return {
    ...base,
    country,
    town: goal?.town,
    start: (fly(into) ? (into?.arrive ?? into?.depart) : (into?.depart ?? into?.arrive)) ?? null,
    // Квиток лише туди, а житло заброньовано до певного дня: цей день і є найкраща відповідь.
    end: end ?? (stay?.to !== undefined && stay.place && abroad(stay.place) === country ? stay.to : null),
    transport: (into ?? out)?.transport ?? transport,
    way,
    nightIn: fly(into) ? undefined : span(into?.depart, into?.arrive),
    nightOut: fly(out) ? undefined : span(out?.depart, out?.arrive),
    via: others((days) => days <= STOP),
    also: others((days) => days > STOP),
  };
}

/** Чи обидва документи про одну поїздку: дорога туди й назад або дорога й житло. Інакше новий квиток замінює попередній. */
export function belongs(a: Draft, b: Draft): boolean {
  const way = (kind: Draft['way']) => [a, b].find((d) => d.way === kind);
  const [there, home, stay] = [way('there'), way('home'), way('stay')];
  if (there && home) return there.end === null && (there.start === null || home.end === null || home.end >= there.start);
  const road = there ?? way('both');
  if (!stay || !road || stay.start === null) return false;
  const fits = road.start === null || (stay.start >= road.start && stay.start <= road.start + STOP + 1);
  return fits && (road.country === null || stay.country === null || road.country === stay.country);
}
