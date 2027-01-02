import { lines, wordWidth } from './words';

const D = 'DINish-Bold';

it('рядок ширший за місце переноситься по словах', () => {
  const text = 'Можна бути в Європі ще сімдесят п’ять днів поспіль';
  const rows = lines(text, D, 40, 500);
  expect(rows.length).toBeGreaterThan(1);
  expect(rows.join(' ')).toBe(text);
  for (const row of rows) expect(wordWidth(row, D, 40)).toBeLessThanOrEqual(500);
});

it('короткий рядок лишається одним', () => expect(lines('Їду', D, 40, 500)).toEqual(['Їду']));

it('слово, довше за рядок, не губиться', () => expect(lines('Кам’янець-Подільський', D, 100, 200)).toEqual(['Кам’янець-Подільський']));

it('прийменник не лишається сам у кінці рядка', () => {
  for (let width = 160; width < 700; width += 20)
    for (const row of lines('Рушаю завтра о п’ятій до Польщі з мамою і дітьми', D, 40, width).slice(0, -1))
      expect(row).not.toMatch(/ (о|до|з|і)$/);
});

it('ширина росте разом із розміром і відстанню між літерами', () => {
  expect(wordWidth('Їду', D, 80)).toBeCloseTo(wordWidth('Їду', D, 40) * 2);
  expect(wordWidth('Їду', D, 40, 2)).toBeCloseTo(wordWidth('Їду', D, 40) + 6);
});
