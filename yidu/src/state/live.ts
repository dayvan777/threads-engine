import { useEffect } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { crossing, type Neighbour } from '@/data/crossings';
import type { Direction, Mode } from '@/domain/changes';
import { LIVE_FRESH, type LiveReading } from '@/domain/queues';
import { secret } from '@/lib/secret';
import { fetchCommunity } from '@/live/community';
import { fetchGranica } from '@/live/granica';
import { fetchNakordoni, NakordoniError, type NakordoniReason } from '@/live/nakordoni';
import { SERVER } from '@/live/server';

const MINUTE = 60_000;
const KEY = 'nakordoni-key';
const COUNTRIES: Neighbour[] = ['PL', 'SK', 'HU', 'RO', 'MD'];
/** Безкоштовний тариф дає 200 запитів на добу, польський сервіс оновлюється 8 разів на добу. */
const EVERY = { nakordoni: 20 * MINUTE, granica: 45 * MINUTE, community: 5 * MINUTE };
/** Хто не відповів, того питаємо раніше, але не щохвилини. */
const RETRY = 5 * MINUTE;
/** Браузер не пускає сторінку до цих сервісів, тому їхні дані є лише в застосунку. Свій сервер відповідає всюди. */
export const LIVE_AVAILABLE = process.env.EXPO_OS !== 'web';

/** Коли і про що питали востаннє. */
type AskedAt = Record<string, number>;
const slot = (country: Neighbour, mode: Mode, direction: Direction) => `${country}:${mode}:${direction}`;
/** Польський сервіс віддає легкові й автобуси разом. */
const POLISH = 'granica';
const spoken = (mode: Mode, direction: Direction) => `people:${mode}:${direction}`;

type Ask = { mode: Mode; direction: Direction; now: number; askedAt: AskedAt; hasKey: boolean; hasServer: boolean };

/** Кого варто спитати зараз. */
export function neededUpdates({ mode, direction, now, askedAt, hasKey, hasServer }: Ask): {
  countries: Neighbour[];
  polish: boolean;
  people: boolean;
} {
  const due = (name: string, every: number) => now - (askedAt[name] ?? 0) >= every;
  return {
    countries: hasKey ? COUNTRIES.filter((code) => due(slot(code, mode, direction), EVERY.nakordoni)) : [],
    polish: direction === 'in' && mode !== 'foot' && due(POLISH, EVERY.granica),
    people: hasServer && due(spoken(mode, direction), EVERY.community),
  };
}

type Live = {
  key: string | null;
  readings: LiveReading[];
  askedAt: AskedAt;
  loading: boolean;
  /** Чому немає даних від Nakordoni; null: усе гаразд. */
  problem: NakordoniReason | null;
  /** Польський сервіс цього разу не відповів. */
  polishDown: boolean;
};

export const useLive = create<Live>(() => ({ key: null, readings: [], askedAt: {}, loading: false, problem: null, polishDown: false }));

export async function setLiveKey(value: string | null) {
  const key = value?.trim() || null;
  useLive.setState((s) => ({
    key,
    problem: null,
    readings: s.readings.filter((r) => r.source !== 'nakordoni'),
    askedAt: Object.fromEntries(Object.entries(s.askedAt).filter(([name]) => !COUNTRIES.some((code) => name.startsWith(`${code}:`)))),
  }));
  await (key ? secret.set(KEY, key) : secret.remove(KEY));
}

const stamp = (askedAt: AskedAt, names: string[], at: number): AskedAt => ({
  ...askedAt,
  ...Object.fromEntries(names.map((name) => [name, at])),
});

let running = 0;
/** Час ставимо ще до відповіді, тож другий такий самий запит слідом не піде. */
async function request(names: string[], now: number, ask: () => Promise<void>) {
  running++;
  useLive.setState((s) => ({ loading: true, askedAt: stamp(s.askedAt, names, now) }));
  await ask();
  running--;
  useLive.setState({ loading: running > 0 });
}

