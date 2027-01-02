import { useRef, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { BUS, busArt, GATE, gateArm, gatePost, HINGE } from '@/art/icons';
import { haptic } from '@/lib/haptics';
import { radius, useTheme } from '@/theme';
import { Picture } from './art';
import { Dash } from './dash';
import { Seam } from './seam';
import { T } from './text';

const HEIGHT = 70;
const THICK = 5;
const KNOB = { width: 78, height: 54 };
const PAD = 8;
/** Звідси автобус уже доїжджає сам. */
const ENOUGH = 0.72;
/** За стільки автобус перетинає кордон, коли кнопки просто торкнулись. */
const DRIVE = 520;

type Props = {
  /** Що станеться. Це ж читає VoiceOver. */
  label: string;
  onDone: () => void;
  /** Автобус їде справа наліво: повертаємось додому. */
  back?: boolean;
  style?: StyleProp<ViewStyle>;
  hint?: string;
};

/**
 * Перетнути кордон: автобус тягнуть під шлагбаум. Хто не хоче або не може тягнути, просто торкається,
 * і автобус їде сам. Для VoiceOver і клавіатури це звичайна кнопка.
 */
export function SlideButton({ label, onDone, back, style, hint }: Props) {
  const theme = useTheme();
  const calm = useReducedMotion();
  const [width, setWidth] = useState(0);
  const way = Math.max(1, width - KNOB.width - PAD * 2);
  const x = useSharedValue(0);
  const held = useSharedValue(0);
  const busy = useRef(false);
  const navy = theme.dark ? { face: '#232D40', edge: '#080C14' } : { face: '#232E45', edge: '#0F1625' };

  const finish = () => {
    if (busy.current) return;
    busy.current = true;
    haptic.success();
    onDone();
    // Кнопка лишається на екрані, коли шторку закриють: автобус має чекати на своєму місці.
    setTimeout(() => {
      busy.current = false;
      x.set(calm ? 0 : withDelay(260, withSpring(0, { damping: 18, stiffness: 120 })));
    }, 400);
  };
  const drive = () => {
    if (busy.current) return;
    if (calm || width === 0) return finish();
    haptic.tap();
    x.set(withTiming(1, { duration: DRIVE, easing: Easing.inOut(Easing.cubic) }));
    setTimeout(finish, DRIVE);
  };

  const pan = Gesture.Pan()
    .activeOffsetX([-8, 8])
    .failOffsetY([-14, 14])
    .onStart(() => {
      held.set(withTiming(1, { duration: 90 }));
      scheduleOnRN(haptic.tap);
    })
    .onUpdate((e) => {
      const gone = (back ? -e.translationX : e.translationX) / way;
      // За краєм автобус упирається, як гумка.
      x.set(gone < 0 ? gone * 0.15 : Math.min(1, gone));
    })
    .onEnd((e) => {
      const speed = (back ? -e.velocityX : e.velocityX) / way;
      if (x.get() > ENOUGH || (x.get() > 0.3 && speed > 1.6)) {
        x.set(withTiming(1, { duration: 140 }));
        scheduleOnRN(finish);
      } else x.set(withSpring(0, { damping: 14, stiffness: 170, velocity: speed }));
    })
    .onFinalize(() => held.set(withSpring(0)));

  const dir = back ? -1 : 1;
  const bus = useAnimatedStyle(() => ({
    transform: [
      { translateX: dir * x.get() * way },
      { translateY: held.get() * 2 },
      { rotate: `${dir * interpolate(held.get(), [0, 1], [0, -2])}deg` },
    ],
  }));
  const words = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [0, 0.35], [1, 0], 'clamp') }));
  const gate = useAnimatedStyle(() => ({ transform: [{ rotate: `${interpolate(x.get(), [0.12, 0.62], [0, 68], 'clamp')}deg` }] }));

  return (
    <GestureDetector gesture={pan}>
      <View
        collapsable={false}
        accessible
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={hint}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={drive}
        onAccessibilityTap={drive}
        {...(process.env.EXPO_OS === 'web'
          ? ({
              tabIndex: 0,
              onClick: drive,
              onKeyDown: (e: { key: string; preventDefault: () => void }) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                drive();
              },
            } as object)
          : { onStartShouldSetResponder: () => true, onResponderRelease: drive })}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[
          {
            height: HEIGHT + THICK,
            borderRadius: radius.xl,
            borderCurve: 'continuous',
            backgroundColor: navy.edge,
            userSelect: 'none',
            cursor: 'grab',
          } as ViewStyle,
          style,
        ]}
      >
        <View
          pointerEvents="none"
          style={{ height: HEIGHT, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: navy.face, overflow: 'hidden' }}
        >
          {/* Розмітка посередині дороги. */}
          <Dash
            color="#FFFFFF"
            opacity={0.18}
            width={4}
            dash={[14, 10]}
            style={{ position: 'absolute', left: 14, right: 14, top: HEIGHT / 2 - 2 }}
          />
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: back ? 92 : KNOB.width + PAD * 2,
                right: back ? KNOB.width + PAD * 2 : 92,
                alignItems: 'center',
                justifyContent: 'center',
              },
              words,
            ]}
          >
            <T v="strong" color="#FFFFFF" center maxFontSizeMultiplier={1.2} style={{ backgroundColor: navy.face, paddingHorizontal: 8 }}>
              {label}
            </T>
          </Animated.View>
          <View
            style={[
              { position: 'absolute', top: 0, width: GATE.width, height: GATE.height },
              back ? { left: 4, transform: [{ scaleX: -1 }] } : { right: 4 },
            ]}
          >
            <Animated.View
              style={[
                { position: 'absolute', width: GATE.width, height: GATE.height, transformOrigin: `${HINGE[0]}px ${HINGE[1]}px` },
                gate,
              ]}
            >
              <Picture art={gateArm} box={GATE} width={GATE.width} />
            </Animated.View>
            <Picture art={gatePost} box={GATE} width={GATE.width} />
          </View>
        </View>
        <Animated.View
          pointerEvents="none"
          style={[{ position: 'absolute', top: (HEIGHT - KNOB.height - 4) / 2, [back ? 'right' : 'left']: PAD, ...KNOB }, bus]}
        >
          <View
            style={{
              ...KNOB,
              borderRadius: 20,
              borderCurve: 'continuous',
              backgroundColor: theme.patch.yellow.face,
              boxShadow: `0px 4px 0px ${theme.patch.yellow.edge}`,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Picture art={busArt} box={BUS} width={48} style={back ? { transform: [{ scaleX: -1 }] } : undefined} />
            <Seam color={theme.patch.yellow.seam} radius={20} inset={4} />
          </View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
