import { REGIONS, STYLES } from '@/data/embroidery';
import { type Data, defaultSettings, type QueueReport, type Settings } from './changes';
import { isDate, isObj, isText, list, MODES, oneOf, readPocket, readTraveler, readTrip } from './read';

const VERSION = 1;

export const toBackup = (data: Data, now: Date): string =>
  JSON.stringify({ app: 'yidu', version: VERSION, exportedAt: now.toISOString(), data }, null, 2);

export type Restored = { ok: true; data: Data } | { ok: false; reason: 'format' | 'version' | 'broken' };

const readReport = (x: unknown): QueueReport | null => {
  if (!isObj(x) || !isText(x.crossingId) || typeof x.minutes !== 'number' || typeof x.at !== 'number') return null;
  const mode = oneOf(x.mode, MODES);
  return mode ? { crossingId: x.crossingId, mode, direction: x.direction === 'in' ? 'in' : 'out', minutes: x.minutes, at: x.at } : null;
};

const readSettings = (x: unknown): Settings => {
  const s = isObj(x) ? x : {};
  const flag = (key: keyof Settings) => (typeof s[key] === 'boolean' ? (s[key] as boolean) : (defaultSettings[key] as boolean));
  return {
    appearance: oneOf(s.appearance, ['system', 'light', 'dark']) ?? defaultSettings.appearance,
    mode: oneOf(s.mode, MODES) ?? defaultSettings.mode,
    direction: s.direction === 'in' ? 'in' : 'out',
    limitReminders: flag('limitReminders'),
    passportReminders: flag('passportReminders'),
    haptics: flag('haptics'),
    sounds: flag('sounds'),
    embroidery: STYLES.find((e) => e.id === s.embroidery)?.id ?? defaultSettings.embroidery,
    region: REGIONS.find((r) => r.name === s.region)?.name ?? null,
    autoCross: flag('autoCross'),
    autoWrite: flag('autoWrite'),
    phoneOf: isText(s.phoneOf) ? s.phoneOf : null,
    shareWaits: typeof s.shareWaits === 'boolean' ? s.shareWaits : null,
    sample: flag('sample'),
    remindersAsked: flag('remindersAsked'),
    wroteFor: typeof s.wroteFor === 'string' ? s.wroteFor : null,
    greenCard: isDate(s.greenCard) ? s.greenCard : null,
    reviewAsked: isDate(s.reviewAsked) ? s.reviewAsked : null,
  };
};

const present = <V>(x: V | null): x is V => x !== null;

/** Дані з невідомого файлу або зі старої версії: беремо лише те, що має сенс. */
export function readData(x: unknown): Data | null {
  if (!isObj(x)) return null;
  const travelers = list(x.travelers).map(readTraveler).filter(present);
  if (travelers.length === 0) return null;
  const people = new Set(travelers.map((t) => t.id));
  const checks: Data['checks'] = {};
  if (isObj(x.checks)) for (const [id, items] of Object.entries(x.checks)) checks[id] = list(items).filter(isText);
  // Очікування лежить там, де у звіті тривалість; 0 означає, що черга була невідома.
  const queue = isObj(x.queue) ? readReport({ ...x.queue, minutes: x.queue.expected ?? 0, at: x.queue.startedAt }) : null;
  return {
    travelers,
    activeId: isText(x.activeId) && people.has(x.activeId) ? x.activeId : travelers[0].id,
    trips: list(x.trips)
      .map((t) => readTrip(t, people))
      .filter(present),
    checks,
    reports: list(x.reports).map(readReport).filter(present),
    queue: queue && {
      crossingId: queue.crossingId,
      mode: queue.mode,
      direction: queue.direction,
      startedAt: queue.at,
      ...(queue.minutes > 0 && { expected: queue.minutes }),
    },
    pocket: readPocket(x.pocket, people),
    settings: readSettings(x.settings),
  };
}

export function parseBackup(text: string): Restored {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'format' };
  }
  if (!isObj(raw) || raw.app !== 'yidu' || typeof raw.version !== 'number') return { ok: false, reason: 'format' };
  if (raw.version > VERSION) return { ok: false, reason: 'version' };
  const data = readData(raw.data);
  return data ? { ok: true, data } : { ok: false, reason: 'broken' };
}
