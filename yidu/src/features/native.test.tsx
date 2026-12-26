import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { type Day, today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useAccess } from '@/state/reminders';
import { useStore } from '@/state/store';
import { useLockScreen } from '@/state/widgets';
import { center, resetCenter, tap } from '@/testing/notifications';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const now: Day = today();
const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
/** Ті самі люди й поїздки, але вже як справжні дані. */
const own = () => ({ ...demoData(now), settings: { ...demoData(now).settings, sample: false } });

beforeEach(() => {
  resetCenter();
  useAccess.setState({ access: null });
  useStore.setState({ ...demoData(now), onboarded: true, ready: true });
});

/** Увесь застосунок в iOS-режимі: нативні вкладки, шторки, сповіщення. На вебі цих файлів немає. */
describe('екрани відкриваються на iOS', () => {
  it.each([
    ['/', /можна бути ще/i],
    ['/plan', /^Чи можна їхати\?$/],
    ['/border', /^Кордон$/],
    ['/passport', /^Паспорт$/],
    ['/guide', /^Гід$/],
    ['/stamp?kind=in', /в'їзд/i],
    ['/stamp?kind=out', /виїзд/i],
    ['/trip', /поїздка/i],
    ['/trip?id=d9', /Австрія/],
    ['/traveler', /людин/i],
    ['/traveler?id=olena', /Олена/],
    ['/settings', /^Налаштування$/],
    ['/widgets', /^Віджет і таймер$/],
    ['/crossing/shehyni-medyka', /Шегині/],
    ['/article/ees', /EES/],
    ['/queue', /таймер/i],
  ])('%s', async (path, text) => {
    await open(path);
    expect(screen.getAllByText(text).length).toBeGreaterThan(0);
  });

  it('без даних відкривається знайомство', async () => {
    useStore.getState().reset();
    const app = await open('/');
    expect(app.getPathname()).toBe('/welcome');
  });
});

/** Екрани самі відступають від статус-бару і панелі. Якщо й система додасть своє, згори буде подвійна смуга. */
it('відступи вкладок рахує застосунок, а не система', async () => {
  await open('/');
  const flags: unknown[] = [];
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== 'object') return;
    const { props, children } = node as { props?: Record<string, unknown>; children?: unknown };
    if (props && 'overrideScrollViewContentInsetAdjustmentBehavior' in props) flags.push(props.overrideScrollViewContentInsetAdjustmentBehavior);
    walk(children);
  };
  walk(screen.toJSON());
  expect(flags).toEqual([false, false, false, false, false]);
});

/** Застосунок закрито, його відкриває дотик до таймера чи сповіщення: під шторкою мають бути вкладки. */
describe('холодний запуск за посиланням', () => {
  it.each(['/queue', '/trip?id=d9', '/stamp?kind=in', '/article/ees'])('%s має куди повернутись', async (path) => {
    const app = await open(path);
    expect(router.canGoBack()).toBe(true);
    await act(async () => router.back());
    expect(app.getPathname()).toBe('/');
  });
});

describe('таймер черги обіцяє лише те, що є', () => {
  const queue = { crossingId: 'shehyni-medyka', mode: 'bus' as const, direction: 'out' as const, startedAt: Date.now() - 60_000 };
  beforeEach(() => useStore.setState({ queue }));

  it('без таймера на заблокованому екрані про нього не каже', async () => {
    await open('/queue');
    expect(screen.queryByText(/на заблокованому екрані/)).toBeNull();
    expect(screen.getByText('Застосунок можна закрити: таймер рахує далі.')).toBeTruthy();
  });

  it('з таймером каже, де його видно', async () => {
    await open('/queue');
    await act(async () => useLockScreen.setState({ timer: true }));
    expect(screen.getByText('Застосунок можна закрити: таймер видно на заблокованому екрані.')).toBeTruthy();
  });
});

