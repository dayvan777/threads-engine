import { toDay } from '@/lib/dates';
import { type Offer, type Owned, isPlus, perMonth, readPrice, renewalOf, saving, sayBuy, sayCharge, SKU, trialDays } from './shop';

const NOW = Date.UTC(2026, 11, 25, 12);
const DAY = 86_400_000;
const own = (over: Partial<Owned>): Owned => ({
  productId: SKU.year,
  until: NOW + 30 * DAY,
  revoked: false,
  pending: false,
  grace: null,
  trial: false,
  renews: true,
  ...over,
});
const offer = (over: Partial<Offer>): Offer => ({ id: 'year', price: '8,99 $', amount: 8.99, trial: 0, family: false, ...over });

describe('у кого є «Їду Плюс»', () => {
  it('підписка діє, поки не минув оплачений час', () => {
    expect(isPlus([own({})], NOW)).toBe(true);
    expect(isPlus([own({ until: NOW - DAY })], NOW)).toBe(false);
  });
  it('куплене назавжди не минає', () => expect(isPlus([own({ productId: SKU.life, until: null })], NOW)).toBe(true));
  it('після повернення коштів Плюс закривається', () => {
    expect(isPlus([own({ productId: SKU.life, until: null, revoked: true })], NOW)).toBe(false);
    expect(isPlus([own({ revoked: true })], NOW)).toBe(false);
  });
  it('поки банк не списав, а Apple дала пільгові дні, нічого не забираємо', () => {
    expect(isPlus([own({ until: NOW - DAY, grace: NOW + 5 * DAY })], NOW)).toBe(true);
    expect(isPlus([own({ until: NOW - 9 * DAY, grace: NOW - DAY })], NOW)).toBe(false);
  });
  it('покупка, яку ще мають схвалити батьки, не рахується', () => expect(isPlus([own({ pending: true })], NOW)).toBe(false));
  it('чужий товар нічого не відкриває', () => expect(isPlus([own({ productId: 'app.other', until: null })], NOW)).toBe(false));
  it('без покупок Плюса немає', () => expect(isPlus([], NOW)).toBe(false));
});

describe('ціна на місяць рахується з тієї, яку назвав App Store', () => {
  it.each([
    ['8,99 $', 8.99, '0,75 $'],
    ['$8.99', 8.99, '$0.75'],
    ['1\u00a0299,00\u00a0₴', 1299, '108,25\u00a0₴'],
    ['399 ₴', 399, '34 ₴'],
    ['¥1,200', 1200, '¥100'],
    ['24,99 zł', 24.99, '2,09 zł'],
    ['CHF 1’200.00', 1200, 'CHF 100.00'],
  ])('%s → %s', (price, amount, want) => expect(perMonth(offer({ price, amount }))).toBe(want));
  it('без числа від App Store нічого не вигадуємо', () => {
    expect(perMonth(offer({ amount: null }))).toBeNull();
    expect(perMonth(offer({ price: 'Безкоштовно', amount: 0 }))).toBeNull();
  });
  it('лише для річної', () => {
    expect(perMonth(offer({ id: 'month' }))).toBeNull();
    expect(perMonth(offer({ id: 'life' }))).toBeNull();
  });
  it('знаходить число в рядку ціни', () => expect(readPrice('CHF 1’200.00')).toEqual({ at: 4, text: '1’200.00', mark: '.', digits: 2 }));
});

describe('наскільки рік дешевший', () => {
  const month = offer({ id: 'month', price: '1,99 $', amount: 1.99 });
  it('порівнює з дванадцятьма місяцями і не завищує', () => expect(saving([offer({}), month])).toBe(62));
  it('немає з чим порівняти, немає й обіцянки', () => {
    expect(saving([offer({})])).toBeNull();
    expect(saving([offer({ amount: null }), month])).toBeNull();
    expect(saving([offer({ amount: 30 }), month])).toBeNull();
  });
});

describe('пробний час у днях', () => {
  it.each([
    ['day', 3, 1, 3],
    ['week', 1, 1, 7],
    ['week', 2, 1, 14],
    ['month', 1, 1, 30],
    ['day', 1, 7, 7],
    ['empty', 0, 0, 0],
  ] as const)('%s × %s × %s', (unit, value, count, want) => expect(trialDays(unit, value, count)).toBe(want));
});

describe('кнопка й рядок над нею кажуть, що саме станеться', () => {
  it('рік із пробним тижнем', () => {
    const o = offer({ trial: 7 });
    expect(sayBuy(o)).toBe('Спробувати 7 днів безкоштовно');
    expect(sayCharge(o)).toBe('7 днів безкоштовно, далі 8,99 $ на рік. Скасувати можна будь-коли.');
  });
  it('рік без пробного часу', () => {
    expect(sayBuy(offer({}))).toBe('Оформити на рік');
    expect(sayCharge(offer({}))).toBe('8,99 $ на рік. Поновлюється саме, скасувати можна будь-коли.');
  });
  it('місяць', () => {
    const o = offer({ id: 'month', price: '1,99 $', amount: 1.99 });
    expect(sayBuy(o)).toBe('Оформити на місяць');
    expect(sayCharge(o)).toBe('1,99 $ на місяць. Поновлюється саме, скасувати можна будь-коли.');
  });
  it('назавжди', () => {
    const o = offer({ id: 'life', price: '19,99 $', amount: 19.99 });
    expect(sayBuy(o)).toBe('Купити назавжди');
    expect(sayCharge(o)).toBe('19,99 $ один раз. Підписки немає.');
  });
  it('три дні, а не «3 днів»', () => expect(sayBuy(offer({ trial: 3 }))).toBe('Спробувати 3 дні безкоштовно'));
});

describe('нагадування перед першим списанням', () => {
  const ends = Date.UTC(2027, 0, 1, 12);
  it('за два дні до кінця пробного часу', () =>
    expect(renewalOf([own({ trial: true, until: ends })], NOW)).toEqual({ day: toDay('2026-12-30'), last: toDay('2027-01-01') }));
  it('якщо підписку вже скасовано, турбувати нема чого', () =>
    expect(renewalOf([own({ trial: true, until: ends, renews: false })], NOW)).toBeNull());
  it('звичайне поновлення без нагадування', () => expect(renewalOf([own({ until: ends })], NOW)).toBeNull());
  it('день уже минув', () => expect(renewalOf([own({ trial: true, until: NOW + DAY })], NOW)).toBeNull());
});
