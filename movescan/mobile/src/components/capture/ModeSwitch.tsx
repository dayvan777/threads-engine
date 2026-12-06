import { Pressable, StyleSheet, Text, View } from "react-native";
import type { CaptureMode } from "~/lib/capture";
import { camera, fonts } from "~/theme";

/** "Video  Fotos" as the camera app shows it: text only, the selected mode in white. */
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
  row: { flexDirection: "row", justifyContent: "center", gap: 8 },
  item: { minHeight: 36, minWidth: 64, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  text: { fontFamily: fonts.sans500, fontSize: 15, color: camera.muted },
  selected: { fontFamily: fonts.sans600, color: camera.text },
});
