import * as fc from 'fast-check';
import { toDay, toISO } from '@/lib/dates';
import { findTrips, type Shot } from './stays';
import { LIMIT, readTimeline, type Source, type Stage, type Timeline } from './timeline';
import type { Traveler } from './travel';

const TODAY = toDay('2026-12-01');
const SINCE = toDay('2026-06-01');
const HOUR = 3_600_000;
const at = (iso: string) => Date.parse(iso);

/** Файл у пам'яті. Пам'ятає, якими шматками його читали. */
function fileOf(content: unknown, size?: number): Source & { asked: number[] } {
  const bytes = new TextEncoder().encode(typeof content === 'string' ? content : JSON.stringify(content, null, 2));
  const asked: number[] = [];
  return {
    size: size ?? bytes.length,
    asked,
    read: async (from, length) => {
      asked.push(length);
      return new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes.subarray(from, from + length));
    },
  };
}
type More = Partial<Parameters<typeof readTimeline>[1]>;
const read = (content: unknown, more: More = {}) => readTimeline(fileOf(content), { since: SINCE, today: TODAY, ...more });
const good = async (content: unknown, more?: More): Promise<Timeline> => {
  const answer = await read(content, more);
  if ('fault' in answer) throw new Error(`файл не прочитано: ${answer.fault}`);
  return answer;
};
/** Коротко: коли за Гринвічем і де. */
const short = (shots: readonly Shot[]) => shots.map((s) => `${new Date(s.at).toISOString().slice(0, 16)} ${s.lat} ${s.lon}`);

const android = {
  semanticSegments: [
    {
      startTime: '2026-09-10T09:00:00.000+02:00',
      endTime: '2026-09-10T11:30:00.000+02:00',
      startTimeTimezoneUtcOffsetMinutes: 120,
      visit: { topCandidate: { placeId: 'x', placeLocation: { latLng: '50.0614°, 19.9366°' } } },
    },
    {
      startTime: '2026-09-11T10:00:00.000+02:00',
      endTime: '2026-09-11T18:00:00.000+02:00',
      activity: { start: { latLng: '50.0614°, 19.9366°' }, end: { latLng: '52.52°, 13.405°' }, topCandidate: { type: 'IN_TRAIN' } },
    },
    {
      startTime: '2026-09-12T10:00:00.000+02:00',
      endTime: '2026-09-12T12:00:00.000+02:00',
      timelinePath: [
        { point: '52.5°, 13.4°', time: '2026-09-12T10:05:00.000+02:00' },
        { point: '52.6°, 13.5°', time: '2026-09-12T11:40:00.000+02:00' },
      ],
    },
    { startTime: '2026-09-10T00:00:00.000+02:00', endTime: '2026-09-14T00:00:00.000+02:00', timelineMemory: { trip: {} } },
  ],
  rawSignals: [
    { position: { LatLng: '52.51°, 13.41°', accuracyMeters: 15, timestamp: '2026-09-13T08:00:00.000Z' } },
    { activityRecord: { probableActivities: [], timestamp: '2026-09-13T08:00:05.000Z' } },
    { wifiScan: { deliveryTime: '2026-09-13T08:00:05.000Z', devicesRecords: [{ mac: 1, rawRssi: -60 }] } },
  ],
  userLocationProfile: { frequentPlaces: [{ placeLocation: '50.45°, 30.52°', label: 'HOME' }] },
};
const iphone = [
  {
    endTime: '2026-09-10T11:30:00.000+02:00',
    startTime: '2026-09-10T09:00:00.000+02:00',
    visit: { hierarchyLevel: '0', topCandidate: { probability: '0.7', placeLocation: 'geo:50.0614,19.9366' } },
  },
  {
    endTime: '2026-09-11T18:00:00.000+02:00',
    startTime: '2026-09-11T10:00:00.000+02:00',
    activity: { start: 'geo:50.0614,19.9366', end: 'geo:52.52,13.405', distanceMeters: '530000' },
  },
  {
    endTime: '2026-09-12T12:00:00.000+02:00',
    startTime: '2026-09-12T10:00:00.000+02:00',
    timelinePath: [
      { point: 'geo:52.5,13.4', durationMinutesOffsetFromStartTime: '5' },
      { point: 'geo:52.6,13.5', durationMinutesOffsetFromStartTime: '100' },
    ],
  },
  { endTime: '2026-09-14T00:00:00.000+02:00', startTime: '2026-09-10T00:00:00.000+02:00', timelineMemory: { destinations: [] } },
];
const SAME = [
  '2026-09-10T07:00 50.0614 19.9366',
  '2026-09-10T09:30 50.0614 19.9366',
  '2026-09-11T08:00 50.0614 19.9366',
  '2026-09-11T16:00 52.52 13.405',
  '2026-09-12T08:05 52.5 13.4',
  '2026-09-12T09:40 52.6 13.5',
];

