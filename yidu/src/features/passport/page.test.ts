import { stayReport } from '@/domain/report';
import type { Traveler, Trip } from '@/domain/travel';
import { toDay } from '@/lib/dates';
import { reportPage } from './page';

const now = toDay('2026-12-25');
const olena: Traveler = { id: 'o', name: 'Олена', child: false, status: { kind: 'visaFree' }, passport: {} };
const trip = (id: string, country: Trip['country'], start: string, end: string | null, more: Partial<Trip> = {}): Trip => ({
  id,
  travelerIds: ['o'],
  country,
  start,
  end,
  ...more,
});
const page = (trips: Trip[], who = olena, more: Partial<Parameters<typeof reportPage>[2]> = {}) =>
  reportPage(stayReport(trips, who, now), who, { embroidery: 'naddnipro', ...more });
const count = (html: string, part: string) => html.split(part).length - 1;

it('кожна поїздка має рядок і смужку на шкалі', () => {
  const html = page([trip('a', 'PL', '2026-09-01', '2026-09-03'), trip('b', 'DE', '2026-12-01', '2026-12-05')]);
  expect(count(html, '<tr class="stay"')).toBe(2);
  expect(count(html, 'data-stay=')).toBe(2);
  for (const text of [
    'Польща',
    'Poland',
    '01.09.2026',
    '03.09.2026',
    'з 90 днів використано',
    'of 90 days used',
    '82 дні лишилось',
    '82 days left',
  ])
    expect(html).toContain(text);
});

it('поруч із днями видно, що не рахується і що записано приблизно', () => {
  const anna: Traveler = { ...olena, status: { kind: 'protection', country: 'DE', until: '2026-12-03' } };
  const html = page([trip('a', 'DE', '2026-12-01', '2026-12-05'), trip('b', 'PL', '2026-11-01', '2026-11-02', { rough: true })], anna);
  expect(html).toContain('рахується 2 / 2 counted');
  expect(html).toContain('приблизно / approximate');
  expect(html).toContain('Тимчасовий захист, Німеччина, до 03.12.2026');
});

it('шрифти їдуть усередині сторінки: на папері вони ті самі, що й на екрані', () => {
  expect(page([])).not.toContain('@font-face');
  const html = page([], olena, { fonts: { 'DINish-Medium': 'AAEC' } });
  expect(html).toContain("@font-face{font-family:'DINish-Medium';src:url(data:font/ttf;base64,AAEC)");
});

it('без поїздок так і каже, а числа порожніми не лишаються', () => {
  const html = page([]);
  expect(html).toContain('Поїздок не було');
  expect(html).not.toMatch(/NaN|undefined|null/);
});

it("ім'я не може зламати документ", () => {
  const html = page([], { ...olena, name: '<b>"Оля" & Ко</b>' });
  expect(html).toContain('&lt;b&gt;&quot;Оля&quot; &amp; Ко&lt;/b&gt;');
  expect(html).not.toContain('<b>"Оля"');
});
