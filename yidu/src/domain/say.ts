import { country, type CountryCode } from '@/data/countries';
import { type Day, toDay } from '@/lib/dates';
import { clockTime, dayMonth, dayMonthYear, days, daysWord, duration, plural } from '@/lib/uk';
import { bestHour, type HourPoint } from './queues';
import { LIMIT } from './schengen';
import { type Overview, permitsOn, type PersonCheck, type PlanCheck, planVerdict, type Room, tripStart } from './travel';

export type Answer = { headline: string; number: number; line: string };

/** Головна відповідь словами. Число ніколи не стоїть без пояснення, що воно означає. */
export function sayAnswer(o: Overview, day: Day, now: Day): Answer {
  if (o.over > 0) {
    const word = daysWord(o.over);
    if (day < now) return { headline: `${dayMonth(day)} було понад ліміт`, number: o.over, line: word };
    return {
      headline: day === now ? 'Понад ліміт уже' : `${dayMonth(day)} буде понад ліміт`,
      number: o.over,
      line: `${word}. ${o.leaveBy === null ? 'Плануй виїзд якнайшвидше' : `Виїхати треба до ${dayMonth(o.leaveBy)}`}`,
    };
  }
  if (o.until === null && o.why === 'passport')
    return { headline: 'З цим паспортом можна бути', number: 0, line: `${daysWord(0)}. Потрібен новий паспорт` };
  if (o.until === null) {
    const wait = o.opensOn === null ? 0 : o.opensOn - day;
    return {
      headline: "В'їзд закрито ще",
      number: wait,
      line: o.opensOn === null ? daysWord(wait) : `${daysWord(wait)}, відкриється ${dayMonth(o.opensOn)}`,
    };
  }
  const word = daysWord(o.days);
  if (o.inside) {
    const today = day === now;
    const ends =
      o.days === 0
        ? `. ${today ? 'Сьогодні' : dayMonth(day)} останній день`
        : `, до ${dayMonth(o.until)}${o.why === 'passport' ? ' через паспорт' : ''}`;
    return {
      headline: today ? 'Можна лишатись ще' : `${dayMonth(day)} можна ${day < now ? 'було ' : ''}лишатись ще`,
      number: o.days,
      line: word + ends,
    };
  }
  const line = o.why === 'passport' ? `${word}, до ${dayMonth(o.until)} через паспорт` : `${word} поспіль, до ${dayMonth(o.until)}`;
  if (day < now) return { headline: `${dayMonth(day)} можна було бути`, number: o.days, line };
  if (day > now) return { headline: `З ${dayMonth(day)} можна бути`, number: o.days, line };
  return { headline: o.state === 'warn' ? 'Можна бути тільки' : 'Можна бути ще', number: o.days, line };
}

/** Один рядок: для списків, віджета і VoiceOver. */
export function sayShort(o: Overview): string {
  if (o.over > 0) return `понад ліміт на ${days(o.over)}`;
  if (o.until === null && o.why === 'passport') return 'потрібен новий паспорт';
  if (o.until === null) return o.opensOn === null ? "в'їзд закрито" : `в'їзд з ${dayMonth(o.opensOn)}`;
  return o.inside && o.days === 0 ? 'останній день' : `${days(o.days)}, до ${dayMonth(o.until)}`;
}

/** «Олена, Андрій та Софійка» */
export const names = (list: readonly { name: string }[]) =>
  list
    .map((p) => p.name)
    .join(', ')
    .replace(/, ([^,]*)$/, ' та $1');

/** Чого саме бракує одній людині. */
function sayShortage(p: PersonCheck): string {
  if (p.overBy === 0 && p.spoils) return `не вистачить на поїздку ${dayMonth(tripStart(p.spoils))}`;
  if (p.lastGood === null) return "в'їхати ще не можна";
  return `бракує ${p.overBy} ${plural(p.overBy, 'дня', 'днів', 'днів')}`;
}

/** Звідки: країну називаємо, лише коли вона в усіх одна. */
const leaving = (from: readonly CountryCode[], when: string) =>
  `виїхати ${from.every((code) => code === from[0]) ? `${country(from[0]).from} ` : ''}${when}`;

/** Звідки й коли треба виїхати, щоб план удався. */
function sayLeave(people: readonly PersonCheck[]): string {
  const all = people.flatMap((p) => p.leave ?? []);
  const { by, now } = all.reduce((a, b) => (b.by < a.by ? b : a));
  return leaving(
    all.map((x) => x.trip.country),
    now ? 'сьогодні' : `до ${dayMonth(by)}`,
  );
}

/** Умова до чисел, порахованих так, ніби звідти, де люди ще зараз, вони виїжджають сьогодні. */
export const sayIfLeft = (there: readonly CountryCode[]): string => (there.length ? `, якщо ${leaving(there, 'сьогодні')}` : '');

/** Відповідь на план: заголовок і рядок, який спершу називає людину. */
export function sayPlan(check: PlanCheck): { title: string; line: string } {
  const { state, why, who } = planVerdict(check);
  if (state === 'go') return { title: 'Можна їхати', line: 'Днів вистачає' };
  if (why === 'stay') {
    const leave = sayLeave(check.people);
    return { title: `Можна, якщо ${leave}`, line: `${names(who)}: ${leave}` };
  }
  const say =
    why === 'days'
      ? who.length === 1
        ? sayShortage(check.people.find((p) => !p.ok)!)
        : 'не вистачає днів'
      : state === 'warn'
        ? 'перевір паспорт'
        : who.length > 1
          ? 'паспорти не підходять'
          : 'паспорт не підходить';
  const title =
    why === 'days'
      ? 'Не вистачає днів'
      : state === 'warn'
        ? 'Можна, але перевір паспорт'
        : who.length > 1
          ? 'Паспорти не підходять'
          : 'Паспорт не підходить';
  return { title, line: `${names(who)}: ${say}` };
}

