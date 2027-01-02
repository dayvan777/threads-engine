import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { usePlusStore } from '@/state/plus';
import { useStore } from '@/state/store';
import { SKINS } from '@/widgets/skins';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const open = async () => {
  const app = await renderRouter('./src/app', { initialUrl: '/widgets' });
  await act(async () => {});
  return app;
};
const pick = async (name: string | RegExp) => fireEvent.press(screen.getByRole('radio', { name }));
const press = async (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const picture = () =>
  screen
    .getAllByRole('image')
    .map((n) => String(n.props.accessibilityLabel))
    .join(' | ');
/** Скільки разів на екрані намальовано цим кольором. */
const painted = (hex: string) => JSON.stringify(screen.toJSON()).split(String(0xff000000 + parseInt(hex.slice(1), 16))).length - 1;
const demo = () => demoData(today());

beforeEach(() => {
  usePlusStore.setState({ active: false });
  useStore.setState({ ...demo(), onboarded: true, ready: true });
});

describe('екран «Віджет і таймер»', () => {
  test('на початковому екрані той самий рахунок, що й у застосунку, і видно, що це приклад', async () => {
    await open();
    expect(picture()).toMatch(/Початковий екран.*Олена Можна бути ще 75 днів, до/);
    expect(screen.getByText(/для прикладу/)).toBeTruthy();
    expect(screen.getByText(/Додати віджет/)).toBeTruthy();
  });

  test('власні дні прикладом не називає', async () => {
    useStore.setState({ settings: { ...demo().settings, sample: false } });
    await open();
    expect(picture()).toMatch(/75 днів/);
    expect(screen.queryByText(/для прикладу/)).toBeNull();
  });

  test('«Чиї дні»: інша людина чи вся родина, і це безкоштовно', async () => {
    await open();
    await pick('Андрій');
    expect(picture()).toMatch(/Андрій Можна/);
    expect(picture()).not.toMatch(/Олена/);
    await pick('Уся родина');
    expect(picture()).toMatch(/Олена: 75.*Андрій: .*Софійка: /);
    expect(screen.queryByRole('button', { name: /Плюс/ })).toBeNull();
  });

  test('коли людина одна, вибирати нема з кого', async () => {
    useStore.setState({ travelers: demo().travelers.slice(0, 1) });
    await open();
    expect(screen.queryByRole('radio', { name: 'Уся родина' })).toBeNull();
    expect(picture()).toMatch(/Можна бути ще 75 днів, до/);
  });

  test('вигляд із «Плюса» можна приміряти, а поставити вже з ним', async () => {
    const app = await open();
    const night = SKINS.night.go.sky;
    expect(painted(night)).toBe(1);
    expect(screen.getByText(/безкоштовн/i)).toBeTruthy();
    await pick(/^Ніч/);
    // Зразок, малий і середній віджет.
    expect(painted(night)).toBe(3);
    await press('Відкрити з «Їду Плюс»');
    expect(app.getPathnameWithParams()).toBe('/plus?from=widgets');
  });

  test('із «Плюсом» замків немає', async () => {
    usePlusStore.setState({ active: true });
    await open();
    await pick('Вишивка');
    expect(screen.queryByRole('button', { name: /Плюс/ })).toBeNull();
    expect(screen.getByText(/Редагувати віджет/)).toBeTruthy();
  });

  test('на заблокованому свій віджет, своя людина і свій спосіб його додати', async () => {
    await open();
    await pick('Заблокований');
    expect(picture()).toMatch(/Заблокований екран\. .*75 днів, до/);
    expect(screen.getByText(/під годинником/)).toBeTruthy();
    expect(screen.queryByText(/вибери розмір/)).toBeNull();
    // Кольори там дає система, тож вигляд вибирати нема з чого.
    expect(screen.queryByRole('radio', { name: /^Ніч/ })).toBeNull();
    await pick('Софійка');
    expect(picture()).toMatch(/Софійка: /);
    expect(screen.getByText(/На смужці/)).toBeTruthy();
    // У родини на тому місці список, смужки там немає.
    await pick('Уся родина');
    expect(screen.queryByText(/На смужці/)).toBeNull();
    await pick('Початковий');
    expect(picture()).toMatch(/Олена Можна/);
  });

  test('таймер черги нічого додавати не треба: звідси одразу до пунктів', async () => {
    const app = await open();
    await pick('У черзі');
    expect(picture()).toMatch(/Краківець.*Корчова/);
    expect(screen.getByText(/для прикладу/)).toBeTruthy();
    await press('Вибрати пункт');
    expect(app.getPathname()).toBe('/border');
  });

  test('біля камери таймер маленький і розгортається, як на справжньому телефоні', async () => {
    await open();
    await pick('У черзі');
    await pick('Біля камери');
    await press(/Розгорнути/);
    await press(/Згорнути/);
    expect(screen.getByRole('button', { name: /Розгорнути/ })).toBeTruthy();
  });

  test('коли черга вже йде, показує саме її', async () => {
    useStore.setState({
      settings: { ...demo().settings, sample: false },
      queue: { crossingId: 'shehyni-medyka', mode: 'car', direction: 'in', startedAt: Date.now() - 5 * 60_000 },
    });
    const app = await open();
    await pick('У черзі');
    expect(picture()).toMatch(/Медика.*Шегині/);
    expect(screen.queryByText(/для прикладу/)).toBeNull();
    await press('Відкрити таймер');
    expect(app.getPathname()).toBe('/queue');
  });
});
