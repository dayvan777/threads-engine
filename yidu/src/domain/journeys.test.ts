import { toDay, toISO } from '@/lib/dates';
import { type Journey, kyiv, type Spot, travel } from '@/testing/phone';
import { checkIn, checkOut, type Data, emptyData, saveTrip } from './changes';
import { undoPocket } from './pocket';
import type { Traveler, Trip } from './travel';

const me: Traveler = { id: 'me', name: 'Марта', child: false, status: { kind: 'visaFree' }, passport: {} };
const son: Traveler = { ...me, id: 'son', name: 'Левко', child: true };
const start = (trips: Trip[] = [], travelers = [me]): Data => ({ ...emptyData(), travelers, activeId: 'me', trips });
const trip = (more: Partial<Trip>): Trip => ({ id: 't', travelerIds: ['me'], country: 'PL', start: '2026-12-20', end: null, ...more });
/** Людина сама ставить штамп. */
const comes = (country: Trip['country'], day: number) => (d: Data) =>
  checkIn(d, { id: `hand-${country}-${day}`, travelerIds: ['me'], country, on: toDay(`2026-12-${day}`) });
const leaves = (day: number) => (d: Data) => checkOut(d, ['me'], toDay(`2026-12-${day}`), () => 'rest');

const KYIV: Spot = [50.45, 30.52];
const LVIV: Spot = [49.84, 24.03];
const KRAKOW: Spot = [50.06, 19.94];
const WROCLAW: Spot = [51.11, 17.04];
const DRESDEN: Spot = [51.05, 13.74];
const BERLIN: Spot = [52.52, 13.4];
const WARSAW: Spot = [52.23, 21.01];
const ODESA: Spot = [46.48, 30.73];
const CHISINAU: Spot = [47.01, 28.86];
const IASI: Spot = [47.16, 27.59];
/** Краківець і Корчова: дорога до черги, черга, дорога після. */
const TO_BORDER: Spot = [49.966, 23.16];
const QUEUE: Spot = [49.957, 23.125];
const PAST_BORDER: Spot = [49.945, 23.07];
/** Німецький кордон біля Ґерліца. */
const ZGORZELEC: Spot = [51.15, 15.03];
const GOERLITZ: Spot = [51.16, 14.93];

const days = (from: string, to: string, country: string, who = ['me']) => ({
  country,
  travelerIds: who,
  start: `2026-12-${from}`,
  end: to && `2026-12-${to}`,
});
/** Без години: що сказано й у якому порядку. */
const words = ({ said }: { said: string[] }) => said.map((line) => line.slice(9));
const about = ({ said }: { said: string[] }) => words({ said }).filter((line) => !line.startsWith('Ти біля'));
const trips = ({ data }: { data: Data }) =>
  data.trips.map(({ country, travelerIds, start, end }) => ({ country, travelerIds, start, end }));

const OUT: Journey['road'] = [
  ['25 06:00', KYIV],
  ['25 12:00', LVIV],
  ['25 13:00', TO_BORDER],
  ['25 13:05', QUEUE],
  ['25 15:00', QUEUE],
  ['25 15:10', PAST_BORDER],
  ['25 18:00', KRAKOW],
];
const BACK: Journey['road'] = [
  ['30 13:00', KRAKOW],
  ['30 16:00', PAST_BORDER],
  ['30 16:05', QUEUE],
  ['30 21:00', QUEUE],
  ['30 21:10', TO_BORDER],
  ['30 22:00', LVIV],
];
const BERLIN_AND_BACK: Journey['road'] = [
  ...OUT,
  ['26 10:00', KRAKOW],
  ['26 13:00', WROCLAW],
  ['26 14:40', ZGORZELEC],
  ['26 14:50', GOERLITZ],
  ['26 16:00', DRESDEN],
  ['26 18:00', BERLIN],
  ['30 04:00', BERLIN],
  ['30 06:00', DRESDEN],
  ['30 07:10', GOERLITZ],
  ['30 07:20', ZGORZELEC],
  ['30 09:00', WROCLAW],
  ['30 12:00', KRAKOW],
  ...BACK,
];

