import { toDay } from '@/lib/dates';
import { reportHtml, reportText, stayReport } from './report';
import type { Traveler, Trip } from './travel';

const now = toDay('2026-12-25');
const olena: Traveler = { id: 'o', name: 'Олена', child: false, status: { kind: 'visaFree' }, passport: {} };
const trip = (id: string, country: Trip['country'], start: string, end: string | null): Trip => ({ id, travelerIds: ['o'], country, start, end });

it('бере лише поїздки, які торкаються останніх 180 днів і вже почались', () => {
  const report = stayReport(
    [
      trip('old', 'PL', '2026-01-01', '2026-01-10'),
      trip('b', 'DE', '2026-12-01', '2026-12-05'),
      trip('a', 'PL', '2026-09-01', '2026-09-03'),
      trip('future', 'AT', '2027-01-03', '2027-01-10'),
    ],
    olena,
    now,
  );
  expect(report.rows.map((r) => r.country)).toEqual(['PL', 'DE']);
  expect(report.rows.map((r) => r.days)).toEqual([3, 5]);
  expect(report.used).toBe(8);
  expect(report.left).toBe(82);
  expect(report.from).toBe(now - 179);
});

it('поїздку без виїзду рахує до сьогодні', () => {
  const [row] = stayReport([trip('a', 'PL', '2026-12-24', null)], olena, now).rows;
  expect(row).toMatchObject({ end: null, days: 2, counted: 2 });
});

it('позначає дні, які не входять у 90/180', () => {
  const anna: Traveler = { ...olena, status: { kind: 'protection', country: 'DE' } };
  const report = stayReport([trip('a', 'DE', '2026-12-01', '2026-12-05'), trip('b', 'MD', '2026-11-01', '2026-11-02')], anna, now);
  expect(report.rows.map((r) => r.counted)).toEqual([0, 0]);
  expect(report.used).toBe(0);
  expect(reportText(report, anna)).toContain('Німеччина / Germany: 01.12.2026 – 05.12.2026, 5 (не рахується / not counted)');
});

it('захист закінчився посеред поїздки: видно, скільки днів уже рахується', () => {
  const anna: Traveler = { ...olena, status: { kind: 'protection', country: 'DE', until: '2026-12-03' } };
  const report = stayReport([trip('a', 'DE', '2026-12-01', '2026-12-05')], anna, now);
  expect(report).toMatchObject({ used: 2, rows: [{ days: 5, counted: 2 }] });
  expect(reportText(report, anna)).toContain('01.12.2026 – 05.12.2026, 5 (рахується 2 / 2 counted)');
  expect(reportHtml(report, anna)).toContain('5 <small>рахується 2 / 2 counted</small>');
});

it('текст читається і українською, і англійською', () => {
  const text = reportText(stayReport([trip('a', 'PL', '2026-09-01', '2026-09-03')], olena, now), olena);
  expect(text).toContain('Олена');
  expect(text).toContain('Польща / Poland: 01.09.2026 – 03.09.2026, 3');
  expect(text).toContain('Used 3 of 90 days');
});

it("ім'я не може зламати документ", () => {
  const html = reportHtml(stayReport([], olena, now), { ...olena, name: '<b>"Оля" & Ко</b>' });
  expect(html).toContain('&lt;b&gt;&quot;Оля&quot; &amp; Ко&lt;/b&gt;');
  expect(html).not.toContain('<b>"Оля"');
});
