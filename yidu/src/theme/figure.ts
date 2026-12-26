import type { TextStyle } from 'react-native';
import { FONT } from './type';

// Виміри Dela Gothic One у частках розміру шрифту.
const ADVANCE: Record<string, number> = { 0: 0.917, 1: 0.588, 2: 0.835, 3: 0.881, 4: 0.924, 5: 0.884, 6: 0.856, 7: 0.777, 8: 0.876, 9: 0.856, ':': 0.272 };
const WIDEST = 0.924;
/** Вільне місце з боків цифри. */
const SIDE = 0.04;
/** Висота цифр разом із напливами. */
const INK = 0.75;
const TRACK = -0.03;
/** Вищий за цифри, щоб iOS не обрізала їх зверху. */
const LINE = 0.92;

const total = (widths: number[]) => widths.reduce((a, b) => a + b, 0) + TRACK * (widths.length - 1) - SIDE * 2;

/** Видима ширина числа при заданому розмірі шрифту. */
export const figureWidth = (text: string, size: number) => size * total([...text].map((ch) => ADVANCE[ch] ?? WIDEST));

type Room = { width: number; height: number };

/**
 * Головне число на всю ширину. Розмір залежить лише від кількості цифр, а не від самих цифр,
 * тому під час прокрутки дат воно не стрибає.
 */
export function figure(text: string, { width, height }: Room): { size: number; box: number; text: TextStyle } {
  const each = (count: number) => Array.from({ length: count }, () => WIDEST);
  const byHeight = height / INK;
  const pair = Math.min(width / total(each(2)), byHeight);
  const clock = text.includes(':');
  const own = clock ? [...text].map((ch) => (ch === ':' ? ADVANCE[ch] : WIDEST)) : each(Math.max(2, text.length));
  const size = Math.min(width / total(own), byHeight);
  const lineHeight = Math.round(size * LINE);
  return {
    size,
    box: Math.round((clock ? size : pair) * INK),
    text: {
      fontFamily: FONT.display,
      fontSize: size,
      lineHeight,
      letterSpacing: size * TRACK,
      marginHorizontal: -size * SIDE,
      marginVertical: -(lineHeight - size * INK) / 2,
    },
  };
}

/** Одиниці поруч із великим числом: у скільки разів вони дрібніші. */
export const UNIT = 0.3;
/** Середня ширина літери: у слові на весь розмір і в тихій одиниці. */
const LETTER = 0.76;
const UNIT_LETTER = 0.5;
const SPACE = 0.2;

/** Ширина «1 год 25 хв», де цифри великі, а одиниці тихі. Без цифр увесь текст великий. */
export function amountWidth(text: string, size: number): number {
  if (!/\d/.test(text)) return size * [...text].reduce((w, ch) => w + (/\s/.test(ch) ? SPACE : LETTER), 0);
  const wide = [...text].map((ch, i) => {
    if (/\d/.test(ch)) return WIDEST;
    if (/\s/.test(ch)) return /\d/.test(text[i + 1] ?? '') ? SPACE : SPACE * UNIT;
    return UNIT_LETTER * UNIT;
  });
  return size * wide.reduce((a, b) => a + b, 0);
}

/** Найбільший розмір, за якого очікування вміщається в картку. Залежить від кількості цифр, а не від самих цифр. */
export const amountSize = (text: string, width: number, max = 96): number => Math.min(max, Math.floor(width / amountWidth(text, 1)));
