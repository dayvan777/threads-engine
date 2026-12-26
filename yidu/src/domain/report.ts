import { country, type CountryCode } from '@/data/countries';
import { type Day, toISO } from '@/lib/dates';
import { LIMIT, usedOn, WINDOW } from './schengen';
import { countedDays, countedStays, tripEnd, type Traveler, type Trip, tripsOf, tripStart } from './travel';

/** `counted`: скільки з цих днів входить у 90/180. Посвідка чи захист могли діяти не всю поїздку. */
export type ReportRow = { country: CountryCode; start: Day; end: Day | null; days: number; counted: number };
export type Report = { rows: ReportRow[]; used: number; left: number; from: Day; to: Day };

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
      };
    });
  const used = usedOn(
    countedStays(trips, traveler, today)
      .filter((s) => s.start <= today)
      .map((s) => ({ start: s.start, end: Math.min(s.end, today) })),
    today,
  );
  return { rows, used, left: Math.max(0, LIMIT - used), from, to: today };
}

const date = (day: Day) => toISO(day).split('-').reverse().join('.');
const period = (r: ReportRow) => `${date(r.start)} – ${r.end === null ? 'досі / now' : date(r.end)}`;
const place = (r: ReportRow) => `${country(r.country).name} / ${country(r.country).en}`;
const remark = ({ days, counted }: ReportRow) =>
  counted === days ? null : counted === 0 ? 'не рахується / not counted' : `рахується ${counted} / ${counted} counted`;

export function reportText(report: Report, traveler: Traveler): string {
  return [
    `${traveler.name}: перебування за 180 днів / Stays in the last 180 days`,
    `${date(report.from)} – ${date(report.to)}`,
    '',
    ...(report.rows.length
      ? report.rows.map((r) => `${place(r)}: ${period(r)}, ${r.days}${remark(r) ? ` (${remark(r)})` : ''}`)
      : ['Поїздок не було / No stays']),
    '',
    `Використано ${report.used} з 90 днів, лишилось ${report.left}.`,
    `Used ${report.used} of 90 days, ${report.left} left.`,
    '',
    'Записи веде сам мандрівник. Це не офіційний документ. / Kept by the traveller. Not an official document.',
  ].join('\n');
}

const safe = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Сторінка А4 для PDF. */
export function reportHtml(report: Report, traveler: Traveler): string {
  const rows = report.rows
    .map(
      (r) =>
        `<tr><td>${safe(place(r))}</td><td>${date(r.start)}</td><td>${r.end === null ? 'досі / now' : date(r.end)}</td><td>${r.days}${remark(r) ? ` <small>${remark(r)}</small>` : ''}</td></tr>`,
    )
    .join('');
  return `<!doctype html><html lang="uk"><head><meta charset="utf-8"><style>
@page{size:A4;margin:22mm 18mm}
body{font:12pt/1.45 -apple-system,Helvetica,Arial,sans-serif;color:#0D1411;margin:0}
h1{font-size:22pt;line-height:1.15;margin:0 0 2mm}
p{margin:0 0 3mm}
.sub,small{color:#55605A}
.big{font-size:30pt;font-weight:700;margin:8mm 0 0;line-height:1.1}
table{width:100%;border-collapse:collapse;margin:8mm 0}
th{font-size:9pt;text-align:left;color:#55605A;font-weight:600}
th,td{padding:2.6mm 3mm 2.6mm 0;border-bottom:.3mm solid #D5DAD6;vertical-align:top}
.foot{font-size:9pt;color:#55605A}
</style></head><body>
<h1>${safe(traveler.name)}</h1>
<p class="sub">Перебування за останні 180 днів / Stays in the last 180 days<br>${date(report.from)} – ${date(report.to)}</p>
<p class="big">${report.used} / 90</p>
<p class="sub">Використано днів, лишилось ${report.left} / Days used, ${report.left} left</p>
<table><thead><tr><th>Країна / Country</th><th>В'їзд / Entry</th><th>Виїзд / Exit</th><th>Днів / Days</th></tr></thead><tbody>${
    rows || '<tr><td colspan="4">Поїздок не було / No stays</td></tr>'
  }</tbody></table>
<p class="foot">Записи веде сам мандрівник у застосунку «Їду». Це не офіційний документ. Офіційні дані про в'їзди та виїзди має система EES.<br>Kept by the traveller in the Yidu app. Not an official document. Official entry and exit records are held in the EES.</p>
</body></html>`;
}
