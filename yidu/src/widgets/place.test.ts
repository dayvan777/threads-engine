import { styleOf } from '@/data/embroidery';
import { queueActivity, type Face } from '@/domain/widget';
import { FAMILY, NOBODY } from '@/domain/widget-empty';
import metrics from '@/theme/metrics.json';
import { type DaysEnv, type DaysProps, type Layer, painter, type Scene, type Sign } from './place';
import { clothOf, SKINS } from './skins';
import { TABLES } from './tables';

const { days, queue } = painter(TABLES);

const face = (state: Face['state'], name: string, left: number, more: Partial<Face> = {}): Face => ({
  state,
  name,
  left,
  number: String(left),
  used: 90 - left,
  headline: 'Можна лишатись ще',
  unit: 'днів',
  line: 'днів, до 28 листопада',
  lock: 'до 28 листопада',
  brief: 'до 28 лист',
  short: `${left} днів`,
  next: null,
  ...more,
});
const olena = face('go', 'Олена', 75);
const andrii = face('warn', 'Андрій', 11);
const maria = face('stop', 'Марія', 0, { number: '2', line: 'дні, час виїжджати', brief: 'понад ліміт' });
const props = (people: Face[], more: Partial<DaysProps> = {}): DaysProps => ({
  people,
  active: 0,
  plus: true,
  cloth: clothOf(styleOf('naddnipro')),
  k: 1,
  lock: 72,
  ...more,
});
const env = (more: Partial<DaysEnv> = {}): DaysEnv => ({ family: 'systemSmall', dark: false, plain: false, look: 'road', ...more });

const layers = (scene: Scene) => scene.rows.flat().flatMap((cell) => cell.layers);
const signs = (scene: Scene) => layers(scene).filter((l): l is Sign => l.kind === 'sign');
const words = (scene: Scene) =>
  signs(scene)
    .filter((l) => l.font.startsWith('DINish'))
    .map((l) => l.text);
/** Число малюють кілька ниток, усі однакові. Вузька одиниця це «l». */
const numbers = (scene: Scene) => [
  ...new Set(
    signs(scene)
      .filter((l) => l.font === 'YiduStitch-Cloth')
      .map((l) => l.text.replace(/l/g, '1')),
  ),
];
const felt = (scene: Scene) =>
  signs(scene)
    .filter((l) => l.font === 'YiduFelt')
    .map((l) => l.text)
    .join('');
const picture = (name: string) => TABLES.glyphs.pictures[name][1].map(([ch]) => ch);
const shows = (scene: Scene, name: string) => picture(name).every((ch) => felt(scene).includes(ch));

const widthOf = ({ text, font, size }: Sign) => {
  if (font.startsWith('YiduStitch')) return ([...text].reduce((sum, ch) => sum + (ch === 'l' ? 15 : ch === ':' ? 6 : 19), -2) * size) / 17;
  const table = metrics[font as 'DINish-Bold'] as Record<string, number>;
  return [...text].reduce((sum, ch) => sum + table[ch], 0) * size;
};
/** Де літери рядка на полі w×h. */
const box = (l: Sign, w: number, h: number) => {
  const width = widthOf(l);
  const pad = l.font.startsWith('YiduStitch') ? (l.align * 2 * l.size) / 17 : 0;
  const x = l.ax * w + l.x - pad - l.align * width;
  const y = l.ay * h + l.y;
  // У текстовому шрифті над великими літерами чверть розміру порожня, під рядком майже третина.
  return l.font.startsWith('DINish')
    ? { x, y: y + l.size * 0.26, right: x + width, bottom: y + l.size }
    : { x, y, right: x + width, bottom: y + l.size };
};
const readable = (scene: Scene) => signs(scene).filter((l) => l.font.startsWith('DINish') || l.font === 'YiduStitch-Front');
const looks = ['road', 'cloth', 'night'] as const;
const everyone = [olena, andrii, maria, ...NOBODY.people, { ...olena, name: '' }, { ...andrii, name: 'Володимир-Богдан', number: '111' }];

