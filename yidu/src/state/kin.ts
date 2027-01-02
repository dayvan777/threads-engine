import { useEffect, useMemo } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { pack, type Shared, shareable, type SharedTrip, unpack } from '@/domain/kin';
import { isObj, isText, list as listOf } from '@/domain/read';
import { type Day, today, toISO } from '@/lib/dates';
import { newId } from '@/lib/id';
import { secret } from '@/lib/secret';
import { storage } from '@/lib/storage';
import { readKinCode } from '@/live/code';
import { type FamilyLink, fetchLink, newLink, publish, withdraw } from '@/live/links';
import { SERVER } from '@/live/server';
import { useToday } from './hooks';
import { useStore } from './store';

/** Рідні з іншого телефона. live: дні приходять самі. still: знімок, поки не надішлють новий код. */
export type Kin = {
  id: string;
  kind: 'live' | 'still';
  /** Лишається, навіть коли доступ забрали: інакше незрозуміло, хто це був. */
  name: string;
  /** null: доступ забрали, і дні з цього телефона стерто. */
  shared: Shared | null;
};

/** Кому й що показую я. link є, лише коли є сервер. */
type Mine = { who: string[]; link: FamilyLink | null; sent: string | null; sentAt: number };

type KinState = { list: Kin[]; mine: Mine | null; busy: boolean };
export const useKin = create<KinState>(() => ({ list: [], mine: null, busy: false }));

const KEY = 'yidu-kin';
const MINE = 'kin-mine';
/** Адреса, яку ще треба прибрати з сервера: коли стирали дані, зв'язку не було. */
const LEAVE = 'kin-leave';
const keyOf = (id: string) => `kin-${id}`;
const EVERY = 10 * 60_000;
/** Стільки живе код, якщо застосунок більше не відкривають. Кожне надсилання починає строк спочатку. */
const DAYS = 200;
/** Раз на тиждень надсилаємо й без змін, щоб строк не вийшов. */
const RENEW = 7 * 24 * 3_600_000;

/** Адреса і ключ живого коду: лише в пам'яті й у зв'язці ключів. */
const links = new Map<string, { id: string; key: string }>();
const askedAt = new Map<string, number>();

const keep = () => {
  const { list, mine } = useKin.getState();
  const saved = {
    list: list.map((k) => ({ ...k, shared: k.shared && pack(k.shared) })),
    mine: mine && { who: mine.who, sent: mine.sent, sentAt: mine.sentAt },
  };
  return storage.setItem(KEY, JSON.stringify(saved)).catch(() => {});
};
const set = (next: Partial<KinState>) => {
  useKin.setState(next);
  return keep();
};
const nameOf = (shared: Shared) => shared.people.map((p) => p.name).join(', ');

const readSecret = async (name: string): Promise<{ id: string; key: string; owner?: string } | null> => {
  try {
    const x: unknown = JSON.parse((await secret.get(name)) ?? 'null');
    return isObj(x) && isText(x.id) && isText(x.key) ? { id: x.id, key: x.key, ...(isText(x.owner) && { owner: x.owner }) } : null;
  } catch {
    return null;
  }
};
const readOwn = async (name: string): Promise<FamilyLink | null> => {
  const link = await readSecret(name);
  return link?.owner ? { ...link, owner: link.owner } : null;
};

/** Записів немає, а ключ від мого коду є: застосунок видаляли. Стирали дані, отже, й рідним їх показувати годі. */
async function forgetOld(): Promise<void> {
  const link = await readOwn(MINE);
  if (link && (await withdraw(link)) === 'ok') await secret.remove(MINE);
}

