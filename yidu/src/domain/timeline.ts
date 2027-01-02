import type { CountryCode } from '@/data/countries';
import type { Day } from '@/lib/dates';
import { isObj, list, type Obj } from './read';
import type { Place } from './scan';
import { dayThere, type Shot } from './stays';
import { countryAt } from './where';

/**
 * Читач Хронології Google: файл, який людина сама вивантажила зі свого телефона.
 *
 * Офіційного опису формату немає. Поля звірено з відкритими розборами (dawarich, google-timeline-json-inspector,
 * wdvr/footprint) та їхніми зразками; справжнього файла з телефона в нас не було. Тому все незнайоме пропускаємо мовчки.
 *   Android, Timeline.json: { semanticSegments, rawSignals }, координати "50.06°, 19.94°", час із поясом.
 *   iPhone, location-history.json: масив, координати "geo:50.06,19.94", час у шляху це хвилини від початку відрізка.
 *   Старий архів за місяцями: { timelineObjects }, координати ×10⁷, час словом або в мілісекундах.
 *   Старий Records.json: { locations }, те саме, точка за точкою.
 */
export type Source = {
  /** Скільки в ньому байтів. */
  size: number;
  /** Текст шматка. Літеру, яку розрізало між шматками, може зіпсувати: назв місць ми не читаємо. */
  read: (from: number, length: number) => Promise<string>;
};

/** Чому файл не підійшов: завеликий, архів, не Хронологія, обривається на півслові. */
export type Fault = 'big' | 'zip' | 'foreign' | 'cut';

export type Timeline = {
  /** Кілька точок на день і країну: для поїздок цього досить. */
  shots: Shot[];
  /** Перший і останній день, про які файл щось знає, навіть якщо вони давніші, ніж треба. */
  from: Day | null;
  to: Day | null;
};

export type Stage = {
  /** Скільки файла позаду, від 0 до 1. */
  done: number;
  /** День, до якого дійшли. Записи у файлі зазвичай ідуть від давніх до нових. */
  day: Day | null;
  /** Країни, які вже знайшлись. */
  lands: CountryCode[];
};

/** Понад гігабайт важить хіба старий суцільний архів. За оцінкою (JS без JIT, 40 МБ за секунду) це пів хвилини чекання, і далі гірше. */
export const LIMIT = 1024 ** 3;

type Options = { since: Day; today: Day; signal?: AbortSignal; onStep?: (stage: Stage) => void; chunk?: number };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY_MS = 24 * HOUR;
/** Стільки байтів за раз: екран устигає відповісти між шматками. */
const CHUNK = 256 * 1024;
/** Один запис Хронології стільки не важить: отже, це щось інше. */
const RECORD = 16 * 1024 * 1024;
/** Стільки незнайомих записів поспіль, і читати далі нема чого. */
const STRANGE = 200;
/** Хронології ще не було. */
const DAWN = Date.UTC(2005, 0);
/** Раніше за саму Хронологію або ще не настало: такий час це збій. */
const happened = (at: number, latest: number) => at >= DAWN && at < latest;
/** З кожних чверть години досить першої й останньої точки: межа доби завжди припадає на край чверті. */
const SLOT = 15 * MINUTE;
/** Точка, визначена гірше, ніж за чотири кілометри, біля кордону може бути з будь-якого боку. */
const VAGUE = 4000;
/** Швидше за літак, км/год. І похибка, яку ще пробачаємо, км. */
const PLANE = 1000;
const SLACK = 50;

/** Значення за шляхом: у чужому файлі на будь-якому кроці може бути що завгодно. */
const dig = (x: unknown, ...path: string[]): unknown => path.reduce<unknown>((at, key) => (isObj(at) ? at[key] : undefined), x);

/** Словом із поясом, мілісекундами або секундами. Незрозуміле стає NaN. */
function timeOf(x: unknown): number {
  const at = typeof x === 'number' ? x : typeof x !== 'string' ? NaN : /^\d+$/.test(x) ? Number(x) : Date.parse(x);
  return at < 1e11 ? at * 1000 : at;
}

