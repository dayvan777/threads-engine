import { addMonths, at, daysInMonth, monthStart, toDay, toISO, today, weekday, yearMonth } from './dates';

describe('дати як номери днів', () => {
  it('перетворює дату на номер дня і назад', () => {
    expect(toISO(toDay('2026-12-25'))).toBe('2026-12-25');
    expect(toISO(toDay('2028-02-29'))).toBe('2028-02-29');
  });

  it('сусідні дати відрізняються рівно на один день, навіть при переході на літній час', () => {
    expect(toDay('2026-03-30') - toDay('2026-03-29')).toBe(1);
    expect(toDay('2026-10-26') - toDay('2026-10-25')).toBe(1);
    expect(toDay('2027-01-01') - toDay('2026-12-31')).toBe(1);
  });

  it('понеділок має номер 0, неділя 6', () => {
    expect(weekday(toDay('2026-12-21'))).toBe(0);
    expect(weekday(toDay('2026-12-25'))).toBe(4);
    expect(weekday(toDay('2026-12-27'))).toBe(6);
  });

  it('додає місяці і не вилітає за кінець місяця', () => {
    expect(toISO(addMonths(toDay('2026-11-30'), 3))).toBe('2027-02-28');
    expect(toISO(addMonths(toDay('2026-12-25'), 1))).toBe('2027-01-25');
    expect(toISO(addMonths(toDay('2026-12-25'), -120))).toBe('2016-12-25');
  });

  it('знає довжину місяця', () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2026, 12)).toBe(31);
  });

  it('знаходить початок місяця для дня', () => {
    expect(toISO(monthStart(toDay('2026-12-25')))).toBe('2026-12-01');
    expect(yearMonth(toDay('2026-12-25'))).toEqual({ year: 2026, month: 12 });
  });

  it('сьогодні береться за місцевим часом, а не за UTC', () => {
    // 25 грудня 23:30 у Києві це ще 25-те, хоча в UTC 21:30.
    expect(toISO(today(new Date(2026, 11, 25, 23, 30)))).toBe('2026-12-25');
    expect(toISO(today(new Date(2026, 11, 25, 0, 5)))).toBe('2026-12-25');
  });

  it('повертається з дня в час на годиннику телефона, опівночі або о потрібній годині', () => {
    expect(at(toDay('2027-03-29'))).toEqual(new Date(2027, 2, 29, 0, 0));
    expect(at(toDay('2027-03-29'), 10)).toEqual(new Date(2027, 2, 29, 10, 0));
  });
});
