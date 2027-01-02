import { type Day, today } from '@/lib/dates';
import { days } from '@/lib/uk';

/** Три способи мати «Їду Плюс». Ціни знає лише App Store, у коді їх немає. */
export type PlanId = 'year' | 'life' | 'month';
export const PLANS: readonly PlanId[] = ['year', 'life', 'month'];
export const SKU: Record<PlanId, string> = { year: 'app.yidu.plus.year', life: 'app.yidu.plus.lifetime', month: 'app.yidu.plus.month' };

export type Offer = {
  id: PlanId;
  /** Ціна словами App Store, валютою його країни: «8,99 $». */
  price: string;
  amount: number | null;
  /** Скільки перших днів безкоштовні саме для цієї людини. */
  trial: number;
  /** Покупку бачить уся «Сімейна група» Apple. */
  family: boolean;
};

export type Owned = {
  productId: string;
  /** До якої миті оплачено. null: назавжди. */
  until: number | null;
  /** Кошти повернуто. */
  revoked: boolean;
  /** Чекає схвалення батьків або банку. */
  pending: boolean;
  /** Пільгові дні, поки банк не списав. */
  grace: number | null;
  trial: boolean;
  renews: boolean;
};

const OURS = Object.values(SKU);

/** Чи відкрито «Плюс». Рахуємо на телефоні з того, що підписав App Store. */
export const isPlus = (owned: readonly Owned[], now: number): boolean =>
  owned.some(
    (o) =>
      OURS.includes(o.productId) && !o.revoked && !o.pending && (o.until === null || o.until > now || (o.grace !== null && o.grace > now)),
  );

type Price = { at: number; text: string; mark: string; digits: number };

/** Число всередині ціни: де стоїть, який у ньому десятковий знак і скільки знаків після нього. */
export function readPrice(price: string): Price | null {
  const found = /\d(?:[\d\s.,'’]*\d)?/.exec(price);
  if (!found) return null;
  const tail = /([.,])(\d{1,2})$/.exec(found[0]);
  return { at: found.index, text: found[0], mark: tail?.[1] ?? '', digits: tail?.[2].length ?? 0 };
}

/** Скільки річна коштує за місяць. Округлюємо вгору: обіцяти менше, ніж спишуть, не можна. */
export function perMonth({ id, price, amount }: Offer): string | null {
  const found = readPrice(price);
  if (id !== 'year' || !amount || !found) return null;
  const { at, text, mark, digits } = found;
  const step = 10 ** digits;
  const month = (Math.ceil((amount / 12) * step - 1e-6) / step).toFixed(digits).replace('.', mark);
  return price.slice(0, at) + month + price.slice(at + text.length);
}

/** На скільки відсотків рік дешевший за дванадцять місяців. null: порівняти нема з чим або нема чим хвалитись. */
export function saving(offers: readonly Offer[]): number | null {
  const amount = (id: PlanId) => offers.find((o) => o.id === id)?.amount;
  const [year, month] = [amount('year'), amount('month')];
  if (!year || !month) return null;
  const percent = Math.floor((1 - year / (month * 12)) * 100);
  return percent >= 10 ? percent : null;
}

const IN_DAYS: Record<string, number> = { day: 1, week: 7, month: 30, year: 365 };
export const trialDays = (unit: string, value: number, count: number): number => (IN_DAYS[unit] ?? 0) * value * Math.max(1, count);

/** Напис на кнопці: що саме станеться після дотику. */
export function sayBuy({ id, trial }: Offer): string {
  if (id === 'life') return 'Купити назавжди';
  if (trial > 0) return `Спробувати ${days(trial)} безкоштовно`;
  return id === 'year' ? 'Оформити на рік' : 'Оформити на місяць';
}

/** Рядок над кнопкою: скільки спишуть і як це зупинити. */
export function sayCharge({ id, price, trial }: Offer): string {
  if (id === 'life') return `${price} один раз. Підписки немає.`;
  const term = `${price} на ${id === 'year' ? 'рік' : 'місяць'}`;
  return trial > 0
    ? `${days(trial)} безкоштовно, далі ${term}. Скасувати можна будь-коли.`
    : `${term}. Поновлюється саме, скасувати можна будь-коли.`;
}

/** За скільки днів до першого списання нагадати. */
const BEFORE = 2;

/** Коли нагадати про перше списання. Скасованій підписці нагадувати нічого. */
export function renewalOf(owned: readonly Owned[], now: number): { day: Day; last: Day } | null {
  const trial = owned.find(
    (o) => OURS.includes(o.productId) && o.trial && o.renews && !o.revoked && !o.pending && o.until !== null && o.until > now,
  );
  if (!trial) return null;
  const last = today(new Date(trial.until!));
  return last - BEFORE >= today(new Date(now)) ? { day: last - BEFORE, last } : null;
}
