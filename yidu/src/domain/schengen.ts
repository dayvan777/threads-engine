import type { Day } from '@/lib/dates';

/**
 * Правило короткого перебування: не більше 90 днів у будь-якому періоді зі 180 днів.
 * День в'їзду це перший день перебування, день виїзду останній, обидва рахуються
 * (Шенгенський кодекс про кордони, ст. 6).
 */
export const LIMIT = 90;
export const WINDOW = 180;

/** Перебування з першого до останнього дня включно. */
export type Stay = { start: Day; end: Day };

/** Об'єднує поїздки, що перетинаються або йдуть упритул, щоб жоден день не порахувати двічі. */
export function mergeStays(stays: readonly Stay[]): Stay[] {
  const sorted = stays.filter((s) => s.end >= s.start).sort((a, b) => a.start - b.start);
  const merged: Stay[] = [];
  for (const s of sorted) {
    const last = merged[merged.length - 1];
    if (last && s.start <= last.end + 1) last.end = Math.max(last.end, s.end);
    else merged.push({ ...s });
  }
  return merged;
}

const overlap = (s: Stay, from: Day, to: Day) => Math.max(0, Math.min(s.end, to) - Math.max(s.start, from) + 1);

/** Те саме, що `usedOn`, для вже об'єднаних поїздок. */
function usedIn(merged: readonly Stay[], day: Day): number {
  let used = 0;
  for (const s of merged) used += overlap(s, day - WINDOW + 1, day);
  return used;
}

/** Скільки днів перебування потрапляє у 180 днів, які закінчуються обраним днем. */
export const usedOn = (stays: readonly Stay[], day: Day): number => usedIn(mergeStays(stays), day);

/** Дні перебування, в які ліміт уже перевищено, від найдавнішого. */
export function violations(stays: readonly Stay[], from: Day, to: Day): Day[] {
  const merged = mergeStays(stays);
  const bad: Day[] = [];
  for (const s of merged)
    for (let d = Math.max(s.start, from); d <= Math.min(s.end, to); d++) if (usedIn(merged, d) > LIMIT) bad.push(d);
  return bad;
}

/** Останній день, коли умова ще виконується. `from` підходить завжди, а після першого «ні» далі теж «ні». */
export function lastWhere(from: Day, to: Day, fits: (day: Day) => boolean): Day {
  while (from < to) {
    const middle = Math.ceil((from + to) / 2);
    if (fits(middle)) from = middle;
    else to = middle - 1;
  }
  return from;
}

export type MaxStay = { days: number; until: Day | null };

/** Скільки днів поспіль можна пробути, якщо бути в Шенгені починаючи з дня `from`. */
export function maxStay(stays: readonly Stay[], from: Day): MaxStay {
  let days = 0;
  while (days <= LIMIT && usedOn([...stays, { start: from, end: from + days }], from + days) <= LIMIT) days++;
  return { days, until: days === 0 ? null : from + days - 1 };
}

export type Assessment = {
  /** Поїздка вміщається і не ламає нічого пізніше. */
  ok: boolean;
  /** Днів у поїздці разом із днями в'їзду та виїзду. */
  length: number;
  /** На скільки днів її треба скоротити. Нуль, коли сама вона вміщається і заважає лише пізнішій. */
  overBy: number;
  /** Останній день, до якого можна бути, нічого не порушивши ні зараз, ні потім; null, якщо не можна навіть в'їхати. */
  lastGood: Day | null;
  usedAtEnd: number;
  leftAfter: number;
  /** Перший день іншої записаної поїздки, який стане порушенням через цю. */
  breaksLater: Day | null;
};

const covers = (stays: readonly Stay[], day: Day) => stays.some((s) => day >= s.start && day <= s.end);

/**
 * Дні, які стають порушенням через нову поїздку: у ній самій і в тому, що записано поруч.
 * Порушення, яке було й без неї, на її рахунок не пишемо.
 */
function conflicts(stays: readonly Stay[], counted: readonly Stay[], from: Day): Day[] {
  const all = [...stays, ...counted];
  const horizon = Math.max(from, ...all.map((s) => s.end));
  const before = new Set(violations(stays, from, horizon));
  return violations(all, from, horizon).filter((d) => covers(counted, d) || !before.has(d));
}

