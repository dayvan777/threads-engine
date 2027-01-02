import { toDay } from '@/lib/dates';
import { reportText, stayReport } from './report';
import type { Traveler, Trip } from './travel';

const now = toDay('2026-12-25');
const olena: Traveler = { id: 'o', name: 'Олена', child: false, status: { kind: 'visaFree' }, passport: {} };
const trip = (id: string, country: Trip['country'], start: string, end: string | null): Trip => ({
  id,
  travelerIds: ['o'],
  country,
  start,
  end,
});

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
});

it('приблизні дати так і названо', () => {
  const report = stayReport([{ ...trip('a', 'PL', '2026-09-01', '2026-09-03'), rough: true }], olena, now);
  expect(reportText(report, olena)).toContain('01.09.2026 – 03.09.2026, 3 (приблизно / approximate)');
});

it('текст читається і українською, і англійською', () => {
  const text = reportText(stayReport([trip('a', 'PL', '2026-09-01', '2026-09-03')], olena, now), olena);
  expect(text).toContain('Олена');
  expect(text).toContain('Польща / Poland: 01.09.2026 – 03.09.2026, 3');
  expect(text).toContain('Used 3 of 90 days');
});

it('документ, за яким дні не рахуються, названо обома мовами', () => {
  const anna: Traveler = {
    ...olena,
    status: { kind: 'residence', country: 'PL' },
    earlier: [{ kind: 'protection', country: 'DE', since: '2022-03-15', until: '2026-10-10' }],
  };
  const text = reportText(stayReport([], anna, now), anna);
  expect(text).toContain('Посвідка або віза D, Польща / Residence permit or D visa, Poland');
  expect(text).toContain('Тимчасовий захист, Німеччина, 15.03.2022 – 10.10.2026 / Temporary protection, Germany');
  expect(reportText(stayReport([], olena, now), olena)).not.toContain('Польща');
});

it('перевищення не ховається за нулем', () => {
  const report = stayReport([trip('a', 'PL', '2026-09-20', null)], olena, now);
  expect(report).toMatchObject({ used: 97, left: 0, over: 7 });
  expect(reportText(report, olena)).toContain('7 over the limit');
});
