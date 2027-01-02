import { isRunningInExpoGo, requireOptionalNativeModule } from 'expo';
import type { LocationObject, LocationRegion } from 'expo-location';
import { crossing } from '@/data/crossings';
import {
  arm,
  dismiss as sayNo,
  type FenceContext,
  type FenceEvent,
  type Fences,
  type Fix,
  isNews,
  LEASH,
  onFence,
  type Outcome,
  readFences,
} from '@/domain/fences';
import { ownerOf, pocketOf, pocketWord } from '@/domain/pocket';
import type { Place } from '@/domain/scan';
import { apart, RADIUS } from '@/domain/zones';
import { useAsk } from '@/state/ask';
import { pickData, saved, type Store, useStore } from '@/state/store';
import { today } from './dates';
import { notifyAt, notifyNow, withdraw } from './notify';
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
/** На подію у тлі iPhone дає секунд десять, тож місця чекаємо половину. Коли застосунок відкрито, поспішати нікуди. */
const HURRY = 5000;
const CALM = 20_000;

/** Події й нові зони стають у чергу: інакше двадцять одночасних записів затерли б один одного. */
let line: Promise<unknown> = Promise.resolve();
const inLine = <R>(job: () => Promise<R>): Promise<R> => {
  const mine = line.then(job);
  line = mine.catch(() => {});
  return mine;
};
const read = async (): Promise<Fences> => readFences(await storage.getItem(KEY));

/** Скільки «ні» ще чекають своєї черги. Доти питання на екран не вертаємо, хоч у пам'яті воно ще є. */
let refusals = 0;
const show = ({ ask }: Pick<Fences, 'ask'>) => void (refusals === 0 && useAsk.setState({ ask }));
function write(state: Fences): Promise<void> {
  show(state);
  return storage.setItem(KEY, JSON.stringify(state));
}

/** Записи людини. Застосунок міг прокинутись щойно, тож чекаємо, доки їх прочитано з диска. */
const records = () =>
  new Promise<boolean>((resolve) => {
    const now = useStore.getState();
    if (now.ready || now.lost) return resolve(now.ready);
    const done = (ready: boolean) => (stop(), clearTimeout(timer), resolve(ready));
    const stop = useStore.subscribe((s) => (s.ready || s.lost) && done(s.ready));
    const timer = setTimeout(done, 5000, false);
  });

/** null: стежити не просили, або на екрані приклад із вигаданими людьми. */
function contextOf(s: Store): FenceContext | null {
  const me = ownerOf(s);
  if (!s.settings.autoCross || s.settings.sample || !me) return null;
  const { trips, queue, reports } = s;
  return { trips, me, today: today(), queue, write: s.settings.autoWrite, used: reports.map((r) => r.crossingId) };
}

/** Від'ємну похибку iPhone дає тоді, коли місця насправді не знає. */
const fix = (spot: LocationObject | null): Fix | null => {
  const acc = spot?.coords.accuracy ?? 0;
  return spot && acc >= 0 ? { lat: spot.coords.latitude, lon: spot.coords.longitude, acc: acc / 1000 } : null;
};

/** Коло, яке телефон щойно лишив. */
function behind(state: Fences, { id, kind }: Omit<FenceEvent, 'place'>): (Place & { radius: number; at: number }) | null {
  const c = crossing(id);
  return kind !== 'exit' ? null : c ? { ...c, radius: RADIUS, at: state.inside[id]?.at ?? 0 } : state.leash;
}

/** Де телефон просто зараз. Місце всередині кола, з якого він щойно вийшов, уже застаріле. */
async function whereNow(state: Fences, event: Omit<FenceEvent, 'place'>): Promise<Fix | null> {
  const { Accuracy, getCurrentPositionAsync, getLastKnownPositionAsync } = location();
  const left = behind(state, event);
  const last = await getLastKnownPositionAsync().catch(() => null);
  const old = fix(last);
  const gone = left !== null && old !== null && apart(left, old) * 1000 > left.radius;
  if (last && old && event.at - last.timestamp <= 2 * MIN && (!left || gone)) return old;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const patience = new Promise<null>((resolve) => (timer = setTimeout(resolve, event.kind === 'look' ? CALM : HURRY, null)));
  const now = await Promise.race([getCurrentPositionAsync({ accuracy: Accuracy.Balanced }).catch(() => null), patience]);
  clearTimeout(timer);
  // Свіжого немає. Давніше годиться, лише якщо телефон побачив його вже після того, як вийшов із кола.
  return fix(now) ?? (gone && last && last.timestamp > left.at ? old : null);
}

const circle = (identifier: string, { lat, lon }: Place, radius: number): LocationRegion => ({
  identifier,
  latitude: lat,
  longitude: lon,
  radius,
  notifyOnEnter: true,
  notifyOnExit: true,
});

/**
 * Ставить усі кола разом: пункти й повідець. Окремої задачі для повідця не заводимо: iPhone тримає кола одним
 * списком на застосунок, і expo-location, переставляючи одну задачу, стирає кола всіх.
 */
async function start(state: Fences): Promise<void> {
  const zones = state.zones.flatMap((id) => {
    const c = crossing(id);
    return c ? [circle(id, c, RADIUS)] : [];
  });
  try {
    await location().startGeofencingAsync(TASK, [...zones, ...(state.leash ? [circle(LEASH, state.leash, state.leash.radius)] : [])]);
  } catch (error) {
    // Телефон не дав. Запам'ятовуємо, що кіл немає, тоді наступного разу поставимо їх наново.
    await write({ ...state, zones: [] });
    throw error;
  }
}

