import type { Land } from '@/data/towns';
import type { Day } from '@/lib/dates';
import type { DateToken, LabelToken, PlaceToken, Role, Scan, TimeToken, Token } from './ticket-scan';

/**
 * Другий крок читання квитка: з дат, годин і місць складаємо відрізки дороги.
 * Квитки дуже різні, тому не шукаємо «квиток такого-то перевізника», а беремо найкраще пояснення всього тексту:
 * ділимо його на шматки, кожен схожий на відрізок «звідки, куди, коли», і дивимось, за якого поділу менше зайвого.
 */
export type Place = { land: Land; /** Українською. */ town?: string };
export type Leg = {
  from?: Place;
  to?: Place;
  /** Дні виїзду й приїзду. */
  depart?: Day;
  arrive?: Day;
  /** Години, хвилин від півночі. */
  leaves?: number;
  lands?: number;
};
export type Stay = { place?: Place; from: Day; to?: Day };
export type Route = {
  legs: Leg[];
  stay?: Stay;
  /** Наскільки добре пояснено текст: з двох порядків читання беремо кращий. */
  score: number;
  /** Року на квитку не було, його вибрали ми. */
  guessed: boolean;
};

type Mark = {
  role?: 'dep' | 'arr' | 'in' | 'out';
  /** Підпис далеко вгорі, тож це лише підказка. */
  weak?: true;
  /** Стоїть після слова «назад». */
  back?: true;
};
type PlaceValue = PlaceToken & Mark;
type DateValue = DateToken & Mark;
type TimeValue = TimeToken & Mark;
type Value = PlaceValue | DateValue | TimeValue;

const isPlace = (v: Value): v is PlaceValue => v.kind === 'place';
const isDate = (v: Value): v is DateValue => v.kind === 'date';
const isTime = (v: Value): v is TimeValue => v.kind === 'time';
const same = (a: PlaceValue, b: PlaceValue) => a.land === b.land && (a.town === b.town || !a.town || !b.town);
const KINDS = ['place', 'date', 'time'] as const;

// ── Підписи ───────────────────────────────────────────────────────────────

/** Скільки рядків нижче сягає підпис, який стоїть над значеннями. */
const REACH = 4;

/** Кожному значенню його підпис. Те, що підписано як не дорогу (народження, покупка), зникає. */
function label(tokens: Token[]): Value[] {
  const marks = new Map<Token, Mark>();
  const gone = new Set<Token>();
  const give = (v: Token | undefined, role: Role, weak = false) => {
    if (!v || gone.has(v) || marks.get(v)?.role) return;
    if (role === 'skip' || role === 'gate' || role === 'way') gone.add(v);
    else if (role !== 'back') marks.set(v, { ...marks.get(v), role, ...(weak && { weak }) });
  };

  for (let i = 0; i < tokens.length;) {
    if (tokens[i].kind !== 'label') {
      i++;
      continue;
    }
    // Підписи поспіль це заголовок таблиці: значення під ними роздаємо по черзі.
    const first = i;
    while (tokens[i]?.kind === 'label') i++;
    const run = tokens.slice(first, i) as LabelToken[];
    const last = run[run.length - 1];
    const stop = tokens.findIndex((t, n) => n >= i && t.kind === 'label');
    const reach = tokens.slice(i, stop < 0 ? undefined : stop).filter((t) => t.line - last.line <= REACH);
    if (run.some((l) => l.role === 'back'))
      for (const v of reach) if (v.kind !== 'place' && v.line - last.line <= 2) marks.set(v, { ...marks.get(v), back: true });
    const roles = run.map((l) => l.role).filter((r) => r !== 'back');
    if (!roles.length) continue;
    if (new Set(roles).size > 1) deal(roles, reach, give);
    else single(roles[0], last, tokens.slice(0, first), reach, give);
  }
  return tokens.flatMap((t) => (t.kind === 'label' || gone.has(t) ? [] : [{ ...t, ...marks.get(t) } as Value]));
}

