import { screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { Traveler } from '@/domain/travel';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const person = (id: string, name: string): Traveler => ({ id, name, child: false, status: { kind: 'visaFree' }, passport: {} });
const open = async (travelers: Traveler[]) => {
  useStore.setState({ travelers, trips: [], activeId: travelers[0].id, onboarded: true, ready: true });
  await renderRouter('./src/app', { initialUrl: '/passport' });
};
const heads = () => screen.getAllByRole('header').map((h) => String(h.props.children).replace(/\u00a0/g, ' '));

describe('паспорт без поїздок', () => {
  it('коли людина одна, говорить просто', async () => {
    await open([person('a', 'Я')]);
    expect(heads()).toContain('Поїздок поки немає');
  });

  it('у родині називає, чий це паспорт', async () => {
    await open([person('a', 'Оля'), person('b', 'Марко')]);
    expect(heads()).toContain('Оля: поїздок поки немає');
  });
});
