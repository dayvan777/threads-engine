import type { Day } from '@/lib/dates';
import type { Shot } from './stays';

export type Place = { lat: number; lon: number };
/** Знімок до того, як спитали місце: питати його найдовше, тому питаємо не в усіх. */
export type Snap = { id: string; at: number };

/** Звідки беруться знімки: з телефона або з прикладу. */
export type Library = {
  /** Знімки від `from` до `to`, не включно. */
  list: (from: number, to: number) => Promise<Snap[]>;
  locate: (id: string) => Promise<Place | null>;
};

export type Step = {
  /** Який день щойно переглянуто. */
  day: Day;
  /** Скільки шляху позаду, від 0 до 1. */
  done: number;
  /** Знімки цього дня, у яких є місце. */
  shots: Shot[];
};

type Options = { since: Day; today: Day; signal?: AbortSignal; onStep?: (step: Step) => void };

const DAY_MS = 86_400_000;
/** Стільки днів читаємо за раз. */
const SLICE = 30;
/** Скільки днів переглядаємо водночас. */
const HANDS = 8;
/** Де в межах дня шукати місце: ранок, вечір і двічі між ними. Цього досить, щоб не пропустити країну дорогою. */
const TARGETS = [0, 1, 1 / 3, 2 / 3];
/** Скільки сусідніх знімків спитати, якщо в цього місця немає. */
const TRIES = 6;

/** Кілька місць за день. Знімок без місця заміняємо сусіднім: у надісланих фото його часто немає. */
async function sample(snaps: readonly Snap[], locate: Library['locate']): Promise<Shot[]> {
  const asked = new Set<number>();
  const shots: Shot[] = [];
  for (const target of TARGETS) {
    const middle = Math.round(target * (snaps.length - 1));
    let tries = TRIES;
    for (let step = 0; step < snaps.length && tries > 0; step++) {
      const i = middle + (step % 2 ? (step + 1) / 2 : -step / 2);
      if (!snaps[i] || asked.has(i)) continue;
      asked.add(i);
      tries--;
      const place = await locate(snaps[i].id).catch(() => null);
      if (!place) continue;
      shots.push({ at: snaps[i].at, ...place });
      break;
    }
  }
  return shots.sort((a, b) => a.at - b.at);
}

/** Іде від сьогодні в минуле. Якщо спинили, віддає те, що вже знайшлось. */
export async function scan(library: Library, { since, today, signal, onStep }: Options): Promise<Shot[]> {
  const found: Shot[] = [];
  const first = since - 1;
  const total = today + 2 - first;
  for (let to = today + 2; to > first && !signal?.aborted; to -= SLICE) {
    const from = Math.max(first, to - SLICE);
    const byDay = new Map<Day, Snap[]>();
    for (const snap of await library.list(from * DAY_MS, to * DAY_MS)) {
      const day = Math.floor(snap.at / DAY_MS);
      const same = byDay.get(day);
      if (same) same.push(snap);
      else byDay.set(day, [snap]);
    }
    const days = [...byDay.keys()].sort((a, b) => b - a);
    const ready = new Map<Day, Shot[]>();
    let next = 0;
    let told = 0;
    const work = async () => {
      while (next < days.length && !signal?.aborted) {
        const day = days[next++];
        ready.set(
          day,
          await sample(
            byDay.get(day)!.sort((a, b) => a.at - b.at),
            library.locate,
          ),
        );
        // Розповідаємо по порядку, хоч дивимось кілька днів водночас.
        while (told < days.length && ready.has(days[told]) && !signal?.aborted) {
          const on = days[told++];
          const shots = ready.get(on)!;
          found.push(...shots);
          onStep?.({ day: on, done: (today + 2 - on) / total, shots });
        }
      }
    };
    await Promise.all(Array.from({ length: HANDS }, work));
    if (!signal?.aborted) onStep?.({ day: from, done: (today + 2 - from) / total, shots: [] });
  }
  return found;
}
