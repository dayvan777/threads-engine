import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { colors, fonts } from "~/theme";

/** The cube mark and the name, in ink (it sits on the yellow block and on the share card). */
export function BrandMark({ label, size = 22 }: { label: string; size?: number }) {
  const s = size * 1.18;
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel={label}>
      <Svg width={s} height={s} viewBox="0 0 26 26" accessible={false}>
        <Path d="M13 2l10 5.5v11L13 24 3 18.5v-11z" fill={colors.ink} />
        <Path d="M3 7.5L13 13l10-5.5M13 13v11" fill="none" stroke={colors.yellow} strokeWidth={2} strokeLinejoin="round" />
      </Svg>
      <Text style={[styles.label, { fontSize: size, lineHeight: size * 1.2 }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 9 },
  label: { fontFamily: fonts.display800, letterSpacing: -0.3, color: colors.ink },
});
