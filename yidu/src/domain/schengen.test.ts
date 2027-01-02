import * as fc from 'fast-check';
import { toDay, toISO } from '@/lib/dates';
import {
  assessTrip,
  barcode,
  earliestStart,
  LIMIT,
  longestStays,
  maxStay,
  overstay,
  type Stay,
  usedOn,
  WINDOW,
} from './schengen';

const stay = (start: string, end: string): Stay => ({ start: toDay(start), end: toDay(end) });

/** Повільний, зате очевидний перерахунок: по одному дню, як це робив би прикордонник з календарем. */
const naiveUsed = (stays: Stay[], day: number) => {
  let n = 0;
  for (let d = day - (WINDOW - 1); d <= day; d++) if (stays.some((s) => d >= s.start && d <= s.end)) n++;
  return n;
};
const naiveMaxStay = (stays: Stay[], from: number) => {
  let k = 0;
  while (k < 400 && naiveUsed([...stays, { start: from, end: from + k }], from + k) <= LIMIT) k++;
  return k;
};
const staysArb = fc
  .array(fc.record({ start: fc.integer({ min: 0, max: 500 }), length: fc.integer({ min: 1, max: 70 }) }), { maxLength: 7 })
  .map((list) => list.map(({ start, length }) => ({ start, end: start + length - 1 })));

describe('скільки днів використано', () => {
  it("день в'їзду і день виїзду рахуються обидва", () => {
    expect(usedOn([stay('2026-12-01', '2026-12-05')], toDay('2026-12-25'))).toBe(5);
    expect(usedOn([stay('2026-12-01', '2026-12-01')], toDay('2026-12-25'))).toBe(1);
  });

  it('дивиться рівно на 180 днів, включно з сьогоднішнім', () => {
    const day = toDay('2026-12-25');
    const edge = day - 179;
    expect(usedOn([{ start: edge, end: edge }], day)).toBe(1);
    expect(usedOn([{ start: edge - 1, end: edge - 1 }], day)).toBe(0);
  });

  it('поїздки, що перетинаються або стикуються одним днем, не рахує двічі', () => {
    const stays = [stay('2026-12-01', '2026-12-10'), stay('2026-12-10', '2026-12-12'), stay('2026-12-05', '2026-12-08')];
    expect(usedOn(stays, toDay('2026-12-25'))).toBe(12);
  });

  it('майбутні поїздки не впливають на сьогодні', () => {
    expect(usedOn([stay('2027-01-03', '2027-01-10')], toDay('2026-12-25'))).toBe(0);
  });

  it('збігається з перерахунком по одному дню', async () => {
    await fc.assert(
      fc.property(staysArb, fc.integer({ min: 0, max: 800 }), (stays, day) => {
        expect(usedOn(stays, day)).toBe(naiveUsed(stays, day));
      }),
    );
  });
});

describe('скільки можна бути поспіль', () => {
  it('без поїздок: рівно 90 днів, рахуючи день в\'їзду', () => {
    const r = maxStay([], toDay('2026-01-01'));
    expect(r.days).toBe(90);
    expect(toISO(r.until!)).toBe('2026-03-31');
  });

  it("після повних 90 днів в'їхати завтра не можна", () => {
    const stays = [stay('2026-01-01', '2026-03-31')];
    expect(maxStay(stays, toDay('2026-04-01'))).toEqual({ days: 0, until: null });
  });

  it('старі дні випадають під час поїздки, тому можна більше, ніж 90 мінус використані', () => {
    // 60 днів на самому краю вікна: до кінця нової поїздки вони встигнуть випасти.
    const from = toDay('2026-12-25');
    const stays = [{ start: from - 179, end: from - 120 }];
    expect(LIMIT - usedOn(stays, from)).toBe(30);
    expect(maxStay(stays, from).days).toBe(90);
  });

  it('після 90 днів відсутності поспіль знову доступні повні 90 днів', async () => {
    await fc.assert(
      fc.property(staysArb, (stays) => {
        const last = stays.length ? Math.max(...stays.map((s) => s.end)) : 0;
        expect(maxStay(stays, last + 91).days).toBe(90);
      }),
    );
  });

  it('збігається з перерахунком по одному дню', async () => {
    await fc.assert(
      fc.property(staysArb, fc.integer({ min: 0, max: 700 }), (stays, from) => {
        const past = stays.filter((s) => s.start <= from);
        const r = maxStay(past, from);
        expect(r.days).toBe(naiveMaxStay(past, from));
        expect(r.until).toBe(r.days === 0 ? null : from + r.days - 1);
      }),
      { numRuns: 300 },
    );
  });
});