type Give = (v: Token | undefined, role: Role, weak?: boolean) => void;

function deal(roles: Role[], reach: Token[], give: Give) {
  const useful = roles.filter((r) => r !== 'skip' && r !== 'gate' && r !== 'way');
  for (const kind of KINDS) {
    const list = reach.filter((v) => v.kind === kind);
    // Про дату покупки чи годину посадки таблиця теж каже, а місце такої колонки не має.
    const order = list.length >= roles.length && kind !== 'place' ? roles : useful;
    if (order.length > 1 && list.length >= order.length) list.forEach((v, n) => give(v, order[n % order.length]));
    else if (order.length === 1) give(list[0], order[0]);
  }
}

function single(role: Role, at: LabelToken, before: Token[], reach: Token[], give: Give) {
  const after = reach.filter((v) => v.line === at.line);
  const below = reach.filter((v) => v.line > at.line);
  const ahead: Token[] = [];
  if (!after.length)
    for (let n = before.length - 1; n >= 0 && before[n].line === at.line && before[n].kind !== 'label'; n--) ahead.push(before[n]);
  const pair = (list: Token[]) => list.filter((v) => v.kind === 'place').length > 1;
  if (role === 'way') {
    if (after[0]?.kind === 'place' && !pair(after)) give(after[0], role);
    return;
  }
  for (const kind of KINDS) {
    const of = (list: Token[]) => list.find((v) => v.kind === kind);
    if (role === 'skip' || role === 'gate') {
      if (role === 'gate' && kind !== 'time') continue;
      if (kind === 'place') {
        if (after[0]?.kind === 'place' && !pair(after)) give(after[0], role);
        continue;
      }
      const next = below.filter((v) => v.line === at.line + 1);
      const near = of(after) ?? of(ahead) ?? (after.length || ahead.length || next.some((v) => v.kind === 'place') ? undefined : of(next));
      give(near, role);
      continue;
    }
    const here = of(after) ?? of(ahead);
    if (here) {
      if (kind !== 'place' || !pair(after)) give(here, role);
      continue;
    }
    const next = of(below);
    if (next && (kind !== 'place' || !pair(below.filter((v) => v.line === next.line)))) give(next, role, after.length > 0);
  }
}

// ── Відрізки ──────────────────────────────────────────────────────────────

/**
 * Бали відрізка. Кожен має ціну, тож дві половини однієї дороги завжди гірші за цілу, а слово, якого ніхто не пояснив,
 * теж коштує: так перемагає поділ, у якому все на своєму місці.
 */
const LEG = -2.5;
const PLACES = [1, 1, 4];
const JOINED = 1;
const NEAR = 0.5;
const DATES = [0, 2, 3.5];
const TIME = 0.7;
/** «Прибуття 6 січня» без дня виїзду це, найімовірніше, половина відрізка. */
const ONLY_ARRIVAL = -1.5;
const COST: Record<Value['kind'], number> = { place: 0.8, date: 1, time: 0.3 };
/** Приїзд пізніше, ніж через стільки днів, це вже дорога назад. */
const LONGEST = 3;
/** Стільки значень щонайбільше має один відрізок разом із повторами. */
const SIZE = 14;

const placeOf = (v: PlaceValue | undefined): Place | undefined => v && { land: v.land, ...(v.town && { town: v.town.name }) };
const roleOf = (v: Value | undefined) => (v?.role === 'dep' || v?.role === 'arr' ? v.role : v?.kind === 'place' ? v.side : undefined);

