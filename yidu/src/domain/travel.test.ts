import * as fc from 'fast-check';
import { addMonths, toDay, toISO } from '@/lib/dates';
import { demoData } from '@/state/demo';
import {
  checkPassport,
  checkPlan,
  checkTrip,
  countedStays,
  countsFor,
  currentTrip,
  daysAway,
  groupRoom,
  nextTrip,
  overview,
  permitOn,
  stillIn,
  untilOf,
  planVerdict,
  tally,
  type Traveler,
  type Trip,
} from './travel';

const TODAY = toDay('2026-12-25');
const iso = (offset: number) => toISO(TODAY + offset);

const olena: Traveler = { id: 'olena', name: 'Олена', child: false, status: { kind: 'visaFree' }, passport: {} };
const andrii: Traveler = { id: 'andrii', name: 'Андрій', child: false, status: { kind: 'protection', country: 'DE' }, passport: {} };
let n = 0;
const trip = (start: number, end: number | null, extra: Partial<Trip> = {}): Trip => ({
  id: `t${n++}`,
  travelerIds: ['olena', 'andrii'],
  country: 'PL',
  start: iso(start),
  end: end === null ? null : iso(end),
  transport: 'bus',
  ...extra,
});

describe('які поїздки рахуються', () => {
  it('тільки поїздки цієї людини', () => {
    const trips = [trip(-20, -10, { travelerIds: ['olena'] }), trip(-5, -3, { travelerIds: ['andrii'] })];
    expect(countedStays(trips, olena, TODAY)).toEqual([{ start: TODAY - 20, end: TODAY - 10 }]);
  });

  it('країни поза Шенгеном не рахуються', () => {
    expect(countedStays([trip(-20, -10, { country: 'MD' }), trip(-9, -8, { country: 'GB' })], olena, TODAY)).toEqual([]);
  });

  it('дні в країні тимчасового захисту не рахуються, в інших країнах Шенгену рахуються', () => {
    const trips = [trip(-60, -30, { country: 'DE' }), trip(-20, -10, { country: 'IT' })];
    expect(countedStays(trips, andrii, TODAY)).toEqual([{ start: TODAY - 20, end: TODAY - 10 }]);
    expect(countedStays(trips, olena, TODAY)).toHaveLength(2);
  });

  it('поїздка без дати виїзду триває до сьогодні', () => {
    expect(countedStays([trip(-4, null)], olena, TODAY)).toEqual([{ start: TODAY - 4, end: TODAY }]);
  });
});