export async function wakeKin(): Promise<void> {
  const left = await readOwn(LEAVE);
  if (left && (await withdraw(left)) === 'ok') await secret.remove(LEAVE);
  let saved: unknown = null;
  try {
    const text = await storage.getItem(KEY);
    if (text === null) return forgetOld();
    saved = JSON.parse(text);
  } catch {
    // Запис не читається: рідних додадуть кодом ще раз.
  }
  if (!isObj(saved)) return;
  links.clear();
  const found = listOf(saved.list).flatMap((x): Kin[] => {
    if (!isObj(x) || !isText(x.id) || !isText(x.name)) return [];
    return [{ id: x.id, name: x.name, kind: x.kind === 'live' ? 'live' : 'still', shared: unpack(x.shared) }];
  });
  for (const { id, kind } of found) {
    const link = kind === 'live' ? await readSecret(keyOf(id)) : null;
    if (link) links.set(id, link);
  }
  const link = await readOwn(MINE);
  const mine = isObj(saved.mine) ? saved.mine : null;
  useKin.setState({
    list: found,
    mine: mine && {
      who: listOf(mine.who).filter(isText),
      link,
      sent: isText(mine.sent) ? mine.sent : null,
      sentAt: typeof mine.sentAt === 'number' ? mine.sentAt : 0,
    },
  });
}

export const DEMO = 'demo';
/** Приклад рідних: у вигаданої родини теж є хтось на іншому телефоні. */
export function demoKin(now: Day): Kin {
  const iso = (offset: number) => toISO(now + offset);
  const trip = (country: SharedTrip['country'], start: number, end: number | null) => ({
    country,
    start: iso(start),
    end: end === null ? null : iso(end),
  });
  return {
    id: DEMO,
    kind: 'live',
    name: 'Мама',
    shared: {
      at: Date.now(),
      people: [
        {
          name: 'Мама',
          child: false,
          status: { kind: 'visaFree' },
          passport: { expires: iso(1700) },
          trips: [trip('IT', -128, -97), trip('PL', -5, 6)],
        },
      ],
    },
  };
}

/** Рідні на екрані: у прикладі це вигадана мама, поки не додали когось справжнього. */
export function useKinList(): Kin[] {
  const list = useKin((s) => s.list);
  const sample = useStore((s) => s.settings.sample);
  const day = useToday();
  return useMemo(() => (sample && !list.length ? [demoKin(day)] : list), [sample, list, day]);
}

export type Meeting =
  { kind: 'found'; shared: Shared; link: { id: string; key: string } | null } | { kind: 'unknown' | 'gone' | 'down' | 'broken' };

/** Хто за цим кодом. Нічого ще не додає: спершу людина бачить, чиї це дні. */
export async function meetKin(text: string): Promise<Meeting> {
  const code = readKinCode(text);
  if (!code) return { kind: 'unknown' };
  if (code.kind === 'still') return { kind: 'found', shared: code.shared, link: null };
  const { id, key } = code;
  const reply = await fetchLink(id, key);
  if (typeof reply === 'string') return { kind: reply };
  const shared = unpack(reply.payload);
  return shared ? { kind: 'found', shared, link: { id, key } } : { kind: 'broken' };
}

export async function acceptKin({ shared, link }: Extract<Meeting, { kind: 'found' }>): Promise<string> {
  const { list } = useKin.getState();
  const name = nameOf(shared);
  // Той самий живий код або новий знімок тих самих людей: оновлюємо, а не додаємо двійника.
  const known = list.find((k) => (link ? links.get(k.id)?.id === link.id : k.kind === 'still' && k.name === name));
  const id = known?.id ?? newId();
  if (link) {
    links.set(id, link);
    askedAt.set(id, Date.now());
    await secret.set(keyOf(id), JSON.stringify(link));
  }
  const kin: Kin = { id, name, shared, kind: link ? 'live' : 'still' };
  await set({ list: known ? list.map((k) => (k.id === id ? kin : k)) : [...list, kin] });
  return id;
}

export async function dropKin(id: string): Promise<void> {
  links.delete(id);
  askedAt.delete(id);
  await secret.remove(keyOf(id));
  await set({ list: useKin.getState().list.filter((k) => k.id !== id) });
}

