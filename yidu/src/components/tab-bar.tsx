import { TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { type ReactNode, type Ref, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LOGO, logoArt } from '@/art/logo';
import { QueueBar } from '@/features/border/queue-bar';
import { haptic } from '@/lib/haptics';
import { useWidth } from '@/lib/width';
import { useStore } from '@/state/store';
import { EDGE, radius, SIDEBAR, SidebarContext, useLayout, useTheme } from '@/theme';
import { Picture } from './art';
import { FeltIcon } from './felt-icon';
import { Seam } from './seam';
import { TABS } from './tabs';
import { T } from './text';

/** У вбудованому прев'ю посилання відкрило б чужу адресу, тому там вкладки це кнопки. */
const embedded = process.env.EXPO_PUBLIC_EMBED === '1' ? ({ href: undefined, role: 'button' } as const) : undefined;

/** Висота панелі без товщини знизу. */
export const BAR = 66;
export const QUEUE = 56;

/** Навігація: зшита панель знизу на телефоні, бокова на великому екрані. */
export function TabBar({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { side } = useLayout();
  const queue = useStore((s) => s.queue);
  const place = useSharedValue(-1);
  if (side)
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: theme.paper }}>
        <View
          role="navigation"
          style={{
            width: SIDEBAR + insets.left,
            padding: 16,
            paddingLeft: 16 + insets.left,
            paddingTop: 24 + insets.top,
            gap: 6,
            borderRightWidth: 1.5,
            borderRightColor: theme.line,
            backgroundColor: theme.card,
          }}
        >
          <View style={{ paddingHorizontal: 8, paddingBottom: 24 }}>
            <Logo width={112} />
          </View>
          {TABS.map((tab, i) => (
            <TabTrigger key={tab.name} name={tab.name} asChild>
              <Item tab={tab} index={i} place={place} side />
            </TabTrigger>
          ))}
          <View style={{ flex: 1 }} />
          {queue && <QueueBar height={72} side />}
        </View>
        <View role="main" style={{ flex: 1 }}>
          <SidebarContext value={SIDEBAR}>{children}</SidebarContext>
        </View>
      </View>
    );

  return (
    <View style={{ flex: 1 }}>
      <View role="main" style={{ flex: 1 }}>
        {children}
      </View>
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: 12,
          paddingBottom: barGap(insets.bottom),
          gap: 8,
          alignItems: 'center',
        }}
      >
        {queue && (
          <View role="region" accessibilityLabel="Таймер черги" style={{ width: '100%', maxWidth: 440 }}>
            <QueueBar height={QUEUE} />
          </View>
        )}
        <Row place={place} />
      </View>
    </View>
  );
}

/** Відстань від панелі до краю екрана: на iPhone без кнопки вона трохи заходить у нижній відступ. */
export const barGap = (inset: number) => Math.max(inset - 6, 14) + EDGE;

const PAD = 5;

function Row({ place }: { place: SharedValue<number> }) {
  const theme = useTheme();
  const [width, onLayout] = useWidth();
  const cell = (width - PAD * 2 - 3) / TABS.length;
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: Math.max(0, place.get()) * cell }],
    opacity: place.get() < 0 ? 0 : 1,
  }));
  return (
    <View
      role="navigation"
      onLayout={onLayout}
      style={{
        flexDirection: 'row',
        width: '100%',
        maxWidth: 440,
        height: BAR,
        padding: PAD,
        borderRadius: 26,
        borderCurve: 'continuous',
        borderWidth: 1.5,
        borderColor: theme.line,
        backgroundColor: theme.raised,
        boxShadow: `0px ${EDGE - 1}px 0px ${theme.edge}, ${theme.shadow}`,
      }}
    >
      {width > 0 && (
        <Animated.View
          aria-hidden
          style={[
            {
              position: 'absolute',
              left: PAD,
              top: PAD,
              bottom: PAD,
              width: cell,
              borderRadius: 20,
              borderCurve: 'continuous',
              backgroundColor: theme.fill,
            },
            slide,
          ]}
        >
          <Seam color={theme.patch.linen.seam} radius={20} inset={3} />
        </Animated.View>
      )}
      {TABS.map((tab, i) => (
        <TabTrigger key={tab.name} name={tab.name} asChild>
          <Item tab={tab} index={i} place={place} />
        </TabTrigger>
      ))}
    </View>
  );
}

type ItemProps = TabTriggerSlotProps & { tab: (typeof TABS)[number]; index: number; place: SharedValue<number>; side?: boolean };

function Item({ tab, index, place, side, isFocused, ref, onPress, ...props }: ItemProps) {
  const theme = useTheme();
  const calm = useReducedMotion();
  const [down, setDown] = useState(false);
  const on = Boolean(isFocused);
  useEffect(() => {
    if (!on) return;
    // Перша поява без руху: клапоть уже лежить під відкритою вкладкою.
    place.set(calm || place.get() < 0 ? index : withSpring(index, { damping: 17, stiffness: 210, mass: 0.8 }));
  }, [on, index, calm, place]);
  return (
    <Pressable
      {...props}
      {...embedded}
      ref={ref as Ref<never>}
      onPress={(e) => {
        if (!on) haptic.tick();
        onPress?.(e);
      }}
      onPressIn={() => setDown(true)}
      onPressOut={() => setDown(false)}
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      {...(process.env.EXPO_OS === 'web'
        ? { 'aria-current': on ? 'page' : undefined, ...(embedded ? null : { role: 'link' as const }) }
        : { 'aria-selected': on })}
      style={
        side
          ? {
              height: 52,
              paddingHorizontal: 10,
              borderRadius: radius.l,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              backgroundColor: on ? theme.fill : undefined,
            }
          : { flex: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 1 }
      }
    >
      {side && on && <Seam color={theme.patch.linen.seam} radius={radius.l} inset={3} />}
      <View style={{ transform: [{ scale: down ? 0.88 : 1 }] }}>
        <FeltIcon name={tab.felt} on={on} size={side ? 30 : 31} />
      </View>
      <T
        v={side ? 'strong' : 'metaStrong'}
        color={on ? theme.ink : theme.sub}
        maxFontSizeMultiplier={1.2}
        style={side ? null : { letterSpacing: 0, lineHeight: 14 }}
      >
        {tab.label}
      </T>
    </Pressable>
  );
}

/** Слово «Їду», зшите з повсті. */
export function Logo({ width }: { width: number }) {
  const { patch, dark } = useTheme();
  return (
    <Picture
      art={logoArt({
        face: dark ? '#4B8BFF' : patch.blue.face,
        edge: patch.blue.edge,
        seam: patch.blue.seam,
        button: patch.yellow.face,
        buttonEdge: patch.yellow.edge,
      })}
      box={LOGO}
      width={width}
      label="Їду"
    />
  );
}