describe('Київ, Краківець, Краків, Берлін і назад', () => {
  it('питає: про Польщу одразу, про Німеччину через три години, про Україну одразу', () => {
    const way = travel({
      road: BERLIN_AND_BACK,
      data: start(),
      hands: [
        ['25 16:00', comes('PL', 25)],
        ['26 22:30', comes('DE', 26)],
      ],
    });
    expect(words(way)).toEqual([
      'Ти біля пункту «Краківець»',
      'Схоже, ти вже в Польщі',
      'Схоже, ти вже в Німеччині',
      'Ти біля пункту «Корчова»',
      'Схоже, ти вже в Україні',
    ]);
    expect(way.said[1]).toMatch(/^25 15:0/);
    expect(way.said[2]).toMatch(/^26 2[01]:/);
    expect(way.said[4]).toMatch(/^30 21:0/);
    expect(way.wrote).toEqual([]);
  });

  it('записує: чотири рядки без жодного дотику, дні ті самі', () => {
    const way = travel({ road: BERLIN_AND_BACK, data: start(), write: true, opens: ['27 12:00'] });
    expect(about(way)).toEqual([]);
    expect(trips(way)).toEqual([days('25', '26', 'PL'), days('26', '30', 'DE')]);
    expect(trips({ data: undoPocket(way.data) })).toEqual([]);
  });

  it('застосунок так і не відкрили: Німеччину все одно дописано, щойно телефон рушив назад', () => {
    const way = travel({ road: BERLIN_AND_BACK, data: start(), write: true });
    expect(trips(way)).toEqual([days('25', '26', 'PL'), days('26', '30', 'DE')]);
  });

  it('за дві з половиною тисячі кілометрів будить застосунок із сотню разів, а вдома жодного', () => {
    expect(travel({ road: BERLIN_AND_BACK, data: start() }).wakes).toBeLessThan(110);
    const town: Journey['road'] = [20, 21, 22, 23, 24, 25].flatMap((d) => [
      [`${d} 08:00`, KYIV],
      [`${d} 09:00`, [50.35, 30.95]],
      [`${d} 18:00`, [50.35, 30.95]],
      [`${d} 19:00`, KYIV],
    ]);
    expect(travel({ road: town, data: start() }).wakes).toBe(0);
  });
});

describe('Одеса, Паланка, Кишинів, Леушень, Ясси', () => {
  const road: Journey['road'] = [
    ['25 08:00', ODESA],
    ['25 09:00', [46.41, 30.27]],
    ['25 09:20', [46.385, 30.095]],
    ['25 10:20', [46.385, 30.095]],
    ['25 11:00', [46.52, 29.66]],
    ['25 12:30', CHISINAU],
    ['27 09:00', CHISINAU],
    ['27 10:30', [46.8, 28.19]],
    ['27 11:10', [46.79, 28.14]],
    ['27 11:20', [46.78, 28.1]],
    ['27 11:40', [46.67, 28.06]],
    ['27 13:00', IASI],
  ];

  it('в Румунії починається Шенген, тож питає одразу, хоч пункт і не на кордоні України', () => {
    const way = travel({ road, data: start(), hands: [['25 13:00', comes('MD', 25)]] });
    expect(about(way)).toEqual(['Схоже, ти вже в Молдові', 'Схоже, ти вже в Румунії']);
    expect(way.said.at(-1)).toMatch(/^27 1[12]:/);
  });

  it('записує обидва боки', () => {
    const way = travel({ road, data: start(), write: true });
    expect(about(way)).toEqual([]);
    expect(trips(way)).toEqual([days('25', '27', 'MD'), days('27', '', 'RO')].map((t) => ({ ...t, end: t.end || null })));
  });

  it('смуга біля Паланки це дорога з України в Україну: нікуди не в’їжджали', () => {
    const strip: Journey['road'] = [
      ['25 08:00', ODESA],
      ['25 09:00', [46.41, 30.27]],
      ['25 09:20', [46.385, 30.095]],
      ['25 09:50', [46.375, 30.02]],
      ['25 11:00', [46.19, 30.34]],
      ['25 20:00', [46.19, 30.34]],
    ];
    expect(about(travel({ road: strip, data: start() }))).toEqual([]);
    expect(travel({ road: strip, data: start(), write: true }).wrote).toEqual([]);
  });
});

