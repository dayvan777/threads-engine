import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Dimensions } from 'react-native';
import { sendText } from '@/lib/send';
import { savePicture, sharePicture } from '@/lib/picture';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useOverlay } from '@/state/overlay';
import { usePlusStore } from '@/state/plus';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);
jest.mock('@/lib/picture', () => ({
  CAN_SAVE: true,
  sharePicture: jest.fn(async () => {}),
  savePicture: jest.fn(async () => 'saved'),
  pictureUrl: () => null,
}));
jest.mock('@/lib/send', () => ({ SEND_LABEL: 'Надіслати словами', sendText: jest.fn(async () => {}) }));

const open = (path: string) => {
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
  usePlusStore.setState({ active: false });
  useOverlay.setState({ toast: null });
  return renderRouter('./src/app', { initialUrl: path });
};
const press = (name: string | RegExp, role = 'button') => fireEvent.press(screen.getByRole(role as 'button', { name }));

describe('«Поділитись»', () => {
  it('відкривається на картці, з якої прийшли', async () => {
    await open('/share?what=cloth');
    expect(screen.getByRole('radio', { name: 'Рушник', checked: true })).toBeTruthy();
    expect(screen.getByRole('image', { name: /Мій рушник поїздок/ })).toBeTruthy();
  });

  it('картинка йде в системне меню, а слова окремо', async () => {
    await open('/share?what=days');
    await act(async () => press('Поділитись'));
    expect(sharePicture).toHaveBeenCalledWith(expect.objectContaining({ width: 1080, height: 1920, name: 'card-days' }));
    await act(async () => press('Надіслати словами'));
    expect(sendText).toHaveBeenCalledWith(expect.stringContaining('75'));
  });

  it('збережена картинка підтверджується словами', async () => {
    await open('/share?what=map');
    await act(async () => press('Зберегти у Фото'));
    expect(savePicture).toHaveBeenCalled();
    expect(useOverlay.getState().toast?.text).toBe('Картинка вже у Фото');
  });

  it('вигляд із «Плюса» можна приміряти, а кнопка чесно веде до покупки', async () => {
    await open('/share?what=trip');
    await act(async () => press(/^Зима/, 'radio'));
    expect(screen.queryByRole('button', { name: 'Зберегти у Фото' })).toBeNull();
    await act(async () => press('Відкрити в «Їду Плюс»'));
    expect(screen).toHavePathname('/plus');
  });

  it('із «Плюсом» зимова картка зберігається одразу', async () => {
    await open('/share?what=trip');
    await act(async () => usePlusStore.setState({ active: true }));
    await act(async () => press(/^Зима/, 'radio'));
    expect(screen.getByRole('button', { name: 'Поділитись' })).toBeTruthy();
  });

  it('наліпка буває лише з числом', async () => {
    await open('/share?what=days');
    expect(screen.getByRole('radio', { name: 'Наліпка' })).toBeTruthy();
    await act(async () => press('Мапа', 'radio'));
    expect(screen.queryByRole('radio', { name: 'Наліпка' })).toBeNull();
  });
});

describe('«Поділитись» на iPad', () => {
  const phone = Dimensions.get('window');
  const resize = (size: typeof phone) => act(async () => Dimensions.set({ window: size, screen: size }));
  afterEach(() => resize(phone));

  it('картки гортаються на всю ширину й заходять під панель, а не обриваються посеред екрана', async () => {
    await resize({ width: 1180, height: 820, scale: 2, fontScale: 1 });
    await open('/share?what=cloth');
    expect(screen.getByTestId('pager')).toHaveStyle({ width: 1180 });
    expect(screen.getByRole('button', { name: 'Поділитись' })).toBeTruthy();
  });

  it('у вертикальному iPad керування стоїть під карткою і нічого не закриває', async () => {
    await resize({ width: 1032, height: 1376, scale: 2, fontScale: 1 });
    await open('/share?what=cloth');
    expect(screen.queryByTestId('beside')).toBeNull();
    await resize({ width: 1376, height: 1032, scale: 2, fontScale: 1 });
    expect(screen.getByTestId('beside')).toBeTruthy();
  });
});

describe('«Рік у дорозі»', () => {
  it('сторінки гортаються кнопкою, остання пропонує поділитись', async () => {
    await open('/year');
    await act(async () => press('Поглянути'));
    for (let i = 0; i < 6; i++) await act(async () => press('Далі'));
    expect(screen.getByRole('progressbar', { name: 'Сторінка 8 з 8' })).toBeTruthy();
    await act(async () => press('Поділитись роком'));
    expect(screen).toHavePathname('/share');
    expect(screen.getByRole('radio', { name: 'Підсумок', checked: true })).toBeTruthy();
  });

  it('без поїздок підсумків немає', async () => {
    useStore.setState({ ...demoData(today()), trips: [], drafts: {}, onboarded: true, ready: true });
    await renderRouter('./src/app', { initialUrl: '/year' });
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen).toHavePathname('/');
  });
});

describe('напиши, як доїдеш', () => {
  it('у день в’їзду Клек нагадує, а після листа мовчить', async () => {
    const data = demoData(today());
    const { toISO } = require('@/lib/dates');
    useStore.setState({
      ...data,
      trips: [{ id: 'now', travelerIds: ['olena'], country: 'PL', start: toISO(today()), end: null }],
      drafts: {},
      onboarded: true,
      ready: true,
    });
    await renderRouter('./src/app', { initialUrl: '/' });
    expect(screen.getByText(/Напиши своїм, як доїдеш/)).toBeTruthy();
    await act(async () => press('Написати рідним'));
    expect(screen).toHavePathname('/share');
    expect(screen.getByRole('image', { name: /Я вже у Польщі/ })).toBeTruthy();
    expect(useStore.getState().settings.wroteFor).toBe('now');
  });
});
