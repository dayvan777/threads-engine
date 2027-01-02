import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { Status, Trip } from '@/domain/travel';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
  useStore.setState({ ...demoData(today()), onboarded: true, ready: true });
});

const open = () => renderRouter('./src/app', { initialUrl: '/plan' });
const button = (name: RegExp | string) => screen.getByRole('button', { name });
const tap = (name: RegExp | string) => fireEvent.press(button(name));
/** Одна Олена з такими поїздками і статусом. */
const olena = (trips: Trip[], status: Status = { kind: 'visaFree' }) =>
  useStore.setState((s) => ({ travelers: [{ ...s.travelers[0], status }], trips }));
const there = (start: string): Trip => ({ id: 'x', travelerIds: ['olena'], country: 'PL', start, end: null });
const without = (id: string) => useStore.setState((s) => ({ travelers: s.travelers.filter((t) => t.id !== id) }));

it('під кожною датою стоїть, скільки днів можна бути всім разом', async () => {
  await open();
  expect(button('25 грудня 2026, сьогодні, можна 7 днів')).toBeOnTheScreen();
  expect(button('31 грудня 2026, можна 1 день')).toBeOnTheScreen();
  expect(button("1 січня 2027, в'їхати не можна")).toBeOnTheScreen();
  expect(button(/^4 січня 2027, поїздка: Австрія/)).toBeOnTheScreen();
  expect(screen.getByText('Через паспорт Софійка має повернутись до 31 грудня')).toBeOnTheScreen();
});

it('країна і люди згорнуті в один рядок, і числа перераховуються, коли змінюється склад', async () => {
  await open();
  expect(screen.queryByRole('checkbox', { name: 'Софійка' })).toBeNull();
  await tap(/^Польща, Олена, Андрій, Софійка/);
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Софійка' }));
  expect(button('25 грудня 2026, сьогодні, можна 8 днів')).toBeOnTheScreen();
  expect(screen.getByText('Під датою: скільки днів можна. Найменше має Андрій')).toBeOnTheScreen();
});

it('два дотики дають відповідь і готові виправлення', async () => {
  without('sofiia');
  await open();
  await tap(/^28 грудня 2026/);
  expect(screen.getByText('Коли виїжджаєш?')).toBeOnTheScreen();
  expect(screen.getByText('Можна до 18 січня 2027, це 22 дні')).toBeOnTheScreen();
  await tap(/^30 січня 2027/);
  expect(screen.getByText('Андрій: бракує 12 днів')).toBeOnTheScreen();
  await tap('Повернутись 18 січня');
  expect(screen.getByText('Можна їхати')).toBeOnTheScreen();
  await tap('Зберегти поїздку');
  expect(useStore.getState().trips.at(-1)).toMatchObject({
    country: 'PL',
    start: '2026-12-28',
    end: '2027-01-18',
    travelerIds: ['olena', 'andrii'],
  });
});

it('є квиток: дати можна не вибирати, а прочитати', async () => {
  const app = await open();
  await tap(/^28 грудня 2026/);
  await tap('Є квиток? Дати прочитаються самі');
  expect(app.getPathname()).toBe('/ticket');
});

it('дати можна скинути і почати знову', async () => {
  await open();
  await tap(/^28 грудня 2026/);
  await tap('Скинути дати');
  expect(screen.getByText("Коли в'їжджаєш?")).toBeOnTheScreen();
});

