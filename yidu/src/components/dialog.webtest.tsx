import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Dialog } from './dialog';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLElement;
let root: Root;
const opener = () => document.getElementById('opener')!;
const show = (child: React.ReactNode) =>
  act(async () => {
    root.render(
      <Dialog label="Нова людина" onClose={() => {}}>
        {child}
      </Dialog>,
    );
  });

beforeEach(() => {
  document.body.innerHTML = '<button id="opener">Відкрити</button><div id="root"></div>';
  host = document.getElementById('root')!;
  root = createRoot(host);
  opener().focus();
});
afterEach(() => act(async () => root.unmount()));

test('поле, яке саме просить фокус, його і лишає', async () => {
  const blur = jest.fn();
  await show(<input id="name" autoFocus onBlur={blur} />);
  expect(document.activeElement?.id).toBe('name');
  expect(blur).not.toHaveBeenCalled();
});

test('без такого поля фокус переходить у вікно', async () => {
  await show(<p>Текст</p>);
  expect(document.activeElement).not.toBe(opener());
  expect(host.contains(document.activeElement)).toBe(true);
});

test('після закриття фокус повертається туди, звідки відкрили', async () => {
  await show(<input id="name" autoFocus />);
  await act(async () => root.render(null));
  expect(document.activeElement).toBe(opener());
});
