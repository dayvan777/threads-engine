import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { colors, radius, space, type } from "~/theme";

type Variant = "primary" | "outline" | "text";

/** The web's Button: cream pill with black text, an outlined pill, or a quiet text button. */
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
  const fg = variant === "primary" ? colors.black : variant === "outline" ? colors.text : colors.soft;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles[variant],
        pressed && pressedStyles[variant],
        disabled && styles.disabled,
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon}
          {label ? <Text style={[type.button, { color: fg }, labelStyle]}>{label}</Text> : null}
          {iconAfter}
        </View>
      )}
    </Pressable>
  );
}

const pill: ViewStyle = {
  minHeight: 52,
  borderRadius: radius.pill,
  alignItems: "center",
  justifyContent: "center",
  paddingHorizontal: space.xxl,
};

const styles = StyleSheet.create({
  primary: { ...pill, backgroundColor: colors.cream },
  outline: { ...pill, borderWidth: 1, borderColor: "rgba(255,255,255,0.15)" },
  text: { minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: space.sm },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.sm },
  disabled: { opacity: 0.5 },
});

const pressedStyles = StyleSheet.create({
  primary: { backgroundColor: "#ffffff" },
  outline: { backgroundColor: "rgba(255,255,255,0.06)" },
  text: { opacity: 0.6 },
});
