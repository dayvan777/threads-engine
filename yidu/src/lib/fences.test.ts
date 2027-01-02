import { CROSSINGS, crossing } from '@/data/crossings';
import { emptyData } from '@/domain/changes';
import { RADIUS } from '@/domain/fences';
import type { Traveler } from '@/domain/travel';
import { useStore } from '@/state/store';
import { askAlways, askUse, FENCES, getLeave, setZones } from './fences';
import { notifyNow } from './notify';
import { storage } from './storage';

jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: () => false }));
jest.mock('expo-task-manager', () => {
  const tasks: Record<string, unknown> = {};
  return { tasks, defineTask: (name: string, run: unknown) => void (tasks[name] = run) };
});
jest.mock('expo-location', () => {
  const phone = {
    zones: null as unknown[] | null,
    starts: 0,
    place: null as unknown,
    refuses: false,
    use: { granted: true },
    always: { granted: true },
  };
  return {
    phone,
    Accuracy: { Balanced: 3 },
    GeofencingEventType: { Enter: 1, Exit: 2 },
    startGeofencingAsync: async (_: string, zones: unknown[]) => {
      if (phone.refuses) throw new Error('Not authorized');
      phone.zones = zones;
      phone.starts++;
    },
    stopGeofencingAsync: async () => void (phone.zones = null),
    hasStartedGeofencingAsync: async () => phone.zones !== null,
    getLastKnownPositionAsync: async () => phone.place,
    getCurrentPositionAsync: async () => phone.place,
    getForegroundPermissionsAsync: async () => phone.use,
    getBackgroundPermissionsAsync: async () => phone.always,
    requestForegroundPermissionsAsync: async () => phone.use,
    requestBackgroundPermissionsAsync: async () => phone.always,
  };
});
jest.mock('./notify', () => ({ notifyNow: jest.fn(async () => {}) }));

type Phone = {
  zones: { identifier: string; radius: number; latitude: number }[] | null;
  starts: number;
  place: unknown;
  refuses: boolean;
  use: unknown;
  always: unknown;
};
const { phone } = jest.requireMock('expo-location') as { phone: Phone };
const { tasks } = jest.requireMock('expo-task-manager') as { tasks: Record<string, (body: unknown) => Promise<void>> };
/** Подія так, як її дає iPhone. */
const happen = (kind: 'enter' | 'exit', identifier: string) =>
  Object.values(tasks)[0]({ data: { eventType: kind === 'enter' ? 1 : 2, region: { identifier } }, error: null });

const me: Traveler = { id: 'me', name: 'Марта', child: false, status: { kind: 'visaFree' }, passport: {} };
const KRAKIVETS = 'krakivets-korczowa';
const ZONES = CROSSINGS.slice(0, 20).map((c) => c.id);
const REAL = Date.now();
let clock = REAL;

beforeEach(async () => {
  jest.mocked(notifyNow).mockClear();
  Object.assign(phone, { zones: null, starts: 0, place: null, refuses: false });
  await storage.removeItem('yidu-fences');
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
  // Зони поставлено давно: перша хвилина після цього мовчить навмисно.
  clock = REAL - 5 * 3_600_000;
  jest.spyOn(Date, 'now').mockImplementation(() => clock);
  await setZones(ZONES);
  clock = REAL;
});
afterEach(() => jest.restoreAllMocks());

it('завдання оголошено разом із модулем, щоб iPhone міг розбудити застосунок', () => {
  expect(FENCES).toBe(true);
  expect(Object.keys(tasks)).toHaveLength(1);
});

it('ставить зони один раз і не чіпає, доки набір той самий', async () => {
  expect(phone.zones).toHaveLength(20);
  expect(phone.zones![0]).toMatchObject({
    identifier: ZONES[0],
    radius: RADIUS,
    latitude: crossing(ZONES[0])!.lat,
    notifyOnEnter: true,
    notifyOnExit: true,
  });
  await setZones([...ZONES]);
  expect(phone.starts).toBe(1);
  await setZones(ZONES.slice(1));
  expect(phone.starts).toBe(2);
  await setZones([]);
  expect(phone.zones).toBeNull();
});

it('зони зникли з телефона, хоч набір той самий: ставить знову', async () => {
  phone.zones = null;
  await setZones(ZONES);
  expect(phone.zones).toHaveLength(20);
});

it('вимкнули: у телефоні не лишається, біля яких пунктів людина бувала', async () => {
  await happen('enter', KRAKIVETS);
  expect(await storage.getItem('yidu-fences')).toContain(KRAKIVETS);
  await setZones([]);
  expect(await storage.getItem('yidu-fences')).toBeNull();
});

it('без дозволу не падає, а каже, що не вийшло', async () => {
  phone.refuses = true;
  await expect(setZones(['chop-tysa-zahony'])).resolves.toBe(false);
  phone.refuses = false;
  await expect(setZones(['chop-tysa-zahony'])).resolves.toBe(true);
});

it('біля пункту надсилає одне питання, з якого відкривається цей пункт', async () => {
  phone.place = { coords: { latitude: 49.966, longitude: 23.16 } };
  await happen('enter', KRAKIVETS);
  expect(notifyNow).toHaveBeenCalledTimes(1);
  expect(notifyNow).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Ти біля пункту «Краківець»', href: '/crossing/krakivets-korczowa' }),
  );
});

it('після кордону питає про штамп, а поїздок сам не записує', async () => {
  await happen('enter', KRAKIVETS);
  clock += 3 * 3_600_000;
  phone.place = { coords: { latitude: 49.945, longitude: 23.07 } };
  await happen('exit', KRAKIVETS);
  expect(notifyNow).toHaveBeenLastCalledWith(expect.objectContaining({ href: '/stamp?kind=in&crossing=krakivets-korczowa' }));
  expect(useStore.getState().trips).toEqual([]);
});

it('двадцять подій водночас не затирають одна одну', async () => {
  await Promise.all(ZONES.map((id) => happen(id === KRAKIVETS ? 'enter' : 'exit', id)));
  expect(notifyNow).toHaveBeenCalledTimes(1);
  expect(Object.keys(JSON.parse((await storage.getItem('yidu-fences'))!).inside)).toEqual([KRAKIVETS]);
});

it('вимкнено або показано приклад: мовчить', async () => {
  const { settings } = useStore.getState();
  useStore.setState({ settings: { ...settings, sample: true } });
  await happen('enter', KRAKIVETS);
  useStore.setState({ settings: { ...settings, autoCross: false } });
  await happen('enter', 'shehyni-medyka');
  expect(notifyNow).not.toHaveBeenCalled();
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

it('помилка служби геолокації не будить людину', async () => {
  await Object.values(tasks)[0]({ data: null, error: { code: 0, message: 'kCLErrorDomain' } });
  expect(notifyNow).not.toHaveBeenCalled();
});
