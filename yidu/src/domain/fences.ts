import { country, type CountryCode, isSchengen } from '@/data/countries';
import { type Crossing, crossing } from '@/data/crossings';
import { type Day, toDay, toISO } from '@/lib/dates';
import { dayMonth } from '@/lib/uk';
import { EARLY, emptyData, type QueueSession } from './changes';
import { type Pass, recordPocket, sameTrip } from './pocket';
import { isObj } from './read';
import type { Place } from './scan';
import { dayThere } from './stays';
import { countsFor, currentTrip, type Traveler, type Trip, tripsOf, tripStart } from './travel';
import { type Land, spotAt } from './where';
import { apart, pickZones, RADIUS, type Side, sideOf } from './zones';

/** Місце разом із похибкою в кілометрах. */
export type Fix = Place & { acc?: number };

/** Під цим іменем iPhone знає коло навколо самого телефона. */
export const LEASH = 'leash';
/** Повідець: коло навколо телефона до найближчого кордону. Вийшов із нього, і застосунок прокидається глянути, де він. */
export type Leash = Place & {
  /** Метри, як у зон. */
  radius: number;
  at: number;
  /** Телефон уже за ним, а де саме, не видно. Тоді подією буде повернення. */
  lost?: boolean;
};

/** Перетин, який телефон помітив, але говорити чи писати про нього ще рано. */
type Move = {
  /** Звідки приїхали насправді: за тим годинником ставлять штамп про виїзд. */
  from: Land;
  to: Land;
  /** Коли телефон уперше побачили тут, востаннє там і востаннє взагалі. */
  at: number;
  lo: number;
  seen: number;
  /** Скільки разів поспіль бачили тут, щоразу в іншому місці. */
  times: number;
  /** Дорогою телефон мовчав, тож коли саме перетнули кордон, невідомо. */
  jump: boolean;
  /** Через який пункт. */
  via?: string;
  /** Коли iPhone сам покаже питання або коли довгу зупинку вже можна записати. */
  due: number | null;
};

/** Що застосунок пам'ятає між подіями. Лежить лише в телефоні. */
export type Fences = {
  /** За якими пунктами стежимо. */
  zones: string[];
  /** Коли зони поставлено. */
  armedAt: number;
  /** У яких зонах людина зараз, відколи і з якого боку прийшла. */
  inside: Record<string, { at: number; from: Side | null }>;
  /** Про що й коли вже питали. maybe: «Кордон уже позаду?», коли місця не видно. */
  said: Partial<Record<'near' | 'maybe' | 'in' | 'out', { id: string; at: number }>>;
  /** Дні, коли людина була біля пункту. */
  visits: Record<string, Day[]>;
  leash: Leash | null;
  /** Країна, у якій телефон бачили, і коли востаннє. */
  land: { code: Land; at: number } | null;
  /** Пункт, біля якого телефон був останнім часом. */
  gate: { id: string; at: number } | null;
  move: Move | null;
  ask: Ask | null;
  /** Спитали про перетин, від якого залежить рахунок, а записи досі кажуть інше. До того самі нічого не пишемо. */
  owed: boolean;
  /** Про цю країну сказали «ні». Доки телефон бачить її далі, мовчимо: помиляється він, а не людина. */
  denied: Land | null;
};
/** Питання, на яке людина ще не відповіла. `trip`: поїздка, у якій просимо звірити день, якою вона була тоді. */
export type Ask = { to: Land; word: Word; trip?: Trip };
export const newFences = (): Fences => ({
  zones: [],
  armedAt: 0,
  inside: {},
  said: {},
  visits: {},
  leash: null,
  land: null,
  gate: null,
  move: null,
  ask: null,
  owed: false,
  denied: null,
});

export const arm = (state: Fences, zones: string[], at: number): Fences => ({
  ...state,
  zones,
  armedAt: at,
  inside: Object.fromEntries(Object.entries(state.inside).filter(([id]) => zones.includes(id))),
});

