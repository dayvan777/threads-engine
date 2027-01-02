import AsyncStorage from '@react-native-async-storage/async-storage';
import { CROSSINGS, crossing } from '@/data/crossings';
import { emptyData } from '@/domain/changes';
import { LEASH } from '@/domain/fences';
import type { Place } from '@/domain/scan';
import type { Traveler } from '@/domain/travel';
import { MAX_ZONES, RADIUS } from '@/domain/zones';
import { useAsk } from '@/state/ask';
import { refreshOutside } from '@/state/outside';
import { useStore } from '@/state/store';
import { askAlways, askUse, dismiss, FENCES, forget, getLeave, watch } from './fences';
import { notifyAt, notifyNow, withdraw } from './notify';
import { storage } from './storage';

jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: () => false }));
jest.mock('expo-task-manager', () => {
  const tasks: Record<string, unknown> = {};
  return { tasks, defineTask: (name: string, run: unknown) => void (tasks[name] = run) };
});
jest.mock('expo-location', () => {
  const phone = {
    regions: null as unknown[] | null,
    starts: 0,
    last: null as unknown,
    now: null as unknown,
    refuses: false,
    use: { granted: true },
    always: { granted: true },
  };
  return {
    phone,
    Accuracy: { Balanced: 3 },
    GeofencingEventType: { Enter: 1, Exit: 2 },
    startGeofencingAsync: async (_: string, regions: unknown[]) => {
      if (phone.refuses) throw new Error('Not authorized');
      phone.regions = regions;
      phone.starts++;
    },
    stopGeofencingAsync: async () => void (phone.regions = null),
    hasStartedGeofencingAsync: async () => phone.regions !== null,
    getLastKnownPositionAsync: async () => phone.last,
    getCurrentPositionAsync: async () => phone.now,
    getForegroundPermissionsAsync: async () => phone.use,
    getBackgroundPermissionsAsync: async () => phone.always,
    requestForegroundPermissionsAsync: async () => phone.use,
    requestBackgroundPermissionsAsync: async () => phone.always,
  };
});
jest.mock('./notify', () => ({ notifyNow: jest.fn(async () => {}), notifyAt: jest.fn(async () => {}), withdraw: jest.fn(async () => {}) }));
jest.mock('@/state/outside', () => ({ refreshOutside: jest.fn(async () => {}) }));

type Region = { identifier: string; radius: number; latitude: number; longitude: number };
type Phone = { regions: Region[] | null; starts: number; last: unknown; now: unknown; refuses: boolean; use: unknown; always: unknown };
const { phone } = jest.requireMock('expo-location') as { phone: Phone };
const { tasks } = jest.requireMock('expo-task-manager') as { tasks: Record<string, (body: unknown) => Promise<void>> };

const MIN = 60_000;
const HOUR = 60 * MIN;
const me: Traveler = { id: 'me', name: 'Марта', child: false, status: { kind: 'visaFree' }, passport: {} };
const KRAKIVETS = 'krakivets-korczowa';
const KYIV = { lat: 50.45, lon: 30.52 };
const UA = { lat: 49.966, lon: 23.16 };
const PL = { lat: 49.945, lon: 23.07 };
const RZESZOW = { lat: 50.04, lon: 22.0 };
const NOON = Date.UTC(2026, 11, 25, 10);
let clock = NOON;

const spot = ({ lat, lon }: Place, minutesAgo = 0, accuracy = 65) => ({
  coords: { latitude: lat, longitude: lon, accuracy },
  timestamp: clock - minutesAgo * MIN,
});
const at = (place: Place | null) => void (phone.last = phone.now = place && spot(place));
/** Подія так, як її дає iPhone: разом із колом, за яким він стежить. */
const happen = (kind: 'enter' | 'exit', identifier: string, region = phone.regions?.find((r) => r.identifier === identifier)) =>
  Object.values(tasks)[0]({ data: { eventType: kind === 'enter' ? 1 : 2, region: { identifier, ...region } }, error: null });
