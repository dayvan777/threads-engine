/**
 * Віджет виконується не в застосунку, а в окремому маленькому середовищі expo-widgets,
 * куди потрапляє лише текст функції. Тут той самий текст виконується в тому самому середовищі.
 */
import { widgetTimeline, queueActivity } from '@/domain/widget';
import { toDay } from '@/lib/dates';

jest.mock('expo', () => jest.requireActual('expo-widgets/bundle/expo-stub'));
jest.mock('react', () => jest.requireActual('expo-widgets/bundle/react-stub'));
jest.mock('react-native', () => jest.requireActual('expo-widgets/bundle/react-native-stub'));
jest.mock('react-native/Libraries/Components/TextInput/TextInputState', () => ({}));
jest.mock('react/jsx-runtime', () => jest.requireActual('expo-widgets/bundle/jsx-runtime-stub'));

const { existsSync } = jest.requireActual('fs') as { existsSync: (path: string) => boolean };

const mockLayouts: Record<string, string> = {};
const mockInitial: Record<string, object> = {};
jest.mock('expo-widgets', () => ({
  createWidget: (name: string, layout: string, initial: object) => {
    mockLayouts[name] = layout;
    mockInitial[name] = initial;
  },
  createLiveActivity: (name: string, layout: string) => {
    mockLayouts[name] = layout;
  },
}));

type Node = { type: string; props: { children?: unknown; text?: string; modifiers?: { $type: string }[] } & Record<string, unknown> };
type Runtime = { __expoWidgetLayout: unknown; __expoWidgetRender: (props: object, env: object) => Node };
const runtime = globalThis as unknown as Runtime;

function render(name: string, props: object, env: object): Node {
  runtime.__expoWidgetLayout = (0, eval)(`(${mockLayouts[name]})`);
  return JSON.parse(JSON.stringify(runtime.__expoWidgetRender(JSON.parse(JSON.stringify(props)), env)));
}
const all = (node: unknown): Node[] =>
  Array.isArray(node)
    ? node.flatMap(all)
    : node && typeof node === 'object'
      ? 'type' in node && 'props' in node
        ? [node as Node, ...Object.values((node as Node).props).flatMap(all)]
        : Object.values(node).flatMap(all)
      : [];
const texts = (node: unknown) => all(node).flatMap((n) => (typeof n.props.text === 'string' ? [n.props.text] : []));
const modifier = (n: Node, type: string) => (n.props.modifiers ?? []).find((m) => m.$type === type) as Record<string, unknown> | undefined;
/** Чим написане все, що читається: текст і час, який малює сама система. */
const fonts = (node: unknown) =>
  all(node)
    .filter((n) => n.type === 'TextView' && (typeof n.props.text === 'string' || n.props.timerInterval))
    .map((n) => modifier(n, 'font')?.family);

let tonesOf: typeof import('./colors').tonesOf;
let islandTone: typeof import('./colors').islandTone;
beforeAll(() => {
  jest.requireActual('expo-widgets/bundle/index');
  ({ tonesOf, islandTone } = require('./colors'));
  require('./days');
  require('./queue');
});

const now = toDay('2027-02-10');
const person = { id: 'a', name: 'Олена', child: false, status: { kind: 'visaFree' as const }, passport: {} };
const trips = [
  { id: 't', travelerIds: ['a'], country: 'PL' as const, start: '2027-01-20', end: '2027-01-26' },
  { id: 'n', travelerIds: ['a'], country: 'AT' as const, start: '2027-02-19', end: '2027-02-26' },
];
const entry = () => {
  const { props } = widgetTimeline({ trips, travelers: [person, { ...person, id: 'b' }], activeId: 'a' }, now, 1)[0];
  return { ...props, tones: tonesOf(props.state) };
};
const home = { colorScheme: 'light', widgetRenderingMode: 'fullColor', showsContainerBackground: true, widgetContentMargins: { top: 16, bottom: 16, leading: 16, trailing: 16 } };

