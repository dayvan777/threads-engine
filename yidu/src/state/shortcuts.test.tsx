import { act } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { today } from '@/lib/dates';
import { demoData } from './demo';
import { useStore } from './store';

/** Меню на іконці тримає iOS. Тут маленька підробка на межі з нею. */
const mockMenu = {
  items: [] as { id: string; title: string }[],
  launched: undefined as { id: string } | undefined,
  listeners: new Set<(action: { id: string }) => void>(),
};
jest.mock('expo-quick-actions', () => ({
  get initial() {
    return mockMenu.launched;
  },
  setItems: async (items: typeof mockMenu.items) => void (mockMenu.items = items),
  addListener: (listener: (action: { id: string }) => void) => {
    mockMenu.listeners.add(listener);
    return { remove: () => void mockMenu.listeners.delete(listener) };
  },
}));
jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const open = async (initialUrl = '/') => {
  const app = await renderRouter('./src/app', { initialUrl });
  await act(async () => {});
  return app;
};
const tap = (id: string) => act(async () => mockMenu.listeners.forEach((run) => run({ id })));

beforeEach(() => {
  mockMenu.listeners.clear();
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
});

// Перший у файлі: застосунок запускають один раз.
test('застосунок запустили дією: він відкриває її, але лише раз', async () => {
  mockMenu.launched = { id: 'stamp' };
  const app = await open();
  expect(app.getPathname()).toBe('/stamp');
  expect(router.canGoBack()).toBe(true);
  await app.unmount();
  expect((await open()).getPathname()).toBe('/');
});

test('меню на іконці зʼявляється саме і міняється разом із чергою', async () => {
  const app = await open();
  expect(mockMenu.items.map((i) => i.id)).toEqual(['plan', 'line', 'stamp', 'share']);
  await act(async () =>
    useStore.setState({ queue: { crossingId: 'krakivets-korczowa', mode: 'bus', direction: 'out', startedAt: Date.now() } }),
  );
  expect(mockMenu.items[1].title).toBe('Мій таймер черги');
  await tap('line');
  expect(app.getPathname()).toBe('/queue');
});

test.each([
  ['plan', '/plan'],
  ['line', '/border'],
  ['share', '/share?what=days'],
])('дія «%s» відкриває %s', async (id, path) => {
  const app = await open();
  await tap(id);
  expect(app.getPathnameWithParams()).toBe(path);
});

test('поверх відкритої шторки: шторка закривається, вкладка міняється, і назад вертатись нема куди', async () => {
  const app = await open();
  await act(async () => router.push('/trip'));
  await tap('plan');
  expect(app.getPathname()).toBe('/plan');
  expect(router.canDismiss()).toBe(false);
});

test('поки знайомство не пройдено, меню порожнє, а стара дія нічого не ламає', async () => {
  useStore.getState().reset();
  const app = await open();
  expect(mockMenu.items).toEqual([]);
  await tap('stamp');
  expect(app.getPathname()).toBe('/welcome');
});

test('незнайома дія зі старої версії застосунку нічого не робить', async () => {
  const app = await open();
  await tap('щось');
  expect(app.getPathname()).toBe('/');
});
