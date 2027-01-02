/** Крамниця App Store. У тестах її немає, тому тут маленька підробка на межі з системою: лише те, що питає `lib/shop`. */
type Bought = {
  id: string;
  productId: string;
  purchaseState: 'purchased' | 'pending';
  expirationDateIOS?: number | null;
  revocationDateIOS?: number | null;
  isAutoRenewing: boolean;
  isUpgradedIOS?: boolean;
  offerIOS?: { id: string; paymentMode: string; type: string } | null;
  renewalInfoIOS?: { willAutoRenew: boolean; gracePeriodExpirationDate?: number | null } | null;
};
type Fault = { code: string; message?: string };

const week = { type: 'introductory', paymentMode: 'free-trial', period: { unit: 'week', value: 1 }, periodCount: 1 };
export const YEAR = {
  id: 'app.yidu.plus.year',
  type: 'subs',
  displayPrice: '8,99 $',
  price: 8.99,
  isFamilyShareableIOS: true,
  subscriptionGroupIdIOS: 'plus',
  subscriptionOffers: [week],
};
export const MONTH = {
  id: 'app.yidu.plus.month',
  type: 'subs',
  displayPrice: '1,99 $',
  price: 1.99,
  isFamilyShareableIOS: false,
  subscriptionGroupIdIOS: 'plus',
  subscriptionOffers: [],
};
export const LIFE = { id: 'app.yidu.plus.lifetime', type: 'in-app', displayPrice: '19,99 $', price: 19.99, isFamilyShareableIOS: true };

export const bought = (over: Partial<Bought>): Bought => ({
  id: 't1',
  productId: YEAR.id,
  purchaseState: 'purchased',
  isAutoRenewing: true,
  ...over,
});

const empty = () => ({
  online: true,
  eligible: true,
  products: [YEAR, MONTH, LIFE] as object[],
  owned: [] as Bought[],
  /** Що поверне «Відновити покупки». */
  elsewhere: [] as Bought[],
  /** Що станеться, коли людина натисне «Купити» у вікні Apple. */
  answer: null as Bought | Fault | null,
  finished: [] as string[],
  requested: [] as { sku: string; type: string }[],
  updated: new Set<(p: Bought) => void>(),
  failed: new Set<(e: Fault) => void>(),
});
export const store = empty();
export const resetStore = () => Object.assign(store, empty());

const listen =
  <T>(set: Set<T>) =>
  (listener: T) => {
    set.add(listener);
    return { remove: () => void set.delete(listener) };
  };
const online = () => {
  if (!store.online) throw Object.assign(new Error('offline'), { code: 'network-error' });
};

/** Те, що бачить застосунок замість `expo-iap`. */
export const module = {
  initConnection: async () => (online(), true),
  fetchProducts: async ({ skus }: { skus: string[] }) => (online(), store.products.filter((p) => skus.includes((p as { id: string }).id))),
  isEligibleForIntroOfferIOS: async () => store.eligible,
  getAvailablePurchases: async () => (online(), store.owned),
  restorePurchases: async () => {
    online();
    store.owned = [...store.owned, ...store.elsewhere];
  },
  requestPurchase: async ({ request, type }: { request: { apple: { sku: string } }; type: string }) => {
    store.requested.push({ sku: request.apple.sku, type });
    const { answer } = store;
    if (!answer) return;
    if ('code' in answer) for (const l of [...store.failed]) l(answer);
    else {
      store.owned = [...store.owned, answer];
      for (const l of [...store.updated]) l(answer);
    }
  },
  finishTransaction: async ({ purchase }: { purchase: Bought }) => void store.finished.push(purchase.id),
  purchaseUpdatedListener: (l: (p: Bought) => void) => listen(store.updated)(l),
  purchaseErrorListener: (l: (e: Fault) => void) => listen(store.failed)(l),
  showManageSubscriptionsIOS: jest.fn(async () => []),
};
