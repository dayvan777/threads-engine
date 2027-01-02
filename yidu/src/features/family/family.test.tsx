import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const NAME = "Ім'я";
const problem = () => screen.queryByText(/Напиши ім'я/);

const open = (path = '/traveler') => renderRouter('./src/app', { initialUrl: path });
beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
  await open();
});

describe('нова людина', () => {
  it('не свариться на поле, до якого ще не торкались', async () => {
    expect(problem()).toBeNull();
    await fireEvent(screen.getByLabelText(NAME), 'blur');
    expect(problem()).toBeNull();
  });

  it("стерте ім'я помічає, щойно людина пішла далі", async () => {
    const input = screen.getByLabelText(NAME);
    await fireEvent.changeText(input, 'О');
    await fireEvent.changeText(input, '');
    await fireEvent(input, 'blur');
    expect(problem()).toBeTruthy();
  });

  it('кнопка натискається завжди і пояснює, чого бракує', async () => {
    const count = useStore.getState().travelers.length;
    await fireEvent.press(screen.getByRole('button', { name: 'Додати людину' }));
    expect(problem()).toBeTruthy();
    expect(useStore.getState().travelers).toHaveLength(count);
    await fireEvent.changeText(screen.getByLabelText(NAME), 'Оля');
    expect(problem()).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Додати людину' }));
    expect(useStore.getState().travelers.at(-1)?.name).toBe('Оля');
  });

  it('випадково закрита шторка нічого не губить', async () => {
    await fireEvent.changeText(screen.getByLabelText(NAME), 'Оля');
    await fireEvent.press(screen.getByRole('switch', { name: /Дитина/ }));
    await screen.unmount();
    await open();
    expect(screen.getByLabelText(NAME)).toHaveDisplayValue('Оля');
    expect(screen.getByRole('switch', { name: /Дитина/ })).toBeChecked();
    expect(screen.getByText(/ще не збережено/)).toBeTruthy();
  });

  it('повернуте можна прибрати одним дотиком', async () => {
    await fireEvent.changeText(screen.getByLabelText(NAME), 'Оля');
    await screen.unmount();
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Почати заново' }));
    expect(screen.getByLabelText(NAME)).toHaveDisplayValue('');
    expect(screen.queryByText(/ще не збережено/)).toBeNull();
    expect(useStore.getState().drafts.person).toBeUndefined();
  });

  it('збережена людина чернетки не лишає', async () => {
    await fireEvent.changeText(screen.getByLabelText(NAME), 'Оля');
    await fireEvent.press(screen.getByRole('button', { name: 'Додати людину' }));
    expect(useStore.getState().drafts.person).toBeUndefined();
  });

  it('зміни в уже збереженій людині з новою не змішуються', async () => {
    await screen.unmount();
    await open('/traveler?id=olena');
    await fireEvent.changeText(screen.getByLabelText(NAME), 'Олена С.');
    expect(useStore.getState().drafts.person).toBeUndefined();
  });
});

