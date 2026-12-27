import AsyncStorage from '@react-native-async-storage/async-storage';
import { pack, type Shared, shareable } from '@/domain/kin';
import { snapshotCode } from '@/live/code';
import { fetchLink, linkCode, newLink, publish, withdraw } from '@/live/links';
import { today } from '@/lib/dates';
import { secret } from '@/lib/secret';
import { demoData } from './demo';
import { acceptKin, dropKin, meetKin, refreshKin, resetKin, shareDays, stopSharing, useKin, wakeKin } from './kin';
import { useStore } from './store';

jest.mock('expo-crypto', () => ({ getRandomBytes: (n: number) => crypto.getRandomValues(new Uint8Array(n)) }));
jest.mock('expo-secure-store', () => {
  const box = new Map<string, string>();
  return {
    getItemAsync: async (k: string) => box.get(k) ?? null,
    setItemAsync: async (k: string, v: string) => void box.set(k, v),
    deleteItemAsync: async (k: string) => void box.delete(k),
  };
});
jest.mock('@/live/links', () => ({ ...jest.requireActual('@/live/links'), fetchLink: jest.fn(), publish: jest.fn(), withdraw: jest.fn() }));
jest.mock('@/live/server', () => ({ ...jest.requireActual('@/live/server'), SERVER: { url: 'https://example.com', key: 'k' } }));

const [fetching, publishing, withdrawing] = [jest.mocked(fetchLink), jest.mocked(publish), jest.mocked(withdraw)];
const NOW = new Date(2026, 11, 25, 12).getTime();
const HOUR = 3_600_000;
const mama = (at = NOW, start = '2026-12-01'): Shared => ({
  at, people: [{ name: 'Мама', child: false, status: { kind: 'visaFree' }, passport: {}, trips: [{ country: 'DE', start, end: null }] }],
});
const live = newLink();
const names = () => useKin.getState().list.map((k) => k.shared?.people.map((p) => p.name) ?? k.name);

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  await AsyncStorage.clear();
  await resetKin();
  publishing.mockReset().mockResolvedValue('ok');
  withdrawing.mockReset().mockResolvedValue('ok');
  fetching.mockReset().mockResolvedValue({ payload: pack(mama()), updatedAt: NOW });
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
  useStore.getState().set({ sample: false });
});
afterEach(() => jest.useRealTimers());

describe('додати рідних', () => {
  it('знімок: дні видно одразу, без сервера', async () => {
    const found = await meetKin(snapshotCode(mama()));
    expect(found).toMatchObject({ kind: 'found', shared: mama() });
    expect(fetching).not.toHaveBeenCalled();
    if (found.kind === 'found') await acceptKin(found);
    expect(names()).toEqual([['Мама']]);
  });

  it('живий код питає сервер, і ключ лежить у зв\'язці, а не поруч із даними', async () => {
    const found = await meetKin(linkCode(live));
    if (found.kind !== 'found') throw new Error(found.kind);
    await acceptKin(found);
    expect(fetching).toHaveBeenCalledWith(live.id, live.key);
    const disk = (await AsyncStorage.getItem('yidu-kin'))!;
    expect(disk).toContain('Мама');
    expect(disk).not.toContain(live.key);
  });

  it('той самий код удруге оновлює, а не додає двійника', async () => {
    for (const at of [NOW - HOUR, NOW]) {
      fetching.mockResolvedValue({ payload: pack(mama(at)), updatedAt: at });
      const found = await meetKin(linkCode(live));
      if (found.kind === 'found') await acceptKin(found);
    }
    expect(useKin.getState().list).toHaveLength(1);
    expect(useKin.getState().list[0].shared?.at).toBe(NOW);
  });

  it('новий знімок від тієї самої людини замінює старий', async () => {
    for (const shared of [mama(NOW - HOUR), mama(NOW, '2026-12-10')]) {
      const found = await meetKin(snapshotCode(shared));
      if (found.kind === 'found') await acceptKin(found);
    }
    expect(useKin.getState().list.map((k) => k.shared?.people[0].trips[0].start)).toEqual(['2026-12-10']);
  });

  it.each([
    ['привіт', 'unknown'],
    [linkCode(live), 'gone'],
    [linkCode(live), 'down'],
    [linkCode(live), 'broken'],
  ] as const)('%s → %s', async (code, answer) => {
    if (answer !== 'unknown') fetching.mockResolvedValue(answer);
    expect(await meetKin(code)).toEqual({ kind: answer });
  });
});

describe('оновлення', () => {
  const add = async () => {
    const found = await meetKin(linkCode(live));
    if (found.kind === 'found') await acceptKin(found);
    fetching.mockClear();
  };

  it('питає не частіше, ніж раз на десять хвилин', async () => {
    await add();
    await refreshKin();
    expect(fetching).not.toHaveBeenCalled();
    jest.setSystemTime(NOW + 11 * 60_000);
    fetching.mockResolvedValue({ payload: pack(mama(NOW + 5, '2026-12-20')), updatedAt: NOW });
    await refreshKin();
    expect(useKin.getState().list[0].shared?.people[0].trips[0].start).toBe('2026-12-20');
  });

  it('доступ забрали: дні зникають, лишається лише ім\'я', async () => {
    await add();
    fetching.mockResolvedValue('gone');
    await refreshKin({ force: true });
    expect(useKin.getState().list[0]).toMatchObject({ name: 'Мама', shared: null });
    expect(await AsyncStorage.getItem('yidu-kin')).not.toContain('2026-12-01');
  });

  it('немає зв\'язку: останнє відоме лишається', async () => {
    await add();
    fetching.mockResolvedValue('down');
    await refreshKin({ force: true });
    expect(names()).toEqual([['Мама']]);
  });

  it('після перезапуску все на місці, і ключ знаходиться', async () => {
    await add();
    useKin.setState({ list: [], mine: null });
    await wakeKin();
    expect(names()).toEqual([['Мама']]);
    await refreshKin({ force: true });
    expect(fetching).toHaveBeenCalledWith(live.id, live.key);
  });

  it('прибрати: зникає і запис, і ключ', async () => {
    await add();
    const [{ id }] = useKin.getState().list;
    await dropKin(id);
    expect(useKin.getState().list).toEqual([]);
    expect(await secret.get(`kin-${id}`)).toBeNull();
  });
});

