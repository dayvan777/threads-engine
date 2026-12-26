import { type Crossing, CROSSINGS, type Neighbour } from '@/data/crossings';
import type { Direction, Mode } from '@/domain/changes';
import type { LiveReading } from '@/domain/queues';

/**
 * Живі черги з nakordoni.eu за власним ключем людини.
 * Один спільний ключ у застосунку їхні умови забороняють.
 * Написано за публічною документацією v4: https://nakordoni.eu/en/developers/docs/border
 */
const COUNTRY: Record<Neighbour, number> = { PL: 2, SK: 3, HU: 4, RO: 5, MD: 6 };
const TYPE: Record<Mode, number> = { car: 4, bus: 6, foot: 7 };
const UKRAINE = 1;

/** key: ключ не підійшов; country: країна не входить у тариф; limit: вичерпано запити. */
export type NakordoniReason = 'key' | 'country' | 'limit' | 'down';

export class NakordoniError extends Error {
  constructor(readonly reason: NakordoniReason) {
    super(`nakordoni: ${reason}`);
  }
}

const plain = (text: string) =>
  text
    .toLocaleLowerCase('uk')
    .replace(/ł/g, 'l')
    .normalize('NFD')
    // Знаки над латиницею зайві, а «й» та «ї» мають лишитись собою.
    .replace(/([a-z])[\u0300-\u036f]+/g, '$1')
    .normalize('NFC')
    .replace(/[^a-zа-яіїєґ0-9]+/g, ' ')
    .trim();

/** Наш пункт за назвою в чужому списку: збіг назви бодай з одного боку. */
export function matchCrossing(name: string, code: Neighbour): Crossing | undefined {
  const text = ` ${plain(name)} `;
  const has = (part: string) => text.includes(` ${plain(part)} `);
  const own = CROSSINGS.filter((c) => c.country === code);
  return own.find((c) => has(c.ua)) ?? own.find((c) => has(c.foreignLatin) || has(c.foreign));
}

/** Число, зокрема й рядком, не менше нуля. Решта означає, що даних немає. */
const count = (x: unknown): number | null => {
  const n = typeof x === 'string' && x.trim() !== '' ? Number(x) : x;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
};

type Checkpoint = { name?: unknown; wait_min?: unknown; age_min?: unknown; stale?: unknown };

export async function fetchNakordoni({
  key,
  country,
  mode,
  direction,
  now,
  fetcher = fetch,
}: {
  key: string;
  country: Neighbour;
  mode: Mode;
  direction: Direction;
  now: number;
  fetcher?: typeof fetch;
}): Promise<LiveReading[]> {
  const there = COUNTRY[country];
  const path = direction === 'out' ? `${UKRAINE}/${there}` : `${there}/${UKRAINE}`;
  let status = 0;
  let body: { ok?: unknown; data?: { checkpoints?: unknown } } | null = null;
  try {
    const response = await fetcher(`https://nakordoni.eu/api/v4/data/border/${path}/${TYPE[mode]}?lang=uk`, {
      headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
    });
    status = response.status;
    body = await response.json();
  } catch {
    // Немає мережі або відповідь не JSON: розберемось за статусом.
  }
  if (status === 401) throw new NakordoniError('key');
  if (status === 403) throw new NakordoniError('country');
  if (status === 429) throw new NakordoniError('limit');
  const list = body?.data?.checkpoints;
  if (status !== 200 || body?.ok !== true || !Array.isArray(list)) throw new NakordoniError('down');

  return (list as Checkpoint[]).flatMap((p): LiveReading[] => {
    const minutes = count(p.wait_min);
    // Без віку невідомо, чи це не вчорашній замір, тому такий не показуємо.
    const age = count(p.age_min);
    const place = typeof p.name === 'string' ? matchCrossing(p.name, country) : undefined;
    if (!place || minutes === null || age === null || p.stale === true) return [];
    return [{ crossingId: place.id, mode, direction, minutes, at: now - age * 60_000, source: 'nakordoni' }];
  });
}
