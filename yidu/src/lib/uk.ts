import { type Day, dayOfMonth, weekday, yearMonth } from './dates';

/** Українська множина: 1 день, 2 дні, 5 днів, 21 день. */
export function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = Math.abs(n) % 10;
  const mod100 = Math.abs(n) % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export const daysWord = (n: number) => plural(n, 'день', 'дні', 'днів');
export const days = (n: number) => `${n} ${daysWord(n)}`;

export const MONTHS = [
  'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
  'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень',
];
export const MONTHS_OF = [
  'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
  'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня',
];
export const MONTHS_SHORT = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
export const WEEKDAYS_SHORT = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'нд'];
export const WEEKDAYS = ['понеділок', 'вівторок', 'середа', 'четвер', "п'ятниця", 'субота', 'неділя'];
/** Коли: у п'ятницю. */
export const WEEKDAYS_ON = [
  'у понеділок', 'у вівторок', 'у середу', 'у четвер', "у п'ятницю", 'у суботу', 'у неділю',
];

export const capitalize = (s: string) => (s ? s[0].toLocaleUpperCase('uk') + s.slice(1) : s);

export const dayMonth = (day: Day) => `${dayOfMonth(day)} ${MONTHS_OF[yearMonth(day).month - 1]}`;
export const dayMonthYear = (day: Day) => `${dayMonth(day)} ${yearMonth(day).year}`;
export const dayMonthShort = (day: Day) => `${dayOfMonth(day)} ${MONTHS_SHORT[yearMonth(day).month - 1]}`;
/** Рік лише тоді, коли він відрізняється від поточного. */
export const dayMonthSmart = (day: Day, now: Day) =>
  yearMonth(day).year === yearMonth(now).year ? dayMonth(day) : dayMonthYear(day);
export const weekdayShort = (day: Day) => WEEKDAYS_SHORT[weekday(day)];

export function dateRange(start: Day, end: Day): string {
  if (start === end) return dayMonth(start);
  const a = yearMonth(start);
  const b = yearMonth(end);
  if (a.year !== b.year) return `${dayMonthYear(start)} – ${dayMonthYear(end)}`;
  if (a.month !== b.month) return `${dayMonth(start)} – ${dayMonth(end)}`;
  return `${dayOfMonth(start)}–${dayMonth(end)}`;
}

/** Проміжок без року: для місць, де рік видно поруч. */
export function dateSpan(start: Day, end: Day): string {
  const a = yearMonth(start);
  const b = yearMonth(end);
  if (start === end) return dayMonth(start);
  return a.year === b.year && a.month === b.month ? `${dayOfMonth(start)}–${dayMonth(end)}` : `${dayMonth(start)} – ${dayMonth(end)}`;
}

/** Те саме, але з роком, коли він відрізняється від поточного. */
export function dateRangeSmart(start: Day, end: Day, now: Day): string {
  const { year } = yearMonth(start);
  const text = dateRange(start, end);
  return year === yearMonth(end).year && year !== yearMonth(now).year ? `${text} ${year}` : text;
}

/** Дати, записані з пам'яті, так і називаємо: від них залежить рахунок. */
export const roughly = (rough: boolean | undefined, dates: string): string => (rough ? `приблизно ${dates}` : dates);

export function relativeDay(day: Day, now: Day): string {
  const d = day - now;
  if (d === 0) return 'сьогодні';
  if (d === 1) return 'завтра';
  if (d === -1) return 'вчора';
  return d > 0 ? `через ${days(d)}` : `${days(-d)} тому`;
}

export function duration(minutes: number): string {
  const m = Math.round(minutes);
  if (m <= 0) return 'без черги';
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (h === 0) return `${rest} хв`;
  return rest === 0 ? `${h} год` : `${h} год ${rest} хв`;
}

export function agoMinutes(minutes: number): string {
  const m = Math.floor(minutes);
  if (m < 1) return 'щойно';
  if (m < 60) return `${m} хв тому`;
  if (m < 60 * 24) return `${Math.floor(m / 60)} год тому`;
  return `${days(Math.floor(m / (60 * 24)))} тому`;
}

/** Таймер: 1:05, 1:02:05. */
export function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** Година за годинником телефона: 09:05. */
export function clockTime(at: number): string {
  const d = new Date(at);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Нерозривні пробіли: число не відривається від слова, прийменник не висить у кінці рядка. */
export const glue = (text: string): string =>
  text
    .replace(/(?<=^|[\s(«])([а-яіїєґ]{1,2}) /gi, '$1\u00A0')
    .replace(/(\d) (?=[а-яіїєґ])/gi, '$1\u00A0')
    .replace(/год (?=\d)/g, 'год\u00A0')
    .replace(/ (?=–)/g, '\u00A0')
    .replace(/(\d)–(?=\d)/g, '$1\u2060–\u2060');
