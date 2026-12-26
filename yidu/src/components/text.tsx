import type { ReactNode } from 'react';
import { Text, type TextProps } from 'react-native';
import { glue } from '@/lib/uk';
import { MAX_SCALE, TYPE, type TypeName, useTheme } from '@/theme';

const WEB = process.env.EXPO_OS === 'web';

type Props = TextProps & { v?: TypeName; color?: string; center?: boolean };

const tidy = (node: ReactNode): ReactNode => (typeof node === 'string' ? glue(node) : Array.isArray(node) ? node.map(tidy) : node);

/** Весь текст застосунку. Великі стилі самі стають заголовками, якщо не вказати іншу роль. */
export function T({ v = 'body', color, center, style, children, ...rest }: Props) {
  const theme = useTheme();
  const heading = !rest.accessibilityRole && (v === 'title' || v === 'h1' || v === 'h2');
  return (
    <Text
      accessibilityRole={heading ? 'header' : undefined}
      {...(WEB && heading ? { 'aria-level': v === 'title' ? 1 : 2 } : null)}
      maxFontSizeMultiplier={MAX_SCALE[v] ?? 1.4}
      {...rest}
      style={[TYPE[v], { color: color ?? theme.ink }, center && { textAlign: 'center' }, style]}
    >
      {tidy(children)}
    </Text>
  );
}
