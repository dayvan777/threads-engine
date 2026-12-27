import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTabInset } from './page';
import { BAR, barGap } from './tab-bar';

const metrics = { frame: { x: 0, y: 0, width: 393, height: 852 }, insets: { top: 59, bottom: 34, left: 0, right: 0 } };
const wrapper = ({ children }: { children: ReactNode }) => <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>;

it('останній рядок вкладки не ховається під панеллю, а сама панель стоїть над смужкою жестів', async () => {
  const { result } = await renderHook(() => useTabInset(), { wrapper });
  expect(result.current).toBeGreaterThanOrEqual(BAR + barGap(34) + 16);
  // Смужка жестів займає нижні 13 точок: значки вкладок мають бути вище.
  expect(barGap(34)).toBeGreaterThan(20);
});
