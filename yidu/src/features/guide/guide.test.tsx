import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { today, toISO } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
  useStore.setState({ ...demoData(today()), onboarded: true, ready: true });
});

const open = (path = '/guide') => renderRouter('./src/app', { initialUrl: path });
const button = (name: RegExp | string) => screen.getByRole('button', { name });
const heads = () => screen.getAllByRole('header').map((h) => String(h.props.children).replace(/\u00a0/g, ' '));

it('зверху видно, скільки лишилось до поїздки, і одна проблема з однією кнопкою', async () => {
  await open();
  expect(screen.getByLabelText('9 днів до Австрії')).toBeOnTheScreen();
  await fireEvent.press(button('Змінити паспорт: Софійка'));
  expect(screen).toHavePathnameWithParams('/traveler?id=sofiia');
});

it('збори розкладені за часом, відкрита лише група, до якої дійшла черга', async () => {
  await open();
  expect(button(/^Оформити заздалегідь, 0 з \d/)).toBeExpanded();
  expect(button(/^Покласти в торбу, 0 з \d/)).toBeCollapsed();
  expect(screen.getByRole('checkbox', { name: /^Медична страховка/ })).toBeOnTheScreen();
  expect(screen.queryByRole('checkbox', { name: /^Вода і їжа/ })).toBeNull();
  await fireEvent.press(button(/^Покласти в торбу/));
  expect(screen.getByRole('checkbox', { name: /^Вода і їжа/ })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('checkbox', { name: /^Вода і їжа/ }));
  expect(button(/^Покласти в торбу, 1 з \d/)).toBeOnTheScreen();
});

it('де оформити, видно просто під пунктом, поки його не зроблено', async () => {
  await open();
  const link = () => screen.queryByRole('link', { name: 'Порівняти страховки на hotline.finance' });
  expect(link()).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('checkbox', { name: /^Медична страховка/ }));
  expect(link()).toBeNull();
});

it('коли людина вже за кордоном, першою стоїть допомога, а не збори', async () => {
  const iso = (d: number) => toISO(today() + d);
  useStore.setState((s) => ({ trips: [...s.trips, { id: 'now', travelerIds: ['olena'], country: 'PL', start: iso(-2), end: iso(3) }] }));
  await open();
  const titles = heads();
  expect(titles.indexOf('Якщо щось сталося')).toBeGreaterThan(-1);
  expect(titles.indexOf('Якщо щось сталося')).toBeLessThan(titles.indexOf('На кордоні'));
  expect(screen.queryByRole('button', { name: /^112/ })).toBeNull();
});

it('без поїздки замість зборів стоїть пропозиція перевірити дати', async () => {
  useStore.setState({ trips: [] });
  await open();
  // Нативні вкладки живуть усі разом, і така сама кнопка є на «Днях». Гід останній.
  await fireEvent.press(screen.getAllByRole('button', { name: 'Перевірити дати' }).at(-1)!);
  expect(screen).toHavePathname('/plan');
});

it('у статті дата перевірки стоїть під заголовком, а головні числа на початку', async () => {
  await open('/article/rule90');
  expect(screen.getByText('Перевірено 25 грудня 2026')).toBeOnTheScreen();
  expect(screen.getByLabelText('90 днів: можна бути в Шенгені')).toBeOnTheScreen();
});
