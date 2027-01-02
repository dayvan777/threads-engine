import { type CountryCode, isSchengen } from '@/data/countries';
import { addMonths, type Day, type ISODate, toDay, toISO } from '@/lib/dates';
import {
  assessTrip,
  type Assessment,
  earliestStart,
  lastWhere,
  LIMIT,
  longestStays,
  maxStay,
  mergeStays,
  NO_LIMIT,
  overstay,
  type Stay,
  usedOn,
  violations,
  WINDOW,
} from './schengen';

/** Тимчасовий захист, посвідка або віза D. Дні в країні документа не входять у «90 зі 180», дні в решті країн входять. */
export type Permit = {
  kind: 'protection' | 'residence';
  country: CountryCode;
  /** Перший і останній день дії. Без дати цей край не обмежений: дні поза строком рахуються, як за безвізом. */
  since?: ISODate;
  until?: ISODate;
};

/** Підстава, на якій людина перебуває в Шенгені. */
export type Status = { kind: 'visaFree' } | Permit;

export type Passport = { issued?: ISODate; expires?: ISODate };

export type Traveler = {
  id: string;
  name: string;
  child: boolean;
  status: Status;
  /** Інші документи, які діяли раніше або діють поруч: захист в одній країні, а потім посвідка в іншій. */
  earlier?: Permit[];
  passport: Passport;
};

export type Transport = 'bus' | 'car' | 'foot' | 'train' | 'plane';

export type Trip = {
  id: string;
  travelerIds: string[];
  country: CountryCode;
  /** День в'їзду. */
  start: ISODate;
  /** День виїзду. null: людина ще там. */
  end: ISODate | null;
  /** Дати записано з пам'яті: рахуємо за ними, але просимо уточнити. */
  rough?: boolean;
  transport?: Transport;
  /** Пункт пропуску, через який їдуть туди. */
  crossingId?: string;
};

export const tripStart = (t: Trip): Day => toDay(t.start);
/** Поїздка без дати виїзду триває щонайменше до сьогодні. */
export const tripEnd = (t: Trip, now: Day): Day => (t.end ? toDay(t.end) : Math.max(now, toDay(t.start)));

/** Усі документи людини: теперішній перший. */
export const permitsOf = ({ status, earlier = [] }: Pick<Traveler, 'status' | 'earlier'>): Permit[] =>
  status.kind === 'visaFree' ? earlier : [status, ...earlier];
const term = ({ since, until }: Permit): Stay => ({ start: since ? toDay(since) : -Infinity, end: until ? toDay(until) : Infinity });

/** Коли документи людини знімають дні в цій країні з рахунку. */
const freeIn = (code: CountryCode, traveler: Traveler): Stay[] =>
  permitsOf(traveler)
    .filter((p) => p.country === code)
    .map(term);

/** Частини перебування в країні, які входять у «90 зі 180» цієї людини. */
export function countedParts(code: CountryCode, traveler: Traveler, stay: Stay): Stay[] {
  if (!isSchengen(code)) return [];
  return freeIn(code, traveler).reduce(
    (parts, free) =>
      parts
        .flatMap((s) => [
          { start: s.start, end: Math.min(s.end, free.start - 1) },
          { start: Math.max(s.start, free.end + 1), end: s.end },
        ])
        .filter((s) => s.end >= s.start && s.start < Infinity),
    [stay],
  );
}

/** Скільки з цих днів у цій країні рахується цій людині. */
export const countedDays = (code: CountryCode, traveler: Traveler, stay: Stay): number =>
  countedParts(code, traveler, stay).reduce((sum, s) => sum + s.end - s.start + 1, 0);

/** Чи рахується хоч один. */
export const countsFor = (code: CountryCode, traveler: Traveler, stay: Stay): boolean => countedDays(code, traveler, stay) > 0;

/** Документи, які діють цього дня: спершу теперішній, потім решта. */
export const permitsOn = (traveler: Traveler, day: Day): Permit[] =>
  permitsOf(traveler).filter((p) => term(p).start <= day && term(p).end >= day);

