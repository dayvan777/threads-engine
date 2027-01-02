/**
 * Віджет виконується не в застосунку, а в окремому маленькому середовищі expo-widgets,
 * куди потрапляє лише текст функції. Тут той самий текст виконується в тому самому середовищі.
 */
import { styleOf } from '@/data/embroidery';
import { queueActivity, widgetTimeline } from '@/domain/widget';
import { AUTO, FAMILY } from '@/domain/widget-empty';
import { toDay } from '@/lib/dates';
import config from '../../app.json';
import glyphs from './glyphs.json';
import code from './place.json';
import type { DaysProps } from './place';
import { clothOf, SKINS } from './skins';

jest.mock('expo', () => jest.requireActual('expo-widgets/bundle/expo-stub'));
jest.mock('react', () => jest.requireActual('expo-widgets/bundle/react-stub'));
jest.mock('react-native', () => jest.requireActual('expo-widgets/bundle/react-native-stub'));
jest.mock('react-native/Libraries/Components/TextInput/TextInputState', () => ({}));
jest.mock('react/jsx-runtime', () => jest.requireActual('expo-widgets/bundle/jsx-runtime-stub'));

const { existsSync } = jest.requireActual('fs') as { existsSync: (path: string) => boolean };
const { createHash } = jest.requireActual('crypto') as {
  createHash: (kind: string) => { update: (text: string) => { digest: (as: string) => string } };
};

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

beforeAll(() => {
  jest.requireActual('expo-widgets/bundle/index');
  require('./days');
  require('./queue');
});

test('текст розкладки у віджеті зібрано з теперішнього place.ts', async () => {
  // Не збігається? node scripts/build-widget-code.cjs
  const { build } = jest.requireActual('../../scripts/build-widget-code.cjs') as { build: () => Promise<{ painter: string }> };
  expect(await build()).toEqual(code);
});

test('літери-малюнки зібрано з теперішніх малюнків застосунку', () => {
  // Не збігається? python3 scripts/build-stitch-font.py
  const { SHEET } = require('./art') as typeof import('./art');
  expect(createHash('sha1').update(JSON.stringify(SHEET)).digest('hex')).toBe(glyphs.from);
});

describe('app.json говорить про те саме, що й код', () => {
  const plugin = <T>(name: string) => (config.expo.plugins as unknown[]).find((p) => Array.isArray(p) && p[0] === name) as [string, T];
  type Parameter = { default: string; values: { name: string; value: string }[] };
  type Widget = { name: string; ios: { initialLayout: string; configuration?: { title: string; parameters: Record<string, Parameter> } } };
  const [, { widgets }] = plugin<{ widgets: Widget[] }>('expo-widgets');
  const [, own] = plugin<{ fonts: string[]; words: Record<string, string> }>('./plugins/with-widget-fonts');
  const choice = widgets.find((w) => w.name === 'PersonWidget')!.ios.configuration!;

  test('кожен віджет записаний із початковим виглядом', () => {
    expect(widgets.map((w) => w.name).sort()).toEqual(Object.keys(mockInitial).sort());
    for (const { ios } of widgets) expect(existsSync(ios.initialLayout)).toBe(true);
  });

  test('усі шрифти їдуть і в застосунок, і у віджет', () => {
    const [, app] = plugin<{ ios: { fonts: string[] } } & { fonts: string[] }>('expo-font');
    expect(app.fonts).toEqual(own.fonts);
    for (const font of own.fonts) expect(existsSync(font)).toBe(true);
    for (const family of [
      'YiduStitch-Cloth',
      'YiduStitch-Back',
      'YiduStitch-Front',
      'YiduFelt',
      'YiduSteam',
      'DelaGothicOne-Regular',
      'DINish-Bold',
      'DINish-Medium',
    ])
      expect(own.fonts).toContain(`./assets/fonts/${family}.ttf`);
  });

  test('у налаштуванні віджета лише ті вигляди, які він уміє, і жодного англійського слова', () => {
    expect(choice.parameters.look.values.map((v) => v.value)).toEqual(['road', 'cloth', 'night']);
    expect(own.words[choice.parameters.who.default]).toBe(AUTO);
    // Пакет сам дописує це слово до назви.
    expect(own.words[`${choice.title} Configuration`]).toBe(choice.title);
  });
});

