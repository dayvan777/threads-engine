import { type ISODate, toDay, toISO } from './dates';

/** «25122026» → «25.12.2026», поки людина друкує. */
export function formatDateInput(text: string): string {
  if (/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(text)) return text;
  const digits = text.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('.');
}

export function parseDateInput(text: string): ISODate | null {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return toISO(toDay(iso)) === iso ? iso : null;
}

export const isoToInput = (iso: ISODate | undefined): string => (iso ? iso.split('-').reverse().join('.') : '');
