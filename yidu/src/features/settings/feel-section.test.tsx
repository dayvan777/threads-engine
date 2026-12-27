import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { play } from '@/lib/sounds';
import { useStore } from '@/state/store';
import { FeelSection } from './feel-section';

jest.mock('@/lib/sounds', () => ({ play: jest.fn() }));
const open = () => renderRouter({ index: FeelSection, icons: () => null });
const allow = (on: boolean) => useStore.setState((s) => ({ settings: { ...s.settings, sounds: on, haptics: on } }));

beforeEach(() => jest.mocked(play).mockClear());

test('увімкнені звуки одразу чути: Клек клекоче', async () => {
  allow(false);
  await open();
  await fireEvent.press(screen.getByRole('switch', { name: 'Звуки' }));
  expect(useStore.getState().settings.sounds).toBe(true);
  expect(play).toHaveBeenLastCalledWith('clack');
});

test('вимкнути звуки й вібрацію можна окремо', async () => {
  allow(true);
  await open();
  await fireEvent.press(screen.getByRole('switch', { name: 'Звуки' }));
  expect(useStore.getState().settings).toMatchObject({ sounds: false, haptics: true });
  expect(play).not.toHaveBeenCalledWith('clack');
  await fireEvent.press(screen.getByRole('switch', { name: 'Вібрація' }));
  expect(useStore.getState().settings.haptics).toBe(false);
});

test('видно, яка іконка стоїть, а дотик веде до вибору', async () => {
  const app = await open();
  await fireEvent.press(screen.getByRole('button', { name: 'Іконка застосунку, Літера Ї' }));
  expect(app.getPathname()).toBe('/icons');
});