describe('чиї дні', () => {
  const people = [olena, andrii];
  test('без вибору це той, кого вибрано в застосунку', () => {
    expect(numbers(days(props(people, { active: 1 }), env()))).toEqual(['11']);
    expect(numbers(days(props(people, { active: 1 }), env({ who: 'Auto' })))).toEqual(['11']);
  });
  test("людину можна вибрати на ім'я, а зниклу замінює вибрана в застосунку", () => {
    expect(numbers(days(props(people), env({ who: 'Андрій' })))).toEqual(['11']);
    expect(numbers(days(props(people), env({ who: 'Петро' })))).toEqual(['75']);
  });
  test('уся родина разом: клаптик на кожного у кольорі його відповіді', () => {
    const scene = days(props([olena, andrii, maria]), env({ family: 'systemMedium', who: FAMILY }));
    expect(scene.rows.flat()).toHaveLength(3);
    expect(words(scene)).toEqual(['Олена', 'до 28 лист', 'Андрій', 'до 28 лист', 'Марія', 'понад ліміт']);
    expect(scene.rows[0].map((cell) => cell.layers[0].fill)).toEqual([SKINS.light.go.sky, SKINS.light.warn.sky, SKINS.light.stop.sky]);
  });
  test('коли всі не вміщаються, першими ті, в кого днів найменше', () => {
    const crowd = [olena, face('go', 'Тато', 88), andrii, face('go', 'Мама', 80), maria];
    const small = days(props(crowd), env({ who: FAMILY }));
    expect(words(small)).toEqual(['Марія', 'Андрій', 'Олена', 'і ще 2']);
    // Порівну нуль: понад ліміт терміновіше, ніж останній день.
    const last = [face('warn', 'Андрій', 0), maria, olena, olena, olena];
    expect(words(days(props(last), env({ who: FAMILY }))).slice(0, 2)).toEqual(['Марія', 'Андрій']);
    expect(words(days(props(crowd), env({ family: 'systemMedium', who: FAMILY }))).slice(0, 5)).toEqual([
      'Олена',
      'Тато',
      'Андрій',
      'Мама',
      'Марія',
    ]);
  });
  test('родина з однієї людини це просто її дні', () => {
    expect(days(props([olena]), env({ who: FAMILY }))).toEqual(days(props([olena]), env()));
  });
});

describe('вигляди', () => {
  test('без «Плюса» малюється звичайний, а дотик веде до виглядів', () => {
    for (const look of ['cloth', 'night'] as const) {
      const locked = days(props([olena], { plus: false }), env({ look }));
      expect(locked).toEqual({ ...days(props([olena]), env()), url: 'yidu:///widgets' });
      expect(days(props([olena]), env({ look })).url).toBe('yidu:///');
    }
  });
  test('небо це відповідь: інший стан, інший колір, удень, увечері і вночі', () => {
    for (const e of [env(), env({ dark: true }), env({ look: 'night' })]) {
      const skies = [olena, andrii, maria, NOBODY.people[0]].map((f) => days(props([f]), e).sky);
      expect(new Set(skies).size).toBe(4);
    }
  });
  test('сонце сідає, коли днів меншає', () => {
    const top = (left: number) => signs(days(props([face('go', '', left)]), env())).find((l) => l.text === picture('sun')[0])!.y;
    const way = [90, 60, 30, 14, 7, 1, 0].map(top);
    expect(way).toEqual([...way].sort((a, b) => a - b));
    expect(way[6] - way[0]).toBeGreaterThan(50);
  });
  test('Клек радіє, хвилюється, а вночі спить', () => {
    expect(shows(days(props([olena]), env()), 'happy')).toBe(true);
    expect(shows(days(props([maria]), env()), 'worry')).toBe(true);
    expect(shows(days(props([maria]), env({ look: 'night' })), 'sleep')).toBe(true);
    expect(shows(days(props([{ ...NOBODY.people[0], headline: 'Давно не оновлювалось' }]), env()), 'sleep')).toBe(true);
  });
  test('вишивка бере полотно й нитки з вибраного стилю', () => {
    const own = clothOf(styleOf('polissia'));
    const scene = days(props([olena], { cloth: own }), env({ look: 'cloth' }));
    expect(scene.sky).toBe(own.light);
    expect(layers(scene).map((l) => l.fill)).toEqual(expect.arrayContaining([own.main]));
    expect(days(props([olena], { cloth: own }), env({ look: 'cloth', dark: true })).sky).toBe(own.dark);
  });
  test('середній показує наступну поїздку, а без неї скільки днів використано', () => {
    const wide = env({ family: 'systemMedium' });
    expect(words(days(props([{ ...olena, next: { title: 'Австрія', line: 'через 9 днів' } }]), wide))).toEqual(
      expect.arrayContaining(['Австрія', 'через 9 днів']),
    );
    const scene = days(props([olena]), wide);
    expect(words(scene)).toContain('Використано 15 з 90');
    expect(felt(scene)).toContain('33333' + '0'.repeat(25));
  });
});

