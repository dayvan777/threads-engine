import { type ReactNode, useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { sewButton } from '@/art/scene';
import { Picture } from '@/components/art';
import { Dash } from '@/components/dash';
import { useTheme } from '@/theme';

/** Наскільки телефон заходить у кишеню. */
const LAP = 26;
/** Телефон вискакує трохи вище за своє місце: зверху має бути куди. */
const LEAP = 20;
/** Скільки кишені видно по боках телефона. */
export const SIDE = 12;
const HEM = 34;
const RIVET = 7;

/** Джинс: удень синіший, увечері світліший за тло. */
export const usePocket = () =>
  useTheme().dark
    ? { face: '#2B3A5E', edge: '#060A14', inside: '#05080F', thread: '#E0B84A', ink: '#FFFFFF', sub: '#C3D0EA' }
    : { face: '#2C3C63', edge: '#141D33', inside: '#111930', thread: '#FFCB3D', ink: '#FFFFFF', sub: '#CBD7EF' };

type Props = {
  width: number;
  /** Верх телефона: рівно стільки видно над кишенею. */
  phone: ReactNode;
  /** Поки шрифти ще йдуть, телефон чекає в кишені. */
  ready: boolean;
  children: ReactNode;
};

/** Телефон стирчить із джинсової кишені. Міняється екран: телефон пірнув і виринув. */
export function Pocket({ width, phone, ready, children }: Props) {
  const c = usePocket();
  const calm = useReducedMotion();
  const deep = useSharedValue(calm && ready ? 0 : 1);
  useEffect(() => {
    if (ready) deep.set(calm ? 0 : withSpring(0, { damping: 15, stiffness: 120, mass: 0.9 }));
  }, [ready, calm, deep]);
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: deep.get() * 300 }] }));
  const rivet = useMemo(() => sewButton(RIVET, { face: '#D79A4E', edge: '#8A5A22', thread: '#8A5A22', thick: 1.5 }), []);
  const nail = <Picture art={rivet} box={{ x: -RIVET, y: -RIVET, width: RIVET * 2, height: RIVET * 2 + 2 }} width={RIVET * 2} />;
  return (
    <View style={{ width }}>
      <View style={{ marginTop: -LEAP, paddingTop: LEAP, paddingHorizontal: SIDE, overflow: 'hidden' }}>
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: LAP + 7,
            borderTopLeftRadius: 8,
            borderTopRightRadius: 8,
            backgroundColor: c.inside,
          }}
        />
        <Animated.View style={rise}>{phone}</Animated.View>
      </View>
      <View style={{ marginTop: -LAP }}>
        <View style={[StyleSheet.absoluteFill, { top: 7, borderRadius: 30, borderCurve: 'continuous', backgroundColor: c.edge }]} />
        <View
          style={{
            marginBottom: 7,
            borderTopLeftRadius: 8,
            borderTopRightRadius: 8,
            borderBottomLeftRadius: 30,
            borderBottomRightRadius: 30,
            borderCurve: 'continuous',
            backgroundColor: c.face,
          }}
        >
          <View style={{ height: HEM, justifyContent: 'space-between', paddingVertical: 6 }}>
            <Dash color={c.thread} width={2} dash={[8, 5]} style={{ marginHorizontal: 28 }} />
            <Dash color={c.thread} width={2} dash={[8, 5]} style={{ marginHorizontal: 12 }} />
          </View>
          <View style={{ position: 'absolute', left: 9, top: 5 }}>{nail}</View>
          <View style={{ position: 'absolute', right: 9, top: 5 }}>{nail}</View>
          <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 20, gap: 20 }}>{children}</View>
        </View>
      </View>
    </View>
  );
}
