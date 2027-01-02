import { type CommunityReading, fetchCommunity } from '@/live/community';
import { neededUpdates, refreshLive, setLiveKey, useLive } from './live';

jest.mock('@/live/community', () => ({ fetchCommunity: jest.fn(async () => []) }));
jest.mock('@/live/server', () => ({ ...jest.requireActual('@/live/server'), SERVER: { url: 'https://example.com', key: 'k' } }));

jest.mock('@/lib/secret', () => ({ secret: { get: async () => null, set: async () => {}, remove: async () => {} } }));

const NOW = Date.UTC(2026, 11, 25, 10);
const MINUTE = 60_000;

describe('що варто оновити', () => {
  const ask = { mode: 'bus', direction: 'out', now: NOW, askedAt: {}, hasKey: false, hasServer: false } as const;
  const all = ['PL', 'SK', 'HU', 'RO', 'MD'];

  it('без ключа з України живих даних немає', () => {
    expect(neededUpdates(ask)).toEqual({ countries: [], polish: false, people: false });
  });
  it('додому з Польщі ключ не потрібен', () => {
    expect(neededUpdates({ ...ask, direction: 'in' })).toEqual({ countries: [], polish: true, people: false });
    expect(neededUpdates({ ...ask, direction: 'in', mode: 'foot' }).polish).toBe(false);
  });
  it('свіжі дані не питає вдруге, але лише ті самі', () => {
    const askedAt = Object.fromEntries(all.map((code) => [`${code}:car:out`, NOW - 19 * MINUTE]));
    const car = { ...ask, mode: 'car', askedAt, hasKey: true } as const;
    expect(neededUpdates(car).countries).toEqual([]);
    expect(neededUpdates({ ...car, now: NOW + 2 * MINUTE }).countries).toEqual(all);
    expect(neededUpdates({ ...car, mode: 'bus' }).countries).toEqual(all);
  });
});

describe('черги зі слів людей', () => {
  const asking = jest.mocked(fetchCommunity);
  const said = (minutes: number, people: number): CommunityReading => ({
    crossingId: 'krakivets-korczowa',
    mode: 'bus',
    direction: 'out',
    minutes,
    people,
    at: NOW,
  });
  const heard = () => useLive.getState().readings.map((r) => `${r.source} ${r.minutes} ${r.people}`);
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    asking.mockReset().mockResolvedValue([]);
    useLive.setState({ key: null, readings: [], askedAt: {}, loading: false, problem: null, polishDown: false });
  });
  afterEach(() => jest.useRealTimers());

  it("питає про них без жодного ключа, але не частіше, ніж раз на п'ять хвилин", async () => {
    asking.mockResolvedValue([said(40, 3)]);
    await refreshLive('bus', 'out');
    expect(asking).toHaveBeenCalledWith('bus', 'out');
    expect(heard()).toEqual(['community 40 3']);
    await refreshLive('bus', 'out');
    expect(asking).toHaveBeenCalledTimes(1);
    jest.setSystemTime(NOW + 5 * MINUTE);
    await refreshLive('bus', 'out');
    expect(asking).toHaveBeenCalledTimes(2);
  });

  it('нова відповідь замінює стару, а мовчання лишає її на місці', async () => {
    asking
      .mockResolvedValueOnce([said(40, 3)])
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValueOnce([]);
    await refreshLive('bus', 'out');
    jest.setSystemTime(NOW + 5 * MINUTE);
    await refreshLive('bus', 'out');
    expect(heard()).toEqual(['community 40 3']);
    // Мовчить свій сервер: це не біда Nakordoni, і скаржитись на неї нічого.
    expect(useLive.getState()).toMatchObject({ problem: null, loading: false });
    jest.setSystemTime(NOW + 10 * MINUTE);
    await refreshLive('bus', 'out');
    expect(heard()).toEqual([]);
  });

  it('інший транспорт не стирає', async () => {
    asking.mockResolvedValueOnce([said(40, 3)]).mockResolvedValueOnce([{ ...said(15, 2), mode: 'foot' }]);
    await refreshLive('bus', 'out');
    await refreshLive('foot', 'out');
    expect(heard()).toEqual(['community 40 3', 'community 15 2']);
  });

  it('новий ключ Nakordoni їх не чіпає', async () => {
    asking.mockResolvedValue([said(40, 3)]);
    await refreshLive('bus', 'out');
    await setLiveKey('k');
    expect(heard()).toEqual(['community 40 3']);
    globalThis.fetch = (async () => ({ status: 500, ok: false })) as unknown as typeof fetch;
    await refreshLive('bus', 'out');
    expect(asking).toHaveBeenCalledTimes(1);
  });
});

