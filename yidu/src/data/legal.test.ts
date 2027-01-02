import { legal } from './legal';

const all = (id: string) => JSON.stringify(legal(id));

it('кожна адреса, до якої звертається застосунок, названа в політиці', () => {
  const fs = require('fs');
  const root = `${require('path').resolve('.')}/src/live`;
  const code: string = fs
    .readdirSync(root)
    .filter((f: string) => !f.includes('.test.'))
    .map((f: string) => fs.readFileSync(`${root}/${f}`, 'utf8'))
    .join('\n');
  const hosts = new Set([...code.matchAll(/https:\/\/([a-z0-9.-]+)/g)].map((m) => m[1].replace(/^(www|api)\./, '')));
  expect(hosts.size).toBeGreaterThan(1);
  for (const host of hosts) expect(all('privacy')).toContain(host);
});

it('політика каже про все, до чого застосунок просить доступ', () => {
  for (const word of ['Фото', 'Місце', 'Сповіщення', 'App Store']) expect(all('privacy')).toContain(word);
});

it('політика каже, що робиться з файлом Хронології', () => {
  expect(all('privacy')).toMatch(/Хронологія Google Карт\.[^"]*лише місце й час[^"]*не зберігає[^"]*не надсилає/);
});

it("політика каже, що телефон пам'ятає про місце і коли забуває", () => {
  expect(all('privacy')).toMatch(
    /Місце\.[^"]*запише поїздку[^"]*Маршрут[^"]*не записує[^"]*країну[^"]*пункти[^"]*коло[^"]*Вимкнеш[^"]*забуде/,
  );
});

it('політика каже, що квиток читає сам телефон, а копія зникає', () => {
  expect(all('privacy')).toMatch(/Квитки\.[^"]*сам телефон[^"]*стирає[^"]*не зберігає/);
});

it('політика каже, хто бачить дні для рідних і як їх забрати', () => {
  const said = all('privacy');
  expect(said).toMatch(/код/i);
  expect(said).toMatch(/Стерти всі дані[^"]*із сервера/);
});

it('умови називають правила підписки', () => {
  for (const word of ['поновлюється', 'скасувати', 'повернення коштів', 'stdeula']) expect(all('terms').toLowerCase()).toContain(word);
});

it('умови не продають того, що безкоштовне: платний лише запис усіх знайдених поїздок одразу', () => {
  expect(all('terms')).toMatch(/Плюс додає [^"]*усіх знайдених поїздок одразу/);
});

it('іншого документа немає', () => expect(legal('rule90')).toBeUndefined());