it('паспорт не пустить: замість інших дат пропонує змінити паспорт', async () => {
  await open();
  await tap(/^12 січня 2027/);
  expect(screen.getByText('Софійка: потрібен новий паспорт')).toBeOnTheScreen();
  await tap(/^15 січня 2027/);
  const answer = within(screen.getByTestId('verdict'));
  expect(answer.getByText('Софійка: паспорт не підходить')).toBeOnTheScreen();
  expect(answer.getByRole('button', { name: 'Змінити паспорт: Софійка' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Зберегти поїздку' })).toBeNull();
});

describe('коли датами не допомогти, вихід однаково є', () => {
  const january = async () => {
    await open();
    await tap(/^5 січня 2027/);
    await tap(/^30 січня 2027/);
    return within(screen.getByTestId('verdict'));
  };

  it('називає того, через кого, і дає прибрати його з поїздки', async () => {
    const answer = await january();
    expect(answer.getByText('Софійка: паспорт не підходить')).toBeOnTheScreen();
    expect(answer.getByRole('button', { name: 'Змінити паспорт: Софійка' })).toBeOnTheScreen();
    await fireEvent.press(answer.getByRole('button', { name: 'Прибрати з поїздки: Софійка' }));
    expect(button(/^Польща, Олена, Андрій$/)).toBeOnTheScreen();
    expect(screen.getByText('Андрій: бракує 6 днів')).toBeOnTheScreen();
    expect(within(screen.getByTestId('verdict')).getByRole('button', { name: /^Повернутись/ })).toBeOnTheScreen();
  });

  it('єдину людину з поїздки не прибирає', async () => {
    without('olena');
    without('andrii');
    const answer = await january();
    expect(answer.getByRole('button', { name: 'Змінити паспорт: Софійка' })).toBeOnTheScreen();
    expect(answer.queryByRole('button', { name: /^Прибрати/ })).toBeNull();
  });

  it('стільки днів не вміщається ніколи: пропонує інші дати', async () => {
    olena([{ id: 'x', travelerIds: ['olena'], country: 'PL', start: '2026-09-20', end: '2026-12-18' }]);
    await open();
    await tap(/^28 грудня 2026/);
    for (const month of ['лютий', 'березень', 'квітень']) await tap(`Показати ${month}`);
    await tap(/^20 квітня 2027/);
    await tap('Вибрати інші дати');
    expect(screen.getByText("Коли в'їжджаєш?")).toBeOnTheScreen();
  });
});

it('без дат шукає найближче вікно на потрібну кількість днів', async () => {
  without('sofiia');
  await open();
  await tap('Поставити ці дати');
  expect(screen.getByText('Можна їхати')).toBeOnTheScreen();
});

it('дальші місяці відкриваються за потреби', async () => {
  await open();
  expect(screen.queryByText('Лютий 2027')).toBeNull();
  await tap('Показати лютий');
  expect(screen.getByText('Лютий 2027')).toBeOnTheScreen();
});

it('вибрану людину видалили: рахує для решти, а не ні для кого', async () => {
  await open();
  await tap(/^Польща, Олена, Андрій, Софійка/);
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Олена' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Андрій' }));
  expect(button(/^Польща, Софійка$/)).toBeOnTheScreen();
  await act(() => without('sofiia'));
  expect(button(/^Польща, Олена, Андрій$/)).toBeOnTheScreen();
  expect(button('25 грудня 2026, сьогодні, можна 8 днів')).toBeOnTheScreen();
});

it("опівночі вибраний сьогоднішній день минає, і екран просто питає про в'їзд знову", async () => {
  without('sofiia');
  await open();
  await tap(/^25 грудня 2026/);
  expect(screen.getByText('Коли виїжджаєш?')).toBeOnTheScreen();
  jest.setSystemTime(new Date(2026, 11, 26, 0, 1));
  await act(() => jest.advanceTimersByTime(30_000));
  expect(screen.getByText("Коли в'їжджаєш?")).toBeOnTheScreen();
  expect(button(/^26 грудня 2026, сьогодні/)).toBeOnTheScreen();
});

describe('людина ще в іншій країні', () => {
  it('і числа під датами, і відповідь мають умову', async () => {
    olena([there('2026-11-16')]);
    await open();
    expect(screen.getByText('Під датою: скільки днів можна бути, якщо виїхати з Польщі сьогодні')).toBeOnTheScreen();
    await tap('Показати лютий');
    await tap('Показати березень');
    await tap(/^3 лютого 2027/);
    expect(screen.getByText('Можна до 24 березня 2027, це 50 днів, якщо виїхати з Польщі сьогодні')).toBeOnTheScreen();
    await tap('4 березня 2027');
    const answer = within(screen.getByTestId('verdict'));
    expect(answer.getByText('Можна, якщо виїхати з Польщі до 14 січня')).toBeOnTheScreen();
    expect(answer.getByRole('button', { name: 'Зберегти поїздку' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Олена: лишиться 0 днів, якщо виїхати з Польщі до 14 січня')).toBeOnTheScreen();
  });

  it('найближче вікно теж її називає', async () => {
    olena([there('2026-10-02')]);
    await open();
    expect(screen.getByText('Можна, якщо виїхати з Польщі сьогодні')).toBeOnTheScreen();
  });
});

it('посвідка почне діяти за два тижні: межі немає, чисел під датами теж', async () => {
  olena([], { kind: 'residence', country: 'PL', since: '2027-01-08' });
  await open();
  expect(screen.getByText('Обмеження немає, поки діє посвідка')).toBeOnTheScreen();
  expect(button('25 грудня 2026, сьогодні, без обмежень')).toBeOnTheScreen();
  await tap(/^28 грудня 2026/);
  expect(screen.getByText('Обмеження немає, поки діє посвідка')).toBeOnTheScreen();
});