/** Двоє значень по порядку «виїзд, приїзд», як кажуть підписи. null: підписи суперечать одне одному. */
function order<T extends Value>([a, b]: T[]): [T | undefined, T | undefined] | null {
  if (!a) return [undefined, undefined];
  if (!b) return roleOf(a) === 'arr' && !a.weak ? [undefined, a] : [a, undefined];
  const x = a.weak && !b.weak ? undefined : roleOf(a);
  const y = b.weak && !a.weak ? undefined : roleOf(b);
  if (x && x === y) return a.weak ? [a, b] : null;
  return x === 'arr' || y === 'dep' ? [b, a] : [a, b];
}

/** «Київ, Київ, Краків» або «Київ - Краків … Київ, Краків»: повтори тих самих місць зводимо до двох. */
function distinct(list: PlaceValue[]): PlaceValue[] {
  const out: PlaceValue[] = [];
  for (const [i, p] of list.entries()) {
    const known = out.findIndex((o) => same(o, p));
    const after = i > 0 ? out.findIndex((o) => same(o, list[i - 1])) : -1;
    // Повертатись до першого місця можна лише разом із другим: «туди, назад» це вже два відрізки.
    if (
      known >= 0 &&
      (known === after || (known === 0 && after === 1 && list[i + 1] && same(list[i + 1], out[1])) || (known === 1 && after === 0))
    ) {
      const o = out[known];
      out[known] = { ...o, town: o.town ?? p.town, role: o.role ?? p.role, side: o.side ?? p.side, joined: o.joined ?? p.joined };
    } else out.push(p);
  }
  return out;
}

/** Та сама дата двічі поспіль, у заголовку й біля години, це одна дата. */
function days(list: DateValue[]): DateValue[] {
  const out: DateValue[] = [];
  for (const d of list) {
    const last = out.at(-1);
    if (last?.day === d.day && (!roleOf(last) || !roleOf(d) || roleOf(last) === roleOf(d)))
      out[out.length - 1] = { ...last, ...d, role: d.role ?? last.role };
    else out.push(d);
  }
  return out;
}

type Try = { legs: Leg[]; score: number };

function asLeg(w: Value[]): Try | null {
  const places = distinct(w.filter(isPlace));
  if (places.length > 2) return null;
  const dates = w.filter(isDate);
  const times = w.filter(isTime);
  // «Назад: 12 січня» без міст: та сама дорога у зворотному порядку.
  if (places.length === 2 && dates.some((d) => d.back) && dates.some((d) => !d.back)) {
    const there = build(
      places,
      dates.filter((d) => !d.back),
      times.filter((t) => !t.back),
      w,
    );
    const home = build(
      [places[1], places[0]].map((p) => ({ ...p, role: undefined, side: undefined })),
      dates.filter((d) => d.back),
      times.filter((t) => t.back),
      w,
    );
    if (there?.legs.length !== 1 || home?.legs.length !== 1) return null;
    return { legs: [...there.legs, ...home.legs], score: there.score + home.score - PLACES[2] };
  }
  return build(places, dates, times, w);
}