/** Стан із диска. Зіпсоване відкидаємо: найгірше, що станеться, це одне зайве питання. */
export function readFences(raw: string | null): Fences {
  try {
    const x: unknown = JSON.parse(raw ?? '');
    if (isObj(x) && Array.isArray(x.zones) && typeof x.armedAt === 'number' && isObj(x.inside) && isObj(x.said) && isObj(x.visits)) {
      const part = (key: 'leash' | 'land' | 'gate' | 'move' | 'ask') => (isObj(x[key]) ? x[key] : null);
      const parts = { leash: part('leash'), land: part('land'), gate: part('gate'), move: part('move'), ask: part('ask') };
      return { ...x, ...parts, owed: x.owed === true, denied: typeof x.denied === 'string' ? x.denied : null } as Fences;
    }
  } catch {
    // Починаємо спочатку.
  }
  return newFences();
}

/** look: людина відкрила застосунок. */
export type FenceEvent = {
  id: string;
  kind: 'enter' | 'exit' | 'look';
  at: number;
  /** Де телефон тепер, якщо він це знає. */ place: Fix | null;
};
export type FenceContext = {
  trips: readonly Trip[];
  me: Traveler;
  today: Day;
  queue: QueueSession | null;
  /** Записувати самостійно, коли певні. */
  write?: boolean;
  /** Пункти, де людина вже стояла в черзі. */
  used?: readonly string[];
};
/** Одне питання на екрані блокування. Дотик веде за `href`. */
export type Word = { id: string; title: string; body: string; href: string };
export type Outcome = {
  state: Fences;
  /** Спитати просто зараз. */
  say: Word | null;
  /** Спитати пізніше: iPhone покаже це сам, якщо до того не передумаємо. */
  later: { word: Word; at: number } | null;
  /** Попереднє питання про кордон більше не до речі: зняти з екрана і з черги. */
  drop: boolean;
  /** Записати без питання. */
  write: Pass[] | null;
  /** Кола змінились: поставити їх наново. */
  arm: boolean;
};
const quiet = (state: Fences): Outcome => ({ state, say: null, later: null, drop: false, write: null, arm: false });

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** Одразу після встановлення iPhone розповідає про кожну зону: це не події. */
const SETTLE = MIN;
/** Про той самий пункт і той самий перетин удруге не питаємо шість годин. */
const QUIET = 6 * HOUR;
/** Після питання в одного пункту сусідній мовчить годину. */
const NEIGHBOUR = HOUR;
/** Якщо телефон не знає, де він, менша зупинка на кордон не схожа. */
const LINGER = 20 * MIN;
/** Хто за два тижні був тут три різні дні й нікуди не поїхав, той живе поруч. */
const WEEKS = 14;
const LOCAL = 3;
/** Скільки днів тому міг бути записаний виїзд, щоб варто було його звірити. */
const LATE = 7;

/**
 * Кілометри від кордону, далі за які мапі вірити можна. Порівняно з докладнішою мапою Natural Earth (1:10 млн)
 * на всіх сухопутних кордонах списку: у 95 % місць наша помиляється щонайбільше на 3,3 км, у найгіршому на 7.
 */
const SURE = 5;
const LIKELY = 3;
/** Метри. Менше коло будило б застосунок на кожному кроці, більшого iPhone міг би й не прийняти. */
const CLOSE = 3000;
const WIDE = 50_000;
/** Стільки кілометрів за колом телефон міг проїхати, доки iPhone нас будив. Далі означає, що дорогою він мовчав. */
const SKIP = 10;
/** З гіршою похибкою в кілометрах сторони біля пункту не видно, а країну видно лише далеко від межі. */
const BLUR = 1;
const ROUGH = 3;
/** Коли не зовсім певні, даємо телефону годину отямитись або поїхати далі. */
const CALM = HOUR;
/** Там, де рахунок днів не змінюється, питаємо лише про зупинку: проїзд і пересадка за поїздку не вважаються. */
const STAY = 3 * HOUR;
/** Скільки часу пункт пропуску ще пояснює, як людина опинилась по той бік. */
const GATE = 12 * HOUR;
/** Дорога Маяки–Удобне йде через Молдову, але для людини це Україна: тут вірити пункту не можна, лише мапі далі від нього. */
const CORRIDORS = new Set(['maiaky-udobne-palanca']);

