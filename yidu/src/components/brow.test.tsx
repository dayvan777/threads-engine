import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { demoData } from '@/state/demo';
import { useStore } from '@/state/store';
import { today } from '@/lib/dates';
import { light } from '@/theme/tokens';
import { Brow } from './brow';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

let style: jest.SpyInstance;
const clock = () => style.mock.calls.at(-1)?.[0];
beforeEach(() => {
  style = jest.spyOn(StatusBar, 'setStyle').mockImplementation(() => {});
});
afterEach(() => {
  jest.useRealTimers();
  style.mockRestore();
});

it('закриває рівно місце під годинником, тож картки не проїжджають крізь час і заряд', async () => {
  await renderRouter({
    index: () => (
      <SafeAreaInsetsContext value={{ top: 59, bottom: 34, left: 0, right: 0 }}>
        <Brow />
      </SafeAreaInsetsContext>
    ),
  });
  expect(StyleSheet.flatten(screen.getByTestId('brow', { includeHiddenElements: true }).props.style)).toMatchObject({
    top: 0,
    height: 59,
    backgroundColor: light.paper,
  });
  expect(clock()).toBe('dark');
});

it('на синьому й червоному небі годинник білий, на жовтому темний', async () => {
  const { go, warn, stop } = light.field;
  await renderRouter({ index: () => <Brow sky={go} />, plan: () => <Brow sky={warn} />, border: () => <Brow sky={stop} /> });
  expect(clock()).toBe('light');
  await act(() => router.push('/plan'));
  expect(clock()).toBe('dark');
  await act(() => router.push('/border'));
  expect(clock()).toBe('light');
});

it('шторка поверх екрана не чіпає годинник, а повернення з іншого екрана повертає його колір', async () => {
  await renderRouter({ index: () => <Brow sky={light.field.go} />, stamp: () => null, plan: () => <Brow /> });
  await act(() => router.push('/stamp'));
  expect(clock()).toBe('light');
  await act(() => router.push('/plan'));
  expect(clock()).toBe('dark');
  await act(() => router.dismissAll());
  expect(clock()).toBe('light');
});

it('«Дні»: поки видно небо, годинник білий, а коли під ним уже папір, темний', async () => {
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
  await renderRouter('./src/app', { initialUrl: '/' });
  expect(clock()).toBe('light');
  const list = screen.getByTestId('days');
  await fireEvent(screen.getByTestId('sky'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 393, height: 600 } } });
  await fireEvent.scroll(list, { nativeEvent: { contentOffset: { x: 0, y: 700 } } });
  expect(clock()).toBe('dark');
  await fireEvent.scroll(list, { nativeEvent: { contentOffset: { x: 0, y: 200 } } });
  expect(clock()).toBe('light');
});

it('«Рік у дорозі»: на синій сторінці годинник білий, на жовтій темний, а «Поділитись» лежить на папері', async () => {
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
  await renderRouter('./src/app', { initialUrl: '/year' });
  expect(clock()).toBe('light');
  const next = () => fireEvent.press(screen.getByRole('button', { name: /^(Поглянути|Далі)$/ }));
  while (!screen.queryByLabelText(/^Через кордон/)) await next();
  expect(clock()).toBe('dark');
  await next();
  expect(clock()).toBe('light');
  await act(() => router.push('/share?what=year&page=title'));
  expect(clock()).toBe('dark');
});

it('знайомство: на небі годинник білий, на папері темний', async () => {
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: false, ready: true });
  await renderRouter('./src/app', { initialUrl: '/welcome' });
  expect(clock()).toBe('light');
  jest.useFakeTimers();
  await fireEvent.press(screen.getByRole('button', { name: 'Порахувати мої дні' }));
  await act(() => jest.advanceTimersByTime(1000));
  expect(clock()).toBe('dark');
  expect(screen.getByTestId('brow', { includeHiddenElements: true })).toBeTruthy();
});

it.each(['/timeline', '/photos', '/ticket'])('%s: поки видно небо, годинник білий, а далі темний', async (initialUrl) => {
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
  await renderRouter('./src/app', { initialUrl });
  expect(clock()).toBe('light');
  await fireEvent(screen.getByTestId('sky'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 393, height: 420 } } });
  await fireEvent.scroll(screen.getByTestId('page'), { nativeEvent: { contentOffset: { x: 0, y: 500 } } });
  expect(clock()).toBe('dark');
});