function sayPassport(p: PersonCheck): string | null {
  const issue = p.passport.find((i) => i.kind === 'tooOld') ?? p.passport[0];
  if (!issue) return null;
  if (issue.kind === 'tooOld') return p.refused ? 'паспорт виданий понад 10 років тому, з ним не пустять' : 'паспорту понад 10 років';
  const until = `паспорт діє до ${dayMonthYear(toDay(p.traveler.passport.expires!))}`;
  if (!p.refused) return `${until}, може бути замало`;
  return p.lastGood === null ? `${until}, а треба ще 3 місяці після виїзду` : `${until}, тому повернутись треба до ${dayMonth(p.lastGood)}`;
}

/** Що ця поїздка означає для однієї людини. */
export function sayPerson(p: PersonCheck): string[] {
  const passport = sayPassport(p);
  const later = p.spoils && dayMonth(tripStart(p.spoils));
  const line = !p.counts
    ? 'дні тут не рахуються'
    : p.overBy > 0
      ? p.lastGood === null
        ? "цього дня в'їхати ще не можна"
        : `зайві ${days(p.overBy)}, можна до ${dayMonth(p.lastGood)}${later ? `, щоб вистачило на поїздку ${later}` : ''}`
      : later
        ? `на поїздку ${later} днів уже не вистачить`
        : `лишиться ${days(p.leftAfter)}`;
  // Коли не пустить паспорт, скільки днів лишиться, вже не важливо.
  if (passport && p.refused && p.ok) return [passport];
  return [line, p.leave && `${p.ok ? '' : 'навіть '}якщо ${sayLeave([p])}`, passport].filter((x) => x !== null);
}

/**
 * Підказка до чисел під датами: що вони означають і хто тримає всіх. Перше число це день `from`.
 * `there`: країни, звідки хтось іще не виїхав.
 */
export function sayRoom(rooms: readonly Room[], from: Day, people: number, there: readonly CountryCode[] = []): string {
  const [{ days: left, who, why }] = rooms;
  const group = people > 1;
  if (rooms.every((r) => r.days === Infinity))
    return `Обмеження немає, поки діє ${permitsOn(who, from)[0]?.kind === 'protection' ? 'захист' : 'посвідка'}`;
  if (why === 'passport') {
    if (left === 0) return group ? `${who.name}: потрібен новий паспорт` : 'Потрібен новий паспорт';
    const last = dayMonth(from + left - 1);
    return group ? `Через паспорт ${who.name} має повернутись до ${last}` : `Через паспорт повернутись треба до ${last}`;
  }
  const only = sayIfLeft(there);
  if (!group) return `Під датою: скільки днів можна бути${only}`;
  return left < LIMIT
    ? `Під датою: скільки днів можна${only}. Найменше має ${who.name}`
    : `Під датою: скільки днів можна бути разом${only}`;
}

/** Заради меншої різниці чекати не варто. */
const WORTH = 15;

/** Коли краще їхати, якщо відомі черги на добу вперед. Перша точка це зараз. */
export function sayForecast(points: readonly HourPoint[]): { title: string; line: string } | null {
  const best = bestHour(points);
  if (!best) return null;
  const now = points[0].minutes;
  const title = `Краще о ${clockTime(best.at)}`;
  if (now === null) return { title, line: 'зараз пункт зачинений' };
  if (best.at === points[0].at) return { title: 'Найкраще зараз', line: 'далі черга лише росте' };
  const saves = now - best.minutes;
  if (saves < WORTH) return { title: 'Можна їхати зараз', line: 'протягом доби суттєво менше не буде' };
  return { title, line: `на ${duration(saves)} менше, ніж зараз` };
}

/** За скільки хвилин у черзі випивають склянку чаю. */
const TEA = 20;

/** Черга, поміряна чаєм: годинник і так перед очима, а це вже можна розповісти рідним. */
export function sayTea(minutes: number): { cups: number; line: string } {
  const cups = Math.max(0, Math.floor(minutes / TEA));
  return { cups, line: cups === 0 ? 'Перший чай ще гарячий' : `Це вже ${cups} ${plural(cups, 'чай', 'чаї', 'чаїв')}` };
}

/** Про які речі Клек має що сказати окремо. Решту вкладають мовчки. */
const ABOUT: Record<string, string> = {
  passport: 'Паспорт на місці. Перевірено всьоме',
  food: 'Торбу з їжею не обговорюємо. Її беремо',
  ticket: 'Місце біля вікна. Краєвид безкоштовний',
  birth: 'Свідоцтво є. Тепер питання, скільки разів спитають «ще довго?»',
  roaming: 'Роумінг є. Пообіцяй писати своїм',
};

/** Що каже Клек біля торби. `done`: що вже поклали, в тому порядку, в якому клали. */
export function sayPacking({ done, total, left }: { done: readonly string[]; total: number; left: number }): string {
  if (done.length >= total) return 'Торба закрилась. Не питай як. Просто не відкривай';
  if (left <= 0) return 'Посидьмо хвилинку. Паспорт? Вода? Їдьмо';
  if (left === 1) return "Виїзд о п'ятій. Підйом о четвертій. Сон — як вийде";
  const last = done.at(-1);
  if (!last) return 'Документи, зарядка, ключі. Решту докупиш';
  return ABOUT[last] ?? 'Картата сумка бачила більше країн, ніж паспорт';
}
