import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { Status, Trip } from '@/domain/travel';
import { today, toISO } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
  useStore.setState({ ...demoData(today()), onboarded: true, ready: true });
});

const open = () => renderRouter('./src/app', { initialUrl: '/' });
const button = (name: RegExp | string) => screen.getByRole('button', { name });
const trip = (country: Trip['country'], start: string, end: string | null): Trip => ({
  id: country,
  travelerIds: ['olena'],
  country,
  start,
  end,
});
/** Одна Олена з такими поїздками і статусом. */
const olena = (trips: Trip[], status: Status = { kind: 'visaFree' }) =>
  useStore.setState((s) => ({ travelers: [{ ...s.travelers[0], status }], trips }));

it('головне число розписане: ліміт, використане і те, що повернеться дорогою', async () => {
  await open();
  expect(screen.getByText('Звідки 75 днів')).toBeOnTheScreen();
  expect(screen.getByLabelText('90 ліміт, мінус 39 використано, плюс 24 повернеться, разом 75')).toBeOnTheScreen();
  expect(button('Болгарія, 7–20 липня: мінус 14 днів, повернуться 3–16 січня')).toBeOnTheScreen();
  expect(button('Польща, 6–9 грудня: мінус 4 дні, повернуться 4–7 червня')).toBeOnTheScreen();
});

it('приблизні дати позначено, і звідси їх можна уточнити', async () => {
  olena([{ ...trip('PL', '2026-12-01', '2026-12-10'), rough: true }, trip('CZ', '2026-11-04', '2026-11-06')]);
  await open();
  expect(button('Польща, приблизно 1–10 грудня: мінус 10 днів, повернуться 30 травня – 8 червня')).toBeOnTheScreen();
  await fireEvent.press(button(/^Уточнити дати: Польща/));
  expect(screen).toHavePathname('/trip');
});

it('дотик до поїздки показує на шкалі день, коли її дні вже повернулись', async () => {
  await open();
  await fireEvent.press(button(/^Болгарія, 7–20 липня/));
  expect(screen.getByRole('header', { name: /^Олена\. З 16 січня можна бути/ })).toBeOnTheScreen();
  // Розрахунок іде за датою на шкалі: болгарських днів у ньому вже немає.
  expect(screen.queryByRole('button', { name: /^Болгарія/ })).toBeNull();
});

it('коли обмежує паспорт, розрахунок каже це окремо', async () => {
  useStore.setState({ activeId: 'sofiia' });
  await open();
  expect(screen.getByText('Звідки 7 днів')).toBeOnTheScreen();
  expect(screen.getByLabelText('90 ліміт, мінус 24 використано, плюс 24 повернеться, разом 90')).toBeOnTheScreen();
  expect(screen.getByText('Але паспорт дозволяє лише до 31 грудня')).toBeOnTheScreen();
});

it('понад ліміт показує лише те, що забрало дні', async () => {
  const iso = (d: number) => toISO(today() + d);
  useStore.setState({ activeId: 'olena', trips: [{ id: 'x', travelerIds: ['olena'], country: 'PL', start: iso(-92), end: null }] });
  await open();
  expect(screen.getByText('Використано 93 з 90')).toBeOnTheScreen();
  expect(button(/^Польща, з 24 вересня: мінус 93 дні/)).toBeOnTheScreen();
});

it('поїздка всередині іншої: її дні вже враховано, а не «не рахуються»', async () => {
  olena([trip('PL', '2026-12-01', '2026-12-10'), trip('CZ', '2026-12-04', '2026-12-06')]);
  await open();
  expect(screen.getByText('ці дні вже враховано')).toBeOnTheScreen();
  expect(screen.queryByText('дні тут не рахуються')).toBeNull();
});

it('захист закінчився посеред поїздки: забирає і повертає лише дні після нього', async () => {
  olena([trip('DE', '2026-12-01', '2026-12-05')], { kind: 'protection', country: 'DE', until: '2026-12-03' });
  await open();
  expect(button('Німеччина, 1–5 грудня: мінус 2 дні, повернуться 2–3 червня')).toBeOnTheScreen();
});

it('хто ще там і дати виїзду не має: шкала попереду показує, коли це стане понад ліміт', async () => {
  olena([trip('PL', '2026-11-16', null)]);
  await open();
  await fireEvent(screen.getByLabelText(/^Шкала часу/), 'layout', { nativeEvent: { layout: { width: 350, height: 90 } } });
  // Шкала починається за 180 днів до сьогодні, один день це 6 точок. Дивимось на 55 днів уперед.
  await fireEvent.scroll(screen.getByTestId('strip'), {
    nativeEvent: { contentOffset: { x: (180 + 55) * 6, y: 0 }, layoutMeasurement: { width: 350, height: 90 } },
  });
  expect(screen.getByRole('header', { name: 'Олена. 18 лютого буде понад ліміт 5 днів. Виїхати треба до 13 лютого' })).toBeOnTheScreen();
  expect(button(/^Польща, з 16 листопада: мінус 95 днів, ще триває/)).toBeOnTheScreen();
  expect(screen.getByText('Польща, 18 лют')).toBeOnTheScreen();
});