describe('мої дні', () => {
  const sent = () => publishing.mock.calls.length;

  it('надсилає лише вибраних людей', async () => {
    expect(await shareDays(['olena'])).toBe('ok');
    const { travelers, trips } = useStore.getState();
    const expected = pack(shareable({ travelers, trips }, ['olena'], today(), NOW));
    expect(publishing).toHaveBeenCalledWith(expect.objectContaining({ id: expect.any(String) }), expected, expect.any(Number));
  });

  it('нічого не змінилось: удруге не надсилає', async () => {
    await shareDays(['olena']);
    await shareDays();
    expect(sent()).toBe(1);
  });

  it('нова поїздка летить рідним під тим самим кодом', async () => {
    await shareDays(['olena']);
    useStore.getState().saveTrip({ id: 'new', travelerIds: ['olena'], country: 'CZ', start: '2027-02-01', end: '2027-02-03' });
    await shareDays();
    expect(sent()).toBe(2);
    expect(publishing.mock.calls[0][0]).toEqual(publishing.mock.calls[1][0]);
  });

  it('не дійшло: наступного разу пробує знову', async () => {
    publishing.mockResolvedValueOnce('down');
    expect(await shareDays(['olena'])).toBe('down');
    expect(await shareDays()).toBe('ok');
    expect(sent()).toBe(2);
  });

  it('забрати доступ: код більше не існує, а наступний буде вже інший', async () => {
    await shareDays(['olena']);
    const first = useKin.getState().mine!.link!;
    expect(await stopSharing()).toBe('ok');
    expect(withdrawing).toHaveBeenCalledWith(first);
    expect(useKin.getState().mine).toBeNull();
    await shareDays(['olena']);
    expect(useKin.getState().mine!.link!.id).not.toBe(first.id);
  });

  it('у прикладі нічого не надсилає: вигадані люди не потрапляють на сервер', async () => {
    useStore.getState().set({ sample: true });
    expect(await shareDays(['olena'])).toBe('ok');
    expect(sent()).toBe(0);
  });

  it('людину видалено із застосунку: рідні її більше не бачать', async () => {
    await shareDays(['olena', 'andrii']);
    useStore.getState().removeTraveler('olena');
    await shareDays();
    expect(JSON.stringify(publishing.mock.calls[1][1])).not.toContain('Олена');
    expect(useKin.getState().mine?.who).toEqual(['andrii']);
  });

  it('показувати вже нікого: код зникає і з сервера', async () => {
    await shareDays(['olena']);
    useStore.getState().removeTraveler('olena');
    await shareDays();
    expect(withdrawing).toHaveBeenCalledTimes(1);
    expect(useKin.getState().mine).toBeNull();
  });

  it('стерто все без зв\'язку: сервер почистимо, щойно він відповість', async () => {
    await shareDays(['olena']);
    const link = useKin.getState().mine!.link!;
    withdrawing.mockResolvedValue('down');
    await resetKin();
    expect(useKin.getState()).toMatchObject({ list: [], mine: null });
    withdrawing.mockClear().mockResolvedValue('ok');
    await wakeKin();
    expect(withdrawing).toHaveBeenCalledWith(link);
    withdrawing.mockClear();
    await wakeKin();
    expect(withdrawing).not.toHaveBeenCalled();
  });

  it('застосунок видалили й поставили знову: старий код рідним уже нічого не показує', async () => {
    await shareDays(['olena']);
    const { link } = useKin.getState().mine!;
    // iPhone стирає файли застосунку, а зв'язку ключів лишає.
    await AsyncStorage.clear();
    useKin.setState({ list: [], mine: null });
    await wakeKin();
    expect(withdrawing).toHaveBeenCalledWith(link);
    withdrawing.mockClear();
    await wakeKin();
    expect(withdrawing).not.toHaveBeenCalled();
  });

  it('записи не прочитались: чинний код через це не забираємо', async () => {
    await shareDays(['olena']);
    const reading = jest.mocked(AsyncStorage.getItem);
    const unlocked = reading.getMockImplementation()!;
    reading.mockRejectedValue(new Error('locked'));
    const waking = wakeKin();
    await jest.advanceTimersByTimeAsync(2_000);
    await waking;
    reading.mockReset().mockImplementation(unlocked);
    expect(withdrawing).not.toHaveBeenCalled();
  });

  it('забрати не вийшло: каже про це і код пам\'ятає', async () => {
    await shareDays(['olena']);
    withdrawing.mockResolvedValue('down');
    expect(await stopSharing()).toBe('down');
    expect(useKin.getState().mine).not.toBeNull();
  });
});
