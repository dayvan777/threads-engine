import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { colors, fonts } from "~/theme";

/** The web's Logo: viewfinder corners with a sand dot, then the name. */
export function BrandMark({ label }: { label: string }) {
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel={label}>
      <Svg width={24} height={24} viewBox="0 0 24 24" accessible={false}>
        <Path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5" stroke={colors.text} strokeWidth={1.8} fill="none"
          strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={12} cy={12} r={3.2} fill={colors.sand} />
      </Svg>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  label: { fontFamily: fonts.sans500, fontSize: 17, letterSpacing: -0.3, color: colors.text },
});
