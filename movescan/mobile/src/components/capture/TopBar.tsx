import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { camera, colors, fonts, hit, space, tabular } from "~/theme";
import { Glass } from "~/ui/Glass";
import { GlassButton } from "~/ui/GlassButton";

/** Close on the left, the recording time (or a title) in the centre, tips or another control on the right. */
export function TopBar({ closeLabel, onClose, center, right }: {
  closeLabel: string;
  onClose: () => void;
  center?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <View style={styles.row} pointerEvents="box-none">
      <GlassButton dark icon="xmark" label={closeLabel} onPress={onClose} />
      <View style={styles.center} pointerEvents="box-none">{center}</View>
      <View style={styles.right} pointerEvents="box-none">{right}</View>
    </View>
  );
}

/** "● 0:42" while recording; after 20 s the target ("Ziel: 60–90 s") joins it. */
export function RecPill({ time, hint }: { time: string; hint?: string }) {
  return (
    <Glass dark style={styles.rec}>
      <View style={styles.dot} />
      <Text style={styles.time} accessibilityRole="timer">{time}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </Glass>
  );
}

/** A quiet label in the centre (photo count, a title). */
export function CenterLabel({ text }: { text: string }) {
  return (
    <Glass dark style={styles.rec}>
      <Text style={styles.time}>{text}</Text>
    </Glass>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: space.lg, minHeight: hit },
  center: { flex: 1, alignItems: "center" },
  right: { minWidth: hit, alignItems: "flex-end" },
  rec: { height: 36, borderRadius: 18, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 8, overflow: "hidden" },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.rec },
  time: { fontFamily: fonts.sans600, fontSize: 16, color: camera.text, fontVariant: tabular },
  hint: { fontFamily: fonts.sans400, fontSize: 14, color: camera.muted },
});