/** Поїздка, яка триває. Закрита сьогоднішнім днем уже не вона. */
const ongoing = ({ trips, me, today }: FenceContext): Trip | undefined =>
  tripsOf(trips, me)
    .filter((t) => tripStart(t) <= today && (t.end === null || toDay(t.end) > today))
    .sort((a, b) => tripStart(b) - tripStart(a))[0];

/** Де людина за записами. */
const recorded = (context: FenceContext): Land => ongoing(context)?.country ?? 'UA';

/** Людина сказала «ні»: питання знято, і віримо записам, а не телефону. */
export function dismiss(state: Fences, context: FenceContext): Fences {
  const { ask, land, said } = state;
  if (!ask) return state;
  const clean = { ...state, ask: null, owed: false };
  if (ask.trip) return clean;
  if (ask.to === land?.code) return { ...clean, land: { code: recorded(context), at: land.at }, move: null, denied: ask.to };
  // «Кордон уже позаду?» питали навмання. Якщо ні, справжній перетин ще попереду, і про нього спитати варто.
  const { near, maybe } = said;
  return { ...clean, said: { ...(near && { near }), ...(maybe && { maybe }) } };
}

/** Штамп поставлено: на те питання вже відповіли, тож наступний перетин буде новим. */
function answered(before: Fences, context: FenceContext): Fences {
  const here = recorded(context);
  const { ask, land } = before;
  // «Кордон уже позаду?» підтвердили: телефон сам цього не бачив, тож віримо людині.
  const told = ask !== null && !ask.trip && ask.to === here && land?.code !== here;
  const state: Fences = told ? { ...before, land: { code: here, at: land?.at ?? 0 }, move: null, ask: null } : before;
  const owed = state.owed && state.land?.code !== here;
  const open = Object.entries(state.said).filter(([, last]) => last.id !== here);
  if (owed === state.owed && open.length === Object.keys(state.said).length) return state;
  return { ...state, owed, said: Object.fromEntries(open) };
}

/** Чи питання ще до речі: записи кажуть не те, що телефон, або день у поїздці так і не виправили. */
export const isOpen = ({ to, trip }: Ask, context: FenceContext): boolean =>
  trip ? context.trips.some((t) => sameTrip(t, trip)) : recorded(context) !== to;

/** Країни з однаковою відповіддю рахують дні однаково: між ними нічого не змінюється. */
const countedAs = (land: Land, { me, today }: FenceContext) =>
  land === 'UA'
    ? 'дім'
    : !isSchengen(land)
      ? 'поза Шенгеном'
      : countsFor(land, me, { start: today, end: today })
        ? 'Шенген'
        : 'за документом';

/** Після кожного переставляння iPhone розповідає про всі кола наново. Те, що й так знаємо, подією не є. */
export const isNews = ({ inside, leash }: Fences, { id, kind }: Pick<FenceEvent, 'id' | 'kind'>): boolean =>
  id === LEASH ? kind !== 'enter' || leash?.lost === true : crossing(id) !== undefined && (kind === 'enter') !== id in inside;