const now = toDay('2027-02-10');
const person = { id: 'a', name: 'Олена', child: false, status: { kind: 'visaFree' as const }, passport: {} };
const trips = [
  { id: 't', travelerIds: ['a'], country: 'PL' as const, start: '2027-01-20', end: '2027-01-26' },
  { id: 'n', travelerIds: ['a'], country: 'AT' as const, start: '2027-02-19', end: '2027-02-26' },
];
const travelers = [person, { ...person, id: 'b', name: 'Андрій' }];
const entry = (more: Partial<DaysProps> = {}): DaysProps => ({
  ...widgetTimeline({ trips, travelers, activeId: 'a' }, now, 1)[0].props,
  plus: true,
  cloth: clothOf(styleOf('naddnipro')),
  k: 0.93,
  lock: 72,
  ...more,
});
const home = { colorScheme: 'light', widgetRenderingMode: 'fullColor', showsContainerBackground: true };
const lock = { colorScheme: 'dark', widgetRenderingMode: 'vibrant', showsContainerBackground: false };
const families = ['systemSmall', 'systemMedium', 'accessoryRectangular', 'accessoryCircular', 'accessoryInline'];
/** Кольори, які віджет вибрав сам, а не система. */
const own = (node: unknown) =>
  all(node).flatMap((n) =>
    (n.props.modifiers ?? [])
      .filter((m) => ['foregroundStyle', 'tint', 'strokeBorder'].includes(m.$type))
      .map((m) => JSON.stringify(m))
      .filter((m) => /#(?!00000000)/.test(m)),
  );

describe('віджет «Дні»', () => {
  test.each(['systemSmall', 'systemMedium', 'accessoryRectangular'])("%s показує ім'я, число і дату", (widgetFamily) => {
    const said = texts(render('DaysWidget', entry(), { ...home, widgetFamily }));
    expect(said).toContain('Олена');
    expect(said).toContain('83');
    expect(said.join(' ')).toContain('до 3 травня');
  });

  test.each(families)('%s: до першого запуску не порожній, після нього без збоїв, і всі шрифти на місці', (widgetFamily) => {
    for (const props of [entry(), mockInitial.DaysWidget])
      for (const name of ['DaysWidget', 'PersonWidget'])
        for (const env of [home, lock]) {
          const node = render(name, props, { ...env, widgetFamily });
          expect(texts(node).length).toBeGreaterThan(0);
          if (widgetFamily !== 'accessoryInline')
            for (const family of fonts(node)) expect(existsSync(`assets/fonts/${family}.ttf`)).toBe(true);
        }
    if (widgetFamily !== 'accessoryCircular')
      expect(texts(render('DaysWidget', mockInitial.DaysWidget, { ...home, widgetFamily })).join(' ')).toContain('Відкрий Їду');
  });

  test('рядок над годинником це один текст', () => {
    expect(texts(render('DaysWidget', entry(), { ...lock, widgetFamily: 'accessoryInline' }))).toEqual(['Олена: 83 дні, до 3 травня']);
  });

  test('VoiceOver чує одне речення, а не шари вишивки', () => {
    const { props } = render('DaysWidget', entry(), { ...home, widgetFamily: 'systemSmall' });
    expect(props.modifiers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ $type: 'accessibilityElement', children: 'ignore' }),
        expect.objectContaining({ $type: 'accessibilityLabel', label: 'Олена Можна бути ще 83 дні, до 3 травня' }),
      ]),
    );
  });

  test('без тла системи віджет не має власних кольорів, із тлом має небо відповіді', () => {
    for (const widgetFamily of ['systemSmall', 'systemMedium'])
      for (const env of [
        { ...home, widgetRenderingMode: 'accented' },
        { ...home, showsContainerBackground: false },
      ])
        expect(own(render('DaysWidget', entry(), { ...env, widgetFamily }))).toEqual([]);
    for (const widgetFamily of families) expect(own(render('DaysWidget', entry(), { ...lock, widgetFamily }))).toEqual([]);
    const node = render('DaysWidget', entry(), { ...home, widgetFamily: 'systemSmall' });
    expect(JSON.stringify(modifier(node, 'containerBackground'))).toContain(SKINS.light.go.sky);
  });

  test('кожен шар стоїть у точці, а точка в куті поля: розміру віджет не знає', () => {
    const signs = all(render('DaysWidget', entry(), { ...home, widgetFamily: 'systemMedium' })).filter((n) => n.type === 'TextView');
    expect(signs.length).toBeGreaterThan(40);
    for (const sign of signs) {
      const kinds = (sign.props.modifiers ?? []).map((m) => m.$type);
      expect(kinds.slice(-4)).toEqual(['fixedSize', 'frame', 'offset', 'frame']);
      expect(modifier(sign, 'frame')).toMatchObject({ width: 0, height: 0 });
      // Розмір літер-малюнків не росте разом із системним шрифтом, інакше шари роз'їдуться.
      expect(modifier(sign, 'dynamicTypeSize')).toBeDefined();
    }
  });
});