/** Чи діє цього дня захист або посвідка країни Шенгену: з таким документом вимоги до паспорта на кордоні інші. */
export const permitOn = (traveler: Traveler, day: Day): boolean => permitsOn(traveler, day).some((p) => isSchengen(p.country));

export const tripsOf = (trips: readonly Trip[], traveler: Traveler): Trip[] => trips.filter((t) => t.travelerIds.includes(traveler.id));

/**
 * Де закінчується поїздка, якщо дивитись наперед до дня `by`: хто ще там, той там і лишається,
 * але не довше, ніж до наступної записаної поїздки. `own`: усі поїздки цієї людини.
 */
export function tripEndBy(trip: Trip, own: readonly Trip[], now: Day, by: Day): Day {
  const end = tripEnd(trip, now);
  if (trip.end !== null) return end;
  const next = Math.min(...own.map(tripStart).filter((d) => d > end));
  return Math.max(end, Math.min(by, next));
}

/** Поїздка, з якої людина ще не виїхала. Лише коли після сьогодні й до дня `by` її дні рахуються: тоді від виїзду залежить відповідь. */
const openTrip = (trips: readonly Trip[], traveler: Traveler, today: Day, by: Day): Trip | undefined =>
  by <= today
    ? undefined
    : tripsOf(trips, traveler).find(
        (t) => t.end === null && tripStart(t) <= today && countsFor(t.country, traveler, { start: today + 1, end: by }),
      );

/** Країни, звідки хтось із цих людей ще не виїхав: від цього залежить усе, що плануємо після сьогодні й до дня `by`. */
export const stillIn = (trips: readonly Trip[], travelers: readonly Traveler[], today: Day, by: Day): CountryCode[] => [
  ...new Set(travelers.flatMap((t) => openTrip(trips, t, today, by)?.country ?? [])),
];

/** Перебування, які входять у «90 зі 180» цієї людини. `by`: до якого дня вона лишається там, звідки ще не виїхала. */
export const countedStays = (trips: readonly Trip[], traveler: Traveler, now: Day, by: Day = now): Stay[] => {
  const own = tripsOf(trips, traveler);
  return own.flatMap((t) => countedParts(t.country, traveler, { start: tripStart(t), end: tripEndBy(t, own, now, by) }));
};

/** Скільки днів людина вже провела за кордоном у цих поїздках. Спільний день двох поїздок рахується раз. */
export const daysAway = (trips: readonly Trip[], now: Day): number =>
  mergeStays(trips.map((t) => ({ start: tripStart(t), end: Math.min(tripEnd(t, now), now) })).filter((s) => s.end >= s.start)).reduce(
    (sum, s) => sum + s.end - s.start + 1,
    0,
  );

export const currentTrip = (trips: readonly Trip[], traveler: Traveler, now: Day): Trip | undefined =>
  tripsOf(trips, traveler)
    .filter((t) => tripStart(t) <= now && tripEnd(t, now) >= now)
    .sort((a, b) => tripStart(b) - tripStart(a))[0];

export const nextTrip = (trips: readonly Trip[], traveler: Traveler, now: Day): Trip | undefined =>
  tripsOf(trips, traveler)
    .filter((t) => tripStart(t) > now)
    .sort((a, b) => tripStart(a) - tripStart(b))[0];

export type Verdict = 'go' | 'warn' | 'stop';

/** Скільки днів лишилось, щоб відповідь стала жовтою. */
export const WARN_AT = 14;

export type Overview = {
  state: Verdict;
  /**
   * Скільки днів поспіль можна бути, якщо в'їхати цього дня. Для того, хто вже там, скільки можна ще:
   * сам цей день уже у використаних, тому разом вони завжди дають 90.
   */
  days: number;
  /** Останній день, коли ще можна бути. */
  until: Day | null;
  used: number;
  /** Чи людина цього дня в Шенгені за записаними поїздками. */
  inside: boolean;
  /** Скільки днів уже понад ліміт. */
  over: number;
  /** Останній день у межах, якщо понад ліміт буде лише попереду: людина ще там і не виїжджає. */
  leaveBy: Day | null;
  /** Якщо зараз не можна: перший день, коли стане можна. null: чекати нема чого. */
  opensOn: Day | null;
  /** Що саме обмежує: правило 90/180 чи паспорт. */
  why: 'days' | 'passport';
};

