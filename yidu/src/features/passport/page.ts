import { logoArt, LOGO } from '@/art/logo';
import { patchArt, PATCH } from '@/art/patch';
import { hem } from '@/art/rushnyk';
import { type Art, seamGroup } from '@/art/shape';
import { stitchFit, stitchText } from '@/art/stitch';
import { svgOf } from '@/art/svg';
import { THREAD as C } from '@/art/thread';
import { country } from '@/data/countries';
import { type StyleId, STYLES } from '@/data/embroidery';
import { date, remark, type Report, type ReportRow } from '@/domain/report';
import type { Traveler } from '@/domain/travel';
import { type Day, toDay, yearMonth } from '@/lib/dates';
import { daysWord, MONTHS_SHORT, plural } from '@/lib/uk';

/** Аркуш А4 у пунктах і поля довкола. */
export const SHEET = { width: 595, height: 842, margin: 36 } as const;
const WIDTH = SHEET.width - SHEET.margin * 2;
const INK = '#14213D';
const SUB = '#4C5B78';
const LINE = '#D5DEEC';

export type FontName = 'DINish-Medium' | 'DINish-Bold' | 'DelaGothicOne-Regular';
type Options = {
  /** Якою вишивкою вишито край довідки: та сама, що й на рушнику. */
  embroidery: StyleId;
  /** Шрифти в base64: PDF має виглядати однаково на кожному телефоні. */
  fonts?: Partial<Record<FontName, string>>;
};

const safe = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Англійське слово під українським: прикордонник читає те, що йому ближче. */
const both = (uk: string, en: string) => `${uk}<i lang="en">${en}</i>`;
const svg = (art: readonly Art[], box: { x: number; y: number; width: number; height: number }, width: number, name: string) =>
  svgOf(art, box, { width, height: Math.round(((width * box.height) / box.width) * 10) / 10 }, name);

const BAR = { top: 16, height: 22 } as const;

/** Пів року однією смугою: де було перебування, там пришито клаптик. Не рахується, значить лише контур. */
function strip({ rows, from, to }: Report): string {
  const step = WIDTH / (to - from + 1);
  const x = (day: Day) => Math.round((day - from) * step * 10) / 10;
  const months: string[] = [];
  for (let day = from; day <= to; day++) {
    const { year, month } = yearMonth(day);
    if (toDay(`${year}-${String(month).padStart(2, '0')}-01`) !== day) continue;
    // Підпис біля самого правого краю не вмістився б.
    const label =
      x(day) < WIDTH - 24
        ? `<text x="${x(day) + 4}" y="10" font-size="9" fill="${SUB}">${MONTHS_SHORT[month - 1]}${month === 1 ? ` ${year}` : ''}</text>`
        : '';
    months.push(`<path d="M${x(day)} 2V${BAR.top + BAR.height + 8}" stroke="${LINE}" stroke-width="1"/>${label}`);
  }
  const bars = rows.map((r, i) => {
    const left = x(Math.max(r.start, from));
    const width = Math.max(3, x(Math.min(r.end ?? to, to) + 1) - left - 1);
    const corner = Math.min(4, width / 2);
    const d = `M${left + corner} ${BAR.top}h${width - corner * 2}a${corner} ${corner} 0 0 1 ${corner} ${corner}v${BAR.height - corner * 2}a${corner} ${corner} 0 0 1 -${corner} ${corner}h-${width - corner * 2}a${corner} ${corner} 0 0 1 -${corner} -${corner}v-${BAR.height - corner * 2}a${corner} ${corner} 0 0 1 ${corner} -${corner}Z`;
    const art: Art[] =
      r.counted === 0
        ? [{ d, fill: C.white, stroke: SUB, width: 1.2 }]
        : width > 14
          ? [{ d, fill: C.blue }, seamGroup(d, { fill: C.blue, seam: C.blueSeam, inset: 2.5, width: 1, dash: [3, 2.5] })]
          : [{ d, fill: C.blue }];
    return `<g data-stay="${i}">${inner(art, `s${i}`)}</g>`;
  });
  const height = BAR.top + BAR.height + 8;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}"><path d="M0 ${BAR.top + BAR.height / 2}H${WIDTH}" stroke="${LINE}" stroke-width="6" stroke-linecap="round"/>${months.join('')}${bars.join('')}</svg>`;
}
/** Малюнок без своєї обгортки: для вставки в уже відкритий svg. */
const inner = (art: readonly Art[], name: string) =>
  svgOf(art, { x: 0, y: 0, width: 1, height: 1 }, undefined, name).replace(/^<svg[^>]*>|<\/svg>$/g, '');

const line = (r: ReportRow, i: number) => {
  const { name, en } = country(r.country);
  const note = remark(r);
  return `<tr class="stay"><td class="patch">${svg(patchArt(r.country), PATCH, 30, `p${i}`)}</td><td><b>${safe(name)}</b><i lang="en">${safe(en)}</i></td><td>${date(r.start)}</td><td>${r.end === null ? 'досі / now' : date(r.end)}</td><td class="n"><b>${r.days}</b>${note ? `<i>${note}</i>` : ''}</td></tr>`;
};

