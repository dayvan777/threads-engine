import { amountSize, amountWidth } from './figure';

describe('очікування на всю картку: «1 год 25 хв»', () => {
  const card = 322;
  it('коротке показання більше за довге, але жодне не вилазить за картку', () => {
    const short = amountSize('25 хв', card);
    const long = amountSize('12 год 30 хв', card);
    expect(short).toBeGreaterThan(long);
    expect(amountWidth('12 год 30 хв', long)).toBeLessThanOrEqual(card);
    expect(amountWidth('12 год 30 хв', amountSize('12 год 30 хв', 279))).toBeLessThanOrEqual(279);
  });
  it('поки цифр стільки ж, розмір не міняється', () => {
    expect(new Set(['1 год 11 хв', '1 год 48 хв', '2 год 35 хв'].map((t) => amountSize(t, card))).size).toBe(1);
  });
  it('слова замість числа теж уміщаються', () => {
    expect(amountWidth('без черги', amountSize('без черги', card))).toBeLessThanOrEqual(card);
    expect(amountWidth('Немає даних', amountSize('Немає даних', card))).toBeLessThanOrEqual(card);
  });
});
