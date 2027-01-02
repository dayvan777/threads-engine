import { screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useLive } from '@/state/live';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

/** Щойно всіх спитали, тож екран сам нікуди не піде. */
const asked = Object.fromEntries(
  ['granica', ...['PL', 'SK', 'HU', 'RO', 'MD'].map((code) => `${code}:car:in`)].map((name) => [name, Date.now()]),
);

describe('додому без жодного показання: екран каже, хто саме мовчить', () => {
  const open = async (live: Partial<ReturnType<typeof useLive.getState>>) => {
    const data = demoData(today());
    useStore.setState({
      ...data,
      reports: [],
      settings: { ...data.settings, sample: false, mode: 'car', direction: 'in' },
      drafts: {},
      onboarded: true,
      ready: true,
    });
    useLive.setState({ key: null, readings: [], askedAt: asked, loading: false, problem: null, polishDown: false, ...live });
    await renderRouter('./src/app', { initialUrl: '/border' });
  };

  it('замість порожнечі каже, скільки пунктів відчинено просто зараз', async () => {
    await open({});
    expect(screen.getByText('Відчинено зараз')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^\d+ пункт/)).toBeOnTheScreen();
  });

  it('польський сервіс', async () => {
    await open({ polishDown: true });
    expect(screen.getByText(/^granica\.gov\.pl не відповідає\. Спробуємо ще раз/)).toBeOnTheScreen();
  });
  it('Nakordoni', async () => {
    await open({ key: 'k', problem: 'down' });
    expect(screen.getByText(/^Nakordoni не відповідає\. Спробуємо ще раз/)).toBeOnTheScreen();
  });
  it('ключ не підійшов: це важливіше, бо само не мине', async () => {
    await open({ key: 'k', problem: 'key', polishDown: true });
    expect(screen.getByText(/^Ключ Nakordoni не підійшов/)).toBeOnTheScreen();
  });
  it('усі відповіли, але вимірів немає', async () => {
    await open({});
    expect(screen.getByText(/^Свіжих вимірів поки немає/)).toBeOnTheScreen();
  });
});