const leash = () => phone.regions!.find((r) => r.identifier === LEASH)!;
const stored = async () => JSON.parse((await storage.getItem('yidu-fences'))!) as { inside: object; ask: unknown };
const said = () => jest.mocked(notifyNow).mock.calls.map(([word]) => word.title);

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  const data = emptyData();
  useStore.setState({
    ...data,
    travelers: [me],
    activeId: 'me',
    settings: { ...data.settings, autoCross: true },
    onboarded: true,
    ready: true,
    lost: false,
  });
  Object.assign(phone, { regions: null, starts: 0, refuses: false, use: { granted: true }, always: { granted: true } });
  jest.spyOn(Date, 'now').mockImplementation(() => clock);
  // Зони поставлено давно: перша хвилина після цього мовчить навмисно.
  clock = NOON - 5 * HOUR;
  at(KYIV);
  await watch(true);
  clock = NOON;
  phone.starts = 0;
});
afterEach(() => jest.restoreAllMocks());

it('завдання оголошено разом із модулем, щоб iPhone міг розбудити застосунок', () => {
  expect(FENCES).toBe(true);
  expect(Object.keys(tasks)).toHaveLength(1);
});

describe('кола', () => {
  it('дев’ятнадцять пунктів і одне навколо телефона, разом рівно стільки, скільки дозволяє iPhone', () => {
    expect(phone.regions).toHaveLength(MAX_ZONES + 1);
    const c = crossing(KRAKIVETS)!;
    expect(phone.regions).toContainEqual({
      identifier: KRAKIVETS,
      latitude: c.lat,
      longitude: c.lon,
      radius: RADIUS,
      notifyOnEnter: true,
      notifyOnExit: true,
    });
    expect(leash()).toMatchObject({ latitude: KYIV.lat, longitude: KYIV.lon, radius: 50_000, notifyOnExit: true });
  });

  it('доки людина поруч, не переставляє їх, а коли переїхала, ставить наново', async () => {
    at({ lat: 50.5, lon: 30.6 });
    await watch(true);
    expect(phone.starts).toBe(0);
    at(UA);
    expect(await watch(true)).toContain(KRAKIVETS);
    expect(phone.starts).toBe(1);
    expect(leash()).toMatchObject({ latitude: UA.lat, radius: 3000 });
  });

  it('зникли з телефона, хоч усе те саме: ставить знову', async () => {
    phone.regions = null;
    await watch(true);
    expect(phone.regions).toHaveLength(MAX_ZONES + 1);
  });

  it('телефон вийшов зі свого кола: нове стає просто з тла', async () => {
    at(UA);
    await happen('exit', LEASH);
    expect(leash()).toMatchObject({ latitude: UA.lat, longitude: UA.lon });
    expect(notifyNow).not.toHaveBeenCalled();
  });

  it('запізніла подія про старе коло нічого не вирішує, але чинне про всяк випадок стає ще раз', async () => {
    const old = leash();
    at(UA);
    await happen('exit', LEASH);
    at(RZESZOW);
    await happen('exit', LEASH, old);
    expect(leash().latitude).toBe(UA.lat);
    expect(phone.starts).toBe(2);
    expect(notifyAt).not.toHaveBeenCalled();
  });

  it('без дозволу не падає, а каже, що не вийшло', async () => {
    phone.refuses = true;
    at(UA);
    await expect(watch(true)).resolves.toBeNull();
    phone.refuses = false;
    await expect(watch(true)).resolves.toHaveLength(MAX_ZONES);
  });
});

describe('місце', () => {
  it('запам’ятане ще до виходу з кола не годиться: питає свіже', async () => {
    phone.last = spot(KYIV, 1);
    phone.now = spot(UA);
    await happen('exit', LEASH);
    expect(leash().latitude).toBe(UA.lat);
  });

  it('свіжого немає, зате є давніше, вже за колом: краще таке, ніж жодного', async () => {
    phone.last = spot(UA, 20);
    phone.now = null;
    await happen('exit', LEASH);
    expect(leash().latitude).toBe(UA.lat);
  });

  it('людина відкрила застосунок, а телефон пам’ятає лише вчорашнє місце: йому не віримо', async () => {
    phone.last = spot(RZESZOW, 24 * 60);
    phone.now = null;
    await watch(true);
    expect(useAsk.getState().ask).toBeNull();
    expect(phone.starts).toBe(0);
  });
});

