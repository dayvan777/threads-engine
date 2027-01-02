import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { Traveler } from '@/domain/travel';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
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

describe('поїздки можна не згадувати, а знайти у фото', () => {
  const find = () => act(async () => void fireEvent.press(screen.getByRole('button', { name: /^Знайти .*у фото/ })));

  it('коли поїздок ще немає', async () => {
    await open([person('a', 'Я')]);
    await find();
    expect(screen).toHavePathname('/photos');
  });

  it('і коли вони вже є', async () => {
    useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
    await renderRouter('./src/app', { initialUrl: '/passport' });
    await find();
    expect(screen).toHavePathname('/photos');
  });
});

describe('розділ «Знайти минулі поїздки» веде і до Google Карт', () => {
  const find = () => act(async () => void fireEvent.press(screen.getByRole('button', { name: /^Взяти з Google Карт/ })));

  it('коли поїздок ще немає', async () => {
    await open([person('a', 'Я')]);
    expect(heads()).toContain('Знайти минулі поїздки');
    await find();
    expect(screen).toHavePathname('/timeline');
  });

  it('і коли вони вже є', async () => {
    useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
    await renderRouter('./src/app', { initialUrl: '/passport' });
    expect(heads()).toContain('Знайти минулі поїздки');
    await find();
    expect(screen).toHavePathname('/timeline');
  });

  it("і до квитків: старі бронювання теж пам'ятають дати", async () => {
    await renderRouter('./src/app', { initialUrl: '/passport' });
    await act(async () => void fireEvent.press(screen.getByRole('button', { name: /^Взяти з квитка/ })));
    expect(screen.getByText('Поїздка з квитка')).toBeOnTheScreen();
  });
});
