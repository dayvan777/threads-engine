import { createContext, type ReactNode, type RefObject, use, useEffect, useEffectEvent, useRef } from 'react';
import { ScrollView, type ScrollViewInstance, type ScrollViewProps, View, type ViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

const WEB = process.env.EXPO_OS === 'web';

const Scroller = createContext<{ list: RefObject<ScrollViewInstance | null>; top: number } | null>(null);

type Props = ScrollViewProps & {
  ref?: RefObject<ScrollViewInstance | null>;
  /** Скільки закриває згори статус-бар, а знизу вкладки чи закріплена кнопка. */
  top?: number;
  under?: number;
};

/**
 * Прокрутка екрана, на якому друкують. Місце під клавіатуру лишає сама система: лише вона знає, де насправді стоїть шторка.
 * На вебі поле у фокусі стає так, щоб над ним було видно і підпис, і помилку.
 */
export function FormScroll({ ref, top = 0, under = 0, style, ...rest }: Props) {
  const own = useRef<ScrollViewInstance>(null);
  const list = ref ?? own;
  return (
    <Scroller value={{ list, top }}>
      <ScrollView
        ref={list}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        style={[WEB && ({ scrollPaddingTop: top + 88, scrollPaddingBottom: under + 24 } as object), style]}
        {...rest}
      />
    </Scroller>
  );
}

/** Частина екрана і дія, яка підводить її під верхній край: тоді видно і її, і все, що під нею. */
export function useLift() {
  const scroller = use(Scroller);
  const still = useReducedMotion();
  const part = useRef<ViewInstance>(null);
  const lift = useEffectEvent(() => {
    const list = scroller?.list.current;
    const content = list?.getInnerViewRef();
    if (!list || !content) return;
    part.current?.measureLayout(content, (_x, y) => list.scrollTo({ y: Math.max(0, y - scroller.top - 16), animated: !still }));
  });
  return { part, lift };
}

/** Частина екрана, яка сама виходить на очі, щойно в ній з'явилась помилка. */
export function Lifted({ when, children }: { when: object | null; children: ReactNode }) {
  const { part, lift } = useLift();
  useEffect(() => {
    if (when) lift();
  }, [when]);
  return <View ref={part}>{children}</View>;
}