describe('чотири вигляди того самого файла', () => {
  test('Android: відвідини, дорога, шлях і сирі сигнали', async () => {
    expect(short((await good(android)).shots)).toEqual([...SAME, '2026-09-13T08:00 52.51 13.41']);
  });

  test('iPhone: масив, координати з «geo:», хвилини від початку відрізка', async () => {
    expect(short((await good(iphone)).shots)).toEqual(SAME);
  });

  test('старий архів за місяцями, зокрема з часом у мілісекундах', async () => {
    const [lat, lon] = [500614000, 199366000];
    const { shots } = await good({
      timelineObjects: [
        {
          placeVisit: {
            location: { latitudeE7: lat, longitudeE7: lon, name: 'Кафе' },
            duration: { startTimestamp: '2026-09-10T07:00:00Z', endTimestamp: '2026-09-10T09:30:00.123Z' },
          },
        },
        {
          activitySegment: {
            startLocation: { latitudeE7: lat, longitudeE7: lon },
            endLocation: { latitudeE7: 525200000, longitudeE7: 134050000 },
            duration: { startTimestampMs: String(at('2026-09-11T08:00:00Z')), endTimestampMs: String(at('2026-09-11T16:00:00Z')) },
          },
        },
        // Місце не визначено: беремо найімовірніше з можливих.
        {
          placeVisit: {
            location: {},
            otherCandidateLocations: [{ latitudeE7: 525000000, longitudeE7: 134000000 }],
            duration: { startTimestamp: '2026-09-12T08:05:00Z' },
          },
        },
        // Без кінців відрізка: беремо перший і останній поворот.
        {
          activitySegment: {
            startLocation: {},
            endLocation: {},
            duration: { startTimestamp: '2026-09-12T09:20:00Z', endTimestamp: '2026-09-12T09:40:00Z' },
            waypointPath: {
              waypoints: [
                { latE7: 525500000, lngE7: 134500000 },
                { latE7: 526000000, lngE7: 135000000 },
              ],
            },
          },
        },
      ],
    });
    expect(short(shots)).toEqual(SAME);
  });

  test('старий суцільний список: час буває словом, мілісекундами й секундами', async () => {
    const point = (iso: string, lat: number, lon: number, time: object) => ({
      latitudeE7: Math.round(lat * 1e7),
      longitudeE7: Math.round(lon * 1e7),
      accuracy: 20,
      ...(Object.keys(time).length ? time : { timestamp: iso }),
    });
    const { shots } = await good({
      locations: [
        point('2026-09-10T07:00:00Z', 50.0614, 19.9366, {}),
        point('', 50.0614, 19.9366, { timestampMs: String(at('2026-09-10T09:30:00Z')) }),
        point('', 52.52, 13.405, { timestamp: String(at('2026-09-11T16:00:00Z') / 1000) }),
      ],
    });
    expect(short(shots)).toEqual([SAME[0], SAME[1], SAME[3]]);
  });

  test('переповнені координати старих файлів повертає на місце', async () => {
    // Лісабон: −9,1393 записано як 2³² − 91393000.
    const { shots } = await good({
      locations: [{ latitudeE7: 387223000, longitudeE7: 4294967296 - 91393000, timestamp: '2026-09-10T07:00:00Z' }],
    });
    expect(short(shots)).toEqual(['2026-09-10T07:00 38.7223 -9.1393']);
  });
});

