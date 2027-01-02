import { act } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Dimensions, Text } from 'react-native';
import TabsLayout from '@/app/(tabs)/_layout';
import { useLayout } from '@/theme';
import { useBarHeight } from './page';

const Room = () => {
  const { width, side } = useLayout();
  return <Text testID="room">{`${width} ${side ? 'збоку' : 'знизу'} ${useBarHeight() > 0 ? 'є панель' : 'вільно'}`}</Text>;
};

const at = async (width: number, height: number) => {
  const size = { width, height, scale: 2, fontScale: 1 };
  await act(async () => Dimensions.set({ window: size, screen: size }));
  await renderRouter({
    '(tabs)/_layout': TabsLayout,
    '(tabs)/index': Room,
    '(tabs)/plan': () => null,
    '(tabs)/border': () => null,
    '(tabs)/passport': () => null,
    '(tabs)/guide': () => null,
    share: Room,
  });
};
const room = () => screen.getByTestId('room').props.children;

test('iPad боком: панель збоку забирає місце у вкладок, але не в екранів поверх них', async () => {
  await at(1180, 820);
  expect(room()).toBe('956 збоку вільно');
  await act(async () => router.replace('/share'));
  expect(room()).toBe('1180 збоку вільно');
});

test('на телефоні панель знизу, і ширину вона не чіпає', async () => {
  await at(402, 874);
  expect(room()).toBe('402 знизу є панель');
});
