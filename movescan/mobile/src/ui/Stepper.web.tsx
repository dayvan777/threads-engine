import { Pressable, StyleSheet, View } from "react-native";
import { colors } from "~/theme";
import { SFIcon } from "./SFIcon";

/** Web stand-in for the system stepper: the same 94 × 32 pill with − and +. */
export function Stepper({ value, min = 1, max, label, onChange }: {
  value: number;
  min?: number;
  max: number;
  label: string;
  onChange: (next: number) => void;
}) {
  const half = (d: -1 | 1) => {
    const off = d < 0 ? value <= min : value >= max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} ${d < 0 ? "−" : "+"}`}
        accessibilityState={{ disabled: off }}
        disabled={off}
        onPress={() => onChange(value + d)}
        style={({ pressed }) => [styles.half, pressed && styles.pressed, off && styles.off]}
      >
        <SFIcon name={d < 0 ? "minus" : "plus"} size={16} weight="semibold" />
      </Pressable>
    );
  };
  return (
    <View style={styles.wrap} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ now: value, min, max }}>
      {half(-1)}
      <View style={styles.rule} />
      {half(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: 94, height: 32, borderRadius: 9, backgroundColor: colors.fill, flexDirection: "row", alignItems: "center", overflow: "hidden" },
  half: { flex: 1, height: "100%", alignItems: "center", justifyContent: "center" },
  pressed: { backgroundColor: colors.fillPressed },
  off: { opacity: 0.35 },
  rule: { width: 1, height: 18, backgroundColor: "rgba(0,0,0,0.14)" },
});