export function overview(trips: readonly Trip[], traveler: Traveler, day: Day, now: Day): Overview {
  const own = tripsOf(trips, traveler);
  // Заплановане після обраного дня не повинно змінювати відповідь «скільки можна з цього дня».
  const past = countedStays(trips, traveler, now, day)
    .filter((s) => s.start <= day)
    .map((s) => ({ start: s.start, end: Math.min(s.end, day) }));
  const inside = past.some((s) => s.end === day);
  const used = usedOn(past, day);
  const over = overstay(past, day);
  const closed = { state: 'stop', days: 0, until: null, used, inside, over, leaveBy: null, opensOn: null } as const;
  if (over > 0) {
    const first = violations(past, now, day)[0];
    return { ...closed, leaveBy: first > now ? first - 1 : null, why: 'days' };
  }

  // Поїздка з датою виїзду могла початись сьогодні, а кордон іще попереду.
  const here = own.some(
    (t) =>
      countsFor(t.country, traveler, { start: day, end: day }) &&
      (t.end === null ? tripStart(t) <= now : tripStart(t) < now) &&
      tripEndBy(t, own, now, day) >= day,
  );
  const { limit, late } = passportRoom(traveler, day, now, here);
  if (limit === null) return { ...closed, why: 'passport' };

  const stay = maxStay(past, day);
  if (stay.until === null) {
    let opensOn: Day | null = null;
    // Рахуємо так, ніби людина виїхала цього дня.
    for (let d = day + 1; d <= day + 200 && opensOn === null; d++) if (maxStay(past, d).days > 0) opensOn = d;
    return { ...closed, opensOn, why: 'days' };
  }
  const until = Math.min(stay.until, limit);
  const days = until - day + (inside ? 0 : 1);
  return { ...closed, state: days <= WARN_AT || late ? 'warn' : 'go', days, until, why: until < stay.until ? 'passport' : 'days' };
}

export type Tally = {
  /** Поїздки, які ще у вікні 180 днів, від найстарішої. */
  rows: {
    trip: Trip;
    /** Скільки днів забрала. Спільних із давнішою поїздкою тут уже немає. */
    days: number;
    /** Чи рахуються тут дні взагалі. */
    counts: boolean;
    /** Перший і останній день, які рахуються; де дні не рахуються, то просто перший і останній у вікні. */
    start: Day;
    end: Day;
  }[];
  used: number;
  /** Скільки використаних днів повернеться, поки людина буде там. */
  back: number;
  /** 90 − used + back: відповідь за правилом, без паспорта. null: ліміт уже перевищено, різниця нічого не скаже. */
  left: number | null;
};

/** Звідки взялась відповідь `overview`: які поїздки забрали дні і скільки з них повернеться. */
export function tally(trips: readonly Trip[], traveler: Traveler, day: Day, now: Day): Tally {
  const own = tripsOf(trips, traveler);
  const used = new Set<Day>();
  const rows = own
    .map((trip) => ({ trip, start: Math.max(tripStart(trip), day - WINDOW + 1), end: Math.min(tripEndBy(trip, own, now, day), day) }))
    .filter((t) => t.end >= t.start)
    .sort((a, b) => tripStart(a.trip) - tripStart(b.trip))
    .map(({ trip, start, end }) => {
      const before = used.size;
      const parts = countedParts(trip.country, traveler, { start, end });
      for (const part of parts) for (let d = part.start; d <= part.end; d++) used.add(d);
      return { trip, days: used.size - before, counts: parts.length > 0, start: parts[0]?.start ?? start, end: parts.at(-1)?.end ?? end };
    });
  const { days, over, until } = overview(trips, { ...traveler, passport: {} }, day, now);
  const left = over > 0 || used.size > LIMIT ? null : days;
  return { rows, used: used.size, back: until === null || left === null ? 0 : left - (LIMIT - used.size), left };
}