/** Виконує те, що вирішила domain/fences. Спершу записи й диск, тоді сповіщення: воно не обіцяє того, чого нема. */
async function decide(state: Fences, event: Omit<FenceEvent, 'place'>): Promise<Outcome | null> {
  const place = await whereNow(state, event);
  // Записи беремо після місця: доки телефон його шукав, людина могла поставити штамп сама.
  const store = useStore.getState();
  const context = contextOf(store);
  if (!context) return null;
  let out = onFence(state, { ...event, place }, context);
  let wrote = false;
  if (out.write) {
    const before = pickData(store);
    store.recordPocket([context.me.id], out.write);
    wrote = await saved();
    if (!wrote) {
      // На диску немає місця: за хвилину такий запис зник би. Повертаємо, як було, і питаємо людину.
      useStore.getState().restore(before);
      out = onFence(state, { ...event, place }, { ...context, write: false });
    }
  }
  await write(out.state).catch(() => {});
  const open = event.kind === 'look';
  const tell = async () => {
    if (out.drop) await withdraw('fence-pass');
    // Чергу вже позаду, і питати, чи її засікти, пізно.
    if (event.kind === 'exit' && event.id !== LEASH) await withdraw('fence-near');
    if (out.later) await notifyAt(out.later.word, out.later.at);
    const after = useStore.getState();
    // Застосунок відкрито: питання й записане людина бачить на екрані, без сповіщення.
    if (open) return;
    if (wrote && out.write && pocketOf(after)) await notifyNow(pocketWord(after, out.write, context.me.id));
    else if (out.say) await notifyNow(out.say);
  };
  const outside = async () => {
    if (wrote && !open) await (require('@/state/outside') as typeof import('@/state/outside')).refreshOutside();
  };
  // Одне одного не чекають і не валять: якщо час скінчиться, встигне якнайбільше.
  await Promise.allSettled([...(out.arm && !open ? [start(out.state)] : []), tell(), outside()]);
  return out;
}

type Body = { data: { eventType: number; region: LocationRegion } | null; error: unknown };

async function hear({ data, error }: Body): Promise<void> {
  const id = data?.region?.identifier;
  if (error || !data || !id) return;
  const event = {
    id,
    kind: data.eventType === location().GeofencingEventType.Enter ? ('enter' as const) : ('exit' as const),
    at: Date.now(),
  };
  const state = await read();
  // Після кожного переставляння iPhone згадує всі кола разом. Те, що вже знаємо, далі не йде.
  if (!isNews(state, event) || !(await records()) || !contextOf(useStore.getState())) return;
  // Подія про коло, якого вже не мало б бути. Якщо нове тоді не стало, стане тепер.
  if (id === LEASH && !isMine(state, data.region)) await start(state).catch(() => {});
  else await decide(state, event);
}
/** iPhone тримає координати з тією ж точністю, що й ми, а радіус може й підрізати. */
const isMine = ({ leash }: Fences, { latitude, longitude }: LocationRegion) =>
  leash !== null && Math.abs(leash.lat - latitude) < 1e-6 && Math.abs(leash.lon - longitude) < 1e-6;

// Оголошуємо разом із модулем: у тлі iPhone запускає застосунок без жодного екрана, і питати вже нікого.
if (FENCES)
  (require('expo-task-manager') as typeof import('expo-task-manager')).defineTask<Body['data']>(TASK, (body) => inLine(() => hear(body)));

const stop = async () => {
  const { hasStartedGeofencingAsync, stopGeofencingAsync } = location();
  if (await hasStartedGeofencingAsync(TASK)) await stopGeofencingAsync(TASK);
};

/**
 * Людина відкрила застосунок: дивимось, у якій вона країні, і переставляємо кола.
 * Без дозволу «Завжди» кіл не тримаємо, лише дивимось. Повертає пункти, за якими стежимо, або null, якщо телефон не дав.
 */
export const watch = (always: boolean): Promise<string[] | null> =>
  inLine(async () => {
    const state = await read();
    show(state);
    if (!(await records())) return null;
    const out = await decide(state, { id: LEASH, kind: 'look', at: Date.now() });
    if (!out) return [];
    if (!always) {
      await stop();
      await write(arm(out.state, [], Date.now()));
      return [];
    }
    if (out.arm || !(await location().hasStartedGeofencingAsync(TASK))) await start(out.state);
    return out.state.zones;
  }).catch(() => null);

/** Більше не стежимо, і телефон забуває, де людина бувала. */
export const forget = (): Promise<void> =>
  inLine(async () => {
    await stop().catch(() => {});
    useAsk.setState({ ask: null });
    await storage.removeItem(KEY);
    await Promise.all([withdraw('fence-near'), withdraw('fence-pass'), withdraw('fence-wrote')]);
  }).catch(() => {});

/** Людина сказала «ні»: це питання більше не повторюємо. */
export function dismiss(): Promise<void> {
  refusals++;
  useAsk.setState({ ask: null });
  return inLine(async () => {
    const context = contextOf(useStore.getState());
    if (context) await write(sayNo(await read(), context));
    await withdraw('fence-pass');
  })
    .catch(() => {})
    .finally(() => void refusals--);
}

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
