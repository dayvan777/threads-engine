import { act, render } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { emptyData } from '@/domain/changes';
import type { Traveler, Trip } from '@/domain/travel';
import { askAlways, askUse, getLeave, lastPlace, setZones } from '@/lib/fences';
import { toISO, today } from '@/lib/dates';
import { allowNext, nextNeed, retryZones, useAuto, useAutoCross } from './auto';
import { usePlusStore } from './plus';
import { useAccess } from './reminders';
import { useStore } from './store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);
jest.mock('@/lib/fences', () => ({
  FENCES: true,
  getLeave: jest.fn(async () => 'always'),
  askUse: jest.fn(async () => 'use'),
  askAlways: jest.fn(async () => 'always'),
  lastPlace: jest.fn(async () => null),
  setZones: jest.fn(async () => true),
}));

const me: Traveler = { id: 'me', name: 'Марта', child: false, status: { kind: 'visaFree' }, passport: {} };
const now = today();
const Root = () => {
  useAutoCross();
  return null;
};
const start = async ({ on = true, plus = true, sample = false, trips = [] as Trip[] } = {}) => {
  const data = emptyData();
  useStore.setState({
    ...data,
    travelers: [me],
    activeId: 'me',
    trips,
    settings: { ...data.settings, autoCross: on, sample },
    onboarded: true,
    ready: true,
  });
  usePlusStore.setState({ active: plus });
  await render(<Root />);
  await act(async () => {});
};
const zones = () => jest.mocked(setZones).mock.lastCall?.[0];

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(getLeave).mockResolvedValue('always');
  jest.mocked(lastPlace).mockResolvedValue(null);
  useAuto.setState({ leave: null, refused: false, zones: [], failed: false });
});

describe('зони', () => {
  it('стоять, коли все ввімкнено й дозволено', async () => {
    await start();
    expect(zones()).toHaveLength(20);
    expect(useAuto.getState().zones).toEqual(zones());
  });

  it('не стоять, доки людина не дозволила «завжди»', async () => {
    jest.mocked(getLeave).mockResolvedValue('use');
    await start();
    expect(setZones).not.toHaveBeenCalled();
  });

  it('вимкнули перемикач: телефон більше не стежить', async () => {
    await start();
    await act(async () => useStore.getState().set({ autoCross: false }));
    await act(() => new Promise((ok) => setTimeout(ok, 5)));
    expect(zones()).toEqual([]);
  });

  it('у прикладі нікого не чекаємо на кордоні', async () => {
    await start({ sample: true });
    await act(() => new Promise((ok) => setTimeout(ok, 5)));
    expect(jest.mocked(setZones).mock.calls.filter(([ids]) => ids.length)).toEqual([]);
  });

  it('після запуску App Store відповідає не одразу: зони тим часом лишаються', async () => {
    await start({ plus: false });
    await act(() => new Promise((ok) => setTimeout(ok, 30)));
    expect(setZones).not.toHaveBeenCalled();
    await act(async () => usePlusStore.setState({ active: true }));
    expect(zones()).toHaveLength(20);
  });

  it('телефон не дав поставити: це видно, і можна спробувати ще', async () => {
    jest.mocked(setZones).mockResolvedValueOnce(false);
    await start();
    expect(useAuto.getState()).toMatchObject({ zones: [], failed: true });
    await act(async () => retryZones());
    expect(useAuto.getState().failed).toBe(false);
    expect(useAuto.getState().zones).toHaveLength(20);
  });

  it('«Плюс» справді закінчився: перестає стежити, хоч перемикач лишився', async () => {
    jest.useFakeTimers();
    await start({ plus: false });
    await act(async () => jest.advanceTimersByTime(20_000));
    expect(zones()).toEqual([]);
    expect(useStore.getState().settings.autoCross).toBe(true);
    jest.useRealTimers();
  });

  it('App Store не встиг відповісти, а застосунок уже згорнули: зони лишаються', async () => {
    jest.useFakeTimers();
    const app = AppState as { currentState: unknown };
    const before = app.currentState;
    await start({ plus: false });
    app.currentState = 'background';
    await act(async () => jest.advanceTimersByTime(20_000));
    expect(setZones).not.toHaveBeenCalled();
    app.currentState = before;
    jest.useRealTimers();
  });

  it('iPhone розбудив застосунок біля кордону: зони не чіпає, доки людина його не відкриє', async () => {
    jest.useFakeTimers();
    const wake = jest.spyOn(AppState, 'addEventListener');
    const app = AppState as { currentState: unknown };
    const before = app.currentState;
    app.currentState = 'background';
    await start({ plus: false });
    await act(async () => jest.advanceTimersByTime(20_000));
    await act(async () => usePlusStore.setState({ active: true }));
    expect(setZones).not.toHaveBeenCalled();
    app.currentState = 'active';
    await act(async () => wake.mock.calls.forEach(([kind, go]) => kind === 'change' && go('active')));
    expect(zones()).toHaveLength(20);
    app.currentState = before;
    jest.useRealTimers();
  });

  it('нова поїздка додає свій пункт', async () => {
    await start();
    const quiet = 'mali-selmentsi-velke-slemence';
    expect(zones()).not.toContain(quiet);
    await act(async () =>
      useStore
        .getState()
        .saveTrip({ id: 't', travelerIds: ['me'], country: 'SK', start: toISO(now + 5), end: toISO(now + 9), crossingId: quiet }),
    );
    expect(zones()).toContain(quiet);
  });

  it('людина переїхала: набір новий, щойно вона відкрила застосунок', async () => {
    const wake = jest.spyOn(AppState, 'addEventListener');
    await start();
    const before = zones();
    jest.mocked(lastPlace).mockResolvedValue({ lat: 48.29, lon: 25.94 });
    await act(async () => wake.mock.calls.forEach(([kind, go]) => kind === 'change' && go('active')));
    expect(zones()).not.toEqual(before);
    expect(zones()).toContain('krasnoilsk-vicovu-de-sus');
  });
});