describe('захист або посвідка діє не завжди', () => {
  const holder = (since?: number, until?: number, country: Trip['country'] = 'PL'): Traveler => ({
    ...olena,
    status: {
      kind: 'protection',
      country,
      ...(since !== undefined && { since: iso(since) }),
      ...(until !== undefined && { until: iso(until) }),
    },
  });

  it('дні до початку і після кінця рахуються, як за безвізом', () => {
    expect(countedStays([trip(-80, -11)], holder(-60, -21), TODAY)).toEqual([
      { start: TODAY - 80, end: TODAY - 61 },
      { start: TODAY - 20, end: TODAY - 11 },
    ]);
  });

  it('перший і останній день дії теж не рахуються', () => {
    expect(countedStays([trip(-60, -21)], holder(-60, -21), TODAY)).toEqual([]);
    expect(countsFor('PL', holder(-60, -21), { start: TODAY - 60, end: TODAY - 21 })).toBe(false);
    expect(countsFor('PL', holder(-60, -21), { start: TODAY - 60, end: TODAY - 20 })).toBe(true);
  });

  it('поїздка цілком поза строком дії рахується вся', () => {
    const whole = [{ start: TODAY - 20, end: TODAY - 11 }];
    expect(countedStays([trip(-20, -11)], holder(undefined, -30), TODAY)).toEqual(whole);
    expect(countedStays([trip(-20, -11)], holder(-5), TODAY)).toEqual(whole);
  });

  it('захист закінчився, а дні в тій країні вже знову забирають ліміт', () => {
    const r = checkPlan({ trips: [], travelers: [holder(-300, -1)], country: 'PL', start: TODAY, end: TODAY + 94, today: TODAY });
    expect(r).toMatchObject({ ok: false, lastGood: TODAY + 89 });
    expect(r.people[0]).toMatchObject({ counts: true, overBy: 5 });
  });

  it('захист закінчується посеред поїздки: рахуються лише дні після нього', () => {
    const plan = (end: number) =>
      checkPlan({ trips: [], travelers: [holder(-300, 5)], country: 'PL', start: TODAY, end: TODAY + end, today: TODAY });
    expect(plan(95)).toMatchObject({ ok: true });
    expect(plan(100)).toMatchObject({ ok: false, lastGood: TODAY + 95 });
  });

  it('числа під датами теж це знають', () => {
    const list = groupRoom({ trips: [], travelers: [holder(-300, 5)], country: 'PL', from: TODAY, to: TODAY + 7, today: TODAY })!;
    expect(list.map((r) => r.days)).toEqual([96, 95, 94, 93, 92, 91, 90, 90]);
    expect(groupRoom({ trips: [], travelers: [holder()], country: 'PL', from: TODAY, to: TODAY + 3, today: TODAY })).toBeNull();
  });

  it('паспорт, дійсний ще роки, до посвідки межі не додає, а той, що спливає, додає', () => {
    const soon: Traveler = { ...olena, status: { kind: 'residence', country: 'PL', since: iso(10) } };
    const first = (expires: string) =>
      groupRoom({ trips: [], travelers: [{ ...soon, passport: { expires } }], country: 'PL', from: TODAY, to: TODAY, today: TODAY })?.[0];
    expect(first(iso(2150))?.days).toBe(Infinity);
    expect(first('2027-07-01')).toMatchObject({ days: toDay('2027-04-01') - TODAY + 1, why: 'passport' });
  });

  it('паспорт міряють як за безвізом, щойно строк минув', () => {
    const passport = { expires: iso(60) };
    const plan = (who: Traveler) =>
      planVerdict(
        checkPlan({ trips: [], travelers: [{ ...who, passport }], country: 'AT', start: TODAY + 9, end: TODAY + 16, today: TODAY }),
      );
    expect(plan(holder(-300, 30))).toMatchObject({ state: 'warn', why: 'passport' });
    expect(plan(holder(-300, 5))).toMatchObject({ state: 'stop', why: 'passport' });
    expect(overview([], { ...holder(-300, -1), passport }, TODAY, TODAY)).toMatchObject({ state: 'stop', why: 'passport' });
    expect(overview([], { ...holder(-300, 30), passport }, TODAY, TODAY)).toMatchObject({ state: 'go', why: 'days' });
  });

  describe('документів було кілька', () => {
    const permit = (country: Trip['country'], since: number, until?: number) => ({
      kind: 'protection' as const,
      country,
      since: iso(since),
      ...(until !== undefined && { until: iso(until) }),
    });
    const with2 = (...[now, ...earlier]: ReturnType<typeof permit>[]): Traveler => ({ ...olena, status: now, earlier });

    it('в одній країні рахується лише перерва між ними', () => {
      expect(countedStays([trip(-80, -11)], with2(permit('PL', -40), permit('PL', -200, -61)), TODAY)).toEqual([
        { start: TODAY - 60, end: TODAY - 41 },
      ]);
    });

    it('у різних країнах кожен знімає дні лише у своїй і лише у свій строк', () => {
      const who = with2(permit('PL', -30), permit('DE', -300, -31));
      expect(countedStays([trip(-100, -40, { country: 'DE' }), trip(-25, -5)], who, TODAY)).toEqual([]);
      expect(countedStays([trip(-29, -20, { country: 'DE' }), trip(-50, -41)], who, TODAY)).toEqual([
        { start: TODAY - 29, end: TODAY - 20 },
        { start: TODAY - 50, end: TODAY - 41 },
      ]);
    });

    it('паспорт і дні наперед теж знають про другий', () => {
      const who = { ...with2(permit('PL', 6), permit('PL', -300, 5)), passport: { expires: iso(60) } };
      expect(permitOn(who, TODAY)).toBe(true);
      expect(permitOn(who, TODAY + 6)).toBe(true);
      expect(
        groupRoom({ trips: [], travelers: [{ ...who, passport: {} }], country: 'PL', from: TODAY, to: TODAY, today: TODAY })?.[0].days ??
          Infinity,
      ).toBe(Infinity);
    });
  });

  it('британський чи ірландський статус у Шенгені нічого не важить', () => {
    for (const country of ['GB', 'IE', 'CY'] as const) {
      const who = { ...holder(undefined, undefined, country), passport: { expires: iso(60) } };
      expect(permitOn(who, TODAY)).toBe(false);
      expect(overview([], who, TODAY, TODAY)).toMatchObject({ state: 'stop', why: 'passport' });
      expect(
        planVerdict(checkPlan({ trips: [], travelers: [who], country: 'PL', start: TODAY + 9, end: TODAY + 16, today: TODAY })),
      ).toMatchObject({ state: 'stop', why: 'passport' });
      expect(groupRoom({ trips: [], travelers: [who], country: 'PL', from: TODAY, to: TODAY, today: TODAY })![0]).toMatchObject({
        days: 0,
        why: 'passport',
      });
    }
  });
});

describe('де людина зараз', () => {
  it('знаходить поточну поїздку, навіть без дати виїзду', () => {
    const now = trip(-4, null);
    expect(currentTrip([trip(-20, -10), now, trip(5, 9)], olena, TODAY)).toBe(now);
    expect(currentTrip([trip(-20, -10), trip(5, 9)], olena, TODAY)).toBeUndefined();
  });

  it('найближча запланована поїздка', () => {
    const soon = trip(5, 9);
    expect(nextTrip([trip(40, 50), soon, trip(-9, -2)], olena, TODAY)).toBe(soon);
  });
});