describe('питає', () => {
  it('біля пункту: одне питання, з якого відкривається цей пункт', async () => {
    at(UA);
    await happen('enter', KRAKIVETS);
    expect(notifyNow).toHaveBeenCalledTimes(1);
    expect(notifyNow).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Ти біля пункту «Краківець»', href: '/crossing/krakivets-korczowa' }),
    );
  });

  it('після кордону: про штамп, а поїздок сам не записує', async () => {
    at(UA);
    await happen('enter', KRAKIVETS);
    clock += 3 * HOUR;
    at(PL);
    await happen('exit', KRAKIVETS);
    expect(notifyNow).toHaveBeenLastCalledWith(
      expect.objectContaining({ href: '/stamp?kind=in&crossing=krakivets-korczowa&on=2026-12-25' }),
    );
    expect(useStore.getState().trips).toEqual([]);
    // Про чергу вже пізно питати: її позаду.
    expect(withdraw).toHaveBeenCalledWith('fence-near');
  });

  it('питання видно й на екрані, доки людина не відповість «ні»', async () => {
    at(RZESZOW);
    await watch(true);
    expect(useAsk.getState().ask?.word.title).toBe('Схоже, ти вже в Польщі');
    // Застосунок і так відкрито: сповіщення було б зайвим.
    expect(notifyNow).not.toHaveBeenCalled();
    await dismiss();
    expect(useAsk.getState().ask).toBeNull();
    expect((await stored()).ask).toBeNull();
    expect(withdraw).toHaveBeenCalledWith('fence-pass');
    await watch(true);
    expect(useAsk.getState().ask).toBeNull();
  });

  it('проїздом чи надовго, видно лише згодом: питання стає на потім, а країна змінилась, то зникає', async () => {
    useStore.getState().saveTrip({ id: 't', travelerIds: ['me'], country: 'PL', start: '2026-12-10', end: null });
    const border = async (lon: number) => (at({ lat: 51.15, lon }), happen('exit', LEASH));
    at({ lat: 51.15, lon: 15.2 });
    await watch(true);
    await border(15.05);
    await border(14.9);
    expect(notifyAt).toHaveBeenCalledWith(expect.objectContaining({ title: 'Схоже, ти вже в Німеччині' }), clock + 3 * HOUR);
    expect(withdraw).not.toHaveBeenCalled();
    clock += HOUR;
    await border(15.05);
    expect(withdraw).toHaveBeenCalledWith('fence-pass');
  });
});

describe('записує самостійно', () => {
  const cross = async () => {
    useStore.getState().set({ autoWrite: true });
    at(UA);
    await happen('enter', KRAKIVETS);
    clock += 3 * HOUR;
    at(PL);
    await happen('exit', KRAKIVETS);
    clock += 10 * MIN;
    at(RZESZOW);
    await happen('exit', LEASH);
  };

  it('поїздка вже на диску, коли приходить сповіщення, і веде воно саме до неї', async () => {
    let disk = '';
    jest.mocked(notifyNow).mockImplementation(async (word) => {
      if (word.id === 'fence-wrote') disk = (await storage.getItem('yidu')) ?? '';
    });
    await cross();
    const [trip] = useStore.getState().trips;
    expect(trip).toMatchObject({ country: 'PL', start: '2026-12-25', end: null, travelerIds: ['me'], crossingId: KRAKIVETS });
    expect(disk).toContain(trip.id);
    expect(notifyNow).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'fence-wrote', title: "Записано в'їзд до Польщі", href: `/trip?id=${trip.id}` }),
    );
    // Питання, яке чекало свого часу, уже зайве.
    expect(withdraw).toHaveBeenCalledWith('fence-pass');
  });

  it('екрана може й не бути, тож нагадування й віджет оновлює сам', async () => {
    await cross();
    expect(refreshOutside).toHaveBeenCalledTimes(1);
  });

  it('на диску немає місця: нічого не записує, а питає, як звичайно', async () => {
    const disk = jest.mocked(AsyncStorage.setItem);
    const set = disk.getMockImplementation()!;
    disk.mockImplementation((key, value) =>
      key === 'yidu' && value.includes('auto-') ? Promise.reject(new Error('disk full')) : set(key, value),
    );
    await cross();
    disk.mockImplementation(set);
    expect(useStore.getState()).toMatchObject({ trips: [], pocket: null });
    expect(said()).not.toContain("Записано в'їзд до Польщі");
    expect(said()).toContain('Схоже, ти вже в Польщі');
  });

  it('записує того, чий телефон, хоч у застосунку зараз дивляться на дні іншого', async () => {
    useStore.setState({ travelers: [me, { ...me, id: 'son', name: 'Левко' }], activeId: 'son' });
    useStore.getState().set({ phoneOf: 'me' });
    await cross();
    expect(useStore.getState().trips[0].travelerIds).toEqual(['me']);
  });
});

