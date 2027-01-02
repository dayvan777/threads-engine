import { country } from '@/data/countries';
import { crossing } from '@/data/crossings';
import { type Day } from '@/lib/dates';
import { clockTime, dayMonth, dayMonthShort, daysWord, relativeDay } from '@/lib/uk';
import type { Data, Mode, QueueSession } from './changes';
import { queueState } from './queues';
import { sayShort } from './say';
import { nextTrip, type Overview, overview, type Traveler, tripStart, type Verdict } from './travel';
import { AUTO, EMPTY, FAMILY } from './widget-empty';

/** Одна людина на віджеті. */
export type Face = {
  state: Verdict | 'neutral';
  /** Порожнє, коли людина одна: тоді й так зрозуміло, чий це рахунок. У прикладі так і написано. */
  name: string;
  headline: string;
  number: string;
  unit: string;
  /** Під числом: «днів, до 9 березня». */
  line: string;
  /** На заблокованому екрані заголовка нема, там під «75 днів» стоїть лише це. */
  lock: string;
  /** Найкоротше, для клаптика в родині: «до 9 бер». */
  brief: string;
  /** Один рядок над годинником. */
  short: string;
  /** Скільки з 90 днів уже використано: стільки хрестиків вишито на смужці. */
  used: number;
  /** Скільки лишилось: що менше, то нижче сонце. */
  left: number;
  /** Немає поїздки, немає й поля: порожніх значень спільна пам'ять віджетів у iOS не приймає, застосунок падає. */
  next?: { title: string; line: string };
};

/** Усе, що треба намалювати віджету. Він живе окремо від застосунку і сам нічого не рахує. */
export type WidgetProps = {
  people: Face[];
  /** Котрого з них вибрано в застосунку. */
  active: number;
};

export type WidgetEntry = { day: Day; props: WidgetProps };

/** На скільки днів наперед віджет знає відповідь сам. */
export const AHEAD = 60;

type Said = Pick<Face, 'headline' | 'number' | 'unit' | 'line' | 'lock' | 'brief' | 'short'>;

function say(o: Overview, day: Day): Said {
  const words = (headline: string, n: number, after: string, lock: string, brief: string): Said => {
    const unit = daysWord(n);
    return { headline, number: String(n), unit, line: after ? `${unit}, ${after}` : unit, lock, brief, short: sayShort(o) };
  };
  if (o.over > 0) return words('Понад ліміт уже', o.over, 'час виїжджати', 'понад ліміт', 'понад ліміт');
  if (o.until === null && o.why === 'passport')
    return words('З цим паспортом', 0, 'потрібен новий', 'потрібен новий паспорт', 'новий паспорт');
  if (o.until === null)
    return o.opensOn === null
      ? words("В'їзд закрито ще", 0, '', "в'їзд закрито", "в'їзд закрито")
      : words("В'їзд закрито ще", o.opensOn - day, `до ${dayMonth(o.opensOn)}`, "в'їзд закрито", `в'їзд з ${dayMonthShort(o.opensOn)}`);
  const until = `до ${dayMonth(o.until)}`;
  const brief = `до ${dayMonthShort(o.until)}`;
  if (!o.inside) return words('Можна бути ще', o.days, until, until, brief);
  return o.days === 0
    ? words('Можна лишатись ще', 0, 'сьогодні останній', 'сьогодні останній день', 'останній день')
    : words('Можна лишатись ще', o.days, until, until, brief);
}

/** Імена на віджеті й у списку «Чиї дні» мають збігатись і не повторюватись. */
const namesOf = (travelers: readonly Traveler[]): string[] =>
  travelers.map(({ name }, i) => {
    const same = travelers.slice(0, i).filter((t) => t.name === name).length;
    return same ? `${name} (${same + 1})` : name;
  });

/** Що можна вибрати в налаштуванні віджета. Обране значення система показує як є, тож це самі слова, а не коди. */
export const whoseDays = (travelers: readonly Traveler[]): { value: string; name: string; subtitle?: string }[] => {
  const same = (value: string) => ({ value, name: value });
  if (travelers.length < 2) return [same('Мої дні')];
  return [{ ...same(AUTO), subtitle: 'Той, кого там вибрано' }, same(FAMILY), ...namesOf(travelers).map(same)];
};

