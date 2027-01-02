import type { Mood } from '@/art/stork';
import { country, type CountryCode, isSchengen } from '@/data/countries';
import { sayPlan } from '@/domain/say';
import type { Draft, Ticket } from '@/domain/ticket';
import type { Plan } from '@/domain/ticket-plan';
import { type checkTrip, type Room, tripEnd, tripStart, untilOf, WARN_AT } from '@/domain/travel';
import { type Day, dayOfMonth, yearMonth } from '@/lib/dates';
import { capitalize, dateRangeSmart, dayMonth, dayMonthSmart, daysWord } from '@/lib/uk';
import type { Verdict } from '@/theme';
import type { Trouble } from './read';

/** Небо екрана: колір, слова і, якщо є що рахувати, число. `spoken`: число разом зі словами, одним реченням для VoiceOver. */
export type Sky = { state: Verdict; mood: Mood; title: string; lines: string[]; number?: number; spoken?: string };

type Input = {
  draft: Draft;
  plan: Plan;
  /** Відповідь на поїздку, коли вона вже складена. */
  seen: ReturnType<typeof checkTrip> | null;
  /** Скільки днів є з дня в'їзду, коли виїзду ще не знаємо. */
  room: Room | undefined;
  /** Перший день, коли вже можна в'їхати. */
  opens: Day | null;
  today: Day;
};

const MOOD = { go: 'happy', warn: 'worry', stop: 'worry' } as const;
const say = (state: Verdict, mood: Mood, title: string, line: string): Sky => ({ state, mood, title, lines: [line] });
const count = (state: Verdict, title: string, number: number, lines: string[], glue = '. '): Sky => ({
  state,
  mood: MOOD[state],
  title,
  number,
  lines,
  spoken: `${title}${glue}${number} ${lines.join(', ')}`,
});

/** Відповідь на квиток. Чого не видно, про те питаємо, а не вгадуємо. */
export function skyOf({ draft, plan, seen, room, opens, today }: Input): Sky {
  const { country: code, start, missing, fit, open } = plan;
  if (draft.way === 'inside') return say('go', 'happy', 'Це поїздка Україною', 'Днів за кордоном вона не забирає, тож записувати нічого.');
  if (missing === 'country' || code === null)
    return say('go', 'talk', 'Яка це країна?', `${start === null ? 'Її' : 'Дату знайдено, а країни'} на квитку не видно. Вибери її нижче.`);
  if (missing === 'start' || start === null)
    return draft.way === 'home'
      ? say('go', 'talk', "Коли був в'їзд?", 'Це квиток додому. Вибери день, коли поїздка почалась.')
      : say('go', 'talk', 'Коли їдеш?', 'Країну знайдено, а дати на квитку не видно. Вибери її в календарі.');
  if (!seen) {
    if (start <= today) return say('go', 'talk', 'Ще там чи вже вдома?', 'Квиток лише туди. Вибери день виїзду або познач «Ще там».');
    const until = untilOf(room, start);
    if (!room || until === undefined)
      return say('go', 'happy', 'Днів вистачає', `${capitalize(country(code).in)} дні не рахуються. Вибери день виїзду.`);
    if (until === null)
      return room.why === 'passport'
        ? say('stop', 'worry', 'Потрібен новий паспорт', `${room.who.name}: з цим паспортом на ${dayMonth(start)} не пустять.`)
        : say(
            'stop',
            'worry',
            `${dayMonth(start)} в'їхати ще не можна`,
            opens === null ? 'Вибери іншу дату.' : `Можна буде з ${dayMonthSmart(opens, today)}.`,
          );
    const by = `до ${dayMonth(until)}${room.why === 'passport' ? ' через паспорт' : ''}`;
    return count(
      room.days <= WARN_AT ? 'warn' : 'go',
      `З ${dayMonthSmart(start, today)} можна бути`,
      room.days,
      [`${daysWord(room.days)} поспіль`, by],
      ' ',
    );
  }
  const length = seen.end - seen.start + 1;
  const when = open ? `з ${dayMonthSmart(seen.start, today)}, ще там` : dateRangeSmart(seen.start, seen.end, today);
  const lines = [`${daysWord(length)} ${country(code).in}`, when];
  const { state } = seen.verdict;
  if (fit.kind === 'same') return count(seen.end < today ? 'go' : state, 'Ця поїздка вже записана', length, lines);
  if (seen.end < today) return count('go', 'Ця поїздка вже була', length, lines);
  const answer = sayPlan(seen.check);
  // Кому й скільки бракує, видно одразу. А хто вже там, того «можна їхати» тільки збило б з пантелику.
  return count(state, state !== 'go' ? answer.line : seen.start <= today ? 'Днів вистачає' : answer.title, length, lines);
}