export type PassportIssue =
  /** Паспорт має діяти щонайменше до цієї дати (три місяці після виїзду). */
  | { kind: 'expires'; needed: ISODate }
  /** Паспорт має бути виданий не раніше цієї дати (десять років до в'їзду). */
  | { kind: 'tooOld'; limit: ISODate };

export function checkPassport(passport: Passport, trip: Stay): PassportIssue[] {
  const issues: PassportIssue[] = [];
  const needed = addMonths(trip.end, 3);
  if (passport.expires && toDay(passport.expires) < needed) issues.push({ kind: 'expires', needed: toISO(needed) });
  const limit = addMonths(trip.start, -120);
  if (passport.issued && toDay(passport.issued) < limit) issues.push({ kind: 'tooOld', limit: toISO(limit) });
  return issues;
}

/** До якого дня цей паспорт дозволяє бути за безвізом. Infinity: не обмежує; null: з ним уже не в'їхати. */
export function passportLimit(passport: Passport, start: Day): Day | null {
  if (passport.issued && toDay(passport.issued) < addMonths(start, -120)) return null;
  if (!passport.expires) return Infinity;
  const expires = toDay(passport.expires);
  // «Мінус три місяці» і «плюс три місяці» не взаємні: 30 листопада плюс три місяці це 28 лютого.
  let last = addMonths(expires, -3) + 3;
  while (addMonths(last, 3) > expires) last--;
  return last < start ? null : last;
}

/** Скільки дозволяє паспорт. `late`: людина ще там, хоча тримісячного запасу вже нема. */
function passportRoom(traveler: Traveler, day: Day, now: Day, here: boolean): { limit: Day | null; late: boolean } {
  const { passport } = traveler;
  // Минуле паспортом не міряємо, а із захистом чи посвідкою правила інші.
  if (day < now || permitOn(traveler, day)) return { limit: Infinity, late: false };
  // Десять років від видачі дивились на в'їзді, тож того, хто вже там, вони не зачеплять.
  const limit = passportLimit(here ? { expires: passport.expires } : passport, day);
  if (limit !== null || !here) return { limit, late: false };
  const expires = toDay(passport.expires!);
  return { limit: expires < day ? null : expires, late: true };
}

export type PlanInput = {
  trips: readonly Trip[];
  travelers: readonly Traveler[];
  country: CountryCode;
  start: Day;
  end: Day;
  today: Day;
  /** В'їзд уже відбувся: на кордоні пустили. Якщо не сказано, так вважаємо з наступного дня після початку. */
  entered?: boolean;
  /** Під час редагування стара версія поїздки не враховується. */
  exceptTripId?: string;
};

/** `ok` і `overBy` кажуть лише про дні; `lastGood` враховує ще й паспорт. */
export type PersonCheck = Assessment & {
  traveler: Traveler;
  /** Чи входять дні цієї поїздки у «90 зі 180» цієї людини. */
  counts: boolean;
  /**
   * Людина ще в іншій поїздці без дати виїзду, і від цього залежить відповідь: звідти треба виїхати до дня `by`.
   * Коли днів не вистачає навіть так, `by` це сьогодні. `now`: сьогодні й є останній такий день.
   */
  leave: { trip: Trip; by: Day; now: boolean } | null;
  passport: PassportIssue[];
  /** З таким паспортом за безвізом не пустять. */
  refused: boolean;
  /** Записана поїздка, з якою перетинаються дати. */
  overlaps: Trip | null;
  /** Пізніша поїздка, на яку через цю вже не вистачить днів. */
  spoils: Trip | null;
};

export type PlanCheck = {
  /** Усім вистачає днів, і паспорт нікого не зупинить. */
  ok: boolean;
  people: PersonCheck[];
  /** До якого дня можна бути всім разом; null, якщо комусь не можна навіть в'їхати. */
  lastGood: Day | null;
  /** Найближчий день, з якого вміщається поїздка такої ж довжини для всіх. */
  shiftTo: Day | null;
};