describe('кольори дає система', () => {
  test('без тла лишаються число, слова і смужка: жодного власного кольору й жодного краєвиду', () => {
    for (const family of ['systemSmall', 'systemMedium', 'accessoryCircular', 'accessoryRectangular'] as const)
      for (const who of [undefined, FAMILY])
        for (const f of everyone) {
          const scene = days(props([f, olena]), env({ family, plain: true, who }));
          expect(scene.sky).toBe('');
          expect(new Set(layers(scene).map((l) => l.fill))).toEqual(new Set(['primary']));
          expect(shows(scene, 'land')).toBe(false);
        }
  });
  test('на круглому вишито стільки кільця, скільки лишилось днів', () => {
    const ring = [...TABLES.glyphs.ring];
    const lit = (left: number) => felt(days(props([face('go', '', left)]), env({ family: 'accessoryCircular', plain: true })));
    expect(lit(45)).toBe(ring[29] + ring[14]);
    expect(lit(0)).toBe(ring[29]);
  });
  test('рядок над годинником це один текст', () => {
    const inline = env({ family: 'accessoryInline', plain: true });
    expect(days(props([{ ...olena, name: '' }]), inline).said).toBe('75 днів');
    expect(days(props([olena, andrii]), inline).said).toBe('Олена: 75 днів');
    expect(days(props([olena, andrii]), { ...inline, who: FAMILY }).said).toBe('Олена 75, Андрій 11');
  });
});