const PAIR = /(-?\d+(?:\.\d+)?)[^\d,]*,\s*(-?\d+(?:\.\d+)?)/;
/** У старих файлах від'ємні числа подекуди переповнились: віднімаємо зайві 2³². */
const e7 = (x: unknown): number => (typeof x === 'number' ? (x > 1.8e9 ? x - 2 ** 32 : x) / 1e7 : NaN);

function placeOf(x: unknown): Place | null {
  const pair = typeof x === 'string' ? PAIR.exec(x) : null;
  const lat = pair ? Number(pair[1]) : isObj(x) ? e7(x.latitudeE7 ?? x.latE7) : NaN;
  const lon = pair ? Number(pair[2]) : isObj(x) ? e7(x.longitudeE7 ?? x.lngE7) : NaN;
  const real = Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);
  return real ? { lat, lon } : null;
}

const sure = (meters: unknown, place: Place | null): Place | null => (typeof meters === 'number' && meters > VAGUE ? null : place);

type Put = (at: number, place: Place | null) => void;

/** Один запис будь-якого з чотирьох виглядів. Давніший за `earliest` шлях по точках не розбираємо, лише пам'ятаємо, що він був. */
function readRecord(x: Obj, earliest: number, latest: number, put: Put): void {
  const between = (from: unknown, to: unknown, a: Place | null, b: Place | null) => {
    const [start, end] = [timeOf(from), timeOf(to)];
    put(start, a);
    put(end, b);
    return [start, end] as const;
  };
  /** Хто лишався на місці, той був там щодня: ставимо точку двічі на добу. Якщо початок чи кінець збійний, днів між ними не вигадуємо. */
  const stay = (from: unknown, to: unknown, place: Place | null) => {
    const [start, end] = between(from, to, place, place);
    if (!happened(start, latest) || !happened(end, latest)) return;
    for (let at = Math.max(start, earliest) + DAY_MS / 2; at < end; at += DAY_MS / 2) put(at, place);
  };

  if (isObj(x.visit)) {
    const spot = dig(x.visit, 'topCandidate', 'placeLocation');
    stay(x.startTime, x.endTime, placeOf(isObj(spot) ? spot.latLng : spot));
  } else if (isObj(x.activity)) {
    const end = (key: string) => placeOf(dig(x.activity, key, 'latLng') ?? dig(x.activity, key));
    between(x.startTime, x.endTime, end('start'), end('end'));
  } else if (Array.isArray(x.timelinePath)) {
    const start = timeOf(x.startTime);
    if (timeOf(x.endTime) < earliest) return put(start, null);
    for (const p of x.timelinePath)
      put(
        dig(p, 'time') === undefined ? start + Number(dig(p, 'durationMinutesOffsetFromStartTime')) * MINUTE : timeOf(dig(p, 'time')),
        placeOf(dig(p, 'point')),
      );
  } else if (isObj(x.position)) {
    put(timeOf(x.position.timestamp), sure(x.position.accuracyMeters, placeOf(x.position.LatLng)));
  } else if (isObj(x.placeVisit)) {
    const { duration, location, otherCandidateLocations } = x.placeVisit;
    stay(...span(duration), placeOf(location) ?? placeOf(list(otherCandidateLocations)[0]));
  } else if (isObj(x.activitySegment)) {
    const { duration, startLocation, endLocation } = x.activitySegment;
    const turns = list(dig(x.activitySegment, 'waypointPath', 'waypoints'));
    between(...span(duration), placeOf(startLocation) ?? placeOf(turns[0]), placeOf(endLocation) ?? placeOf(turns.at(-1)));
  } else if ('latitudeE7' in x) {
    put(timeOf(x.timestamp ?? x.timestampMs), sure(x.accuracy, placeOf(x)));
  }
}
const span = (x: unknown): [unknown, unknown] => [
  dig(x, 'startTimestamp') ?? dig(x, 'startTimestampMs'),
  dig(x, 'endTimestamp') ?? dig(x, 'endTimestampMs'),
];

