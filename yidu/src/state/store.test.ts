import AsyncStorage from '@react-native-async-storage/async-storage';
import { emptyData } from '@/domain/changes';
import { toDay } from '@/lib/dates';
import { demoData } from './demo';
import { useOverlay } from './overlay';
import { pickData, saved, useStore } from './store';
import { crossing } from '@/data/crossings';
import { takes } from '@/domain/queues';
import { checkPlan, overview } from '@/domain/travel';

const TODAY = toDay('2026-12-25');
const NOW = new Date(2026, 11, 25, 12).getTime();

it('приклад показує всі три відповіді: можна, обережно і паспорт, з яким не пустять', () => {
  const data = demoData(TODAY);
  const [olena, andrii] = data.travelers;
  expect(overview(data.trips, olena, TODAY, TODAY).state).toBe('go');
  expect(overview(data.trips, andrii, TODAY, TODAY).state).toBe('warn');
  const next = data.trips.find((t) => t.id === 'd9')!;
  const plan = checkPlan({
    trips: data.trips,
    travelers: data.travelers,
    country: next.country,
    start: toDay(next.start),
    end: toDay(next.end!),
    today: TODAY,
    exceptTripId: next.id,
  });
  expect(plan.ok).toBe(false);
  expect(plan.people.map((p) => [p.ok, p.refused])).toEqual([
    [true, false],
    [true, false],
    [true, true],
  ]);
});

it("приклад пам'ятає й минулі черги, але лише там, де справді їздили", () => {
  const data = demoData(TODAY);
  expect(data.reports.length).toBeGreaterThan(0);
  for (const r of data.reports) {
    expect(takes(crossing(r.crossingId)!, r.mode, r.direction)).toBe(true);
    // Минулі черги не мають видавати себе за свіже показання.
    expect(NOW - r.at).toBeGreaterThan(24 * 3_600_000);
  }
});

it('«Скасувати» повертає все як було', () => {
  const { start, removeTrip, restore } = useStore.getState();
  start(demoData(TODAY));
  const before = pickData(useStore.getState());
  removeTrip('d1');
  expect(useStore.getState().trips).toHaveLength(before.trips.length - 1);
  restore(before);
  expect(pickData(useStore.getState())).toEqual(before);
});

describe('запис на диск у тлі', () => {
  const trip = { id: 'night', travelerIds: ['d-none'], country: 'PL', start: '2026-12-25', end: null } as const;
  const onDisk = async () => (await AsyncStorage.getItem('yidu')) ?? '';

  it('можна дочекатись: після цього поїздка вже у файлі, а не лише в пам’яті', async () => {
    useStore.getState().start(demoData(TODAY));
    const set = AsyncStorage.setItem;
    jest.spyOn(AsyncStorage, 'setItem').mockImplementationOnce(async (key, value) => {
      await new Promise((done) => setTimeout(done, 20));
      return set(key, value);
    });
    useStore.getState().saveTrip({ ...trip, travelerIds: [...trip.travelerIds] });
    expect(await onDisk()).not.toContain('"night"');
    expect(await saved()).toBe(true);
    expect(await onDisk()).toContain('"night"');
  });

  it('місця немає: каже, що не записано', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));
    useStore.getState().removeTrip('night');
    expect(await saved()).toBe(false);
    expect(useOverlay.getState().toast?.text).toMatch(/Не вдалося зберегти/);
    useStore.getState().set({ haptics: true });
    expect(await saved()).toBe(true);
  });
});

describe('чернетки', () => {
  const draft = { name: 'Оля', child: false, status: { kind: 'visaFree' }, passport: {} } as const;
  const kept = () => useStore.getState().drafts.person?.value;

  it('зберігається, доки її не прибрали', () => {
    useStore.getState().keepDraft('person', draft);
    expect(kept()).toEqual(draft);
    useStore.getState().keepDraft('person', null);
    expect(kept()).toBeUndefined();
  });

  it('зникає разом із даними, до яких належала', () => {
    useStore.getState().keepDraft('person', draft);
    useStore.getState().start(demoData(TODAY));
    expect(kept()).toBeUndefined();
    useStore.getState().keepDraft('person', draft);
    useStore.getState().reset();
    expect(kept()).toBeUndefined();
  });

  it('переживає вимкнений застосунок, навіть якщо знайомство не закінчено', async () => {
    useStore.getState().reset();
    useStore.getState().keepDraft('person', draft);
    await new Promise((r) => setTimeout(r, 0));
    const disk = await useStore.persist.getOptions().storage!.getItem('yidu');
    useStore.setState({ drafts: {} });
    await useStore.persist.getOptions().storage!.setItem('yidu', disk!);
    await useStore.persist.rehydrate();
    expect(kept()).toEqual(draft);
  });

  it('у резервну копію не потрапляє', () => {
    expect(pickData(useStore.getState())).not.toHaveProperty('drafts');
  });
});

