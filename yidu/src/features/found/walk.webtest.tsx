import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { toDay } from '@/lib/dates';
import { Walk } from './walk';

// Поза маршрутом спитати, чи екран спереду, нема в кого.
jest.mock('expo-router', () => ({ ...jest.requireActual('expo-router'), useIsFocused: () => true }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

test('скільки вже прочитано, чує і читач екрана в браузері', async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const root = createRoot(document.getElementById('root')!);
  const nothing = () => {};
  await act(async () =>
    root.render(
      <SafeAreaInsetsContext value={{ top: 0, right: 0, bottom: 0, left: 0 }}>
        <Walk
          origin="timeline"
          day={toDay('2026-12-03')}
          done={0.4}
          lands={['PL']}
          deep={false}
          badge={false}
          stop="Скасувати"
          onStop={nothing}
          onBack={nothing}
        />
      </SafeAreaInsetsContext>,
    ),
  );
  const bar = document.querySelector('[role="progressbar"]')!;
  expect(bar.getAttribute('aria-label')).toBe('Шукаємо поїздки');
  expect(bar.getAttribute('aria-valuenow')).toBe('40');
  await act(async () => root.unmount());
});