describe('головна відповідь', () => {
  it('вдома і без поїздок: зелене, 90 днів', () => {
    expect(overview([], olena, TODAY, TODAY)).toMatchObject({ state: 'go', days: 90, used: 0, inside: false, over: 0 });
  });

  it('число завжди збігається з датою «до»', () => {
    const r = overview([trip(-100, -31)], olena, TODAY, TODAY);
    expect(r.until! - TODAY + 1).toBe(r.days);
  });

  it('жовтіє, коли лишилось два тижні або менше', () => {
    expect(overview([trip(-90, -16)], olena, TODAY, TODAY)).toMatchObject({ days: 15, state: 'go' });
    expect(overview([trip(-90, -15)], olena, TODAY, TODAY)).toMatchObject({ days: 14, state: 'warn' });
  });

  it("червоне, коли в'їхати не можна, і каже, коли стане можна", () => {
    const r = overview([trip(-90, -1)], olena, TODAY, TODAY);
    expect(r).toMatchObject({ state: 'stop', days: 0, until: null, over: 0 });
    expect(r.opensOn).toBe(TODAY - 90 + 180);
  });

  it('червоне з кількістю днів перевищення, якщо людина досі там', () => {
    const r = overview([trip(-92, null)], olena, TODAY, TODAY);
    expect(r).toMatchObject({ state: 'stop', inside: true, over: 3, days: 0 });
  });

  it('давнє перевищення нової поїздки не псує', () => {
    expect(overview([trip(-500, -406), trip(-5, null)], olena, TODAY, TODAY)).toMatchObject({ state: 'go', over: 0, used: 6, days: 84 });
  });

  it('хто ще там і дати виїзду не має, той там і на майбутній день', () => {
    const trips = [trip(-22, null)];
    expect(overview(trips, olena, TODAY, TODAY)).toMatchObject({ used: 23, days: 67, until: TODAY + 67 });
    expect(overview(trips, olena, TODAY + 10, TODAY)).toMatchObject({ inside: true, used: 33, days: 57, until: TODAY + 67 });
    expect(overview(trips, olena, TODAY + 67, TODAY)).toMatchObject({ inside: true, days: 0, over: 0, leaveBy: null });
    expect(overview(trips, olena, TODAY + 70, TODAY)).toMatchObject({ state: 'stop', inside: true, over: 3, leaveBy: TODAY + 67 });
  });

  it('понад ліміт уже сьогодні: доброго дня попереду немає', () => {
    expect(overview([trip(-92, null)], olena, TODAY + 5, TODAY)).toMatchObject({ over: 8, leaveBy: null });
  });

  it('наступна записана поїздка означає, що з цієї людина виїхала', () => {
    const trips = [trip(-22, null), trip(10, 14)];
    expect(overview(trips, olena, TODAY + 12, TODAY)).toMatchObject({ inside: true, used: 35 });
    expect(overview(trips, olena, TODAY + 20, TODAY)).toMatchObject({ inside: false, used: 37 });
  });

  it('майбутній день враховує заплановані поїздки до нього', () => {
    const trips = [trip(10, 19)];
    expect(overview(trips, olena, TODAY, TODAY).used).toBe(0);
    expect(overview(trips, olena, TODAY + 30, TODAY).used).toBe(10);
  });
});