describe('сховище', () => {
  const KEY = 'yidu';
  const disk = () => (AsyncStorage as unknown as { __INTERNAL_MOCK_STORAGE__: Record<string, string> }).__INTERNAL_MOCK_STORAGE__;
  const good = JSON.stringify({ state: { onboarded: true, data: demoData(TODAY), drafts: {} }, version: 1 });
  /** Ніби застосунок щойно запустили: у пам'яті порожньо, на диску те, що лишилось. */
  const launch = (text: string) => {
    useStore.setState({ ...emptyData(), onboarded: false, drafts: {}, ready: false, lost: false });
    disk()[KEY] = text;
    return useStore.persist.rehydrate();
  };
  const now = () => {
    const { ready, lost, onboarded, trips } = useStore.getState();
    return { ready, lost, onboarded, trips: trips.length };
  };
  const reading = jest.mocked(AsyncStorage.getItem);
  const unlocked = reading.getMockImplementation()!;
  const unlock = () => void reading.mockReset().mockImplementation(unlocked);
  afterEach(unlock);

  it('саме відкриття застосунку на диску нічого не міняє, навіть незрозуміле', async () => {
    const text = good.replace('"start":', '"note":"їдемо з котом","start":');
    await launch(text);
    expect(now()).toEqual({ ready: true, lost: false, onboarded: true, trips: 9 });
    expect(disk()[KEY]).toBe(text);
  });

  it('поки дані читаються, порожній старт їх не затирає', async () => {
    const reads = launch(good);
    useStore.getState().set({ haptics: false });
    expect(disk()[KEY]).toBe(good);
    await reads;
    expect(now().trips).toBe(9);
  });

  it('телефон не дав прочитати з першого разу: пробує ще', async () => {
    reading.mockRejectedValueOnce(new Error('locked'));
    await launch(good);
    expect(now()).toEqual({ ready: true, lost: false, onboarded: true, trips: 9 });
  });

  it('не дав прочитати зовсім: каже про це і нічого не пише, а потім читає знову', async () => {
    reading.mockRejectedValue(new Error('locked'));
    await launch(good);
    expect(now()).toEqual({ ready: false, lost: true, onboarded: false, trips: 0 });
    useStore.getState().set({ haptics: false });
    expect(disk()[KEY]).toBe(good);
    unlock();
    await useStore.persist.rehydrate();
    expect(now()).toEqual({ ready: true, lost: false, onboarded: true, trips: 9 });
  });

  it.each([
    ['обірваний запис', good.slice(0, 200)],
    ['запис без людей', JSON.stringify({ state: { onboarded: true, data: {} }, version: 1 })],
    ['запис новішої версії', good.replace(/"version":1}$/, '"version":2}')],
  ])('%s не затирає, поки людина не вирішить почати заново', async (_, text) => {
    await launch(text);
    expect(now()).toMatchObject({ ready: false, lost: true });
    expect(disk()[KEY]).toBe(text);
    useStore.getState().reset();
    expect(now()).toEqual({ ready: true, lost: false, onboarded: false, trips: 0 });
    expect(JSON.parse(disk()[KEY]).state.onboarded).toBe(false);
  });

  it('не вийшло записати: каже про це, а не вдає, що все збережено', async () => {
    await launch(good);
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('disk full'));
    useStore.getState().removeTrip('d1');
    await new Promise((r) => setTimeout(r, 0));
    expect(useOverlay.getState().toast?.text).toMatch(/^Не вдалося зберегти/);
  });
});
