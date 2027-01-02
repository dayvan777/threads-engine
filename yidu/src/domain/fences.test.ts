import { CROSSINGS } from '@/data/crossings';
import { toDay, toISO } from '@/lib/dates';
import { arm, type FenceContext, type FenceEvent, type Fences, LEASH, newFences, onFence, readFences } from './fences';
import type { Place } from './scan';
import type { Traveler, Trip } from './travel';

const today = toDay('2026-12-25');
const MIN = 60_000;
const HOUR = 60 * MIN;
const NOON = today * 86_400_000 + 12 * HOUR;
const me: Traveler = { id: 'me', name: 'Марта', child: false, status: { kind: 'visaFree' }, passport: {} };
const trip = (more: Partial<Trip>): Trip => ({ id: 't1', travelerIds: ['me'], country: 'PL', start: '2026-12-10', end: null, ...more });

const KRAKIVETS = 'krakivets-korczowa';
const UA = { lat: 49.966, lon: 23.16 };
const PL = { lat: 49.945, lon: 23.07 };
const AT_HOME: FenceContext = { trips: [], me, today, queue: null };
const ABROAD: FenceContext = { ...AT_HOME, trips: [trip({})] };
const ready = arm(
  newFences(),
  CROSSINGS.slice(0, 19).map((c) => c.id),
  NOON - 5 * HOUR,
);

/** Кілька подій поспіль: хвилина від полудня, подія, де людина. Повертає все, що сказав застосунок. */
type Step = [minute: number, kind: FenceEvent['kind'], place: Place | null, more?: { id?: string; on?: Partial<FenceContext> }];
const play = (steps: Step[], context: FenceContext = AT_HOME, from: Fences = ready) => {
  let state = from;
  const said = steps.map(([minute, kind, place, more]) => {
    const at = NOON + minute * MIN;
    const next = onFence(
      state,
      { id: more?.id ?? KRAKIVETS, kind, at, place },
      { ...context, today: Math.floor(at / 86_400_000), ...more?.on },
    );
    state = next.state;
    return next.say;
  });
  return { state, said, words: said.map((s) => s && s.title) };
};

describe('біля пункту', () => {
  it('питає, чи засікти чергу, і веде до цього пункту', () => {
    const { said } = play([[0, 'enter', UA]]);
    expect(said[0]).toMatchObject({ title: 'Ти біля пункту «Краківець»', href: '/crossing/krakivets-korczowa' });
    expect(said[0]!.body).toContain('Засікти чергу?');
  });

  it('з того боку називає пункт так, як на вказівнику', () => {
    expect(play([[0, 'enter', PL]], ABROAD).words).toEqual(['Ти біля пункту «Корчова»']);
  });

  it('мовчить, коли зони щойно поставлено: людина й так тримає телефон', () => {
    const { said, state } = play([[0, 'enter', UA]], AT_HOME, arm(newFences(), [KRAKIVETS], NOON - 5000));
    expect(said).toEqual([null]);
    expect(state.inside[KRAKIVETS]).toBeDefined();
  });

  it('мовчить, коли чергу вже засічено', () => {
    const queue = { crossingId: KRAKIVETS, mode: 'bus', direction: 'out', startedAt: NOON } as const;
    expect(play([[0, 'enter', UA]], { ...AT_HOME, queue }).said).toEqual([null]);
  });

  it('не повторюється, коли звʼязок стрибає туди й назад', () => {
    expect(
      play([
        [0, 'enter', UA],
        [9, 'exit', UA],
        [12, 'enter', UA],
        [70, 'exit', UA],
        [90, 'enter', UA],
      ]).words,
    ).toEqual(['Ти біля пункту «Краківець»', null, null, null, null]);
  });

  it('другий пункт поруч мовчить годину, а потім знову допоможе', () => {
    const id = 'hrushiv-budomierz';
    const place = { lat: 50.09, lon: 23.31 };
    expect(
      play([
        [0, 'enter', UA],
        [20, 'enter', place, { id }],
      ]).words[1],
    ).toBeNull();
    expect(
      play([
        [0, 'enter', UA],
        [9, 'exit', UA],
        [95, 'enter', place, { id }],
      ]).words[2],
    ).toBe('Ти біля пункту «Грушів»');
  });

  const DAY = 24 * 60;
  it('хто живе поруч, чує це двічі, а далі тиша', () => {
    const days = [0, 1, 2, 3, 6].flatMap((d): Step[] => [
      [d * DAY, 'enter', UA],
      [d * DAY + 30, 'exit', UA],
    ]);
    expect(play(days).words.filter(Boolean)).toHaveLength(2);
  });

  it('хто живе просто в зоні, не чує нічого після першої ж ночівлі', () => {
    const from = arm(newFences(), [KRAKIVETS], NOON);
    expect(
      play(
        [
          [0, 'enter', UA],
          [2 * DAY, 'exit', UA],
          [2 * DAY + 600, 'enter', UA],
          [3 * DAY, 'exit', UA],
          [3 * DAY + 60, 'enter', UA],
        ],
        AT_HOME,
        from,
      ).words.filter(Boolean),
    ).toHaveLength(0);
  });

  it('хто справді часто їздить, того не мовчимо', () => {
    const trips = [trip({ start: toISO(today - 4), end: toISO(today - 2) })];
    const days = [0, 1, 2, 3].flatMap((d): Step[] => [
      [d * DAY, 'enter', UA],
      [d * DAY + 30, 'exit', UA],
    ]);
    expect(play(days, { ...AT_HOME, trips }).words.filter(Boolean)).toHaveLength(4);
  });
});

