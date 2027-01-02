import { act, fireEvent, screen } from '@testing-library/react-native';
import { File } from 'expo-file-system';
import { renderRouter } from 'expo-router/testing-library';
import { emptyData } from '@/domain/changes';
import type { Traveler, Trip } from '@/domain/travel';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useOverlay } from '@/state/overlay';
import { usePlusStore } from '@/state/plus';
import { useStore } from '@/state/store';
import { choose } from '@/testing/files';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const me: Traveler = { id: 'me', name: 'Марта', child: false, status: { kind: 'visaFree' }, passport: {} };
const PLACES = { kyiv: 'geo:50.45,30.52', krakow: 'geo:50.06,19.94', budapest: 'geo:47.5,19.04', rome: 'geo:41.9,12.5' };
/** Запис із файла, який вивантажує iPhone: був там від першого дня до останнього. */
const stay = (place: keyof typeof PLACES, from: string, to = from) => ({
  startTime: `${from}T09:00:00.000+01:00`,
  endTime: `${to}T18:00:00.000+01:00`,
  visit: { topCandidate: { placeLocation: PLACES[place] } },
});
const HISTORY = JSON.stringify([
  stay('rome', '2025-05-02', '2025-05-09'),
  stay('kyiv', '2025-05-11'),
  stay('kyiv', '2026-12-01'),
  stay('krakow', '2026-12-03', '2026-12-14'),
  stay('kyiv', '2026-12-16'),
  stay('budapest', '2026-12-20', '2026-12-21'),
  stay('kyiv', '2026-12-24'),
]);

const open = async ({ trips = [], sample = false }: { trips?: Trip[]; sample?: boolean } = {}) => {
  const data = emptyData();
  const own = { ...data, settings: { ...data.settings }, travelers: [me], activeId: 'me', trips };
  useStore.setState({ ...(sample ? demoData(today()) : own), drafts: {}, onboarded: true, ready: true });
  return renderRouter('./src/app', { initialUrl: '/timeline' });
};
type Role = 'button' | 'checkbox' | 'radio';
const named = (name: string | RegExp, role: Role = 'button') => screen.getByRole(role, { name });
const tap = (name: string | RegExp, role?: Role) => act(async () => void fireEvent.press(named(name, role)));
/** Файл читається, нашивки падають, і лише тоді видно результат. */
const wait = (ms = 2000) => act(() => jest.advanceTimersByTimeAsync(ms));
const read = async (content: string | null, button = 'Вибрати файл') => {
  const picked = choose(content);
  await tap(button);
  await wait();
  return picked;
};

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
  usePlusStore.setState({ active: false });
  useOverlay.setState({ toast: null });
});

describe('перш ніж людина витратить час', () => {
  it('каже, що Хронологія може бути порожня, як це перевірити і куди йти тоді', async () => {
    await open();
    expect(screen.getByText(/Хронологія, а її треба вмикати окремо/)).toBeOnTheScreen();
    expect(screen.getByText(/«Ваша Хронологія»/)).toBeOnTheScreen();
    await tap('Знайти у фото');
    expect(screen).toHavePathname('/photos');
  });

  it('пояснює, як дістати файл: для iPhone одне, для Android інше', async () => {
    await open();
    expect(screen.getByLabelText(/^Крок 1\. .*Google Карти/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/location-history\.json/)).toBeOnTheScreen();
    await tap('Android', 'radio');
    expect(screen.queryByLabelText(/location-history\.json/)).toBeNull();
    expect(screen.getByLabelText(/Timeline\.json/)).toBeOnTheScreen();
  });

  it('каже, що файл нікуди не йде й не зберігається', async () => {
    await open();
    expect(screen.getByText(/Файл нікуди не йде/)).toBeOnTheScreen();
  });
});

