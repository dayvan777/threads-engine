import { COUNTRIES, country } from './countries';

it('звідки їдуть: прийменник і відмінок звучать по-людськи', () => {
  const from = (code: Parameters<typeof country>[0]) => country(code).from;
  expect([from('PL'), from('SK'), from('SI'), from('CH'), from('SE'), from('AT'), from('ES')]).toEqual([
    'з Польщі',
    'зі Словаччини',
    'зі Словенії',
    'зі Швейцарії',
    'зі Швеції',
    'з Австрії',
    'з Іспанії',
  ]);
  expect([from('MT'), from('CY'), from('GB'), from('NL')]).toEqual(['з Мальти', 'з Кіпру', 'з Великої Британії', 'з Нідерландів']);
});

it('коди не повторюються, і в кожної країни є всі форми назви', () => {
  expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(COUNTRIES.length);
  for (const c of COUNTRIES) expect([c.name, c.en, c.to, c.from, c.in].every(Boolean)).toBe(true);
});
