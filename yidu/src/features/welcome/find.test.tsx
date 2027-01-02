import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { emptyData } from '@/domain/changes';
import type { Shot } from '@/domain/stays';
import { askPhotos } from '@/lib/photos';
import { useOverlay } from '@/state/overlay';
import { usePlusStore } from '@/state/plus';
import { useStore } from '@/state/store';
import { choose } from '@/testing/files';

let mockShots: Shot[] = [];
let mockPhotos = true;
jest.mock('expo-notifications', () => require('@/testing/notifications').module);
jest.mock('@/lib/photos', () => ({
  get PHOTOS() {
    return mockPhotos;
  },
  askPhotos: jest.fn(async () => 'all'),
  photoAccess: jest.fn(async () => 'ask'),
  pickPhotos: jest.fn(() => () => {}),
  phoneLibrary: {
    list: async (from: number, to: number) => mockShots.flatMap((s, i) => (s.at >= from && s.at < to ? [{ id: String(i), at: s.at }] : [])),
    locate: async (id: string) => ({ lat: mockShots[Number(id)].lat, lon: mockShots[Number(id)].lon }),
  },
}));

const PLACES = { kyiv: [50.45, 30.52], krakow: [50.06, 19.94], budapest: [47.5, 19.04] } as const;
const shot = (date: string, place: keyof typeof PLACES): Shot => ({
  at: Date.parse(`${date}T12:00:00Z`),
  lat: PLACES[place][0],
  lon: PLACES[place][1],
});
const SHOTS = [
  shot('2026-12-01', 'kyiv'),
  shot('2026-12-03', 'krakow'),
  shot('2026-12-14', 'krakow'),
  shot('2026-12-15', 'kyiv'),
  shot('2026-12-20', 'budapest'),
  shot('2026-12-22', 'kyiv'),
];
/** Той самий шлях файлом, який вивантажує iPhone. */
const fileOf = (shots: Shot[]) =>
  JSON.stringify(
    shots.map(({ at, lat, lon }) => ({
      startTime: new Date(at).toISOString(),
      endTime: new Date(at).toISOString(),
      visit: { topCandidate: { placeLocation: `geo:${lat},${lon}` } },
    })),
  );

const button = (name: RegExp | string) => screen.getByRole('button', { name });
const tap = (name: RegExp | string) => act(async () => void fireEvent.press(button(name)));
const wait = (ms = 3000) => act(() => jest.advanceTimersByTimeAsync(ms));
const draft = () => useStore.getState().drafts.welcome?.value.trips ?? [];
/** До кроку з поїздками. */
const toTrips = async () => {
  await renderRouter('./src/app', { initialUrl: '/welcome' });
  await tap('Порахувати мої дні');
  await wait(1000);
  await tap('Додати поїздки');
};

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
  mockShots = SHOTS;
  mockPhotos = true;
  jest.mocked(askPhotos).mockClear().mockResolvedValue('all');
  usePlusStore.setState({ active: false });
  useOverlay.setState({ toast: null });
  useStore.setState({ ...emptyData(), drafts: {}, onboarded: false, ready: true });
});

