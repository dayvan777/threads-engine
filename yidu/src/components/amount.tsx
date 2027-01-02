import type { TextStyle } from 'react-native';
import { FONT, TYPE } from '@/theme';
import { UNIT } from '@/theme/figure';
import { T } from './text';

type Props = {
  children: string;
  /** row: у рядку списку; num: у таблиці чисел; numL: головне на картці. */
  v?: 'row' | 'num' | 'numL';
  /** Свій розмір цифр для найбільшої картки, його рахує `amountSize`. */
  size?: number;
  color?: string;
  /** Цифри однакової ширини: коли число міняється на очах. */
  steady?: boolean;
};

/** «1 год 25 хв»: цифри великі, одиниці тихіші. Без цифр увесь текст великий. */
export function Amount({ children, v = 'num', size, color, steady }: Props) {
  const own = TYPE[v].fontSize as number;
  const big: TextStyle | undefined = size
    ? { fontSize: size, lineHeight: Math.round(size * 1.02), letterSpacing: -size * 0.02 }
    : undefined;
  const unit: TextStyle = {
    fontFamily: FONT.strong,
    fontSize: Math.round(size ? size * UNIT : own * (own > 28 ? 0.55 : v === 'row' ? 0.62 : 0.75)),
    letterSpacing: 0,
  };
  const digits: TextStyle | undefined = steady ? { fontVariant: ['tabular-nums'] } : undefined;
  // Картка вже рахує розмір під свою ширину, системне збільшення тексту її б розірвало.
  const fixed = size ? { maxFontSizeMultiplier: 1 } : null;
  const parts = children.split(/(\s?\d[\d:.,–]*)/).filter(Boolean);
  const plain = parts.length < 2;
  return (
    <T v={v} color={color} style={[big, digits]} {...fixed}>
      {plain
        ? children
        : parts.map((part, i) => (
            <T key={i} v={v} color={color} style={/\d/.test(part) ? [big, digits] : unit} {...fixed}>
              {/* Одиниця у Dela впритул до правого краю, тож без другого пробілу слово на неї налазить. */}
              {parts[i - 1]?.endsWith('1') && !steady ? `\u00A0${part}` : part}
            </T>
          ))}
    </T>
  );
}