describe('поїздки з файла', () => {
  it('складає їх сама, а файла в телефоні не лишає', async () => {
    await open();
    const { copy } = await read(HISTORY);
    expect(screen.getByRole('header', { name: 'Клек знайшов 3 поїздки' })).toBeOnTheScreen();
    expect(named(/^Польща, 3–14 грудня/, 'checkbox')).toBeChecked();
    expect(copy.exists).toBe(false);
  });

  it('можна глянути лише на ті, що рахуються зараз: файл удруге не читаємо', async () => {
    await open();
    await read(HISTORY);
    expect(named(/^Італія/, 'checkbox')).toBeOnTheScreen();
    await tap('180 днів', 'radio');
    expect(screen.queryByRole('checkbox', { name: /^Італія/ })).toBeNull();
    expect(named('Пришити 2 поїздки')).toBeOnTheScreen();
    await tap('3 роки', 'radio');
    expect(named('Пришити 3 поїздки')).toBeOnTheScreen();
    expect(File.pickFileAsync).toHaveBeenCalledTimes(1);
  });

  it('усі одним рухом додає «Плюс», і його екран знає, звідки прийшли', async () => {
    const app = await open();
    await read(HISTORY);
    await tap('Пришити 3 поїздки');
    expect(app.getPathnameWithParams()).toBe('/plus?from=timeline');
    expect(useStore.getState().trips).toEqual([]);
  });

  it('з «Плюсом» усі записано, а «Скасувати» повертає як було', async () => {
    usePlusStore.setState({ active: true });
    await open();
    await read(HISTORY);
    await tap('Пришити 3 поїздки');
    expect(useStore.getState().trips).toMatchObject([
      { country: 'HU', start: '2026-12-20', end: '2026-12-21', travelerIds: ['me'] },
      { country: 'PL', start: '2026-12-03', end: '2026-12-14', travelerIds: ['me'] },
      { country: 'IT', start: '2025-05-02', end: '2025-05-09', travelerIds: ['me'] },
    ]);
    expect(screen).toHavePathname('/passport');
    await act(async () => useOverlay.getState().toast?.act?.run());
    expect(useStore.getState().trips).toEqual([]);
  });

  it('по одній безкоштовно: форма вже заповнена, а решта чекає', async () => {
    const app = await open();
    await read(HISTORY);
    await tap(/^Додати окремо: Польща/);
    expect(app.getPathnameWithParams()).toBe('/trip?from=timeline');
    expect(screen.queryByText(/минулого разу/)).toBeNull();
    await tap('Зберегти поїздку');
    expect(useStore.getState().trips).toMatchObject([{ country: 'PL', start: '2026-12-03', end: '2026-12-14' }]);
    expect(screen).toHavePathname('/timeline');
    expect(named('Пришити 2 поїздки')).toBeOnTheScreen();
  });

  it('знайшлась лише одна: головна кнопка додає її теж безкоштовно', async () => {
    await open();
    await read(JSON.stringify([stay('kyiv', '2026-12-01'), stay('krakow', '2026-12-03', '2026-12-14'), stay('kyiv', '2026-12-25')]));
    expect(screen.queryByText(/Їду Плюс/)).toBeNull();
    await tap('Пришити 1 поїздку');
    expect(useStore.getState().trips).toMatchObject([{ country: 'PL', start: '2026-12-03', end: '2026-12-14' }]);
    expect(screen).toHavePathname('/passport');
  });

  it('файл закінчується давно: так і кажемо, бо новіших поїздок у ньому немає', async () => {
    await open();
    await read(JSON.stringify([stay('kyiv', '2026-10-30'), stay('krakow', '2026-11-02', '2026-11-05'), stay('kyiv', '2026-11-10')]));
    expect(screen.getByText(/закінчується 10 листопада/)).toBeOnTheScreen();
  });

  it('файл почався недавно: давніші поїздки людина додасть сама', async () => {
    await open();
    await read(JSON.stringify([stay('kyiv', '2026-12-01'), stay('krakow', '2026-12-03', '2026-12-14'), stay('kyiv', '2026-12-25')]));
    expect(screen.getByText(/починається 1 грудня/)).toBeOnTheScreen();
  });
});

