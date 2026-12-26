import type { TextStyle } from 'react-native';

export const FONT = {
  display: 'DelaGothicOne-Regular',
  text: 'DINish-Medium',
  strong: 'DINish-Bold',
} as const;

const t = (fontFamily: string, fontSize: number, lineHeight: number, letterSpacing = 0): TextStyle => ({
  fontFamily,
  fontSize,
  lineHeight,
  letterSpacing,
});

export const TYPE = {
  title: t(FONT.display, 34, 38, -0.5),
  h1: t(FONT.display, 28, 32, -0.4),
  h2: t(FONT.strong, 22, 28, -0.1),
  /** Рядок над і під великим числом, перше речення статті. */
  lead: t(FONT.strong, 20, 28, -0.1),
  h3: t(FONT.strong, 17, 24, -0.1),
  body: t(FONT.text, 16, 24),
  strong: t(FONT.strong, 16, 24),
  small: t(FONT.text, 14, 20),
  smallStrong: t(FONT.strong, 14, 20),
  meta: t(FONT.text, 12, 16, 0.1),
  metaStrong: t(FONT.strong, 12, 16, 0.1),
  /** Очікування в рядку списку: як цифри на дорожньому знаку. */
  row: t(FONT.strong, 24, 28, -0.2),
  /** Числа в картках-відповідях. Головне число екрана рахує `figure`. */
  num: t(FONT.display, 20, 24, -0.2),
  numL: t(FONT.display, 44, 48, -1),
} satisfies Record<string, TextStyle>;

export type TypeName = keyof typeof TYPE;

/** Наскільки текст може вирости разом із системним розміром шрифту і не зламати екран. */
export const MAX_SCALE: Partial<Record<TypeName, number>> = {
  title: 1.2,
  h1: 1.2,
  h2: 1.25,
  row: 1.25,
  num: 1.25,
  numL: 1.15,
};
