import { amountSize, amountWidth, figure, figureWidth } from './figure';

const phone = { width: 362, height: 160 };

test('усі двозначні числа одного розміру, тож під час прокрутки дат нічого не стрибає', () => {
  const sizes = new Set(['11', '44', '75', '90'].map((n) => figure(n, phone).size));
  expect(sizes.size).toBe(1);
  expect(figure('8', phone).size).toBe(figure('88', phone).size);
});

test('найширше число займає всю ширину і не вилазить за неї', () => {
  const { size } = figure('44', { width: 362, height: 1000 });
  expect(figureWidth('44', size)).toBeLessThanOrEqual(362);
  expect(figureWidth('44', size)).toBeGreaterThan(362 * 0.97);
});

test('тризначне число теж уміщається, а висота блоку лишається та сама', () => {
  const three = figure('124', phone);
  expect(figureWidth('124', three.size)).toBeLessThanOrEqual(362);
  expect(three.box).toBe(figure('24', phone).box);
});

test('на низькому екрані розмір обмежує висота', () => {
  const low = figure('75', { width: 800, height: 100 });
  expect(low.box).toBeLessThanOrEqual(100);
  expect(low.box).toBeGreaterThan(95);
});

test('години й хвилини на всю ширину: двокрапка вузька і цифрам місця не краде', () => {
  const clock = figure('1:20', phone);
  expect(clock.size).toBeGreaterThan(figure('1200', phone).size);
  expect(clock.size * (0.924 * 3 + 0.272 - 0.09 - 0.08)).toBeCloseTo(362, 1);
  expect(clock.box).toBeCloseTo(clock.size * 0.75, 0);
});

test('рядок обрізано рівно по цифрах: зайвого місця згори і знизу немає', () => {
  const f = figure('75', phone);
  const { lineHeight, marginVertical } = f.text;
  expect(Number(lineHeight) + 2 * Number(marginVertical)).toBeCloseTo(f.box, 0);
});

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
