import { toDay } from '@/lib/dates';
import { emptyData } from './changes';
import { shortcutsFor } from './shortcuts';
import type { Traveler, Trip } from './travel';

const today = toDay('2026-12-27');
const me: Traveler = { id: 'me', name: 'Олена', child: false, status: { kind: 'visaFree' }, passport: {} };
const trip = (start: string, end: string | null, more: Partial<Trip> = {}): Trip => ({
  id: start,
  travelerIds: ['me'],
  country: 'PL',
  start,
  end,
  ...more,
});
const data = (trips: Trip[] = []) => ({ ...emptyData(), travelers: [me], activeId: 'me', trips, onboarded: true });
const titles = (d: Parameters<typeof shortcutsFor>[0]) => shortcutsFor(d, today).map((s) => s.title);
const stamp = (d: Parameters<typeof shortcutsFor>[0]) => shortcutsFor(d, today).find((s) => s.id === 'stamp');

test('чотири дії, найпотрібніша перша: iOS більше чотирьох не показує', () => {
  expect(titles(data())).toEqual(['Чи можна їхати?', 'Черга на кордоні', "Відмітити в'їзд", 'Показати дні своїм']);
});

test('хто за кордоном, тому пропонуємо виїзд, і видно звідки', () => {
  expect(stamp(data([trip('2026-12-20', null)]))).toMatchObject({ title: 'Відмітити виїзд', subtitle: 'Польща', href: '/stamp?kind=out' });
});

test("хто вдома, тому пропонуємо в'їзд. Країну кажемо, коли вона відома", () => {
  expect(stamp(data([trip('2026-12-29', '2027-01-05', { country: 'DE' })]))).toMatchObject({
    title: "Відмітити в'їзд",
    subtitle: 'Німеччина',
    href: '/stamp?kind=in',
  });
  expect(stamp(data())?.subtitle).toBeUndefined();
});

test('поки людина в черзі, замість прогнозу її таймер', () => {
  const queue = { crossingId: 'krakivets-korczowa', mode: 'bus', direction: 'out', startedAt: 0 } as const;
  const [, line] = shortcutsFor({ ...data(), queue }, today);
  expect(line).toMatchObject({ title: 'Мій таймер черги', subtitle: 'Краківець', href: '/queue' });
  expect(shortcutsFor(data(), today)[1].href).toBe('/border');
});

test('до знайомства меню порожнє: відкривати ще нема чого', () => {
  expect(shortcutsFor({ ...data(), onboarded: false }, today)).toEqual([]);
});