describe('коли найраніше можна поїхати', () => {
  it('після повних 90 днів чекає, поки з вікна випаде перший день', () => {
    const stays = [stay('2026-01-01', '2026-03-31')];
    expect(toISO(earliestStart(stays, toDay('2026-04-01'), 1)!)).toBe('2026-06-30');
    expect(toISO(earliestStart(stays, toDay('2026-04-01'), 90)!)).toBe('2026-06-30');
  });

  it('повертає той самий день, якщо можна вже', () => {
    expect(earliestStart([], toDay('2026-12-25'), 14)).toBe(toDay('2026-12-25'));
  });

  it('не пропонує дати, які зламають вже заплановану поїздку', () => {
    const from = toDay('2026-12-25');
    const past = { start: from - 100, end: from - 31 }; // 70 днів
    const planned = { start: from + 30, end: from + 44 }; // 15 днів, влазить: 85 з 90
    // 10 днів прямо зараз: 80, усе гаразд сьогодні, але в січні вийде 95.
    const start = earliestStart([past, planned], from, 10)!;
    expect(assessTrip([past, planned], { start, end: start + 9 }).ok).toBe(true);
    expect(start).toBeGreaterThan(planned.end);
  });

  it('пропонує дати, які не накладаються на вже записану поїздку', () => {
    const from = toDay('2026-12-25');
    const planned = { start: from + 3, end: from + 9 };
    expect(earliestStart([planned], from, 3)).toBe(from);
    expect(earliestStart([planned], from, 4)).toBe(from + 10);
  });

  it('довше за 90 днів не можна ніколи', () => {
    expect(earliestStart([], toDay('2026-12-25'), 91)).toBeNull();
  });
});

