import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { Trip } from '@/domain/travel';
import { toDay, toISO, today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useAccess } from '@/state/reminders';
import { useStore } from '@/state/store';
import { center, resetCenter } from '@/testing/notifications';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const D = toDay('2026-12-25');
/** Олена в Польщі, разом із сьогоднішнім використано 81 день. */
const there: Trip = { id: 'pl', travelerIds: ['olena'], country: 'PL', start: toISO(D - 80), end: null, transport: 'bus' };

const start = (trip: Trip, settings = {}) => {
  const data = demoData(today());
  useStore.setState({
    ...data,
    trips: [trip],
    settings: { ...data.settings, sample: false, remindersAsked: true, ...settings },
    drafts: {},
    onboarded: true,
    ready: true,
  });
};

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
  resetCenter();
  useAccess.setState({ access: null });
});

const open = (url = '/') => renderRouter('./src/app', { initialUrl: url });
const press = (name: string | RegExp) => act(async () => void fireEvent.press(screen.getByRole('button', { name })));

describe('час додому', () => {
  it('автобусом: останній день, рейс, черги і дата виїзду', async () => {
    start(there);
    const app = await open();
    expect(screen.getByText('Час додому')).toBeOnTheScreen();
    expect(screen.getByText('Ще 9 днів. Останній: неділя, 3 січня. Візьми запас на чергу.')).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: /^Знайти рейс додому/ })).toBeOnTheScreen();
    await press(/^Черги в Україну/);
    expect(app.getPathname()).toBe('/border');
    expect(useStore.getState().settings.direction).toBe('in');
  });

  it('на авто: замість рейсу Зелена картка, і чесно, якщо її не вистачить', async () => {
    start({ ...there, transport: 'car' }, { greenCard: '2026-12-30' });
    const app = await open();
    expect(screen.queryByRole('link', { name: /рейс/ })).toBeNull();
    await press(/^Перевірити Зелену картку, Діє лише до 30 грудня/);
    expect(app.getPathname()).toBe('/green-card');
  });

  it('дату виїзду записано: картки немає', async () => {
    start({ ...there, end: '2026-12-29' });
    await open();
    expect(screen.queryByText('Час додому')).toBeNull();
  });
});

describe('строк Зеленої картки', () => {
  const field = () => screen.getByLabelText('До якого числа діє Зелена картка');

  it('питає дозвіл на сповіщення саме тепер, а нагадування стає за тиждень до кінця', async () => {
    start({ ...there, end: '2026-12-29' });
    await open('/green-card');
    await act(async () => void fireEvent.changeText(field(), '20022027'));
    await press('Записати строк');
    expect(useStore.getState().settings.greenCard).toBe('2027-02-20');
    await act(async () => jest.advanceTimersByTimeAsync(1000));
    expect(center.granted).toBe(true);
    expect(center.planned.find((n) => n.identifier === 'green-card')).toMatchObject({
      content: { title: 'Зелена картка діє до 20 лютого', data: { href: '/green-card' } },
      trigger: { date: new Date(2027, 1, 13, 10) },
    });
  });

  it.each([
    ['', /^Напиши останній день дії/],
    ['01122026', /^Цей день уже минув/],
    ['20022037', /щонайбільше на рік/],
  ])('«%s» не записує і пояснює чому', async (typed, problem) => {
    start(there);
    await open('/green-card');
    await act(async () => void fireEvent.changeText(field(), typed));
    await press('Записати строк');
    expect(screen.getByText(problem)).toBeOnTheScreen();
    expect(useStore.getState().settings.greenCard).toBeNull();
  });

  it('прибраний строк можна повернути', async () => {
    start(there, { greenCard: '2027-02-20' });
    await open('/green-card');
    await press('Прибрати строк');
    expect(useStore.getState().settings.greenCard).toBeNull();
    await press('Скасувати дію');
    expect(useStore.getState().settings.greenCard).toBe('2027-02-20');
  });
});
