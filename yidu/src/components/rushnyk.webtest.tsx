import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { STYLES } from '@/data/embroidery';
import { dark, light, type Theme, ThemeContext } from '@/theme';
import { Rushnyk } from './rushnyk';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
beforeEach(() => {
  window.matchMedia = ((media: string) => ({
    media,
    matches: media.includes('hover'),
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  })) as never;
  document.body.innerHTML = '<div id="root"></div>';
  root = createRoot(document.getElementById('root')!);
});
afterEach(() => act(async () => root.unmount()));

const under = async (theme: Theme) => {
  const row = { id: 'd1', country: 'PL', days: 4, label: 'Польща, 4 дні', dates: '6–9 грудня', spoken: 'Польща, 4 дні, 6–9 грудня' };
  await act(async () =>
    root.render(
      <ThemeContext value={theme}>
        <Rushnyk rows={[row as never]} style={STYLES[0]} width={360} onOpen={() => {}} />
      </ThemeContext>,
    ),
  );
  const strip = document.querySelector<HTMLElement>('[role="button"]')!;
  const calm = getComputedStyle(strip).backgroundColor;
  await act(async () => void ['pointerenter', 'mouseenter'].forEach((type) => strip.dispatchEvent(new MouseEvent(type))));
  return { calm, over: getComputedStyle(strip).backgroundColor };
};

test('полотно завжди світле, тож смуга під мишею темнішає однаково в обох темах', async () => {
  const day = await under(light);
  expect(day.over).not.toBe(day.calm);
  await act(async () => root.unmount());
  root = createRoot(document.getElementById('root')!);
  expect(await under(dark)).toEqual(day);
});