describe('коли поїздок немає', () => {
  it('Хронологія порожня: пояснює чому й веде іншим шляхом', async () => {
    await open();
    await read('{"semanticSegments":[],"rawSignals":[]}');
    expect(screen.getByText('Хронологія порожня')).toBeOnTheScreen();
    expect(named('Додати вручну')).toBeOnTheScreen();
    await tap('Знайти у фото');
    expect(screen).toHavePathname('/photos');
  });

  it('усе вже записано', async () => {
    const trip: Trip = { id: 'old', travelerIds: ['me'], country: 'PL', start: '2026-12-03', end: '2026-12-14' };
    await open({ trips: [trip] });
    await read(JSON.stringify([stay('kyiv', '2026-12-01'), stay('krakow', '2026-12-03', '2026-12-14'), stay('kyiv', '2026-12-16')]));
    expect(screen.getByText('Усе вже записано')).toBeOnTheScreen();
  });

  it('за кордон не виїжджали', async () => {
    await open();
    await read(JSON.stringify([stay('kyiv', '2026-12-01', '2026-12-20')]));
    expect(screen.getByText('Поїздок не видно')).toBeOnTheScreen();
    expect(screen.getByText(/^За останні три роки у Хронології немає поїздок Європою/)).toBeOnTheScreen();
  });
});

describe('коли з файлом щось не так', () => {
  it.each([
    ['чужий файл', '{"name":"рецепт"}', 'Це інший файл'],
    ['архів', 'PK\u0003\u0004archive', 'Це архів'],
    ['файл не дозавантажився', HISTORY.slice(0, 300), 'Файл обривається'],
  ])('%s: каже, у чому річ, і дає вибрати ще раз', async (_, content, title) => {
    await open();
    const { copy } = await read(content);
    expect(screen.getByText(title)).toBeOnTheScreen();
    expect(copy.exists).toBe(false);
    await read(HISTORY, 'Вибрати інший файл');
    expect(named('Пришити 3 поїздки')).toBeOnTheScreen();
  });

  it('телефон файла не віддав', async () => {
    await open();
    jest.spyOn(File.prototype, 'open').mockImplementationOnce(() => {
      throw new Error('busy');
    });
    const { copy } = await read(HISTORY);
    expect(screen.getByText('Файл не відкрився')).toBeOnTheScreen();
    expect(copy.exists).toBe(false);
  });

  it('людина передумала вибирати: нічого не змінилось', async () => {
    await open();
    await read(null);
    expect(named('Вибрати файл')).toBeOnTheScreen();
  });

  it('читання можна скасувати', async () => {
    await open();
    const { copy } = choose(HISTORY);
    await tap('Вибрати файл');
    expect(screen.getByRole('progressbar', { name: 'Шукаємо поїздки' })).toBeOnTheScreen();
    await tap('Скасувати');
    await wait();
    expect(named('Вибрати файл')).toBeOnTheScreen();
    expect(copy.exists).toBe(false);
  });

  it('з екрана пішли, поки вікно вибору ще відкрите: файла в телефоні не лишається', async () => {
    let close = () => {};
    const { copy } = choose(HISTORY, new Promise((done) => (close = done)));
    await open();
    await tap('Вибрати файл');
    await screen.unmount();
    await act(async () => close());
    expect(copy.exists).toBe(false);
  });
});

describe('приклад', () => {
  it('показує все на вигаданих поїздках і нічого не записує', async () => {
    await open();
    await tap('Подивитись на прикладі');
    expect(screen.getByRole('progressbar', { name: 'Шукаємо поїздки' })).toBeOnTheScreen();
    await wait(8000);
    expect(screen.getByText('Приклад')).toBeOnTheScreen();
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(3);
    expect(screen.queryByRole('button', { name: /^Пришити/ })).toBeNull();
    // Побачили, навіщо це, і повертаємось туди, де сказано, як дістати свій файл.
    await tap('Спробувати зі своїм файлом');
    expect(named('Вибрати файл')).toBeOnTheScreen();
    expect(useStore.getState().trips).toEqual([]);
  });

  it('у застосунку з прикладом знахідки лягають до його поїздок', async () => {
    usePlusStore.setState({ active: true });
    await open({ sample: true });
    const { trips } = useStore.getState();
    await tap('Подивитись на прикладі');
    await wait(8000);
    await tap(/^Пришити \d+ поїзд/);
    expect(useStore.getState().trips.length).toBeGreaterThan(trips.length);
  });
});