export function onFence(before: Fences, event: FenceEvent, context: FenceContext): Outcome {
  if (!isNews(before, event)) return quiet(before);
  const { place } = event;
  const c = crossing(event.id);
  // «Вийшли» iPhone каже й тоді, коли на мить загубив місце. Про справжній вихід він ще скаже.
  if (c && event.kind === 'exit' && place && (apart(c, place) + (place.acc ?? 0)) * 1000 < RADIUS) return quiet(before);
  const first = overdue(answered(before, context), event.at, context);
  // Те, що записуємо цієї ж миті, далі вже вважаємо записаним.
  const now = first.write
    ? { ...context, trips: recordPocket({ ...emptyData(), trips: [...context.trips] }, [context.me.id], first.write).trips }
    : context;
  const next = c ? (event.kind === 'enter' ? enter : exit)(first.state, c, event, now) : sight(first.state, event, now);
  const out = tie(next, event, now);
  const was = first.state;
  return {
    ...out,
    write: first.write || next.write ? [...(first.write ?? []), ...(next.write ?? [])] : null,
    drop: (was.ask !== null && out.state.ask !== was.ask) || (was.move?.due != null && out.state.move?.due !== was.move.due),
  };
}

function visit(state: Fences, id: string, { today }: FenceContext, nights: number): Fences['visits'] {
  const days = new Set((state.visits[id] ?? []).filter((d) => d > today - WEEKS));
  for (let d = today - nights; d <= today; d++) days.add(d);
  return { ...state.visits, [id]: [...days].sort((a, b) => a - b).slice(-WEEKS) };
}

function livesNear(state: Fences, id: string, { trips, me, today }: FenceContext): boolean {
  if ((state.visits[id]?.length ?? 0) < LOCAL) return false;
  const lately = (d: Day) => d > today - WEEKS && d <= today;
  return !tripsOf(trips, me).some((t) => lately(tripStart(t)) || (t.end !== null && lately(toDay(t.end))));
}

const sideAt = (c: Crossing, place: Fix | null): Side | null => (place && (place.acc ?? 0) <= BLUR ? sideOf(c, place) : null);
const landOn = (c: Crossing, side: Side): Land => (side === 'home' ? 'UA' : c.country);

function enter(state: Fences, c: Crossing, { at, place }: FenceEvent, context: FenceContext): Outcome {
  const from = sideAt(c, place);
  const next: Fences = {
    ...atGate(state, from && landOn(c, from), at, context),
    visits: visit(state, c.id, context, 0),
    inside: { ...state.inside, [c.id]: { at, from } },
    gate: { id: c.id, at },
  };
  const asked = state.said.near;
  const hush =
    at - state.armedAt < SETTLE ||
    context.queue !== null ||
    livesNear(next, c.id, context) ||
    (asked !== undefined && at - asked.at < (asked.id === c.id ? QUIET : NEIGHBOUR));
  if (hush) return quiet(next);
  const home = from ? from === 'home' : !currentTrip([...context.trips], context.me, context.today);
  return {
    ...quiet({ ...next, said: { ...next.said, near: { id: c.id, at } } }),
    say: {
      id: 'fence-near',
      title: `Ти біля пункту «${home ? c.ua : c.foreign}»`,
      body: 'Засікти чергу? Потім буде видно, скільки часу вона забрала.',
      href: `/crossing/${c.id}`,
    },
  };
}

/** Біля пункту людина або ще вдома, або вже збирається далі: довга зупинка тут це черга, а не поїздка. */
function atGate(state: Fences, code: Land | null, at: number, context: FenceContext): Fences {
  const { move } = state;
  const land = state.land ?? (code && { code, at });
  if (code && code === land?.code) return { ...state, land: { code, at }, move: null };
  if (!move || !land) return { ...state, land };
  const slow = countedAs(land.code, context) === countedAs(move.to, context);
  return { ...state, move: { ...move, ...(code === move.to && { seen: at }), ...(slow && { due: null }) } };
}

