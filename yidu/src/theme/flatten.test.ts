import { flatten } from './flatten';
import { dark, light } from './tokens';

test('напівпрозорий колір стає суцільним на своєму тлі', () => {
  expect(flatten('rgba(0,0,0,0.5)', '#FFFFFF')).toBe('#808080');
  expect(flatten('rgba(255,255,255,0)', '#0D3422')).toBe('#0D3422');
});

test('суцільний колір лишається собою', () => {
  expect(flatten('#A9D6BE', '#0D3422')).toBe('#A9D6BE');
});

test('усі кольори поля можна віддати віджету', () => {
  for (const theme of [light, dark])
    for (const field of Object.values(theme.field))
      for (const color of Object.values(field)) expect(flatten(color, field.bg)).toMatch(/^#[0-9A-F]{6}$/);
});
