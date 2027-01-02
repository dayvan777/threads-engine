import { type Day, daysInMonth, fromParts, weekday, yearMonth } from '@/lib/dates';
import { flat, wordKey } from '@/lib/fold';

/** Дати так, як їх пишуть на квитках дев'ятьма мовами: цифрами, словами, без року, проміжком «5-12 січня». */
export type FoundDate = {
  at: number;
  end: number;
  day: Day;
  /** На квитку не було ні року, ні дня тижня: рік вибрали ми. */
  guessed: boolean;
};

/** Повні назви місяців після `fold`, скорочення це їхні перші літери. */
const MONTHS = [
  'сичен сичня январ января styczen stycznia january januar januari janner ledna leden januara ianuarie gennaio enero janvier',
  'лютии лютого феврал февраля luty lutego february februar unor unora februara februarie febbraio febrero fevrier',
  'березен березня март марта marzec marca march marz maerz brezen brezna marec marcius martie marzo mars',
  'квитен квитня апрел апреля kwiecien kwietnia april duben dubna aprila aprilis aprilie aprile abril avril',
  'травен травня маи мая maj maja may mai kveten kvetna majus mayo maggio',
  'червен червня июн июня czerwiec czerwca june juni cerven cervna jun juna junius iunie giugno junio juin',
  'липен липня июл июля lipiec lipca july juli cervenec cervence jul jula julius iulie luglio julio juillet',
  'серпен серпня август августа sierpien sierpnia august srpen srpna augusta augusztus agosto aout',
  'вересен вересня сентябр сентября wrzesien wrzesnia september zari septembra szeptember septembrie settembre septiembre septembre',
  'жовтен жовтня октябр октября pazdziernik pazdziernika october oktober rijen rijna oktobra octombrie ottobre octubre octobre',
  'листопад листопада ноябр ноября listopad listopada listopadu november novembra noiembrie novembre noviembre',
  'груден грудня декабр декабря grudzien grudnia december dezember prosinec prosince decembra decembrie dicembre diciembre decembre',
].map((line) => line.split(' '));
/** Початки назв, які частіше щось інше: летовище Дубліна, «Pro», «3 days ago», «uno». */
const NOT_MONTH = new Set(['dub', 'pro', 'set', 'ago', 'uno', 'led', 'mag', 'gen']);
function monthOf(word: string): number | null {
  const key = wordKey(word);
  if (key.length < 3 || NOT_MONTH.has(key)) return null;
  const exact = MONTHS.findIndex((forms) => forms.includes(key));
  const at = exact >= 0 ? exact : MONTHS.findIndex((forms) => forms.some((f) => f.startsWith(key)));
  return at < 0 ? null : at + 1;
}

/** Дні тижня від понеділка: до риски короткі форми, далі повні, від яких годяться й перші три літери. */
const WEEKDAYS = [
  'пн mo pn po lu|понедилок понеделник poniedzialek monday montag pondeli pondelok hetfo luni lunedi lunes lundi',
  'вт wt tu di ut ma|вивторок вторник wtorek tuesday dienstag utery utorok kedd marti martedi martes mardi',
  'ср sr we mi st|середа среда sroda wednesday mittwoch streda szerda miercuri mercoledi miercoles mercredi',
  'чт th do ct st cs|четвер четверг czwartek thursday donnerstag ctvrtek stvrtok csutortok joi giovedi jueves jeudi',
  'пт pt fr pa pi vi|пятниця пятница piatek friday freitag patek piatok pentek vineri venerdi viernes vendredi',
  'сб sb sa so|субота суббота sobota saturday samstag sonnabend szombat sambata sabato sabado samedi',
  'нд вс nd so ne su|недиля воскресене niedziela sunday sonntag nedele nedela vasarnap duminica domenica domingo dimanche',
].map((line) => line.split('|').map((part) => part.split(' ')));
/** «So» німецькою неділя, а чеською субота, тому днів може бути кілька. */
function weekdaysOf(word = ''): number[] {
  const key = wordKey(word);
  return WEEKDAYS.flatMap(([short, full], i) =>
    short.includes(key) || (key.length > 2 && full.some((f) => f.startsWith(key))) ? [i] : [],
  );
}

type Raw = {
  d: number;
  m: number;
  y?: number;
  slash?: true;
  /** Лише «05.01»: схоже і на ціну, тож потрібне підтвердження поруч. */ thin?: true;
};
type Hit = Raw & { at: number; end: number; week: number[] };

const ABC = 'a-zа-я';
const WORD = `([${ABC}]{3,12})(?![${ABC}])\\.?,?`;
const YEAR = `'?(20\\d\\d|\\d\\d)(?!\\d|[:.]\\d)`;
/** Далі не хвіст числа чи години і не рік народження. */
const END = `(?!\\d|[:.]\\d|\\s{0,2}(?:de\\s)?19\\d\\d(?!\\d))`;
const re = (...parts: string[]) => new RegExp(parts.join(''), 'g');