const CSS = `*{box-sizing:border-box}
@page{size:A4;margin:${SHEET.margin}pt}
html,body{margin:0;padding:0;background:#fff}
body{width:${WIDTH}px;font:500 12px/1.4 'DINish-Medium',-apple-system,Helvetica,Arial,sans-serif;color:${INK};-webkit-print-color-adjust:exact;print-color-adjust:exact}
svg{display:block}
b,h2{font-family:'DINish-Bold',-apple-system,Helvetica,Arial,sans-serif;font-weight:700}
i{display:block;font-style:normal;font-size:10px;line-height:1.35;color:${SUB}}
h1{font-family:'DelaGothicOne-Regular',-apple-system,Helvetica,Arial,sans-serif;font-weight:400;font-size:28px;line-height:1.15;margin:22px 0 4px;overflow-wrap:anywhere}
h2{font-size:12px;line-height:1.3;margin:0}
p{margin:0}
.head{display:flex;justify-content:space-between;align-items:center;margin-top:14px}
.head div{text-align:right}
.sum{display:flex;align-items:center;gap:18px;margin:20px 0 22px}
.sum b{font-size:16px;line-height:1.3}
.sum p+p{margin-top:8px}
.key{display:flex;gap:18px;margin-top:6px;font-size:10px;color:${SUB}}
.key span{display:flex;align-items:center;gap:6px}
table{width:100%;border-collapse:collapse;margin-top:18px}
th{font-size:10px;line-height:1.35;text-align:left;color:${SUB};font-weight:500;padding:0 10px 6px 0;vertical-align:bottom}
th i{font-size:10px}
td{padding:7px 10px 7px 0;border-top:1px solid ${LINE};vertical-align:middle}
tr{break-inside:avoid;page-break-inside:avoid}
.patch{width:42px}
.n{width:150px;padding-right:0}
.n b{font-size:15px}
.papers,.foot{margin-top:18px;break-inside:avoid;page-break-inside:avoid}
.papers li{margin:2px 0}
.papers ul{margin:4px 0 0;padding-left:14px}
.foot{padding-top:10px;border-top:1px solid ${LINE};font-size:10px;line-height:1.45;color:${SUB}}`;

/** Довідка про поїздки на аркуші А4: українською й англійською, з краєм рушника зверху. */
export function reportPage(report: Report, traveler: Traveler, { embroidery, fonts = {} }: Options): string {
  const edge = hem(STYLES.find((s) => s.id === embroidery) ?? STYLES[0], WIDTH, 3.2);
  const number = String(report.used);
  const { cell } = stitchFit(number, 150, 74);
  const big = stitchText(number, cell);
  const color = report.over ? { face: C.red, edge: C.redEdge } : { face: C.blue, edge: C.blueEdge };
  const width = cell * 0.34;
  const faces = Object.entries(fonts).map(
    ([name, data]) => `@font-face{font-family:'${name}';src:url(data:font/ttf;base64,${data}) format('truetype')}`,
  );
  const left = report.over
    ? both(
        `<b>перевищено на ${report.over} ${daysWord(report.over)}</b>`,
        `${report.over} ${report.over === 1 ? 'day' : 'days'} over the limit`,
      )
    : both(
        `<b>${report.left} ${daysWord(report.left)} ${plural(report.left, 'лишився', 'лишилось', 'лишилось')}</b>`,
        `${report.left} ${report.left === 1 ? 'day' : 'days'} left`,
      );
  const outlined = report.rows.some((r) => r.counted === 0);
  return `<!doctype html><html lang="uk"><head><meta charset="utf-8"><title>Їду: дні 90/180</title><style>${faces.join('')}${CSS}</style></head><body>
${svg(edge.art, { x: 0, y: 0, width: WIDTH, height: edge.height }, WIDTH, 'hem')}
<div class="head">${svg(logoArt({ face: C.yellow, edge: C.yellowEdge, seam: '#9A6A05', button: C.white, buttonEdge: C.whiteEdge, thread: C.blue }), LOGO, 74, 'logo')}<div><h2>Довідка про поїздки</h2><i lang="en">Travel record</i></div></div>
<h1>${safe(traveler.name)}</h1>
<p>Перебування в Шенгені за останні 180 днів, ${date(report.from)} – ${date(report.to)}<i lang="en">Stays in the Schengen area in the last 180 days</i></p>
<div class="sum">${svg(
    [
      { d: big.under, fill: color.edge, opacity: 0.16 },
      { d: big.back, stroke: color.edge, width },
      { d: big.front, stroke: color.face, width },
    ],
    { x: 0, y: 0, width: big.width, height: big.height },
    big.width,
    'big',
  )}<div><p>${both('<b>з 90 днів використано</b>', 'of 90 days used')}</p><p>${left}</p></div></div>
${strip(report)}${outlined ? `<div class="key"><span>${mark(C.blue, C.blue)}рахується / counted</span><span>${mark(C.white, SUB)}не рахується / not counted</span></div>` : ''}
<table><thead><tr><th colspan="2">${both('Країна', 'Country')}</th><th>${both("В'їзд", 'Entry')}</th><th>${both('Виїзд', 'Exit')}</th><th>${both('Днів', 'Days')}</th></tr></thead><tbody>${
    report.rows.map(line).join('') || `<tr><td colspan="5">${both('Поїздок не було', 'No stays')}</td></tr>`
  }</tbody></table>
${report.papers.length ? `<div class="papers"><h2>Документи, за якими дні не рахуються</h2><i lang="en">Documents that exempt days from the count</i><ul>${report.papers.map((p) => `<li>${safe(p)}</li>`).join('')}</ul></div>` : ''}
<div class="foot">Записи веде сам мандрівник у застосунку «Їду». Це не офіційний документ: в'їзди та виїзди реєструє система EES.<i lang="en">Kept by the traveller in the «Їду» app. Not an official document: entries and exits are recorded in the EES.</i></div>
</body></html>`;
}

const mark = (fill: string, stroke: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="10" viewBox="0 0 14 10"><rect x="0.6" y="0.6" width="12.8" height="8.8" rx="2.5" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/></svg>`;