it('двадцять подій водночас не затирають одна одну', async () => {
  at(UA);
  const zones = phone.regions!.map((r) => r.identifier).filter((id) => id !== LEASH);
  await Promise.all(zones.map((id) => happen(id === KRAKIVETS ? 'enter' : 'exit', id)));
  expect(notifyNow).toHaveBeenCalledTimes(1);
  expect(Object.keys((await stored()).inside)).toEqual([KRAKIVETS]);
});

it('вимкнено або показано приклад: мовчить', async () => {
  at(UA);
  const { settings } = useStore.getState();
  useStore.setState({ settings: { ...settings, sample: true } });
  await happen('enter', KRAKIVETS);
  useStore.setState({ settings: { ...settings, autoCross: false } });
  await happen('enter', CROSSINGS[0].id);
  expect(await watch(true)).toEqual([]);
  expect(notifyNow).not.toHaveBeenCalled();
});

it('вимкнули: у телефоні не лишається, де людина бувала', async () => {
  at(UA);
  await happen('enter', KRAKIVETS);
  expect(await storage.getItem('yidu-fences')).toContain(KRAKIVETS);
  await forget();
  expect(await storage.getItem('yidu-fences')).toBeNull();
  expect(phone.regions).toBeNull();
  // І на екрані блокування теж: там країна й день.
  expect(jest.mocked(withdraw).mock.calls.map(([id]) => id)).toEqual(expect.arrayContaining(['fence-near', 'fence-pass', 'fence-wrote']));
});

it('без «Завжди» лише дивиться, коли застосунок відкрили, а зон не тримає', async () => {
  at(RZESZOW);
  expect(await watch(false)).toEqual([]);
  expect(phone.regions).toBeNull();
  expect(useAsk.getState().ask?.word.title).toBe('Схоже, ти вже в Польщі');
  // Дозвіл повернули: стежить знову.
  expect(await watch(true)).toHaveLength(MAX_ZONES);
  expect(phone.regions).toHaveLength(MAX_ZONES + 1);
});

it('розрізняє, коли й наскільки точно видно місце', async () => {
  const yes = (accuracy = 'full') => ({ granted: true, canAskAgain: true, ios: { accuracy } });
  const no = (canAskAgain: boolean) => ({ granted: false, canAskAgain });
  const leave = async (use: unknown, always: unknown) => {
    Object.assign(phone, { use, always });
    return getLeave();
  };
  expect(await leave(no(true), no(true))).toBe('ask');
  expect(await leave(no(false), no(false))).toBe('denied');
  expect(await leave(yes(), no(true))).toBe('use');
  expect(await leave(yes(), yes())).toBe('always');
  // З приблизним місцем iPhone за зонами не стежить, тож це ще не «все готово».
  expect(await leave(yes('reduced'), yes('reduced'))).toBe('rough');
  Object.assign(phone, { use: yes(), always: no(false) });
  expect(await askUse()).toBe('use');
  expect(await askAlways()).toBe('use');
});

it('помилка служби геолокації не будить людину й не ламає чергу подій', async () => {
  // Разом із помилкою iPhone передає порожні дані.
  await Object.values(tasks)[0]({ data: {}, error: { code: 0, message: 'kCLErrorDomain' } });
  expect(notifyNow).not.toHaveBeenCalled();
});