describe('усе вміщається', () => {
  // Відносно малого віджета 170 точок: від найвужчого середнього (292 на 141) до найширшого.
  const sizes = [
    ['systemSmall', 170],
    ['systemMedium', 352],
    ['systemMedium', 369],
  ] as const;
  const cases = sizes.flatMap(([family, w]) => looks.flatMap((look) => [false, true].map((plain) => ({ family, w, look, plain }))));
  test.each(cases)('$family $w, $look, без кольорів: $plain', ({ family, w, look, plain }) => {
    for (const f of everyone)
      for (const next of [null, { title: 'Боснія і Герцеговина', line: 'післязавтра' }]) {
        const scene = days(props([{ ...f, next }]), env({ family, look, plain }));
        const boxes = [...new Map(readable(scene).map((l) => [`${l.text}${l.x}${l.y}`, { text: l.text, ...box(l, w, 170) }])).values()];
        for (const b of boxes) {
          expect(b.x).toBeGreaterThanOrEqual(8);
          expect(b.right).toBeLessThanOrEqual(w - 8);
          expect(b.y).toBeGreaterThanOrEqual(8);
          expect(b.bottom).toBeLessThanOrEqual(170 - 5);
        }
        boxes.forEach((a, i) =>
          boxes.slice(i + 1).forEach((b) => {
            const apart = a.right <= b.x || b.right <= a.x || a.bottom <= b.y + 0.5 || b.bottom <= a.y + 0.5;
            expect(apart ? '' : `${a.text} і ${b.text}`).toBe('');
          }),
        );
      }
  });
  test('число не заходить на сонце, скільки б днів не лишалось', () => {
    for (let left = 0; left <= 90; left += 1)
      for (const [family, w] of sizes)
        for (const name of ['', 'Олена']) {
          const scene = days(props([face('go', name, left)]), env({ family }));
          const sun = signs(scene).find((l) => l.text === picture('sun')[0])!;
          const number = signs(scene).find((l) => l.font === 'YiduStitch-Front')!;
          expect(box(number, w, 170).right).toBeLessThan(sun.ax * w + sun.x);
        }
  });
  test('у клаптиках родини теж, і довгі імена не дрібніші за 11', () => {
    const long = [
      olena,
      { ...andrii, name: 'Володимир-Богдан' },
      maria,
      { ...olena, name: 'Олександра' },
      face('go', 'Тато', 90),
      face('go', 'Іванка', 9),
    ];
    for (const [family, w] of sizes)
      for (let count = 2; count <= 6; count += 1) {
        const scene = days(props(long.slice(0, count)), env({ family, who: FAMILY }));
        const height = (170 - 18 - 7 * (scene.rows.length - 1)) / scene.rows.length - 3;
        for (const row of scene.rows) {
          const width = (w - 18 - 7 * (row.length - 1)) / row.length;
          for (const cell of row)
            for (const l of cell.layers) {
              if (l.kind !== 'sign' || l.font === 'YiduFelt') continue;
              const b = box(l, width, height);
              expect(b.x).toBeGreaterThanOrEqual(5);
              expect(b.right).toBeLessThanOrEqual(width - 5);
              expect(b.bottom).toBeLessThanOrEqual(height - 4);
              if (l.font.startsWith('DINish')) expect(l.size).toBeGreaterThanOrEqual(10.99);
            }
        }
      }
  });
  test('на заблокованому екрані теж', () => {
    // Найвужчий прямокутний 153 на 68 при круглому 68.
    for (const [w, h, lock] of [
      [153, 68, 68],
      [160, 72, 72],
      [172, 76, 76],
    ])
      for (const f of everyone)
        for (const who of [undefined, FAMILY])
          for (const l of readable(
            days(props([f, olena, andrii, maria], { lock }), env({ family: 'accessoryRectangular', plain: true, who })),
          )) {
            const b = box(l, w, h);
            expect(b.x).toBeGreaterThanOrEqual(0);
            expect(b.right).toBeLessThanOrEqual(w + 0.5);
            expect(b.bottom).toBeLessThanOrEqual(h + 1);
          }
  });
  test('на меншому iPhone усе менше разом', () => {
    const scene = (k: number) => days(props([olena], { k }), env({ family: 'systemMedium' }));
    const [half, whole] = [scene(0.5), scene(1)].map(layers);
    half.forEach((l, i) =>
      expect({ x: l.x, y: l.y, size: 'size' in l ? l.size : 0 }).toEqual({
        x: whole[i].x / 2,
        y: whole[i].y / 2,
        size: 'size' in whole[i] ? (whole[i] as Sign).size / 2 : 0,
      }),
    );
  });
  test('кожна літера є в шрифті, яким її написано', () => {
    const drawn = new Set([
      ...Object.keys(TABLES.glyphs.pictures).flatMap(picture),
      ...Object.values(TABLES.glyphs.patterns).map(([ch]) => ch),
      ...TABLES.glyphs.ring,
      ...'0123abcd',
    ]);
    for (const f of everyone)
      for (const look of looks)
        for (const family of ['systemSmall', 'systemMedium'] as const)
          for (const l of signs(days(props([f, olena]), env({ look, family })))) {
            const known =
              l.font === 'YiduFelt'
                ? (ch: string) => drawn.has(ch)
                : l.font.startsWith('YiduStitch')
                  ? (ch: string) => /[0-9l:−]/.test(ch)
                  : (ch: string) => ch in metrics[l.font as 'DINish-Bold'];
            expect([...l.text].filter((ch) => !known(ch))).toEqual([]);
          }
  });
});

