import { COUNTRIES } from '@/data/countries';
import { toDay } from '@/lib/dates';
import { figureWidth } from '@/theme/figure';
import { SHAPES, STAMP, stampDates, stampLayout, stampWidth, textWidth } from './stamp-layout';

const day = toDay;

describe('напис на штампі', () => {
  it('назва будь-якої країни не вилазить за рамку будь-якої форми', () => {
    for (const { name } of COUNTRIES)
      for (const shape of SHAPES) {
        const s = stampLayout(name, 8, shape, '06.12–09.12.26');
        const half = textWidth(s.name.text, s.name.size, s.name.track) / 2;
        // Найвища точка літер: саме там рамка найвужча.
        const top = s.name.y - s.name.size * 0.69;
        const edge =
          s.shape === 'oval' ? 93 * Math.sqrt(1 - ((66 - top) / 59) ** 2) : s.shape === 'octagon' ? 93 - Math.max(0, 29 - top) : 93;
        expect({ name, shape, fits: half + 3 <= edge }).toEqual({ name, shape, fits: true });
      }
  });

  it('назва лишається читабельною, довгі не ставить в овал', () => {
    for (const { name } of COUNTRIES)
      for (const shape of SHAPES) expect(stampLayout(name, 8, shape, '06.12–09.12.26').name.size).toBeGreaterThanOrEqual(14);
    expect(stampLayout('Північна Македонія', 8, 'oval', '06.12–09.12.26').shape).toBe('rect');
    expect(stampLayout('Польща', 8, 'oval', '06.12–09.12.26').shape).toBe('oval');
  });

  it('дати не вилазять за рамку і лишаються не дрібнішими за 12 на найменшому штампі', () => {
    const long = stampDates(day('2026-12-28'), day('2028-08-08'));
    const usual = stampDates(day('2026-08-28'), day('2026-09-08'));
    for (const shape of SHAPES) {
      for (const dates of [long, usual, stampDates(day('2026-12-06'), null)]) {
        const s = stampLayout('Польща', 8, shape, dates);
        const half = textWidth(dates, s.dates.size, s.dates.track) / 2;
        // Низ літер: там овал і восьмикутник найвужчі.
        const edge =
          s.shape === 'oval'
            ? 93 * Math.sqrt(1 - ((s.dates.y - 66) / 59) ** 2)
            : s.shape === 'octagon'
              ? 93 - Math.max(0, s.dates.y - 103)
              : 93;
        expect({ shape, dates, fits: half + 3 <= edge }).toEqual({ shape, dates, fits: true });
      }
      expect(stampLayout('Польща', 8, shape, usual).dates.size * (stampWidth(1) / STAMP.width)).toBeGreaterThanOrEqual(12);
    }
  });

  it('число з іконкою і одиницею вміщається для будь-якої довжини', () => {
    for (const n of [1, 9, 88, 90, 188, 365]) {
      const s = stampLayout('Польща', n, 'ticket', '06.12–09.12.26');
      expect(s.number.size).toBeGreaterThanOrEqual(40);
      expect(s.icon).toBeGreaterThanOrEqual(14);
      expect(s.unit.x + textWidth(s.unit.text, s.unit.size, 0)).toBeLessThanOrEqual(STAMP.width - 13);
      expect(s.unit.size * (stampWidth(1) / STAMP.width)).toBeGreaterThanOrEqual(10.5);
      expect(s.unit.x).toBeGreaterThan(100 + figureWidth(String(n), s.number.size) / 2);
    }
  });
});

describe('дати на штампі', () => {
  it('рік пише один раз, якщо він спільний', () => {
    expect(stampDates(day('2026-08-01'), day('2026-08-23'))).toBe('01.08–23.08.26');
    expect(stampDates(day('2026-12-30'), day('2027-01-05'))).toBe('30.12.26–05.01.27');
  });
  it('один день і незакрита поїздка', () => {
    expect(stampDates(day('2026-12-06'), day('2026-12-06'))).toBe('06.12.26');
    expect(stampDates(day('2026-12-06'), null)).toBe('з 06.12.26');
  });
});