describe('розбір шматками', () => {
  test.each([1, 7, 64, 1000])('шматок по %i байтів нічого не міняє', async (chunk) => {
    for (const text of [
      JSON.stringify(android),
      JSON.stringify(android, null, 2),
      JSON.stringify(android, null, '\t').replace(/\n/g, '\r\n'),
    ])
      expect(short((await good(text, { chunk })).shots)).toEqual([...SAME, '2026-09-13T08:00 52.51 13.41']);
  });

  test('лапки, дужки й скісні риски в назвах не збивають з ліку', async () => {
    const names = ['Кафе «{»', 'Бар "У дороги"', 'Кінець \\', '}]', '[{"', '\\"'];
    const timelineObjects = names.map((name, i) => ({
      placeVisit: {
        location: { name, latitudeE7: 500614000, longitudeE7: 199366000 },
        duration: { startTimestamp: `2026-09-1${i}T07:00:00Z` },
      },
    }));
    for (const chunk of [1, 5, 4096]) expect((await good({ note: '[{', timelineObjects }, { chunk })).shots).toHaveLength(names.length);
  });

  test('великий файл читає потроху, а не весь одразу', async () => {
    const file = fileOf(android, 3_000_000);
    await readTimeline(file, { since: SINCE, today: TODAY });
    expect(Math.max(...file.asked)).toBeLessThan(1_048_577);
    expect(file.asked.length).toBeGreaterThan(2);
  });

  test('невидима позначка на початку не заважає', async () => {
    expect((await good(`\ufeff${JSON.stringify(iphone)}`)).shots).toHaveLength(SAME.length);
  });

  test('зіпсований запис пропускає і читає далі', async () => {
    const text = JSON.stringify(iphone).replace('"geo:50.0614,19.9366"}}},', '"geo:50.0614,19.9366",,}}},');
    expect(short((await good(text)).shots)).toEqual(SAME.slice(2));
  });
});

describe('поїздки з точок', () => {
  const me: Traveler = { id: 'me', name: 'Олена', child: false, status: { kind: 'visaFree' }, passport: {} };
  const find = (shots: readonly Shot[]) => findTrips(shots, { trips: [], me, today: TODAY, since: SINCE }).found;
  const KYIV: [number, number] = [50.45, 30.52];
  const KRAKOW: [number, number] = [50.0614, 19.9366];
  const visit = (start: string, end: string, [lat, lon]: [number, number]) => ({
    startTime: start,
    endTime: end,
    visit: { topCandidate: { placeLocation: `geo:${lat},${lon}` } },
  });

  test('два тижні на одному місці дають точку на кожен день', async () => {
    const { shots } = await good([
      visit('2026-08-30T08:00:00Z', '2026-08-30T20:00:00Z', KYIV),
      visit('2026-09-01T10:00:00Z', '2026-09-14T09:00:00Z', KRAKOW),
      visit('2026-09-15T08:00:00Z', '2026-09-15T20:00:00Z', KYIV),
    ]);
    const [trip, ...rest] = find(shots);
    expect(rest).toEqual([]);
    expect([trip.country, toISO(trip.start), toISO(trip.end), trip.seen.length]).toEqual(['PL', '2026-09-01', '2026-09-14', 14]);
  });

  test('з десятків тисяч точок лишається кілька на день', async () => {
    const start = at('2026-09-01T00:00:00Z');
    const locations = Array.from({ length: 30 * 1440 }, (_, i) => ({
      latitudeE7: 500614000 + (i % 97) * 1000,
      longitudeE7: 199366000 + (i % 89) * 1000,
      timestampMs: String(start + i * 60_000),
    }));
    const { shots } = await good({ locations });
    expect(shots.length).toBeLessThanOrEqual(31 * 3);
    expect(find(shots)[0].seen).toHaveLength(31);
  });

  test('миттєвий збій за сотні кілометрів це не поїздка', async () => {
    const point = (iso: string, [lat, lon]: [number, number]) => ({ latitudeE7: lat * 1e7, longitudeE7: lon * 1e7, timestamp: iso });
    const day = [point('2026-09-10T10:00:00Z', KYIV), point('2026-09-10T10:16:00Z', KRAKOW), point('2026-09-10T10:32:00Z', KYIV)];
    expect(find((await good({ locations: day })).shots)).toEqual([]);
    // А літак за три години це вже поїздка.
    const flight = [point('2026-09-10T10:00:00Z', KYIV), point('2026-09-10T13:00:00Z', KRAKOW), point('2026-09-10T18:00:00Z', KYIV)];
    expect(find((await good({ locations: flight })).shots)).toHaveLength(1);
  });

  test('точка, яку телефон визначив приблизно, країни не доводить', async () => {
    const vague = (accuracy: number) => ({ latitudeE7: 500614000, longitudeE7: 199366000, accuracy, timestamp: '2026-09-10T07:00:00Z' });
    expect((await good({ locations: [vague(18_000)] })).shots).toEqual([]);
    expect((await good({ locations: [vague(900)] })).shots).toHaveLength(1);
    const signal = (accuracyMeters: number) => ({
      position: { LatLng: '50.0614°, 19.9366°', accuracyMeters, timestamp: '2026-09-10T07:00:00Z' },
    });
    expect((await good({ semanticSegments: [], rawSignals: [signal(18_000)] })).shots).toEqual([]);
  });

  test('проріджені точки дають ті самі поїздки, що й усі', async () => {
    // Двічі Україна, далекі міста і три прикордонні: Сігет, Убля, Дорогуськ.
    const PLACES: [number, number][] = [
      KYIV,
      [49.84, 24.03],
      KRAKOW,
      [52.52, 13.405],
      [47.4979, 19.0402],
      [47.01, 28.86],
      [47.925, 23.89],
      [48.9, 22.38],
      [51.17, 23.8],
    ];
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.record({ place: fc.nat(PLACES.length - 1), minutes: fc.integer({ min: 9 * 60, max: 90 * 60 }) }), {
          minLength: 2,
          maxLength: 8,
        }),
        fc.integer({ min: 4, max: 11 }),
        async (stops, step) => {
          const all: Shot[] = [];
          let time = at('2026-08-01T05:00:00Z');
          for (const { place, minutes } of stops) {
            const [lat, lon] = PLACES[place];
            for (const end = time + minutes * 60_000; time < end; time += step * 60_000)
              all.push({ at: time, lat: lat + ((time / 60_000) % 7) / 1000, lon });
            // Дорога: літаком, тож без точок між містами.
            time += 4 * HOUR;
          }
          const locations = all.map((s) => ({
            latitudeE7: Math.round(s.lat * 1e7),
            longitudeE7: Math.round(s.lon * 1e7),
            timestampMs: String(s.at),
          }));
          const { shots } = await good(JSON.stringify({ locations }));
          expect(shots.length).toBeLessThan(all.length / 4);
          expect(find(shots)).toEqual(find(all));
        },
      ),
      { numRuns: 25 },
    );
  });
});