function exit(state: Fences, c: Crossing, { at, place }: FenceEvent, context: FenceContext): Outcome {
  const { [c.id]: was, ...inside } = state.inside;
  const next: Fences = {
    ...state,
    inside,
    gate: { id: c.id, at },
    visits: visit(state, c.id, context, Math.round((at - was.at) / DAY)),
  };
  const to = sideAt(c, place);
  if (!place || to === null) return lost(next, c, was.at, at, context);
  if (to === was.from || CORRIDORS.has(c.id)) return quiet(next);
  // Пункт знає обидва боки, і це точніше за те, що пам'ятали досі.
  const start: Fences = was.from ? { ...next, land: { code: landOn(c, was.from), at: was.at }, move: null } : next;
  // Вийшли з зони щойно, а телефон уже далеко: він сів у черзі й ожив бозна-коли.
  const jump = apart(c, place) * 1000 > RADIUS + SKIP * 1000;
  return seen(start, { code: landOn(c, to), at, since: was.at, via: c.id, sure: true, moved: true, jump }, context);
}

/** Телефон не знає, з якого боку вийшов із зони. Після довгої зупинки це схоже на кордон, але тільки схоже. */
function lost(state: Fences, c: Crossing, since: number, at: number, context: FenceContext): Outcome {
  if (at - since < LINGER || livesNear(state, c.id, context)) return quiet(state);
  // Поїздка в плані могла початись ще вдома, тож спершу віримо тому, де телефон бачив людину востаннє.
  const from = (state.land?.code ?? recorded(context)) === 'UA' ? 'UA' : c.country;
  const to = from === 'UA' ? c.country : 'UA';
  if (recorded(context) === to) return quiet(state);
  const move: Move = { from, to, at, lo: since, seen: at, times: 0, jump: false, via: c.id, due: null };
  const { on, first } = dayOf(move, from);
  const word = {
    ...wordFor(move, state, context),
    title: 'Кордон уже позаду?',
    body: first < on ? 'Якщо так, постав штамп і звір день.' : 'Якщо так, постав штамп. Один дотик, і поїздку записано.',
  };
  if (context.write) return { ...quiet({ ...state, move: { ...move, due: at + CALM } }), later: { word, at: at + CALM } };
  const { maybe } = state.said;
  if (hushed(state, move, at) || (maybe && at - maybe.at < QUIET)) return quiet(state);
  const said = { ...state.said, maybe: { id: c.id, at }, [kindOf(move)]: { id: to, at } };
  return { ...quiet({ ...state, said, ask: { to, word } }), say: word };
}

/** Телефон вийшов зі свого кола, або людина відкрила застосунок. */
function sight(state: Fences, { kind, at, place }: FenceEvent, context: FenceContext): Outcome {
  if (!place) return quiet(state);
  const { code, firm, edge } = spotAt(place.lat, place.lon);
  const clear = edge - 2 * (place.acc ?? 0.1);
  if ((place.acc ?? 0) > ROUGH && clear < SURE) return quiet(state);
  const { leash, move, land } = state;
  const beyond = leash ? apart(leash, place) - leash.radius / 1000 : Infinity;
  const here = code !== null && (code === land?.code || code === move?.to);
  if (!code || (clear < LIKELY && !here)) {
    // Зовсім біля межі, у морі або в країні не зі списку. Якщо це вже не там, про що збирались спитати, не питаємо.
    return quiet(move && move.due !== null && code !== move.to ? { ...state, move: { ...move, due: null } } : state);
  }
  return seen(state, { code, at, sure: firm && clear >= SURE, moved: beyond > 0, jump: beyond > SKIP, open: kind === 'look' }, context);
}

type Seen = {
  code: Land;
  at: number;
  /** Помилитись країною тут мапа вже не може, або обидва боки назвав пункт. */
  sure: boolean;
  /** Це нове місце, а не те саме вдруге. */
  moved: boolean;
  /** Від попереднього місця телефон мовчав. */
  jump: boolean;
  open?: boolean;
  via?: string;
  /** Коли телефон ще точно був по інший бік. */
  since?: number;
};

const still = (state: Fences, land: NonNullable<Fences['land']>): Fences => ({
  ...state,
  land,
  move: null,
  ask: state.ask?.to === land.code ? state.ask : null,
});

