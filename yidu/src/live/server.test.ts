type Server = typeof import('./server');

const URL_ = 'https://example.supabase.co';
const KEY = 'sb_publishable_example';

/** Адресу й ключ модуль читає один раз, коли його підключають. */
function load(url?: string, key?: string): Server {
  for (const [name, value] of [
    ['EXPO_PUBLIC_YIDU_URL', url],
    ['EXPO_PUBLIC_YIDU_KEY', key],
  ] as const) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  let server!: Server;
  jest.isolateModules(() => (server = require('./server')));
  return server;
}

type Call = { url: string; init: RequestInit };
let calls: Call[] = [];
const answer = (reply: (call: Call) => Promise<unknown>) => {
  globalThis.fetch = ((url: string, init: RequestInit) => {
    calls.push({ url, init });
    return reply({ url, init });
  }) as unknown as typeof fetch;
};
const json = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body });
const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => 'відповідь',
    (e) => e.reason,
  );

const before = { ...process.env };
beforeEach(() => {
  calls = [];
  answer(async () => json('ok'));
});
afterAll(() => void (process.env = before));

describe('адреса сервера', () => {
  it.each([
    [undefined, undefined],
    [URL_, undefined],
    [undefined, KEY],
    ['', ''],
  ])('немає адреси або ключа (%p, %p): сервера немає', async (url, key) => {
    const { SERVER, rpc } = load(url, key);
    expect(SERVER).toBeNull();
    expect(await failure(rpc('queues_now', {}))).toBe('down');
    expect(calls).toEqual([]);
  });
  it('зайва риска в кінці не заважає', () => {
    expect(load(`${URL_}/`, KEY).SERVER).toEqual({ url: URL_, key: KEY });
  });
});

describe('запит', () => {
  it('ключ іде лише в заголовках, а дані в тілі: адреси запитів лишаються в журналах', async () => {
    answer(async () => json([{ crossing: 'x' }]));
    expect(await load(URL_, KEY).rpc('queues_now', { mode: 'bus', direction: 'out' })).toEqual([{ crossing: 'x' }]);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(`${URL_}/rest/v1/rpc/queues_now`);
    expect(calls[0].init).toMatchObject({
      method: 'POST',
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    });
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ mode: 'bus', direction: 'out' });
  });

  it.each([
    ['ключ не підійшов', async () => json({ message: 'Invalid API key' }, 401)],
    ['функції немає або її вимкнули', async () => json({ code: 'PGRST202' }, 404)],
    ['сервер упав', async () => json({}, 500)],
    [
      'немає мережі',
      async () => {
        throw new TypeError('Network request failed');
      },
    ],
    ['замість відповіді сторінка помилки', async () => ({ ok: true, status: 200, json: async () => JSON.parse('<html>') })],
  ])('%s: причина одна, «down»', async (_, reply) => {
    answer(reply);
    const { rpc, ServerError } = load(URL_, KEY);
    const result = rpc('queues_now', {});
    await expect(result).rejects.toBeInstanceOf(ServerError);
    expect(await failure(result)).toBe('down');
  });
});

describe('скільки чекати', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  const silence = () => new Promise<never>(() => {});

  it('вісім секунд, навіть якщо сам запит на скасування не зважає', async () => {
    answer(silence);
    let result = 'чекаємо';
    void failure(load(URL_, KEY).rpc('queues_now', {})).then((r) => (result = r));
    await jest.advanceTimersByTimeAsync(7_999);
    expect(result).toBe('чекаємо');
    expect(calls[0].init.signal!.aborted).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    expect(result).toBe('down');
    expect(calls[0].init.signal!.aborted).toBe(true);
  });

  it('відповідь почалась, але не закінчується: ті самі вісім секунд', async () => {
    answer(async () => ({ ok: true, status: 200, json: silence }));
    const reply = failure(load(URL_, KEY).rpc('queues_now', {}));
    await jest.advanceTimersByTimeAsync(8_000);
    expect(await reply).toBe('down');
  });

  it('екран закрили: запит скасовано одразу', async () => {
    answer(silence);
    const { rpc } = load(URL_, KEY);
    const screen = new AbortController();
    const reply = failure(rpc('queues_now', {}, { signal: screen.signal }));
    screen.abort();
    expect(await reply).toBe('down');
    expect(calls[0].init.signal!.aborted).toBe(true);
    // Удруге вже й не питаємо.
    expect(await failure(rpc('queues_now', {}, { signal: screen.signal }))).toBe('down');
    expect(calls).toHaveLength(1);
  });

  it('після відповіді нічого не лишає: ні таймера, ні підписки', async () => {
    const screen = new AbortController();
    const added = jest.spyOn(screen.signal, 'addEventListener');
    const removed = jest.spyOn(screen.signal, 'removeEventListener');
    expect(await load(URL_, KEY).rpc('queues_now', {}, { signal: screen.signal })).toBe('ok');
    expect(jest.getTimerCount()).toBe(0);
    expect(removed.mock.calls.map(([name, f]) => [name, f])).toEqual(added.mock.calls.map(([name, f]) => [name, f]));
  });
});