function build(places: PlaceValue[], allDates: DateValue[], allTimes: TimeValue[], w: Value[]): Try | null {
  const route = order(places);
  if (!route) return null;
  const [from, to] = route;
  // Дата в одному рядку з містом це дата цього міста.
  const beside = <V extends DateValue | TimeValue>(v: V): V => {
    if (!from || !to || from.line === to.line || (v.role && !v.weak)) return v;
    const role = v.line === from.line ? 'dep' : v.line === to.line ? 'arr' : undefined;
    return role ? { ...v, role, weak: undefined } : v;
  };
  const dates = days(allDates.map(beside));
  const times = allTimes.map(beside);
  if (dates.length > 2 || times.length > 2) return null;
  const on = order(dates);
  const at = order(times);
  if (!on || !at) return null;
  const [depart, arrive] = on;
  const [leaves, lands] = at;
  if (!places.length && !w.some((v) => v.back)) return null;
  if (places.length < 2 && !dates.length && !times.length) return null;
  const apart = depart && arrive ? arrive.day - depart.day : 0;
  if (apart < 0) return null;

  let score = LEG + PLACES[places.length] + DATES[dates.length] + TIME * times.length;
  if (w.some((v) => isPlace(v) && v.joined)) score += JOINED;
  for (const p of places) score += (roleOf(p) ? NEAR : 0) + (w.some((v) => v.kind !== 'place' && v.line === p.line) ? NEAR : 0);
  if (places.length === 2 && arrive && !depart) score += ONLY_ARRIVAL;
  score -= Math.max(0, w[w.length - 1].line - w[0].line - 6) * 0.15;

  const base: Leg = { from: placeOf(from), to: placeOf(to) };
  if (apart > LONGEST) {
    // «Київ - Прага, 5 січня - 12 січня»: друга дата це вже дорога назад.
    if (places.length < 2 || (roleOf(arrive) === 'arr' && !arrive?.weak)) return null;
    return {
      legs: [
        { ...base, depart: depart!.day, leaves: leaves?.min },
        { from: base.to, to: base.from, depart: arrive!.day, leaves: lands?.min },
      ],
      score: score - 1,
    };
  }
  const late = leaves && lands && !lands.plus && lands.min < leaves.min ? 1 : (lands?.plus ?? 0);
  const leg: Leg = {
    ...base,
    depart: depart?.day ?? (arrive && leaves && lands ? arrive.day - late : undefined),
    arrive: arrive?.day ?? (depart && lands ? depart.day + late : undefined),
    leaves: leaves?.min,
    lands: lands?.min,
  };
  return { legs: [leg], score };
}

/** «Київ - Львів - Краків»: для дороги важать краї, а «Київ - Прага - Київ» це туди й назад. */
function ends(values: Value[]): Value[] {
  const out: Value[] = [];
  for (let i = 0; i < values.length;) {
    let n = i + 1;
    while (isPlace(values[i]) && values[n] && isPlace(values[n]) && (values[n] as PlaceValue).joined) n++;
    const run = values.slice(i, n) as PlaceValue[];
    if (run.length < 3) out.push(...run);
    else out.push(run[0], { ...run[same(run[0], run[run.length - 1]) ? run.length >> 1 : run.length - 1], joined: true });
    i = n;
  }
  return out;
}

/** Найкращий поділ на відрізки: для кожного місця в тексті пам'ятаємо найкраще пояснення всього, що до нього. */
function split(values: Value[]): Try {
  const best: Try[] = [{ legs: [], score: 0 }];
  for (let i = 1; i <= values.length; i++) {
    const alone = best[i - 1];
    best[i] = { legs: alone.legs, score: alone.score - COST[values[i - 1].kind] };
    for (let n = 1; n <= Math.min(SIZE, i); n++) {
      const found = asLeg(values.slice(i - n, i));
      const score = found ? best[i - n].score + found.score : -Infinity;
      if (found && score > best[i].score) best[i] = { legs: [...best[i - n].legs, ...found.legs], score };
    }
  }
  return best[values.length];
}

const samePlace = (a: Place | undefined, b: Place | undefined) =>
  !!a && !!b && a.land === b.land && (a.town === b.town || !a.town || !b.town);