describe('віджет, який налаштовує людина', () => {
  const show = (configuration: object, props = entry(), widgetFamily = 'systemSmall') =>
    render('PersonWidget', props, { ...home, widgetFamily, configuration });

  test('чиї дні показати, вирішує вона', () => {
    expect(texts(show({ who: 'Андрій', look: 'road' }))).toEqual(expect.arrayContaining(['Андрій', '90']));
    expect(texts(show({ who: FAMILY, look: 'road' }, entry(), 'systemMedium'))).toEqual(
      expect.arrayContaining(['Олена', '83', 'Андрій', '90']),
    );
    // Поки нічого не вибрано, система дає порожнє значення.
    expect(texts(show({ who: null, look: 'road' }))).toEqual(texts(show({ who: 'Auto', look: 'road' })));
  });
  test('вигляд із «Плюса» малюється з ним, а без нього лишається звичайний і веде до виглядів', () => {
    const sky = (node: Node) => JSON.stringify(modifier(node, 'containerBackground'));
    expect(sky(show({ look: 'night' }))).toContain(SKINS.night.go.sky);
    const free = show({ look: 'night' }, entry({ plus: false }));
    expect(sky(free)).toContain(SKINS.light.go.sky);
    expect(modifier(free, 'widgetURL')).toMatchObject({ url: 'yidu:///widgets' });
  });
});

describe('таймер черги', () => {
  const startedAt = new Date(2027, 1, 10, 14, 5).getTime();
  const props = (expected?: number) =>
    queueActivity({ crossingId: 'shehyni-medyka', mode: 'bus', direction: 'out', startedAt, expected }, startedAt).props;
  const sections = (env: object = {}, expected?: number) =>
    render('QueueTimer', props(expected), { colorScheme: 'light', ...env }) as unknown as Record<string, Node>;
  const clocks = (node: Node) => all(node).filter((n) => n.type === 'TextView' && n.props.timerInterval);

  test('є в усіх місцях, де система його показує', () => {
    expect(Object.keys(sections()).sort()).toEqual(
      [
        'banner',
        'bannerSmall',
        'compactLeading',
        'compactTrailing',
        'expandedBottom',
        'expandedLeading',
        'expandedTrailing',
        'minimal',
      ].sort(),
    );
    for (const node of Object.values(sections())) expect(node.type).toBe('ZStackView');
    expect(texts(sections().banner)).toEqual(expect.arrayContaining(['Шегині – Медика', 'з 14:05']));
  });

  test('час іде вперед від початку черги вишитими цифрами', () => {
    for (const place of ['banner', 'bannerSmall', 'expandedBottom']) {
      const stitched = clocks(sections()[place]).filter((n) => String(modifier(n, 'font')?.family).startsWith('YiduStitch'));
      expect(stitched).toHaveLength(4);
      for (const clock of stitched) expect(clock.props).toMatchObject({ countsDown: false, timerInterval: { lower: startedAt } });
    }
    expect(modifier(clocks(sections().compactTrailing)[0], 'font')?.family).toBe('DINish-Bold');
  });

  test('коли відомо, коли підійде черга, стібки на дорозі пришиваються самі', () => {
    const line = (node: Node) => all(node).find((n) => n.type === 'ProgressView');
    for (const place of ['banner', 'expandedBottom']) {
      expect(line(sections({}, 45)[place])!.props).toMatchObject({
        countsDown: false,
        timerInterval: { lower: startedAt, upper: startedAt + 45 * 60_000 },
      });
      expect(line(sections()[place])).toBeUndefined();
    }
    expect(texts(sections({}, 45).banner)).toContain('орієнтовно о 14:50');
  });

  test('усі шрифти на місці, а цифри часу однакової ширини', () => {
    for (const node of Object.values(sections({}, 45))) {
      for (const family of fonts(node)) expect(existsSync(`assets/fonts/${family}.ttf`)).toBe(true);
      for (const clock of clocks(node)) expect(modifier(clock, 'monospacedDigit')).toBeDefined();
    }
  });

  test('після години колір міняється без застосунку', () => {
    const sky = (env: object) => modifier(sections(env).banner, 'activityBackgroundTint');
    expect(sky({})).toMatchObject({ color: SKINS.light.go.sky });
    expect(sky({ isStale: true })).toMatchObject({ color: SKINS.light.warn.sky });
  });

  test('дані таймера вміщаються в 4 КБ, які дає система', () => {
    expect(JSON.stringify(props(45)).length).toBeLessThan(1000);
  });
});
