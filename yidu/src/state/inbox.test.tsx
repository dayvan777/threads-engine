import { act } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { AppState, type AppStateStatus } from 'react-native';
import { today } from '@/lib/dates';
import * as papers from '@/lib/papers';
import { demoData } from './demo';
import { useInbox } from './inbox';
import { useStore } from './store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);
jest.mock('@/lib/papers', () => ({
  ...jest.requireActual('@/lib/papers'),
  __esModule: true,
  incoming: jest.fn(),
  dropIncoming: jest.fn(),
}));
const phone = jest.mocked(papers);

/** Те саме посилання, яким розширення «Поділитись» відкриває застосунок. */
const SHARED = 'yidu://expo-sharing';
const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
/** Застосунок повернувся на екран: слухачів кілька, кожен має своє діло. */
const listen = jest.spyOn(AppState, 'addEventListener');
const wake = () => act(async () => listen.mock.calls.forEach(([, listener]) => (listener as (s: AppStateStatus) => void)('active')));
const share = (text: string) => phone.incoming.mockReturnValue([{ text }]);

beforeEach(() => {
  listen.mockClear();
  phone.incoming.mockReset().mockReturnValue([]);
  phone.dropIncoming.mockReset().mockImplementation(() => void phone.incoming.mockReturnValue([]));
  useInbox.setState({ papers: [], open: false });
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
});

it('застосунок був закритий: квиток відкривається поверх вкладок', async () => {
  share('Чернівці - Прага');
  const app = await open(SHARED);
  expect(app.getPathname()).toBe('/ticket');
  await act(async () => router.back());
  expect(app.getPathname()).toBe('/');
});

it('застосунок уже відкрито: квиток лягає поверх того, що було', async () => {
  const app = await open('/plan');
  share('Чернівці - Прага');
  await wake();
  await wake();
  expect(app.getPathname()).toBe('/ticket');
  await act(async () => router.back());
  expect(app.getPathname()).toBe('/plan');
});

it('другий квиток, поки перший ще на екрані, не робить другого екрана', async () => {
  share('Чернівці - Прага');
  const app = await open('/plan');
  share('Прага - Чернівці');
  await wake();
  expect(app.getPathname()).toBe('/ticket');
  await act(async () => router.back());
  expect(app.getPathname()).toBe('/plan');
});

it('відкрита шторка закривається: на неї звичайний екран не лягає', async () => {
  const app = await open('/trip?id=d9');
  share('Чернівці - Прага');
  await wake();
  expect(app.getPathname()).toBe('/ticket');
  await act(async () => router.back());
  expect(app.getPathname()).toBe('/');
});

it('до знайомства файл чекає, а щойно воно скінчилось, відкривається', async () => {
  useStore.setState({ onboarded: false });
  share('Чернівці - Прага');
  const app = await open(SHARED);
  expect(app.getPathname()).toBe('/welcome');
  expect(useInbox.getState().papers).toEqual([]);
  await act(async () => useStore.setState({ onboarded: true }));
  expect(app.getPathname()).toBe('/ticket');
});

it('нічим не ділились: нічого не відкривається', async () => {
  const app = await open('/plan');
  await wake();
  expect(app.getPathname()).toBe('/plan');
});