/** Дописуємо з сусідніх відрізків те, чого бракує, і прибираємо згадки, які дорогою не є. */
function connect(raw: Leg[]): Leg[] {
  const out: Leg[] = [];
  for (const leg of raw) {
    const last = out.at(-1);
    const only = leg.from && leg.to ? undefined : (leg.from ?? leg.to);
    if (!leg.from && !leg.to) {
      // «Назад: 12 січня» окремим рядком. Хто вже вдома, тому назад не треба.
      if (last && !(out.length > 1 && samePlace(last.to, out[0].from))) out.push({ ...leg, from: last.to, to: last.from });
      continue;
    }
    if (only && last) {
      const gap = (dayOf(leg) ?? 0) - (dayOf(last) ?? Infinity);
      // «Повернення 9 січня до Львова» або «12 січня з Праги»: дорога назад, друге місто вже відоме.
      if ((leg.to && samePlace(last.from, only) && gap > 0) || (leg.from && samePlace(last.to, only) && gap > LONGEST)) {
        out.push({ ...leg, from: last.to, to: last.from });
        continue;
      }
      // Ще один рядок про ту саму зупинку або наступна зупинка тієї самої дороги.
      if (samePlace(last.to, only)) {
        last.arrive ??= leg.arrive ?? leg.depart;
        last.lands ??= leg.lands ?? leg.leaves;
        continue;
      }
      if (samePlace(last.from, only)) continue;
      if (last.to && leg.leaves !== undefined) {
        out.push({ from: last.to, to: only, arrive: leg.depart, lands: leg.leaves });
        continue;
      }
    }
    out.push({ ...leg });
  }
  const dated = out.filter((l) => l.depart !== undefined || l.arrive !== undefined);
  let clock: { day: Day; min: number } | undefined;
  const full = out.flatMap((leg) => {
    if (leg.depart === undefined && leg.arrive === undefined) {
      // Без власної дати відрізок має сенс лише як продовження попереднього.
      const min = leg.leaves ?? leg.lands;
      if (dated.length && (!clock || min === undefined)) return [];
      if (clock && min !== undefined) {
        const day = clock.day + (min < clock.min ? 1 : 0);
        if (leg.leaves !== undefined) leg.depart = day;
        if (leg.lands !== undefined) leg.arrive = day + (leg.leaves !== undefined && leg.lands < leg.leaves ? 1 : 0);
      }
    }
    const day = leg.arrive ?? leg.depart;
    if (day !== undefined) clock = { day, min: leg.lands ?? leg.leaves ?? 0 };
    return [leg];
  });
  return tidy(full);
}

const dayOf = (l: Leg) => l.depart ?? l.arrive;
const when = ({ depart, arrive, leaves, lands }: Leg) => (depart ?? arrive ?? 0) * 1440 + (leaves ?? lands ?? 0);

/** Відрізки по порядку, без повторів: кілька пасажирів на кількох аркушах або короткий підсумок угорі це та сама дорога. */
export function tidy(legs: Leg[]): Leg[] {
  const list = [...legs].sort((a, b) => when(a) - when(b));
  const rich = (l: Leg) => Object.values(l).filter((v) => v !== undefined).length;
  return list.filter((leg, i) => {
    const twin = list.findIndex(
      (o) => samePlace(o.from, leg.from) && samePlace(o.to, leg.to) && dayOf(o) === dayOf(leg) && rich(o) >= rich(leg),
    );
    if (twin >= 0 && twin !== i && (twin < i || rich(list[twin]) > rich(leg))) return false;
    // «Київ - Берлін, 5 січня», а нижче та сама дорога з пересадкою у Варшаві.
    for (let a = 0; a < list.length; a++) {
      if (a === i || !samePlace(list[a].from, leg.from) || dayOf(list[a]) !== dayOf(leg) || samePlace(list[a].to, leg.to)) continue;
      for (let here = list[a], b = a + 1; b < list.length && (b === i || samePlace(here.to, list[b].from)); b++) {
        if (b === i) continue;
        here = list[b];
        if (samePlace(here.to, leg.to)) return false;
      }
    }
    return true;
  });
}

// ── Житло ─────────────────────────────────────────────────────────────────

/** Про яке місто йдеться: те, яке називають частіше, а з рівних перше. Україна лише тоді, коли іншого немає. */
function mainPlace(places: PlaceValue[]): Place | undefined {
  const count = new Map<string, { place: Place; n: number }>();
  for (const p of places) {
    const key = p.town?.name ?? p.land;
    const known = count.get(key);
    count.set(key, { place: placeOf(p)!, n: (known?.n ?? 0) + (p.land === 'UA' ? 0 : 10) + (p.town ? 1 : 0) });
  }
  return [...count.values()].reduce<{ place?: Place; n: number }>((a, b) => (b.n > a.n ? b : a), { n: 0 }).place;
}