describe('переліт із Варшави до Барселони з пересадкою у Відні', () => {
  const VIENNA: Spot = [48.11, 16.57];
  const road: Journey['road'] = [
    ['25 06:00', WARSAW],
    ['25 07:00', [52.166, 20.967]],
    ['25 08:30', [52.166, 20.967]],
    ['25 10:00', VIENNA],
    ['25 15:30', VIENNA],
    ['25 18:00', [41.297, 2.083]],
    ['25 18:40', [41.297, 2.083]],
    ['25 19:20', [41.39, 2.17]],
    ['28 12:00', [41.39, 2.17]],
  ];
  const off: Journey['off'] = [
    ['25 08:20', '25 10:05'],
    ['25 15:20', '25 18:05'],
  ];
  const data = start([trip({ start: '2026-12-10' })]);

  it('у Відні мовчить, навіть якщо чекати п’ять годин, а про Іспанію питає ввечері', () => {
    const way = travel({ road, off, data });
    expect(about(way)).toEqual(['Схоже, ти вже в Іспанії']);
    expect(way.said[0]).toMatch(/^25 2[12]:/);
  });

  it('записує без Австрії', () => {
    const way = travel({ road, off, data, write: true, opens: ['26 11:00'] });
    expect(trips(way).map((t) => `${t.country} ${t.start} ${t.end}`)).toEqual(['PL 2026-12-10 2026-12-25', 'ES 2026-12-25 null']);
  });
});

describe('хто живе біля кордону', () => {
  const HOME: Spot = [49.79, 23.15];
  const MARKET: Spot = [49.798, 22.965];
  const week = (there: Spot) =>
    [15, 16, 17, 18, 19, 20, 21, 22].flatMap((d): [string, Spot][] => [
      [`${d} 08:00`, HOME],
      [`${d} 08:30`, MARKET],
      [`${d} 08:40`, there],
      [`${d} 11:00`, there],
      [`${d} 11:10`, MARKET],
      [`${d} 11:40`, HOME],
    ]);

  it('їздить на базар зі свого боку: про кордон жодного слова, про чергу двічі', () => {
    const way = travel({ road: week(MARKET), data: start(), write: true });
    expect(about(way)).toEqual([]);
    expect(way.said).toHaveLength(2);
    expect(way.wrote).toEqual([]);
  });

  it('базар у Перемишлі за дозволом на місцевий рух: двічі скасували запис, далі лише питаємо', () => {
    const undone = [15, 16, 17, 18, 19, 20, 21, 22].map((d) => [`${d} 10:30`, undoPocket] as const);
    const way = travel({ road: week([49.78, 22.77]), data: start(), write: true, hands: undone });
    expect(new Set(way.wrote.map((line) => line.slice(0, 2)))).toEqual(new Set(['15', '16']));
    expect(way.data.trips).toEqual([]);
    expect(about(way)).toHaveLength(6);
  });
});

it('розвернулись на кордоні після трьох годин черги: мовчимо й нічого не пишемо', () => {
  const road: Journey['road'] = [...OUT.slice(0, 5), ['25 15:10', TO_BORDER], ['25 16:10', LVIV], ['26 12:00', LVIV]];
  for (const write of [false, true]) {
    const way = travel({ road, data: start(), write });
    expect(about(way)).toEqual([]);
    expect(way.wrote).toEqual([]);
  }
});

it('телефон не знає, де він: після черги питає обережно, сам не записує', () => {
  const blind: Journey['blind'] = [['25 12:30', '25 18:00']];
  expect(about(travel({ road: OUT, data: start(), blind }))).toEqual(['Кордон уже позаду?']);
  const way = travel({ road: [...OUT, ['26 18:00', KRAKOW]], data: start(), blind, write: true });
  expect(way.wrote).toEqual([]);
  expect(about(way)).toHaveLength(1);
});

it('на «Кордон уже позаду?» сказали «ні», бо черга ще тягнеться: про справжній перетин питає знову', () => {
  const way = travel({
    road: OUT,
    data: start(),
    // Місця не видно, доки телефон у черзі, а її хвіст виходить за межі зони.
    blind: [['25 13:00', '25 15:12']],
    fooled: [['25 14:00', '25 14:20', TO_BORDER]],
    reply: (word) => (word.title === 'Кордон уже позаду?' ? null : start()),
  });
  expect(about(way)).toEqual(['Кордон уже позаду?', 'Схоже, ти вже в Польщі']);
});

