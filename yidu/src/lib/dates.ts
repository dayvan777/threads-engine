/**
 * Дата як ціле число днів. Ніяких годин і часових поясів: правило 90/180 рахує календарні дні,
 * а перехід на літній час не має права «з'їсти» добу.
 */
export type Day = number;
export type ISODate = string;

const MS = 86_400_000;

export const toDay = (iso: ISODate): Day => {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / MS);
};

export const toISO = (day: Day): ISODate => new Date(day * MS).toISOString().slice(0, 10);

/** Сьогодні за місцевим годинником телефона. */
export const today = (now: Date = new Date()): Day =>
  Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / MS);

/** Той самий день на місцевому годиннику: опівночі або о вказаній годині. */
export const at = (day: Day, hour = 0): Date => {
  const [year, month, date] = toISO(day).split('-').map(Number);
  return new Date(year, month - 1, date, hour);
};

/** 0 понеділок … 6 неділя. День 0 (1970-01-01) був четвергом. */
export const weekday = (day: Day): number => (((day + 3) % 7) + 7) % 7;

export const yearMonth = (day: Day): { year: number; month: number } => {
  const [year, month] = toISO(day).split('-').map(Number);
  return { year, month };
};

export const dayOfMonth = (day: Day): number => Number(toISO(day).slice(8));

export const fromParts = (year: number, month: number, date: number): Day =>
  Math.round(Date.UTC(year, month - 1, date) / MS);

export const daysInMonth = (year: number, month: number): number => new Date(Date.UTC(year, month, 0)).getUTCDate();

export const monthStart = (day: Day): Day => {
  const { year, month } = yearMonth(day);
  return fromParts(year, month, 1);
};

/** Той самий день через n місяців; 30 листопада + 3 місяці це 28 лютого, а не 2 березня. */
export const addMonths = (day: Day, n: number): Day => {
  const { year, month } = yearMonth(day);
  const index = year * 12 + (month - 1) + n;
  const y = Math.floor(index / 12);
  const m = index - y * 12 + 1;
  return fromParts(y, m, Math.min(dayOfMonth(day), daysInMonth(y, m)));
};