/**
 * Чи вміщається поїздка в дні однієї людини. Якщо вона ще десь у Шенгені, відповідь залежить від дня,
 * коли вона звідти виїде: рахуємо найпізніший, з яким план іще вдається.
 */
function assessFor(
  trips: readonly Trip[],
  traveler: Traveler,
  country: CountryCode,
  trip: Stay,
  today: Day,
): Assessment & Pick<PersonCheck, 'leave'> {
  const parts = countedParts(country, traveler, trip);
  const leaving = (by: Day) => assessTrip(countedStays(trips, traveler, today, by), trip, parts);
  const best = leaving(today);
  const eve = trip.start - 1;
  const here = openTrip(trips, traveler, today, eve);
  if (!here) return { ...best, leave: null };
  if (!best.ok) return { ...best, leave: { trip: here, by: today, now: true } };
  // Довше, ніж дозволяє сам ліміт, там не лишаються.
  const most = lastWhere(today, eve, (by) => violations(countedStays(trips, traveler, today, by), today, by).length === 0);
  const by = lastWhere(today, most, (day) => leaving(day).ok);
  return { ...leaving(by), leave: by < most ? { trip: here, by, now: by === today } : null };
}

/** Що скажуть про паспорт на в'їзді. */
function passportAt(
  traveler: Traveler,
  country: CountryCode,
  trip: Stay,
  today: Day,
  entered: boolean,
): Pick<PersonCheck, 'passport' | 'refused'> {
  // Хто вже там, того на в'їзді пустили: лишається стежити за тримісячним запасом. Минуле не перевіряємо.
  const passport = trip.end < today ? [] : checkPassport(entered ? { expires: traveler.passport.expires } : traveler.passport, trip);
  // З документом про захист або посвідкою і поза Шенгеном правила інші: там лише попереджаємо.
  return { passport, refused: passport.length > 0 && !entered && isSchengen(country) && !permitOn(traveler, trip.start) };
}

export function checkPlan({ trips, travelers, country, start, end, today, entered = start < today, exceptTripId }: PlanInput): PlanCheck {
  const others = exceptTripId ? trips.filter((t) => t.id !== exceptTripId) : trips;
  const trip = { start, end };
  const length = end - start + 1;

  const people = travelers.map((traveler): PersonCheck => {
    const own = tripsOf(others, traveler);
    const assessment = assessFor(others, traveler, country, trip, today);
    const { passport, refused } = passportAt(traveler, country, trip, today, entered);
    const by = refused ? passportLimit(traveler.passport, start) : end;
    const lastGood = assessment.lastGood === null || by === null ? null : Math.min(assessment.lastGood, by);
    const bad = assessment.breaksLater;
    return {
      ...assessment,
      lastGood,
      traveler,
      counts: countsFor(country, traveler, trip),
      passport,
      refused,
      overlaps: own.find((t) => tripStart(t) < end && tripEnd(t, today) > start) ?? null,
      spoils: bad === null ? null : (own.find((t) => tripStart(t) <= bad && tripEnd(t, today) >= bad) ?? null),
    };
  });

  const ok = people.every((p) => p.ok && !p.refused);
  const lastGood = people.some((p) => p.lastGood === null) ? null : Math.min(end, ...people.map((p) => p.lastGood!));

  // Пізніші дати паспорт не врятують, він лише старіє.
  const later = ok || people.some((p) => p.refused) ? null : firstCommonStart(others, travelers, country, today, start, length);
  const stopped =
    later !== null && travelers.some((t) => passportAt(t, country, { start: later, end: later + length - 1 }, today, false).refused);
  return { ok, people, lastGood, shiftTo: stopped ? null : later };
}

export type PlanVerdict = {
  state: Verdict;
  /** Головна причина, чому відповідь не зелена. stay: треба вчасно виїхати звідти, де людина зараз. */
  why: 'days' | 'passport' | 'stay' | null;
  /** Кого це стосується. */
  who: Traveler[];
};