export async function refreshKin({ force = false } = {}): Promise<void> {
  if (!SERVER) return;
  const due = useKin.getState().list.filter((k) => links.has(k.id) && (force || Date.now() - (askedAt.get(k.id) ?? 0) >= EVERY));
  if (!due.length) return;
  useKin.setState({ busy: true });
  await Promise.all(
    due.map(async ({ id }) => {
      const link = links.get(id)!;
      askedAt.set(id, Date.now());
      const reply = await fetchLink(link.id, link.key);
      // Немає зв'язку: показуємо останнє відоме, а число з нього однаково рахується на сьогодні.
      if (reply === 'down' || reply === 'broken') return;
      const shared = reply === 'gone' ? null : unpack(reply.payload);
      if (reply !== 'gone' && !shared) return;
      await set({ list: useKin.getState().list.map((k) => (k.id === id ? { ...k, shared, name: shared ? nameOf(shared) : k.name } : k)) });
    }),
  );
  useKin.setState({ busy: false });
}

/** Показує мої дні рідним. Без `who` лише оновлює те, що вже показую. */
export async function shareDays(who?: string[]): Promise<Awaited<ReturnType<typeof publish>>> {
  const before = useKin.getState().mine;
  const { travelers, trips, settings } = useStore.getState();
  // Вигаданих людей із прикладу нікому не надсилаємо.
  if (settings.sample || !(who ?? before)) return 'ok';
  const people = travelers.map((t) => t.id).filter((id) => (who ?? before!.who).includes(id));
  if (!people.length) return stopSharing();
  const now = Date.now();
  const shared = shareable({ travelers, trips }, people, today(), now);
  // Час відправлення сам по собі не новина.
  const mark = JSON.stringify(pack({ ...shared, at: 0 }));
  if (!SERVER) {
    await set({ mine: { who: people, link: null, sent: mark, sentAt: now } });
    return 'ok';
  }
  if (before?.link && before.sent === mark && now - before.sentAt < RENEW) return 'ok';
  const link = before?.link ?? newLink();
  if (!before?.link) await secret.set(MINE, JSON.stringify(link));
  const said = await publish(link, pack(shared), DAYS);
  const sent = said === 'ok' ? { sent: mark, sentAt: now } : { sent: null, sentAt: 0 };
  await set({ mine: { who: people, link, ...sent } });
  return said;
}

/** Забирає доступ. Поки сервер не підтвердив, вважаємо, що код іще діє. */
export async function stopSharing(): Promise<'ok' | 'down'> {
  const { mine } = useKin.getState();
  if (mine?.link && (await withdraw(mine.link)) === 'down') return 'down';
  await secret.remove(MINE);
  await set({ mine: null });
  return 'ok';
}

/** Людина стерла свої дані: рідні, ключі й запис на сервері зникають разом із ними. */
export async function resetKin(): Promise<void> {
  const link = useKin.getState().mine?.link;
  if (link && (await withdraw(link)) === 'down') await secret.set(LEAVE, JSON.stringify(link));
  await Promise.all([...links.keys()].map((id) => secret.remove(keyOf(id))));
  links.clear();
  askedAt.clear();
  await secret.remove(MINE);
  await set({ list: [], mine: null, busy: false });
}

/** Поки застосунок відкритий: свіже від рідних і свої зміни рідним. */
export function useKinSync() {
  useEffect(() => {
    void wakeKin().then(() => refreshKin());
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshKin();
    });
    let timer: ReturnType<typeof setTimeout>;
    const stop = useStore.subscribe((s, before) => {
      if (s.trips === before.trips && s.travelers === before.travelers) return;
      clearTimeout(timer);
      timer = setTimeout(() => void shareDays(), 2_000);
    });
    return () => {
      app.remove();
      stop();
      clearTimeout(timer);
    };
  }, []);
}
