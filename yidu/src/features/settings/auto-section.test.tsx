import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Linking } from 'react-native';
import { emptyData } from '@/domain/changes';
import type { Traveler } from '@/domain/travel';
import { askAlways, askUse, type Leave } from '@/lib/fences';
import { retryZones, useAuto } from '@/state/auto';
import { usePlusStore } from '@/state/plus';
import { useAccess } from '@/state/reminders';
import { useStore } from '@/state/store';
import { AutoSection } from './auto-section';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);
const mockLeave = { now: 'ask' as Leave };
jest.mock('@/lib/fences', () => ({
  FENCES: true,
  getLeave: async () => mockLeave.now,
  askUse: jest.fn(async () => (mockLeave.now = 'use')),
  askAlways: jest.fn(async () => (mockLeave.now = 'always')),
}));

jest.mock('@/state/auto', () => ({ ...jest.requireActual('@/state/auto'), retryZones: jest.fn() }));

const person = (id: string, name: string): Traveler => ({ id, name, child: false, status: { kind: 'visaFree' }, passport: {} });
const open = async ({ on = false, plus = true, leave = 'ask' as Leave, sample = false, names = ['Марта'] } = {}) => {
  mockLeave.now = leave;
  const data = emptyData();
  useStore.setState({
    ...data,
    travelers: names.map((name, i) => person(`p${i}`, name)),
    activeId: 'p0',
    settings: { ...data.settings, autoCross: on, sample },
    ready: true,
  });
  usePlusStore.setState({ active: plus });
  useAuto.setState({ leave: null, refused: false, zones: [], failed: false });
  useAccess.setState({ access: 'ask' });
  const app = await renderRouter({ index: AutoSection, plus: () => null, photos: () => null });
  await act(async () => {});
  return app;
};
const press = (name: string | RegExp, role: 'button' | 'switch' | 'radio' = 'button') =>
  act(async () => void fireEvent.press(screen.getByRole(role, { name })));
const toggle = () => press('Помічати кордон', 'switch');

beforeEach(() => jest.clearAllMocks());

test('перемикач сам нічого не питає: спершу слова, навіщо це, потім кнопка', async () => {
  await open();
  await toggle();
  expect(useStore.getState().settings.autoCross).toBe(true);
  expect(askUse).not.toHaveBeenCalled();
  expect(screen.getByText(/Маршрут не записую/)).toBeTruthy();
});

const settings = () => useStore.getState().settings;

test('питати чи записувати, вирішує людина; доки не вибрала, питаємо', async () => {
  await open();
  expect(screen.queryByRole('radio', { name: 'Питати мене' })).toBeNull();
  await toggle();
  expect(screen.getByRole('radio', { name: 'Питати мене' })).toBeChecked();
  expect(screen.getByText(/запишеш ти/)).toBeTruthy();
  await press('Записувати самостійно', 'radio');
  expect(settings().autoWrite).toBe(true);
  expect(screen.getByText(/лише коли сумнівів немає/)).toBeTruthy();
  await press('Питати мене', 'radio');
  expect(settings().autoWrite).toBe(false);
});

test('людей кілька: телефон належить комусь одному, і це видно', async () => {
  await open({ names: ['Марта', 'Левко'] });
  await toggle();
  // Чиї дні були на екрані, того й телефон, доки не сказано інакше. Далі дивитись можна на будь-чиї.
  expect(settings().phoneOf).toBe('p0');
  expect(screen.getByRole('radio', { name: 'Марта' })).toBeChecked();
  await press('Левко', 'radio');
  expect(settings().phoneOf).toBe('p1');
});

test('людина одна: чий телефон, не питає', async () => {
  await open({ on: true });
  expect(screen.queryByText('Чий це телефон?')).toBeNull();
});

