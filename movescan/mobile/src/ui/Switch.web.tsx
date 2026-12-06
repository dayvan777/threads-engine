import { Pressable, StyleSheet, View } from "react-native";
import { colors } from "~/theme";

/** Web stand-in for the iOS switch: 51 × 31, green when on. */
export function Switch({ value, label, onChange }: { value: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} onPress={() => onChange(!value)}
      style={[styles.track, value && styles.on]}>
      <View style={[styles.knob, value && styles.knobOn]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: 51, height: 31, borderRadius: 16, backgroundColor: "rgba(120,120,128,0.18)" },
  on: { backgroundColor: colors.green },
  knob: {
    position: "absolute", top: 2, left: 2, width: 27, height: 27, borderRadius: 14, backgroundColor: colors.white,
    boxShadow: "0 3px 8px rgba(0,0,0,0.15), 0 1px 1px rgba(0,0,0,0.08)",
  },
  knobOn: { left: 22 },
});
