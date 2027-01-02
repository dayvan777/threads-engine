import { crossing, CROSSINGS } from '@/data/crossings';
import { clockTime } from '@/lib/uk';
import type { Direction, Mode, QueueReport } from './changes';
import {
  bestHour,
  distanceKm,
  fastest,
  fastestByCountry,
  hoursNote,
  isFaded,
  isOpen,
  kyivTime,
  levelOf,
  type LiveReading,
  myWaits,
  neighbours,
  opensAgainAt,
  queueState,
  readingFor,
  sampleWait,
  takes,
} from './queues';

const HOUR = 3_600_000;
/** Четвер, 24 грудня 2026, 12:00 за Києвом (UTC+2). */
const noon = Date.UTC(2026, 11, 24, 10);
const get = (id: string) => crossing(id)!;
const MODES: Mode[] = ['bus', 'car', 'foot'];
const WAYS: Direction[] = ['out', 'in'];

describe('довідник пунктів', () => {
  it('усі id різні, у кожного є бодай один спосіб перетину і координати біля кордону', () => {
    expect(new Set(CROSSINGS.map((c) => c.id)).size).toBe(CROSSINGS.length);
    for (const c of CROSSINGS) {
      expect(c.car || c.bus || c.foot).toBe(true);
      expect(c.lat).toBeGreaterThan(45);
      expect(c.lat).toBeLessThan(51.5);
      expect(c.lon).toBeGreaterThan(22);
      expect(c.lon).toBeLessThan(30.5);
    }
  });
});

describe('кого пускають', () => {
  it('через Шегині автобус їде лише в Україну', () => {
    expect(takes(get('shehyni-medyka'), 'bus', 'out')).toBe(false);
    expect(takes(get('shehyni-medyka'), 'bus', 'in')).toBe(true);
    expect(takes(get('shehyni-medyka'), 'foot', 'out')).toBe(true);
  });
  it('Ягодин закритий для легкових', () => {
    expect(takes(get('yahodyn-dorohusk'), 'car', 'out')).toBe(false);
    expect(takes(get('yahodyn-dorohusk'), 'bus', 'out')).toBe(true);
  });
});

describe('години роботи за київським часом', () => {
  const kosyno = get('kosyno-barabas'); // 08:00–20:00
  it('удень відчинено, вночі зачинено', () => {
    expect(isOpen(kosyno, noon)).toBe(true);
    expect(isOpen(kosyno, noon + 7.9 * HOUR)).toBe(true);
    expect(isOpen(kosyno, noon + 8 * HOUR)).toBe(false);
    expect(isOpen(kosyno, noon - 4 * HOUR)).toBe(true);
    expect(isOpen(kosyno, noon - 4.1 * HOUR)).toBe(false);
  });
  it('цілодобовий відчинений завжди', () => expect(isOpen(get('vylok-tiszabecs'), noon + 14 * HOUR)).toBe(true));
  it('знає, коли відчиниться знову', () => {
    expect(opensAgainAt(kosyno, noon)).toBeNull();
    expect(opensAgainAt(kosyno, noon + 10 * HOUR)).toBe(noon + 20 * HOUR);
    expect(opensAgainAt(kosyno, noon - 6 * HOUR)).toBe(noon - 4 * HOUR);
  });
  it('у ніч, коли переводять годинники, не помиляється на годину', () => {
    // 27 березня 2027, 21:30 за Києвом: уночі година зникає.
    expect(opensAgainAt(kosyno, Date.UTC(2027, 2, 27, 19, 30))).toBe(Date.UTC(2027, 2, 28, 5));
    // 24 жовтня 2026, 22:00 за Києвом: уночі година повторюється.
    expect(opensAgainAt(kosyno, Date.UTC(2026, 9, 24, 19))).toBe(Date.UTC(2026, 9, 25, 6));
  });
});

describe('приклад черг', () => {
  it('для кожного пункту і години дає розумне число або null, коли проїзду немає', () => {
    for (const c of CROSSINGS)
      for (const mode of MODES)
        for (const way of WAYS)
          for (let h = 0; h < 168; h += 5) {
            const at = noon + h * HOUR;
            const wait = sampleWait(c, mode, way, at);
            if (!takes(c, mode, way) || !isOpen(c, at)) expect(wait).toBeNull();
            else {
              expect(wait! % 5).toBe(0);
              expect(wait!).toBeGreaterThanOrEqual(0);
              expect(wait!).toBeLessThan(12 * 60);
            }
          }
  });
  it('той самий час дає те саме число', () => {
    const c = get('krakivets-korczowa');
    expect(sampleWait(c, 'bus', 'out', noon)).toBe(sampleWait(c, 'bus', 'out', noon));
  });
  it('у неділю ввечері довше, ніж у вівторок на світанку', () => {
    const c = get('krakivets-korczowa');
    const sunday = Date.UTC(2026, 10, 15, 16);
    const tuesday = Date.UTC(2026, 10, 17, 3);
    expect(sampleWait(c, 'car', 'out', sunday)!).toBeGreaterThan(sampleWait(c, 'car', 'out', tuesday)!);
  });
});