/** Розміри віджетів Apple дає лише таблицею. Коротша сторона екрана, від якої пропорції, малий віджет, круглий. */
const FITS: [side: number, ratio: number, small: number, circle: number][] = [
  [0, 0, 141, 68],
  [360, 0, 148, 68],
  [360, 1.9, 155, 72],
  [390, 1.9, 158, 72],
  [414, 0, 157, 72],
  [414, 1.9, 169, 76],
  [428, 1.9, 170, 76],
  // iPad
  [744, 0, 141, 72],
  [810, 0, 146, 72],
  [820, 0, 150, 72],
  [954, 0, 162, 72],
  [1024, 0, 170, 72],
];
/** Наскільки зменшити малюнок на цьому екрані: `k` відносно 170 точок, `lock` це круглий на заблокованому. */
export function widgetFit({ width, height }: { width: number; height: number }): { k: number; lock: number } {
  const side = Math.min(width, height);
  const ratio = Math.max(width, height) / side;
  const [, , small, lock] = FITS.filter(([from, least]) => side >= from && ratio >= least).at(-1) ?? FITS[0];
  return { k: small / 170, lock };
}

/**
 * Записи віджета на кілька тижнів наперед: опівночі система сама перегортає на наступний,
 * тому число правильне, навіть якщо застосунок не відкривали.
 */
export function widgetTimeline(
  { trips, travelers, activeId }: Pick<Data, 'trips' | 'travelers' | 'activeId'>,
  today: Day,
  count: number,
  sample = false,
): WidgetEntry[] {
  if (travelers.length === 0) return [];
  const chosen = Math.max(
    0,
    travelers.findIndex((t) => t.id === activeId),
  );
  // Приклад це одна вигадана людина: родину з чужими іменами на своєму екрані не показуємо.
  const people = sample ? [travelers[chosen]] : travelers;
  const names = sample ? ['Приклад'] : people.length > 1 ? namesOf(people) : [''];
  const active = sample ? 0 : chosen;

  const face = (person: Traveler, name: string, day: Day): Face => {
    const o = overview(trips, person, day, day);
    const trip = nextTrip(trips, person, day);
    return {
      state: o.state,
      name,
      ...say(o, day),
      used: o.used,
      left: o.days,
      ...(trip && { next: { title: country(trip.country).name, line: relativeDay(tripStart(trip), day) } }),
    };
  };
  const entries = Array.from({ length: count }, (_, i): WidgetEntry => ({
    day: today + i,
    props: { people: people.map((p, at) => face(p, names[at], today + i)), active },
  }));
  return [
    ...entries,
    { day: today + count, props: { people: names.map((name) => ({ ...EMPTY, name, headline: 'Давно не оновлювалось' })), active } },
  ];
}

/** Таймер черги на заблокованому екрані та в Dynamic Island. */
export type QueueProps = {
  /** Дорога: «Шегині – Медика». */
  title: string;
  /** Коротко, для годинника: український бік. */
  place: string;
  /** «з 14:05» */
  since: string;
  /** Коли приблизно підійде черга, словами. Порожнє: невідомо. */
  until: string;
  /** Чим людина їде. */
  mode: Mode;
  startedAt: number;
  /** Те саме, що `until`, числом; null: дорога лишається без руху. */
  endsAt: number | null;
  level: Verdict;
  /** Яким стане рівень, коли система перейде межу без застосунку. */
  then: Verdict;
};

const HOUR = 3_600_000;

export function queueActivity(queue: QueueSession, now: number): { props: QueueProps; staleAt: number | undefined } {
  const place = crossing(queue.crossingId);
  const { level, until, late } = queueState(queue, now);
  const ends = place && (queue.direction === 'out' ? [place.ua, place.foreign] : [place.foreign, place.ua]);
  const next = { go: { then: 'warn', hours: 1 }, warn: { then: 'stop', hours: 3 }, stop: { then: 'stop', hours: 0 } } as const;
  const { then, hours } = next[level];
  return {
    props: {
      title: ends?.join(' – ') ?? 'Черга на кордоні',
      place: place?.ua ?? 'Черга на кордоні',
      since: `з ${clockTime(queue.startedAt)}`,
      until: until ? `орієнтовно о ${clockTime(until)}` : late ? 'довше, ніж показувала черга' : '',
      mode: queue.mode,
      startedAt: queue.startedAt,
      endsAt: until,
      level,
      then,
    },
    staleAt: hours ? queue.startedAt + hours * HOUR : undefined,
  };
}
