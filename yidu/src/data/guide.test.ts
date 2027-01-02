import { toDay, toISO } from '@/lib/dates';
import { ARTICLES, article, CHANGES, GROUPS, HOTLINES, upcomingChanges } from './guide';

it('у кожної статті є відповідь одним реченням, вміст, джерела і дата перевірки', () => {
  expect(new Set(ARTICLES.map((a) => a.id)).size).toBe(ARTICLES.length);
  for (const a of ARTICLES) {
    expect(a.lead.length).toBeGreaterThan(20);
    expect(a.blocks.length).toBeGreaterThan(0);
    expect(a.sources.length).toBeGreaterThan(0);
    for (const s of a.sources) expect(s.url).toMatch(/^https:\/\//);
    expect(toISO(toDay(a.checked))).toBe(a.checked);
    expect(GROUPS.map((g) => g.id)).toContain(a.group);
  }
});

it('тексти без росіянізмів у лапках і без порожніх рядків', () => {
  const text = JSON.stringify(ARTICLES);
  expect(text).not.toMatch(/""|undefined|[ыэъё]/i);
});

it('показує лише майбутні зміни правил, від найближчої', () => {
  const all = upcomingChanges(toDay('2026-12-25'));
  expect(all).toHaveLength(CHANGES.length);
  const later = upcomingChanges(toDay('2027-05-01'));
  expect(later.length).toBeLessThan(all.length);
  expect(later.every((c) => toDay(c.date) >= toDay('2027-05-01'))).toBe(true);
  expect([...all].sort((a, b) => a.date.localeCompare(b.date))).toEqual(all);
  for (const c of CHANGES) if (c.article) expect(article(c.article)).toBeDefined();
});

it('номери телефонів набираються', () => {
  for (const h of HOTLINES) expect(h.call).toMatch(/^\+?\d{3,13}$/);
});

it('числа на картці є і в самій статті: одне без другого не поміняєш', () => {
  const words: Record<string, string> = { 0: 'не можна|немає', 3: 'три', 5: "п'ять" };
  let cards = 0;
  for (const a of ARTICLES)
    for (const b of a.blocks) {
      if (b.kind !== 'facts') continue;
      cards++;
      const rest = JSON.stringify([a.lead, a.blocks.filter((x) => x !== b)]);
      for (const [value, label] of b.rows) {
        expect(label.length).toBeGreaterThan(5);
        for (const n of value.match(/\d+(?: \d{3})*/g) ?? ['?'])
          expect({ id: a.id, n, text: rest }).toEqual({
            id: a.id,
            n,
            text: expect.stringMatching(new RegExp(`(?<!\\d)${n}(?!\\d)|${words[n] ?? '^$'}`, 'i')),
          });
      }
    }
  expect(cards).toBeGreaterThan(5);
});
