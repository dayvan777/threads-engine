import type { ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";
import { colors, hit } from "~/theme";

/** A round 44 pt control in coal at 60 %, for buttons that sit over a photo. */
export function FloatButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.round, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  round: { width: hit, height: hit, borderRadius: hit / 2, alignItems: "center", justifyContent: "center", backgroundColor: colors.scrim },
  pressed: { opacity: 0.7 },
});