function seen(before: Fences, s: Seen, context: FenceContext): Outcome {
  // Пункт пропуску сильніший за давнє «ні»: через нього справді проїхали.
  if (s.code === before.denied && !s.via) return quiet(before);
  const state = before.denied ? { ...before, denied: null } : before;
  const land = state.land ?? { code: recorded(context), at: 0 };
  if (s.code === land.code) {
    const next = still(state, { code: s.code, at: s.at });
    return quiet(next.ask && !isOpen(next.ask, context) ? { ...next, ask: null } : next);
  }

  const old = state.move;
  const same = old?.to === s.code ? old : null;
  const quick = countedAs(land.code, context) !== countedAs(s.code, context);
  // Рахунок змінився ще на попередньому кордоні: день лишається звідти, хоч їдемо вже далі.
  const chain = same ?? (old && quick && countedAs(old.to, context) === countedAs(s.code, context) ? old : null);
  const from = same ? same.from : old ? old.to : land.code;
  const home = land.code === 'UA' || s.code === 'UA';
  const via = s.via ?? same?.via ?? gateFor(state, s.code === 'UA' ? from : from === 'UA' ? s.code : null, s.at);
  const move: Move = {
    from,
    to: s.code,
    at: chain ? chain.at : s.at,
    lo: chain ? chain.lo : (s.since ?? (old ? old.seen : land.at)),
    seen: s.at,
    times: (same?.times ?? 0) + (s.moved || !same ? 1 : 0),
    // З України і в Україну лише суходолом, через пункт. Без нього це або вимкнений телефон, або підмінений GPS.
    jump: chain ? chain.jump : s.jump || (home && !via),
    via,
    due: null,
  };
  const next: Fences = { ...state, land, move };
  if (recorded(context) === s.code) return s.sure ? known(next, move, quick, context) : quiet(next);

  const passes = context.write ? certain(next, move, quick, context) : null;
  if (passes && quick && s.sure && !move.jump && move.times >= 2) return wrote(next, move, passes);

  const wait = patience(move, { quick, home, certain: passes !== null, sure: s.sure, open: s.open === true });
  if (wait === null) return quiet(next);
  const due = quick ? Math.min(same?.due ?? Infinity, s.at + wait) : s.moved || !same ? s.at + wait : same.due;
  if (due === null) return quiet(next);
  if (due <= s.at) return asked(next, move, s.at, context);
  const waiting = { ...next, move: { ...move, due } };
  // Довгу зупинку в режимі запису дописуємо мовчки, щойно телефон прокинеться.
  const silent = (passes !== null && !quick) || hushed(state, move, due);
  return { ...quiet(waiting), later: silent ? null : { word: wordFor(move, state, context), at: due } };
}

/** Скільки чекати з питанням. null: почекаємо наступного погляду. */
function patience(
  move: Move,
  { quick, home, certain, sure, open }: Record<'quick' | 'home' | 'certain' | 'sure' | 'open', boolean>,
): number | null {
  const again = move.times >= 2;
  if (!quick) return move.jump && !again ? null : STAY;
  // Одному погляду після мовчання віри мало, хіба що телефон мовчав від самого пункту або лежить там годинами.
  // З Україною і цього мало: GPS під час тривоги буває підмінено всю ніч.
  if (move.jump) return open ? 0 : !sure ? null : again || move.via ? (home ? CALM : 0) : home ? null : STAY;
  return sure && !certain ? 0 : CALM;
}

/** Пункт, який пояснює перетин: людина була біля нього щойно, і веде він саме туди. */
function gateFor({ gate }: Fences, abroad: Land | null, at: number): string | undefined {
  return gate && at - gate.at < GATE && crossing(gate.id)?.country === abroad ? gate.id : undefined;
}

