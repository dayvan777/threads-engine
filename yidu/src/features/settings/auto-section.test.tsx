import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Linking } from 'react-native';
import { emptyData } from '@/domain/changes';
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

const open = async ({ on = false, plus = true, leave = 'ask' as Leave, sample = false } = {}) => {
  mockLeave.now = leave;
  const data = emptyData();
  useStore.setState({ ...data, settings: { ...data.settings, autoCross: on, sample }, ready: true });
  usePlusStore.setState({ active: plus });
  useAuto.setState({ leave: null, refused: false, zones: [], failed: false });
  useAccess.setState({ access: 'ask' });
  const app = await renderRouter({ index: AutoSection, plus: () => null, photos: () => null });
  await act(async () => {});
  return app;
};
const press = (name: string | RegExp, role: 'button' | 'switch' = 'button') =>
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

test('дозволи йдуть по одному, до «Стежу»', async () => {
  await open({ on: true });
  await press('Дозволити місце');
  expect(askUse).toHaveBeenCalledTimes(1);
  expect(askAlways).not.toHaveBeenCalled();
  await press('Дозволити завжди');
  expect(askAlways).toHaveBeenCalledTimes(1);
  await press('Дозволити сповіщення');
  await act(async () => useAuto.setState({ zones: Array.from({ length: 20 }, (_, i) => String(i)) }));
  expect(screen.getByText(/Стежу за 20\s*пунктами/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: /^Дозволити/ })).toBeNull();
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
