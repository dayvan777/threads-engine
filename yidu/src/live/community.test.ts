import { fetchCommunity, sendReport } from './community';
import { rpc, ServerError } from './server';

jest.mock('./server', () => ({ ...jest.requireActual('./server'), rpc: jest.fn() }));
const ask = jest.mocked(rpc);

const row = { crossing: 'krakivets-korczowa', minutes: 95, people: 3, latest: '2026-12-25T12:30:00+00:00' };

beforeEach(() => ask.mockReset());

describe('черги від інших людей', () => {
  it('питає один транспорт і один бік, час переводить у мілісекунди', async () => {
    ask.mockResolvedValue([row, { crossing: 'shehyni-medyka', minutes: 0, people: 1, latest: '2026-12-25T14:05:00+02:00' }]);
    expect(await fetchCommunity('bus', 'out')).toEqual([
      { crossingId: 'krakivets-korczowa', mode: 'bus', direction: 'out', minutes: 95, people: 3, at: Date.UTC(2026, 11, 25, 12, 30) },
      { crossingId: 'shehyni-medyka', mode: 'bus', direction: 'out', minutes: 0, people: 1, at: Date.UTC(2026, 11, 25, 12, 5) },
    ]);
    expect(ask.mock.calls.map(([name, args]) => [name, args])).toEqual([['queues_now', { mode: 'bus', direction: 'out' }]]);
  });

  it.each([
    ['пункт, якого ця версія ще не знає', { ...row, crossing: 'nowhere' }],
    ['пункту немає', { ...row, crossing: undefined }],
    ['хвилин немає', { ...row, minutes: null }],
    ['хвилини словом', { ...row, minutes: 'довго' }],
    ["від'ємні хвилини", { ...row, minutes: -5 }],
    ['ніхто не звітував', { ...row, people: 0 }],
    ['часу немає', { ...row, latest: null }],
    ['час не час', { ...row, latest: 'щойно' }],
    ['не рядок таблиці', null],
    ['не рядок таблиці', 'krakivets-korczowa'],
  ])('%s: цей рядок пропускає, решту показує', async (_, broken) => {
    ask.mockResolvedValue([broken, row]);
    expect((await fetchCommunity('bus', 'out')).map((r) => r.crossingId)).toEqual(['krakivets-korczowa']);
  });

  it('ніхто не звітував: порожньо, і це не помилка', async () => {
    ask.mockResolvedValue([]);
    expect(await fetchCommunity('car', 'in')).toEqual([]);
  });

  it('сервер не відповів або відповів не тим: це помилка, а не «черг немає»', async () => {
    ask.mockRejectedValue(new ServerError('500'));
    await expect(fetchCommunity('bus', 'out')).rejects.toBeInstanceOf(ServerError);
    ask.mockResolvedValue({ message: 'ok' });
    await expect(fetchCommunity('bus', 'out')).rejects.toBeInstanceOf(ServerError);
  });
});

describe('мій час у черзі', () => {
  const report = { crossingId: 'krakivets-korczowa', mode: 'bus', direction: 'out', minutes: 95, at: Date.UTC(2026, 11, 25, 12) } as const;
  const DEVICE = '3f0c9a52-6b1e-4d8f-9a77-0c1d2e3f4a5b';

  it("надсилає рівно п'ять полів, хоч би що ще було в записі", async () => {
    ask.mockResolvedValue('ok');
    const mine = { ...report, note: 'біла машина', travelerIds: ['a'] };
    expect(await sendReport(mine, DEVICE)).toBe('ok');
    expect(ask.mock.calls).toEqual([
      ['report_queue', { device: DEVICE, crossing: 'krakivets-korczowa', mode: 'bus', direction: 'out', minutes: 95 }],
    ]);
  });

  it('пів хвилини нікому не потрібні, а сервер приймає лише цілі', async () => {
    ask.mockResolvedValue('ok');
    await sendReport({ ...report, minutes: 94.6 }, DEVICE);
    expect(ask.mock.calls[0][1].minutes).toBe(95);
  });

  it.each([
    ['ok', 'ok'],
    ['limited', 'limited'],
    ['invalid', 'down'],
    [null, 'down'],
    [{ message: 'ok' }, 'down'],
  ])('сервер каже %p, застосунок чує %p', async (said, heard) => {
    ask.mockResolvedValue(said);
    expect(await sendReport(report, DEVICE)).toBe(heard);
  });

  it('немає мережі: відповідь, а не помилка', async () => {
    ask.mockRejectedValue(new ServerError('no answer'));
    expect(await sendReport(report, DEVICE)).toBe('down');
  });
});
