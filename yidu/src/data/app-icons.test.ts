import config from '../../app.json';
import { iconArt, ICON } from '@/art/app-icon';
import { APP_ICONS, iconName, readIcon } from './app-icons';
import { STYLES } from './embroidery';

const { readFileSync } = require('node:fs');
/** Байт 25 заголовка PNG: 2 це колір без прозорості, 6 з прозорістю. */
const clear = (path: string) => readFileSync(path)[25] === 6;
const size = (path: string) => {
  const png = readFileSync(path);
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
};
const plugin = config.expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-quick-actions/icon/plugin');
const built = (plugin?.[1] ?? {}) as Record<string, { image: string }>;
/** Усі імена, які застосунок колись попросить в iOS. */
const names = [...new Set(APP_ICONS.flatMap(({ kind }) => STYLES.map((s) => iconName(kind, s.id))))].filter((name) => name !== null);

test('iOS має картинку для кожної іконки, яку можна вибрати, і жодної зайвої', () => {
  expect(Object.keys(built).sort()).toEqual([...names].sort());
  for (const name of names) {
    const { image } = built[name];
    expect(image).toBe(`./assets/images/icons/${name}.png`);
    expect(size(image)).toEqual([1024, 1024]);
    expect(clear(image)).toBe(false);
  }
});

test('головна іконка без прозорості, темна прозора: тло їй малює iOS', () => {
  const { light, dark, tinted } = config.expo.ios.icon;
  expect([light, tinted].map(clear)).toEqual([false, false]);
  expect(clear(dark)).toBe(true);
  for (const path of [light, dark, tinted]) expect(size(path)).toEqual([1024, 1024]);
});

test('кожен малюнок закриває все поле: iOS сама зрізає кути', () => {
  for (const { kind } of APP_ICONS) expect(iconArt(kind)[0]).toMatchObject({ d: `M0 0H${ICON.width}V${ICON.height}H0Z` });
});

test('три іконки безкоштовні, назви різні', () => {
  expect(APP_ICONS.filter((i) => i.free).map((i) => i.kind)).toEqual(['letter', 'klek', 'cloth']);
  expect(new Set(APP_ICONS.map((i) => i.title)).size).toBe(APP_ICONS.length);
});

test('за іменем з iOS впізнаємо іконку, а незнайоме імʼя вважаємо головною', () => {
  expect(readIcon(null)).toEqual({ kind: 'letter' });
  expect(readIcon('bus')).toEqual({ kind: 'bus' });
  expect(readIcon('cloth_podillia')).toEqual({ kind: 'cloth', style: 'podillia' });
  expect(readIcon('cloth_атлантида')).toEqual({ kind: 'letter' });
  expect(readIcon('стара')).toEqual({ kind: 'letter' });
});