describe('після кордону', () => {
  it("в'їхали: питає про штамп і нічого не записує сам", () => {
    const { said } = play([
      [0, 'enter', UA],
      [200, 'exit', PL],
    ]);
    expect(said[1]).toMatchObject({ title: 'Схоже, ти вже в Польщі', href: '/stamp?kind=in&crossing=krakivets-korczowa&on=2026-12-25' });
    expect(said[1]!.body).toContain('Поставити штамп?');
  });

  it('повернулись: питає про виїзд', () => {
    const { said } = play(
      [
        [0, 'enter', PL],
        [90, 'exit', UA],
      ],
      ABROAD,
    );
    expect(said[1]).toMatchObject({ title: 'Схоже, ти вже в Україні', href: '/stamp?kind=out&crossing=krakivets-korczowa&on=2026-12-25' });
  });

  it('зони, у яких людини не було, теж «кінчаються», коли iPhone їх ставить: це не подія', () => {
    const { said, state } = play([
      [0, 'exit', UA],
      [0, 'exit', PL, { id: 'shehyni-medyka' }],
    ]);
    expect(said).toEqual([null, null]);
    expect(state).toBe(ready);
  });

  it('розвернулись назад: мовчить', () => {
    expect(
      play([
        [0, 'enter', UA],
        [200, 'exit', UA],
      ]).words[1],
    ).toBeNull();
    expect(
      play(
        [
          [0, 'enter', PL],
          [200, 'exit', PL],
        ],
        ABROAD,
      ).words[1],
    ).toBeNull();
  });

  it('штамп уже стоїть: мовчить', () => {
    expect(
      play([
        [0, 'enter', UA],
        [200, 'exit', PL, { on: { trips: [trip({ start: toISO(today) })] } }],
      ]).words[1],
    ).toBeNull();
  });

  it('двічі за той самий перетин не питає', () => {
    expect(
      play([
        [0, 'enter', UA],
        [200, 'exit', PL],
        [203, 'enter', PL],
        [210, 'exit', PL],
        [215, 'enter', PL],
        [220, 'exit', PL],
      ]).words.filter((w) => w?.startsWith('Схоже')),
    ).toHaveLength(1);
  });

  it('пізніше, ніж у плані: просить звірити день, бо інакше дні порахуються неправильно', () => {
    const trips = [trip({ id: 'late', start: toISO(today - 9), end: toISO(today - 1) })];
    const { said } = play(
      [
        [0, 'enter', PL],
        [90, 'exit', UA],
      ],
      { ...AT_HOME, trips },
    );
    expect(said[1]).toMatchObject({ title: 'Схоже, ти вже в Україні', href: '/trip?id=late' });
    expect(said[1]!.body).toContain('24 грудня');
  });

  it('місце невідоме: коротку зупинку пропускає, а після черги питає обережно', () => {
    expect(
      play([
        [0, 'enter', null],
        [8, 'exit', null],
      ]).words,
    ).toEqual(['Ти біля пункту «Краківець»', null]);
    expect(
      play([
        [0, 'enter', null],
        [160, 'exit', null],
      ]).said[1],
    ).toMatchObject({ title: 'Кордон уже позаду?', href: '/stamp?kind=in&crossing=krakivets-korczowa&on=2026-12-25' });
    expect(
      play(
        [
          [0, 'enter', null],
          [160, 'exit', null],
        ],
        ABROAD,
      ).said[1],
    ).toMatchObject({ title: 'Кордон уже позаду?', href: '/stamp?kind=out&crossing=krakivets-korczowa&on=2026-12-25' });
  });

  it('знає лише, де людина тепер: цього досить, щоб звірити з записами', () => {
    expect(
      play([
        [0, 'enter', null],
        [160, 'exit', PL],
      ]).words[1],
    ).toBe('Схоже, ти вже в Польщі');
    expect(
      play([
        [0, 'enter', null],
        [160, 'exit', UA],
      ]).words[1],
    ).toBeNull();
  });
});

