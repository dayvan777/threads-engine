import type { CountryCode } from '@/data/countries';
import { type Day, toDay, toISO } from '@/lib/dates';
import { type Data, saveTrip } from './changes';
import type { Draft } from './ticket';
import type { Transport, Trip } from './travel';

/** Скільки днів різниці між записом і квитком це ще уточнення, а не інша поїздка. */
const ABOUT = 3;

/** Уже записано; дати інші; квиток додому закриває поїздку, що триває. */
export type Fit = { kind: 'new' } | { kind: 'same' | 'update' | 'close'; trip: Trip };

const firstDay = (t: Trip) => toDay(t.start);
const lastDay = (t: Trip) => (t.end === null ? Infinity : toDay(t.end));

/** Скільки вже прожитих днів поїздки зникне, якщо поставити їй дати з квитка. Загублений день це зайвий день у рахунку людини. */
function lost(t: Trip, start: Day, end: Day | null, today: Day): number {
  const from = firstDay(t);
  const to = Math.min(lastDay(t), today);
  if (to < from) return 0;
  const before = Math.min(to + 1, Math.max(from, start)) - from;
  const after = end === null ? 0 : to - Math.max(from - 1, Math.min(to, end));
  return before + after;
}

/** Чи є вже така поїздка: уточнити записану краще, ніж завести другу таку саму. `trips`: поїздки цих людей. */
function fitTrip({ country, start, end, way }: Pick<Draft, 'country' | 'start' | 'end' | 'way'>, trips: readonly Trip[], today: Day): Fit {
  if (way === 'home' && start === null) {
    if (end === null) return { kind: 'new' };
    // Відкриту поїздку квиток додому закриває, хоч би з якої країни їхали: дорогою могли змінити не одну.
    const trip = trips
      .filter((t) => firstDay(t) <= end && (t.end === null || (t.country === country && lastDay(t) >= end - ABOUT)))
      .sort((a, b) => Math.abs(lastDay(a) - end) - Math.abs(lastDay(b) - end) || firstDay(b) - firstDay(a))[0];
    if (!trip) return { kind: 'new' };
    return { kind: trip.end === null ? 'close' : lastDay(trip) === end ? 'same' : 'update', trip };
  }
  if (!country || start === null) return { kind: 'new' };
  const near = trips.filter((t) => {
    const [from, to] = [firstDay(t), lastDay(t)];
    // Виїхали й того самого дня в'їхали знову: спільний день є, а поїздки дві.
    const hop = from !== to && start !== end && (to === start || from === end);
    // Квиток лише туди: поїздку могли записати приблизно, на день-два пізніше.
    return (
      t.country === country && from <= (end ?? start + ABOUT) && to >= start && !hop && (t.rough || lost(t, start, end, today) <= ABOUT)
    );
  });
  const same = near.find((t) => firstDay(t) === start && (end === null || lastDay(t) === end));
  return same ? { kind: 'same', trip: same } : near.length ? { kind: 'update', trip: near[0] } : { kind: 'new' };
}

/** Правки людини поверх прочитаного. `end: null`: виїзд стерто, бо вибрали інший в'їзд. */
export type Edits = { country?: CountryCode; start?: Day; end?: Day | null; open?: boolean; transport?: Transport; who?: string[] };

export type Plan = {
  country: CountryCode | null;
  start: Day | null;
  end: Day | null;
  /** Ще там: дня виїзду немає, лічильник іде далі. */
  open: boolean;
  transport?: Transport;
  who: string[];
  fit: Fit;
  /** Про що спитати далі. null: можна записувати. */
  missing: 'country' | 'start' | 'end' | null;
  /** Поїздка, яка вийде. */
  next: Trip | null;
};

/** Складає поїздку з квитка, правок людини і того, що вже записано. Нічого не вгадує: чого немає, те `missing`. */
export function planOf(draft: Draft, edits: Edits, { trips, me, today }: { trips: readonly Trip[]; me: string; today: Day }): Plan {
  const read = {
    country: edits.country ?? draft.country,
    start: edits.start ?? draft.start,
    end: edits.end !== undefined ? edits.end : draft.end,
    way: draft.way,
  };
  const look = (who: readonly string[]) =>
    fitTrip(
      read,
      trips.filter((t) => t.travelerIds.some((id) => who.includes(id))),
      today,
    );
  const own = look([me]);
  const who = edits.who ?? (own.kind === 'new' ? [me] : own.trip.travelerIds);
  const found = look(who);
  const old = found.kind === 'new' ? null : found.trip;
  const fit: Fit = old && found.kind === 'same' && who.some((id) => !old.travelerIds.includes(id)) ? { kind: 'update', trip: old } : found;

  const country = edits.country ?? old?.country ?? draft.country;
  const start = read.start ?? (old && firstDay(old));
  const kept = old?.end && start !== null && toDay(old.end) >= start ? toDay(old.end) : null;
  const end = edits.end !== undefined ? edits.end : (draft.end ?? kept);
  const transport = edits.transport ?? draft.transport ?? old?.transport;
  const open = end === null && start !== null && start <= today && (edits.open ?? (old !== null && old.end === null));
  const missing = country === null ? 'country' : start === null ? 'start' : end === null && !open ? 'end' : null;

  const { rough, ...rest } = old ?? { id: 'new' };
  const next: Trip | null =
    country === null || start === null || missing
      ? null
      : {
          ...rest,
          travelerIds: who,
          country,
          start: toISO(start),
          end: end === null ? null : toISO(end),
          ...(transport && { transport }),
          // На квитку лише одна з дат: друга лишається приблизною.
          ...(rough && (read.start === null || read.end === null) && { rough }),
        };
  return { country, start, end, open, transport, who, fit, missing, next };
}

/** Записує поїздку. Хто був у ній, але цим квитком не їде, лишається зі своїми датами. */
export function keepPlan(data: Data, { fit, next }: Pick<Plan, 'fit' | 'next'>, newId: () => string): Data {
  if (!next) return data;
  if (fit.kind === 'new') return saveTrip(data, { ...next, id: newId() });
  const staying = fit.trip.travelerIds.filter((id) => !next.travelerIds.includes(id));
  return staying.length ? saveTrip(saveTrip(data, { ...fit.trip, travelerIds: staying }), { ...next, id: newId() }) : saveTrip(data, next);
}