describe('перевірка поїздки', () => {
  const from = toDay('2026-12-25');

  it('каже «можна» і скільки лишиться після', () => {
    const r = assessTrip([{ start: from - 60, end: from - 41 }], { start: from, end: from + 9 });
    expect(r).toMatchObject({ ok: true, length: 10, overBy: 0, usedAtEnd: 30, leftAfter: 60, breaksLater: null });
  });

  it('каже, скільки днів зайві і до якого дня можна', () => {
    const past = { start: from - 100, end: from - 21 }; // 80 днів
    const r = assessTrip([past], { start: from, end: from + 13 }); // хочемо 14, можна 10
    expect(r.ok).toBe(false);
    expect(r.overBy).toBe(4);
    expect(r.lastGood).toBe(from + 9);
    expect(r.breaksLater).toBeNull();
  });

  it("якщо не можна навіть в'їхати, останнього доброго дня немає", () => {
    const past = { start: from - 90, end: from - 1 };
    const r = assessTrip([past], { start: from, end: from + 2 });
    expect(r).toMatchObject({ ok: false, overBy: 3, lastGood: null });
  });

  it('помічає, що нова поїздка зламає пізнішу заплановану', () => {
    const past = { start: from - 100, end: from - 31 }; // 70
    const planned = { start: from + 30, end: from + 44 }; // 15
    const r = assessTrip([past, planned], { start: from, end: from + 9 }); // 10
    expect(r.ok).toBe(false);
    expect(r.overBy).toBe(0);
    expect(r.breaksLater).toBe(from + 30 + 10); // 70 + 10 + 10 = 90, наступний день зайвий
  });

  it('не звинувачує нову поїздку в порушенні, яке було й без неї', () => {
    const old = { start: from - 400, end: from - 300 }; // 101 день, давнє перевищення
    const r = assessTrip([old], { start: from, end: from + 5 });
    expect(r).toMatchObject({ ok: true, overBy: 0, breaksLater: null });
  });

  it('останній добрий день не ламає й пізніших поїздок', () => {
    const past = { start: from - 100, end: from - 31 }; // 70
    const planned = { start: from + 30, end: from + 44 }; // 15, разом 85
    const r = assessTrip([past, planned], { start: from, end: from + 24 }); // 25: зайві і тут, і потім
    expect(r).toMatchObject({ ok: false, lastGood: from + 4, overBy: 20, breaksLater: from + 30 });
    expect(assessTrip([past, planned], { start: from, end: from + 4 }).ok).toBe(true);
    expect(assessTrip([past, planned], { start: from, end: from + 5 }).ok).toBe(false);
  });

  it('поїздка вміщається, але ламає пізнішу навіть одним днем: доброго дня немає', () => {
    const past = { start: from - 100, end: from - 26 }; // 75
    const planned = { start: from + 30, end: from + 44 }; // 15, разом рівно 90
    expect(assessTrip([past, planned], { start: from, end: from + 3 })).toMatchObject({ ok: false, overBy: 0, lastGood: null });
  });

  it('рахує лише ті дні поїздки, які входять у правило', () => {
    const past = { start: from - 95, end: from - 11 }; // 85
    const trip = { start: from, end: from + 19 };
    // Перші десять днів діє посвідка, тож у лічильник ідуть тільки останні десять, а вільних п'ять.
    const r = assessTrip([past], trip, [{ start: from + 10, end: from + 19 }]);
    expect(r).toMatchObject({ ok: false, length: 20, overBy: 5, lastGood: from + 14, usedAtEnd: 95 });
    expect(assessTrip([past], trip, [])).toMatchObject({ ok: true, length: 20, overBy: 0, lastGood: from + 19, usedAtEnd: 85, leftAfter: 5 });
  });

  it('скорочена до останнього доброго дня поїздка вміщається завжди, а на день довша вже ні', async () => {
    await fc.assert(
      fc.property(staysArb, fc.integer({ min: 100, max: 500 }), fc.integer({ min: 1, max: 100 }), (stays, start, length) => {
        const end = start + length - 1;
        const { ok, lastGood } = assessTrip(stays, { start, end });
        if (ok) return expect(lastGood).toBe(end);
        if (lastGood !== null) expect(assessTrip(stays, { start, end: lastGood }).ok).toBe(true);
        expect(assessTrip(stays, { start, end: (lastGood ?? start - 1) + 1 }).ok).toBe(false);
      }),
      { numRuns: 150 },
    );
  });

  it('кількість зайвих днів збігається з перерахунком по одному дню', async () => {
    await fc.assert(
      fc.property(staysArb, fc.integer({ min: 200, max: 600 }), fc.integer({ min: 1, max: 120 }), (stays, start, length) => {
        const past = stays.filter((s) => s.end < start);
        const trip = { start, end: start + length - 1 };
        let bad = 0;
        for (let d = trip.start; d <= trip.end; d++) if (naiveUsed([...past, trip], d) > LIMIT) bad++;
        expect(assessTrip(past, trip).overBy).toBe(bad);
      }),
      { numRuns: 200 },
    );
  });
});