function readStay(values: Value[], hotel: boolean): { stay: Stay; score: number; sure: boolean } | null {
  const dates = values.filter(isDate);
  const by = (role: Mark['role']) => dates.filter((d) => d.role === role).map((d) => d.day);
  let ins = by('in');
  let outs = by('out');
  // «Příjezd 5-го, Odjezd 7-го» поруч зі словом «готель»: приїхали й поїхали, а не навпаки.
  if (hotel && !ins.length && Math.min(...by('arr')) < Math.max(...by('dep'), ...outs)) ins = by('arr');
  if (hotel && ins.length && !outs.length) outs = by('dep').filter((d) => d > Math.min(...ins));
  const days = [...new Set(dates.map((d) => d.day))].sort((a, b) => a - b);
  if (!ins.length && !outs.length && !(hotel && days.length === 2)) return null;
  const from = ins.length ? Math.min(...ins) : days[0];
  const to = outs.length ? Math.max(...outs) : days.find((d) => d > from);
  if (to !== undefined && to < from) return null;
  const place = mainPlace(values.filter(isPlace));
  const score = (ins.length ? 3 : 1) + (outs.length ? 3 : 0) + (place ? 3 : 0) + (hotel ? 2 : 0);
  return { stay: { place, from, ...(to !== undefined && { to }) }, score, sure: hotel && ins.length > 0 && outs.length > 0 };
}

/** Чиясь контора: «Flix SE, München». Зупинку від неї відрізняє підпис або друге місто через тире. */
const stray = (v: Value, i: number, all: Value[]) =>
  isPlace(v) && v.office && !roleOf(v) && !v.joined && !(all[i + 1]?.kind === 'place' && (all[i + 1] as PlaceValue).joined);

export function readRoute({ tokens, stay: hotel, carrier, transport }: Omit<Scan, 'text'>): Route {
  const values = label(tokens).filter((v, i, all) => !stray(v, i, all));
  const done = (found: { legs: Leg[]; stay?: Stay; score: number }): Route => {
    const used = new Set([...found.legs.flatMap((l) => [l.depart, l.arrive]), found.stay?.from, found.stay?.to]);
    return { ...found, guessed: values.some((v) => isDate(v) && v.guessed && used.has(v.day)) };
  };
  const places = values.filter(isPlace);
  const road = split(ends(values));
  const home = readStay(values, hotel);
  const legs = connect(road.legs);
  // Два міста й дві дати є і в банківській виписці. Про дорогу каже перевізник, підпис, «з … до» або стрілка між містами.
  const known = carrier !== undefined || transport !== undefined;
  const moving = known || places.some((p) => p.joined || roleOf(p));
  const whole = moving && legs.some((l) => l.from && l.to && (l.depart ?? l.arrive) !== undefined);
  if (home && (!whole || home.sure || home.score > road.score)) return done({ legs: [], stay: home.stay, score: home.score });
  if (whole || (moving && legs.some((l) => l.from && l.to))) return done({ legs, score: road.score });

  // Дороги не склали. Лишається чесна частина: що видно, те й показуємо.
  const dates = [...new Set(values.filter(isDate).map((d) => d.day))].sort((a, b) => a - b);
  const place = mainPlace(places);
  const towns = new Set(places.map((p) => p.town?.name ?? p.land));
  if (place && place.land !== 'UA' && dates.length === 2 && towns.size === 1)
    return done({ legs: [], stay: { place, from: dates[0], to: dates[1] }, score: 2 });
  if (legs.length && moving) return done({ legs, score: road.score });
  if (known && dates.length && dates.length < 3) return done({ legs: dates.map((depart) => ({ depart })), score: 1 });
  return { legs: [], score: 0, guessed: false };
}
