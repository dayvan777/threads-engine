import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Insets } from './insets';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const Probe = () => {
  const { top, bottom } = useSafeAreaInsets();
  return <output>{`${top} ${bottom}`}</output>;
};

test('маршрутизатор на вебі каже, що вирізу немає, тому відступи міряємо в браузера самі', async () => {
  const real = window.getComputedStyle.bind(window);
  jest
    .spyOn(window, 'getComputedStyle')
    .mockImplementation((el, pseudo) =>
      (el as HTMLElement).style?.visibility === 'hidden'
        ? ({ paddingTop: '59px', paddingBottom: '34px' } as CSSStyleDeclaration)
        : real(el, pseudo),
    );
  // jsdom не розкладає сторінку, тож висота вікна тут збігається з висотою застосунку.
  jest
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockReturnValue({ top: 0, left: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight } as DOMRect);
  const host = document.body.appendChild(document.createElement('div'));
  await act(async () =>
    createRoot(host).render(
      <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom: 0, left: 0 }}>
        <Insets>
          <Probe />
        </Insets>
      </SafeAreaInsetsContext.Provider>,
    ),
  );
  expect(host.querySelector('output')?.textContent).toBe('59 34');
});
