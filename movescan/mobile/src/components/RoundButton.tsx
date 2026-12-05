import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { colors, fonts, hit } from "~/theme";

/** A 44 pt round (or, with a label, pill) control in translucent ink: it sits on the yellow block or a room colour. */
export function RoundButton({ label, text, onPress, children }: { label: string; text?: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.round, text ? styles.pill : null, pressed && styles.pressed]}
    >
      {children}
      {text ? <Text style={styles.text}>{text}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  round: { minWidth: hit, height: hit, borderRadius: hit / 2, alignItems: "center", justifyContent: "center", backgroundColor: colors.onColor },
  pill: { flexDirection: "row", gap: 8, paddingLeft: 14, paddingRight: 16 },
  text: { fontFamily: fonts.sans600, fontSize: 16, lineHeight: 21, color: colors.ink },
  pressed: { backgroundColor: "rgba(17,17,20,0.18)" },
});
