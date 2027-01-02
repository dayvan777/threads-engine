import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { QueueSession } from '@/domain/changes';
import { today } from '@/lib/dates';
import { type CommunityReading, fetchCommunity, sendReport } from '@/live/community';
import { demoData } from '@/state/demo';
import { useLive } from '@/state/live';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);
jest.mock('expo-crypto', () => ({ randomUUID: () => 'phone-1', getRandomBytes: (n: number) => crypto.getRandomValues(new Uint8Array(n)) }));
jest.mock('@/live/community', () => ({ fetchCommunity: jest.fn(async () => []), sendReport: jest.fn(async () => 'ok') }));
jest.mock('@/live/server', () => ({ ...jest.requireActual('@/live/server'), SERVER: { url: 'https://example.com', key: 'k' } }));

const HERE = 'krakivets-korczowa';
const queue = (): QueueSession => ({ crossingId: HERE, mode: 'bus', direction: 'out', startedAt: Date.now() - 95 * 60_000 });
const open = async (path: string, { sample = false, shareWaits = null as boolean | null } = {}) => {
  const data = demoData(today());
  useStore.setState({
    ...data,
    reports: [],
    queue: queue(),
    settings: { ...data.settings, sample, shareWaits, mode: 'bus', direction: 'out' },
    drafts: {},
    onboarded: true,
    ready: true,
  });
  useLive.setState({ key: null, readings: [], askedAt: {}, loading: false, problem: null, polishDown: false });
  await renderRouter('./src/app', { initialUrl: path });
  await act(async () => {});
};
const press = (name: string | RegExp, role = 'button') =>
  act(async () => void fireEvent.press(screen.getByRole(role as 'button', { name })));
const said = (minutes: number, people: number): CommunityReading => ({
  crossingId: HERE,
  mode: 'bus',
  direction: 'out',
  minutes,
  people,
  at: Date.now(),
});
const answer = () => useStore.getState().settings.shareWaits;
beforeEach(() => {
  jest.mocked(fetchCommunity).mockClear().mockResolvedValue([]);
  jest.mocked(sendReport).mockClear();
});

describe('черги зі слів людей', () => {
  it('поруч із числом завжди видно, скільки людей його сказали', async () => {
    jest.mocked(fetchCommunity).mockResolvedValue([said(50, 3)]);
    await open('/border');
    // І у відповіді згори, і в рядку самого пункту.
    expect(screen.getAllByText(/^зі слів 3 людей, щойно/i)).toHaveLength(2);
  });

  it('пункт відкрили напряму, скажімо з віджета: він питає про черги сам', async () => {
    jest.mocked(fetchCommunity).mockResolvedValue([said(50, 3)]);
    await open(`/crossing/${HERE}`);
    expect(await screen.findByText(/зі слів 3 людей, щойно/i)).toBeOnTheScreen();
  });

  it('ніхто не звітував: кличе поділитись, а не до чужого сайту', async () => {
    await open('/border');
    expect(screen.getByText(/Засічи свій час, і його побачать інші/)).toBeOnTheScreen();
  });
});

describe('згода ділитись своїм часом', () => {
  it('питає, поки людина стоїть у черзі, і каже, що саме піде', async () => {
    await open('/queue');
    expect(screen.getByText(/пункт, напрямок, транспорт і хвилини/)).toBeOnTheScreen();
    await press('Сказати без імені');
    expect(answer()).toBe(true);
    expect(screen.getByRole('switch', { name: /Час побачать інші/, checked: true })).toBeOnTheScreen();
  });

  it('«ні» теж відповідь: більше не питає, але дає передумати', async () => {
    await open('/queue');
    await press('Не треба');
    expect(answer()).toBe(false);
    expect(screen.queryByRole('button', { name: 'Не треба' })).toBeNull();
    await press(/Час побачать інші/, 'switch');
    expect(answer()).toBe(true);
  });

  it('у прикладі не питає: там і надсилати нічого', async () => {
    await open('/queue', { sample: true });
    expect(screen.queryByRole('button', { name: 'Сказати без імені' })).toBeNull();
  });

  it('кордон позаду: час іде іншим, без жодного слова про людину', async () => {
    await open('/queue', { shareWaits: true });
    // Автобус тягнуть під шлагбаум; для VoiceOver це проста дія.
    await act(
      async () =>
        void fireEvent(screen.getByRole('button', { name: 'Кордон позаду' }), 'accessibilityAction', {
          nativeEvent: { actionName: 'activate' },
        }),
    );
    await waitFor(() => expect(sendReport).toHaveBeenCalledTimes(1));
    const [report, phone] = jest.mocked(sendReport).mock.calls[0];
    expect(report).toEqual({ crossingId: HERE, mode: 'bus', direction: 'out', minutes: 95, at: expect.any(Number) });
    expect(phone).toBe('phone-1');
  });

  it('у налаштуваннях згоду можна забрати', async () => {
    await open('/settings', { shareWaits: true });
    await press(/Ділитись моїм часом/, 'switch');
    expect(answer()).toBe(false);
  });
});
