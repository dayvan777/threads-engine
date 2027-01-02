import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Linking } from 'react-native';
import type { Shot } from '@/domain/stays';
import { sayShort } from '@/domain/say';
import { overview, type Traveler, type Trip } from '@/domain/travel';
import { emptyData } from '@/domain/changes';
import { toISO, today } from '@/lib/dates';
import { askPhotos, pickPhotos } from '@/lib/photos';
import { demoData } from '@/state/demo';
import { useOverlay } from '@/state/overlay';
import { usePlusStore } from '@/state/plus';
import { useStore } from '@/state/store';

let mockShots: Shot[] = [];
jest.mock('expo-notifications', () => require('@/testing/notifications').module);
jest.mock('@/lib/photos', () => ({
  PHOTOS: true,
  askPhotos: jest.fn(async () => 'all'),
  photoAccess: jest.fn(async () => 'ask'),
  pickPhotos: jest.fn(() => () => {}),
  phoneLibrary: {
    list: async (from: number, to: number) => mockShots.flatMap((s, i) => (s.at >= from && s.at < to ? [{ id: String(i), at: s.at }] : [])),
    locate: async (id: string) => ({ lat: mockShots[Number(id)].lat, lon: mockShots[Number(id)].lon }),
  },
}));

const now = today();
const iso = (ago: number) => toISO(now - ago);
const KRAKOW = [50.06, 19.94] as const;
const BUDAPEST = [47.5, 19.04] as const;
const KYIV = [50.45, 30.52] as const;
const shot = (ago: number, [lat, lon]: readonly [number, number]): Shot => ({ at: (now - ago) * 86_400_000 + 12 * 3_600_000, lat, lon });

const me: Traveler = { id: 'me', name: 'Марта', child: false, status: { kind: 'visaFree' }, passport: {} };
const kid: Traveler = { ...me, id: 'kid', name: 'Ясь', child: true };

const open = async ({ trips = [], people = [me], shots = [] }: { trips?: Trip[]; people?: Traveler[]; shots?: Shot[] } = {}) => {
  mockShots = shots;
  useStore.setState({ ...emptyData(), travelers: people, activeId: 'me', trips, drafts: {}, onboarded: true, ready: true });
  return renderRouter('./src/app', { initialUrl: '/photos' });
};
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp, role: 'button' | 'checkbox' | 'radio' = 'button') =>
  act(async () => void fireEvent.press(screen.getByRole(role, { name })));
/** Знімки читаються, нашивки падають, і лише тоді видно результат. */
const search = async (wait: string | RegExp) => {
  await press('Шукати поїздки');
  await screen.findByRole('button', { name: wait }, { timeout: 4000 });
};

const TWO = [shot(20, KYIV), shot(12, KRAKOW), shot(10, KRAKOW), shot(8, KYIV), shot(5, BUDAPEST), shot(3, KYIV)];

beforeEach(() => {
  jest.mocked(askPhotos).mockClear().mockResolvedValue('all');
  jest.mocked(pickPhotos).mockClear();
  usePlusStore.setState({ active: false });
  useOverlay.setState({ toast: null });
});

test('спершу пояснює, що саме читає, і лише потім питає дозвіл', async () => {
  await open();
  expect(screen.getByText('Читаємо лише місце й час')).toBeTruthy();
  expect(screen.getByText(/З\s*телефона нічого не йде/)).toBeTruthy();
  expect(button('Додати вручну')).toBeTruthy();
  expect(askPhotos).not.toHaveBeenCalled();
  await search(/Додати вручну/);
  expect(askPhotos).toHaveBeenCalledTimes(1);
});

test('складає поїздки зі знімків, і кожну можна зняти з вибору', async () => {
  await open({ shots: TWO });
  await search('Пришити 2 поїздки');
  expect(screen.getByRole('checkbox', { name: /^Угорщина/, checked: true })).toBeTruthy();
  await press(/^Угорщина/, 'checkbox');
  expect(button('Пришити 1 поїздку')).toBeTruthy();
  await press(/^Польща/, 'checkbox');
  await press('Вибрати всі');
  expect(button('Пришити 2 поїздки')).toBeTruthy();
});

test('додати все одним рухом можна з «Їду Плюс»', async () => {
  const app = await open({ shots: TWO });
  await search('Пришити 2 поїздки');
  await press('Пришити 2 поїздки');
  expect(app.getPathnameWithParams()).toBe('/plus?from=photos');
  expect(useStore.getState().trips).toEqual([]);
});