describe('паспорт у головній відповіді', () => {
  const withPassport = (passport: Traveler['passport'], who = olena): Traveler => ({ ...who, passport });

  it('вертатись треба за три місяці до кінця паспорта, тож днів менше, ніж дає правило', () => {
    expect(overview([], withPassport({ expires: '2027-03-31' }), TODAY, TODAY)).toMatchObject({
      state: 'warn',
      days: 7,
      until: toDay('2026-12-31'),
      why: 'passport',
    });
  });
  it('якщо раніше закінчуються дні, то й причина в днях', () => {
    const o = overview([trip(-90, -10)], withPassport({ expires: '2027-06-30' }), TODAY, TODAY);
    expect(o).toMatchObject({ days: 9, why: 'days' });
  });
  it("з паспортом, що спливає, вже не в'їхати, і чекати тут нема чого", () => {
    const closed = { state: 'stop', days: 0, until: null, opensOn: null, why: 'passport' };
    expect(overview([], withPassport({ expires: '2027-03-01' }), TODAY, TODAY)).toMatchObject(closed);
    expect(overview([], withPassport({ issued: '2016-12-01', expires: '2030-01-01' }), TODAY, TODAY)).toMatchObject(closed);
  });
  it("після в'їзду відповідь не стає сміливішою, ніж була до нього", () => {
    const who = withPassport({ expires: '2027-03-31' });
    expect(overview([trip(-4, null)], who, TODAY, TODAY)).toMatchObject({ days: 6, until: toDay('2026-12-31'), why: 'passport' });
    expect(overview([trip(0, null)], who, TODAY, TODAY).until).toBe(overview([], who, TODAY, TODAY).until);
  });
  it("поїздка починається сьогодні, але в'їзду ще не було: паспорт перевірять повністю", () => {
    const late = withPassport({ expires: '2027-02-10' });
    expect(overview([trip(0, 10)], late, TODAY, TODAY)).toMatchObject({ state: 'stop', until: null, why: 'passport' });
    const old = withPassport({ issued: '2016-12-01', expires: '2030-01-01' });
    expect(overview([trip(0, 10)], old, TODAY, TODAY)).toMatchObject({ state: 'stop', why: 'passport' });
    // А хто відмітив в'їзд сьогодні, той уже там.
    expect(overview([trip(0, null)], old, TODAY, TODAY)).toMatchObject({ why: 'days' });
  });
  it('тримісячний запас минув, а людина ще там: межа сам строк паспорта, а не нуль', () => {
    expect(overview([trip(-4, null)], withPassport({ expires: '2027-02-10' }), TODAY, TODAY)).toMatchObject({
      state: 'warn',
      until: toDay('2027-02-10'),
      why: 'passport',
    });
    expect(overview([trip(-4, null)], withPassport({ expires: '2026-12-20' }), TODAY, TODAY)).toMatchObject({
      state: 'stop',
      until: null,
      why: 'passport',
    });
  });
  it("десять років від видачі рахують на день в'їзду, тож того, хто вже там, це не зачепить", () => {
    expect(overview([trip(-30, null)], withPassport({ issued: '2016-12-10', expires: '2030-01-01' }), TODAY, TODAY)).toMatchObject({
      why: 'days',
      days: 59,
    });
  });
  it('після виїзду паспорт перевірять знову, і в Молдові він теж ще не перевірений', () => {
    const who = withPassport({ expires: '2027-03-31' });
    expect(overview([trip(-4, 2)], who, TODAY + 4, TODAY)).toMatchObject({ days: 3, why: 'passport' });
    expect(overview([trip(-4, null, { country: 'MD' })], who, TODAY, TODAY)).toMatchObject({ days: 7, why: 'passport' });
  });
  it('із захистом або посвідкою паспорт на число не впливає', () => {
    expect(overview([], withPassport({ expires: '2027-03-31' }, andrii), TODAY, TODAY)).toMatchObject({ days: 90, why: 'days' });
  });
  it('минуле паспортом уже не міряємо', () => {
    expect(overview([], withPassport({ expires: '2027-03-31' }), TODAY - 60, TODAY)).toMatchObject({ days: 90, why: 'days' });
  });
});

describe('паспорт', () => {
  const plan = { start: TODAY + 9, end: TODAY + 16 };

  it('має діяти ще три місяці після виїзду', () => {
    expect(checkPassport({ expires: '2027-04-10' }, plan)).toEqual([]);
    expect(checkPassport({ expires: '2027-04-09' }, plan)).toEqual([{ kind: 'expires', needed: '2027-04-10' }]);
  });

  it("має бути виданий не раніше ніж за десять років до в'їзду", () => {
    expect(checkPassport({ issued: '2017-01-03' }, plan)).toEqual([]);
    expect(checkPassport({ issued: '2017-01-02' }, plan)).toEqual([{ kind: 'tooOld', limit: '2017-01-03' }]);
  });

  it('мовчить, якщо дат не вказано', () => {
    expect(checkPassport({}, plan)).toEqual([]);
  });
});

