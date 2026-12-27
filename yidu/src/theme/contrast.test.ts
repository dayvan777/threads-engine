import { flatten } from './flatten';
import { dark, light, type Theme } from './tokens';

const channel = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const readable = (text: string, on: string) => expect(Math.round(contrast(flatten(text, on), on) * 100) / 100).toBeGreaterThanOrEqual(4.5);

describe.each<[string, Theme]>([
  ['світла', light],
  ['темна', dark],
])('%s тема: кожен текст читається', (_, theme) => {
  test('на папері й на картці', () => {
    for (const on of [theme.paper, theme.card]) {
      for (const text of [theme.ink, theme.sub, theme.faint, ...Object.values(theme.text)]) readable(text, on);
    }
  });

  test('на полі відповіді, на його кнопках і табличках', () => {
    for (const f of Object.values(theme.field)) {
      readable(f.ink, f.bg);
      readable(f.sub, f.bg);
      readable(f.ink, f.chip);
      readable(f.onSolid, f.solid);
    }
  });

  test('на дорозі під пейзажем: дати, лічильник і риски', () => {
    for (const s of Object.values(theme.scene)) {
      readable(s.onRoad, s.road);
      readable(s.used, s.road);
    }
  });

  test('на кнопках усіх ниток', () => {
    for (const b of Object.values(theme.patch)) readable(b.ink, b.face);
  });
});
