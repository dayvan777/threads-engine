import { bought, LIFE, MONTH, resetStore, store, YEAR } from '@/testing/iap';
import { buy, offers, owned, restore, watch } from './shop';

jest.mock('expo', () => ({ ...jest.requireActual('expo'), requireOptionalNativeModule: () => ({}) }));
jest.mock('expo-iap', () => require('@/testing/iap').module);
beforeEach(() => void resetStore());

describe('що продається', () => {
  it('ціни і пробний тиждень приходять з App Store', async () => {
    expect(await offers()).toEqual([
      { id: 'year', price: '8,99 $', amount: 8.99, trial: 7, family: true },
      { id: 'life', price: '19,99 $', amount: 19.99, trial: 0, family: true },
      { id: 'month', price: '1,99 $', amount: 1.99, trial: 0, family: false },
    ]);
  });
  it('хто вже пробував, тому тиждень не обіцяємо', async () => {
    store.eligible = false;
    expect((await offers())[0].trial).toBe(0);
  });
  it('товару, якого немає в App Store, немає й на екрані', async () => {
    store.products = [YEAR, LIFE];
    expect((await offers()).map((o) => o.id)).toEqual(['year', 'life']);
  });
  it('без мережі помилка, а не порожня крамниця', async () => {
    store.online = false;
    await expect(offers()).rejects.toThrow();
  });
});

describe('покупка', () => {
  it('завершується лише після відповіді App Store, і чек закрито', async () => {
    store.answer = bought({ id: 'y1' });
    expect(await buy('year')).toBe('bought');
    expect(store.requested).toEqual([{ sku: YEAR.id, type: 'subs' }]);
    expect(store.finished).toEqual(['y1']);
    expect(store.updated.size + store.failed.size).toBe(0);
  });
  it('назавжди це не підписка', async () => {
    store.answer = bought({ id: 'l1', productId: LIFE.id, isAutoRenewing: false });
    await buy('life');
    expect(store.requested).toEqual([{ sku: LIFE.id, type: 'in-app' }]);
  });
  it('людина передумала: це не помилка', async () => {
    store.answer = { code: 'user-cancelled' };
    expect(await buy('month')).toBe('cancelled');
  });
  it('чекаємо, поки батьки схвалять', async () => {
    store.answer = { code: 'deferred-payment' };
    expect(await buy('year')).toBe('waiting');
    store.answer = bought({ purchaseState: 'pending' });
    expect(await buy('year')).toBe('waiting');
    expect(store.finished).toEqual([]);
  });
  it('відмова банку доходить до екрана', async () => {
    store.answer = { code: 'purchase-error', message: 'declined' };
    await expect(buy('year')).rejects.toMatchObject({ code: 'purchase-error' });
    expect(store.updated.size + store.failed.size).toBe(0);
  });
});

describe('що вже куплено', () => {
  it('читає строк, пробний час і пільгові дні', async () => {
    store.owned = [
      bought({
        expirationDateIOS: 5,
        offerIOS: { id: '', paymentMode: 'FreeTrial', type: 'introductory' },
        renewalInfoIOS: { willAutoRenew: false, gracePeriodExpirationDate: 9 },
      }),
      bought({ id: 'old', productId: MONTH.id, isUpgradedIOS: true }),
    ];
    expect(await owned()).toEqual([{ productId: YEAR.id, until: 5, revoked: false, pending: false, grace: 9, trial: true, renews: false }]);
  });
  it('«Відновити» знаходить куплене на іншому телефоні', async () => {
    store.elsewhere = [bought({ productId: LIFE.id })];
    expect((await restore()).map((o) => o.productId)).toEqual([LIFE.id]);
  });
  it('схвалене пізніше приходить саме, і чек теж закрито', async () => {
    const seen = jest.fn();
    const stop = watch(seen);
    await new Promise((r) => setTimeout(r));
    for (const l of [...store.updated]) l(bought({ id: 'late' }));
    await new Promise((r) => setTimeout(r));
    expect(store.finished).toEqual(['late']);
    expect(seen).toHaveBeenCalledTimes(1);
    stop();
    expect(store.updated.size).toBe(0);
  });
});