/** Одна відповідь на план, однакова на всіх екранах. */
export function planVerdict({ people, lastGood }: PlanCheck): PlanVerdict {
  const find = (test: (p: PersonCheck) => boolean) => people.filter(test).map((p) => p.traveler);
  const short = find((p) => !p.ok);
  const refused = find((p) => p.refused);
  // Коли разом не в'їхати й на день, без нового паспорта нічого не зрушить: про нього і кажемо першим.
  if (refused.length && (lastGood === null || short.length === 0)) return { state: 'stop', why: 'passport', who: refused };
  if (short.length) return { state: 'stop', why: 'days', who: short };
  const tied = find((p) => p.leave !== null);
  if (tied.length) return { state: 'warn', why: 'stay', who: tied };
  const doubt = find((p) => p.passport.length > 0);
  if (doubt.length) return { state: 'warn', why: 'passport', who: doubt };
  return { state: 'go', why: null, who: [] };
}

/** Відповідь на вже записану поїздку: для всіх, хто їде, і без неї самої у використаних днях. */
export function checkTrip(trip: Trip, { trips, travelers, today }: Pick<PlanInput, 'trips' | 'travelers' | 'today'>) {
  const start = tripStart(trip);
  const end = tripEnd(trip, today);
  const who = travelers.filter((t) => trip.travelerIds.includes(t.id));
  const entered = trip.end === null ? start <= today : start < today;
  const check = checkPlan({ trips, travelers: who, country: trip.country, start, end, today, entered, exceptTripId: trip.id });
  return { start, end, check, verdict: planVerdict(check) };
}

/** Перший день, з якого поїздка на `length` днів вміщається одразу для всіх. */
export function firstCommonStart(
  trips: readonly Trip[],
  travelers: readonly Traveler[],
  country: CountryCode,
  today: Day,
  from: Day,
  length: number,
): Day | null {
  let start: Day | null = Math.max(from, today);
  const counted = travelers
    .filter((t) => countsFor(country, t, { start: start!, end: Infinity }))
    .map((t) => ({ stays: countedStays(trips, t, today), parts: (trip: Stay) => countedParts(country, t, trip) }));
  for (let guard = 0; guard < 400 && start !== null; guard++) {
    let moved: Day | null = start;
    for (const { stays, parts } of counted) moved = moved === null ? null : earliestStart(stays, moved, length, parts);
    if (moved === start) return start;
    start = moved;
  }
  return null;
}

export type Room = {
  /** Скільки днів поспіль можна бути всім разом. Infinity: дні нікому не рахуються. */
  days: number;
  /** У кого найменше. */
  who: Traveler;
  why: 'days' | 'passport';
};

/** До якого дня можна всім разом, якщо в'їхати в день `start`. null: в'їхати не можна; undefined: межі немає. */
export const untilOf = (room: Room | undefined, start: Day): Day | null | undefined =>
  !room || room.days === Infinity ? undefined : room.days === 0 ? null : start + room.days - 1;

/**
 * Для кожного дня в'їзду: скільки днів можна бути всім разом. null: дні в цій країні нікому не рахуються.
 * Хто ще в іншій поїздці без дати виїзду, того рахуємо так, ніби він виїжджає сьогодні.
 */
export function groupRoom({
  trips,
  travelers,
  country,
  from,
  to,
  today,
}: Pick<PlanInput, 'trips' | 'travelers' | 'country' | 'today'> & { from: Day; to: Day }): Room[] | null {
  const people = travelers
    .filter((t) => countsFor(country, t, { start: from, end: Infinity }))
    .map((who) => ({ who, longest: longestStays(countedStays(trips, who, today), from, to, freeIn(country, who)) }));
  if (people.length === 0) return null;
  return Array.from({ length: to - from + 1 }, (_, i) =>
    people
      .map(({ who, longest }): Room => {
        const last = permitOn(who, from + i) ? Infinity : passportLimit(who.passport, from + i);
        const passport = last === null ? 0 : last - (from + i) + 1;
        // Паспорт, дійсний ще роки, поруч із посвідкою теж не межа.
        return passport < Math.min(longest[i], NO_LIMIT)
          ? { days: passport, who, why: 'passport' }
          : { days: longest[i], who, why: 'days' };
      })
      .reduce((least, r) => (r.days < least.days ? r : least)),
  );
}
