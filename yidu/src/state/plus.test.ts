import { resetCenter } from '@/testing/notifications';
import { bought, LIFE, resetStore, store, YEAR } from '@/testing/iap';
import { storage } from '@/lib/storage';
import { buyPlus, loadOffers, restorePlus, syncPlus, usePlusStore, wakePlus } from './plus';

jest.mock('expo', () => ({ ...jest.requireActual('expo'), requireOptionalNativeModule: () => ({}) }));
jest.mock('expo-iap', () => require('@/testing/iap').module);
jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const state = () => usePlusStore.getState();
beforeEach(async () => {
  resetStore();
  resetCenter();
  await storage.removeItem('yidu-plus');
  usePlusStore.setState({ active: false, offers: [], status: 'idle', remind: true, renewal: null });
});

it('куплене відкриває Плюс, а кінець строку закриває', async () => {
  store.owned = [bought({ expirationDateIOS: Date.now() + 1e9 })];
  await syncPlus();
  expect(state().active).toBe(true);
  store.owned = [];
  await syncPlus();
  expect(state().active).toBe(false);
});

it('без мережі куплене не зникає', async () => {
  store.owned = [bought({ productId: LIFE.id })];
  await syncPlus();
  store.online = false;
  await syncPlus();
  expect(state().active).toBe(true);
});

it('після перезапуску Плюс видно одразу, ще до відповіді App Store', async () => {
  store.owned = [bought({ productId: LIFE.id })];
  await syncPlus();
  usePlusStore.setState({ active: false });
  await wakePlus();
  expect(state().active).toBe(true);
});

it('ціни: завантаження, готово, помилка', async () => {
  const wait = loadOffers();
  expect(state().status).toBe('loading');
  await wait;
  expect(state()).toMatchObject({ status: 'ready' });
  expect(state().offers).toHaveLength(3);
  store.online = false;
  usePlusStore.setState({ offers: [] });
  await loadOffers();
  expect(state().status).toBe('failed');
});

it('порожня крамниця теж помилка: купити там нічого', async () => {
  store.products = [];
  await loadOffers();
  expect(state().status).toBe('failed');
});

it('покупка вмикає Плюс одразу і запам’ятовує, коли закінчиться пробний тиждень', async () => {
  const until = Date.now() + 7 * 86_400_000;
  store.answer = bought({
    productId: YEAR.id,
    expirationDateIOS: until,
    offerIOS: { id: '', paymentMode: 'freeTrial', type: 'introductory' },
  });
  expect(await buyPlus('year')).toBe('bought');
  expect(state().active).toBe(true);
  expect(state().renewal).not.toBeNull();
});

it('передумали: нічого не змінилось', async () => {
  store.answer = { code: 'user-cancelled' };
  expect(await buyPlus('year')).toBe('cancelled');
  expect(state().active).toBe(false);
});

it('«Відновити» каже, чи було що', async () => {
  expect(await restorePlus()).toBe(false);
  store.elsewhere = [bought({ productId: LIFE.id })];
  expect(await restorePlus()).toBe(true);
  expect(state().active).toBe(true);
});
