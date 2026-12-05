import { Pressable, StyleSheet, Text, View } from "react-native";
import type { CaptureMode } from "~/lib/capture";
import { camera, fonts, space } from "~/theme";

/** Text-only "Video | Fotos" switch; the selected mode is yellow. */
export function ModeSwitch({ mode, labels, onChange }: {
  mode: CaptureMode;
  labels: Record<CaptureMode, string>;
  onChange: (m: CaptureMode) => void;
}) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {(["video", "photos"] as const).map((m) => (
        <Pressable key={m} accessibilityRole="tab" accessibilityState={{ selected: mode === m }}
          onPress={() => onChange(m)} style={styles.item} hitSlop={4}>
          <Text style={[styles.text, mode === m && styles.selected]}>{labels[m]}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "center", gap: space.lg },
  item: { minHeight: 44, minWidth: 64, alignItems: "center", justifyContent: "center", paddingHorizontal: space.sm },
  text: { fontFamily: fonts.sans600, fontSize: 15, color: camera.muted },
  selected: { color: camera.accent },
});
