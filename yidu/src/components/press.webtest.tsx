import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Button } from './button';
import { Row } from './card';
import { Stitched } from './stitched';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const shell: string = jest.requireActual('fs').readFileSync('public/index.html', 'utf8');
const INSIDE = "[data-ring='in']";

let root: Root;
const show = (child: ReactNode) => act(async () => root.render(child));
const buttons = () => [...document.querySelectorAll<HTMLElement>('[role="button"]')];

beforeEach(() => {
  document.body.innerHTML = '<div id="root"></div>';
  root = createRoot(document.getElementById('root')!);
});
afterEach(() => act(async () => root.unmount()));

test('у рядку списку контур фокуса малюється всередині: картка обрізає все, що за її краєм', async () => {
  await show(
    <>
      <Row title="Правило 90/180" onPress={() => {}} />
      <Button label="Зберегти поїздку" onPress={() => {}} />
    </>,
  );
  const [row, button] = buttons();
  expect(row.matches(INSIDE)).toBe(true);
  expect(button.matches(INSIDE)).toBe(false);
  expect(shell).toContain(`${INSIDE}:focus-visible::after`);
});

test('фокус із клавіатури показує кнопку повністю, навіть якщо з-за краю видно лише її шматочок', async () => {
  const scroll = jest.fn();
  Element.prototype.scrollIntoView = scroll;
  await show(<Button label="Словаччина" onPress={() => {}} />);
  await act(async () => buttons()[0].focus());
  expect(scroll).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
});

test('порожнє місце навколо великого числа не перехоплює дотиків до сусідніх кнопок', async () => {
  await show(
    <Stitched width={300} height={150} colors={{ thread: 'white', threadBack: 'white', under: 'white' }}>
      75
    </Stitched>,
  );
  const number = document.querySelector('#root > *')!;
  expect(getComputedStyle(number).pointerEvents).toBe('none');
});
