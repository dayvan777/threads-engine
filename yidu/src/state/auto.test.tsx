import { act, render } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { emptyData } from '@/domain/changes';
import type { Traveler } from '@/domain/travel';
import { askAlways, askUse, forget, getLeave, watch } from '@/lib/fences';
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
  watch: jest.fn(async (always: boolean) => (always ? ['krakivets-korczowa'] : [])),
  forget: jest.fn(async () => {}),
}));

const me: Traveler = { id: 'me', name: 'Марта', child: false, status: { kind: 'visaFree' }, passport: {} };
const Root = () => {
  useAutoCross();
  return null;
};
const start = async ({ on = true, plus = true, sample = false } = {}) => {
  const data = emptyData();
  useStore.setState({
    ...data,
    travelers: [me],
    activeId: 'me',
    settings: { ...data.settings, autoCross: on, sample },
    onboarded: true,
    ready: true,
  });
  usePlusStore.setState({ active: plus });
  await render(<Root />);
  await act(async () => {});
};
const pause = (ms: number) => act(() => new Promise((ok) => setTimeout(ok, ms)));
/** Людина відкрила застосунок. */
const wake = jest.spyOn(AppState, 'addEventListener');
const openApp = () => act(async () => wake.mock.calls.forEach(([kind, go]) => kind === 'change' && go('active')));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(getLeave).mockResolvedValue('always');
  useAuto.setState({ leave: null, refused: false, zones: [], failed: false });
});

describe('стеження', () => {
  it('починається, коли все ввімкнено й дозволено', async () => {
    await start();
    expect(watch).toHaveBeenLastCalledWith(true);
    expect(useAuto.getState()).toMatchObject({ zones: ['krakivets-korczowa'], failed: false });
  });

  it.each(['use', 'rough'] as const)('без «Завжди» лише дивиться, поки застосунок відкрито (%s)', async (leave) => {
    jest.mocked(getLeave).mockResolvedValue(leave);
    await start();
    expect(watch).toHaveBeenLastCalledWith(false);
    expect(useAuto.getState()).toMatchObject({ zones: [], failed: false });
  });

  it.each(['ask', 'denied'] as const)('про місце ще не питали або відмовили: телефон не чіпає (%s)', async (leave) => {
    jest.mocked(getLeave).mockResolvedValue(leave);
    await start();
    expect(watch).not.toHaveBeenCalled();
    expect(forget).not.toHaveBeenCalled();
  });

  it('вимкнули перемикач: телефон більше не стежить', async () => {
    await start();
    await act(async () => useStore.getState().set({ autoCross: false }));
    await pause(5);
    expect(forget).toHaveBeenCalledTimes(1);
    expect(useAuto.getState().zones).toEqual([]);
  });

  it('у прикладі нікого не чекаємо на кордоні', async () => {
    await start({ sample: true });
    await pause(5);
    expect(watch).not.toHaveBeenCalled();
  });

  it('після запуску App Store відповідає не одразу: зони тим часом лишаються', async () => {
    await start({ plus: false });
    await pause(30);
    expect(forget).not.toHaveBeenCalled();
    await act(async () => usePlusStore.setState({ active: true }));
    expect(watch).toHaveBeenLastCalledWith(true);
  });

  it('телефон не дав поставити: це видно, і можна спробувати ще', async () => {
    jest.mocked(watch).mockResolvedValueOnce(null);
    await start();
    expect(useAuto.getState()).toMatchObject({ zones: [], failed: true });
    await act(async () => retryZones());
    expect(useAuto.getState()).toMatchObject({ zones: ['krakivets-korczowa'], failed: false });
  });

  it('«Плюс» справді закінчився: перестає стежити, хоч перемикач лишився', async () => {
    jest.useFakeTimers();
    await start({ plus: false });
    await act(async () => jest.advanceTimersByTime(20_000));
    expect(forget).toHaveBeenCalledTimes(1);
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
    expect(forget).not.toHaveBeenCalled();
    app.currentState = before;
    jest.useRealTimers();
  });

  it('iPhone розбудив застосунок біля кордону: нічого не чіпає, доки людина його не відкриє', async () => {
    jest.useFakeTimers();
    const app = AppState as { currentState: unknown };
    const before = app.currentState;
    app.currentState = 'background';
    await start({ plus: false });
    await act(async () => jest.advanceTimersByTime(20_000));
    await act(async () => usePlusStore.setState({ active: true }));
    expect(watch).not.toHaveBeenCalled();
    expect(forget).not.toHaveBeenCalled();
    app.currentState = 'active';
    await openApp();
    expect(watch).toHaveBeenCalledWith(true);
    app.currentState = before;
    jest.useRealTimers();
  });

  it('дивиться наново щоразу, як змінились поїздки, власник телефона чи людина відкрила застосунок', async () => {
    await start();
    expect(watch).toHaveBeenCalledTimes(1);
    await act(async () => useStore.getState().saveTrip({ id: 't', travelerIds: ['me'], country: 'SK', start: '2026-12-20', end: null }));
    expect(watch).toHaveBeenCalledTimes(2);
    await act(async () => useStore.setState({ travelers: [me, { ...me, id: 'son', name: 'Левко' }] }));
    expect(watch).toHaveBeenCalledTimes(2);
    await act(async () => useStore.getState().set({ phoneOf: 'son' }));
    expect(watch).toHaveBeenCalledTimes(3);
    await openApp();
    expect(watch).toHaveBeenCalledTimes(4);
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
