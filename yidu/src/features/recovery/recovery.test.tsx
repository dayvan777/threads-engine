import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert, AppState } from 'react-native';
import { emptyData } from '@/domain/changes';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const reading = jest.mocked(AsyncStorage.getItem);
const unlocked = reading.getMockImplementation()!;
const unlock = () => void reading.mockReset().mockImplementation(unlocked);
const listening = jest.mocked(AppState.addEventListener);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
/** Пробує двічі з паузами, перш ніж здатися. */
const settle = () => act(() => jest.advanceTimersByTimeAsync(1000));

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
  await AsyncStorage.setItem('yidu', JSON.stringify({ state: { onboarded: true, data: demoData(today()), drafts: {} }, version: 1 }));
  reading.mockRejectedValue(new Error('locked'));
  useStore.setState({ ...emptyData(), drafts: {}, onboarded: false, ready: false, lost: true });
  listening.mockClear();
  await renderRouter('./src/app', { initialUrl: '/' });
});
afterEach(() => {
  unlock();
  jest.useRealTimers();
});

it('каже, що сталось і що дані на місці, а не показує порожній застосунок', () => {
  expect(screen.getByText('Не вдалося прочитати твої дані')).toBeOnTheScreen();
  expect(screen.getByText(/лишились на цьому пристрої/)).toBeOnTheScreen();
  expect(screen.queryByText('Порахувати мої дні')).toBeNull();
});

it('«Спробувати ще раз» відкриває застосунок з усіма даними', async () => {
  unlock();
  await press('Спробувати ще раз');
  await settle();
  expect(screen.queryByText('Не вдалося прочитати твої дані')).toBeNull();
  expect(useStore.getState().trips).toHaveLength(9);
  expect(screen.getAllByText(/можна бути ще/i).length).toBeGreaterThan(0);
});

it('знову не вийшло: радить, що робити далі', async () => {
  await press('Спробувати ще раз');
  await settle();
  expect(screen.getByText(/Знову не вийшло\. Перезапусти телефон/)).toBeOnTheScreen();
});

it('телефон розблокували і застосунок знову на екрані: читає сам', async () => {
  unlock();
  await act(async () => listening.mock.calls.forEach(([event, listen]) => event === 'change' && listen('active')));
  await settle();
  expect(useStore.getState().trips).toHaveLength(9);
});

it('«Почати заново» спершу перепитує', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await press('Почати заново');
  expect(useStore.getState().lost).toBe(true);
  const [title, message, buttons] = alert.mock.calls[0];
  expect(title).toBe('Стерти дані й почати заново?');
  expect(message).toMatch(/зникнуть/);
  await act(async () => buttons!.find((b) => b.style === 'destructive')!.onPress!());
  await settle();
  expect(screen.getByRole('button', { name: 'Порахувати мої дні' })).toBeOnTheScreen();
});