describe('дозволи по черзі', () => {
  it('спершу місце, потім «завжди», потім сповіщення', () => {
    expect(nextNeed({ leave: 'ask', refused: false, notices: 'ask' })).toEqual({ need: 'place', closed: false });
    expect(nextNeed({ leave: 'use', refused: false, notices: 'ask' })).toEqual({ need: 'always', closed: false });
    expect(nextNeed({ leave: 'always', refused: false, notices: 'ask' })).toEqual({ need: 'notices', closed: false });
    expect(nextNeed({ leave: 'always', refused: false, notices: 'granted' })).toBeNull();
  });

  it('після відмови iPhone більше не питає, лишаються Параметри', () => {
    expect(nextNeed({ leave: 'denied', refused: false, notices: 'ask' })).toEqual({ need: 'place', closed: true });
    expect(nextNeed({ leave: 'use', refused: true, notices: 'ask' })).toEqual({ need: 'always', closed: true });
    expect(nextNeed({ leave: 'rough', refused: false, notices: 'ask' })).toEqual({ need: 'precise', closed: true });
    expect(nextNeed({ leave: 'always', refused: false, notices: 'denied' })).toEqual({ need: 'notices', closed: true });
  });

  it('кожен дозвіл питає окремо, і лише той, що треба зараз', async () => {
    await allowNext('place');
    expect(askUse).toHaveBeenCalledTimes(1);
    expect(askAlways).not.toHaveBeenCalled();
    expect(useAuto.getState()).toMatchObject({ leave: 'use', refused: false });
    jest.mocked(askAlways).mockResolvedValueOnce('use');
    await allowNext('always');
    expect(useAuto.getState()).toMatchObject({ leave: 'use', refused: true });
    await allowNext('notices');
    expect(useAccess.getState().access).toBe('granted');
  });
});
