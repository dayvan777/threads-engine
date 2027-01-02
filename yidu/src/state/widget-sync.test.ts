import { act, renderHook } from '@testing-library/react-native';
import { styleOf } from '@/data/embroidery';
import { FAMILY } from '@/domain/widget-empty';
import { today } from '@/lib/dates';
import { offerPeople, showDays } from '@/widgets';
import { demoData } from './demo';
import { usePlusStore } from './plus';
import { useStore } from './store';
import { useWidgetSync } from './widgets';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);
/** Віджет живе в iOS. Тут підробка на межі з нею: що саме йому передали. */
jest.mock('@/widgets', () => ({
  WIDGETS: true,
  showDays: jest.fn(),
  offerPeople: jest.fn(),
  runningQueues: () => 0,
  startQueueTimer: jest.fn(),
  updateQueueTimer: jest.fn(),
  endQueueTimer: jest.fn(),
}));

const shown = jest.mocked(showDays);
const offered = jest.mocked(offerPeople);
const settle = () => act(async () => jest.advanceTimersByTime(500));
const last = () => shown.mock.lastCall!;
const demo = () => demoData(today());

beforeEach(async () => {
  jest.useFakeTimers();
  shown.mockClear();
  offered.mockClear();
  usePlusStore.setState({ active: false });
  useStore.setState({ ...demo(), settings: { ...demo().settings, sample: false }, onboarded: true, ready: true });
});
afterEach(() => jest.useRealTimers());

test('віджет знає відповідь на два місяці наперед, чи є «Плюс» і яка вишивка', async () => {
  await renderHook(() => useWidgetSync());
  await settle();
  const [entries, looks] = last();
  expect(entries).toHaveLength(61);
  expect(entries[0].props.people.map((f) => f.name)).toEqual(demo().travelers.map((t) => t.name));
  expect(looks).toEqual({ plus: false, style: styleOf(demo().settings.embroidery) });
});

test('купівля «Плюса» і нова вишивка одразу доходять до віджета', async () => {
  await renderHook(() => useWidgetSync());
  await settle();
  await act(async () => usePlusStore.setState({ active: true }));
  await settle();
  expect(last()[1].plus).toBe(true);
  await act(async () => useStore.getState().set({ embroidery: 'kosmach' }));
  await settle();
  expect(last()[1].style.id).toBe('kosmach');
});

test('кілька змін поспіль це одне оновлення: iOS рахує кожне', async () => {
  await renderHook(() => useWidgetSync());
  await settle();
  shown.mockClear();
  await act(async () => {
    useStore.getState().set({ embroidery: 'sokal' });
    useStore.getState().set({ embroidery: 'poltava' });
    usePlusStore.setState({ active: true });
  });
  await settle();
  expect(shown).toHaveBeenCalledTimes(1);
});

test('«Чиї дні» знає всіх із родини, а в прикладі вибирати ні з кого', async () => {
  await renderHook(() => useWidgetSync());
  await settle();
  const names = demo().travelers.map((t) => t.name);
  expect(offered.mock.lastCall![0].map((o) => o.value)).toEqual(['Як у застосунку', FAMILY, ...names]);
  await act(async () => useStore.setState({ travelers: demo().travelers.slice(0, 1) }));
  await settle();
  expect(offered.mock.lastCall![0].map((o) => o.value)).toEqual(['Мої дні']);
  await act(async () => useStore.setState(demo()));
  await settle();
  expect(useStore.getState().settings.sample).toBe(true);
  expect(offered.mock.lastCall![0].map((o) => o.value)).toEqual(['Мої дні']);
});