describe('звідки береться число', () => {
  const c = get('krakivets-korczowa');
  const report = (minutes: number, ago: number, extra: Partial<QueueReport> = {}): QueueReport => ({
    crossingId: c.id,
    mode: 'bus',
    direction: 'out',
    minutes,
    at: noon - ago * 60_000,
    ...extra,
  });
  const live: LiveReading = { crossingId: c.id, mode: 'bus', direction: 'out', minutes: 200, at: noon - 20 * 60_000, source: 'nakordoni' };
  const ask = (o: Partial<Parameters<typeof readingFor>[4]>) =>
    readingFor(c, 'bus', 'out', noon, { reports: [], live: [], sample: false, ...o });

  it('без джерел чесно каже, що даних немає', () => expect(ask({})).toBeNull());
  it('власний свіжий час важливіший за все', () => {
    expect(ask({ reports: [report(95, 30)], live: [live], sample: true })).toMatchObject({ minutes: 95, source: 'mine' });
  });
  it('власний час старший за дві години вже не рахується', () => {
    expect(ask({ reports: [report(95, 121)] })).toBeNull();
    expect(ask({ reports: [report(95, 121)], live: [live] })).toMatchObject({ minutes: 200, source: 'nakordoni' });
  });
  it('не плутає напрямок і транспорт', () => {
    expect(ask({ reports: [report(95, 10, { direction: 'in' }), report(95, 10, { mode: 'car' })] })).toBeNull();
  });
  it('живі дані старші за чотири години не показує', () => {
    expect(ask({ live: [{ ...live, at: noon - 241 * 60_000 }] })).toBeNull();
  });
  describe('числа від людей', () => {
    const at = (source: LiveReading['source'], minutes: number, ago: number, people?: number): LiveReading => ({
      crossingId: 'krakivets-korczowa',
      mode: 'bus',
      direction: 'out',
      minutes,
      at: noon - ago * HOUR,
      source,
      ...(people && { people }),
    });
    it('несуть із собою, скільки людей це сказали', () => {
      expect(ask({ live: [at('community', 40, 0.2, 3)] })).toMatchObject({ minutes: 40, source: 'community', people: 3 });
    });
    it('одна людина могла помилитись: свіжий вимір служби важить більше', () => {
      expect(ask({ live: [at('community', 40, 0.1, 1), at('nakordoni', 90, 0.8)] })).toMatchObject({ source: 'nakordoni' });
    });
    it('вимір застарів на годину: краще слово однієї людини, ніж учорашній сніг', () => {
      expect(ask({ live: [at('community', 40, 0.1, 1), at('nakordoni', 90, 1.2)] })).toMatchObject({ source: 'community' });
    });
    it('двоє й більше: перемагає новіше', () => {
      expect(ask({ live: [at('community', 40, 0.1, 2), at('nakordoni', 90, 0.8)] })).toMatchObject({ source: 'community' });
      expect(ask({ live: [at('community', 40, 0.9, 5), at('nakordoni', 90, 0.2)] })).toMatchObject({ source: 'nakordoni' });
    });
  });
  it('приклад лише тоді, коли його ввімкнено', () => expect(ask({ sample: true })).toMatchObject({ source: 'sample' }));
  it('зачинений пункт не має черги', () => {
    const kosyno = get('kosyno-barabas');
    expect(readingFor(kosyno, 'car', 'out', noon + 10 * HOUR, { reports: [], live: [], sample: true })).toBeNull();
  });
});

describe('порівняння', () => {
  it('рівні: до години зелений, до трьох жовтий, далі червоний', () => {
    expect([0, 59, 60, 179, 180, 600].map(levelOf)).toEqual(['go', 'go', 'warn', 'warn', 'stop', 'stop']);
  });
  it('найшвидший серед тих, де є число', () => {
    const rows = [
      { crossing: get('krakivets-korczowa'), reading: { minutes: 300, at: noon, source: 'sample' as const } },
      { crossing: get('smilnytsia-kroscienko'), reading: { minutes: 25, at: noon, source: 'sample' as const } },
      { crossing: get('ustyluh-zosin'), reading: null },
    ];
    expect(fastest(rows)?.crossing.id).toBe('smilnytsia-kroscienko');
    expect(fastest([{ crossing: get('ustyluh-zosin'), reading: null }])).toBeNull();
  });
  it('відстань між Краківцем і Шегинями близько 21 км', () => {
    expect(distanceKm(get('krakivets-korczowa'), get('shehyni-medyka'))).toBeCloseTo(21, 0);
  });
  it('сусіди: найближчі, де можна тим самим способом', () => {
    const near = neighbours(get('krakivets-korczowa'), 'bus', 'out', 2).map((n) => n.crossing.id);
    expect(near).toEqual(['hrushiv-budomierz', 'nyzhankovychi-malhowice']);
  });
  it('найкраща година: найменша черга, з однакових найближча', () => {
    expect(
      bestHour([
        { at: 1, minutes: 60 },
        { at: 2, minutes: 20 },
        { at: 3, minutes: 20 },
        { at: 4, minutes: null },
      ]),
    ).toEqual({ at: 2, minutes: 20 });
    expect(bestHour([{ at: 1, minutes: null }])).toBeNull();
  });
});

