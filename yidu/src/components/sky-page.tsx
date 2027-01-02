import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Mood } from '@/art/stork';
import { time, useLayout, useTheme, type Verdict } from '@/theme';
import { appear } from '@/theme/motion';
import { Brow, useSky } from './brow';
import { IconButton } from './button';
import { Road } from './road';
import { ZIGZAG, Zigzag } from './scene';
import { FormScroll } from './scroll';
import { leave } from './sheet';
import { T } from './text';
import { Weave } from './weave';

export const MAX = 560;

type PageProps = {
  verdict?: Verdict;
  /** Усе на екрані вигадане. */
  badge?: boolean;
  top: ReactNode;
  picture: ReactNode;
  /** Сказати більше нема чого: небо займає всю сторінку. */
  sky?: boolean;
  children?: ReactNode;
  footer?: ReactNode;
  onBack?: () => void;
};

/** Угорі сторінки кольорове поле з краєвидом, нижче папір, а головна дія завжди під пальцем. */
export function SkyPage({ verdict = 'go', badge, top, picture, sky, children, footer, onBack = leave }: PageProps) {
  const brow = useSky();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();
  const { width } = useWindowDimensions();
  const c = theme.field[verdict];
  const tint = { backgroundColor: c.bg, transitionProperty: 'backgroundColor', transitionDuration: time.slow } as const;
  return (
    <Animated.View role="main" entering={appear} style={{ flex: 1, backgroundColor: theme.paper }}>
      <Weave />
      <FormScroll
        testID="page"
        top={insets.top}
        contentInsetAdjustmentBehavior="never"
        onScroll={brow.onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: sky ? 0 : 24 }}
      >
        <Animated.View
          testID="sky"
          onLayout={brow.onLayout}
          style={[{ paddingTop: insets.top + 8, marginBottom: ZIGZAG }, sky && { flexGrow: 1, justifyContent: 'space-between' }, tint]}
        >
          {/* Щоб під час відтягування згори не було видно паперу. */}
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: '100%', height: 800 }, tint]} />
          <View style={{ paddingHorizontal: gutter + 4, width: '100%', maxWidth: MAX, marginHorizontal: 'auto', gap: 14, zIndex: 1 }}>
            <Bar badge={badge} verdict={verdict} onBack={onBack} />
            {top}
          </View>
          {picture}
          <View style={{ position: 'absolute', left: 0, right: 0, top: '100%' }}>
            <Zigzag color={theme.scene[verdict].road} width={width} />
          </View>
        </Animated.View>
        {children && (
          <View
            style={{
              width: '100%',
              maxWidth: MAX,
              marginHorizontal: 'auto',
              paddingHorizontal: gutter,
              paddingTop: sky ? 12 : 20,
              paddingBottom: sky ? 12 : 0,
              gap: 24,
            }}
          >
            {children}
          </View>
        )}
      </FormScroll>
      {footer && (
        <View
          style={[
            { backgroundColor: theme.paper, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12) },
            (!sky || !!children) && { borderTopWidth: 1.5, borderTopColor: theme.line },
          ]}
        >
          <View style={{ width: '100%', maxWidth: MAX, marginHorizontal: 'auto', paddingHorizontal: gutter, gap: 4 }}>{footer}</View>
        </View>
      )}
      <Brow sky={brow.over && c} />
    </Animated.View>
  );
}

export function Bar({ badge, verdict = 'go', onBack }: { badge?: boolean; verdict?: Verdict; onBack: () => void }) {
  const c = useTheme().field[verdict];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <IconButton icon="arrow-left" label="Назад" on={c} onPress={onBack} />
      {badge && (
        <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: c.chip }}>
          <T v="smallStrong" color={c.ink}>
            Приклад
          </T>
        </View>
      )}
    </View>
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

type MessageProps = {
  verdict?: Verdict;
  mood: Mood;
  title: string;
  text: string;
  badge?: boolean;
  children?: ReactNode;
  footer: ReactNode;
  onBack?: () => void;
};

/** Поїздок немає або щось не вийшло: одна думка на все небо і що робити далі. */
export function Message({ verdict = 'go', mood, title, text, badge, children, footer, onBack }: MessageProps) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  return (
    <SkyPage
      verdict={verdict}
      sky
      badge={badge}
      onBack={onBack}
      top={<Words title={title} text={text} verdict={verdict} />}
      picture={
        <View style={{ marginTop: 16 }}>
          <Road
            width={width}
            colors={theme.scene[verdict]}
            land={height < 720 ? 136 : undefined}
            size={height < 720 ? 132 : 176}
            mood={mood}
            cheer={mood === 'happy' ? 1 : 0}
            place={width > 700 ? 0.5 : 0.36}
          />
        </View>
      }
      footer={footer}
    >
      {children}
    </SkyPage>
  );
}
