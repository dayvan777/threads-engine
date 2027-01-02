import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { Pass } from '@/domain/pocket';
import type { Trip } from '@/domain/travel';
import { toDay, today } from '@/lib/dates';
import { useAsk } from '@/state/ask';
import { demoData } from '@/state/demo';
import { useStore } from '@/state/store';
import { center, resetCenter } from '@/testing/notifications';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const TODAY = '2026-12-25';
const D = toDay(TODAY);
const there: Trip = { id: 'md', travelerIds: ['olena'], country: 'MD', start: '2026-12-20', end: null };
const pass = (more: Partial<Pass>): Pass => ({ kind: 'in', country: 'RO', on: D, at: 1000, ...more });
const LEFT = pass({ kind: 'out', country: 'MD' });

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
  resetCenter();
  useAsk.setState({ ask: null });
  const data = demoData(today());
  useStore.setState({ ...data, trips: [there], settings: { ...data.settings, sample: false }, drafts: {}, onboarded: true, ready: true });
});

const TITLE = 'Поки телефон був у кишені…';
const open = (url = '/') => renderRouter('./src/app', { initialUrl: url });
const wrote = (...passes: Pass[]) => useStore.getState().recordPocket(['olena'], passes);
const press = (name: string | RegExp, role: 'button' | 'radio' | 'checkbox' = 'button') =>
  act(async () => void fireEvent.press(screen.getByRole(role, { name })));
const trips = () =>
  useStore.getState().trips.map((t) => `${t.travelerIds.join('+')} ${t.country} ${t.start.slice(8)}–${t.end?.slice(8) ?? ''}`);

