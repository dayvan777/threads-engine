import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, fonts } from "~/theme";

/** Web stand-in for the iOS segmented control: a 36 pt track with a white thumb. */
export function Segmented<T extends string>({ options, value, label, onChange, style }: {
  options: { value: T; label: string }[];
  value: T;
  label: string;
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.track, style]} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)}
            style={[styles.seg, on && styles.on]}>
            <Text style={[styles.text, on && styles.textOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 36, borderRadius: 18, backgroundColor: colors.fill, flexDirection: "row", padding: 2 },
  seg: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 16 },
  on: { backgroundColor: colors.white, boxShadow: "0 2px 8px rgba(0,0,0,0.10), 0 0 0 0.5px rgba(0,0,0,0.04)" },
  text: { fontFamily: fonts.sans500, fontSize: 14, color: colors.ink },
  textOn: { fontFamily: fonts.sans600 },
});
