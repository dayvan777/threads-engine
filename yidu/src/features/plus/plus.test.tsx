import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useOverlay } from '@/state/overlay';
import { usePlusStore } from '@/state/plus';
import { useStore } from '@/state/store';
import { bought, LIFE, resetStore, store, YEAR } from '@/testing/iap';

jest.mock('expo', () => {
  const real = jest.requireActual('expo');
  return { ...real, requireOptionalNativeModule: (name: string) => (name === 'ExpoIap' ? {} : real.requireOptionalNativeModule(name)) };
});
jest.mock('expo-iap', () => require('@/testing/iap').module);
jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const open = async (path = '/plus') => {
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
  usePlusStore.setState({ active: false, offers: [], status: 'idle', remind: true, renewal: null });
  useOverlay.setState({ toast: null });
  await renderRouter('./src/app', { initialUrl: path });
  await act(async () => {});
};
const press = (name: string | RegExp, role = 'button') =>
  act(async () => void fireEvent.press(screen.getByRole(role as 'button', { name })));
beforeEach(() => void resetStore());

it('рік вибрано наперед, і кнопка каже, що саме станеться', async () => {
  await open();
  expect(screen.getByRole('radio', { name: /На рік, 8,99 \$/, checked: true })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Спробувати 7 днів безкоштовно' })).toBeTruthy();
  expect(screen.getByText('7 днів безкоштовно, далі 8,99 $ на рік. Скасувати можна будь-коли.')).toBeTruthy();
});

it('напис на кнопці йде за вибраним планом', async () => {
  await open();
  await press(/^Назавжди/, 'radio');
  expect(screen.getByRole('button', { name: 'Купити назавжди' })).toBeTruthy();
  expect(screen.getByText('19,99 $ один раз. Підписки немає.')).toBeTruthy();
  store.answer = bought({ productId: LIFE.id });
  await press('Купити назавжди');
  expect(store.requested).toEqual([{ sku: LIFE.id, type: 'in-app' }]);
});

it('безкоштовне названо раніше за ціни', async () => {
  await open();
  expect(screen.getByText(/безкоштовн\S* для всієї родини/)).toBeTruthy();
});

it('після покупки екран дякує і веде до вишивок', async () => {
  await open();
  store.answer = bought({ productId: YEAR.id, expirationDateIOS: Date.now() + 1e9 });
  await press('Спробувати 7 днів безкоштовно');
  expect(usePlusStore.getState().active).toBe(true);
  expect(screen.getByText('Плюс твій')).toBeTruthy();
  await press('Вибрати вишивку');
  expect(screen).toHavePathname('/embroidery');
});

it('передумати можна мовчки', async () => {
  await open();
  store.answer = { code: 'user-cancelled' };
  await press('Спробувати 7 днів безкоштовно');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByRole('button', { name: 'Спробувати 7 днів безкоштовно' })).toBeEnabled();
});

it('коли оплата не пройшла, екран каже, що робити', async () => {
  await open();
  store.answer = { code: 'purchase-error' };
  await press('Спробувати 7 днів безкоштовно');
  expect(screen.getByRole('alert')).toHaveTextContent(/Гроші не списано/);
});

it('чекаємо на схвалення', async () => {
  await open();
  store.answer = { code: 'deferred-payment' };
  await press('Спробувати 7 днів безкоштовно');
  expect(screen.getByText(/схвал/)).toBeTruthy();
});

it('без зв’язку з App Store немає ні цін, ні кнопки покупки', async () => {
  store.online = false;
  await open();
  expect(screen.queryByText(/\$/)).toBeNull();
  expect(screen.queryByRole('radio', { name: /На рік/ })).toBeNull();
  store.online = true;
  await press('Спробувати ще раз');
  expect(screen.getByRole('radio', { name: /На рік/ })).toBeTruthy();
});

it('«Відновити» чесно каже, що покупок немає', async () => {
  await open();
  await press('Відновити');
  expect(useOverlay.getState().toast?.text).toMatch(/не знайшлось/);
});

it('без Плюса можна піти кнопкою', async () => {
  await open();
  await press('Лишитись без Плюса');
  expect(screen).toHavePathname('/');
});

it('умови й приватність відкриваються просто тут', async () => {
  await open();
  await press(/Умови/, 'link');
  expect(screen).toHavePathname('/article/terms');
});

it('з екрана картки Плюс веде назад до картки', async () => {
  await open('/plus?from=look');
  store.answer = bought({ productId: LIFE.id });
  await press(/^Назавжди/, 'radio');
  await press('Купити назавжди');
  expect(screen.getByRole('button', { name: 'Повернутись до картки' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Вибрати вишивку' })).toBeNull();
});

it.each(['photos', 'timeline'])('від знайдених поїздок (%s) повертає до них же', async (from) => {
  await open(`/plus?from=${from}`);
  store.answer = bought({ productId: LIFE.id });
  await press(/^Назавжди/, 'radio');
  await press('Купити назавжди');
  expect(screen.getByRole('button', { name: 'Повернутись до поїздок' })).toBeTruthy();
});

it('не продає того, що й так безкоштовне: знайдені поїздки можна додавати по одній', async () => {
  await open();
  expect(screen.getByText(/По одній безкоштовно/)).toBeTruthy();
});

it('відкриває з тією вишивкою, яку людина хотіла', async () => {
  await open('/plus?from=embroidery&style=kosmach');
  expect(screen.getByRole('radio', { name: 'Космацька', checked: true })).toBeTruthy();
});
