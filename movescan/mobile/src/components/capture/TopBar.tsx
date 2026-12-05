import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Icon } from "~/components/Icon";
import { camera, colors, hit, radius, space, type } from "~/theme";

/** Close on the left, timer or photo count in the centre, "Tipps" or "Fertig" on the right. */
export function TopBar({ closeLabel, onClose, center, right }: {
  closeLabel: string;
  onClose: () => void;
  center?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <View style={styles.row} pointerEvents="box-none">
      <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} hitSlop={4}
        style={({ pressed }) => [styles.round, pressed && styles.pressed]}>
        <Icon name="x" size={22} color={camera.text} />
      </Pressable>
      <View style={styles.center} pointerEvents="box-none">{center}</View>
      <View style={styles.right} pointerEvents="box-none">{right}</View>
    </View>
  );
}

export function Timer({ text, hint }: { text: string; hint?: string }) {
  return (
    <View style={styles.timer} accessibilityRole="timer">
      <Text style={type.timer}>{text}</Text>
      {hint ? <Text style={[type.label, styles.hint]}>{hint}</Text> : null}
    </View>
  );
}

/** Plain dark pill: the photo count or the "Tipps" button. */
export function Pill({ label, onPress, primary }: { label: string; onPress?: () => void; primary?: boolean }) {
  const text = <Text style={[type.ui, styles.pillText, primary && styles.primaryText]}>{label}</Text>;
  if (!onPress) return <View style={styles.pill}>{text}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={4}
      style={({ pressed }) => [styles.pill, primary && styles.primary, pressed && styles.pressed]}>
      {text}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", paddingHorizontal: space.lg, minHeight: hit },
  round: { width: hit, height: hit, borderRadius: hit / 2, backgroundColor: camera.scrim, alignItems: "center", justifyContent: "center" },
  center: { flex: 1, alignItems: "center" },
  right: { minWidth: hit, alignItems: "flex-end" },
  timer: { alignItems: "center", minHeight: hit, justifyContent: "center" },
  hint: { color: camera.accent, marginTop: 2 },
  pill: { minHeight: hit, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: camera.scrim, alignItems: "center", justifyContent: "center" },
  pillText: { color: camera.text },
  primary: { backgroundColor: camera.accent },
  primaryText: { color: colors.ink },
  pressed: { opacity: 0.7 },
});