describe('перевищення', () => {
  it('рахує дні понад ліміт станом на сьогодні', () => {
    const from = toDay('2026-01-01');
    expect(overstay([{ start: from, end: from + 89 }], from + 89)).toBe(0);
    expect(overstay([{ start: from, end: from + 92 }], from + 92)).toBe(3);
    expect(overstay([{ start: from, end: from + 92 }], from + 90)).toBe(1);
  });

  it('давнє перевищення, яке вже минуло, сьогоднішнім не рахує', () => {
    const day = toDay('2026-12-25');
    const long = stay('2025-01-01', '2025-04-05'); // 95 днів торік
    expect(overstay([long, { start: day - 5, end: day }], day)).toBe(0);
  });

  it("повернувся, хоча дні ще не звільнились: рахує й попередні зайві", () => {
    const day = toDay('2026-12-25');
    expect(overstay([{ start: day - 100, end: day - 6 }, { start: day, end: day }], day)).toBe(6);
  });

  it('хто живе там рік, у того зайвий кожен день після дев\'яностого', () => {
    expect(overstay([{ start: 0, end: 364 }], 364)).toBe(275);
  });
});

describe('штрихкод', () => {
  it('має рівно 180 рисок, остання це обраний день', () => {
    const day = toDay('2026-12-25');
    const code = barcode([{ start: day - 2, end: day }, { start: day - 179, end: day - 178 }], day);
    expect(code).toHaveLength(180);
    expect(code[179]).toBe(true);
    expect(code[176]).toBe(false);
    expect(code.filter(Boolean)).toHaveLength(5);
    expect(code[0] && code[1]).toBe(true);
  });
});

describe("на скільки днів можна в'їхати кожного дня", () => {
  it('без поїздок у запасі всі 90', () => {
    expect(longestStays([], 0, 3)).toEqual([90, 90, 90, 90]);
  });

  it('дні, які закриває посвідка, ліміту не забирають', () => {
    // Діє ще п'ять днів, а далі знову повні 90.
    expect(longestStays([], 0, 1, [{ start: -Infinity, end: 4 }])).toEqual([95, 94]);
    // Без кінця дії не обмежує взагалі.
    expect(longestStays([], 0, 0, [{ start: -Infinity, end: Infinity }])).toEqual([Infinity]);
    // Почне діяти за 20 днів: доти має вистачити звичайних.
    expect(longestStays([{ start: -60, end: -1 }], 0, 0, [{ start: 20, end: Infinity }])).toEqual([Infinity]);
    expect(longestStays([{ start: -80, end: -1 }], 0, 0, [{ start: 20, end: Infinity }])).toEqual([10]);
    // Дві посвідки поспіль: лічильник чекає на перерві між ними.
    expect(longestStays([], 0, 0, [{ start: -Infinity, end: 4 }, { start: 15, end: 24 }])).toEqual([105]);
  });

  it('із посвідкою теж збігається з перевіркою кожної довжини окремо', async () => {
    const freeArb = fc.record({ start: fc.integer({ min: 0, max: 620 }), length: fc.integer({ min: 1, max: 40 }) });
    await fc.assert(
      fc.property(staysArb, fc.integer({ min: 0, max: 620 }), freeArb, (stays, start, { start: a, length }) => {
        const free = { start: a, end: a + length - 1 };
        const parts = (end: number) =>
          [{ start, end: Math.min(end, free.start - 1) }, { start: Math.max(start, free.end + 1), end }].filter((x) => x.end >= x.start);
        let n = 0;
        while (n < 200 && assessTrip(stays, { start, end: start + n }, parts(start + n)).ok) n++;
        expect(longestStays(stays, start, start, [free])).toEqual([n]);
      }),
      { numRuns: 60 },
    );
  });

  it('збігається з перевіркою кожної довжини окремо', async () => {
    const naive = (stays: Stay[], start: number) => {
      let n = 0;
      while (n < LIMIT && assessTrip(stays, { start, end: start + n }).ok) n++;
      return n;
    };
    await fc.assert(
      fc.property(staysArb, fc.integer({ min: 0, max: 620 }), (stays, from) => {
        expect(longestStays(stays, from, from + 2)).toEqual([0, 1, 2].map((i) => naive(stays, from + i)));
      }),
      { numRuns: 60 },
    );
  });
});