it('на «Кордон уже позаду?» відповіли штампом: дорогу назад теж помітить', () => {
  const back: Journey['road'] = [
    ['25 16:00', PAST_BORDER],
    ['25 16:05', QUEUE],
    ['25 16:15', QUEUE],
    ['25 16:20', TO_BORDER],
    ['25 18:00', LVIV],
    ['26 12:00', LVIV],
  ];
  const way = travel({
    road: [...OUT.slice(0, 6), ...back],
    data: start(),
    blind: [['25 12:30', '25 17:00']],
    reply: (word, _, data) => (word.title === 'Кордон уже позаду?' ? comes('PL', 25)(data) : undefined),
  });
  expect(about(way)).toEqual(['Кордон уже позаду?', 'Схоже, ти вже в Україні']);
});

it('поїздка в плані від сьогодні, а місця на кордоні не видно: про виїзд навпаки не питає', () => {
  const plan = trip({ id: 'plan', start: '2026-12-25', end: '2027-01-03' });
  expect(about(travel({ road: OUT, data: start([plan]), blind: [['25 12:30', '25 18:00']] }))).toEqual([]);
});

it('прилетіли до Белграда й лягли спати: телефон не рухається, тож питає за три години', () => {
  const road: Journey['road'] = [
    ['25 08:00', WARSAW],
    ['25 10:00', WARSAW],
    ['25 12:00', [44.82, 20.29]],
    ['26 09:00', [44.82, 20.29]],
  ];
  const way = travel({ road, data: start([trip({ start: '2026-12-10' })]), off: [['25 09:50', '25 12:05']] });
  expect(way.said).toEqual(['25 15:05 Схоже, ти вже в Сербії']);
});

it('у глушині видно лише вишки: коло не губиться, і питає, щойно місце видно краще', () => {
  const way = travel({ road: OUT, data: start(), rough: [['25 08:00', '25 16:30']] });
  expect(about(way)).toEqual(['Кордон уже позаду?']);
  expect(way.state.land?.code).toBe('PL');
  expect(way.state.leash?.at).toBeGreaterThan(kyiv('25 16:30'));
});

it('у вагоні видно лише вишки: біля межі цього замало, а посеред країни досить', () => {
  const road: Journey['road'] = [
    ['25 20:00', CHISINAU],
    ['25 22:00', CHISINAU],
    ['26 06:00', [44.43, 26.1]],
    ['27 08:00', [44.43, 26.1]],
  ];
  const data = start([trip({ country: 'MD', start: '2026-12-20' })]);
  const rough: Journey['rough'] = [['25 20:00', '27 08:00']];
  expect(about(travel({ road, data, rough }))).toEqual(['Схоже, ти вже в Румунії']);
  const way = travel({ road, data, rough, write: true });
  expect(way.passes.map((p) => [p.kind, p.country])).toEqual([
    ['out', 'MD'],
    ['in', 'RO'],
  ]);
});

it('телефон вимкнули у Львові, увімкнули під Ряшевом: питає раз, сам не записує', () => {
  for (const write of [false, true]) {
    const way = travel({ road: [...OUT, ['27 18:00', KRAKOW]], data: start(), off: [['25 12:10', '25 16:30']], write });
    expect(about(way)).toEqual(['Схоже, ти вже в Польщі']);
    expect(way.wrote).toEqual([]);
  }
});

it('телефон сів у черзі, а ожив за дві доби в Кракові: питає і просить звірити день, сам не записує', () => {
  for (const write of [false, true]) {
    const way = travel({
      road: [...OUT, ['27 18:00', KRAKOW]],
      data: start(),
      off: [['25 14:00', '27 12:00']],
      write,
      opens: ['27 13:00'],
    });
    expect(way.wrote).toEqual([]);
    expect(way.state.ask?.word).toMatchObject({
      title: 'Схоже, ти вже в Польщі',
      body: expect.stringContaining('телефон мовчав, тож звір день'),
    });
  }
});

