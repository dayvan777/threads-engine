import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';
import { emptyData } from '@/domain/changes';
import type { Shared } from '@/domain/kin';
import { snapshotCode } from '@/live/code';
import { fetchLink, linkCode, newLink } from '@/live/links';
import { sendText } from '@/lib/send';
import { today, toISO } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { acceptKin, resetKin, useKin } from '@/state/kin';
import { useOverlay } from '@/state/overlay';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);
jest.mock('expo-crypto', () => ({ getRandomBytes: (n: number) => crypto.getRandomValues(new Uint8Array(n)) }));
jest.mock('@/live/links', () => ({ ...jest.requireActual('@/live/links'), fetchLink: jest.fn() }));
jest.mock('@/lib/send', () => ({ SEND_LABEL: 'Надіслати словами', sendText: jest.fn(async () => {}) }));

const iso = (n: number) => toISO(today() + n);
const mama: Shared = {
  at: Date.now(),
  people: [
    { name: 'Мама', child: false, status: { kind: 'visaFree' }, passport: {}, trips: [{ country: 'DE', start: iso(-5), end: null }] },
  ],
};
const both: Shared = {
  ...mama,
  people: [...mama.people, { name: 'Тато', child: false, status: { kind: 'visaFree' }, passport: {}, trips: [] }],
};

const open = async (path: string) => {
  await renderRouter('./src/app', { initialUrl: path });
  await act(async () => {});
};
const press = (name: string | RegExp, role = 'button') =>
  act(async () => void fireEvent.press(screen.getByRole(role as 'button', { name })));

beforeEach(async () => {
  await AsyncStorage.clear();
  await resetKin();
  useOverlay.setState({ toast: null, confirm: null });
  const data = demoData(today());
  useStore.setState({ ...data, settings: { ...data.settings, sample: false }, drafts: {}, onboarded: true, ready: true });
});

describe('мої дні для рідних', () => {
  it('код видно одразу, і він несе саме мої дні', async () => {
    await open('/kin');
    expect(screen.getByRole('image', { name: /QR-код.*Олена/ })).toBeTruthy();
    await press('Надіслати код');
    const text = jest.mocked(sendText).mock.calls[0][0];
    expect(text).toMatch(/s\.[\w-]{40,}/);
  });

  it('людей можна додати, а останню прибрати не можна: порожній код нікому не потрібен', async () => {
    await open('/kin');
    await press('Андрій', 'checkbox');
    expect(screen.getByRole('image', { name: /Олена, Андрій/ })).toBeTruthy();
    await press('Олена', 'checkbox');
    await press('Андрій', 'checkbox');
    expect(screen.getByRole('checkbox', { name: 'Андрій', checked: true })).toBeTruthy();
  });

  it('поїздок забагато для QR: лишається повідомлення', async () => {
    const trips = Array.from({ length: 80 }, (_, i) => ({
      id: `m${i}`,
      travelerIds: ['olena'],
      country: 'PL' as const,
      start: iso(-2 * i - 2),
      end: iso(-2 * i - 1),
    }));
    useStore.setState({ trips });
    await open('/kin');
    expect(screen.queryByRole('image', { name: /QR-код/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /картинк/ })).toBeNull();
    expect(screen.getByText(/надішли код повідомленням/i)).toBeTruthy();
    await press('Надіслати код');
    expect(jest.mocked(sendText).mock.lastCall![0]).toMatch(/s\.[\w-]{700,}/);
  });

  it('каже, що побачать рідні, а що ні', async () => {
    await open('/kin');
    expect(screen.getByText(/строк паспорта/)).toBeTruthy();
    expect(screen.getByText(/Номера паспорта в застосунку немає/)).toBeTruthy();
  });
});

describe('дні рідних', () => {
  it('з повідомлення цілком: код, дні, «Рідні» на головному екрані', async () => {
    await open('/kin');
    await act(async () => fireEvent.changeText(screen.getByLabelText('Код від рідних'), `Мої дні. Встав це:\n${snapshotCode(mama)}`));
    await press('Відкрити код');
    expect(screen).toHavePathname('/r');
    expect(screen.getByText('Мама')).toBeTruthy();
    expect(screen.getByText(/у Німеччині/i)).toBeTruthy();
    await press('Додати до рідних');
    expect(useKin.getState().list).toHaveLength(1);
    await act(async () => useOverlay.setState({ toast: null }));
  });

  it('у тексті немає коду: каже, що зробити', async () => {
    await open('/kin');
    await act(async () => fireEvent.changeText(screen.getByLabelText('Код від рідних'), 'привіт'));
    expect(screen.queryByText(/немає коду/)).toBeNull();
    await press('Відкрити код');
    expect(screen.getByText('Тут немає коду. Скопіюй повідомлення від рідних повністю.')).toBeTruthy();
  });

  it('на «Днях» кожен зі своїм числом і місцем', async () => {
    await acceptKin({ kind: 'found', shared: both, link: null });
    await open('/');
    expect(screen.getByRole('button', { name: /^Мама.*Зараз у Німеччині, 6-й день/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Тато/ })).toBeTruthy();
  });

  it("прибрати: перепитує на ім'я", async () => {
    const id = await acceptKin({ kind: 'found', shared: mama, link: null });
    await open(`/r?id=${id}`);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await press('Прибрати з рідних');
    const [title, , buttons] = alert.mock.calls[0];
    expect(title).toBe('Прибрати «Мама» з рідних?');
    expect(useKin.getState().list).toHaveLength(1);
    await act(async () => buttons!.find((b) => b.style === 'destructive')!.onPress!());
    expect(useKin.getState().list).toEqual([]);
  });

  it.each([
    ['gone', /більше не показують/],
    ['down', /Сервер не відповідає/],
    ['broken', /пошкоджено/],
  ] as const)('живий код, а сервер каже «%s»', async (answer, words) => {
    jest.mocked(fetchLink).mockResolvedValue(answer);
    await open(`/r?f=${linkCode(newLink())}`);
    await waitFor(() => expect(screen.getByText(words)).toBeTruthy());
  });
});

describe('уперше в застосунку', () => {
  it.each(['/', '/plan', '/queue'])('%s веде до знайомства, а не на сторінку для рідних', async (path) => {
    useStore.setState({ ...emptyData(), onboarded: false });
    await open(path);
    expect(screen).toHavePathname('/welcome');
  });

  it('код від рідних відкривається ще до знайомства, і дні не губляться', async () => {
    useStore.setState({ ...emptyData(), onboarded: false });
    await open(`/r?f=${snapshotCode(mama)}`);
    expect(screen.getByText('Мама')).toBeTruthy();
    await press('Додати й рахувати свої дні');
    expect(screen).toHavePathname('/welcome');
    expect(useKin.getState().list).toHaveLength(1);
  });
});
