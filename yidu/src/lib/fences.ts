import { isRunningInExpoGo, requireOptionalNativeModule } from 'expo';
import { crossing } from '@/data/crossings';
import { arm, type Fences, onFence, RADIUS, readFences } from '@/domain/fences';
import type { Place } from '@/domain/scan';
import { type Store, useStore } from '@/state/store';
import { today } from './dates';
import { notifyNow } from './notify';
import { storage } from './storage';

/** Expo Go не працює у тлі, а в збірці модулів може не бути: тоді просто не стежимо. */
export const FENCES: boolean =
  !isRunningInExpoGo() && requireOptionalNativeModule('ExpoLocation') !== null && requireOptionalNativeModule('ExpoTaskManager') !== null;
const location = () => require('expo-location') as typeof import('expo-location');

/** use: лише поки застосунок відкрито. rough: завжди, але приблизно. Щоб помітити кордон із кишені, треба always. */
export type Leave = 'ask' | 'use' | 'rough' | 'always' | 'denied';

const TASK = 'yidu-border';
const KEY = 'yidu-fences';
const MIN = 60_000;

/** Події й нові зони стають у чергу: інакше двадцять одночасних записів затерли б один одного. */
let line: Promise<unknown> = Promise.resolve();
const inLine = <R>(job: () => Promise<R>): Promise<R> => {
  const mine = line.then(job);
  line = mine.catch(() => {});
  return mine;
};
const read = async (): Promise<Fences> => readFences(await storage.getItem(KEY));
const write = (state: Fences) => storage.setItem(KEY, JSON.stringify(state));

/** Записи людини. Застосунок міг прокинутись щойно, тож чекаємо, доки їх прочитано з диска. */
const records = () =>
  new Promise<Store | null>((resolve) => {
    const now = useStore.getState();
    if (now.ready || now.lost) return resolve(now.ready ? now : null);
    const done = (s: Store | null) => (stop(), clearTimeout(timer), resolve(s));
    const stop = useStore.subscribe((s) => (s.ready || s.lost) && done(s.ready ? s : null));
    const timer = setTimeout(done, 5000, null);
  });

/** Де телефон просто зараз. На подію у тлі iPhone дає секунд десять, тому довго не чекаємо. */
async function whereNow(): Promise<Place | null> {
  const { Accuracy, getCurrentPositionAsync, getLastKnownPositionAsync } = location();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const patience = new Promise<null>((resolve) => (timer = setTimeout(resolve, 5000, null)));
  const spot =
    (await getLastKnownPositionAsync({ maxAge: 2 * MIN }).catch(() => null)) ??
    (await Promise.race([getCurrentPositionAsync({ accuracy: Accuracy.Balanced }).catch(() => null), patience]));
  clearTimeout(timer);
  return spot && { lat: spot.coords.latitude, lon: spot.coords.longitude };
}

type Body = { data: { eventType: number; region: { identifier?: string } } | null; error: unknown };

async function hear({ data, error }: Body): Promise<void> {
  const id = data?.region.identifier;
  if (error || !data || !id) return;
  const kind = data.eventType === location().GeofencingEventType.Enter ? 'enter' : 'exit';
  const state = await read();
  // Після перезапуску iPhone згадує всі зони разом. Те, що вже знаємо, далі не йде.
  if ((kind === 'enter') === id in state.inside) return;
  const s = await records();
  if (!s || !s.settings.autoCross || s.settings.sample) return;
  const me = s.travelers.find((t) => t.id === s.activeId) ?? s.travelers[0];
  if (!me) return;
  const { state: next, say } = onFence(
    state,
    { id, kind, at: Date.now(), place: await whereNow() },
    { trips: s.trips, me, today: today(), queue: s.queue },
  );
  await write(next);
  if (say) await notifyNow(say);
}

// Оголошуємо разом із модулем: у тлі iPhone запускає застосунок без жодного екрана, і питати вже нікого.
if (FENCES)
  (require('expo-task-manager') as typeof import('expo-task-manager')).defineTask<Body['data']>(TASK, (body) => inLine(() => hear(body)));

/** За чим стежити. Порожній список вимикає. Повертає, чи телефон погодився. */
export const setZones = (ids: string[]): Promise<boolean> =>
  inLine(async () => {
    const { hasStartedGeofencingAsync, startGeofencingAsync, stopGeofencingAsync } = location();
    const [state, on] = await Promise.all([read(), hasStartedGeofencingAsync(TASK)]);
    if (ids.length === 0) {
      if (on) await stopGeofencingAsync(TASK);
      // Разом із зонами зникає й те, біля яких пунктів людина бувала.
      await storage.removeItem(KEY);
      return true;
    }
    if (on && ids.join() === state.zones.join()) return true;
    await write(arm(state, ids, Date.now()));
    await startGeofencingAsync(
      TASK,
      ids.flatMap((id) => {
        const c = crossing(id);
        return c ? [{ identifier: id, latitude: c.lat, longitude: c.lon, radius: RADIUS, notifyOnEnter: true, notifyOnExit: true }] : [];
      }),
    );
    return true;
  }).catch(() => false);

/** Місце, яке телефон і так пам'ятає: щоб вибрати найближчі пункти, точність не потрібна. */
export const lastPlace = (): Promise<Place | null> =>
  location()
    .getLastKnownPositionAsync()
    .then(
      (spot) => spot && { lat: spot.coords.latitude, lon: spot.coords.longitude },
      () => null,
    );

export async function getLeave(): Promise<Leave> {
  const { getBackgroundPermissionsAsync, getForegroundPermissionsAsync } = location();
  const [use, always] = await Promise.all([getForegroundPermissionsAsync(), getBackgroundPermissionsAsync()]);
  // З приблизним місцем iPhone за зонами не стежить.
  if (always.granted) return use.ios?.accuracy === 'reduced' ? 'rough' : 'always';
  return use.granted ? 'use' : use.canAskAgain ? 'ask' : 'denied';
}

/** Перше питання: місце під час користування. */
export const askUse = (): Promise<Leave> =>
  location()
    .requestForegroundPermissionsAsync()
    .then(getLeave)
    .catch(() => 'denied');
/** Друге, окремо: завжди. Якщо людина вже відмовила, iPhone мовчить, і лишається 'use'. */
export const askAlways = (): Promise<Leave> =>
  location()
    .requestBackgroundPermissionsAsync()
    .then(getLeave)
    .catch(() => 'use');