const kindOf = ({ to }: Pick<Move, 'to'>) => (to === 'UA' ? 'out' : 'in');
const hushed = ({ said }: Fences, move: Move, at: number) => {
  const last = said[kindOf(move)];
  return last?.id === move.to && at - last.at < QUIET;
};

/** Питання прозвучало: далі вважаємо, що людина там. Удруге за шість годин не дзвонимо, лише лишаємо картку. */
function asked(
  state: Fences,
  move: Move,
  at: number,
  context: FenceContext,
  ask: Ask = { to: move.to, word: wordFor(move, state, context) },
): Outcome {
  const next = {
    ...still(state, { code: move.to, at: move.seen }),
    owed: state.owed || (state.land !== null && countedAs(state.land.code, context) !== countedAs(move.to, context)),
  };
  if (hushed(state, move, at)) return quiet({ ...next, ask });
  return { ...quiet({ ...next, said: { ...state.said, [kindOf(move)]: { id: move.to, at } }, ask }), say: ask.word };
}

const wrote = (state: Fences, move: Move, passes: Pass[]): Outcome => ({
  ...quiet({ ...still(state, { code: move.to, at: move.seen }), ask: null }),
  write: passes,
});

/** Питання, яке iPhone уже показав сам, або довга зупинка, яку час записати. */
function overdue(state: Fences, at: number, context: FenceContext): Outcome {
  const { move, land } = state;
  if (!move || move.due === null || move.due > at || !land) return quiet(state);
  const quick = countedAs(land.code, context) !== countedAs(move.to, context);
  if (recorded(context) === move.to) return quiet({ ...still(state, { code: move.to, at: move.seen }), ask: null });
  const passes = context.write && !quick ? certain(state, move, quick, context) : null;
  return passes ? wrote(state, move, passes) : { ...asked(state, move, move.due, context), say: null };
}

/** Можливі дні штампа за годинником тієї країни, де його ставлять. */
function dayOf({ at, lo, via }: Move, land: Land): { on: Day; first: Day } {
  const on = dayThere(at, land);
  // Без пункту відомо лише, коли телефон востаннє бачили по той бік. Далі шести годин назад не гадаємо.
  return { on, first: Math.min(on, dayThere(Math.max(lo, via ? 0 : at - QUIET), land)) };
}

/** Що записати, якщо записувати самим. null: записи кажуть не те, що телефон, або людина тут живе. Тоді питаємо. */
function certain(state: Fences, move: Move, quick: boolean, context: FenceContext): Pass[] | null {
  const trip = ongoing(context);
  const { from, to, at, via } = move;
  if (state.owed || (via && livesNear(state, via, context))) return null;
  if (trip ? countedAs(trip.country, context) !== countedAs(from, context) : from !== 'UA' && !quick) return null;
  const pass = (kind: Pass['kind'], code: CountryCode, clock: Land): Pass => {
    const { on, first } = dayOf(move, clock);
    return { kind, country: code, on, ...(quick && first < on && { doubt: first }), at, ...(via && { crossingId: via }) };
  };
  const out = trip && pass('out', trip.country, from);
  if (out && tripStart(trip) > out.on) return null;
  return [...(out ? [out] : []), ...(to === 'UA' ? [] : [pass('in', to, to)])];
}

/** У записах людина вже там. Мовчимо, хіба що день у записах не той, коли кордон справді перетнули. */
function known(state: Fences, move: Move, quick: boolean, context: FenceContext): Outcome {
  const done = { ...still(state, { code: move.to, at: move.seen }), ask: null };
  if (!quick || move.jump || hushed(state, move, move.seen)) return quiet(done);
  const { first } = dayOf(move, kindOf(move) === 'out' ? move.from : move.to);
  const own = tripsOf(context.trips, context.me);
  const trip =
    kindOf(move) === 'out'
      ? own
          .filter((t) => t.end !== null && toDay(t.end) < first && toDay(t.end) >= first - LATE)
          .sort((a, b) => toDay(b.end!) - toDay(a.end!))[0]
      : own.find((t) => t === ongoing(context) && tripStart(t) < first && tripStart(t) >= first - EARLY);
  if (!trip) return quiet(done);
  const what =
    kindOf(move) === 'out' ? `Виїзд записано на ${dayMonth(toDay(trip.end!))}` : `В'їзд записано на ${dayMonth(tripStart(trip))}`;
  const word = { ...wordFor(move, state, context), body: `${what}. Звір день, від нього залежить рахунок.`, href: `/trip?id=${trip.id}` };
  return asked(state, move, move.seen, context, { to: move.to, word, trip });
}

