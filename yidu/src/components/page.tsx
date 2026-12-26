import type { ReactNode, Ref } from 'react';
import { ScrollView, type ScrollViewInstance, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/state/store';
import { useLayout, useTheme } from '@/theme';
import { IconButton } from './button';
import { leave } from './sheet';
import { FormScroll } from './scroll';
import { T } from './text';

const WEB = process.env.EXPO_OS === 'web';

/** На якій висоті починається панель вкладок, разом із таймером черги над нею. */
export function useBarHeight(): number {
  const insets = useSafeAreaInsets();
  const { side } = useLayout();
  const queue = useStore((s) => s.queue !== null);
  // На iOS нижній відступ екрана вкладки вже дорівнює висоті системної панелі.
  if (!WEB) return insets.bottom;
  return side ? 0 : Math.max(insets.bottom, 16) + 64 + (queue ? 60 : 0);
}

/** Скільки місця знизу лишити, щоб вміст не сховався під панеллю вкладок. */
export const useTabInset = (): number => useBarHeight() + 24;

/** Для клавіатури: елемент у фокусі прокручується вище за панель вкладок, а не під неї. */
export const keepClear = (bottom: number): object | null => (WEB ? { scrollPaddingTop: 16, scrollPaddingBottom: bottom } : null);

type Props = {
  title: string;
  /** Кнопки праворуч від заголовка. */
  actions?: ReactNode;
  children: ReactNode;
  /** Найбільша ширина вмісту. */
  max?: number;
  /** Закріплено внизу над вкладками. */
  footer?: ReactNode;
  /** Щоб екран міг сам прогорнути до розділу. */
  scroller?: Ref<ScrollViewInstance>;
};

/** Екран вкладки: великий заголовок і вміст, який гортається. */
export function Page({ title, actions, children, max = 1120, footer, scroller }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter, compact } = useLayout();
  const bottom = useTabInset();
  return (
    <View style={{ flex: 1, backgroundColor: theme.paper }}>
      <ScrollView
        ref={scroller}
        style={keepClear(bottom)}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingTop: insets.top + (compact ? 16 : 32),
          paddingBottom: bottom + (footer ? 96 : 0),
          paddingHorizontal: gutter,
        }}
      >
        <View style={{ width: '100%', maxWidth: max, marginHorizontal: 'auto', gap: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
            <View style={{ flex: 1, paddingTop: 4 }}>
              <T v="title">{title}</T>
            </View>
            {actions && <View style={{ flexDirection: 'row', gap: 8 }}>{actions}</View>}
          </View>
          {children}
        </View>
      </ScrollView>
      {footer}
    </View>
  );
}

/** Екран, який відкрився поверх вкладок: назад, заголовок, вміст. 600 пунктів це рядок до 75 знаків. */
export function SubPage({ title, note, children, actions, max = 600 }: { title: string; note?: string; children: ReactNode; actions?: ReactNode; max?: number }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();
  return (
    <FormScroll
      role="main"
      top={insets.top}
      style={{ flex: 1, backgroundColor: theme.paper }}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 48, paddingHorizontal: gutter }}
    >
      <View style={{ width: '100%', maxWidth: max, marginHorizontal: 'auto', gap: 32 }}>
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <IconButton icon="arrow-left" label="Назад" onPress={leave} />
            {actions && <View style={{ flexDirection: 'row', gap: 8 }}>{actions}</View>}
          </View>
          <T v="title">{title}</T>
          {note && (
            <T v="small" color={theme.sub}>
              {note}
            </T>
          )}
        </View>
        {children}
      </View>
    </FormScroll>
  );
}
