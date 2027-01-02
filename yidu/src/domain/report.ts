import { country, type CountryCode } from '@/data/countries';
import { type Day, toDay, toISO } from '@/lib/dates';
import { LIMIT, usedOn, WINDOW } from './schengen';
import { countedDays, countedStays, type Permit, permitsOf, tripEnd, type Traveler, type Trip, tripsOf, tripStart } from './travel';

/** `counted`: скільки з цих днів входить у 90/180. Посвідка чи захист могли діяти не всю поїздку. */
export type ReportRow = { country: CountryCode; start: Day; end: Day | null; days: number; counted: number; rough?: boolean };
/** `papers`: документи, за якими дні не рахуються. */
export type Report = { rows: ReportRow[]; papers: string[]; used: number; left: number; over: number; from: Day; to: Day };

/** Перебування за останні 180 днів: те, що варто мати під рукою на кордоні. */
export function stayReport(trips: readonly Trip[], traveler: Traveler, today: Day): Report {
  const from = today - WINDOW + 1;
  const rows = tripsOf(trips, traveler)
    .filter((t) => tripStart(t) <= today && tripEnd(t, today) >= from)
    .sort((a, b) => tripStart(a) - tripStart(b))
    .map((t) => {
      const start = tripStart(t);
      const end = Math.min(tripEnd(t, today), today);
      return {
        country: t.country,
        start,
        end: t.end === null ? null : tripEnd(t, today),
        days: end - start + 1,
        counted: countedDays(t.country, traveler, { start, end }),
        ...(t.rough && { rough: true }),
      };
    });
  const used = usedOn(
    countedStays(trips, traveler, today)
      .filter((s) => s.start <= today)
      .map((s) => ({ start: s.start, end: Math.min(s.end, today) })),
    today,
  );
  return {
    rows,
    papers: permitsOf(traveler).map(paper),
    used,
    left: Math.max(0, LIMIT - used),
    over: Math.max(0, used - LIMIT),
    from,
    to: today,
  };
}

const KIND = {
  protection: ['Тимчасовий захист', 'Temporary protection'],
  residence: ['Посвідка або віза D', 'Residence permit or D visa'],
} as const;
function paper({ kind, country: code, since, until }: Permit): string {
  const [uk, en] = KIND[kind];
  const [from, to] = [since, until].map((iso) => iso && date(toDay(iso)));
  const term = from && to ? `, ${from} – ${to}` : from ? `, з ${from}` : to ? `, до ${to}` : '';
  return `${uk}, ${country(code).name}${term} / ${en}, ${country(code).en}`;
}

export const date = (day: Day) => toISO(day).split('-').reverse().join('.');
const period = (r: ReportRow) => `${date(r.start)} – ${r.end === null ? 'досі / now' : date(r.end)}`;
export const place = (r: ReportRow) => `${country(r.country).name} / ${country(r.country).en}`;
export const remark = ({ days, counted, rough }: ReportRow) =>
  [
    rough && 'приблизно / approximate',
    counted !== days && (counted === 0 ? 'не рахується / not counted' : `рахується ${counted} / ${counted} counted`),
  ]
    .filter(Boolean)
    .join(', ');

export function reportText(report: Report, traveler: Traveler): string {
  return [
    `${traveler.name}: перебування за 180 днів / Stays in the last 180 days`,
    `${date(report.from)} – ${date(report.to)}`,
    '',
    ...(report.rows.length
      ? report.rows.map((r) => `${place(r)}: ${period(r)}, ${r.days}${remark(r) ? ` (${remark(r)})` : ''}`)
      : ['Поїздок не було / No stays']),
    '',
    `Використано ${report.used} з 90 днів, ${report.over ? `перевищено на ${report.over}` : `лишилось ${report.left}`}.`,
    `Used ${report.used} of 90 days, ${report.over ? `${report.over} over the limit` : `${report.left} left`}.`,
    ...(report.papers.length
      ? ['', 'Дні за цим документом не рахуються / Days covered by this document are not counted:', ...report.papers]
      : []),
    '',
    'Записи веде сам мандрівник. Це не офіційний документ. / Kept by the traveller. Not an official document.',
  ].join('\n');
}
