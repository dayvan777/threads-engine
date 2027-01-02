import { crossing } from '@/data/crossings';
import { fetchNakordoni, matchCrossing, NakordoniError } from './nakordoni';

const NOW = Date.UTC(2026, 11, 25, 12);
const answer = (checkpoints: object[]) => ({
  ok: true,
  attribution: 'Data by nakordoni.eu',
  data: { count: checkpoints.length, checkpoints },
});
const point = (name: string, extra: object = {}) => ({
  ppid: 'id_13',
  name,
  queue: 12,
  wait_min: 45,
  age_min: 15,
  stale: false,
  updated_at: '2026-12-25 13:45:00',
  ...extra,
});

const server = (status: number, body: unknown) => {
  const calls: { url: string; auth: string }[] = [];
  const fetcher = (async (url: string, init: RequestInit) => {
    calls.push({ url, auth: (init.headers as Record<string, string>).Authorization });
    return { ok: status < 400, status, json: async () => body } as Response;
  }) as typeof fetch;
  return { calls, fetcher };
};

describe('назва пункту з Nakordoni знаходить наш пункт', () => {
  it.each([
    ['Краківець — Корчова', 'PL', 'krakivets-korczowa'],
    ['Krakivets — Korczowa', 'PL', 'krakivets-korczowa'],
    ['Рава-Руська - Хребенне', 'PL', 'rava-ruska-hrebenne'],
    ['Чоп (Тиса) — Загонь', 'HU', 'chop-tysa-zahony'],
    ['Чоп (Тиса) - Záhony', 'HU', 'chop-tysa-zahony'],
    ['Smilnytsia – Krościenko', 'PL', 'smilnytsia-kroscienko'],
    ['Солотвино — Сігету Мармацієй', 'RO', 'solotvyno-sighetu'],
  ] as const)('%s', (name, code, id) => expect(matchCrossing(name, code)?.id).toBe(id));

  it('невідому назву не вгадує', () => {
    expect(matchCrossing('Кучурган — Первомайськ', 'MD')).toBeUndefined();
    expect(matchCrossing('Краківець — Корчова', 'HU')).toBeUndefined();
  });
});

it('питає потрібний напрямок і транспорт, ключ передає лише в заголовку', async () => {
  const { calls, fetcher } = server(200, answer([]));
  await fetchNakordoni({ key: 'NKD-DEV-x', country: 'PL', mode: 'bus', direction: 'out', now: NOW, fetcher });
  await fetchNakordoni({ key: 'NKD-DEV-x', country: 'MD', mode: 'foot', direction: 'in', now: NOW, fetcher });
  expect(calls.map((c) => c.url)).toEqual([
    'https://nakordoni.eu/api/v4/data/border/1/2/6?lang=uk',
    'https://nakordoni.eu/api/v4/data/border/6/1/7?lang=uk',
  ]);
  expect(calls[0].auth).toBe('Bearer NKD-DEV-x');
  expect(calls.some((c) => c.url.includes('NKD'))).toBe(false);
});

it('бере хвилини і вік заміру, а пункти без даних пропускає', async () => {
  const { fetcher } = server(
    200,
    answer([
      point('Краківець — Корчова'),
      point('Шегині — Медика', { wait_min: null }),
      point('Грушів — Будомєж', { stale: true }),
      point('Невідомий — Пункт'),
    ]),
  );
  const readings = await fetchNakordoni({ key: 'k', country: 'PL', mode: 'car', direction: 'out', now: NOW, fetcher });
  expect(readings).toEqual([
    {
      crossingId: crossing('krakivets-korczowa')!.id,
      mode: 'car',
      direction: 'out',
      minutes: 45,
      at: NOW - 15 * 60_000,
      source: 'nakordoni',
    },
  ]);
});

describe('дивні числа', () => {
  const read = async (extra: object) => {
    const { fetcher } = server(200, answer([point('Краківець — Корчова', extra)]));
    const [r] = await fetchNakordoni({ key: 'k', country: 'PL', mode: 'car', direction: 'out', now: NOW, fetcher });
    return r && { minutes: r.minutes, ago: (NOW - r.at) / 60_000 };
  };
  it.each([undefined, null, '', 'давно', -5])('вік %p: замір міг бути й учора, тому його немає', async (age_min) => {
    expect(await read({ age_min })).toBeUndefined();
  });
  it('число, яке прийшло рядком, теж число', async () => {
    expect(await read({ age_min: '190', wait_min: '45' })).toEqual({ minutes: 45, ago: 190 });
  });
  it("від'ємної черги не буває, а пів хвилини нікому не потрібні", async () => {
    expect(await read({ wait_min: -1 })).toBeUndefined();
    expect(await read({ wait_min: 10.5 })).toEqual({ minutes: 11, ago: 15 });
  });
});

it.each([
  [401, { ok: false, error: { code: 'invalid_api_key' } }, 'key'],
  [403, { ok: false, error: { code: 'product_unavailable' } }, 'country'],
  [429, { ok: false, error: { code: 'quota_exceeded' } }, 'limit'],
  [500, {}, 'down'],
  [200, { unexpected: true }, 'down'],
])('помилка %s пояснює, що сталося', async (status, body, reason) => {
  const { fetcher } = server(status, body);
  const error = await fetchNakordoni({ key: 'k', country: 'PL', mode: 'car', direction: 'out', now: NOW, fetcher }).catch((e) => e);
  expect(error).toBeInstanceOf(NakordoniError);
  expect(error.reason).toBe(reason);
});