describe('північ на пункті', () => {
  const road = (enter: string, leave: string, later: string): Journey['road'] => [
    ['24 18:00', LVIV],
    [enter, QUEUE],
    [leave, QUEUE],
    [later, PAST_BORDER],
    ['25 06:00', KRAKOW],
  ];

  it('за київським уже 25-те, за польським ще 24-те: день польський', () => {
    const way = travel({ road: road('24 21:00', '25 00:20', '25 00:30'), data: start(), write: true });
    expect(way.wrote).toEqual([expect.stringMatching(/in PL 24$/)]);
  });

  it('черга почалась до півночі, скінчилась після: записує й каже, що день непевний', () => {
    const way = travel({ road: road('24 22:00', '25 02:00', '25 02:10'), data: start(), write: true });
    expect(way.wrote).toEqual([expect.stringMatching(/in PL 25\?$/)]);
  });
});

it('два пункти поруч: один перетин, одне питання', () => {
  const road: Journey['road'] = [
    ['25 08:00', [48.02, 23.6]],
    ['25 09:00', [47.962, 23.87]],
    ['25 09:05', [47.943, 23.873]],
    ['25 10:00', [47.943, 23.873]],
    ['25 10:10', [47.92, 23.89]],
    ['25 10:20', [47.938, 23.935]],
    ['25 10:40', [47.938, 23.935]],
    ['25 12:30', [47.66, 23.58]],
  ];
  expect(about(travel({ road, data: start(), hands: [['25 10:30', comes('RO', 25)]] }))).toEqual(['Схоже, ти вже в Румунії']);
  expect(travel({ road, data: start(), write: true }).wrote).toEqual([expect.stringMatching(/in RO 25$/)]);
});

it('дозвіл забрали посеред поїздки, повернули вже вдома: показує картку, а сам не закриває', () => {
  const way = travel({
    road: [...OUT, ...BACK, ['31 20:00', LVIV]],
    data: start(),
    write: true,
    off: [['26 08:00', '31 10:00']],
    opens: ['31 10:00'],
  });
  expect(way.wrote).toEqual([expect.stringMatching(/in PL 25$/)]);
  expect(way.cards.at(-1)).toBe('Схоже, ти вже в Україні');
  expect(way.data.trips[0].end).toBeNull();
});

it('штамп уже поставлено руками: друге питання й другий запис зайві', () => {
  for (const write of [false, true]) {
    const way = travel({ road: OUT, data: start(), write, hands: [['25 14:30', comes('PL', 25)]] });
    expect(about(way)).toEqual([]);
    expect(way.wrote).toEqual([]);
    expect(way.data.trips).toHaveLength(1);
  }
});

describe('місце, якому не можна вірити', () => {
  const night: Journey['road'] = [
    ['25 00:00', ODESA],
    ['26 12:00', ODESA],
  ];
  const CONSTANTA: Spot = [44.17, 28.63];

  it('під час тривоги GPS показує Румунію: телефон мовчить і нічого не пише', () => {
    for (const write of [false, true]) {
      const way = travel({ road: night, data: start(), write, fooled: [['25 01:00', '25 06:00', CONSTANTA]] });
      expect(way.said).toEqual([]);
      expect(way.wrote).toEqual([]);
    }
  });

  it('відкрили застосунок саме тоді: лише картка, і вона зникає, щойно телефон отямився', () => {
    const way = travel({ road: night, data: start(), fooled: [['25 01:00', '25 06:00', CONSTANTA]], opens: ['25 02:00', '25 09:00'] });
    expect(way.cards).toEqual([null, 'Схоже, ти вже в Румунії', null]);
    expect(way.said).toEqual([]);
  });

  it('сказали «ні»: про ту саму країну мовчить, а справжній кордон за неї вже не ховається', () => {
    const way = travel({
      road: [['24 21:00', LVIV], ...OUT.slice(1)],
      data: start(),
      fooled: [['24 21:00', '25 05:00', BERLIN]],
      off: [['25 05:00', '25 15:20']],
      opens: ['24 23:00', '25 01:00'],
      reply: (word) => (word.title.endsWith('в Німеччині') ? null : undefined),
    });
    // Кожне відкриття показало б картку знову, якби «ні» не запам'яталось.
    expect(way.cards).toEqual([null, null, null]);
    expect(about(way)).toEqual(['Схоже, ти вже в Польщі']);
    expect(way.said.at(-1)).toMatch(/^25 1[67]:/);
  });

  it('Wi-Fi в автобусі каже, що ми в Німеччині: через пів години все на місці', () => {
    const way = travel({
      road: [...OUT, ['27 12:00', KRAKOW]],
      data: start([trip({ start: '2026-12-25' })]),
      write: true,
      fooled: [['25 16:30', '25 17:00', BERLIN]],
    });
    expect(about(way)).toEqual([]);
    expect(way.wrote).toEqual([]);
  });
});

