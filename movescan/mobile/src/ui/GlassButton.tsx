import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors } from "~/theme";
import { Glass } from "./Glass";
import { SFIcon } from "./SFIcon";
import type { SymbolName } from "./symbols";

/** A round 44 pt glass control (system chrome): close on sheets, camera controls, web header buttons. */
export function GlassButton({ icon, label, onPress, dark, size = 44, iconSize = 18, style }: {
  icon: SymbolName;
  label: string;
  onPress: () => void;
  dark?: boolean;
  size?: number;
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={({ pressed }) => [pressed && styles.pressed, style]}>
      <Glass dark={dark} interactive style={[styles.round, { width: size, height: size, borderRadius: size / 2 }]}>
        <SFIcon name={icon} size={iconSize} color={dark ? colors.white : colors.ink} weight="semibold" />
      </Glass>
    </Pressable>
  );
}

/** Several glass buttons sharing one capsule, as iOS groups adjacent bar buttons. */
export function GlassCapsule({ items }: { items: { icon: SymbolName; label: string; onPress: () => void }[] }) {
  return (
    <Glass style={styles.capsule}>
      {items.map((it) => (
        <Pressable key={it.icon} accessibilityRole="button" accessibilityLabel={it.label} onPress={it.onPress}
          style={({ pressed }) => [styles.capsuleItem, pressed && styles.pressed]}>
          <SFIcon name={it.icon} size={20} />
        </Pressable>
      ))}
    </Glass>
  );
}

export function GlassRow({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  round: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  pressed: { opacity: 0.6 },
  capsule: { height: 44, borderRadius: 22, flexDirection: "row", alignItems: "center", paddingHorizontal: 6, gap: 2, overflow: "hidden" },
  capsuleItem: { width: 40, height: 44, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", gap: 10 },
});