describe('iPhone помиляється', () => {
  /** Пів кілометра за пунктом на мапі, але це досі та сама черга: координати пунктів приблизні. */
  const BOOTH = { lat: 49.954, lon: 23.118 };

  it('на мить загубив місце в черзі й сказав «вийшли»: телефон досі біля пункту, тож чекаємо справжнього виходу', () => {
    const { words, state } = play([
      [0, 'enter', UA],
      [60, 'exit', BOOTH],
    ]);
    expect(words[1]).toBeNull();
    expect(state.inside[KRAKIVETS]).toBeDefined();
    expect(play([[120, 'exit', PL]], AT_HOME, state).words).toEqual(['Схоже, ти вже в Польщі']);
  });

  it('місце невідоме вже другу добу: питає і просить звірити день', () => {
    const { said } = play([
      [0, 'enter', null],
      [30 * 60, 'exit', null],
    ]);
    expect(said[1]).toMatchObject({ title: 'Кордон уже позаду?', body: 'Якщо так, постав штамп і звір день.' });
  });
});

describe('коло навколо телефона', () => {
  const KYIV = { lat: 50.45, lon: 30.52 };
  const wake = (state: Fences, kind: FenceEvent['kind'], seconds: number, place: Place | null) =>
    onFence(state, { id: LEASH, kind, at: NOON + seconds * 1000, place }, AT_HOME);

  it('стає навколо телефона, щойно відкрили застосунок, і далеко від кордону воно велике', () => {
    const { state, arm } = wake(newFences(), 'look', 0, KYIV);
    expect(arm).toBe(true);
    expect(state.leash).toMatchObject({ ...KYIV, radius: 50_000 });
    expect(wake(state, 'look', 600, { lat: 50.46, lon: 30.5 })).toMatchObject({ arm: false, state: { leash: state.leash } });
  });

  it('«вхід» у нього iPhone повідомляє сам після кожного встановлення: це не подія', () => {
    const { state } = wake(newFences(), 'look', 0, KYIV);
    expect(wake(state, 'enter', 1, KYIV).state).toBe(state);
  });

  it('щойно поставлене вже «пройдено»: росте, доки iPhone не погодиться, але не без кінця', () => {
    let { state } = wake(newFences(), 'look', 0, UA);
    const sizes = [state.leash!.radius];
    for (let i = 1; i < 12; i++) {
      const out = wake(state, 'exit', i, UA);
      if (!out.arm) break;
      state = out.state;
      sizes.push(state.leash!.radius);
    }
    expect(sizes).toEqual([3000, 6000, 12_000, 24_000, 48_000, 50_000]);
  });

  it('вийшли, а місця не видно: коло більшає, щоб колись таки прокинутись', () => {
    const { state } = wake(newFences(), 'look', 0, UA);
    const out = wake(state, 'exit', 900, null);
    expect(out).toMatchObject({ arm: true, say: null, state: { leash: { ...UA, radius: 6000 } } });
  });
});

describe("пам'ять про зони", () => {
  it('нові зони не забувають, де людина стоїть, і відпускають тих, за ким більше не стежимо', () => {
    const { state } = play([
      [0, 'enter', UA],
      [2, 'enter', UA, { id: 'hrushiv-budomierz' }],
    ]);
    const next = arm(state, [KRAKIVETS, 'shehyni-medyka'], NOON + HOUR);
    expect(Object.keys(next.inside)).toEqual([KRAKIVETS]);
    expect(next).toMatchObject({ zones: [KRAKIVETS, 'shehyni-medyka'], armedAt: NOON + HOUR });
  });

  it('пропущений вихід наздоганяє, щойно зони поставлено знову', () => {
    const { state } = play([[0, 'enter', UA]]);
    const again = arm(state, state.zones, NOON + 180 * MIN);
    expect(play([[181, 'exit', PL]], AT_HOME, again).words).toEqual(['Схоже, ти вже в Польщі']);
  });

  it('переживає диск, а зіпсоване починає спочатку', () => {
    const { state } = play([[0, 'enter', UA]]);
    expect(readFences(JSON.stringify(state))).toEqual(state);
    for (const raw of [null, '', '{', '[]', '{"zones":5}']) expect(readFences(raw)).toEqual(newFences());
  });
});