describe('туди й назад за один день', () => {
  const road: Journey['road'] = [
    ['25 06:00', LVIV],
    ['25 07:00', TO_BORDER],
    ['25 07:10', QUEUE],
    ['25 08:00', QUEUE],
    ['25 08:10', PAST_BORDER],
    ['25 08:40', [50.02, 22.68]],
    ['25 10:00', [50.02, 22.68]],
    ['25 10:30', PAST_BORDER],
    ['25 10:40', QUEUE],
    ['25 12:00', QUEUE],
    ['25 12:10', TO_BORDER],
    ['25 14:00', LVIV],
  ];

  it('питає двічі, бо штампів теж два', () => {
    const way = travel({ road, data: start(), hands: [['25 09:00', comes('PL', 25)]] });
    expect(about(way)).toEqual(['Схоже, ти вже в Польщі', 'Схоже, ти вже в Україні']);
  });

  it('записує один день', () => {
    expect(trips(travel({ road, data: start(), write: true }))).toEqual([days('25', '25', 'PL')]);
  });

  it('і знову туди того самого дня: на перше питання вже відповіли, тож це новий перетин', () => {
    const again: Journey['road'] = [
      ['25 12:30', TO_BORDER],
      ['25 12:35', QUEUE],
      ['25 13:20', QUEUE],
      ['25 13:30', PAST_BORDER],
      ['25 16:00', KRAKOW],
    ];
    const way = travel({
      road: [...road.slice(0, -1), ...again],
      data: start(),
      hands: [
        ['25 09:00', comes('PL', 25)],
        ['25 12:20', leaves(25)],
      ],
    });
    expect(about(way)).toEqual(['Схоже, ти вже в Польщі', 'Схоже, ти вже в Україні', 'Схоже, ти вже в Польщі']);
  });

  it('людина скасувала запис: виїзду вже не чіпаємо', () => {
    const way = travel({ road, data: start(), write: true, hands: [['25 09:30', undoPocket]] });
    expect(way.data.trips).toEqual([]);
    expect(way.wrote).toHaveLength(1);
  });
});

it('на питання не відповіли: далі сам не пише, доки записи не збігаються з дорогою', () => {
  const CHOP: Spot = [48.418, 22.17];
  const [TO_CHOP, PAST_CHOP]: Spot[] = [
    [48.459, 22.199],
    [48.375, 22.188],
  ];
  const DEBRECEN: Spot = [47.53, 21.63];
  const road: Journey['road'] = [
    ['10 08:00', LVIV],
    ['10 09:00', TO_BORDER],
    ['10 09:05', QUEUE],
    ['10 11:00', QUEUE],
    ['10 11:10', PAST_BORDER],
    ['10 14:00', KRAKOW],
    ['12 08:00', KRAKOW],
    ['12 11:00', PAST_BORDER],
    ['12 12:00', TO_BORDER],
    ['12 13:00', LVIV],
    ['14 08:00', LVIV],
    ['14 12:00', TO_CHOP],
    ['14 12:05', CHOP],
    ['14 14:00', CHOP],
    ['14 14:10', PAST_CHOP],
    ['14 16:00', DEBRECEN],
    ['16 08:00', DEBRECEN],
    ['16 10:00', PAST_CHOP],
    ['16 10:05', CHOP],
    ['16 12:00', CHOP],
    ['16 12:10', TO_CHOP],
    ['16 16:00', LVIV],
  ];
  // Додому вперше їхали з вимкненим телефоном, тож про день виїзду можна лише спитати.
  const way = { road, data: start(), write: true, off: [['12 08:30', '12 12:30']], opens: ['12 13:30'] } as const;
  expect(travel(way).wrote).toEqual([expect.stringMatching(/in PL 10$/)]);
  expect(travel({ ...way, hands: [['12 14:00', leaves(12)]] }).wrote).toEqual([
    expect.stringMatching(/in PL 10$/),
    expect.stringMatching(/in HU 14$/),
    expect.stringMatching(/out HU 16$/),
  ]);
});