const named = (day: string, word: string, year?: string): Raw[] | null => {
  const m = monthOf(word);
  return m === null ? null : [{ d: +day, m, ...(year && { y: +year }) }];
};
const both = (a: Raw[] | null, b: Raw[] | null) => a && b && [...a, ...b];

/** Від найповнішого запису до найкоротшого: місце, яке вже прочитано, вдруге не читаємо. */
const PATTERNS: [RegExp, (m: RegExpMatchArray) => Raw[] | null][] = [
  // 2027-01-05 · 2027. 01. 05.
  [/(?<![\d./-])(20\d\d)([-./])\s?(\d{1,2})\2\s?(\d{1,2})(?!\d)/g, (m) => [{ y: +m[1], m: +m[3], d: +m[4] }]],
  // 05.01.2027 · 5. 1. 2027 · 05/01/27
  [
    /(?<![\d./-])(\d{1,2})\s?([-./])\s?(\d{1,2})\s?\2\s?(20\d\d|\d\d)(?!\d|[./-]\d)/g,
    (m) => [{ d: +m[1], m: +m[3], y: +m[4], ...(m[2] === '/' && { slash: true }) }],
  ],
  // 2027. január 5.
  [re('(?<!\\d)(20\\d\\d)[.,]?\\s{1,2}', WORD, '\\s{1,2}(\\d{1,2})', END), (m) => named(m[3], m[2], m[1])],
  // 5-12 січня 2027
  [
    re('(?<![\\d.:/])(\\d{1,2})\\.?\\s?-\\s?(\\d{1,2})[.\\s]{0,2}', WORD, `(?:\\s{1,2}${YEAR})?`, END),
    (m) => both(named(m[1], m[3], m[4]), named(m[2], m[3], m[4])),
  ],
  // Jan 5 - 12, 2027
  [
    re(`(?<![${ABC}])`, WORD, `\\s{1,2}(\\d{1,2})\\s?-\\s?(\\d{1,2})(?!\\d|[:.]\\d|\\s?[${ABC}])(?:,?\\s{1,2}(20\\d\\d))?`, END),
    (m) => both(named(m[2], m[1], m[4]), named(m[3], m[1], m[4])),
  ],
  // 5 січня 2027 · 05JAN27 · 5th of January · 5 de enero de 2027
  [
    re(`(?<![\\d.:/,])(\\d{1,2})(?:st|nd|rd|th)?\\.?[\\s-]{0,2}(?:(?:of|de)\\s)?`, WORD, `(?:[\\s-]{0,2}(?:de\\s)?${YEAR})?`, END),
    (m) => named(m[1], m[2], m[3]),
  ],
  // January 5, 2027
  [re(`(?<![${ABC}])`, WORD, `\\s{1,2}(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s{1,2}(20\\d\\d))?`, END), (m) => named(m[2], m[1], m[3])],
  // 05.01
  [
    /(?<![\d.,:/-])(\d{1,2})([./])(\d{2})\.?(?![\d%]|[.,/:-]\d)/g,
    (m) => [{ d: +m[1], m: +m[3], thin: true, ...(m[2] === '/' && { slash: true }) }],
  ],
];

const real = ({ d, m, y = 2028 }: Raw) => m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);

/** Двоцифровий рік: «27» це 2027, «90» це народження, а «30» у «5 Jan 30 kg» узагалі не рік. */
function withYear(h: Raw, now: number): Raw | null {
  if (h.y === undefined) return h;
  if (h.y >= 2000) return h;
  if (Math.abs(h.y + 2000 - now) <= 2) return { ...h, y: h.y + 2000 };
  return h.y < 40 ? { ...h, y: undefined } : null;
}

function collect(text: string, now: number): Hit[] {
  const taken: { at: number; end: number }[] = [];
  const found: Hit[] = [];
  for (const [pattern, take] of PATTERNS) {
    for (const m of text.matchAll(pattern)) {
      const at = m.index;
      const end = at + m[0].length;
      const list = taken.some((h) => at < h.end && h.at < end) ? null : take(m);
      if (!list) continue;
      taken.push({ at, end });
      const before = new RegExp(`([${ABC}']{2,13})[.,]{0,2}\\s{0,2}$`).exec(text.slice(Math.max(0, at - 18), at))?.[1];
      const after = new RegExp(`^[.,]{0,2}\\s?\\(?([${ABC}']{2,13})`).exec(text.slice(end, end + 18))?.[1];
      const week = [...weekdaysOf(before), ...weekdaysOf(after)];
      for (const raw of list) {
        const h = withYear(raw, now);
        if (h) found.push({ ...h, at, end, week });
      }
    }
  }
  return found.sort((a, b) => a.at - b.at);
}