function wordFor(move: Move, { owed, land }: Fences, context: FenceContext): Word {
  const { to, via, jump } = move;
  const kind = kindOf(move);
  const { on, first } = dayOf(move, kind === 'out' ? move.from : to);
  // Рахуємо від країни, де людину бачили востаннє, а не від тієї, яку проїхали дорогою.
  const quick = countedAs(land?.code ?? move.from, context) !== countedAs(to, context);
  const what = to === 'UA' ? 'Поставити штамп про виїзд?' : 'Поставити штамп?';
  const where = via ? `&crossing=${via}` : to === 'UA' ? '' : `&country=${to}`;
  return {
    id: 'fence-pass',
    title: `Схоже, ти вже ${to === 'UA' ? 'в Україні' : country(to).in.replace(/^у /, 'в ')}`,
    body: owed
      ? `${what} Попередній кордон лишився без відповіді, тож звір день.`
      : !quick
        ? 'Додати до поїздок? Рахунок днів від цього не зміниться.'
        : jump
          ? `${what} Дорогою телефон мовчав, тож звір день.`
          : first < on
            ? `${what} Кордон випав на північ, тож звір день.`
            : `${what} Один дотик, і поїздку ${to === 'UA' ? 'закрито' : 'записано'}.`,
    href: `/stamp?kind=${kind}${where}&on=${toISO(on)}`,
  };
}

/** Ставить нове коло й нові пункти навколо того місця, де телефон тепер. */
function tie(out: Outcome, { id, kind, at, place }: FenceEvent, context: FenceContext): Outcome {
  const { state } = out;
  const old = state.leash;
  const left = id === LEASH && kind !== 'look';
  const soon = old !== null && at - old.at < MIN;
  // Найбільше коло позаду, а де телефон, не зрозуміти. Лишаємо його: якщо людина повернеться, iPhone про це скаже.
  if (left && old && old.radius >= WIDE && (soon || !place)) return { ...out, state: { ...state, leash: { ...old, lost: true } } };
  const within = old !== null && place !== null && apart(old, place) * 1000 <= old.radius;
  const unsure = state.move !== null && state.move.times < 2;
  const moved = place !== null && (!within || left || (unsure && old.radius > CLOSE));
  const stuck = left && place === null && old !== null && old.radius < WIDE;
  const zones =
    kind === 'look' || moved
      ? pickZones({ at: place ?? old, trips: context.trips, me: context.me, today: context.today, used: context.used })
      : state.zones;
  if (!moved && !stuck && zones.join() === state.zones.join()) return out;

  let leash = old;
  if (moved) {
    const far = unsure ? CLOSE : (spotAt(place.lat, place.lon).edge - SURE - (place.acc ?? 0)) * 1000;
    // Щойно поставлене вже пройдено: телефон мчить або iPhone помилився. Наступне вдвічі більше, тож біганини не буде.
    const radius = Math.round(Math.min(WIDE, Math.max(CLOSE, far, left && soon ? old.radius * 2 : 0)));
    leash = { lat: place.lat, lon: place.lon, radius, at };
  } else if (stuck) leash = { ...old, radius: Math.min(WIDE, old.radius * 2), at };
  const next = arm({ ...state, leash }, zones, kind === 'look' ? at : state.armedAt);
  return { ...out, state: next, arm: true };
}