/** Файл починається з об'єкта або зі списку об'єктів. */
const OPENING = /^[\s\ufeff]*(\{|\[\s*(\{|\]|$))/;
/** Списки, у яких лежать записи. Перші три трапляються лише в Google, «locations» може бути чиїм завгодно. */
const OWN = ['semanticSegments', 'rawSignals', 'timelineObjects'];
const LISTS = [...OWN, 'locations'];

/**
 * Дістає записи з тексту, який приходить шматками, і тримає в пам'яті лише той запис, який ще не закінчився.
 * Від дужки до дужки стрибає через `indexOf`: посимвольно телефон ішов би вчетверо довше.
 */
function recordsOf(onRecord: (x: unknown) => void) {
  let text = '';
  /** Де зупинились і де почався запис, який ще не закінчився. */
  let at = 0;
  let start = -1;
  let depth = 0;
  /** На якій глибині лежать записи: у масиві на першій, у названому списку на другій. Нуль: ще не в списку. */
  let shelf = 0;
  let key = '';
  const met = { opened: false, own: false, lists: 0 };

  const next = (mark: string) => {
    const i = text.indexOf(mark, at);
    return i < 0 ? Infinity : i;
  };
  const close = (from: number) => {
    let end = text.indexOf('"', from);
    for (; end > 0; end = text.indexOf('"', end + 1)) {
      let slash = end;
      while (text[slash - 1] === '\\') slash--;
      if ((end - slash) % 2 === 0) break;
    }
    return end;
  };

  const feed = (more: string) => {
    const keep = start < 0 ? at : start;
    text = text.slice(keep) + more;
    at -= keep;
    if (start > 0) start = 0;
    let [quote, open, shut, listed, ended] = ['"', '{', '}', '[', ']'].map(next);
    while (true) {
      const i = Math.min(quote, open, shut, listed, ended);
      if (i === Infinity) {
        at = text.length;
        return;
      }
      if (i === quote) {
        const end = close(i + 1);
        if (end < 0) {
          at = i;
          return;
        }
        if (depth === 1) key = text.slice(i + 1, end);
        at = end + 1;
        quote = next('"');
        // Дужки всередині рядка не рахуються.
        if (open < at) open = next('{');
        if (shut < at) shut = next('}');
        if (listed < at) listed = next('[');
        if (ended < at) ended = next(']');
        continue;
      }
      at = i + 1;
      if (i === open) {
        if (shelf > 0 && depth === shelf) start = i;
        depth++;
        met.opened = true;
        open = next('{');
      } else if (i === listed) {
        depth++;
        met.opened = true;
        if (start < 0 && (depth === 1 || (depth === 2 && LISTS.includes(key)))) {
          shelf = depth;
          met.lists++;
          met.own ||= OWN.includes(key);
        }
        listed = next('[');
      } else {
        depth--;
        if (i === shut) shut = next('}');
        else ended = next(']');
        if (depth < shelf) shelf = 0;
        if (start < 0 || depth !== shelf) continue;
        let record: unknown = null;
        try {
          record = JSON.parse(text.slice(start, at));
        } catch {
          // Один зіпсований запис не привід кинути решту.
        }
        start = -1;
        onRecord(record);
      }
    }
  };
  return { feed, met, open: () => depth > 0, held: () => text.length - (start < 0 ? at : start) };
}

const km = (a: Shot, b: Shot) => Math.hypot(b.lat - a.lat, (b.lon - a.lon) * Math.cos((a.lat * Math.PI) / 180)) * 111;
/** Так швидко не літають навіть літаки. */
const leap = (a: Shot, b: Shot) => km(a, b) > SLACK + (PLANE * (b.at - a.at)) / HOUR;

/** Сторона клітинки в градусах, кілометрів п'ять. */
const CELL = 0.05;
const SPOTS = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
  [0.5, 0.5],
] as const;
/** Контури країн довгі, тому питаємо раз на клітинку. Там, де її ділить кордон, про кожну точку окремо. */
function atlas(): (p: Place) => ReturnType<typeof countryAt> {
  const cells = new Map<number, ReturnType<typeof countryAt> | 'split'>();
  return ({ lat, lon }) => {
    const [y, x] = [Math.floor(lat / CELL), Math.floor(lon / CELL)];
    const id = y * 100_000 + x;
    let land = cells.get(id);
    if (land === undefined) {
      const [first, ...rest] = SPOTS.map(([dy, dx]) => countryAt((y + dy) * CELL, (x + dx) * CELL));
      land = rest.every((one) => one === first) ? first : 'split';
      cells.set(id, land);
    }
    return land === 'split' ? countryAt(lat, lon) : land;
  };
}

/** На день і країну досить трьох точок: першої, останньої і найдальшої від першої. Поїздки з них виходять ті самі. */
function thin(points: readonly Shot[], landAt: ReturnType<typeof atlas>): Shot[] {
  const days = new Map<string, { first: Shot; last: Shot; far: Shot }>();
  points.forEach((p, i) => {
    const [before, after] = [points[i - 1], points[i + 1]];
    if (before && after && leap(before, p) && leap(p, after) && !leap(before, after)) return;
    const land = landAt(p);
    if (!land) return;
    const id = `${land}${dayThere(p.at, land)}`;
    const day = days.get(id);
    if (!day) days.set(id, { first: p, last: p, far: p });
    else {
      day.last = p;
      if (km(day.first, p) > km(day.first, day.far)) day.far = p;
    }
  });
  return [...new Set([...days.values()].flatMap(({ first, far, last }) => [first, far, last]))].sort((a, b) => a.at - b.at);
}

/** Читає файл від початку до кінця. Якщо спинили, віддає те, що вже знайшлось. Якщо файл не відкрився, кидає помилку. */
export async function readTimeline(
  { size, read }: Source,
  { since, today, signal, onStep, chunk = CHUNK }: Options,
): Promise<Timeline | { fault: Fault }> {
  if (size > LIMIT) return { fault: 'big' };
  const landAt = atlas();
  const slots = new Map<number, [Shot, Shot]>();
  const lands: CountryCode[] = [];
  let [low, high, here] = [Infinity, -Infinity, NaN];
  let strange = 0;
  let known = 0;
  const earliest = since * DAY_MS;
  const latest = (today + 2) * DAY_MS;

  const put: Put = (at, place) => {
    if (!happened(at, latest)) return;
    known++;
    low = Math.min(low, at);
    high = Math.max(high, at);
    here = at;
    if (!place || at < earliest) return;
    const shot = { at, ...place };
    const slot = Math.floor(at / SLOT);
    const pair = slots.get(slot);
    if (!pair) slots.set(slot, [shot, shot]);
    else if (at < pair[0].at) pair[0] = shot;
    else if (at > pair[1].at) pair[1] = shot;
    else return;
    const land = landAt(place);
    if (land && land !== 'UA' && !lands.includes(land)) lands.push(land);
  };
  const records = recordsOf((x) => {
    const before = known;
    if (isObj(x)) readRecord(x, earliest, latest, put);
    if (known === before) strange++;
  });

  const tell = (done: number) => onStep?.({ done, day: Number.isNaN(here) ? null : dayThere(here, 'UA'), lands: [...lands] });
  for (let from = 0; from < size && !signal?.aborted; from += chunk) {
    const text = await read(from, chunk);
    if (signal?.aborted) break;
    if (from === 0) {
      tell(0);
      if (text.startsWith('PK')) return { fault: 'zip' };
      if (!OPENING.test(text)) return { fault: 'foreign' };
    }
    records.feed(text);
    if (known === 0 && strange > STRANGE && !records.met.own) return { fault: 'foreign' };
    if (records.held() > RECORD) return { fault: 'foreign' };
    tell(Math.min(1, (from + chunk) / size));
  }

  if (!signal?.aborted) {
    if (!records.met.opened || records.open()) return { fault: records.met.own || known > 0 || size === 0 ? 'cut' : 'foreign' };
    if (records.met.lists === 0 || (known === 0 && strange > 0 && !records.met.own)) return { fault: 'foreign' };
  }
  const shots = thin(
    [...slots.values()].flatMap(([a, b]) => (a === b ? [a] : [a, b])).sort((a, b) => a.at - b.at),
    landAt,
  );
  return { shots, from: low === Infinity ? null : dayThere(low, 'UA'), to: high === -Infinity ? null : dayThere(high, 'UA') };
}
