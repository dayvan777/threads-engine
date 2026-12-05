import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { colors, radius, space, type } from "~/theme";

type Variant = "primary" | "text";

/** The web's Button: cream pill with black text, or a quiet text button. */
export function Button({ label, onPress, variant = "primary", disabled, busy, style }: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const primary = variant === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        primary ? styles.primary : styles.text,
        primary && pressed && styles.primaryPressed,
        !primary && pressed && styles.textPressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={primary ? colors.black : colors.cream} />
      ) : (
        <Text style={[type.button, { color: primary ? colors.black : colors.soft }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: {
    minHeight: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.cream,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.xxl,
  },
  primaryPressed: { backgroundColor: "#ffffff" },
  text: { minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: space.sm },
  textPressed: { opacity: 0.6 },
  disabled: { opacity: 0.5 },
});
