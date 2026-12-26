import { paintShell } from './scheme';
import { dark, light } from './tokens';

const page = () => document.documentElement.style;

test('тему, вибрану в застосунку, знає і сама сторінка: контур фокуса, тло, смуги прокручування', () => {
  paintShell(dark);
  expect(page().getPropertyValue('--ink')).toBe(dark.ink);
  expect(page().getPropertyValue('--paper')).toBe(dark.paper);
  expect(page().colorScheme).toBe('dark');
  paintShell(light);
  expect(page().getPropertyValue('--ink')).toBe(light.ink);
  expect(page().colorScheme).toBe('light');
});