describe('картка нагадувань', () => {
  const title = () => screen.queryByText('Нагадати до ліміту?');

  it('питає, коли є поїздка і дозволу ще не просили', async () => {
    useStore.setState(own());
    await open('/');
    await waitFor(() => expect(title()).toBeTruthy());
  });

  it('у прикладі не з\'являється: вигадані люди нікого не будять', async () => {
    await open('/');
    await waitFor(() => expect(useAccess.getState().access).toBe('ask'));
    expect(title()).toBeNull();
  });

  it('без поїздок мовчить', async () => {
    useStore.setState({ ...own(), trips: [] });
    await open('/');
    await waitFor(() => expect(useAccess.getState().access).toBe('ask'));
    expect(title()).toBeNull();
  });

  it('після згоди зникає, а нагадування стають у чергу', async () => {
    useStore.setState(own());
    await open('/');
    await waitFor(() => expect(title()).toBeTruthy());
    await fireEvent.press(screen.getByText('Увімкнути нагадування'));
    await act(async () => void jest.advanceTimersByTime(1000));
    expect(title()).toBeNull();
    await waitFor(() => expect(center.planned.length).toBeGreaterThan(0));
  });

  it('після відмови більше не питає', async () => {
    useStore.setState(own());
    await open('/');
    await waitFor(() => expect(title()).toBeTruthy());
    await fireEvent.press(screen.getByText('Обійтись без них'));
    expect(title()).toBeNull();
    expect(useStore.getState().settings.remindersAsked).toBe(true);
    expect(center.planned).toEqual([]);
  });

  it('поки дані не прочитано, уже поставлених не знімає', async () => {
    Object.assign(center, { granted: true, planned: [{ identifier: 'old' }] });
    useStore.setState({ ...own(), trips: [], ready: false });
    await open('/');
    await waitFor(() => expect(useAccess.getState().access).toBe('granted'));
    await act(async () => void jest.advanceTimersByTime(1000));
    expect(center.planned).toEqual([{ identifier: 'old' }]);
  });
});

describe('дотик до нагадування', () => {
  type State = { routes: { name: string; state?: State }[] };
  /** Екрани один над одним. Застосунок має бути один: два намалювали б кожне повідомлення двічі. */
  const stack = (app: Awaited<ReturnType<typeof open>>) => {
    const apps = (app.getRouterState() as State).routes;
    expect(apps).toHaveLength(1);
    return apps[0].state?.routes.map((r) => r.name);
  };

  it('запустив застосунок: поїздка відкривається поверх вкладок, щойно прочитано дані', async () => {
    center.launched = tap('/trip?id=d9');
    useStore.setState({ onboarded: false, ready: false });
    const app = await open('/');
    await act(async () => useStore.setState({ onboarded: true, ready: true }));
    expect(app.getPathname()).toBe('/trip');
    expect(stack(app)).toEqual(['(tabs)', 'trip']);
    expect(center.launched).toBeNull();
  });

  it('застосунок уже відкрито: те саме', async () => {
    const app = await open('/plan');
    expect(center.listeners.size).toBe(1);
    await act(async () => center.listeners.forEach((listener) => listener(tap('/traveler?id=olena'))));
    expect(app.getPathname()).toBe('/traveler');
    expect(stack(app)).toEqual(['(tabs)', 'traveler']);
  });

  it('дані вже стерто: лишається знайомство', async () => {
    center.launched = tap('/trip?id=d9');
    useStore.getState().reset();
    const app = await open('/');
    expect(app.getPathname()).toBe('/welcome');
  });
});

/** Картка читається однією фразою, тож у ній має бути все, що видно на екрані. */
describe('екран «Дні»', () => {
  const button = (name: RegExp) => screen.queryByRole('button', { name });

  it('квиток поїздки VoiceOver читає разом із відповіддю', async () => {
    await open('/');
    // Те саме каже і квиток на «Паспорті».
    expect(screen.getAllByRole('button', { name: /Австрія.*Софійка: паспорт не підходить/ })).toHaveLength(2);
  });

  it('про паспорт сказано один раз: окрема картка потрібна, лише коли квиток мовчить', async () => {
    const alert = /Софійка: паспорт до .*З поїздки треба повернутись до/;
    await open('/');
    expect(button(alert)).toBeNull();
    await act(async () => useStore.setState((s) => ({ trips: s.trips.filter((t) => t.id !== 'd9') })));
    expect(button(alert)).toBeOnTheScreen();
  });
});
