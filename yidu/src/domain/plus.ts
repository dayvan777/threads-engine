import { REGIONS, type StyleId } from '@/data/embroidery';

/** Вишивки краю, звідки рід. Порожньо, коли теми для нього ще немає. */
export const regionStyles = (region: string | null): readonly StyleId[] => REGIONS.find((r) => r.name === region)?.styles ?? [];

/** Перша вишивка: відкрита всім, поки людина не вибрала свій край. */
export const FIRST: StyleId = 'naddnipro';

/** Свій край ніколи не продаємо: платні лише решта вишивок. */
export function canSew(id: StyleId, region: string | null, plus: boolean): boolean {
  if (plus || id === FIRST) return true;
  const own = regionStyles(region);
  return own.includes(id) || (region !== null && own.length === 0);
}
