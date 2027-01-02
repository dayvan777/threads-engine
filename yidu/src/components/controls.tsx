import { type ReactNode, type Ref, useEffect, useId, useMemo, useState } from 'react';
import { TextInput, type TextInputInstance, type TextInputProps, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { sewButton } from '@/art/scene';
import { slider } from '@/lib/a11y';
import { useWidth } from '@/lib/width';
import { HIT, radius, time, TYPE, useTheme } from '@/theme';
import { Picture } from './art';
import { IconButton } from './button';
import { Icon, type IconName } from './icon';
import { Press } from './press';
import { Seam } from './seam';
import { T } from './text';
import { type Spool, Token } from './token';

const WEB = process.env.EXPO_OS === 'web';
/** Поле навколо повзунка в перемикачі. */
const INSET = 4;

/** Перемикач на 2–4 варіанти з повзунком. */
export function Segmented<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  /** Назва групи для VoiceOver. */
  label: string;
  value: V;
  options: { value: V; label: string; icon?: IconName }[];
  onChange: (value: V) => void;
}) {
  const theme = useTheme();
  const calm = useReducedMotion();
  const [width, onLayout] = useWidth();
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const cell = (width - INSET * 2) / options.length;
  const place = useSharedValue(index);
  useEffect(() => {
    place.set(calm ? index : withSpring(index, { damping: 18, stiffness: 240, mass: 0.8 }));
  }, [index, calm, place]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: place.get() * cell }] }));
  const { face, edge, seam } = theme.patch.linen;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={onLayout}
      style={{ flexDirection: 'row', padding: INSET, borderRadius: radius.l, borderCurve: 'continuous', backgroundColor: theme.fillStrong }}
    >
      {width > 0 && (
        <Animated.View
          aria-hidden
          style={[
            {
              position: 'absolute',
              top: INSET,
              bottom: INSET + 3,
              left: INSET,
              width: cell,
              borderRadius: radius.m,
              borderCurve: 'continuous',
              backgroundColor: face,
              boxShadow: `0px 3px 0px ${edge}`,
            },
            slide,
          ]}
        >
          <Seam color={seam} radius={radius.m} inset={3} />
        </Animated.View>
      )}
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Press
            key={o.value}
            feel="tick"
            onPress={() => !on && onChange(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            aria-checked={on}
            style={{
              flex: 1,
              minHeight: HIT,
              paddingHorizontal: 6,
              paddingBottom: 3,
              borderRadius: radius.m,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            {o.icon && <Icon name={o.icon} size={18} color={on ? theme.ink : theme.sub} />}
            <T v="smallStrong" color={on ? theme.ink : theme.sub} numberOfLines={1}>
              {o.label}
            </T>
          </Press>
        );
      })}
    </View>
  );
}

const KNOB = 26;

/** Перемикач: ґудзик котиться доріжкою і дорогою обертається. */
export function Switcher({ on }: { on: boolean }) {
  const theme = useTheme();
  const calm = useReducedMotion();
  const roll = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    const to = on ? 1 : 0;
    roll.set(calm ? to : withSpring(to, { damping: 15, stiffness: 190, mass: 0.8 }));
  }, [on, calm, roll]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: roll.get() * 24 }, { rotate: `${roll.get() * 180}deg` }] }));
  const { yellow, blue } = theme.patch;
  const art = useMemo(
    () =>
      sewButton(
        KNOB / 2,
        on ? { face: yellow.face, edge: yellow.edge, thick: 0 } : { face: '#FFFFFF', edge: '#8E9CB5', thread: '#C3CEDF', thick: 0 },
      ),
    [on, yellow],
  );
  return (
    <Animated.View
      aria-hidden
      style={{
        width: 58,
        height: 34,
        padding: 4,
        borderRadius: radius.full,
        backgroundColor: on ? blue.face : theme.faint,
        boxShadow: `inset 0px 3px 0px ${on ? blue.edge : 'rgba(0,0,0,0.2)'}`,
        transitionProperty: 'backgroundColor',
        transitionDuration: time.quick,
      }}
    >
      <Animated.View style={[{ width: KNOB, height: KNOB, borderRadius: KNOB / 2 }, move]}>
        <Picture art={art} box={{ x: -KNOB / 2, y: -KNOB / 2, width: KNOB, height: KNOB }} width={KNOB} />
      </Animated.View>
    </Animated.View>
  );
}

