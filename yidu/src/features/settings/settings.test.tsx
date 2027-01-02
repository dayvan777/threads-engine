import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { PHRASES } from '@/data/phrases';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { usePlusStore } from '@/state/plus';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const open = async (path = '/settings') => {
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
  await renderRouter('./src/app', { initialUrl: path });
};
const press = (name: string | RegExp, role = 'button') =>
  act(async () => void fireEvent.press(screen.getByRole(role as 'button', { name })));
afterEach(() => usePlusStore.setState({ active: false }));

it('картка Плюса веде до пропозиції', async () => {
  await open();
  await press(/^Їду Плюс/);
  expect(screen).toHavePathname('/plus');
});

it('куплений Плюс нічого не продає', async () => {
  usePlusStore.setState({ active: true });
  await open();
  expect(screen.queryByRole('button', { name: /^Їду Плюс/ })).toBeNull();
  expect(screen.getByRole('button', { name: /^Плюс твій/ })).toBeTruthy();
});

it('вишивку видно в налаштуваннях і можна змінити', async () => {
  await open();
  await press(/^Вишивка, Наддніпрянська/);
  expect(screen).toHavePathname('/embroidery');
});

it('біля людини стоїть її число днів', async () => {
  await open();
  expect(screen.getByRole('button', { name: /^Олена, \d+ д.+, до / })).toBeTruthy();
});

it('з родини можна показати свої дні рідним', async () => {
  await open();
  await press(/^Показати дні рідним/);
  expect(screen).toHavePathname('/kin');
});

it('поїздки з фото й відмітки на кордоні мають своє місце', async () => {
  await open();
  await press(/^Знайти поїздки у фото/);
  expect(screen).toHavePathname('/photos');
});

it('звідси ж і поїздки з Google Карт', async () => {
  await open();
  await press(/^Взяти поїздки з Google Карт/);
  expect(screen).toHavePathname('/timeline');
});

it('джерела даних і шрифтів названо на своїй сторінці', async () => {
  await open();
  await press(/^Подяки/);
  expect(screen).toHavePathname('/article/thanks');
  expect(screen.getByRole('link', { name: /nakordoni\.eu/i })).toBeTruthy();
  expect(screen.getByRole('link', { name: /granica\.gov\.pl/ })).toBeTruthy();
  expect(screen.getByRole('link', { name: /DINish/ })).toBeTruthy();
});

it('Клек щоразу каже інше', async () => {
  await open();
  const seen = new Set<string>();
  const now = () => PHRASES.find((p) => screen.queryByText(p))!;
  seen.add(now());
  for (let i = 0; i < 4; i++) {
    await press('Спитати Клека');
    expect(seen).not.toContain(now());
    seen.add(now());
  }
});