test('з «Плюсом» усі поїздки записано, а «Скасувати» повертає як було', async () => {
  usePlusStore.setState({ active: true });
  await open({ shots: TWO });
  await search('Пришити 2 поїздки');
  await press('Пришити 2 поїздки');
  expect(useStore.getState().trips).toMatchObject([
    { country: 'HU', start: iso(5), end: iso(5), travelerIds: ['me'] },
    { country: 'PL', start: iso(12), end: iso(10), travelerIds: ['me'] },
  ]);
  expect(screen).toHavePathname('/passport');
  expect(useOverlay.getState().toast?.text).toBe('Пришито 2 поїздки');
  await act(async () => useOverlay.getState().toast?.act?.run());
  expect(useStore.getState().trips).toEqual([]);
});

test('скільки днів лишиться, обіцяє рівно те, що буде після запису', async () => {
  usePlusStore.setState({ active: true });
  await open({ shots: TWO });
  await search('Пришити 2 поїздки');
  const said = String(screen.getByText(/^Якщо пришити вибране/).props.children).replaceAll('\u00a0', ' ');
  await press('Пришити 2 поїздки');
  expect(said).toBe(`Якщо пришити вибране: ${sayShort(overview(useStore.getState().trips, me, now, now))}`);
});

test('одну поїздку можна додати безкоштовно: форма вже заповнена', async () => {
  await open({ shots: TWO });
  await search('Пришити 2 поїздки');
  await press(/^Додати окремо: Польща/);
  expect(screen).toHavePathname('/trip');
  expect(useStore.getState().drafts.trip?.value).toMatchObject({ country: 'PL', start: iso(12), end: iso(10), who: ['me'], open: false });
  await press('Зберегти поїздку');
  expect(useStore.getState().trips).toHaveLength(1);
  expect(screen).toHavePathname('/photos');
  // Записаної в списку більше немає.
  expect(button('Пришити 1 поїздку')).toBeTruthy();
});

test('дати можна виправити ще до того, як пришити', async () => {
  usePlusStore.setState({ active: true });
  await open({ shots: TWO });
  await search('Пришити 2 поїздки');
  await press(/^Змінити дати: Польща/);
  await press(/^В'їзд раніше/);
  await press('Пришити 2 поїздки');
  expect(useStore.getState().trips[1]).toMatchObject({ country: 'PL', start: iso(13), end: iso(10) });
});

test('неточні дати записаної поїздки виправляє одразу, це безкоштовно', async () => {
  const trip: Trip = { id: 'old', travelerIds: ['me'], country: 'PL', start: iso(11), end: iso(10) };
  await open({ shots: TWO.slice(0, 4), trips: [trip] });
  await search('Пришити 1 поїздку');
  await press(/^Виправити дати: Польща/);
  expect(useStore.getState().trips).toEqual([{ ...trip, start: iso(12) }]);
  expect(useOverlay.getState().toast?.text).toMatch(/Дати поїздки до\s*Польщі виправлено/);
});

test('хто їздив разом, вибирають одним дотиком', async () => {
  usePlusStore.setState({ active: true });
  await open({ shots: TWO, people: [me, kid] });
  await search('Пришити 2 поїздки');
  await press('Ясь', 'checkbox');
  await press('Пришити 2 поїздки');
  expect(useStore.getState().trips.map((t) => t.travelerIds)).toEqual([
    ['me', 'kid'],
    ['me', 'kid'],
  ]);
});

test('без доступу каже, де його відкрити', async () => {
  const settings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  jest.mocked(askPhotos).mockResolvedValue('denied');
  await open();
  await search('Відкрити Параметри');
  await press('Відкрити Параметри');
  expect(settings).toHaveBeenCalled();
  expect(button('Додати вручну')).toBeTruthy();
});

test('коли відкрито лише вибрані знімки, це видно, і можна додати ще', async () => {
  jest.mocked(askPhotos).mockResolvedValue('limited');
  await open({ shots: TWO });
  await search('Пришити 2 поїздки');
  await press('Вибрати ще знімки');
  expect(pickPhotos).toHaveBeenCalled();
});

test('коли нового немає, так і каже й пропонує шукати далі', async () => {
  const trip: Trip = { id: 'old', travelerIds: ['me'], country: 'PL', start: iso(12), end: iso(10) };
  await open({ shots: TWO.slice(0, 4), trips: [trip] });
  await search('Пошукати за 3 роки');
  expect(screen.getByText('Усе вже записано')).toBeTruthy();
});

test('у прикладі знімки вигадані, і це підписано', async () => {
  mockShots = TWO;
  useStore.setState({ ...demoData(now), drafts: {}, onboarded: true, ready: true });
  await renderRouter('./src/app', { initialUrl: '/photos' });
  expect(screen.getByText('Приклад')).toBeTruthy();
  await press('Шукати поїздки');
  expect(askPhotos).not.toHaveBeenCalled();
  await press('Досить, покажи знайдене');
  await screen.findByRole('button', { name: 'Додати вручну' }, { timeout: 4000 });
  expect(screen.getByText('Приклад')).toBeTruthy();
});