it('Польщу лишили без відповіді: про Німеччину вже не скаже, що рахунок не зміниться', () => {
  const way = travel({ road: BERLIN_AND_BACK.slice(0, 13), data: start() });
  expect(about(way)).toEqual(['Схоже, ти вже в Польщі']);
  const later = travel({ road: [...BERLIN_AND_BACK.slice(0, 13), ['27 12:00', BERLIN]], data: start(), opens: ['27 11:00'] });
  expect(about(later)).toEqual(['Схоже, ти вже в Польщі', 'Схоже, ти вже в Німеччині']);
  expect(later.state.ask?.word.body).toBe('Поставити штамп? Попередній кордон лишився без відповіді, тож звір день.');
});

it('захист у Польщі: дні в Німеччині вже рахуються, тож питає одразу', () => {
  const safe: Traveler = { ...me, status: { kind: 'protection', country: 'PL' } };
  const road: Journey['road'] = [
    ['25 10:00', WROCLAW],
    ['25 11:40', ZGORZELEC],
    ['25 11:50', GOERLITZ],
    ['25 13:00', DRESDEN],
  ];
  const way = travel({ road, data: start([trip({ start: '2026-06-01' })], [safe]) });
  expect(about(way)).toEqual(['Схоже, ти вже в Німеччині']);
  expect(way.said[0]).toMatch(/^25 1[12]:/);
});

describe('у плані вже є поїздка', () => {
  const plan = trip({ id: 'plan', start: '2026-12-27', end: '2027-01-03' });

  it('виїхали раніше: план стає цією поїздкою, другої не з’являється', () => {
    const way = travel({ road: OUT, data: start([plan]), write: true });
    expect(way.data.trips).toEqual([expect.objectContaining({ id: 'plan', start: '2026-12-25', end: '2027-01-03' })]);
    expect(undoPocket(way.data).trips).toEqual([plan]);
  });

  it('у плані вся родина: записує лише власника телефона, а решта лишається в плані', () => {
    const way = travel({ road: OUT, data: start([{ ...plan, travelerIds: ['me', 'son'] }], [me, son]), write: true });
    expect(trips(way)).toEqual(
      expect.arrayContaining([
        { country: 'PL', travelerIds: ['me'], start: '2026-12-25', end: '2027-01-03' },
        { country: 'PL', travelerIds: ['son'], start: '2026-12-27', end: '2027-01-03' },
      ]),
    );
    expect(way.data.trips).toHaveLength(2);
    expect(undoPocket(way.data).trips).toEqual([{ ...plan, travelerIds: ['me', 'son'] }]);
  });
});

it('черга по обидва боки: зона то кінчається, то починається, а питання одне', () => {
  const road: Journey['road'] = [
    ['25 08:00', TO_BORDER],
    ['25 08:10', QUEUE],
    ['25 09:00', TO_BORDER],
    ['25 09:20', QUEUE],
    ['25 11:00', QUEUE],
    ['25 11:10', PAST_BORDER],
    ['25 11:20', [49.95, 23.1]],
    ['25 11:50', PAST_BORDER],
    ['25 13:00', [50.04, 22.0]],
  ];
  expect(about(travel({ road, data: start() }))).toEqual(['Схоже, ти вже в Польщі']);
  expect(travel({ road, data: start(), write: true }).wrote).toHaveLength(1);
});

it('через Угорщину до Сербії: виїзд із Шенгену теж помічає одразу', () => {
  const road: Journey['road'] = [
    ['25 08:00', [47.5, 19.04]],
    ['25 10:00', [46.25, 20.1]],
    ['25 10:20', [46.18, 19.98]],
    ['25 10:40', [46.1, 19.85]],
    ['25 11:10', [45.95, 19.75]],
    ['25 12:00', [45.27, 19.83]],
  ];
  const data = start([trip({ country: 'HU', start: '2026-12-20' })]);
  expect(about(travel({ road, data }))).toEqual(['Схоже, ти вже в Сербії']);
  const way = travel({ road, data, write: true });
  expect(trips(way).map((t) => `${t.country} ${t.end}`)).toEqual(['HU 2026-12-25', 'RS null']);
});

