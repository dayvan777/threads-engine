import { SHAPES } from '@/data/shapes';
import { bounds } from '@/art/shape';
import { countryAt } from './where';

test.each([
  ['Краків', 50.06, 19.94, 'PL'],
  ['Перемишль', 49.78, 22.77, 'PL'],
  ['Відень', 48.21, 16.37, 'AT'],
  ['Братислава', 48.15, 17.11, 'SK'],
  ['Рим', 41.9, 12.5, 'IT'],
  ['Валлетта', 35.9, 14.51, 'MT'],
  ['Вадуц', 47.14, 9.52, 'LI'],
  ['Люксембург', 49.61, 6.13, 'LU'],
  ['Барселона', 41.39, 2.17, 'ES'],
  ['Кишинів', 47.01, 28.86, 'MD'],
  ['Стамбул', 41.01, 28.96, 'TR'],
  ['Тбілісі', 41.72, 44.79, 'GE'],
])('%s', (_, lat, lon, code) => expect(countryAt(lat, lon)).toBe(code));

test.each([
  ['Львів', 49.84, 24.03],
  ['Донецьк', 48.0, 37.8],
  ['Сімферополь', 44.95, 34.1],
  ['Севастополь', 44.6, 33.52],
  ['Керч', 45.35, 36.47],
])('%s це Україна', (_, lat, lon) => expect(countryAt(lat, lon)).toBe('UA'));

test('посеред моря і за межами мапи країни немає', () => {
  expect(countryAt(43.5, 34)).toBeNull();
  expect(countryAt(40.7, -74)).toBeNull();
});

test('місто на самому березі знаходить найближчу країну', () => {
  // Контур узбережжя спрощено, тож набережна може опинитись за ним.
  expect(countryAt(40.63, 22.935)).toBe('GR');
  expect(countryAt(54.4, 18.67)).toBe('PL');
});

test('кожен силует лежить у своєму полі 100×100', () => {
  for (const [code, d] of Object.entries(SHAPES)) {
    const b = bounds(d);
    expect([code, b.x >= -0.1 && b.y >= -0.1 && b.x + b.width <= 100.1 && b.y + b.height <= 100.1]).toEqual([code, true]);
    expect([code, Math.max(b.width, b.height) > 97]).toEqual([code, true]);
  }
});