test('дозволи йдуть по одному, до «Пильную»', async () => {
  await open({ on: true });
  await press('Дозволити місце');
  expect(askUse).toHaveBeenCalledTimes(1);
  expect(askAlways).not.toHaveBeenCalled();
  // Навіщо «Завжди» і що буде із зарядом, сказано ще до кнопки.
  expect(screen.getByText(/Тепер «Завжди».*телефон у\s*кишені/)).toBeTruthy();
  expect(screen.getByText(/GPS не працює весь час/)).toBeTruthy();
  await press('Дозволити завжди');
  expect(askAlways).toHaveBeenCalledTimes(1);
  await press('Дозволити сповіщення');
  await act(async () => useAuto.setState({ zones: ['krakivets-korczowa'] }));
  expect(screen.getByText(/Пильную кордон.*спитаю про\s*штамп/)).toBeTruthy();
  expect(screen.getByText(/Маршрут не\s*записую/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: /^Дозволити/ })).toBeNull();
  await press('Записувати самостійно', 'radio');
  expect(screen.getByText(/Пильную кордон.*запишу поїздку/)).toBeTruthy();
});

test('сповіщень не дали: чесно каже, коли людина дізнається', async () => {
  await open({ on: true, leave: 'always' });
  await act(async () => useAccess.setState({ access: 'denied' }));
  expect(screen.getByText(/спитаю, лише коли відкриєш Їду/)).toBeTruthy();
  await press('Записувати самостійно', 'radio');
  expect(screen.getByText(/побачиш, лише коли відкриєш Їду/)).toBeTruthy();
});

test('відмова нічого не ламає: лишається дорога в Параметри', async () => {
  const settings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  await open({ on: true, leave: 'denied' });
  await press('Відкрити Параметри');
  expect(settings).toHaveBeenCalled();
});

test('«завжди» не дали: каже, що саме змінити, і не питає вдруге', async () => {
  jest.mocked(askAlways).mockResolvedValueOnce('use');
  await open({ on: true, leave: 'use' });
  await press('Дозволити завжди');
  expect(screen.queryByRole('button', { name: 'Дозволити завжди' })).toBeNull();
  expect(screen.getByText(/вибери «Завжди»/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Відкрити Параметри' })).toBeTruthy();
});

test('місце лише приблизне: каже, чому цього замало', async () => {
  await open({ on: true, leave: 'rough' });
  expect(screen.getByText(/приблизне місце/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Відкрити Параметри' })).toBeTruthy();
});

test('позначки не стали: каже про це й пробує ще раз', async () => {
  await open({ on: true, leave: 'always' });
  await act(async () => (useAccess.setState({ access: 'granted' }), useAuto.setState({ failed: true })));
  await press('Спробувати ще раз');
  expect(retryZones).toHaveBeenCalled();
});

test('у прикладі дозволів не просить і каже чому', async () => {
  await open({ on: true, sample: true });
  expect(screen.getByText(/Зараз тут приклад/)).toBeTruthy();
  expect(screen.queryByRole('radio', { name: 'Питати мене' })).toBeNull();
  expect(screen.queryByRole('button', { name: /^Дозволити/ })).toBeNull();
});

test('без «Плюса» перемикач веде до нього і сам не вмикається', async () => {
  const app = await open({ plus: false });
  await toggle();
  expect(useStore.getState().settings.autoCross).toBe(false);
  expect(app.getPathnameWithParams()).toBe('/plus?from=auto');
});

test('«Плюс» закінчився: перемикач чесно вимкнений, а вибір людини лишається', async () => {
  await open({ on: true, plus: false });
  expect(screen.getByRole('switch', { name: 'Помічати кордон', checked: false })).toBeTruthy();
  expect(useStore.getState().settings.autoCross).toBe(true);
  expect(screen.queryByRole('button', { name: 'Дозволити місце' })).toBeNull();
});

test('поїздки з фото поруч, і до них веде один дотик', async () => {
  const app = await open({ plus: false });
  await press(/^Знайти поїздки у\s*фото/);
  expect(app.getPathname()).toBe('/photos');
});
