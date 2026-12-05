import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { camera, colors, radius, space, type } from "~/theme";

/**
 * primary: the black pill (one per screen); secondary: an off-white pill; text: a quiet ink text button.
 * On the dark camera chrome: accent (the hero yellow) and textOnDark.
 */
type Variant = "primary" | "secondary" | "text" | "accent" | "textOnDark";

const FG: Record<Variant, string> = {
  primary: colors.white,
  secondary: colors.ink,
  text: colors.ink,
  accent: colors.ink,
  textOnDark: camera.text,
};

export function Button({ label, onPress, variant = "primary", disabled, busy, style, labelStyle, icon, iconAfter, accessibilityLabel }: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  /** Shown before the label (the label stays the accessible name). */
  icon?: ReactNode;
  iconAfter?: ReactNode;
  /** Set when the label is hidden or abbreviated. */
  accessibilityLabel?: string;
}) {
  const fg = FG[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [styles[variant], pressed && pressedStyles[variant], disabled && styles.disabled, style]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon}
          {label ? (
            <Text style={[type.button, { color: fg }, (variant === "text" || variant === "textOnDark") && styles.textLabel, labelStyle]}>{label}</Text>
          ) : null}
          {iconAfter}
        </View>
      )}
    </Pressable>
  );
}

const pill: ViewStyle = {
  minHeight: 56,
  borderRadius: radius.pill,
  alignItems: "center",
  justifyContent: "center",
  paddingHorizontal: space.xxl,
};
const quiet: ViewStyle = { minHeight: 48, alignItems: "center", justifyContent: "center", paddingHorizontal: space.sm };

const styles = StyleSheet.create({
  primary: { ...pill, backgroundColor: colors.ink },
  secondary: { ...pill, minHeight: 52, backgroundColor: colors.mist },
  accent: { ...pill, backgroundColor: colors.yellow },
  text: quiet,
  textOnDark: quiet,
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.sm },
  textLabel: { fontSize: 17, lineHeight: 22 },
  disabled: { opacity: 0.35 },
});

const pressedStyles = StyleSheet.create({
  primary: { backgroundColor: "#2A2A30" },
  secondary: { backgroundColor: colors.mistDeep },
  accent: { backgroundColor: colors.yellowDeep },
  text: { opacity: 0.55 },
  textOnDark: { opacity: 0.55 },
});
