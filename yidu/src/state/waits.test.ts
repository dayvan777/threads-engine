import type { QueueReport } from '@/domain/changes';
import { today } from '@/lib/dates';
import { secret } from '@/lib/secret';
import { sendReport } from '@/live/community';
import { demoData } from './demo';
import { useStore } from './store';
import { forgetDevice, giveWait } from './waits';

jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => `phone-${Math.random()}`) }));
jest.mock('expo-secure-store', () => {
  const box = new Map<string, string>();
  return {
    getItemAsync: async (k: string) => box.get(k) ?? null,
    setItemAsync: async (k: string, v: string) => void box.set(k, v),
    deleteItemAsync: async (k: string) => void box.delete(k),
  };
});
jest.mock('@/live/community', () => ({ sendReport: jest.fn() }));
jest.mock('@/live/server', () => ({ ...jest.requireActual('@/live/server'), SERVER: { url: 'https://example.com', key: 'k' } }));

const sending = jest.mocked(sendReport);
const NOW = new Date(2026, 11, 25, 12).getTime();
const MINUTE = 60_000;
const wait = (minutes = 130): QueueReport => ({ crossingId: 'krakivets-korczowa', mode: 'bus', direction: 'out', minutes, at: Date.now() });
const allow = (shareWaits: boolean | null, sample = false) => useStore.getState().set({ shareWaits, sample });

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  await forgetDevice();
  sending.mockReset().mockResolvedValue('ok');
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
  allow(true);
});
afterEach(() => jest.useRealTimers());

it.each([
  ['ще не питали', null, false],
  ['сказано «ні»', false, false],
  ['це приклад', true, true],
])('нічого не надсилає, коли %s', async (_, share, sample) => {
  allow(share, sample);
  await giveWait(wait());
  expect(sending).not.toHaveBeenCalled();
});

it('надсилає сам час, а телефон щоразу той самий випадковий, без імені', async () => {
  await giveWait(wait());
  await giveWait(wait(45));
  const [[report, phone], [, again]] = sending.mock.calls;
  expect(report).toMatchObject({ crossingId: 'krakivets-korczowa', minutes: 130 });
  expect(phone).toMatch(/^phone-/);
  expect(again).toBe(phone);
});

it('стерли дані: телефон для сервера вже інший', async () => {
  await giveWait(wait());
  await forgetDevice();
  await giveWait(wait());
  expect(sending.mock.calls[1][1]).not.toBe(sending.mock.calls[0][1]);
  expect(await secret.get('yidu-device')).toBe(sending.mock.calls[1][1]);
});

it('таймер торкнули випадково: менше хвилини нікого не цікавить', async () => {
  await giveWait(wait(0));
  expect(sending).not.toHaveBeenCalled();
});

it('зв\'язку немає: пробує ще кілька разів, поки час свіжий, і не довше', async () => {
  sending.mockResolvedValue('down');
  const done = giveWait(wait());
  await jest.advanceTimersByTimeAsync(0);
  expect(sending).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(60 * MINUTE);
  await done;
  expect(sending.mock.calls.length).toBeGreaterThan(2);
  expect(sending.mock.calls.length).toBeLessThan(6);
});

it('зв\'язок з\'явився: дійшло, і далі не турбує', async () => {
  sending.mockResolvedValueOnce('down');
  const done = giveWait(wait());
  await jest.advanceTimersByTimeAsync(60 * MINUTE);
  await done;
  expect(sending).toHaveBeenCalledTimes(2);
});

it('телефон спав дві години: старий час уже не надсилає, бо сервер вважав би його новим', async () => {
  sending.mockResolvedValue('down');
  const done = giveWait(wait());
  await jest.advanceTimersByTimeAsync(0);
  jest.setSystemTime(NOW + 120 * MINUTE);
  await jest.advanceTimersByTimeAsync(60 * MINUTE);
  await done;
  expect(sending).toHaveBeenCalledTimes(1);
});
