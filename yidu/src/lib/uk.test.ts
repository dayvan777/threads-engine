import { toDay } from './dates';
import {
  agoMinutes,
  capitalize,
  clock,
  clockTime,
  dateRange,
  dateRangeSmart,
  dateSpan,
  dayMonth,
  dayMonthYear,
  days,
  duration,
  glue,
  plural,
  relativeDay,
} from './uk';

describe('множина', () => {
  it.each([
    [1, '1 день'],
    [2, '2 дні'],
    [4, '4 дні'],
    [5, '5 днів'],
    [11, '11 днів'],
    [12, '12 днів'],
    [21, '21 день'],
    [22, '22 дні'],
    [90, '90 днів'],
    [0, '0 днів'],
  ])('%i', (n, text) => expect(days(n)).toBe(text));

  it('працює для будь-яких слів', () => {
    expect(plural(3, 'поїздка', 'поїздки', 'поїздок')).toBe('поїздки');
    expect(plural(101, 'поїздка', 'поїздки', 'поїздок')).toBe('поїздка');
  });
});

describe('дати словами', () => {
  it('рік додає, лише коли він потрібен', () => {
    expect(dayMonth(toDay('2027-03-14'))).toBe('14 березня');
    expect(dayMonthYear(toDay('2027-03-14'))).toBe('14 березня 2027');
  });

  it('діапазон не повторює місяць і рік', () => {
    expect(dateRange(toDay('2026-07-03'), toDay('2026-07-16'))).toBe('3–16 липня');
    expect(dateRange(toDay('2026-11-28'), toDay('2026-12-02'))).toBe('28 листопада – 2 грудня');
    expect(dateRange(toDay('2026-12-28'), toDay('2027-01-04'))).toBe('28 грудня 2026 – 4 січня 2027');
    expect(dateRange(toDay('2026-12-28'), toDay('2026-12-28'))).toBe('28 грудня');
  });

  it('каже близькі дні словами', () => {
    const now = toDay('2026-12-25');
    expect(relativeDay(now, now)).toBe('сьогодні');
    expect(relativeDay(now + 1, now)).toBe('завтра');
    expect(relativeDay(now + 9, now)).toBe('через 9 днів');
    expect(relativeDay(now - 1, now)).toBe('вчора');
    expect(relativeDay(now - 21, now)).toBe('21 день тому');
  });
});

describe('час', () => {
  it('хвилини і години', () => {
    expect(duration(0)).toBe('без черги');
    expect(duration(45)).toBe('45 хв');
    expect(duration(60)).toBe('1 год');
    expect(duration(130)).toBe('2 год 10 хв');
  });

  it('скільки часу минуло', () => {
    expect(agoMinutes(0)).toBe('щойно');
    expect(agoMinutes(7)).toBe('7 хв тому');
    expect(agoMinutes(125)).toBe('2 год тому');
    expect(agoMinutes(60 * 50)).toBe('2 дні тому');
  });
});

it('велика літера на початку', () => expect(capitalize('у Польщі')).toBe('У Польщі'));

it("таймер: години з'являються, лише коли потрібні", () => {
  expect(clock(0)).toBe('0:00');
  expect(clock(65_000)).toBe('1:05');
  expect(clock(3_725_000)).toBe('1:02:05');
  expect(clock(-5)).toBe('0:00');
});

it('рік у проміжку дат з’являється лише тоді, коли він не поточний', () => {
  const now = toDay('2026-12-25');
  expect(dateRangeSmart(toDay('2027-05-04'), toDay('2027-05-10'), now)).toBe('4–10 травня 2027');
  expect(dateRangeSmart(toDay('2026-12-27'), toDay('2026-12-29'), now)).toBe('27–29 грудня');
  expect(dateRangeSmart(toDay('2026-12-27'), toDay('2027-01-02'), now)).toBe('27 грудня 2026 – 2 січня 2027');
});

it('час на годиннику', () => {
  expect(clockTime(new Date(2026, 11, 25, 9, 5).getTime())).toBe('09:05');
});

describe('нерозривні пробіли', () => {
  const _ = '\u00A0';
  it.each([
    ['ще 90 днів поспіль', `ще${_}90${_}днів поспіль`],
    ['приблизно 1 год 25 хв', `приблизно 1${_}год${_}25${_}хв`],
    ['3 жовтня – 5 січня 2027', `3${_}жовтня${_}– 5${_}січня 2027`],
    ['День в Україні і в Польщі', `День в${_}Україні і${_}в${_}Польщі`],
    ['(на 14 днів)', `(на${_}14${_}днів)`],
    ['до Австрії, 3–10 січня', `до${_}Австрії, 3\u2060–\u206010${_}січня`],
    ['Його звуть location-history.json.', 'Його звуть location-\u2060history.json.'],
    ['Кордон', 'Кордон'],
  ])('%s', (text, expected) => expect(glue(text)).toBe(expected));
});

it('проміжок біля календаря: місяць не повторює, рік не пише, бо його видно поруч', () => {
  expect(dateSpan(toDay('2026-12-25'), toDay('2026-12-31'))).toBe('25–31 грудня');
  expect(dateSpan(toDay('2026-12-28'), toDay('2027-01-30'))).toBe('28 грудня – 30 січня');
  expect(dateSpan(toDay('2026-12-28'), toDay('2026-12-28'))).toBe('28 грудня');
  expect(dateSpan(toDay('2026-12-28'), toDay('2027-12-30'))).toBe('28 грудня – 30 грудня');
});