describe('дати', () => {
  const field = (name: string) => screen.getByLabelText(name);
  const type = async (name: string, text: string) => {
    await fireEvent.changeText(field(name), text);
    await fireEvent(field(name), 'blur');
  };
  const choose = (name: string) => fireEvent.press(screen.getByRole('radio', { name: new RegExp(`^${name}`) }));
  const saved = () => useStore.getState().travelers.find((t) => t.id === 'olena')!;
  const save = () => fireEvent.press(screen.getByRole('button', { name: 'Зберегти зміни' }));

  beforeEach(async () => {
    await screen.unmount();
    await open('/traveler?id=olena');
  });

  it.each([
    ['дату, якої немає', '31.02.2030'],
    ['недописану дату', '01.02.20'],
  ])('%s мовчки не губить: пояснює і чекає', async (_, text) => {
    const before = saved();
    await fireEvent.changeText(field('Діє до'), text);
    await save();
    expect(screen.getByText('Такої дати немає. Напиши як 05.01.2027')).toBeOnTheScreen();
    expect(saved()).toBe(before);
    await type('Діє до', '01.02.2030');
    await save();
    expect(saved().passport.expires).toBe('2030-02-01');
  });

  it('стерта дата зникає і з запису', async () => {
    await type('Діє до', '');
    await save();
    expect(saved().passport.expires).toBeUndefined();
  });

  it('прострочений паспорт записує, але попереджає', async () => {
    await type('Діє до', '01.02.2026');
    expect(screen.getByText('Цей паспорт уже недійсний. Для поїздки потрібен новий.')).toBeOnTheScreen();
    await save();
    expect(saved().passport.expires).toBe('2026-02-01');
  });

  it('паспорт із майбутнього це помилка в році', async () => {
    const before = saved();
    await type('Виданий', '01.02.2030');
    await save();
    expect(screen.getByText('Дата видачі ще не настала. Перевір рік.')).toBeOnTheScreen();
    expect(saved()).toBe(before);
  });

  it('документів може бути кілька: другий додається й прибирається', async () => {
    const more = () => screen.queryByRole('button', { name: 'Додати ще один документ' });
    expect(more()).toBeNull();
    await choose('Тимчасовий захист');
    await fireEvent.press(more()!);
    await type('Попередній документ діяв з', '15.03.2022');
    await type('Попередній документ діяв до', '10.10.2026');
    await save();
    expect(saved().earlier).toEqual([{ kind: 'residence', country: 'PL', since: '2022-03-15', until: '2026-10-10' }]);
    await screen.unmount();
    await open('/traveler?id=olena');
    await fireEvent.press(screen.getByRole('button', { name: 'Прибрати попередній документ' }));
    await save();
    expect(saved().earlier).toBeUndefined();
  });

  it('захист без дат діє завжди, а з датами лише між ними', async () => {
    await choose('Тимчасовий захист');
    await save();
    expect(saved().status).toEqual({ kind: 'protection', country: 'PL' });
    await screen.unmount();
    await open('/traveler?id=olena');
    await type('Захист діє з', '15.03.2022');
    await type('Захист діє до', '10.10.2026');
    expect(
      screen.getByText('У Польщі дні не рахуються з 15 березня 2022 до 10 жовтня 2026. Решта днів у Шенгені йде в ліміт 90/180.'),
    ).toBeOnTheScreen();
    await save();
    expect(saved().status).toEqual({ kind: 'protection', country: 'PL', since: '2022-03-15', until: '2026-10-10' });
  });

  it('кінець раніше за початок не зберігає, а щойно початок виправлено, більше не свариться', async () => {
    const problem = () => screen.queryByText('Кінець раніше за початок. Перевір обидві дати.');
    const before = saved();
    await choose('Посвідка або віза D');
    await type('Документ діє з', '01.05.2027');
    await type('Документ діє до', '01.05.2026');
    expect(problem()).toBeOnTheScreen();
    expect(screen.getByText('У Польщі дні не рахуються. Решта днів у Шенгені йде в ліміт 90/180.')).toBeOnTheScreen();
    await save();
    expect(saved()).toBe(before);
    await type('Документ діє з', '01.05.2025');
    expect(problem()).toBeNull();
    await save();
    expect(saved().status).toEqual({ kind: 'residence', country: 'PL', since: '2025-05-01', until: '2026-05-01' });
  });

  it('випадковий дотик до «Безвізу» країну і строк не губить', async () => {
    await choose('Тимчасовий захист');
    await choose('Німеччина');
    await type('Захист діє до', '10.10.2026');
    await choose('Безвіз');
    expect(screen.getByText(/Захист або посвідка вже закінчились\?/)).toBeOnTheScreen();
    await choose('Тимчасовий захист');
    await save();
    expect(saved().status).toEqual({ kind: 'protection', country: 'DE', until: '2026-10-10' });
  });
});

describe('число людини в шапці', () => {
  it('видно одразу і міняється разом із підставою', async () => {
    await screen.unmount();
    await open('/traveler?id=andrii');
    expect(screen.getByLabelText(/^Можна бути тільки 8 днів/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('radio', { name: /^Тимчасовий захист/ }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Німеччина' }));
    const label = screen.getByLabelText(/^Можна бути/).props.accessibilityLabel as string;
    expect(label).not.toMatch(/тільки 8 днів/);
  });

  it('у нової людини числа ще немає', () => {
    expect(screen.queryByLabelText(/^Можна бути/)).toBeNull();
  });
});
