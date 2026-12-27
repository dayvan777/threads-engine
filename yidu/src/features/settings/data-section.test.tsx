import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';
import { today } from '@/lib/dates';
import { newLink } from '@/live/links';
import { demoData } from '@/state/demo';
import { demoKin, useKin } from '@/state/kin';
import { useLive } from '@/state/live';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const open = async () => {
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
  await renderRouter('./src/app', { initialUrl: '/settings' });
};
/** Натискає «Стерти» і повертає, про що перепитали, та відповідь «так». */
const erase = async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await act(async () => void fireEvent.press(screen.getByRole('button', { name: 'Стерти всі дані' })));
  const [, message, buttons] = alert.mock.calls.at(-1)!;
  return { message, confirm: () => act(async () => buttons!.find((b) => b.style === 'destructive')!.onPress!()) };
};
beforeEach(() => {
  useKin.setState({ list: [], mine: null });
  useLive.setState({ key: null });
});

it('стирає і те, що лежить окремо: рідних та ключ черг', async () => {
  useKin.setState({ list: [demoKin(today())], mine: { who: ['olena'], link: null, sent: null, sentAt: 0 } });
  useLive.setState({ key: 'k-1' });
  await open();
  const { message, confirm } = await erase();
  expect(message).toMatch(/рідних додаси новим кодом/);
  await confirm();
  expect(useKin.getState()).toMatchObject({ list: [], mine: null });
  expect(useLive.getState().key).toBeNull();
  expect(screen).toHavePathname('/welcome');
});

it('про рідних не згадує, коли їх немає', async () => {
  await open();
  const { message } = await erase();
  expect(message).not.toMatch(/рідн/);
});

it('«без сервера» каже, лише поки це правда', async () => {
  await open();
  expect(screen.getByText(/Без акаунта і без сервера/)).toBeOnTheScreen();
  await act(async () => useKin.setState({ mine: { who: ['olena'], link: newLink(), sent: null, sentAt: 0 } }));
  expect(screen.queryByText(/без сервера/)).toBeNull();
  expect(screen.getByText(/На сервері лише дні для рідних, зашифровані\./)).toBeOnTheScreen();
  await act(async () => useStore.getState().set({ shareWaits: true }));
  expect(screen.getByText(/На сервері лише дні для рідних, зашифровані, і твій час у черзі без імені\./)).toBeOnTheScreen();
});
