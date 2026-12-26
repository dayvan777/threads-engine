import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTabInset } from './page';

/** Екран вкладки на iPhone: система вже врахувала в нижньому відступі свою панель. */
const metrics = { frame: { x: 0, y: 0, width: 393, height: 852 }, insets: { top: 59, bottom: 83, left: 0, right: 0 } };
const wrapper = ({ children }: { children: ReactNode }) => <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>;

it('останній рядок вкладки не ховається під системною панеллю', async () => {
  const { result } = await renderHook(() => useTabInset(), { wrapper });
  expect(result.current).toBe(83 + 24);
});
