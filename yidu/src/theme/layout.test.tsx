import { act, renderHook } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useLayout } from '@/theme';

const at = async (width: number, height: number, side = 0) => {
  const size = { width, height, scale: 3, fontScale: 1 };
  await act(async () => Dimensions.set({ window: size, screen: size }));
  const metrics = { frame: { x: 0, y: 0, width, height }, insets: { top: 0, bottom: 21, left: side, right: side } };
  const hook = await renderHook(() => useLayout(), {
    wrapper: ({ children }) => <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>,
  });
  return hook.result.current;
};

it('телефон вертикально: одна колонка і вузькі поля', async () => {
  expect(await at(402, 874)).toMatchObject({ compact: true, wide: false, gutter: 16 });
});

it('планшет: дві колонки', async () => {
  expect(await at(1180, 820)).toMatchObject({ compact: false, wide: true, gutter: 24 });
  expect(await at(820, 1180)).toMatchObject({ wide: true });
});

it('телефон горизонтально: одна колонка, бо низькому екрану не вистачить висоти на закріплену панель', async () => {
  expect((await at(956, 440, 62)).wide).toBe(false);
  expect((await at(1024, 440)).wide).toBe(false);
});

it('поля обходять виріз камери', async () => {
  const layout = await at(874, 402, 62);
  expect(layout.gutter).toBe(24 + 62);
  expect(layout.width).toBe(874 - 124);
  expect(layout.content).toBe(874 - layout.gutter * 2);
});

it('форма екрана: планшет вертикально це плакат, телефон боком це низька смуга', async () => {
  expect(await at(820, 1180)).toMatchObject({ poster: true, low: false });
  expect(await at(744, 1133)).toMatchObject({ poster: true, low: false });
  expect(await at(1180, 820)).toMatchObject({ poster: false, low: false });
  expect(await at(402, 874)).toMatchObject({ poster: false, low: false });
  expect(await at(874, 402, 62)).toMatchObject({ poster: false, low: true });
});
