import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { today } from '@/lib/dates';
import { play } from '@/lib/sounds';
import { demoData } from '@/state/demo';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);
jest.mock('@/lib/sounds', () => ({ play: jest.fn() }));

const heard = () => jest.mocked(play).mock.calls.map(([name]) => name);

beforeEach(() => {
  jest.mocked(play).mockClear();
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
});

test('поки поїздку не збережено, «вийшло» не лунає', async () => {
  await renderRouter('./src/app', { initialUrl: '/trip' });
  await fireEvent.press(screen.getByRole('button', { name: 'Зберегти поїздку' }));
  expect(screen.getByText(/Вибери в календарі/)).toBeOnTheScreen();
  expect(heard()).not.toContain('success');
});

test("людину без імені не додано, тож і звуку немає; з ім'ям він лунає", async () => {
  await renderRouter('./src/app', { initialUrl: '/traveler' });
  const add = () => fireEvent.press(screen.getByRole('button', { name: 'Додати людину' }));
  const before = useStore.getState().travelers.length;
  await add();
  expect(useStore.getState().travelers).toHaveLength(before);
  expect(heard()).not.toContain('success');
  await fireEvent.changeText(screen.getByLabelText("Ім'я"), 'Тарас');
  await add();
  expect(useStore.getState().travelers).toHaveLength(before + 1);
  expect(heard()).toContain('success');
});
