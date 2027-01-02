import { type Href, router } from 'expo-router';
import { createContext, type ReactNode, use, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type FieldColors, time, useTheme } from '@/theme';
import { IconButton } from './button';
import { Dialog } from './dialog';
import { useDialogClose } from './dialog-context';
import { ZIGZAG, Zigzag } from './scene';
import { FormScroll } from './scroll';
import { T } from './text';
import { Weave } from './weave';

const WEB = process.env.EXPO_OS === 'web';

export const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

const InSheet = createContext(false);

/** Відкрити інший екран. На iOS звичайний екран не може лягти поверх шторки, тому шторка поступається місцем. */
export function useOpen(): (href: Href) => void {
  const inSheet = use(InSheet);
  return (href) => (inSheet ? router.replace(href) : router.push(href));
}

type Props = {
  title: string;
  children: ReactNode;
  /** Відповідь угорі шторки на всю ширину, кольором. */
  answer?: { colors: FieldColors; content: ReactNode };
  /** Головна дія: завжди видима внизу. */
  footer?: ReactNode;
  /** Тиха дія поруч із хрестиком. */
  action?: ReactNode;
};

/** Вміст маршруту, який відкривається шторкою. На iOS шторку малює система, на вебі Dialog. */
export function Sheet(props: Props) {
  const body = (
    <InSheet value>
      <Body {...props} />
    </InSheet>
  );
  if (!WEB) return body;
  return (
    <Dialog label={props.title} onClose={leave}>
      {body}
    </Dialog>
  );
}

function Body({ title, answer, children, footer, action }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: full } = useWindowDimensions();
  const close = useDialogClose();
  const c = answer?.colors;
  const [width, setWidth] = useState(WEB ? 520 : full);
  // Боковий виріз камери, коли телефон лежить.
  const side = { paddingLeft: 24 + insets.left, paddingRight: 24 + insets.right };
  const tint = { backgroundColor: c?.bg, transitionProperty: 'backgroundColor', transitionDuration: time.base } as const;
  return (
    <View
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
      style={{ flex: WEB ? undefined : 1, flexShrink: 1, backgroundColor: theme.paper }}
    >
      <Weave />
      <Animated.View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          paddingLeft: side.paddingLeft,
          paddingRight: 12 + insets.right,
          paddingTop: WEB ? 20 : 24,
          paddingBottom: 8,
          ...tint,
        }}
      >
        <T v="h1" color={c?.ink} style={{ flex: 1 }}>
          {title}
        </T>
        {action}
        <IconButton icon="x" label="Закрити" keys="Esc" on={c} onPress={close ?? leave} />
      </Animated.View>
      <FormScroll style={{ flexShrink: 1 }} contentContainerStyle={{ paddingBottom: footer ? 24 : 24 + insets.bottom }}>
        {answer && (
          <Animated.View style={{ ...side, paddingTop: 4, paddingBottom: 24, ...tint }}>
            {/* Щоб під час відтягування згори не було видно паперу. */}
            <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: '100%', height: 600, ...tint }} />
            {answer.content}
            <View style={{ position: 'absolute', left: 0, right: 0, top: '100%' }}>
              <Zigzag color={answer.colors.bg} width={width} />
            </View>
          </Animated.View>
        )}
        <View style={{ ...side, paddingTop: answer ? 24 + ZIGZAG : 12, gap: 24 }}>{children}</View>
      </FormScroll>
      {footer && (
        <View
          style={{
            ...side,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 16),
            borderTopWidth: 1.5,
            borderTopColor: theme.line,
            backgroundColor: theme.paper,
            gap: 8,
          }}
        >
          {footer}
        </View>
      )}
    </View>
  );
}