describe('таймер черги', () => {
  const startedAt = new Date(2027, 1, 10, 14, 5).getTime();
  const session = { crossingId: 'shehyni-medyka', mode: 'bus' as const, direction: 'out' as const, startedAt };
  const at = (minutes: number, expected?: number, more: object = {}) =>
    queueActivity({ ...session, expected, ...more }, startedAt + minutes * 60_000).props;
  const scenes = (minutes: number, expected?: number, stale = false, more: object = {}) =>
    queue(at(minutes, expected, more), { dark: false, stale });
  const glasses = (scene: Scene) => felt(scene).split(picture('tea')[0]).length - 1;

  test('рівень черги це колір неба і склянки чаю, і він міняється без застосунку', () => {
    expect([10, 100, 200].map((m) => scenes(m).banner.sky)).toEqual([SKINS.light.go.sky, SKINS.light.warn.sky, SKINS.light.stop.sky]);
    expect([10, 100, 200].map((m) => glasses(scenes(m).banner))).toEqual([1, 2, 3]);
    const stale = scenes(10, undefined, true).banner;
    expect(stale.sky).toBe(SKINS.light.warn.sky);
    expect(glasses(stale)).toBe(2);
  });
  test('час іде від початку черги, вишитими цифрами в кожному шарі ниток', () => {
    for (const part of ['banner', 'watch', 'bottom'] as const) {
      const clocks = layers(scenes(10)[part]).filter((l) => l.kind === 'clock' && l.font.startsWith('YiduStitch'));
      expect(clocks.map((l) => (l.kind === 'clock' ? [l.font, l.from] : []))).toEqual(
        ['Cloth', 'Cloth', 'Back', 'Front'].map((s) => [`YiduStitch-${s}`, startedAt]),
      );
      // Місця вистачає на «9:59:59».
      for (const l of clocks)
        expect(l.kind === 'clock' && l.w).toBeGreaterThanOrEqual(((5 * 19 + 2 * 6 - 2) * (l as { size: number }).size) / 17);
    }
  });
  test('стібки дороги пришиваються, лише коли відомо, коли підійде черга', () => {
    const bar = (l: Layer) => l.kind === 'bar';
    for (const part of ['banner', 'bottom'] as const) {
      expect(layers(scenes(10, 45)[part]).find(bar)).toMatchObject({ from: startedAt, to: startedAt + 45 * 60_000 });
      expect(layers(scenes(10)[part]).some(bar)).toBe(false);
    }
    expect(words(scenes(10, 45).banner)).toEqual(['Шегині – Медика', 'з 14:05', 'орієнтовно о 14:50']);
    expect(words(scenes(10, 45).trailing)).toEqual(['Орієнтовно', 'о 14:50']);
  });
  test('їде той, хто стоїть у черзі: автобус, авто або Клек пішки', () => {
    for (const mode of ['bus', 'car', 'foot'] as const) {
      const all = scenes(10, undefined, false, { mode });
      for (const part of ['banner', 'bottom', 'lead'] as const) expect(shows(all[part], mode)).toBe(true);
    }
  });
  test('на найвужчому iPhone час не торкається чаю, а слова шлагбаума', () => {
    const w = 343;
    for (const [minutes, expected] of [
      [200, undefined],
      [200, 45],
      [10, 240],
    ] as const) {
      const { banner } = scenes(minutes, expected);
      const all = layers(banner);
      const clock = all.find((l) => l.kind === 'clock' && l.font === 'YiduStitch-Front') as Extract<Layer, { kind: 'clock' }>;
      const glass = all.find((l) => l.kind === 'sign' && l.text === picture('tea')[0])!;
      expect(clock.x + clock.w - (2 * clock.size) / 17).toBeLessThanOrEqual(w + glass.x);
      const gate = all.find((l) => l.kind === 'sign' && l.text === picture('gate')[0])!;
      const until = signs(banner).filter((l) => l.font.startsWith('DINish') && l.ay === 1);
      for (const l of until) expect(box(l, w, 156).right).toBeLessThan(w + gate.x);
    }
  });
  test('острів не вищий за 160 точок, банер теж', () => {
    const all = scenes(10, 45);
    expect(all.banner.h).toBeLessThanOrEqual(160);
    // Поля острова зверху і знизу та проміжок між рядами беруть ще близько тридцяти.
    expect(all.leading.h! + all.bottom.h!).toBeLessThanOrEqual(130);
  });
  test('VoiceOver чує пункт, початок і прогноз', () => {
    expect(scenes(10, 45).banner.said).toBe('У черзі Шегині – Медика з 14:05, орієнтовно о 14:50');
  });
});
