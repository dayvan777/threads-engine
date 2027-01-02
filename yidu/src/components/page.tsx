import type { ReactNode, Ref } from 'react';
import { ScrollView, type ScrollViewInstance, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/state/store';
import { useLayout, useTheme } from '@/theme';
import { Brow } from './brow';
import { IconButton } from './button';
import { leave } from './sheet';
import { FormScroll } from './scroll';
import { BAR, barGap, QUEUE } from './tab-bar';
import { T } from './text';
import { Weave } from './weave';

const WEB = process.env.EXPO_OS === 'web';

/** На якій висоті починається панель вкладок, разом із таймером черги над нею. */
export function useBarHeight(): number {
  const insets = useSafeAreaInsets();
  const { side } = useLayout();
  const queue = useStore((s) => s.queue !== null);
  if (side) return WEB ? 0 : insets.bottom;
  return barGap(insets.bottom) + BAR + (queue ? QUEUE + 8 : 0);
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
      <Weave />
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
      <Brow />
      {footer}
    </View>
  );
}

/** Екран, який відкрився поверх вкладок: назад, заголовок, вміст. 600 пунктів це рядок до 75 знаків. */
export function SubPage({
  title,
  note,
  children,
  actions,
  cover,
  max = 600,
}: {
  title: string;
  note?: string;
  children: ReactNode;
  actions?: ReactNode;
  /** Кольорова обкладинка з назвою замість простого заголовка. */ cover?: ReactNode;
  max?: number;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();
  return (
    <View style={{ flex: 1, backgroundColor: theme.paper }}>
      <Weave />
      <FormScroll
        role="main"
        top={insets.top}
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 48, paddingHorizontal: gutter }}
      >
        <View style={{ width: '100%', maxWidth: max, marginHorizontal: 'auto', gap: 32 }}>
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <IconButton icon="arrow-left" label="Назад" onPress={leave} />
              {actions && <View style={{ flexDirection: 'row', gap: 8 }}>{actions}</View>}
            </View>
            {cover ?? <T v="title">{title}</T>}
            {note && (
              <T v="small" color={theme.sub}>
                {note}
              </T>
            )}
          </View>
          {children}
        </View>
      </FormScroll>
      <Brow />
    </View>
  );
}