it('через усю Словаччину до Чехії без зупинки: в Шенген таки в’їхали, тож рахунок зміниться', () => {
  const road: Journey['road'] = [
    ['24 20:00', [48.62, 22.29]],
    ['24 23:30', [48.62, 22.29]],
    ['25 06:00', [49.2, 16.61]],
    ['25 18:00', [49.2, 16.61]],
  ];
  const way = travel({ road, data: start(), off: [['24 23:00', '25 03:55']], opens: ['25 17:00'] });
  expect(way.state.ask?.word.body).toBe('Поставити штамп? Дорогою телефон мовчав, тож звір день.');
});

it('через усю Німеччину до Нідерландів: проїзд не рахується за поїздку', () => {
  const road: Journey['road'] = [
    ['25 08:00', WROCLAW],
    ['25 09:40', ZGORZELEC],
    ['25 09:50', GOERLITZ],
    ['25 11:00', DRESDEN],
    ['25 16:30', [52.27, 8.05]],
    ['25 17:20', [52.31, 7.2]],
    ['25 17:40', [52.3, 6.8]],
    ['25 19:30', [52.37, 4.9]],
    ['26 12:00', [52.37, 4.9]],
  ];
  const data = start([trip({ start: '2026-12-10' })]);
  expect(about(travel({ road, data }))).toEqual(['Схоже, ти вже в Нідерландах']);
});

it('море й країни не з нашого списку: мовчимо', () => {
  const road: Journey['road'] = [
    ['20 08:00', WARSAW],
    ['20 14:00', [27.18, 33.8]],
    ['27 10:00', [27.3, 33.7]],
    ['27 16:00', WARSAW],
    ['28 16:00', WARSAW],
  ];
  const way = travel({
    road,
    off: [
      ['20 08:00', '20 14:00'],
      ['27 10:00', '27 16:00'],
    ],
    data: start([trip({ start: '2026-12-10' })]),
    write: true,
  });
  expect(way.said).toEqual([]);
  expect(way.wrote).toEqual([]);
});

it('відкрили застосунок уже за кордоном: наздоганяє карткою, а не сповіщенням', () => {
  const way = travel({
    road: [
      ['25 12:00', KRAKOW],
      ['26 12:00', KRAKOW],
    ],
    data: start(),
    opens: ['26 10:00'],
  });
  expect(way.cards).toEqual(['Схоже, ти вже в Польщі', 'Схоже, ти вже в Польщі']);
  expect(way.said).toEqual([]);
});

it('поїздку закрили за планом учора, а виїхали сьогодні: просить звірити день', () => {
  const data = start([trip({ id: 'late', start: '2026-12-20', end: '2026-12-29' })]);
  const way = travel({ road: [['30 12:00', KRAKOW], ...BACK.slice(1)], data });
  expect(about(way)).toEqual(['Схоже, ти вже в Україні']);
  expect(way.state.ask?.word.href).toBe('/trip?id=late');
});

it('день у посиланні той самий, навіть якщо торкнутись завтра', () => {
  const way = travel({ road: OUT, data: start() });
  expect(way.state.ask?.word.href).toBe('/stamp?kind=in&crossing=krakivets-korczowa&on=2026-12-25');
  const free = travel({
    road: [
      ['25 12:00', KRAKOW],
      ['26 12:00', KRAKOW],
    ],
    data: start(),
  });
  expect(free.state.ask?.word.href).toBe('/stamp?kind=in&country=PL&on=2026-12-25');
});

it('поїздку відмічено руками, а потім закрито руками: нічого зайвого', () => {
  const way = travel({
    road: [...OUT, ...BACK],
    data: start(),
    write: true,
    hands: [
      ['25 14:30', comes('PL', 25)],
      ['30 19:00', leaves(30)],
    ],
  });
  expect(about(way)).toEqual([]);
  expect(way.wrote).toEqual([]);
  expect(trips(way)).toEqual([{ ...days('25', '30', 'PL'), end: toISO(toDay('2026-12-30')) }]);
});

it('заплановану поїздку переносить лише справжній в’їзд', () => {
  const plan = trip({ id: 'plan', start: '2026-12-27', end: '2027-01-03' });
  const way = travel({
    road: [
      ['25 08:00', LVIV],
      ['26 20:00', LVIV],
    ],
    data: saveTrip(start(), plan),
    write: true,
  });
  expect(way.data.trips).toEqual([plan]);
});
