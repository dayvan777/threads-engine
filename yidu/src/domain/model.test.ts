import * as fc from 'fast-check';
import { type CountryCode, isSchengen } from '@/data/countries';
import { type Day, toDay, toISO } from '@/lib/dates';
import { checkPlan, firstCommonStart, groupRoom, overview, type Status, tally, type Traveler, type Trip } from './travel';

/**
 * Друга, наївна модель правила 90/180: лише множини днів і перебір, без жодного рядка з `schengen.ts` і `travel.ts`.
 * Помилковий «Можна їхати» коштує людині заборони на в'їзд, тому обидві мають сходитись на випадкових історіях
 * із незакритими поїздками і захистом, який почався або закінчився посередині.
 */
const RUNS = 120;
const TODAY = toDay('2026-12-25');
/** Далі за цей день жодна випадкова історія не сягає. */
const HORIZON = TODAY + 560;
/** Посвідка, яка діє довше, поїздку вже не обмежує. */
const LONG = 90 + 365;

const counts = (code: CountryCode, { status: s }: Traveler, d: Day) => {
  if (!isSchengen(code)) return false;
  if (s.kind === 'visaFree' || s.country !== code) return true;
  return !((!s.since || d >= toDay(s.since)) && (!s.until || d <= toDay(s.until)));
};

/** Дні, які рахуються. Хто ще там, лишається до дня `by`, але не довше, ніж до наступної записаної поїздки. */
function daysOf(trips: Trip[], person: Traveler, by: Day): Set<Day> {
  const days = new Set<Day>();
  for (const t of trips) {
    const start = toDay(t.start);
    let end = t.end ? toDay(t.end) : Math.max(TODAY, start);
    if (!t.end) end = Math.max(end, Math.min(by, ...trips.map((o) => toDay(o.start)).filter((d) => d > end)));
    for (let d = start; d <= end; d++) if (counts(t.country, person, d)) days.add(d);
  }
  return days;
}

const usedOn = (days: Set<Day>, day: Day) => {
  let n = 0;
  for (let d = day - 179; d <= day; d++) if (days.has(d)) n++;
  return n;
};
const isBad = (days: Set<Day>, day: Day) => days.has(day) && usedOn(days, day) > 90;

/** Чи вміщається поїздка, якщо звідти, де людина зараз, вона виїде дня `by`. */
function fits(trips: Trip[], person: Traveler, code: CountryCode, start: Day, end: Day, by: Day): boolean {
  const before = daysOf(trips, person, by);
  const after = new Set(before);
  const own = new Set<Day>();
  for (let d = start; d <= end; d++)
    if (counts(code, person, d)) {
      own.add(d);
      after.add(d);
    }
  for (let d = start; d <= HORIZON; d++) if (isBad(after, d) && (own.has(d) || !isBad(before, d))) return false;
  return true;
}

const code = fc.constantFrom<CountryCode>('PL', 'DE', 'IE', 'MD');
const within = (min: number, max: number) => fc.integer({ min, max });
const maybe = (min: number, max: number) => fc.option(within(min, max), { nil: undefined });
const permit = fc
  .record({ country: fc.constantFrom<CountryCode>('PL', 'DE', 'MD'), from: maybe(-260, 120), length: maybe(0, 300) })
  .map(({ country, from, length }): Status => {
    const until = length === undefined ? undefined : TODAY + (from ?? -150) + length;
    return {
      kind: 'protection',
      country,
      ...(from !== undefined && { since: toISO(TODAY + from) }),
      ...(until !== undefined && { until: toISO(until) }),
    };
  });
const status = fc.oneof({ weight: 1, arbitrary: fc.constant<Status>({ kind: 'visaFree' }) }, { weight: 3, arbitrary: permit });
const closed = fc.record({ country: code, from: within(-260, 160), length: within(0, 60) }).map(({ country, from, length }) => ({
  country,
  start: toISO(TODAY + from),
  end: toISO(TODAY + from + length),
}));
const open = fc.option(
  fc.record({ country: code, from: within(-100, 0) }).map(({ country, from }) => ({ country, start: toISO(TODAY + from), end: null })),
  { freq: 4 },
);
const history = fc.record({ status, past: fc.array(closed, { maxLength: 5 }), now: open }).map(({ status: s, past, now }) => ({
  person: { id: 'a', name: 'Анна', child: false, status: s, passport: {} } as Traveler,
  trips: [...past, ...(now ? [now] : [])].map((t, i): Trip => ({ ...t, id: `t${i}`, travelerIds: ['a'] })),
}));

