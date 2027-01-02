import { crossing } from '@/data/crossings';
import type { Direction, Mode, QueueReport } from '@/domain/changes';
import { isObj, isText } from '@/domain/read';
import { rpc, ServerError } from './server';

/** Скільки стоять за словами інших людей. Хибне число сервер відкидає, лише коли телефонів троє, тож показувати треба й people. */
export type CommunityReading = {
  crossingId: string;
  mode: Mode;
  direction: Direction;
  minutes: number;
  /** Скільки телефонів за цим числом. */
  people: number;
  /** Коли надійшов останній звіт. */
  at: number;
};

const atLeast = (x: unknown, min: number): x is number => typeof x === 'number' && Number.isFinite(x) && x >= min;

/** Черги за останні три години. Сервер не відповів: помилка, бо порожній список означає «ніхто не звітував». */
export async function fetchCommunity(mode: Mode, direction: Direction): Promise<CommunityReading[]> {
  const rows = await rpc('queues_now', { mode, direction });
  if (!Array.isArray(rows)) throw new ServerError('not an answer');
  return rows.flatMap((row): CommunityReading[] => {
    if (!isObj(row) || !isText(row.crossing) || !isText(row.latest)) return [];
    const { minutes, people } = row;
    const at = Date.parse(row.latest);
    // Сервер може знати пункт, якого в цій версії застосунку ще немає.
    if (!crossing(row.crossing) || !atLeast(minutes, 0) || !atLeast(people, 1) || !atLeast(at, 0)) return [];
    return [{ crossingId: row.crossing, mode, direction, minutes, people, at }];
  });
}

/**
 * Анонімно ділиться часом, який людина відстояла. device: випадковий id цього телефона, не пов'язаний з людиною.
 * Час звіту ставить сервер, коли його отримає, тому надсилати треба одразу, а не через кілька годин.
 * 'limited': на сьогодні досить. 'down': не вийшло, зокрема й коли сервер не прийняв самих даних.
 */
export async function sendReport(
  { crossingId, mode, direction, minutes }: QueueReport,
  device: string,
): Promise<'ok' | 'limited' | 'down'> {
  const said = await rpc('report_queue', { device, crossing: crossingId, mode, direction, minutes: Math.round(minutes) }).catch(
    () => 'down',
  );
  return said === 'ok' || said === 'limited' ? said : 'down';
}