/** Рядок із перемикачем: перемикати можна всім рядком. */
export function Toggle({
  title,
  subtitle,
  icon,
  tone = 'blue',
  value,
  onChange,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  tone?: Spool;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const theme = useTheme();
  return (
    <Press
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityHint={subtitle}
      aria-checked={value}
      feel="flip"
      row
      onPress={() => onChange(!value)}
      style={{ minHeight: 56, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 14 }}
    >
      {icon && <Token icon={icon} color={tone} size={36} />}
      <View style={{ flex: 1, gap: 2 }}>
        <T v="strong">{title}</T>
        {subtitle && (
          <T v="small" color={theme.sub}>
            {subtitle}
          </T>
        )}
      </View>
      <Switcher on={value} />
    </Press>
  );
}

/** Число з кнопками «менше» і «більше». */
export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  format: (value: number) => string;
}) {
  const move = (delta: number) => onChange(Math.min(max, Math.max(min, value + delta)));
  // VoiceOver бере лічильник цілим, у браузері це група з двома кнопками.
  const a11y = WEB
    ? { role: 'group' as const, accessibilityLabel: label }
    : slider({ label, text: format(value), now: value, min, max, onChange, page: 7, home: min });
  return (
    <View {...a11y} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <IconButton icon="minus" label="Менше" feel="tick" disabled={value <= min} onPress={() => move(-1)} />
      <T v="strong" center accessibilityLiveRegion="polite" style={{ minWidth: 76 }}>
        {format(value)}
      </T>
      <IconButton icon="plus" label="Більше" feel="tick" disabled={value >= max} onPress={() => move(1)} />
    </View>
  );
}

/** Поле з видимим підписом. Помилка каже, як виправити, і стоїть над полем: знизу її закрила б клавіатура. */
export function Field({
  label,
  error,
  hint,
  children,
  id,
}: {
  label: string;
  error?: string | null;
  hint?: string;
  children: ReactNode;
  /** Щоб поле могло послатись на свої пояснення: `${id}-error` і `${id}-hint`. */
  id?: string;
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <T v="smallStrong">{label}</T>
      {error && (
        <View
          nativeID={id && `${id}-error`}
          accessibilityLiveRegion="polite"
          style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}
        >
          <Icon name="warning-circle" size={18} color={theme.text.stop} />
          <T v="small" color={theme.text.stop} style={{ flex: 1 }}>
            {error}
          </T>
        </View>
      )}
      {children}
      {hint && (
        <T nativeID={id && `${id}-hint`} v="small" color={theme.sub}>
          {hint}
        </T>
      )}
    </View>
  );
}

export function Input({
  label,
  error,
  hint,
  style,
  ...rest
}: TextInputProps & { ref?: Ref<TextInputInstance>; label: string; error?: string | null; hint?: string }) {
  const theme = useTheme();
  const id = useId();
  const [focus, setFocus] = useState(false);
  const notes = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ');
  return (
    <Field label={label} error={error} hint={hint} id={id}>
      <TextInput
        nativeID={id}
        accessibilityLabel={label}
        {...(WEB
          ? ({ 'aria-invalid': Boolean(error), 'aria-describedby': notes || undefined } as object)
          : { accessibilityHint: [error, hint].filter(Boolean).join(' ') || undefined })}
        returnKeyType={rest.multiline ? 'default' : 'done'}
        placeholderTextColor={theme.faint}
        selectionColor={theme.ink}
        maxFontSizeMultiplier={1.4}
        {...rest}
        onFocus={(e) => {
          setFocus(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocus(false);
          rest.onBlur?.(e);
        }}
        style={[
          TYPE.body,
          {
            minHeight: 52,
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderRadius: radius.l,
            borderCurve: 'continuous',
            borderWidth: focus || error ? 2.5 : 1.5,
            margin: focus || error ? 0 : 1,
            borderColor: error ? theme.text.stop : focus ? theme.dot.go : theme.edge,
            // Поле втиснуте в полотно, а не випнуте з нього: сюди пишуть, а не натискають.
            boxShadow: `inset 0px 3px 0px ${theme.dark ? 'rgba(0,0,0,0.22)' : 'rgba(60,92,146,0.09)'}`,
            backgroundColor: theme.card,
            color: theme.ink,
          },
          WEB && ({ outlineStyle: 'none' } as object),
          style,
        ]}
      />
    </Field>
  );
}
