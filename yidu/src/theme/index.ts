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

/** Ширина бокової панелі на великих екранах: iPad боком, комп'ютер. */
export const SIDEBAR = 224;
export const SIDEBAR_FROM = 900;
/** Скільки місця забирає бокова панель. Каже вона сама і лише вкладкам: екранам поверх них вона не заважає. */
export const SidebarContext = createContext(0);

export function useLayout(): Layout {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const notch = Math.max(insets.left, insets.right);
  const inner = width - useContext(SidebarContext) - notch * 2;
  const compact = inner < 700;
  const margin = compact ? 16 : 24;
  return {
    width: inner,
    height,
    compact,
    wide: inner >= 820 && height >= 560,
    poster: !compact && height > inner,
    low: inner > height && height < 560,
    side: width >= SIDEBAR_FROM,
    gutter: margin + notch,
    content: inner - margin * 2,
  };
}