describe('план поїздки', () => {
  const base = { today: TODAY, country: 'AT' as const };

  it('поїздка вже триває: паспорт лише попереджає, а після повернення мовчить', () => {
    const who = { ...olena, passport: { issued: '2016-12-24', expires: '2027-03-31' } };
    const plan = (start: number, end: number) =>
      planVerdict(checkPlan({ ...base, trips: [], travelers: [who], start: TODAY + start, end: TODAY + end }));
    expect(plan(-4, 20)).toEqual({ state: 'warn', why: 'passport', who: [who] });
    expect(plan(-14, -4)).toEqual({ state: 'go', why: null, who: [] });
    expect(plan(0, 20)).toMatchObject({ state: 'stop', why: 'passport' });
  });

  it('можна всім', () => {
    const r = checkPlan({ ...base, trips: [], travelers: [olena, andrii], start: TODAY + 9, end: TODAY + 16 });
    expect(r.ok).toBe(true);
    expect(r.people.map((p) => p.ok)).toEqual([true, true]);
    expect(r.lastGood).toBe(TODAY + 16);
    expect(r.shiftTo).toBeNull();
  });

  it('одному не можна: каже кому, до якого дня можна всім і коли можна на весь строк', () => {
    const trips = [trip(-100, -21, { travelerIds: ['olena'] })]; // 80 днів
    const r = checkPlan({ ...base, trips, travelers: [olena, andrii], start: TODAY, end: TODAY + 13 });
    expect(r.ok).toBe(false);
    expect(r.people.map((p) => [p.traveler.id, p.ok, p.overBy])).toEqual([
      ['olena', false, 4],
      ['andrii', true, 0],
    ]);
    expect(r.lastGood).toBe(TODAY + 9);
    expect(r.shiftTo).not.toBeNull();
    const again = checkPlan({ ...base, trips, travelers: [olena, andrii], start: r.shiftTo!, end: r.shiftTo! + 13 });
    expect(again.ok).toBe(true);
  });

  it('останній добрий день не забирає днів і в пізнішої поїздки', () => {
    const trips = [trip(-100, -31), trip(30, 44)]; // 70 і 15
    const r = checkPlan({ ...base, trips, travelers: [olena], start: TODAY, end: TODAY + 24 });
    expect(r).toMatchObject({ ok: false, lastGood: TODAY + 4 });
    expect(r.people[0]).toMatchObject({ overBy: 20, spoils: trips[1] });
    expect(checkPlan({ ...base, trips, travelers: [olena], start: TODAY, end: r.lastGood! }).ok).toBe(true);
  });

  it('пізніших дат не радить, якщо з ними не пустить паспорт', () => {
    const trips = [trip(-100, -21, { travelerIds: ['olena'] })]; // 80 днів
    const plan = (expires: string) =>
      checkPlan({ ...base, trips, travelers: [{ ...olena, passport: { expires } }], start: TODAY, end: TODAY + 13 });
    const { shiftTo } = plan('2030-01-01');
    expect(shiftTo).not.toBeNull();
    expect(plan(toISO(addMonths(shiftTo! + 13, 3) - 1)).shiftTo).toBeNull();
    expect(plan(toISO(addMonths(shiftTo! + 13, 3))).shiftTo).toBe(shiftTo);
  });

  it('у країну свого захисту можна без обмежень 90/180', () => {
    const trips = [trip(-90, -1)];
    const r = checkPlan({ ...base, country: 'DE', trips, travelers: [andrii], start: TODAY, end: TODAY + 120 });
    expect(r.ok).toBe(true);
    expect(r.people[0].counts).toBe(false);
  });

  it('під час редагування не рахує стару версію цієї ж поїздки', () => {
    const editing = trip(9, 60);
    const trips = [trip(-100, -61), editing]; // 40 + 52 = 92
    expect(checkPlan({ ...base, trips, travelers: [olena], start: TODAY + 9, end: TODAY + 40, exceptTripId: editing.id }).ok).toBe(true);
  });

  describe('паспорт', () => {
    const until = (expires: string) => ({ ...olena, passport: { expires } });
    const go = { ...base, trips: [], start: TODAY + 9, end: TODAY + 16 };
    const after = (day: number) => toISO(addMonths(day, 3));

    it('діє менше трьох місяців після виїзду: за безвізом не пустять, це стоп', () => {
      const r = checkPlan({ ...go, travelers: [until(toISO(TODAY + 60))] });
      expect(r.people[0]).toMatchObject({ ok: true, refused: true });
      expect(r).toMatchObject({ ok: false, lastGood: null, shiftTo: null });
    });

    it('якщо паспорта вистачає на коротшу поїздку, каже, коли повернутись', () => {
      const r = checkPlan({ ...go, travelers: [until(after(TODAY + 13))] });
      expect(r).toMatchObject({ ok: false, lastGood: TODAY + 13 });
    });

    it('рівно три місяці після виїзду вже досить', () => {
      expect(checkPlan({ ...go, travelers: [until(after(TODAY + 16))] }).ok).toBe(true);
    });

    it('виданий понад десять років тому: не пустять, хоч би скільки ще діяв', () => {
      const old = { ...olena, passport: { issued: toISO(addMonths(TODAY, -121)), expires: toISO(addMonths(TODAY, 60)) } };
      expect(checkPlan({ ...go, travelers: [old] })).toMatchObject({ ok: false, lastGood: null });
    });

    it('хто має захист або посвідку, для того це лише попередження', () => {
      const r = checkPlan({ ...go, travelers: [{ ...andrii, passport: { expires: toISO(TODAY + 60) } }] });
      expect(r.people[0]).toMatchObject({ refused: false });
      expect(r.people[0].passport).toHaveLength(1);
      expect(r.ok).toBe(true);
    });

    it('поза Шенгеном вимоги інші, тож це теж лише попередження', () => {
      const r = checkPlan({ ...go, country: 'MD', travelers: [until(toISO(TODAY + 60))] });
      expect(r).toMatchObject({ ok: true });
      expect(r.people[0].passport).toHaveLength(1);
    });

    it("людина вже там: на в'їзді пустили, тож лише попереджаємо", () => {
      const r = checkPlan({ ...go, start: TODAY - 3, travelers: [until(toISO(TODAY + 60))] });
      expect(r).toMatchObject({ ok: true });
      expect(r.people[0]).toMatchObject({ refused: false, passport: [{ kind: 'expires' }] });
    });
  });

  it('помічає, що дати накладаються на вже записану поїздку', () => {
    const planned = trip(10, 20);
    const r = checkPlan({ ...base, trips: [planned], travelers: [olena], start: TODAY + 18, end: TODAY + 25 });
    expect(r.people[0].overlaps?.id).toBe(planned.id);
  });
});