/** Що сказати, якщо відмов кілька: спершу те, з чим людина може щось зробити. */
const REASONS: NakordoniReason[] = ['key', 'limit', 'down', 'country'];

async function askNakordoni(key: string, countries: Neighbour[], mode: Mode, direction: Direction, now: number) {
  const results = await Promise.allSettled(countries.map((country) => fetchNakordoni({ key, country, mode, direction, now })));
  const replies = countries.map((country, i) => {
    const r = results[i];
    if (r.status === 'fulfilled') return { country, readings: r.value, reason: null };
    return { country, readings: [], reason: r.reason instanceof NakordoniError ? r.reason.reason : ('down' as const) };
  });
  useLive.setState((s) => {
    // Поки йшла відповідь, ключ відключили або замінили.
    if (s.key !== key) return {};
    const answered = new Set(replies.filter((r) => r.reason === null).map((r) => r.country));
    const mine = (r: LiveReading) => r.source === 'nakordoni' && r.mode === mode && r.direction === direction;
    const readings = [
      ...s.readings.filter((r) => now - r.at <= LIVE_FRESH && !(mine(r) && answered.has(crossing(r.crossingId)!.country))),
      ...replies.flatMap((r) => r.readings),
    ];
    const reason = REASONS.find((x) => replies.some((r) => r.reason === x)) ?? null;
    // Країна, яка мовчить або не входить у тариф, не біда, поки є дані з інших. Ключ і ліміт стосуються всіх.
    const minor = (reason === 'down' || reason === 'country') && readings.some(mine);
    const silent = replies.filter((r) => r.reason === 'down').map((r) => slot(r.country, mode, direction));
    return { readings, problem: minor ? null : reason, askedAt: stamp(s.askedAt, silent, now - EVERY.nakordoni + RETRY) };
  });
}

async function askGranica(now: number) {
  const reply = await fetchGranica(now).catch(() => null);
  useLive.setState((s) => {
    if (!reply) return { polishDown: true, askedAt: stamp(s.askedAt, [POLISH], now - EVERY.granica + RETRY) };
    const answered = new Set(reply.answered);
    return {
      polishDown: false,
      readings: [...s.readings.filter((r) => !(r.source === 'granica' && answered.has(r.crossingId))), ...reply.readings],
    };
  });
}

async function askPeople(mode: Mode, direction: Direction) {
  const heard = await fetchCommunity(mode, direction).catch(() => null);
  // Сервер мовчить: те, що вже відомо, лишається, поки свіже.
  if (!heard) return;
  const same = (r: LiveReading) => r.source === 'community' && r.mode === mode && r.direction === direction;
  useLive.setState((s) => ({
    readings: [...s.readings.filter((r) => !same(r)), ...heard.map((r) => ({ ...r, source: 'community' as const }))],
  }));
}

export async function refreshLive(mode: Mode, direction: Direction) {
  const { key, askedAt } = useLive.getState();
  const now = Date.now();
  const { countries, polish, people } = neededUpdates({ mode, direction, now, askedAt, hasKey: key !== null, hasServer: SERVER !== null });
  await Promise.all([
    LIVE_AVAILABLE &&
      key !== null &&
      countries.length > 0 &&
      request(
        countries.map((code) => slot(code, mode, direction)),
        now,
        () => askNakordoni(key, countries, mode, direction, now),
      ),
    LIVE_AVAILABLE && polish && request([POLISH], now, () => askGranica(now)),
    people && request([spoken(mode, direction)], now, () => askPeople(mode, direction)),
  ]);
}

/** Оновлює черги, поки відкрито екран кордону. */
export function useLiveUpdates(mode: Mode, direction: Direction) {
  const key = useLive((s) => s.key);
  useEffect(() => {
    if (!LIVE_AVAILABLE && !SERVER) return;
    const update = () => void refreshLive(mode, direction);
    update();
    const timer = setInterval(update, MINUTE);
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && update());
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [mode, direction, key]);
}

if (LIVE_AVAILABLE) void secret.get(KEY).then((key) => key && useLive.setState({ key }));