/** «5 або 6 січня»: у яку з ночей буде кордон, квиток не каже. */
const either = ([a, b]: [Day, Day]) =>
  `${yearMonth(a).month === yearMonth(b).month ? dayOfMonth(a) : dayMonth(a)} ${b - a > 1 ? 'чи пізніше, до' : 'або'} ${dayMonth(b)}`;
const names = (codes: readonly CountryCode[]) => codes.map((code) => country(code).name).join(', ');

/** Що важливо знати про прочитане: де ми щось припустили і чого одна поїздка не покриває. */
export function notesOf({
  ticket,
  draft,
  plan,
  failed,
  today,
  known,
}: {
  ticket: Ticket;
  draft: Draft;
  plan: Plan;
  failed: Trouble | null;
  today: Day;
  /** Чи записано, де людина була до цієї дороги. */
  known: boolean;
}): string[] {
  const { nightIn, nightOut, via, also, from, way } = draft;
  const { country: code, start, end, fit, next } = plan;
  const old = fit.kind === 'update' || fit.kind === 'close' ? fit.trip : null;
  const moved = old && next && (old.start !== next.start || old.end !== next.end);
  const overIn = nightIn && start === nightIn[0] ? nightIn : null;
  const overOut = nightOut && end === nightOut[1] ? nightOut : null;
  const away = [...via, ...also].filter((c) => code && isSchengen(c) && !isSchengen(code));
  const zone = also.filter((c) => !away.includes(c));
  return [
    fit.kind === 'close' &&
      `Зараз записано ${country(fit.trip.country).in} з ${dayMonthSmart(tripStart(fit.trip), today)}. Цей квиток закриє поїздку.`,
    fit.kind === 'update' &&
      (moved
        ? `Зараз записано ${dateRangeSmart(tripStart(fit.trip), tripEnd(fit.trip, today), today)}. Оновимо дати, другої поїздки не буде.`
        : 'Ця поїздка вже записана, але не для всіх. Додамо решту.'),
    overIn &&
      `Дорога вночі: кордон ${overIn[1] < today ? 'був' : 'буде'} ${either(overIn)}. Рахуємо з ${dayMonth(overIn[0])}, щоб не схибити.`,
    overOut && `${overIn ? 'Назад теж уночі' : 'Дорога назад уночі'}, тож рахуємо до ${dayMonth(overOut[1])}.`,
    ticket.guessed && start !== null && `Року на квитку немає. Взято найближчий: ${yearMonth(start).year}.`,
    way === 'stay' && 'Це житло, а не дорога. Якщо кордон в інший день, посунь дати.',
    way === 'there' && ticket.stay?.to !== undefined && end === ticket.stay.to && 'День виїзду взято з бронювання житла.',
    zone.length > 0 && `Ще по дорозі: ${names(zone)}. Дні рахуються разом, тож це одна поїздка.`,
    away.length > 0 && `Дорогою ще ${names(away)}, і там дні рахуються. Додай їх окремою поїздкою.`,
    from &&
      way !== 'home' &&
      isSchengen(from.land as CountryCode) &&
      !known &&
      `Дорога починається не з дому. Дні ${country(from.land as CountryCode).in} додай окремо, якщо їх ще не записано.`,
    failed && 'Один із файлів прочитати не вдалося.',
  ].filter((note): note is string => typeof note === 'string');
}

/** Чому не вийшло і що робити. `sight`: цей телефон читає і картинки, і захищені файли. */
export const sayTrouble = (why: Trouble, sight: boolean): { title: string; text: string } =>
  ({
    none: {
      title: 'Дороги у файлі не видно',
      text: 'Немає дат і міст, за якими можна скласти поїздку. Може, це чек або правила перевезення.',
    },
    locked: sight
      ? { title: 'Файл закрито паролем', text: 'Відкрий його, зроби знімок екрана з датами й містами і вибери його тут.' }
      : // Без рідного читача не видно, чи є там пароль, чи лише заборона щось міняти.
        { title: 'Файл захищено', text: 'Тут його не прочитати. Відкрий файл, скопіюй рядки з датами й містами і встав їх сюди.' },
    picture: {
      title: 'Тут лише картинка',
      text: 'Картинки читає лише встановлений застосунок на iPhone. Скопіюй рядки з датами й містами і встав їх сюди.',
    },
    broken: {
      title: 'Файл не відкрився',
      text: `Він пошкоджений або це не PDF${sight ? ', не картинка' : ''} і не текст. Спробуй інший файл або встав текст.`,
    },
  })[why];