it('план: чи вистачає днів і до якого дня виїхати звідти, де людина зараз', async () => {
  await fc.assert(
    fc.property(history, code, within(0, 120), within(0, 100), ({ person, trips }, country, wait, length) => {
      const start = TODAY + wait;
      const end = start + length;
      const [answer] = checkPlan({ trips, travelers: [person], country, start, end, today: TODAY }).people;
      const ok = fits(trips, person, country, start, end, TODAY);
      expect(answer.ok).toBe(ok);
      if (!ok) return;
      expect(answer.lastGood).toBe(end);

      const here = trips.find((t) => t.end === null);
      let most = TODAY;
      let by = TODAY;
      if (here && Array.from({ length: Math.max(0, wait - 1) }, (_, i) => TODAY + 1 + i).some((d) => counts(here.country, person, d))) {
        while (most + 1 < start && !isBad(daysOf(trips, person, most + 1), most + 1)) most++;
        while (by < most && fits(trips, person, country, start, end, by + 1)) by++;
      }
      expect(answer.leave?.by ?? null).toBe(by < most ? by : null);
    }),
    { numRuns: RUNS },
  );
});

it("календар: скільки днів можна бути, якщо в'їхати цього дня", async () => {
  await fc.assert(
    fc.property(history, code, within(0, 100), ({ person, trips }, country, wait) => {
      const from = TODAY + wait;
      const room = groupRoom({ trips, travelers: [person], country, from, to: from, today: TODAY });
      let days = 0;
      while (days < LONG && fits(trips, person, country, from, from + days, TODAY)) days++;
      if (room) expect(room[0].days).toBe(days === LONG ? Infinity : days);
      else for (let d = from; d < from + LONG; d++) expect(counts(country, person, d)).toBe(false);
    }),
    { numRuns: RUNS / 2 },
  );
});

it('найближчий день для такої самої поїздки', async () => {
  await fc.assert(
    fc.property(
      history,
      fc.constantFrom<CountryCode>('PL', 'DE'),
      within(0, 60),
      within(1, 95),
      ({ person, trips }, country, wait, length) => {
        const taken = daysOf(trips, person, TODAY);
        const always = !Array.from({ length: 2000 }, (_, i) => TODAY + wait + i).some((d) => counts(country, person, d));
        const good = (start: Day) => {
          const clash = !always && Array.from({ length }, (_, i) => start + i).some((d) => taken.has(d));
          return !clash && fits(trips, person, country, start, start + length - 1, TODAY);
        };
        let first: Day | null = TODAY + wait;
        while (first !== null && !good(first)) first = first < TODAY + 420 ? first + 1 : null;
        expect(firstCommonStart(trips, [person], country, TODAY, TODAY + wait, length)).toBe(first);
      },
    ),
    { numRuns: RUNS / 2 },
  );
});

it('головний екран: скільки можна бути з будь-якого дня і звідки це число', async () => {
  await fc.assert(
    fc.property(history, within(0, 150), ({ person, trips }, wait) => {
      const day = TODAY + wait;
      const past = new Set([...daysOf(trips, person, day)].filter((d) => d <= day));
      const answer = overview(trips, person, day, TODAY);
      const { rows, used } = tally(trips, person, day, TODAY);
      expect(answer.used).toBe(usedOn(past, day));
      expect(used).toBe(answer.used);
      expect(rows.reduce((sum, r) => sum + r.days, 0)).toBe(used);
      expect(answer.inside).toBe(past.has(day));
      expect(answer.over > 0).toBe(isBad(past, day));
      if (answer.over > 0) return;

      const stay = new Set(past);
      let days = 0;
      while (days <= 90) {
        stay.add(day + days);
        if (isBad(stay, day + days)) break;
        days++;
      }
      expect(answer.until).toBe(days === 0 ? null : day + days - 1);
      expect(answer.days).toBe(answer.inside ? Math.max(0, days - 1) : days);
    }),
    { numRuns: RUNS },
  );
});