/** Американський запис «01/25/2027»: або інакше не виходить, або так каже день тижня, або інакше вийшло б пів року дороги. */
function american(all: Hit[]): boolean {
  const list = all.filter((h) => h.slash);
  if (list.some(({ d }) => d > 12)) return false;
  const width = (days: Day[]) => Math.max(...days) - Math.min(...days);
  const whole = list.filter((h): h is Hit & { y: number } => h.y !== undefined);
  return (
    list.some(({ m }) => m > 12) ||
    whole.some(({ d, m, y, week }) => week.includes(weekday(fromParts(y, d, m))) && !week.includes(weekday(fromParts(y, m, d)))) ||
    (whole.length > 1 && width(whole.map((h) => fromParts(h.y, h.m, h.d))) > 90 && width(whole.map((h) => fromParts(h.y, h.d, h.m))) <= 31)
  );
}

/** Раніше за рік тому й далі, ніж за півтора року, квитків не тримають: це народження або термін паспорта. */
const BACK = 400;
const AHEAD = 550;
/** Квитки рідко продають більш ніж на десять місяців уперед: така далека дата без року радше щойно минула. */
const SALE = 300;

function guessYear(h: Hit, today: Day, mate?: Day): Day | undefined {
  const { year } = yearMonth(today);
  const all = [-2, -1, 0, 1, 2].filter((n) => real({ ...h, y: year + n })).map((n) => fromParts(year + n, h.m, h.d));
  const byWeek = all.filter((d) => h.week.includes(weekday(d)) && d >= today - BACK && d <= today + AHEAD);
  const days = byWeek.length ? byWeek : all;
  if (mate !== undefined) return days.reduce((a, b) => (Math.abs(b - mate) < Math.abs(a - mate) ? b : a));
  const next = days.find((d) => d >= today);
  const last = days.filter((d) => d < today).at(-1);
  return next === undefined || (last !== undefined && next - today > SALE) ? last : next;
}

const LINK = new RegExp(`^\\s{0,2}(?:-|(?:до|по|to|do|bis|az|until)(?=\\s))\\s{0,2}(?:[${ABC}']{2,13}[.,]{0,2}\\s{1,2})?$`);
const NAMED = /(?:дата|date|data|datum|день|dzien)[\s:-]*$/;
/** Коротке повідомлення без цін і номерів: «їду 5.01 в Польщу, назад 20.01». */
const CHAT = 200;
const NUMBERS = /[€$₴%№#]|(?<![a-zа-я])(?:грн|eur|euro|pln|zl|usd|uah|цина|цена|сума|price|total|cena|версия|version)(?![a-zа-я])/;
/** «05.01  19:36» або «19:36 05.01»: поруч із годиною це дата, а не ціна. */
const CLOCK_AFTER = /^[^\S\n]{1,12}\d{1,2}:\d{2}/;
const CLOCK_BEFORE = /\d{1,2}:\d{2}[^\S\n]{1,3}$/;

export function findDates(source: string, today: Day): FoundDate[] {
  const text = flat(source);
  const raw = collect(text, yearMonth(today).year);
  const swap = american(raw);
  const list = raw.map((h) => (swap && h.slash ? { ...h, d: h.m, m: h.d } : h)).filter(real);
  const linked = (a: Hit | undefined, b: Hit | undefined) => !!a && !!b && (a.at === b.at || LINK.test(text.slice(a.end, b.at)));
  const firm = list.some((h) => !h.thin);
  const chat = !firm && text.length < CHAT && !NUMBERS.test(text);
  const sure = list.filter(
    (h, i) =>
      !h.thin ||
      h.week.length > 0 ||
      linked(h, list[i + 1]) ||
      linked(list[i - 1], h) ||
      CLOCK_AFTER.test(text.slice(h.end, h.end + 18)) ||
      CLOCK_BEFORE.test(text.slice(Math.max(0, h.at - 8), h.at)) ||
      (chat && /[a-zа-я]\s$/.test(text.slice(Math.max(0, h.at - 2), h.at))) ||
      (!firm && NAMED.test(text.slice(Math.max(0, h.at - 12), h.at))),
  );
  const known = sure.map((h) => (h.y === undefined ? undefined : fromParts(h.y, h.m, h.d)));
  return sure.flatMap((h, i) => {
    const mate = linked(h, sure[i + 1]) && known[i + 1] !== undefined ? known[i + 1] : linked(sure[i - 1], h) ? known[i - 1] : undefined;
    const day = (known[i] ??= guessYear(h, today, mate));
    if (day === undefined || day < today - BACK || day > today + AHEAD) return [];
    return [{ at: h.at, end: h.end, day, guessed: h.y === undefined && h.week.length === 0 }];
  });
}
