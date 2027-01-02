// Відносні шляхи навмисно: Xcode збирає віджет окремо і псевдонім @/ там не працює.
import type { Style } from '../data/embroidery';
import { flatten } from '../theme/flatten';
import { dark, light, type SceneColors, type Theme, type Verdict } from '../theme/tokens';

/**
 * Кольори віджета за ролями. Малюнки називають роль («ближній пагорб»), а не колір, тому та сама літера шрифту
 * світить удень, увечері й уночі. Ключем може бути й сам колір нитки: тоді ця шкірка його підміняє.
 */
export type Skin = SceneColors & {
  sky: string;
  ink: string;
  sub: string;
  chip: string;
  chipEdge: string;
  star: string;
  [thread: `#${string}`]: string;
};
export type Mood = Verdict | 'neutral';
export type Skins = Record<Mood, Skin>;

const MOODS: Verdict[] = ['go', 'warn', 'stop'];

const day = (theme: Theme, mood: Verdict): Skin => {
  const { bg, ink, sub, chip, chipEdge } = theme.field[mood];
  return { ...theme.scene[mood], sky: bg, ink, sub: flatten(sub, bg), chip, chipEdge, star: bg };
};
const three = (skin: (mood: Verdict) => Skin) => Object.fromEntries(MOODS.map((mood) => [mood, skin(mood)])) as Record<Verdict, Skin>;

/** Числа ще немає: туман над полем. */
const mistLight: Skin = {
  ...day(light, 'go'),
  sky: '#DCE6F4',
  ink: '#161F30',
  sub: '#4B5872',
  chip: '#FFFFFF',
  chipEdge: '#C3D0E4',
  star: '#DCE6F4',
  thread: '#2567DE',
  threadBack: '#8FB0E6',
  under: '#C3D0E4',
  sun: '#FFE7A6',
  sunEdge: '#E3C46A',
  far: '#C6D6EE',
  farEdge: '#B1C4E1',
  farSeam: '#F1F6FF',
  mid: '#B4D2C2',
  midEdge: '#94B7A5',
  midSeam: '#EAF7F0',
  near: '#EFDCA2',
  nearEdge: '#D3BB74',
  nearSeam: '#A98C3E',
  tree: '#8FB3A1',
  treeEdge: '#7A9E8C',
  road: '#33415E',
  roadEdge: '#232E45',
};
const mistDark: Skin = {
  ...day(dark, 'go'),
  sky: '#141C2C',
  ink: '#EEF3FB',
  sub: '#A9B6CE',
  chip: '#232D40',
  chipEdge: '#0B101A',
  star: '#141C2C',
  thread: '#8DB4FF',
  threadBack: '#4E70BE',
  under: '#0B101A',
  sun: '#B9B29A',
  sunEdge: '#7D775F',
  far: '#202C44',
  farEdge: '#182235',
  farSeam: '#465878',
  mid: '#1F3830',
  midEdge: '#152720',
  midSeam: '#476C5D',
  near: '#40371E',
  nearEdge: '#2B2412',
  nearSeam: '#7E7040',
  tree: '#182E26',
  treeEdge: '#10211B',
  road: '#090E19',
  roadEdge: '#04070D',
};

/** Ніч завжди ніч, і вдень теж: місяць-ґудзик, зорі хрестиком, відповідь видно з кольору неба. */
const NIGHT: Record<Verdict, Partial<Skin>> = {
  go: { sky: '#0D1733', star: '#FFE7A3', thread: '#FFE7A3', threadBack: '#C79F45', under: '#060A18' },
  warn: { sky: '#2A1230', star: '#FFC98A', under: '#180A1C' },
  stop: { sky: '#33090F', star: '#FFB9AB', under: '#1D0408' },
};
const night = (mood: Verdict): Skin => ({ ...day(dark, mood), sun: '#F6EBC8', sunEdge: '#B9A877', road: '#070B14', ...NIGHT[mood] });

export const SKINS: Record<'light' | 'dark' | 'night', Skins> = {
  light: { ...three((mood) => day(light, mood)), neutral: mistLight },
  dark: { ...three((mood) => day(dark, mood)), neutral: mistDark },
  night: { ...three(night), neutral: { ...mistDark, sun: '#F6EBC8', sunEdge: '#B9A877', star: '#8C97AE' } },
};

/** Тло між клаптиками родини. */
export const PAPER = { light: light.paper, dark: dark.paper, night: '#060A14' } as const;

/** Нитки, якими вишито число на полотні: колір відповіді і той самий колір, але вицвілий. */
export const ON_CLOTH: Record<Mood, { thread: string; threadBack: string }> = {
  go: { thread: light.text.go, threadBack: '#8FB0E6' },
  warn: { thread: light.text.warn, threadBack: '#D9B36B' },
  stop: { thread: light.text.stop, threadBack: '#EE9C8E' },
  neutral: { thread: '#53617A', threadBack: '#B4BFD2' },
};
export const CLOTH_INK = '#2B2320';

/** «Вишивка мого стилю»: полотно, нитки і візерунок, які людина вибрала для рушника. */
export type Cloth = Pick<Style, 'stitching'> & { light: string; dark: string; main: string; second: string; motif: string };
export const clothOf = ({ cloth, main, second, tall, stitching }: Style): Cloth => ({
  light: cloth,
  // Увечері те саме полотно, але без різкого світла.
  dark: flatten('rgba(14,20,32,0.16)', cloth),
  main: main[0],
  second: second[0],
  motif: tall[0],
  stitching,
});

/** Dynamic Island завжди чорний: темні нитки на ньому світлішають, інакше колеса автобуса зникнуть. */
export const ISLAND: Record<Verdict, Skin> = three((mood) => ({
  ...day(dark, mood),
  sky: '#000000',
  ink: '#FFFFFF',
  sub: '#A9B6CE',
  thread: dark.text[mood],
  road: '#1B2436',
  roadEdge: '#1B2436',
  '#1C2536': '#6E7F9F',
  '#0A0F19': '#4A5874',
}));
