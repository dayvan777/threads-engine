/**
 * Малюнок як дані: той самий опис малює react-native-svg на екрані, полотно в браузері
 * для картинки «поділитись» і скрипт, який готує іконку та наліпки.
 */
export type Paint = {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
  dash?: readonly number[];
  /** Кінці штриха. Типово круглі; широкий шов ріжемо рівно, інакше штрихи злипаються. */
  cap?: 'round' | 'butt';
  opacity?: number;
};

export type Words = {
  text: string;
  x: number;
  y: number;
  size: number;
  font: string;
  fill: string;
  anchor?: 'start' | 'middle' | 'end';
  spacing?: number;
  opacity?: number;
};

export type Group = {
  kids: readonly Art[];
  x?: number;
  y?: number;
  rotate?: number;
  scale?: number;
  /** Віддзеркалити зліва направо. */
  flip?: boolean;
  /** Показувати лише всередині цього контуру. */
  clip?: string;
  opacity?: number;
};

export type Art = Paint | Words | Group;

export const isGroup = (a: Art): a is Group => 'kids' in a;
export const isWords = (a: Art): a is Words => 'text' in a;
export const isPaint = (a: Art): a is Paint => 'd' in a;

/** Рух групи одним рядком: його однаково розуміють браузер і react-native-svg. */
export function moveOf({ x = 0, y = 0, rotate, scale = 1, flip }: Group): string | undefined {
  const move = [
    x || y ? `translate(${x} ${y})` : '',
    rotate ? `rotate(${rotate})` : '',
    scale !== 1 || flip ? `scale(${flip ? -scale : scale} ${scale})` : '',
  ];
  return move.filter(Boolean).join(' ') || undefined;
}

export const at = (x: number, y: number, kids: readonly Art[], more: Omit<Group, 'kids' | 'x' | 'y'> = {}): Group => ({
  x,
  y,
  kids,
  ...more,
});

export type Cloth = {
  fill: string;
  /** Темніший бік тканини: видно товщину. */
  edge: string;
  /** Колір нитки. Без нього клапоть без шва. */
  seam?: string;
  inset?: number;
  width?: number;
  dash?: readonly number[];
  thick?: number;
  seamOpacity?: number;
  /** Малюнок на тканині, під швом. */
  print?: readonly Art[];
};

/**
 * Шов уздовж краю будь-якої форми. Нитку кладемо широкою смугою по контуру, а зовнішню частину смуги
 * накриваємо кольором тканини: лишається тонка пунктирна лінія рівно на відстані `inset` від краю.
 */
export const seamGroup = (
  d: string,
  {
    fill,
    seam,
    inset = 5,
    width = 1.6,
    dash = [6, 5],
    seamOpacity = 1,
  }: Pick<Cloth, 'fill' | 'inset' | 'width' | 'dash' | 'seamOpacity'> & { seam: string },
): Group => ({
  clip: d,
  opacity: seamOpacity,
  kids: [
    { d, stroke: seam, width: 2 * (inset + width), dash, cap: 'butt' },
    { d, stroke: fill, width: 2 * inset },
  ],
});

/** Клапоть повсті: бік, обличчя, малюнок, шов. */
export function felt(d: string, cloth: Cloth): Art[] {
  const { fill, edge, seam, thick = 4, print } = cloth;
  return [
    ...(thick ? [at(0, thick, [{ d, fill: edge }])] : []),
    { d, fill },
    ...(print ? [{ clip: d, kids: print }] : []),
    ...(seam ? [seamGroup(d, { ...cloth, seam })] : []),
  ];
}

const PAIRS = /-?\d*\.?\d+/g;

/** Межі контуру з абсолютних команд M, L, C, Q (без H, V і малих літер). */
export function bounds(d: string): { x: number; y: number; width: number; height: number } {
  const nums = (d.match(PAIRS) ?? []).map(Number);
  const xs = nums.filter((_, i) => i % 2 === 0);
  const ys = nums.filter((_, i) => i % 2 === 1);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}
