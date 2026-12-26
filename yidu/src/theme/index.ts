import { createContext, useContext } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { light, type Theme } from './tokens';

export * from './tokens';
export * from './type';

export const ThemeContext = createContext<Theme>(light);
export const useTheme = () => useContext(ThemeContext);

export type Layout = {
  width: number;
  height: number;
  /** Телефон. */
  compact: boolean;
  /** Планшет і комп'ютер: дві колонки. Низькому екрану (телефон боком) вони не личать. */
  wide: boolean;
  /** Планшет вертикально: відповідь на всю ширину згори, решта у дві колонки. */
  poster: boolean;
  /** Телефон боком: місця по висоті мало, тож відповідь і стрічка стоять поруч. */
  low: boolean;
  /** Вкладки збоку, а не внизу. */
  side: boolean;
  /** Поля екрана разом із вирізом камери збоку. */
  gutter: number;
  /** Скільки місця лишається між полями. */
  content: number;
};

/** Ширина бокової панелі на великих екранах вебу. */
export const SIDEBAR = 224;
export const SIDEBAR_FROM = 900;

export function useLayout(): Layout {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const notch = Math.max(insets.left, insets.right);
  const side = process.env.EXPO_OS === 'web' && width >= SIDEBAR_FROM;
  const inner = width - (side ? SIDEBAR : 0) - notch * 2;
  const compact = inner < 700;
  const margin = compact ? 16 : 24;
  return {
    width: inner,
    height,
    compact,
    wide: inner >= 820 && height >= 560,
    poster: !compact && height > inner,
    low: inner > height && height < 560,
    side,
    gutter: margin + notch,
    content: inner - margin * 2,
  };
}