describe('віджет «Дні»', () => {
  test.each(['systemSmall', 'systemMedium', 'accessoryRectangular'])("%s показує ім'я, число і дату", (widgetFamily) => {
    const said = texts(render('DaysWidget', entry(), { ...home, widgetFamily })).join(' ');
    expect(said).toContain('Олена');
    expect(said).toContain('83');
    expect(said).toContain('до 3 травня');
  });

  test('середній ще й нагадує про поїздку і показує, скільки використано', () => {
    expect(texts(render('DaysWidget', entry(), { ...home, widgetFamily: 'systemMedium' }))).toEqual(expect.arrayContaining(['використано 7 з 90', 'Австрія', 'через 9 днів']));
  });

  test.each(['systemSmall', 'systemMedium', 'accessoryRectangular', 'accessoryCircular'])('%s пише тими самими шрифтами, що й застосунок', (widgetFamily) => {
    for (const props of [entry(), mockInitial.DaysWidget]) {
      const used = fonts(render('DaysWidget', props, { ...home, widgetFamily }));
      for (const family of used) expect(existsSync(`assets/fonts/${family}.ttf`)).toBe(true);
    }
    const number = all(render('DaysWidget', entry(), { ...home, widgetFamily })).find((n) => n.props.text === '83')!;
    expect(modifier(number, 'font')?.family).toBe('DelaGothicOne-Regular');
  });

  test('поїздки у вікні видно рисками', () => {
    const { bars } = entry();
    const drawn = all(render('DaysWidget', entry(), { ...home, widgetFamily: 'systemSmall' })).filter((n) => n.type === 'RectangleView');
    expect(drawn).toHaveLength(60);
    const heights = drawn.map((n) => modifier(n, 'frame')?.height as number);
    expect(heights.map((h) => (h === Math.max(...heights) ? '1' : '0')).join('')).toBe(bars);
  });

  test('круглий це шкала від 90', () => {
    const [gauge] = all(render('DaysWidget', entry(), { widgetFamily: 'accessoryCircular', widgetRenderingMode: 'vibrant', colorScheme: 'dark' }));
    expect(gauge.type).toBe('GaugeView');
    expect(gauge.props.value).toBeCloseTo(83 / 90);
    expect(texts(gauge)).toEqual(['83']);
  });

  test('рядок над годинником це один текст', () => {
    const node = render('DaysWidget', entry(), { widgetFamily: 'accessoryInline', widgetRenderingMode: 'vibrant', colorScheme: 'dark' });
    expect(texts(node)).toEqual(['83 дні, до 3 травня']);
  });

  test('у тонованому режимі немає власних кольорів', () => {
    const node = render('DaysWidget', entry(), { ...home, widgetFamily: 'systemSmall', widgetRenderingMode: 'accented' });
    const own = all(node).flatMap((n) => (n.props.modifiers ?? []).filter((m) => m.$type === 'foregroundStyle' && JSON.stringify(m).includes('#')));
    expect(own).toEqual([]);
  });

  test('до iOS 17 тло й поля малює сам віджет', () => {
    const node = render('DaysWidget', entry(), { ...home, widgetContentMargins: undefined, widgetFamily: 'systemSmall' });
    expect((node.props.modifiers ?? []).map((m) => m.$type)).toEqual(expect.arrayContaining(['padding', 'background']));
  });

  test.each(['systemSmall', 'systemMedium', 'accessoryRectangular', 'accessoryCircular', 'accessoryInline'])('%s до першого запуску не порожній і не падає', (widgetFamily) => {
    const node = render('DaysWidget', mockInitial.DaysWidget, { ...home, widgetFamily });
    expect(all(node).length).toBeGreaterThan(0);
    if (widgetFamily !== 'accessoryCircular') expect(texts(node).join(' ')).toContain('Відкрий Їду');
  });
});

describe('таймер черги', () => {
  const startedAt = new Date(2027, 1, 10, 14, 5).getTime();
  const props = (expected?: number) => ({
    ...queueActivity({ crossingId: 'shehyni-medyka', mode: 'bus', direction: 'out', startedAt, expected }, startedAt).props,
    tones: { go: tonesOf('go'), warn: tonesOf('warn'), stop: tonesOf('stop') },
    island: { go: islandTone('go'), warn: islandTone('warn'), stop: islandTone('stop') },
  });
  const sections = (env: object = {}, expected?: number) => render('QueueTimer', props(expected), { colorScheme: 'light', ...env }) as unknown as Record<string, Node>;

  test('є в усіх місцях, де система його показує', () => {
    expect(Object.keys(sections()).sort()).toEqual(
      ['banner', 'bannerSmall', 'compactLeading', 'compactTrailing', 'expandedBottom', 'expandedLeading', 'expandedTrailing', 'minimal'].sort(),
    );
    expect(texts(sections().banner)).toEqual(expect.arrayContaining(['У черзі з 14:05', 'Шегині', 'Медика']));
  });

  test('час іде вперед від початку черги', () => {
    const timer = all(sections().banner).find((n) => n.props.timerInterval)!;
    expect(timer.props).toMatchObject({ countsDown: false, timerInterval: { lower: startedAt } });
  });

  test('коли відомо, коли підійде черга, лінія між сторонами кордону заповнюється сама', () => {
    const line = (node: Node) => all(node).find((n) => n.type === 'ProgressView');
    for (const place of ['banner', 'expandedBottom']) {
      expect(line(sections({}, 45)[place])!.props).toMatchObject({ countsDown: false, timerInterval: { lower: startedAt, upper: startedAt + 45 * 60_000 } });
      expect(line(sections()[place])).toBeUndefined();
    }
    expect(texts(sections({}, 45).banner)).toContain('орієнтовно о 14:50');
  });

  test('усюди ті самі шрифти, що й у застосунку, а цифри часу однакової ширини', () => {
    for (const node of Object.values(sections({}, 45))) {
      for (const family of fonts(node)) expect(existsSync(`assets/fonts/${family}.ttf`)).toBe(true);
      for (const timer of all(node).filter((n) => n.type === 'TextView' && n.props.timerInterval)) expect(modifier(timer, 'monospacedDigit')).toBeDefined();
    }
  });

  test('після години колір міняється без застосунку', () => {
    const bg = (env: object) => JSON.stringify(sections(env).banner.props.modifiers);
    expect(bg({})).toContain(tonesOf('go').light.bg);
    expect(bg({ isStale: true })).toContain(tonesOf('warn').light.bg);
  });
});
