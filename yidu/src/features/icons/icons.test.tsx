import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { wearIcon } from '@/lib/app-icon';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useOverlay } from '@/state/overlay';
import { usePlusStore } from '@/state/plus';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);
jest.mock('@/lib/app-icon', () => ({
  ICONS: true,
  currentIcon: jest.fn(async () => 'klek'),
  wearIcon: jest.fn(async (name: string | null) => name),
}));

const open = async (embroidery: 'naddnipro' | 'podillia' = 'naddnipro') => {
  const data = demoData(today());
  useStore.setState({ ...data, settings: { ...data.settings, embroidery }, drafts: {}, onboarded: true, ready: true });
  const app = await renderRouter('./src/app', { initialUrl: '/icons' });
  await act(async () => {});
  return app;
};
const press = (role: 'button' | 'radio', name: string) => fireEvent.press(screen.getByRole(role, { name }));

beforeEach(() => {
  jest.mocked(wearIcon).mockClear();
  usePlusStore.setState({ active: false });
  useOverlay.setState({ toast: null });
});

test('спершу показує іконку, яка вже стоїть на телефоні', async () => {
  await open();
  expect(screen.getByRole('radio', { name: 'Клек', checked: true })).toBeTruthy();
  expect(screen.getByText('Ця іконка вже стоїть')).toBeTruthy();
});

test('безкоштовну іконку ставить одним дотиком, головна імені не має', async () => {
  await open();
  await press('radio', 'Літера Ї');
  await press('button', 'Поставити іконку');
  expect(wearIcon).toHaveBeenCalledWith(null);
  expect(screen.getByText('Ця іконка вже стоїть')).toBeTruthy();
});

test('вишивка на іконці така сама, як на рушнику', async () => {
  await open('podillia');
  await press('radio', 'Вишивка');
  await press('button', 'Поставити іконку');
  expect(wearIcon).toHaveBeenCalledWith('cloth_podillia');
});

test('платну можна приміряти, а поставити веде до «Їду Плюс»', async () => {
  const app = await open();
  await press('radio', 'Рейс, у складі «Їду Плюс»');
  expect(screen.getByText('Нічний. Фари-ґудзики світять до самого ранку.')).toBeTruthy();
  await press('button', 'Відкрити з «Їду Плюс»');
  expect(wearIcon).not.toHaveBeenCalled();
  expect(app.getPathnameWithParams()).toBe('/plus?from=icon');
});

test('з «Їду Плюс» відкрито всі', async () => {
  usePlusStore.setState({ active: true });
  await open();
  await press('radio', 'Рейс');
  await press('button', 'Поставити іконку');
  expect(wearIcon).toHaveBeenCalledWith('bus');
});

test('коли iOS не змогла, каже про це і лишає кнопку', async () => {
  jest.mocked(wearIcon).mockRejectedValueOnce(new Error('iconName'));
  await open();
  await press('radio', 'Літера Ї');
  await press('button', 'Поставити іконку');
  expect(useOverlay.getState().toast?.text).toBe('Іконка не змінилася. Спробуй ще раз.');
  expect(screen.getByRole('button', { name: 'Поставити іконку' })).toBeTruthy();
});
