import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { Trip } from '@/domain/travel';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useOverlay } from '@/state/overlay';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);
const mockReview = jest.fn(async () => {});
jest.mock('expo-store-review', () => ({ isAvailableAsync: async () => true, requestReview: () => mockReview() }));

const TODAY = '2026-12-25';
const there = (id: string, travelerIds: string[], start: string): Trip => ({ id, travelerIds, country: 'PL', start, end: null });

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
});

const open = (kind: 'in' | 'out') => renderRouter('./src/app', { initialUrl: `/stamp?kind=${kind}` });
const day = (name: string) => screen.queryByRole('radio', { name });
const ends = () => useStore.getState().trips.map((t) => t.end);

describe('виїзд', () => {
  it("не буває раніше за в'їзд: якщо в'їхали сьогодні, «Вчора» немає", async () => {
    useStore.setState({ trips: [there('x', ['olena'], TODAY)] });
    await open('out');
    expect(day('Вчора')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Відмітити виїзд' }));
    expect(ends()).toEqual([TODAY]);
  });

  it("вибрали ще й того, хто в'їхав пізніше: день пересувається до його в'їзду", async () => {
    useStore.setState({ trips: [there('x', ['olena'], '2026-12-20'), there('y', ['andrii'], TODAY)] });
    await open('out');
    await fireEvent.press(day('Вчора')!);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Андрій' }));
    expect(day('Вчора')).toBeNull();
    expect(day('Сьогодні')).toBeChecked();
    await fireEvent.press(screen.getByRole('button', { name: 'Відмітити виїзд' }));
    expect(ends()).toEqual([TODAY, TODAY]);
  });
});

describe('відгук у магазині', () => {
  const leave = async (sample: boolean) => {
    mockReview.mockClear();
    useStore.setState((s) => ({
      settings: { ...s.settings, sample, reviewAsked: null },
      trips: [...s.trips.filter((t) => t.end !== null), there('x', ['olena'], '2026-12-20')],
    }));
    await open('out');
    await fireEvent.press(screen.getByRole('button', { name: 'Відмітити виїзд' }));
    expect(mockReview).not.toHaveBeenCalled();
    await act(async () => void (await jest.advanceTimersByTimeAsync(4000)));
  };

  it('система питає про нього, коли нашивка вже лягла на місце', async () => {
    await leave(false);
    expect(mockReview).toHaveBeenCalledTimes(1);
    expect(useStore.getState().settings.reviewAsked).toBe(TODAY);
  });

  it('у прикладі не питає', async () => {
    await leave(true);
    expect(mockReview).not.toHaveBeenCalled();
    expect(useStore.getState().settings.reviewAsked).toBeNull();
  });
});

it('виїжджає інша людина: штамп її поїздки, а не чужої', async () => {
  useStore.setState({ trips: [{ ...there('y', ['andrii'], '2026-12-20'), country: 'RO' }] });
  await open('out');
  await fireEvent.press(screen.getByRole('button', { name: 'Відмітити виїзд' }));
  expect(useOverlay.getState().stamp).toMatchObject({ country: 'RO', end: today() });
  expect(ends()).toEqual([TODAY]);
});

it("в'їзд далі не може бути раніше за в'їзд туди, де людина зараз", async () => {
  useStore.setState({ trips: [there('x', ['olena'], TODAY)] });
  await open('in');
  expect(day('Вчора')).toBeNull();
});

describe('відповідь до штампа', () => {
  it('число в шапці вже враховує майбутній штамп', async () => {
    await open('in');
    expect(screen.getByLabelText(/^Можна лишатись ще 74 дні, до 9 березня/)).toBeOnTheScreen();
  });

  it('де дні не рахуються, шапка каже саме це', async () => {
    const { travelers } = useStore.getState();
    useStore.setState({
      travelers: travelers.map((t) => (t.id === 'olena' ? { ...t, status: { kind: 'protection' as const, country: 'PL' as const } } : t)),
    });
    await open('in');
    expect(screen.getByLabelText(/^У Польщі дні не рахуються/)).toBeOnTheScreen();
  });

  it('кілька людей: число кожного стоїть окремо', async () => {
    await open('in');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Андрій' }));
    expect(screen.getByText('74 дні, до 9 березня')).toBeOnTheScreen();
    expect(screen.getByText(/^7 днів, до/)).toBeOnTheScreen();
  });
});

describe('штамп, про який спитав телефон', () => {
  const ask = (query: string) => renderRouter('./src/app', { initialUrl: `/stamp?${query}` });
  const stamp = () => fireEvent.press(screen.getByRole('button', { name: 'Поставити штамп' }));
  const last = () => useStore.getState().trips.at(-1);

  it('пункту немає: країну й день уже вибрано', async () => {
    await ask('kind=in&country=MD&on=2026-12-24');
    expect(day('Вчора')).toBeChecked();
    await stamp();
    expect(last()).toMatchObject({ country: 'MD', start: '2026-12-24', end: null, travelerIds: ['olena'] });
  });

  it('є пункт: країна від нього, а давніший день видно одразу', async () => {
    await ask('kind=in&crossing=krakivets-korczowa&on=2026-12-21');
    expect(day('21 грудня')).toBeChecked();
    await stamp();
    expect(last()).toMatchObject({ country: 'PL', start: '2026-12-21', crossingId: 'krakivets-korczowa' });
  });

  it('зіпсоване посилання нічого не ламає: сьогодні й звична країна', async () => {
    await ask('kind=in&country=XX&on=2026-13-45');
    expect(day('Сьогодні')).toBeChecked();
    await stamp();
    expect(last()).toMatchObject({ country: 'PL', start: TODAY });
  });

  it('ідеться про того, чий телефон, хоч зараз дивляться на дні іншого', async () => {
    useStore.setState({ activeId: 'andrii', trips: [] });
    useStore.getState().set({ phoneOf: 'olena' });
    await ask('kind=in&country=RO&on=2026-12-25');
    await stamp();
    expect(last()).toMatchObject({ country: 'RO', travelerIds: ['olena'] });
  });
});