describe('записане без дотику', () => {
  it('картка каже, що саме записано; «Усе так» прибирає її разом зі сповіщенням', async () => {
    wrote(LEFT, pass({}));
    await open();
    expect(screen.getByText(TITLE)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Виїзд з Молдови, Олена, 25 грудня' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: "В'їзд до Румунії, Олена, 25 грудня" })).toBeOnTheScreen();
    await press('Усе так');
    expect(screen.queryByText(TITLE)).toBeNull();
    expect(trips()).toEqual(['olena MD 20–25', 'olena RO 25–']);
    expect(center.dismissed).toContain('fence-wrote');
    // Натиснули випадково: картка вертається.
    await press('Скасувати дію');
    expect(screen.getByText(TITLE)).toBeOnTheScreen();
  });

  it('«Скасувати» відкриває закриту поїздку знову, і це теж можна повернути', async () => {
    wrote(LEFT, pass({}));
    await open();
    await press('Скасувати');
    expect(trips()).toEqual(['olena MD 20–']);
    expect(center.dismissed).toContain('fence-wrote');
    await press('Повернути запис');
    expect(trips()).toEqual(['olena MD 20–25', 'olena RO 25–']);
    expect(screen.getByText(TITLE)).toBeOnTheScreen();
  });

  it('кордон випав на північ: день міняється просто в картці, одразу для виїзду й в’їзду', async () => {
    wrote({ ...LEFT, doubt: D - 1 }, pass({ doubt: D - 1 }));
    await open();
    expect(screen.getByRole('radio', { name: '25 грудня' })).toBeChecked();
    await press('24 грудня', 'radio');
    expect(trips()).toEqual(['olena MD 20–24', 'olena RO 24–']);
    expect(screen.getByRole('radio', { name: '24 грудня' })).toBeChecked();
    await press('25 грудня', 'radio');
    expect(trips()).toEqual(['olena MD 20–25', 'olena RO 25–']);
  });

  it('їхали разом: інших можна додати тут же', async () => {
    wrote(LEFT, pass({}));
    await open();
    await press('Андрій', 'checkbox');
    expect(trips()).toEqual(['olena MD 20–25', 'olena+andrii RO 25–']);
    await press('Андрій', 'checkbox');
    expect(trips()).toEqual(['olena MD 20–25', 'olena RO 25–']);
  });

  it('людина одна: ні імені, ні питання про інших', async () => {
    useStore.setState((s) => ({ travelers: s.travelers.slice(0, 1) }));
    wrote(LEFT, pass({ crossingId: undefined }));
    await open();
    expect(screen.getByRole('button', { name: "В'їзд до Румунії, 25 грудня" })).toBeOnTheScreen();
    expect(screen.queryByText('Хто ще їхав?')).toBeNull();
  });

  it('«Виправити» відкриває правку поїздки, а після неї підтверджувати нічого', async () => {
    wrote(LEFT, pass({}));
    await open();
    await press('Виправити');
    expect(screen.getByRole('header', { name: 'Змінити поїздку' })).toBeOnTheScreen();
    await act(async () => useStore.getState().saveTrip({ ...useStore.getState().trips[1], country: 'BG' }));
    expect(useStore.getState().trips[1].country).toBe('BG');
    expect(screen.queryByRole('button', { name: 'Усе так' })).toBeNull();
  });

  it('у розрахунку така поїздка позначена, доки її не підтвердили', async () => {
    wrote(LEFT, pass({}));
    await open();
    expect(screen.getByRole('button', { name: /^Румунія, з 25 грудня: .*записано без дотику/ })).toBeOnTheScreen();
    await press('Усе так');
    expect(screen.queryByRole('button', { name: /записано без дотику/ })).toBeNull();
  });
});

describe('сповіщення веде до самої поїздки', () => {
  const trip = () => useStore.getState().trips.find((t) => t.country === 'RO')!;

  it('там та сама картка, і підтвердити можна звідти', async () => {
    wrote(LEFT, pass({}));
    await open(`/trip?id=${trip().id}`);
    await press('Усе так');
    expect(screen.queryByText(TITLE)).toBeNull();
    expect(screen.getByRole('header', { name: 'Румунія' })).toBeOnTheScreen();
  });

  it('«Скасувати» закриває шторку: поїздки, яку вона показувала, вже немає', async () => {
    wrote(LEFT, pass({}));
    await open(`/trip?id=${trip().id}`);
    await press('Скасувати');
    expect(trips()).toEqual(['olena MD 20–']);
    expect(screen.queryByRole('header', { name: 'Нова поїздка' })).toBeNull();
  });
});

describe('питання телефона', () => {
  const word = {
    id: 'fence-pass',
    title: 'Схоже, ти вже в Румунії',
    body: 'Поставити штамп? Один дотик, і поїздку записано.',
    href: '/stamp?kind=in&country=RO&on=2026-12-25',
  };
  const asks = () => useAsk.setState({ ask: { to: 'RO', word } });

  it('стоїть замість загальної відмітки про кордон і веде до штампа', async () => {
    asks();
    await open();
    expect(screen.getByText(word.title)).toBeOnTheScreen();
    expect(screen.queryByText('Олена у Молдові')).toBeNull();
    await press('Поставити штамп');
    expect(screen).toHavePathname('/stamp');
  });

  it('«Пропустити» його прибирає, і звична відмітка вертається', async () => {
    asks();
    await open();
    await press('Пропустити');
    expect(screen.queryByText(word.title)).toBeNull();
    expect(screen.getByText('Олена у Молдові')).toBeOnTheScreen();
  });

  it('штамп поставлено інакше: питання зникає саме', async () => {
    asks();
    await open();
    await act(async () => useStore.getState().checkIn({ id: 'ro', travelerIds: ['olena'], country: 'RO', on: D }));
    expect(screen.queryByText(word.title)).toBeNull();
  });

  it('просить звірити день у поїздці: веде до неї, а «Лишити як є» прибирає', async () => {
    const late = { ...word, body: "В'їзд записано на 24 грудня. Звір день, від нього залежить рахунок.", href: '/trip?id=md' };
    useAsk.setState({ ask: { to: 'MD', word: late, trip: there } });
    await open();
    // Загальна відмітка лишається: це питання не про штамп.
    expect(screen.getByText('Олена у Молдові')).toBeOnTheScreen();
    await press('Звірити день');
    expect(screen).toHavePathname('/trip');
    expect(within(screen.root!).getAllByText('Молдова').length).toBeGreaterThan(0);
  });
});