describe('найшвидший у кожній країні', () => {
  const row = (id: string, minutes: number | null) => ({
    crossing: get(id),
    reading: minutes === null ? null : { minutes, at: noon, source: 'sample' as const },
  });
  it('порівнює країни між собою і пропускає ті, де даних немає', () => {
    const rows = [
      row('krakivets-korczowa', 200),
      row('smilnytsia-kroscienko', 60),
      row('uzhhorod-vysne-nemecke', null),
      row('chop-tysa-zahony', 90),
    ];
    expect(fastestByCountry(rows).map((r) => [r.crossing.country, r.crossing.id])).toEqual([
      ['PL', 'smilnytsia-kroscienko'],
      ['HU', 'chop-tysa-zahony'],
    ]);
  });
  it('першою стоїть країна, куди зараз найшвидше', () => {
    const rows = [row('krakivets-korczowa', 200), row('uzhhorod-vysne-nemecke', 90), row('chop-tysa-zahony', 25)];
    expect(fastestByCountry(rows).map((r) => r.crossing.country)).toEqual(['HU', 'SK', 'PL']);
  });
});

describe('таймер у черзі', () => {
  const MIN = 60_000;
  const queue = { crossingId: 'krakivets-korczowa', mode: 'bus', direction: 'out', startedAt: noon } as const;

  it('без показання черги колір росте лише з часом', () => {
    expect(queueState(queue, noon + 10 * MIN)).toEqual({ minutes: 10, level: 'go', until: null, late: false });
    expect(queueState(queue, noon + 70 * MIN).level).toBe('warn');
  });
  it('на «червоному» пункті таймер не починає із зеленого і знає, коли приблизно підійде черга', () => {
    expect(queueState({ ...queue, expected: 200 }, noon)).toEqual({ minutes: 0, level: 'stop', until: noon + 200 * MIN, late: false });
  });
  it('чекаєш довше, ніж показувала черга: так і каже, а колір уже за справжнім часом', () => {
    expect(queueState({ ...queue, expected: 45 }, noon + 65 * MIN)).toEqual({ minutes: 65, level: 'warn', until: null, late: true });
  });
  it("якщо годинник телефона перевели назад, час не стає від'ємним", () => {
    expect(queueState(queue, noon - 5 * MIN).minutes).toBe(0);
  });
});

describe('рядок пункту', () => {
  const kosyno = get('kosyno-barabas'); // 08:00–20:00
  it('про цілодобовий пункт нічого не пише: так працює більшість', () => expect(hoursNote(get('krakivets-korczowa'), noon)).toBeNull());
  it('пише лише винятки, і обидві години за годинником телефона: у Польщі він іде на годину позаду Києва', () => {
    expect(hoursNote(kosyno, noon)).toBe(`до ${clockTime(noon + 8 * HOUR)}`);
    expect(hoursNote(kosyno, noon + 10 * HOUR)).toBe(`зачинено до ${clockTime(noon + 20 * HOUR)}`);
  });
  it('показання старше години вже не таке певне', () => {
    const reading = (ago: number, source: 'nakordoni' | 'sample') => ({ minutes: 30, at: noon - ago * 60_000, source });
    expect(isFaded(reading(59, 'nakordoni'), noon)).toBe(false);
    expect(isFaded(reading(61, 'nakordoni'), noon)).toBe(true);
    expect(isFaded(reading(61, 'sample'), noon)).toBe(false);
  });
});

it('власні черги на пункті: лише його, спершу найновіші', () => {
  const report = (crossingId: string, ago: number): QueueReport => ({
    crossingId,
    mode: 'bus',
    direction: 'out',
    minutes: ago,
    at: noon - ago * HOUR,
  });
  const all = [report('krakivets-korczowa', 90), report('shehyni-medyka', 10), report('krakivets-korczowa', 40)];
  expect(myWaits(all, 'krakivets-korczowa').map((r) => r.minutes)).toEqual([40, 90]);
});

it('рушій телефона не вміє київського часу: пункт усе одно відкривається, за годинником телефона', () => {
  const parts = jest.spyOn(Intl.DateTimeFormat.prototype, 'formatToParts');
  const now = new Date(2026, 11, 25, 14, 20).getTime();
  const local = { hour: 14, minute: 20, weekday: 4 };
  parts.mockImplementation(() => {
    throw new TypeError('formatToParts is not a function');
  });
  expect(kyivTime(now)).toEqual(local);
  parts.mockReturnValue([{ type: 'literal', value: '14:20' }]);
  expect(kyivTime(now)).toEqual(local);
  parts.mockRestore();
});
