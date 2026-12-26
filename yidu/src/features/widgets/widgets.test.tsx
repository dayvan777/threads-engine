import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const open = () => renderRouter('./src/app', { initialUrl: '/widgets' });
const pick = async (tab: string) => fireEvent.press(screen.getByRole('radio', { name: tab }));
const picture = () => screen.getAllByRole('image').map((n) => String(n.props.accessibilityLabel)).join(' | ');

beforeEach(() => {
  useStore.setState({ ...demoData(today()), onboarded: true, ready: true });
});

describe('екран «Віджет і таймер»', () => {
  test('на початковому екрані той самий рахунок, що й у застосунку, і видно, що це приклад', async () => {
    await open();
    expect(picture()).toMatch(/Приклад.*Можна бути ще 75 днів, до/);
    expect(screen.getByText(/Додати віджет/)).toBeTruthy();
  });

  test('на заблокованому свій віджет і свій спосіб його додати', async () => {
    await open();
    await pick('Заблокований');
    expect(picture()).toMatch(/Заблокований екран\. .*75 днів, до/);
    expect(screen.getByText(/під годинником/)).toBeTruthy();
    expect(screen.queryByText(/вибери розмір/)).toBeNull();
  });

  test('таймер черги нічого додавати не треба: звідси одразу до пунктів', async () => {
    const app = await open();
    await pick('У черзі');
    expect(picture()).toMatch(/Краківець.*Корчова/);
    await fireEvent.press(screen.getByRole('button', { name: 'Вибрати пункт' }));
    expect(app.getPathname()).toBe('/border');
  });

  test('таймер біля камери розгортається, як на справжньому телефоні', async () => {
    await open();
    await pick('У черзі');
    await fireEvent.press(screen.getByRole('button', { name: /Розгорнути/ }));
    expect(screen.getByRole('button', { name: /Згорнути/ })).toBeTruthy();
  });

  test('коли черга вже йде, показує саме її', async () => {
    await act(async () => useStore.setState({ queue: { crossingId: 'shehyni-medyka', mode: 'car', direction: 'in', startedAt: Date.now() - 5 * 60_000 } }));
    await open();
    await pick('У черзі');
    expect(picture()).toMatch(/Медика.*Шегині/);
    expect(screen.queryByText(/для прикладу/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Відкрити таймер' })).toBeTruthy();
  });
});