describe('які дні охоплює файл', () => {
  const on = (iso: string) => ({ latitudeE7: 504500000, longitudeE7: 305200000, timestamp: iso });

  test('старіше за потрібне не бере, але каже, звідки й доки є записи', async () => {
    const { shots, from, to } = await good({
      locations: [on('2019-03-05T10:00:00Z'), on('2026-09-10T10:00:00Z'), on('2026-11-30T10:00:00Z')],
    });
    expect(shots).toHaveLength(2);
    expect([toISO(from!), toISO(to!)]).toEqual(['2019-03-05', '2026-11-30']);
  });

  test('давній шлях лише пам’ятає, коли був', async () => {
    const old = { ...iphone[2], startTime: '2021-02-03T10:00:00.000+02:00', endTime: '2021-02-03T12:00:00.000+02:00' };
    const { shots, from, to } = await good([old, ...iphone]);
    expect(short(shots)).toEqual(SAME);
    expect([toISO(from!), toISO(to!)]).toEqual(['2021-02-03', '2026-09-12']);
  });

  test('неможливих дат і координат не слухає', async () => {
    const { shots, from, to } = await good({
      locations: [
        on('1970-01-01T00:00:00Z'),
        on('2031-01-01T00:00:00Z'),
        on('казна-коли'),
        { ...on('2026-09-10T10:00:00Z'), latitudeE7: 0, longitudeE7: 0 },
        { ...on('2026-09-11T10:00:00Z'), latitudeE7: 1_000_000_000 },
        on('2026-09-12T10:00:00Z'),
      ],
    });
    expect(shots).toHaveLength(1);
    expect([toISO(from!), toISO(to!)]).toEqual(['2026-09-10', '2026-09-12']);
  });

  test.each([['[]'], ['{"semanticSegments": [], "rawSignals": []}'], ['{"timelineObjects": []}'], ['{"locations": []}']])(
    'порожня Хронологія це не помилка: %s',
    async (text) => {
      expect(await read(text)).toEqual({ shots: [], from: null, to: null });
    },
  );

  describe('зіпсований час відвідин не розтягує їх на місяці', () => {
    const visit = (start: string | number, end: string | number) =>
      `{"timelineObjects":[{"placeVisit":{"location":{"latitudeE7":500614000,"longitudeE7":199366000},` +
      `"duration":{"startTimestampMs":${start},"endTimestampMs":${end}}}}]}`;
    const real = at('2026-11-20T09:00Z');

    test.each(['1e400', '8.64e15', at('2027-03-01T00:00Z')])('кінець %s', async (end) => {
      expect(short((await good(visit(real, end))).shots)).toEqual(['2026-11-20T09:00 50.0614 19.9366']);
    });
    test.each(['0', '-1e400', at('1999-01-01T00:00Z')])('початок %s', async (start) => {
      expect(short((await good(visit(start, real))).shots)).toEqual(['2026-11-20T09:00 50.0614 19.9366']);
    });
  });
});

