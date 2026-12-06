import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, fonts } from "~/theme";
import { SFIcon } from "./SFIcon";
import type { SymbolName } from "./symbols";

/**
 * primary: the black pill (one per screen); secondary: the warm fill; plain: a quiet text button (48 pt);
 * light: white on the camera image; clear: a quiet white text button on the camera image.
 */
type Variant = "primary" | "secondary" | "plain" | "light" | "clear";

const FG: Record<Variant, string> = { primary: colors.white, secondary: colors.ink, plain: colors.ink, light: colors.ink, clear: colors.white };

export function Button({ label, onPress, variant = "primary", icon, disabled, busy, style, accessibilityLabel }: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: SymbolName;
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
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
      style={({ pressed }) => [styles.base, styles[variant], pressed && pressedStyle[variant], disabled && styles.disabled, style]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <SFIcon name={icon} size={20} color={fg} weight="semibold" /> : null}
          <Text style={[styles.label, { color: fg }, (variant === "plain" || variant === "clear") && styles.plainLabel]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}


const styles = StyleSheet.create({
  base: { minHeight: 54, borderRadius: 27, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  primary: { backgroundColor: colors.ink },
  secondary: { backgroundColor: colors.fill },
  plain: { minHeight: 48 },
  light: { backgroundColor: colors.white },
  clear: { minHeight: 48 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 },
  label: { fontFamily: fonts.sans600, fontSize: 17, lineHeight: 22 },
  plainLabel: { fontFamily: fonts.sans500 },
  disabled: { opacity: 0.35 },
});

const pressedStyle = StyleSheet.create({
  primary: { backgroundColor: "#2E2B29" },
  secondary: { backgroundColor: colors.fillPressed },
  plain: { opacity: 0.55 },
  light: { opacity: 0.85 },
  clear: { opacity: 0.55 },
});