describe('живі черги', () => {
  type Page = { status?: number; points?: object[]; text?: string };
  const POLAND = '/border/1/2/';
  const SLOVAKIA = '/border/1/3/';
  const pl = (wait_min: number): Page => ({ points: [{ name: 'Краківець', wait_min, age_min: 5 }] });
  const sk = (wait_min: number): Page => ({ points: [{ name: 'Ужгород', wait_min, age_min: 5 }] });
  const soap = (hours: string): Page => ({
    text: `<x><czas_osobowe_wyjazd>${hours}</czas_osobowe_wyjazd><czas_autokary_wyjazd>${hours}</czas_autokary_wyjazd></x>`,
  });
  const down: Page = { status: 500 };

  let asked: string[] = [];
  let answer: (url: string) => Page | Promise<Page> = () => ({});
  const later = (minutes: number) => jest.setSystemTime(NOW + minutes * MINUTE);
  const shown = () => useLive.getState().readings.map((r) => `${r.crossingId} ${r.mode} ${r.minutes}`);
  const problem = () => useLive.getState().problem;

  beforeEach(async () => {
    jest.useFakeTimers({ now: NOW });
    jest.mocked(fetchCommunity).mockReset().mockResolvedValue([]);
    asked = [];
    globalThis.fetch = (async (url: string) => {
      asked.push(url);
      const { status = 200, points = [], text = '' } = await answer(url);
      return { status, ok: status === 200, json: async () => ({ ok: true, data: { checkpoints: points } }), text: async () => text };
    }) as unknown as typeof fetch;
    useLive.setState({ key: null, readings: [], askedAt: {}, loading: false, problem: null, polishDown: false });
    await setLiveKey('k');
  });
  afterEach(() => jest.useRealTimers());

  it('країна, яка цього разу не відповіла, лишається з попередніми показаннями', async () => {
    answer = (url) => (url.includes(POLAND) ? pl(40) : url.includes(SLOVAKIA) ? sk(200) : {});
    await refreshLive('car', 'out');
    expect(shown()).toEqual(['krakivets-korczowa car 40', 'uzhhorod-vysne-nemecke car 200']);

    later(21);
    answer = (url) => (url.includes(POLAND) ? down : url.includes(SLOVAKIA) ? sk(90) : {});
    await refreshLive('car', 'out');
    expect(shown().sort()).toEqual(['krakivets-korczowa car 40', 'uzhhorod-vysne-nemecke car 90']);
    // Решта відповідає, тож скаржитись нема на що.
    expect(problem()).toBeNull();
  });

  it("за п'ять хвилин перепитує лише ту країну, яка мовчала", async () => {
    answer = (url) => (url.includes(POLAND) ? down : url.includes(SLOVAKIA) ? sk(200) : {});
    await refreshLive('car', 'out');
    asked = [];
    later(4);
    await refreshLive('car', 'out');
    expect(asked).toEqual([]);
    later(6);
    answer = () => pl(40);
    await refreshLive('car', 'out');
    expect(asked).toHaveLength(1);
    expect(asked[0]).toContain(POLAND);
    expect(shown().sort()).toEqual(['krakivets-korczowa car 40', 'uzhhorod-vysne-nemecke car 200']);
  });

  it('мовчать усі: каже, що сервіс не відповідає', async () => {
    answer = () => down;
    await refreshLive('car', 'out');
    expect(problem()).toBe('down');
  });

  it('непідхожий ключ видно, навіть коли польський сервіс відповідає', async () => {
    answer = (url) => (url.includes('nakordoni') ? { status: 401 } : soap('1'));
    await refreshLive('car', 'in');
    expect(shown().length).toBeGreaterThan(0);
    expect(problem()).toBe('key');
    // Той самий ключ за п'ять хвилин кращим не стане.
    asked = [];
    later(10);
    await refreshLive('car', 'in');
    expect(asked).toEqual([]);
  });

  it('мовчить польський сервіс: Nakordoni в цьому не винен', async () => {
    answer = (url) => (url.includes('granica') ? down : url.includes('/border/2/1/') ? pl(40) : {});
    await refreshLive('car', 'in');
    expect(shown()).toEqual(['krakivets-korczowa car 40']);
    expect(useLive.getState()).toMatchObject({ problem: null, polishDown: true, loading: false });
  });

  it("польський сервіс віддав сторінку помилки: старі показання лишаються, питає знову за п'ять хвилин", async () => {
    await setLiveKey(null);
    answer = () => soap('1');
    await refreshLive('car', 'in');
    const before = shown();
    expect(before.length).toBeGreaterThan(0);
    asked = [];
    later(46);
    answer = () => ({ text: '<html>Service unavailable</html>' });
    await refreshLive('car', 'in');
    expect(shown()).toEqual(before);
    asked = [];
    later(52);
    await refreshLive('car', 'in');
    expect(asked.length).toBeGreaterThan(0);
  });

  it('автобус і авто з Польщі приходять разом, вдруге питати не треба', async () => {
    await setLiveKey(null);
    answer = () => soap('1');
    await refreshLive('car', 'in');
    asked = [];
    await refreshLive('bus', 'in');
    expect(asked).toEqual([]);
  });

  it('поки йде запит, інший напрямок питає одразу, а той самий вдруге ні', async () => {
    let release = () => {};
    const gate = new Promise<void>((r) => (release = r));
    answer = async (url) => (await gate, url.includes(POLAND) ? pl(40) : {});
    const first = refreshLive('car', 'out');
    expect(useLive.getState().loading).toBe(true);
    asked = [];
    void refreshLive('car', 'out');
    expect(asked).toEqual([]);
    const second = refreshLive('bus', 'out');
    expect(asked).toHaveLength(5);
    release();
    await Promise.all([first, second]);
    expect(shown().sort()).toEqual(['krakivets-korczowa bus 40', 'krakivets-korczowa car 40']);
    expect(useLive.getState().loading).toBe(false);
  });

  it('ключ відключили, поки йшла відповідь: вона вже нікому не потрібна', async () => {
    let release = () => {};
    const gate = new Promise<void>((r) => (release = r));
    answer = async (url) => (await gate, url.includes(POLAND) ? pl(40) : { status: 401 });
    const reply = refreshLive('car', 'out');
    await setLiveKey(null);
    release();
    await reply;
    expect(shown()).toEqual([]);
    expect(problem()).toBeNull();
    expect(useLive.getState().loading).toBe(false);
  });

  it('показання, старші за чотири години, не тримає', async () => {
    answer = (url) => (url.includes(POLAND) ? pl(40) : {});
    await refreshLive('car', 'out');
    later(300);
    answer = () => down;
    await refreshLive('car', 'out');
    expect(shown()).toEqual([]);
    expect(problem()).toBe('down');
  });
});