describe('поїздки можна не згадувати', () => {
  it('спершу каже, що саме читає, а дозвіл питає лише після дотику', async () => {
    await toTrips();
    expect(screen.getByText(/лише (місце й час|час і місце)/)).toBeOnTheScreen();
    expect(askPhotos).not.toHaveBeenCalled();
    await tap('Знайти у фото');
    expect(askPhotos).toHaveBeenCalledTimes(1);
  });

  it('один дотик, коротка дорога, «Додати всі», і поїздки вже на цьому кроці', async () => {
    await toTrips();
    await tap('Знайти у фото');
    expect(screen.getByRole('progressbar', { name: 'Шукаємо поїздки' })).toBeOnTheScreen();
    await wait();
    expect(screen.getByRole('header', { name: 'Клек знайшов 2 поїздки' })).toBeOnTheScreen();
    // Людина ще не знає застосунку: рахунок днів за оплатою не ховаємо, а кажемо його тими ж словами, що й на кроці.
    expect(screen.queryByText(/Плюс/)).toBeNull();
    expect(screen.getByText('Якщо додати вибране: використано 13 з 90 днів')).toBeOnTheScreen();
    await tap('Додати всі');
    expect(draft()).toMatchObject([
      { country: 'HU', start: '2026-12-20', end: '2026-12-20' },
      { country: 'PL', start: '2026-12-03', end: '2026-12-14' },
    ]);
    expect(screen.getByText(/Додано 2 поїздки/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Використано 13 з 90 днів')).toBeOnTheScreen();
    await tap('Прибрати поїздку до Угорщини');
    expect(draft()).toHaveLength(1);
  });

  it('з файла Google Карт так само', async () => {
    await toTrips();
    await tap('Взяти з Google Карт');
    choose(fileOf(SHOTS));
    await tap('Вибрати файл');
    await wait();
    await tap('Додати всі');
    expect(draft()).toHaveLength(2);
    expect(button('Вибрати вишивку')).toBeOnTheScreen();
  });

  it('знайдене лягає до справжніх поїздок, щойно знайомство скінчилось', async () => {
    await toTrips();
    await tap('Знайти у фото');
    await wait();
    await tap('Додати всі');
    await tap('Вибрати вишивку');
    await tap('Пропустити');
    await wait();
    await tap('Рушаймо!');
    await wait();
    const { onboarded, trips, travelers } = useStore.getState();
    expect(onboarded).toBe(true);
    expect(trips.map((t) => [t.country, t.travelerIds])).toEqual([
      ['HU', [travelers[0].id]],
      ['PL', [travelers[0].id]],
    ]);
  });

  it('зайве досить зняти: усе й так безкоштовне, тож «окремо» не пропонуємо', async () => {
    await toTrips();
    await tap('Знайти у фото');
    await wait();
    expect(screen.queryByRole('button', { name: /^Додати окремо/ })).toBeNull();
    await act(async () => void fireEvent.press(screen.getByRole('checkbox', { name: /^Угорщина/ })));
    await tap('Додати поїздку');
    expect(draft()).toMatchObject([{ country: 'PL' }]);
  });

  it('прибрали все знайдене: знову пропонує пошукати', async () => {
    await toTrips();
    await tap('Знайти у фото');
    await wait();
    await tap('Додати всі');
    await tap('Прибрати поїздку до Угорщини');
    expect(screen.getByText('Ось твої поїздки. Усе правильно?')).toBeOnTheScreen();
    await tap('Прибрати поїздку до Польщі');
    expect(screen.getByText('Можна не згадувати: пошукаю сам')).toBeOnTheScreen();
    expect(screen.queryByText('Бракує якоїсь?')).toBeNull();
    expect(button('Знайти у фото')).toBeOnTheScreen();
  });

  it('вибране вручну не подвоюється', async () => {
    await toTrips();
    await tap(/^3 грудня 2026/);
    await tap(/^14 грудня 2026/);
    await tap('Знайти у фото');
    await wait();
    await tap('Додати поїздку');
    expect(
      draft()
        .map((t) => t.country)
        .sort(),
    ).toEqual(['HU', 'PL']);
  });
});

it('приклад файла показує, як рахунок складається з нуля, і нічого не записує', async () => {
  await toTrips();
  await tap('Взяти з Google Карт');
  await tap('Подивитись на прикладі');
  await wait(8000);
  expect(screen.getByText('Приклад')).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: /^Клек знайшов \d поїзд/ })).toBeOnTheScreen();
  expect(screen.getByText(/^Якщо додати вибране: використано [1-9]\d з 90 днів/)).toBeOnTheScreen();
  expect(screen.queryByText('Хто їздив')).toBeNull();
  await tap('Спробувати зі своїм файлом');
  expect(button('Вибрати файл')).toBeOnTheScreen();
  expect(draft()).toEqual([]);
});

it('хто ставить дати сам, читає підказку біля календаря: верх сторінки тоді вже не видно', async () => {
  await toTrips();
  await tap(/^3 грудня 2026/);
  const said = screen.getAllByText(/Можна не згадувати|Або познач|Тепер день виїзду/);
  expect(said.map((t) => String(t.props.children).replace(/\u00a0/g, ' '))).toEqual([
    'Можна не згадувати: пошукаю сам',
    'Або познач у календарі',
    'Тепер день виїзду',
  ]);
});

describe('коли пошук не допоміг, людина повертається туди, звідки прийшла', () => {
  it('назад із результату', async () => {
    await toTrips();
    await tap('Знайти у фото');
    await wait();
    await tap('Назад');
    expect(button('Поїздок не було')).toBeOnTheScreen();
    expect(draft()).toEqual([]);
  });

  it('доступу до фото немає: календар поруч', async () => {
    jest.mocked(askPhotos).mockResolvedValue('denied');
    await toTrips();
    await tap('Знайти у фото');
    await wait();
    expect(button('Відкрити Параметри')).toBeOnTheScreen();
    await tap('Додати вручну');
    expect(button(/^3 грудня 2026/)).toBeOnTheScreen();
  });

  it('у фото нічого: пропонує Google Карти', async () => {
    mockShots = [];
    await toTrips();
    await tap('Знайти у фото');
    await wait();
    expect(screen.queryByRole('button', { name: 'Пошукати за 3 роки' })).toBeNull();
    await tap('Взяти з Google Карт');
    expect(button('Вибрати файл')).toBeOnTheScreen();
    await tap('Назад');
    expect(button('Поїздок не було')).toBeOnTheScreen();
  });

  it('у Хронології нічого: каже, за який час дивились, і пропонує фото', async () => {
    await toTrips();
    await tap('Взяти з Google Карт');
    choose(fileOf([shot('2026-12-01', 'kyiv'), shot('2026-12-24', 'kyiv')]));
    await tap('Вибрати файл');
    await wait();
    expect(screen.getByText(/^За останні 180 днів у Хронології немає поїздок Європою/)).toBeOnTheScreen();
    await tap('Знайти у фото');
    await wait();
    expect(button('Додати всі')).toBeOnTheScreen();
  });
});

it('там, де бібліотеки фото немає, обіцяє лише те, що працює', async () => {
  mockPhotos = false;
  await toTrips();
  expect(screen.queryByRole('button', { name: 'Знайти у фото' })).toBeNull();
  expect(button('Взяти з Google Карт')).toBeOnTheScreen();
});
