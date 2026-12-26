import { country } from '@/data/countries';
import { crossing } from '@/data/crossings';
import { type Day } from '@/lib/dates';
import { clockTime, dayMonth, daysWord, relativeDay } from '@/lib/uk';
import type { Data, QueueSession } from './changes';
import { queueState } from './queues';
import { sayShort } from './say';
import { barcode, LIMIT } from './schengen';
import { countedStays, nextTrip, type Overview, overview, type Traveler, tripStart, type Verdict } from './travel';
import { EMPTY } from './widget-empty';

/** Усе, що треба намалювати віджету. Він живе окремо від застосунку і сам нічого не рахує. */
export type WidgetProps = {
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
  /** Один рядок над годинником. */
  short: string;
  /** Частка від 90 днів, яка ще лишилась. */
  share: number;
  /** Вікно 180 днів, по три дні в рисці: «1», якщо людина була тоді в Шенгені. */
  bars: string;
  used: string;
  next: { title: string; line: string } | null;
};

export type WidgetEntry = { day: Day; props: WidgetProps };

type Said = Pick<WidgetProps, 'headline' | 'number' | 'unit' | 'line' | 'lock' | 'short'>;

function say(o: Overview, day: Day): Said {
  const words = (headline: string, n: number, after: string, lock: string): Said => {
    const unit = daysWord(n);
    return { headline, number: String(n), unit, line: after ? `${unit}, ${after}` : unit, lock, short: sayShort(o) };
  };
  if (o.over > 0) return words('Понад ліміт уже', o.over, 'час виїжджати', 'понад ліміт');
  if (o.until === null && o.why === 'passport') return words('З цим паспортом', 0, 'потрібен новий', 'потрібен новий паспорт');
  if (o.until === null)
    return words("В'їзд закрито ще", o.opensOn === null ? 0 : o.opensOn - day, o.opensOn === null ? '' : `до ${dayMonth(o.opensOn)}`, "в'їзд закрито");
  const until = `до ${dayMonth(o.until)}`;
  if (!o.inside) return words('Можна бути ще', o.days, until, until);
  return o.days === 0 ? words('Можна лишатись ще', 0, 'сьогодні останній', 'сьогодні останній день') : words('Можна лишатись ще', o.days, until, until);
}

/** Скільки днів в одній рисці: 180 тоненьких на такому розмірі злились би в сіру пляму. */
const SLICE = 3;

const barsOf = (code: boolean[]): string =>
  Array.from({ length: code.length / SLICE }, (_, i) => (code.slice(i * SLICE, (i + 1) * SLICE).some(Boolean) ? '1' : '0')).join('');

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
  const person: Traveler | undefined = travelers.find((t) => t.id === activeId) ?? travelers[0];
  if (!person) return [];
  const name = sample ? 'Приклад' : travelers.length > 1 ? person.name : '';
  const entries = Array.from({ length: count }, (_, i): WidgetEntry => {
    const day = today + i;
    const o = overview(trips, person, day, day);
    const trip = nextTrip(trips, person, day);
    return {
      day,
      props: {
        state: o.state,
        name,
        ...say(o, day),
        share: o.days / LIMIT,
        bars: barsOf(barcode(countedStays(trips, person, day).filter((s) => s.start <= day), day)),
        used: `використано ${o.used} з ${LIMIT}`,
        next: trip ? { title: country(trip.country).name, line: relativeDay(tripStart(trip), day) } : null,
      },
    };
  });
  return [
    ...entries,
    {
      day: today + count,
      props: { ...EMPTY, name, headline: 'Давно не оновлювалось' },
    },
  ];
}

/** Таймер черги на заблокованому екрані та в Dynamic Island. */
export type QueueProps = {
  place: string;
  since: string;
  /** Коли приблизно підійде черга, словами. Порожнє: невідомо. */
  until: string;
  /** Назва символу SF: чим людина їде. */
  icon: 'bus.fill' | 'car.fill' | 'figure.walk';
  startedAt: number;
  /** Звідки й куди: кінці лінії, по якій повзе час. Порожні, якщо пункт невідомий. */
  from: string;
  to: string;
  /** Те саме, що `until`, числом; null: лінія лишається без руху. */
  endsAt: number | null;
  level: Verdict;
  /** Яким стане рівень, коли система перейде межу без застосунку. */
  then: Verdict;
};

const HOUR = 3_600_000;
const ICON = { bus: 'bus.fill', car: 'car.fill', foot: 'figure.walk' } as const;

export function queueActivity(queue: QueueSession, now: number): { props: QueueProps; staleAt: number | undefined } {
  const place = crossing(queue.crossingId);
  const { level, until, late } = queueState(queue, now);
  const out = queue.direction === 'out';
  const next = { go: { then: 'warn', hours: 1 }, warn: { then: 'stop', hours: 3 }, stop: { then: 'stop', hours: 0 } } as const;
  const { then, hours } = next[level];
  return {
    props: {
      place: place?.ua ?? 'Черга на кордоні',
      since: `У черзі з ${clockTime(queue.startedAt)}`,
      until: until ? `орієнтовно о ${clockTime(until)}` : late ? 'довше, ніж показувала черга' : '',
      icon: ICON[queue.mode],
      startedAt: queue.startedAt,
      from: (out ? place?.ua : place?.foreign) ?? '',
      to: (out ? place?.foreign : place?.ua) ?? '',
      endsAt: until,
      level,
      then,
    },
    staleAt: hours ? queue.startedAt + hours * HOUR : undefined,
  };
}
