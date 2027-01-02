import { requireOptionalNativeModule } from 'expo';
import type { ProductOrSubscription, Purchase } from 'expo-iap';
import { type Offer, type Owned, type PlanId, PLANS, SKU, trialDays } from '@/domain/shop';
import { DEMO_OFFERS } from './shop-demo';

export type Buy = 'bought' | 'cancelled' | 'waiting';

/** У збірці з App Store крамниця є завжди. Її немає лише в Expo Go: там показуємо приклад і кажемо про це. */
export const SHOP = requireOptionalNativeModule('ExpoIap') !== null;

type Iap = typeof import('expo-iap');
let open: Promise<Iap> | null = null;

/** Підключаємось один раз і лише тоді, коли справді треба. Після невдачі наступна спроба починає спочатку. */
function connect(): Promise<Iap> {
  open ??= (async () => {
    const iap = require('expo-iap') as Iap;
    await iap.initConnection();
    return iap;
  })().catch((e) => {
    open = null;
    throw e;
  });
  return open;
}

/** Пробний час обіцяємо лише тому, кому App Store його справді дасть. */
async function trialOf(iap: Iap, product: ProductOrSubscription): Promise<number> {
  if (product.type !== 'subs' || !('subscriptionOffers' in product)) return 0;
  const free = product.subscriptionOffers?.find((o) => o.type === 'introductory' && o.paymentMode === 'free-trial');
  const group = 'subscriptionGroupIdIOS' in product ? product.subscriptionGroupIdIOS : null;
  if (!free?.period || !group) return 0;
  return (await iap.isEligibleForIntroOfferIOS(group)) ? trialDays(free.period.unit, free.period.value, free.periodCount ?? 1) : 0;
}

export async function offers(): Promise<Offer[]> {
  if (!SHOP) return DEMO_OFFERS;
  const iap = await connect();
  const found = ((await iap.fetchProducts({ skus: PLANS.map((id) => SKU[id]), type: 'all' })) ?? []) as ProductOrSubscription[];
  const list = await Promise.all(
    PLANS.map(async (id): Promise<Offer | null> => {
      const product = found.find((p) => p.id === SKU[id]);
      if (!product) return null;
      return {
        id,
        price: product.displayPrice,
        amount: product.price ?? null,
        trial: await trialOf(iap, product),
        family: 'isFamilyShareableIOS' in product && product.isFamilyShareableIOS,
      };
    }),
  );
  return list.filter((o) => o !== null);
}

const read = (p: Purchase): Owned => {
  const ios = 'expirationDateIOS' in p || 'revocationDateIOS' in p || 'offerIOS' in p ? p : null;
  const renewal = ios?.renewalInfoIOS;
  return {
    productId: p.productId,
    until: ios?.expirationDateIOS ?? null,
    revoked: Boolean(ios?.revocationDateIOS),
    pending: p.purchaseState === 'pending',
    grace: renewal?.gracePeriodExpirationDate ?? null,
    trial: /free/i.test(ios?.offerIOS?.paymentMode ?? ''),
    renews: renewal?.willAutoRenew ?? p.isAutoRenewing,
  };
};

/** Куплене знає App Store на цьому телефоні. Без мережі відповідь теж є. */
export async function owned(): Promise<Owned[]> {
  if (!SHOP) return [];
  const iap = await connect();
  const list = await iap.getAvailablePurchases({ onlyIncludeActiveItemsIOS: true });
  return list.filter((p) => !('isUpgradedIOS' in p && p.isUpgradedIOS)).map(read);
}

const finish = (iap: Iap, purchase: Purchase) =>
  iap.finishTransaction({ purchase, isConsumable: false }).then(
    () => {},
    // Незакритий чек App Store надішле ще раз під час наступного запуску.
    () => {},
  );

export async function buy(id: PlanId): Promise<Buy> {
  if (!SHOP) return new Promise((done) => setTimeout(() => done('bought'), 700));
  const iap = await connect();
  const sku = SKU[id];
  return new Promise<Buy>((resolve, reject) => {
    const stop = () => (yes.remove(), no.remove());
    const yes = iap.purchaseUpdatedListener((purchase) => {
      if (purchase.productId !== sku) return;
      stop();
      if (purchase.purchaseState === 'pending') resolve('waiting');
      else void finish(iap, purchase).then(() => resolve('bought'));
    });
    const fail = (error: { code?: string }) => {
      stop();
      if (error.code === 'user-cancelled') resolve('cancelled');
      else if (error.code === 'deferred-payment' || error.code === 'pending') resolve('waiting');
      else if (error.code === 'already-owned') resolve('bought');
      else reject(error);
    };
    const no = iap.purchaseErrorListener(fail);
    iap.requestPurchase({ request: { apple: { sku } }, type: id === 'life' ? 'in-app' : 'subs' }).catch(fail);
  });
}

/** Куплене на іншому телефоні або до перевстановлення. App Store може спитати пароль. */
export async function restore(): Promise<Owned[]> {
  if (!SHOP) return [];
  await (await connect()).restorePurchases();
  return owned();
}

/** Поновлення, схвалення батьків, повернення коштів: усе, що стається поза екраном покупки. */
export function watch(onChange: () => void): () => void {
  if (!SHOP) return () => {};
  let stop = () => {};
  let gone = false;
  connect().then(
    (iap) => {
      if (gone) return;
      const updates = iap.purchaseUpdatedListener((purchase) => {
        if (purchase.purchaseState === 'pending') return;
        void finish(iap, purchase).then(onChange);
      });
      stop = () => updates.remove();
    },
    () => {},
  );
  return () => {
    gone = true;
    stop();
  };
}

/** Вікно Apple, де підписку міняють або скасовують. */
export async function manage(): Promise<void> {
  if (SHOP) await (await connect()).showManageSubscriptionsIOS();
}