/** `counted`: дні поїздки, які входять у правило. Там, де діє посвідка, дні не рахуються. */
export function assessTrip(stays: readonly Stay[], trip: Stay, counted: readonly Stay[] = [trip]): Assessment {
  const bad = conflicts(stays, counted, trip.start);
  /** Чи все добре, якщо виїхати цього дня. Довша поїздка лише додає днів. */
  const fits = (end: Day) => {
    const cut = counted.filter((s) => s.start <= end).map((s) => ({ start: s.start, end: Math.min(s.end, end) }));
    return conflicts(stays, cut, trip.start).length === 0;
  };
  const last = bad.length === 0 ? trip.end : lastWhere(trip.start - 1, trip.end, fits);
  const usedAtEnd = usedOn([...stays, ...counted], trip.end);
  return {
    ok: bad.length === 0,
    length: trip.end - trip.start + 1,
    overBy: bad.some((d) => covers(counted, d)) ? trip.end - last : 0,
    lastGood: last < trip.start ? null : last,
    usedAtEnd,
    leftAfter: Math.max(0, LIMIT - usedAtEnd),
    breaksLater: bad.find((d) => !covers(counted, d)) ?? null,
  };
}

/**
 * Найраніший день, з якого можна поїхати на `days` днів окремою поїздкою:
 * вона не накладається на вже записані і не ламає жодної пізнішої.
 */
export function earliestStart(stays: readonly Stay[], from: Day, days: number, counted: (trip: Stay) => readonly Stay[] = (trip) => [trip]): Day | null {
  if (days < 1) return null;
  const lastEnd = Math.max(from, ...stays.map((s) => s.end));
  // Через 90 днів після останньої поїздки ліміт відновлюється повністю, далі шукати нема чого.
  for (let start = from; start <= lastEnd + LIMIT + 1; start++) {
    const trip = { start, end: start + days - 1 };
    if (stays.some((s) => s.start <= trip.end && s.end >= start)) continue;
    if (conflicts(stays, counted(trip), start).length === 0) return start;
  }
  return null;
}

/** Посвідка, яка діє ще щонайменше рік, поїздки вже не обмежує. */
export const NO_LIMIT = LIMIT + 365;

/**
 * Для кожного дня від `from` до `to`: на скільки днів поспіль можна в'їхати, не зламавши нічого пізніше.
 * Те саме, що перевіряти `assessTrip` на кожну довжину, але за один прохід по днях: календар питає про сотні днів одразу.
 * `free`: коли діють документи, з якими дні не рахуються. Infinity: обмеження немає.
 */
export function longestStays(stays: readonly Stay[], from: Day, to: Day, free: readonly Stay[] = []): number[] {
  const merged = mergeStays(stays);
  const most = free.length ? NO_LIMIT : LIMIT;
  const first = from - WINDOW;
  const size = Math.max(to + most, ...merged.map((s) => s.end)) - first + 1;
  const days = (list: readonly Stay[]) => {
    const marks = new Uint8Array(size);
    for (const s of list) marks.fill(1, Math.max(0, s.start - first), Math.max(0, s.end - first + 1));
    return marks;
  };
  const there = days(merged);
  const spared = days(free);

  /** Чи всі дні від `start` лишаються в межах, якщо бути там `length` днів поспіль. */
  const fits = (start: number, length: number) => {
    const own = (i: number) => i >= start && i < start + length && spared[i] === 0;
    const at = (i: number) => (own(i) ? 1 : there[i]);
    let used = 0;
    let before = 0;
    for (let i = start - WINDOW; i < start; i++) {
      used += there[i];
      before += there[i];
    }
    for (let i = start; i < size; i++) {
      used += at(i) - at(i - WINDOW);
      before += there[i] - there[i - WINDOW];
      // Порушення, яке було й без цієї поїздки, на її рахунок не пишемо.
      if (at(i) && used > LIMIT && (own(i) || before <= LIMIT)) return false;
    }
    return true;
  };

  return Array.from({ length: to - from + 1 }, (_, i) => {
    const longest = lastWhere(0, most, (length) => fits(WINDOW + i, length));
    return free.length && longest === most ? Infinity : longest;
  });
}

/**
 * Скільки днів понад ліміт набігло станом на день `on`. Нуль, коли сам цей день у межах:
 * давнє перевищення, після якого минуло понад 180 днів, сьогодні вже нічого не означає.
 */
export function overstay(stays: readonly Stay[], on: Day): number {
  const bad = violations(stays, -Infinity, on);
  let first = bad.length - 1;
  if (bad[first] !== on) return 0;
  while (first > 0 && bad[first] - bad[first - 1] < WINDOW) first--;
  return bad.length - first;
}

/** 180 рисок: true там, де людина була в Шенгені. Остання риска це обраний день. */
export function barcode(stays: readonly Stay[], day: Day): boolean[] {
  const merged = mergeStays(stays);
  return Array.from({ length: WINDOW }, (_, i) => {
    const d = day - WINDOW + 1 + i;
    return merged.some((s) => d >= s.start && d <= s.end);
  });
}
