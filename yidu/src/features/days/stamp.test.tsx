import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { Trip } from '@/domain/travel';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useOverlay } from '@/state/overlay';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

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
