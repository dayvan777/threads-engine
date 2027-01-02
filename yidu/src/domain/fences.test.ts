import { CROSSINGS, crossing } from '@/data/crossings';
import { toDay, toISO } from '@/lib/dates';
import {
  arm,
  type FenceContext,
  type FenceEvent,
  type Fences,
  MAX_ZONES,
  newFences,
  onFence,
  pickZones,
  readFences,
  sideOf,
} from './fences';
import type { Place } from './scan';
import type { Traveler, Trip } from './travel';

const today = toDay('2026-12-25');
const MIN = 60_000;
const HOUR = 60 * MIN;
const NOON = today * 86_400_000 + 12 * HOUR;
const me: Traveler = { id: 'me', name: 'Марта', child: false, status: { kind: 'visaFree' }, passport: {} };
const trip = (more: Partial<Trip>): Trip => ({ id: 't1', travelerIds: ['me'], country: 'PL', start: '2026-12-10', end: null, ...more });

const LVIV = { lat: 49.84, lon: 24.03 };
const CHERNIVTSI = { lat: 48.29, lon: 25.94 };
const ODESA = { lat: 46.48, lon: 30.73 };

describe('за якими пунктами стежити', () => {
  const pick = (at: Place | null, trips: Trip[] = [], used: string[] = []) => pickZones({ at, trips, me, today, used });

  it('не більше двадцяти, і всі справжні', () => {
    for (const at of [LVIV, CHERNIVTSI, ODESA, null]) {
      const ids = pick(at);
      expect(ids).toHaveLength(MAX_ZONES);
      expect(new Set(ids).size).toBe(MAX_ZONES);
      expect(ids.every((id) => crossing(id))).toBe(true);
    }
  });

  it('найближчі до людини є завжди', () => {
    expect(pick(LVIV)).toEqual(
      expect.arrayContaining([
        'krakivets-korczowa',
        'shehyni-medyka',
        'rava-ruska-hrebenne',
        'hrushiv-budomierz',
        'nyzhankovychi-malhowice',
        'smilnytsia-kroscienko',
      ]),
    );
    expect(pick(CHERNIVTSI)).toEqual(expect.arrayContaining(['porubne-siret', 'diakivtsi-racovat', 'krasnoilsk-vicovu-de-sus']));
  });

  it('пункт із запланованої поїздки не губиться, хоч би де була людина', () => {
    const quiet = 'mali-selmentsi-velke-slemence';
    expect(pick(ODESA)).not.toContain(quiet);
    expect(pick(ODESA, [trip({ country: 'SK', start: '2027-01-03', end: '2027-01-09', crossingId: quiet })])).toContain(quiet);
  });

  it('де людина вже їздила, там стежимо теж', () => {
    const quiet = 'dzvinkove-lonya';
    expect(pick(ODESA)).not.toContain(quiet);
    expect(pick(ODESA, [trip({ country: 'HU', start: '2026-10-01', end: '2026-10-05', crossingId: quiet })])).toContain(quiet);
    expect(pick(ODESA, [], [quiet])).toContain(quiet);
  });

  it('за тих самих умов вибір той самий: зони не треба переставляти', () => {
    expect(pick(LVIV)).toEqual(pick({ lat: 49.8401, lon: 24.0301 }));
  });
});

describe('з якого боку кордону людина', () => {
  // Міста й села обабіч пунктів. Мапа тут помиляється на кілька кілометрів, тому питаємо не її, а напрямок від пункту.
  it.each<[string, Place, Place]>([
    ['krakivets-korczowa', { lat: 49.966, lon: 23.16 }, { lat: 49.945, lon: 23.07 }],
    ['shehyni-medyka', { lat: 49.797, lon: 22.99 }, { lat: 49.804, lon: 22.93 }],
    ['rava-ruska-hrebenne', { lat: 50.233, lon: 23.628 }, { lat: 50.287, lon: 23.567 }],
    ['yahodyn-dorohusk', { lat: 51.21, lon: 23.94 }, { lat: 51.165, lon: 23.785 }],
    ['uzhhorod-vysne-nemecke', { lat: 48.624, lon: 22.295 }, { lat: 48.667, lon: 22.245 }],
    ['chop-tysa-zahony', { lat: 48.432, lon: 22.206 }, { lat: 48.401, lon: 22.17 }],
    ['luzhanka-beregsurany', { lat: 48.19, lon: 22.62 }, { lat: 48.155, lon: 22.545 }],
    ['porubne-siret', { lat: 48.03, lon: 26.05 }, { lat: 47.95, lon: 26.067 }],
    ['solotvyno-sighetu', { lat: 47.962, lon: 23.87 }, { lat: 47.922, lon: 23.893 }],
  ])('%s', (id, home, away) => {
    expect(sideOf(crossing(id)!, home)).toBe('home');
    expect(sideOf(crossing(id)!, away)).toBe('away');
  });

  it('для кожного пункту знає, куди веде дорога з України', () => {
    for (const c of CROSSINGS) {
      const around = Array.from({ length: 8 }, (_, i) =>
        sideOf(c, { lat: c.lat + 0.03 * Math.cos((i * Math.PI) / 4), lon: c.lon + 0.045 * Math.sin((i * Math.PI) / 4) }),
      );
      expect([c.id, around.includes('home'), around.includes('away')]).toEqual([c.id, true, true]);
    }
  });

  it('далеко від пункту вірить уже мапі', () => {
    const krakivets = crossing('krakivets-korczowa')!;
    expect(sideOf(krakivets, LVIV)).toBe('home');
    expect(sideOf(krakivets, { lat: 50.04, lon: 22.0 })).toBe('away');
  });

  it('на самій лінії не вгадує', () => {
    const c = crossing('krakivets-korczowa')!;
    expect(sideOf(c, { lat: c.lat, lon: c.lon })).toBeNull();
  });
});

const KRAKIVETS = 'krakivets-korczowa';
const UA = { lat: 49.966, lon: 23.16 };
const PL = { lat: 49.945, lon: 23.07 };
const AT_HOME: FenceContext = { trips: [], me, today, queue: null };
const ABROAD: FenceContext = { ...AT_HOME, trips: [trip({})] };
const ready = arm(
  newFences(),
  CROSSINGS.slice(0, 20).map((c) => c.id),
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
    expect(said[1]).toMatchObject({ title: 'Схоже, ти вже в Польщі', href: '/stamp?kind=in&crossing=krakivets-korczowa' });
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
    expect(said[1]).toMatchObject({ title: 'Схоже, ти вже в Україні', href: '/stamp?kind=out&crossing=krakivets-korczowa' });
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
    ).toMatchObject({ title: 'Кордон уже позаду?', href: '/stamp?kind=in&crossing=krakivets-korczowa' });
    expect(
      play(
        [
          [0, 'enter', null],
          [160, 'exit', null],
        ],
        ABROAD,
      ).said[1],
    ).toMatchObject({ title: 'Кордон уже позаду?', href: '/stamp?kind=out&crossing=krakivets-korczowa' });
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
