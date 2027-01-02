import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IconButton } from './button';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let mouse = true;
const button = () => document.querySelector<HTMLElement>('[aria-label="Закрити"]')!;
const tip = () => document.querySelector('[role="tooltip"]')?.textContent ?? null;
const over = (type: 'mouseover' | 'mouseout') =>
  act(async () => void button().dispatchEvent(new MouseEvent(type, { bubbles: true, relatedTarget: document.body })));
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

beforeEach(async () => {
  jest.useFakeTimers();
  window.matchMedia = ((media: string) => ({
    media,
    matches: media.includes('hover') && mouse,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  })) as never;
  document.body.innerHTML = '<div id="root"></div>';
  root = createRoot(document.getElementById('root')!);
  await act(async () => root.render(<IconButton icon="x" label="Закрити" keys="Esc" onPress={() => {}} />));
});
afterEach(async () => {
  mouse = true;
  await act(async () => root.unmount());
  jest.useRealTimers();
});

test("під мишею назва з'являється не одразу і зникає, коли мишу забрали", async () => {
  await over('mouseover');
  await wait(100);
  expect(tip()).toBeNull();
  await wait(400);
  expect(tip()).toBe('ЗакритиEsc');
  await over('mouseout');
  await wait(200);
  expect(tip()).toBeNull();
});

test('з клавіатури назву видно, щойно кнопка у фокусі', async () => {
  await act(async () => button().focus());
  await wait(150);
  expect(tip()).toBe('ЗакритиEsc');
  await act(async () => button().blur());
  expect(tip()).toBeNull();
});

test('дотик пальцем підказку не викликає', async () => {
  mouse = false;
  await over('mouseover');
  await wait(1000);
  expect(tip()).toBeNull();
});

test('Esc прибирає підказку', async () => {
  await over('mouseover');
  await wait(500);
  await act(async () => void document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  expect(tip()).toBeNull();
});

test('штатної підказки браузера немає, а назва для читача екрана лишається', () => {
  expect(button().getAttribute('title')).toBeNull();
  expect(button().getAttribute('aria-label')).toBe('Закрити');
});
