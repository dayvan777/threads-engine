import { toDay } from '@/lib/dates';
import { pillLeft, SPAN, stripLayout } from './strip-layout';

const day = toDay('2026-12-25');
const base = { stays: [], day, now: day, until: day + 74, opensOn: null, width: 540, height: 56 };
/** Скільки рисок у шляху. */
const bars = (path: string) => (path.match(/M/g) ?? []).length;
const xs = (path: string) => [...path.matchAll(/M([\d.]+)/g)].map((m) => Number(m[1]));

it('ліворуч від вказівника 180 днів вікна, праворуч 90 днів, які взагалі можливі', () => {
  expect(SPAN).toBe(270);
  // 540 / 270 = 2 точки на день, вказівник посередині свого дня.
  expect(stripLayout(base).pointer).toBe(359);
});

it('дозволені дні суцільні рівно до останнього, далі порожньо', () => {
  const s = stripLayout(base);
  expect(bars(s.free)).toBe(74);
  expect(bars(s.empty)).toBe(SPAN - 74);
  expect(Math.min(...xs(s.free))).toBeGreaterThan(s.pointer);
  expect(s.mark).toEqual({ x: 359 + 74 * 2, day: day + 74 });
});

it('прожиті дні високі, заплановані окремо, навіть якщо вони вже ліворуч від вказівника', () => {
  const stays = [
    { start: day - 9, end: day - 5 },
    { start: day + 9, end: day + 16 },
  ];
  const s = stripLayout({ ...base, stays });
  expect(bars(s.past)).toBe(5);
  expect(bars(s.planned)).toBe(8);
  const later = stripLayout({ ...base, stays, day: day + 40, until: day + 100 });
  expect(bars(later.past)).toBe(5);
  expect(bars(later.planned)).toBe(8);
  expect(Math.max(...xs(later.planned))).toBeLessThan(later.pointer);
});

it("в'їзд закрито: дозволених днів немає, а позначка стоїть там, де відкриється", () => {
  const s = stripLayout({ ...base, until: null, opensOn: day + 12 });
  expect(s.free).toBe('');
  expect(s.mark).toEqual({ x: 359 + 24, day: day + 12 });
  expect(stripLayout({ ...base, until: null, opensOn: null }).mark).toBeNull();
  expect(stripLayout({ ...base, until: null, opensOn: day + 120 }).mark).toBeNull();
});

it('табличка з датою стоїть над вказівником, але не налазить на стрілки', () => {
  expect(pillLeft({ pointer: 240, pill: 100, width: 362, edge: 48 })).toBe(190);
  expect(pillLeft({ pointer: 240, pill: 180, width: 362, edge: 48 })).toBe(134);
  expect(pillLeft({ pointer: 60, pill: 100, width: 362, edge: 48 })).toBe(48);
});