describe('людина ще там, а план на потім', () => {
  const plan = (trips: Trip[], start: number, end: number, travelers = [olena]) =>
    checkPlan({ trips, travelers, country: 'AT', start: TODAY + start, end: TODAY + end, today: TODAY });

  it('коли можна за будь-якого виїзду, умов немає', () => {
    const r = plan([trip(-9, null)], 20, 29);
    expect(planVerdict(r)).toMatchObject({ state: 'go' });
    // Рахуємо обережно: ніби там аж до самої поїздки. 30 + 10.
    expect(r.people[0]).toMatchObject({ leave: null, usedAtEnd: 39, leftAfter: 51 });
  });

  it('коли можна лише за вчасного виїзду, каже, до якого дня', () => {
    const here = trip(-39, null); // сьогодні сороковий день
    const r = plan([here], 40, 69); // ще 30, тож до поїздки вільно тільки 20
    expect(r).toMatchObject({ ok: true, lastGood: TODAY + 69 });
    expect(planVerdict(r)).toEqual({ state: 'warn', why: 'stay', who: [olena] });
    expect(r.people[0].leave).toEqual({ trip: here, by: TODAY + 20, now: false });
    expect(r.people[0].leftAfter).toBe(0);
  });

  it('коли не можна, навіть якщо виїхати сьогодні, це стоп', () => {
    const here = trip(-69, null); // 70 днів
    const r = plan([here], 20, 49);
    expect(r).toMatchObject({ ok: false, lastGood: TODAY + 39 });
    expect(planVerdict(r)).toMatchObject({ state: 'stop', why: 'days' });
    expect(r.people[0].leave).toEqual({ trip: here, by: TODAY, now: true });
  });

  it('довше, ніж дозволяє сам ліміт, там не лишаються', () => {
    // До 28 лютого стара частина поїздки вже поза вікном, тож план вміщається, хоч би коли людина виїхала в межах ліміту.
    const r = plan([trip(-79, null)], 130, 139);
    expect(r.people[0]).toMatchObject({ ok: true, leave: null });
  });

  it('дні, які й так не рахуються, умов не створюють', () => {
    const r = plan([trip(-39, null, { country: 'MD' })], 40, 120);
    expect(r.people[0].leave).toBeNull();
    const protectedThere = plan([trip(-39, null, { country: 'DE' })], 40, 120, [andrii]);
    expect(protectedThere.people[0].leave).toBeNull();
  });

  it('поїздка просто звідти, без повернення додому: чекати нічого', () => {
    expect(plan([trip(-39, null)], 1, 30).people[0].leave).toBeNull();
  });

  it('записана поїздка на потім відповідає так само', () => {
    const later = trip(40, 69, { country: 'AT', travelerIds: ['olena'] });
    const { verdict } = checkTrip(later, { trips: [trip(-39, null), later], travelers: [olena], today: TODAY });
    expect(verdict).toMatchObject({ state: 'warn', why: 'stay' });
  });

  it("поїздка, в'їзд у яку відмітили сьогодні, паспортом уже не зупиняє", () => {
    const now = trip(0, null, { travelerIds: ['olena'] });
    const who = { ...olena, passport: { expires: iso(60) } };
    expect(checkTrip(now, { trips: [now], travelers: [who], today: TODAY }).verdict).toMatchObject({ state: 'warn', why: 'passport' });
  });

  it('названий день справді останній: на день пізніше план уже не вдасться', async () => {
    await fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 95 }),
        fc.integer({ min: 2, max: 150 }),
        fc.integer({ min: 1, max: 90 }),
        fc.integer({ min: -170, max: -100 }),
        (been, start, length, old) => {
          const past = trip(old, old + 20);
          const here = trip(1 - been, null);
          const [p] = plan([past, here], start, start + length - 1).people;
          const leaving = (by: number) => plan([past, { ...here, end: toISO(by) }], start, start + length - 1).ok;
          expect(p.ok).toBe(leaving(TODAY));
          if (p.leave && p.ok) expect([leaving(p.leave.by), leaving(p.leave.by + 1)]).toEqual([true, false]);
          // Без умов: можна виїхати хоч в останній дозволений день.
          if (!p.leave && p.ok)
            expect(leaving(Math.min(TODAY + start - 1, overview([past, here], olena, TODAY, TODAY).until ?? TODAY))).toBe(true);
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe('звідки ще не виїхали', () => {
  const de = trip(-10, null, { id: 'de', country: 'DE' });
  const pl = trip(-5, null, { id: 'pl', country: 'PL', travelerIds: ['andrii'] });
  const by = TODAY + 30;

  it('називає країни, де дні ще йдуть', () => {
    expect(stillIn([de], [olena, andrii], TODAY, by)).toEqual(['DE']);
    expect(stillIn([de, pl], [olena, andrii], TODAY, by)).toEqual(['DE', 'PL']);
    expect(stillIn([{ ...pl, travelerIds: ['olena', 'andrii'] }], [olena, andrii], TODAY, by)).toEqual(['PL']);
  });

  it('відома дата виїзду, країна захисту і майбутня поїздка нічого не обіцяють', () => {
    expect(stillIn([trip(-10, 5)], [olena], TODAY, by)).toEqual([]);
    expect(stillIn([trip(-10, null, { country: 'DE', travelerIds: ['andrii'] })], [andrii], TODAY, by)).toEqual([]);
    expect(stillIn([trip(3, null)], [olena], TODAY, by)).toEqual([]);
  });

  it('на сьогодні й завтра умови ще немає', () => {
    expect(stillIn([de], [olena], TODAY, TODAY)).toEqual([]);
  });
});

it('число під датою це останній день: немає межі, немає і дня', () => {
  const room = { who: olena, why: 'days' as const };
  expect(untilOf({ ...room, days: 5 }, TODAY)).toBe(TODAY + 4);
  expect(untilOf({ ...room, days: 0 }, TODAY)).toBeNull();
  expect(untilOf({ ...room, days: Infinity }, TODAY)).toBeUndefined();
  expect(untilOf(undefined, TODAY)).toBeUndefined();
});

describe('відповідь на план', () => {
  const go = { trips: [] as Trip[], country: 'PL' as const, start: TODAY + 9, end: TODAY + 16, today: TODAY };
  const named = (v: ReturnType<typeof planVerdict>) => [v.state, v.why, v.who.map((t) => t.id)];
  const bad = { ...andrii, status: { kind: 'visaFree' as const }, passport: { expires: toISO(TODAY + 60) } };

  it('усе гаразд', () => {
    expect(named(planVerdict(checkPlan({ ...go, travelers: [olena] })))).toEqual(['go', null, []]);
  });

  it('паспорт зупиняє так само, як і дні, і видно, чий саме', () => {
    expect(named(planVerdict(checkPlan({ ...go, travelers: [olena, bad] })))).toEqual(['stop', 'passport', ['andrii']]);
  });

  it('заважає і те і те, а датами не допомогти: спершу паспорт, бо без нового нічого не зрушить', () => {
    const trips = [trip(-100, -11, { travelerIds: ['olena'] })];
    expect(named(planVerdict(checkPlan({ ...go, trips, travelers: [olena, bad] })))).toEqual(['stop', 'passport', ['andrii']]);
  });

  it('заважає і те і те, але можна повернутись раніше: спершу дні', () => {
    const trips = [trip(-100, -16, { travelerIds: ['olena'] })];
    const soon = { ...bad, passport: { expires: toISO(addMonths(TODAY + 12, 3)) } };
    const check = checkPlan({ ...go, trips, travelers: [olena, soon] });
    expect(check.lastGood).toBe(TODAY + 12);
    expect(named(planVerdict(check))).toEqual(['stop', 'days', ['olena']]);
  });

  it('сумнів щодо паспорта це жовте', () => {
    const holder = { ...andrii, passport: { expires: toISO(TODAY + 60) } };
    expect(named(planVerdict(checkPlan({ ...go, travelers: [olena, holder] })))).toEqual(['warn', 'passport', ['andrii']]);
  });
});

describe("скільки днів можна бути всім разом, якщо в'їхати цього дня", () => {
  const { trips, travelers } = demoData(TODAY);
  const who = (...ids: string[]) => travelers.filter((t) => ids.includes(t.id));
  const room = (people: Traveler[], from: number, to = from, country: Trip['country'] = 'PL') =>
    groupRoom({ trips, travelers: people, country, from: TODAY + from, to: TODAY + to, today: TODAY });

  it('стільки, скільки має той, у кого найменше, і видно, хто це', () => {
    const list = room(who('olena', 'andrii'), 0, 26)!;
    expect(list).toHaveLength(27);
    expect(list[0]).toEqual({ days: 8, who: who('andrii')[0], why: 'days' });
    // Завтра з вікна починає виходити стара поїздка до Болгарії.
    expect(list[1].days).toBe(22);
    expect(list[26].days).toBe(43);
  });

  it('паспорт обмежує так само, як дні', () => {
    const list = room(who('olena', 'andrii', 'sofiia'), 0, 7)!;
    expect(list.map((r) => r.days)).toEqual([7, 6, 5, 4, 3, 2, 1, 0]);
    expect(list[0]).toMatchObject({ who: { name: 'Софійка' }, why: 'passport' });
    expect(list[7]).toMatchObject({ who: { name: 'Софійка' }, why: 'passport' });
  });

  it('кожне число підтверджує сам план: стільки днів можна, на день більше вже ні', () => {
    for (const day of [0, 1, 5, 10, 17, 26, 40, 80]) {
      const [{ days }] = room(who('olena', 'andrii'), day)!;
      const ok = (length: number) =>
        checkPlan({
          trips,
          travelers: who('olena', 'andrii'),
          country: 'PL',
          start: TODAY + day,
          end: TODAY + day + length - 1,
          today: TODAY,
        }).ok;
      expect([day, ok(days), ok(days + 1)]).toEqual([day, true, false]);
    }
  });

  it('де дні нікому не рахуються, чисел немає', () => {
    expect(room(who('olena', 'andrii'), 0, 3, 'MD')).toBeNull();
    expect(room([{ ...andrii, id: 'x' }], 0, 3, 'DE')).toBeNull();
    // Хоч одному рахуються: числа його.
    expect(room([{ ...andrii, id: 'x' }, who('olena')[0]], 0, 0, 'DE')![0]).toMatchObject({ days: 75, who: { name: 'Олена' } });
  });
});

describe('скільки днів за кордоном', () => {
  const now = toDay('2026-12-25');
  const trip = (id: string, start: string, end: string | null): Trip => ({ id, travelerIds: ['a'], country: 'PL', start, end });

  it("спільний день двох поїздок рахує один раз, як і день в'їзду з виїздом", () => {
    expect(daysAway([trip('1', '2026-11-01', '2026-11-05'), trip('2', '2026-11-05', '2026-11-07')], now)).toBe(7);
  });

  it('незавершена поїздка рахується до сьогодні, майбутня ще ні', () => {
    expect(daysAway([trip('1', '2026-12-20', null)], now)).toBe(6);
    expect(daysAway([trip('1', '2026-12-20', '2026-12-30')], now)).toBe(6);
    expect(daysAway([trip('1', '2027-01-03', '2027-01-10')], now)).toBe(0);
  });
});

describe('із чого складається відповідь', () => {
  it('хто вже там: використані дні й ті, що лишились, разом дають 90', () => {
    expect(overview([trip(-22, null)], olena, TODAY, TODAY)).toMatchObject({ inside: true, used: 23, days: 67, until: TODAY + 67 });
  });

  it('останній день: попереду нуль, але сьогодні ще можна', () => {
    expect(overview([trip(-89, null)], olena, TODAY, TODAY)).toMatchObject({
      state: 'warn',
      inside: true,
      used: 90,
      days: 0,
      until: TODAY,
    });
  });

  it('старі дні повертаються дорогою, тому можна довше, ніж проста різниця', () => {
    const t = tally([trip(-30, -11), trip(-179, -170)], olena, TODAY, TODAY);
    expect(t).toMatchObject({ used: 30, back: 10, left: 70 });
    expect(t.rows.map((r) => r.days)).toEqual([10, 20]);
  });

  it('спільний день двох поїздок рахує раз, а дні поза вікном жодного', () => {
    expect(tally([trip(-185, -175), trip(-175, -170)], olena, TODAY, TODAY).rows.map((r) => r.days)).toEqual([5, 5]);
    expect(tally([trip(-200, -180)], olena, TODAY, TODAY)).toEqual({ rows: [], used: 0, back: 0, left: 90 });
  });

  it('поїздку до країни захисту видно, але днів вона не забирає', () => {
    const t = tally([trip(-60, -30, { country: 'DE' }), trip(-20, -10, { country: 'IT' })], andrii, TODAY, TODAY);
    expect(t.rows.map((r) => [r.days, r.counts])).toEqual([
      [0, false],
      [11, true],
    ]);
    expect(t.used).toBe(11);
  });

  it('поїздку всередині іншої не плутає з країною, де дні не рахуються', () => {
    const t = tally([trip(-20, -10), trip(-15, -12, { country: 'CZ' })], olena, TODAY, TODAY);
    expect(t.rows.map((r) => [r.days, r.counts])).toEqual([
      [11, true],
      [0, true],
    ]);
  });

  it('теперішня поїздка без дати виїзду росте разом із вибраним днем', () => {
    const [row] = tally([trip(-22, null)], olena, TODAY + 10, TODAY).rows;
    expect(row).toMatchObject({ days: 33, start: TODAY - 22, end: TODAY + 10 });
  });

  it('понад ліміт різниці немає', () => {
    expect(tally([trip(-92, null)], olena, TODAY, TODAY)).toMatchObject({ used: 93, left: null });
  });

  it('сходиться завжди: 90 − використані + ті, що повернуться = відповідь', async () => {
    const some = fc.array(
      fc.record({
        from: fc.integer({ min: -230, max: 40 }),
        length: fc.integer({ min: 0, max: 70 }),
        open: fc.boolean(),
        code: fc.constantFrom('PL', 'DE', 'MD'),
      }),
      { maxLength: 6 },
    );
    await fc.assert(
      fc.property(some, fc.integer({ min: -20, max: 90 }), fc.constantFrom(olena, andrii), (list, shift, who) => {
        const trips = list.map((x) =>
          trip(x.from, x.open && x.from <= 0 ? null : x.from + x.length, { country: x.code as Trip['country'] }),
        );
        const day = TODAY + shift;
        const o = overview(trips, who, day, TODAY);
        const t = tally(trips, who, day, TODAY);
        expect(t.used).toBe(o.used);
        expect(t.rows.reduce((sum, r) => sum + r.days, 0)).toBe(o.used);
        if (o.over > 0) expect(t.left).toBeNull();
        else if (o.until === null) expect(t.left ?? 0).toBe(0);
        else {
          expect(t.left).toBe(o.days);
          expect(90 - t.used + t.back).toBe(o.days);
        }
      }),
      { numRuns: 400 },
    );
  });
});
