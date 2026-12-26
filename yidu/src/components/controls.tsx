import { type ReactNode, type Ref, useId, useState } from 'react';
import { Switch, TextInput, type TextInputInstance, type TextInputProps, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { slider } from '@/lib/a11y';
import { haptic } from '@/lib/haptics';
import { HIT, radius, time, TYPE, useTheme } from '@/theme';
import { IconButton } from './button';
import { Icon, type IconName } from './icon';
import { Press } from './press';
import { T } from './text';

const WEB = process.env.EXPO_OS === 'web';
/** Поле навколо повзунка в перемикачі. */
const INSET = 2;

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
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const cell = (width - INSET * 2) / options.length;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', padding: INSET, borderRadius: radius.full, backgroundColor: theme.fillStrong }}
    >
      {width > 0 && (
        <Animated.View
          style={{
            position: 'absolute',
            top: INSET,
            bottom: INSET,
            left: INSET,
            width: cell,
            borderRadius: radius.full,
            backgroundColor: theme.raised,
            borderWidth: 1,
            borderColor: theme.line,
            transform: [{ translateX: index * cell }],
            transitionProperty: 'transform',
            transitionDuration: time.base,
            transitionTimingFunction: 'ease-out',
          }}
        />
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
              borderRadius: radius.full,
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

/** Рядок із системним перемикачем. */
export function Toggle({
  title,
  subtitle,
  value,
  onChange,
}: {
  title: string;
  subtitle?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const theme = useTheme();
  const row = { minHeight: 56, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 16 } as const;
  const text = (
    <View style={{ flex: 1, gap: 2 }}>
      <T v="strong">{title}</T>
      {subtitle && (
        <T v="small" color={theme.sub}>
          {subtitle}
        </T>
      )}
    </View>
  );
  // У браузері немає системного перемикача, зате перемикати можна всім рядком.
  if (WEB)
    return (
      <Press accessibilityRole="switch" accessibilityLabel={title} aria-checked={value} feel="tick" row onPress={() => onChange(!value)} style={row}>
        {text}
        <Animated.View
          style={{ width: 52, height: 32, padding: 2, borderRadius: radius.full, backgroundColor: value ? theme.ink : theme.faint, transitionProperty: 'backgroundColor', transitionDuration: time.quick }}
        >
          <Animated.View
            style={{ width: 28, height: 28, borderRadius: radius.full, backgroundColor: theme.card, transform: [{ translateX: value ? 20 : 0 }], transitionProperty: 'transform', transitionDuration: time.quick, transitionTimingFunction: 'ease-out' }}
          />
        </Animated.View>
      </Press>
    );
  return (
    <View style={row}>
      {text}
      <Switch
        accessibilityLabel={title}
        value={value}
        onValueChange={(next) => {
          haptic.tick();
          onChange(next);
        }}
        trackColor={{ true: theme.ink, false: theme.fillStrong }}
        thumbColor={value ? theme.card : '#FFFFFF'}
        ios_backgroundColor={theme.fillStrong}
      />
    </View>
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
        <View nativeID={id && `${id}-error`} accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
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

export function Input({ label, error, hint, ...rest }: TextInputProps & { ref?: Ref<TextInputInstance>; label: string; error?: string | null; hint?: string }) {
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
            borderWidth: focus || error ? 2 : 1,
            margin: focus || error ? 0 : 1,
            borderColor: error ? theme.text.stop : focus ? theme.ink : theme.line,
            backgroundColor: theme.card,
            color: theme.ink,
          },
          WEB && ({ outlineStyle: 'none' } as object),
        ]}
      />
    </Field>
  );
}
