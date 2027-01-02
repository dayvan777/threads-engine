import { type Day, dayOfMonth, yearMonth } from '@/lib/dates';

const on = (day: Day) => [dayOfMonth(day), yearMonth(day).month, yearMonth(day).year].map((n) => String(n).padStart(2, '0')).join('.');

/** Вигаданий квиток. Дати рахуються від сьогодні, тож приклад завжди попереду. Читається так само, як справжній. */
export const exampleText = (today: Day) =>
  [
    'Поїзд Київ - Варшава',
    `Відправлення ${on(today + 23)} 18:20`,
    `Прибуття ${on(today + 24)} 09:15`,
    'Поїзд Варшава - Київ',
    `Відправлення ${on(today + 30)} 19:40`,
    `Прибуття ${on(today + 31)} 11:05`,
  ].join('\n');
