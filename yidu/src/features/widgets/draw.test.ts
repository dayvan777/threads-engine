import type { Art, Group } from '@/art/shape';
import { isGroup, isPaint, isWords } from '@/art/shape';
import type { Layer, Scene } from '@/widgets/place';
import { draw, rounded, ticks } from './draw';

const scene = (layers: Layer[], more: Partial<Scene> = {}): Scene => ({ sky: '#123456', rows: [[{ layers }]], said: '', url: '', ...more });
/** Усі малюнки одним рядком, разом із тим, куди їх зсунуто. */
const flat = (art: readonly Art[], x = 0, y = 0): { art: Art; x: number; y: number }[] =>
  art.flatMap((a) => (isGroup(a) ? flat(a.kids, x + (a.x ?? 0), y + (a.y ?? 0)) : [{ art: a, x, y }]));
const words = (art: readonly Art[]) => flat(art).flatMap(({ art: a, x, y }) => (isWords(a) ? [{ ...a, x: x + a.x, y: y + a.y }] : []));
const shapes = (art: readonly Art[]) => flat(art).flatMap(({ art: a }) => (isPaint(a) ? [a] : []));
const sign = (o: object): Layer =>
  ({ kind: 'sign', ax: 0, ay: 0, x: 0, y: 0, fill: '#FFFFFF', text: 'a', font: 'YiduFelt', size: 40, align: 0, ...o }) as Layer;

describe('час на малюнку', () => {
  test.each([
    [0, '0:00'],
    [7_000, '0:07'],
    [5 * 60_000 + 7_000, '5:07'],
    [42 * 60_000 + 17_999, '42:17'],
    [3_600_000, '1:00:00'],
    [6_137_000, '1:42:17'],
    [-5_000, '0:00'],
  ])('%d мс це «%s», як пише сама система', (ms, said) => expect(ticks(ms)).toBe(said));
});

describe('шари віджета у SVG', () => {
  test('шар стоїть від свого краю, хоч яке завширшки поле', () => {
    const at = (w: number, o: object) => words(draw(scene([sign(o)]), w, 100))[0];
    expect(at(200, { x: 14 }).x).toBe(14);
    expect(at(200, { ax: 1, x: -14, align: 1 })).toMatchObject({ x: 186, anchor: 'end' });
    expect(at(300, { ax: 1, x: -14, align: 1 }).x).toBe(286);
    expect(at(200, { ax: 0.5, align: 0.5 })).toMatchObject({ x: 100, anchor: 'middle' });
    // Літера-малюнок стоїть просто на своїй висоті, звичайний рядок трохи вище: у нього є місце під літерами.
    expect(at(200, { ay: 1, y: -50 }).y).toBe(90);
    expect(at(200, { ay: 1, y: -50, font: 'DINish-Bold' }).y).toBeCloseTo(89.14, 1);
  });

  test('клаптик без ширини тягнеться до протилежного краю, шов лише обводить', () => {
    const [sky, road] = shapes(
      draw(scene([{ kind: 'patch', ax: 0, ay: 1, x: 10, y: -30, right: 20, bottom: 0, fill: '#000001' }]), 200, 100),
    );
    expect(sky).toMatchObject({ d: rounded(0, 0, 200, 100), fill: '#123456' });
    expect(road.d).toBe('M10 70H180V100H10Z');
    const [, seam] = shapes(
      draw(scene([{ kind: 'patch', ax: 0, ay: 0, x: 0, y: 0, w: 50, h: 40, fill: '#000002', seam: true }]), 200, 100),
    );
    expect(seam).toMatchObject({ stroke: '#000002', dash: [4, 3.4] });
    expect(seam.fill).toBeUndefined();
  });

  test('час і смуга йдуть разом із годинником, смуга не вилазить за дорогу', () => {
    const [clock, bar]: Layer[] = [
      { kind: 'clock', ax: 0, ay: 0, x: 10, y: 0, fill: '#FFFFFF', from: 1000, font: 'YiduStitch-Front', size: 34, w: 100, align: 1 },
      { kind: 'bar', ax: 0, ay: 0, x: 0, y: 0, fill: '#FFFFFF', from: 1000, to: 11_000, right: 100, h: 4 },
    ];
    const shot = (now: number) => draw(scene([clock, bar]), 200, 100, { now });
    expect(words(shot(66_000))[0]).toMatchObject({ text: '1:05', x: 110, anchor: 'end' });
    const length = (now: number) => Number(/^M0 0H(-?[\d.]+)/.exec(shapes(shot(now))[1].d)?.[1]);
    expect([0, 1000, 6000, 11_000, 99_000].map(length)).toEqual([0, 0, 50, 100, 100]);
    // Пара над чаєм це остання цифра того самого часу.
    expect(words(draw(scene([{ ...clock, last: true } as Layer]), 200, 100, { now: 66_000 }))[0].text).toBe('5');
  });

  test('без власних кольорів малює тим, яким світить система', () => {
    expect(words(draw(scene([sign({ fill: 'primary' })]), 100, 100, { tint: '#ABCDEF' }))[0].fill).toBe('#ABCDEF');
    expect(shapes(draw(scene([sign({})], { sky: '' }), 100, 100))).toHaveLength(0);
  });

  test('клаптики родини ділять поле порівну і мають товщину', () => {
    const quilt = scene([], {
      pad: 9,
      gap: 7,
      rows: [[0, 1].map(() => ({ radius: 17, edge: '#000003', layers: [sign({ ay: 1, y: -40 })] }))],
    });
    const [left, right] = words(draw(quilt, 339, 158));
    expect(left.x).toBe(9);
    // (339 − 9 × 2 − 7) / 2 = 157
    expect(right.x).toBe(9 + 157 + 7);
    // Знизу три точки забирає бік клаптика.
    expect(left.y).toBe(158 - 9 - 3);
    expect(shapes(draw(quilt, 339, 158)).filter((s) => s.fill === '#000003')).toHaveLength(2);
    const [field] = draw(quilt, 339, 158, { radius: 25 }) as Group[];
    expect(field.clip).toBe(rounded(0, 0, 339, 158, 25));
  });

  test('заокруглення ніколи не більше за половину меншої сторони', () => {
    expect(rounded(0, 0, 20, 10, 99)).toBe(rounded(0, 0, 20, 10, 5));
    expect(rounded(0, 0, 20, 10)).toBe('M0 0H20V10H0Z');
  });
});