describe('файл не той', () => {
  test.each([
    ['архів', 'PK\u0003\u0004…', 'zip'],
    ['інший файл JSON', '{"name": "щось інше", "data": [{"a": 1}]}', 'foreign'],
    ['чужий список', '[{"a": 1}, {"b": {"c": [1, 2]}}]', 'foreign'],
    ['список чисел', '[1, 2, 3]', 'foreign'],
    ['список місць, але не Google', '{"locations": [{"name": "Львів"}]}', 'foreign'],
    ['сторінка', '<html><body>{"semanticSegments": []}</body></html>', 'foreign'],
    ['текст', 'Привіт, це не файл Хронології', 'foreign'],
    ['порожній файл', '', 'cut'],
    ['обірваний на півслові', JSON.stringify(iphone).slice(0, -60), 'cut'],
    ['обірваний між записами', `${JSON.stringify(android).split(',{"startTime":"2026-09-12')[0]},`, 'cut'],
  ])('%s', async (_, text, fault) => {
    for (const chunk of [3, 65_536]) expect(await read(text, { chunk })).toEqual({ fault });
  });

  test('завеликий навіть не відкриває', async () => {
    const file = fileOf(iphone, LIMIT + 1);
    expect(await readTimeline(file, { since: SINCE, today: TODAY })).toEqual({ fault: 'big' });
    expect(file.asked).toEqual([]);
  });

  test('чужий величезний список кидає на початку', async () => {
    const file = fileOf(
      Array.from({ length: 50_000 }, (_, i) => ({ id: i, name: 'чужий запис' })),
      3_000_000,
    );
    expect(await readTimeline(file, { since: SINCE, today: TODAY, chunk: 10_000 })).toEqual({ fault: 'foreign' });
    expect(file.asked.length).toBeLessThan(5);
  });

  test('якщо файл не читається, помилка йде далі', async () => {
    const broken: Source = { size: 10, read: () => Promise.reject(new Error('диск')) };
    await expect(readTimeline(broken, { since: SINCE, today: TODAY })).rejects.toThrow('диск');
  });
});

describe('хід', () => {
  test('каже, скільки прочитано, до якого дня дійшли і які країни вже знайшлись', async () => {
    const steps: Stage[] = [];
    await good(android, { chunk: 200, onStep: (step) => steps.push(step) });
    expect(steps.map((s) => s.done)).toEqual([...steps.map((s) => s.done)].sort((a, b) => a - b));
    expect(steps.at(-1)!.done).toBe(1);
    expect(steps.at(-1)!.lands).toEqual(['PL', 'DE']);
    expect(toISO(steps.at(-1)!.day!)).toBe('2026-09-13');
    expect(steps[0]).toMatchObject({ day: null, lands: [] });
  });

  test('якщо спинили, віддає вже знайдене', async () => {
    const stop = new AbortController();
    const answer = await good(android, {
      chunk: 300,
      signal: stop.signal,
      onStep: ({ lands }) => lands.length && stop.abort(),
    });
    expect(answer.shots.length).toBeGreaterThan(0);
    expect(answer.shots.length).toBeLessThan(SAME.length);
  });

  test('спинили до першого місця: знайденого немає, але це не помилка', async () => {
    const stop = new AbortController();
    stop.abort();
    expect(await read(android, { signal: stop.signal })).toEqual({ shots: [], from: null, to: null });
  });
});
