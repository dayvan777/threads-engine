import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/button';
import { ZIGZAG, Zigzag } from '@/components/scene';
import { FormScroll } from '@/components/scroll';
import { leave } from '@/components/sheet';
import { T } from '@/components/text';
import { Weave } from '@/components/weave';
import { time, useLayout, useTheme, type Verdict } from '@/theme';
import { appear } from '@/theme/motion';

export const MAX = 560;

type Props = {
  verdict?: Verdict;
  /** Квиток вигаданий. */
  example?: boolean;
  top: ReactNode;
  picture: ReactNode;
  /** Нижче сказати нічого: небо займає всю сторінку. */
  sky?: boolean;
  children?: ReactNode;
  footer?: ReactNode;
};

/** Угорі небо кольору відповіді з дорогою, нижче папір, а головна дія завжди під пальцем. */
export function Frame({ verdict = 'go', example, top, picture, sky, children, footer }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();
  const { width } = useWindowDimensions();
  const c = theme.field[verdict];
  const tint = { backgroundColor: c.bg, transitionProperty: 'backgroundColor', transitionDuration: time.slow } as const;
  const column = { width: '100%', maxWidth: MAX, marginHorizontal: 'auto' } as const;
  return (
    <Animated.View role="main" entering={appear} style={{ flex: 1, backgroundColor: theme.paper }}>
      <Weave />
      <FormScroll
        top={insets.top}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: sky ? 0 : 24 }}
      >
        <Animated.View
          style={[{ paddingTop: insets.top + 8, marginBottom: ZIGZAG }, sky && { flexGrow: 1, justifyContent: 'space-between' }, tint]}
        >
          {/* Щоб під час відтягування згори не було видно паперу. */}
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: '100%', height: 800 }, tint]} />
          <View style={[column, { paddingHorizontal: gutter + 4, gap: 14, zIndex: 1 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <IconButton icon="arrow-left" label="Назад" on={c} onPress={leave} />
              {example && (
                <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: c.chip }}>
                  <T v="smallStrong" color={c.ink}>
                    Приклад
                  </T>
                </View>
              )}
            </View>
            {top}
          </View>
          {picture}
          <View style={{ position: 'absolute', left: 0, right: 0, top: '100%' }}>
            <Zigzag color={theme.scene[verdict].road} width={width} />
          </View>
        </Animated.View>
        {children && <View style={[column, { paddingHorizontal: gutter, paddingTop: 20, gap: 24 }]}>{children}</View>}
      </FormScroll>
      {footer && (
        <View
          style={[
            { backgroundColor: theme.paper, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12) },
            !sky && { borderTopWidth: 1.5, borderTopColor: theme.line },
          ]}
        >
          <View style={[column, { paddingHorizontal: gutter, gap: 4 }]}>{footer}</View>
        </View>
      )}
    </Animated.View>
  );
}

/** Питання або новина без числа: великий заголовок і одне речення. */
export function Words({ title, text, verdict = 'go' }: { title: string; text: string; verdict?: Verdict }) {
  const c = useTheme().field[verdict];
  return (
    <View style={{ gap: 8 }}>
      <T v="title" color={c.ink}>
        {title}
      </T>
      <T v="lead" color={c.ink}>
        {text}
      </T>
    </View>
  );
}
