import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';
import { emptyData } from '@/domain/changes';
import { useStore } from '@/state/store';
import { dark } from '@/theme/tokens';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
  useStore.setState({ ...emptyData(), drafts: {}, onboarded: false, ready: true });
});

const button = (name: RegExp | string) => screen.getByRole('button', { name });
const tap = (name: RegExp | string) => fireEvent.press(button(name));
/** Кнопка заливає екран кольором, і лише тоді виходить наступний крок. */
const pour = () => act(() => jest.advanceTimersByTime(1000));
const begin = async () => {
  await renderRouter('./src/app', { initialUrl: '/welcome' });
  await tap('Порахувати мої дні');
  await pour();
};
const toTrips = async () => {
  await begin();
  await tap('Додати поїздки');
};
const toAnswer = async () => {
  await tap('Вибрати вишивку');
  await tap('Пропустити');
};
const finish = async () => {
  await act(() => jest.advanceTimersByTime(3000));
  await tap('Рушаймо!');
  await pour();
};

it("поки вибрано лише в'їзд, кнопка внизу питає про виїзд, а не поспішає з відповіддю", async () => {
  await toTrips();
  expect(button('Поїздок не було')).toBeOnTheScreen();
  await tap(/^3 грудня 2026/);
  expect(screen.queryByRole('button', { name: 'Поїздок не було' })).toBeNull();
  expect(button('Виїзду ще не було, я там')).toBeOnTheScreen();
  await tap(/^14 грудня 2026/);
  expect(button('Вибрати вишивку')).toBeOnTheScreen();
});

it("помилковий день в'їзду можна прибрати одним дотиком", async () => {
  await toTrips();
  await tap(/^3 грудня 2026/);
  await tap("Скинути день в'їзду, 3 грудня");
  expect(button('Поїздок не було')).toBeOnTheScreen();
});

it('відповідь одразу показує, із чого вона склалась', async () => {
  await toTrips();
  await tap(/^3 грудня 2026/);
  await tap(/^14 грудня 2026/);
  await toAnswer();
  expect(screen.getByRole('header', { name: 'Можна бути ще 78 днів поспіль, до 12 березня' })).toBeOnTheScreen();
  expect(screen.getByLabelText('90 ліміт, мінус 12 використано, разом 78')).toBeOnTheScreen();
  expect(screen.getByLabelText('Польща, 3–14 грудня: 12 днів')).toBeOnTheScreen();
  await finish();
  expect(useStore.getState()).toMatchObject({ onboarded: true, trips: [{ country: 'PL', start: '2026-12-03', end: '2026-12-14' }] });
});

it('хто ще там: використане й решта разом дають 90', async () => {
  await toTrips();
  await tap(/^3 грудня 2026/);
  await tap('Виїзду ще не було, я там');
  await toAnswer();
  expect(screen.getByRole('header', { name: 'Можна лишатись ще 67 днів, до 2 березня' })).toBeOnTheScreen();
  expect(screen.getByLabelText('90 ліміт, мінус 23 використано, разом 67')).toBeOnTheScreen();
});

it('поїздка всередині іншої: її дні вже враховано, а не «не рахуються»', async () => {
  await toTrips();
  await tap(/^3 грудня 2026/);
  await tap(/^14 грудня 2026/);
  await fireEvent.press(screen.getByRole('radio', { name: 'Чехія' }));
  await tap(/^5 грудня 2026/);
  await tap(/^6 грудня 2026/);
  await toAnswer();
  expect(screen.getByLabelText('Польща, 3–14 грудня: 12 днів')).toBeOnTheScreen();
  expect(screen.getByLabelText('Чехія, 5–6 грудня: уже враховано')).toBeOnTheScreen();
});

it('застосунок закрили посеред знайомства: введені поїздки чекають', async () => {
  await toTrips();
  await tap(/^3 грудня 2026/);
  await tap(/^14 грудня 2026/);
  await screen.unmount();
  await toTrips();
  expect(button('Прибрати поїздку до Польщі')).toBeOnTheScreen();
  await toAnswer();
  await finish();
  const { travelers, trips, drafts } = useStore.getState();
  expect(trips[0].travelerIds).toEqual([travelers[0].id]);
  expect(drafts).toEqual({});
});

describe('захист, який уже закінчився', () => {
  const field = (name: string) => screen.getByLabelText(name);
  const next = 'Додати поїздки';
  beforeEach(async () => {
    await begin();
    await fireEvent.press(screen.getByRole('radio', { name: /^Тимчасовий захист/ }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Німеччина' }));
  });

  it('дні після нього рахуються', async () => {
    await fireEvent.changeText(field('Захист діє до'), '05.12.2026');
    await tap(next);
    await fireEvent.press(screen.getByRole('radio', { name: 'Німеччина' }));
    await tap(/^3 грудня 2026/);
    await tap(/^14 грудня 2026/);
    await toAnswer();
    expect(screen.getByLabelText('90 ліміт, мінус 9 використано, разом 81')).toBeOnTheScreen();
    await finish();
    expect(useStore.getState().travelers[0].status).toEqual({ kind: 'protection', country: 'DE', until: '2026-12-05' });
  });

  it('дату з помилкою не пропускає далі', async () => {
    await fireEvent.changeText(field('Захист діє до'), '45.12.2026');
    await tap(next);
    expect(screen.getByText('Такої дати немає. Напиши як 05.01.2027')).toBeOnTheScreen();
    expect(button(next)).toBeOnTheScreen();
  });
});

describe('звідки твій рід', () => {
  it('край обирає вишивку рушника, і це зберігається', async () => {
    await toTrips();
    await tap(/^3 грудня 2026/);
    await tap(/^14 грудня 2026/);
    await tap('Вибрати вишивку');
    await fireEvent.press(screen.getByRole('radio', { name: 'Полтавщина' }));
    expect(screen.getByText(/полтавської вишивки/)).toBeOnTheScreen();
    await tap('Показати, скільки лишилось');
    await finish();
    expect(useStore.getState().settings).toMatchObject({ region: 'Полтавщина', embroidery: 'poltava' });
  });

  it('можна пропустити: рушник однаково вишитий', async () => {
    await toTrips();
    await tap('Поїздок не було');
    await tap('Пропустити');
    await finish();
    expect(useStore.getState().settings).toMatchObject({ region: null, embroidery: 'naddnipro' });
  });
});

it('у темній темі рядок під кнопками на дорозі світлий', async () => {
  useStore.setState((s) => ({ settings: { ...s.settings, appearance: 'dark' } }));
  await renderRouter('./src/app', { initialUrl: '/welcome' });
  const { color } = StyleSheet.flatten(screen.getByText(/^Без реєстрації/).props.style);
  expect(color).toBe(dark.scene.go.onRoad);
});
