import { StyleSheet, Text, View } from "react-native";
import type { Dict } from "@/lib/i18n";
import { Sheet } from "~/components/Sheet";
import { colors, fonts, space, type } from "~/theme";
import { Button } from "~/ui/Button";
import { SFIcon } from "~/ui/SFIcon";

/** First-time guide: three steps and two tips. Shown again from the "?" button. */
export function TipsSheet({ c, onClose }: { c: Dict["app"]["capture"]; onClose: () => void }) {
  return (
    <Sheet>
      <Text style={type.section} accessibilityRole="header">{c.tipsSheet.title}</Text>
      <View style={styles.list}>
        {c.tipsSheet.steps.map((s, i) => (
          <View key={s} style={styles.row}>
            <Text style={styles.num}>{i + 1}</Text>
            <Text style={[type.body, styles.flex]}>{s}</Text>
          </View>
        ))}
      </View>
      <View style={[styles.list, styles.tips]}>
        {c.tipsSheet.tips.map((s) => (
          <View key={s} style={styles.row}>
            <View style={styles.icon}><SFIcon name="checkmark" size={15} color={colors.kraft} weight="bold" /></View>
            <Text style={[type.lead, styles.flex]}>{s}</Text>
          </View>
        ))}
      </View>
      <Button label={c.tipsSheet.cta} onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
  tips: { paddingTop: space.lg, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.sep },
  row: { flexDirection: "row", gap: space.md, alignItems: "flex-start" },
  num: {
    width: 26, height: 26, borderRadius: 13, overflow: "hidden", textAlign: "center", backgroundColor: colors.kraftTrack,
    fontFamily: fonts.display700, fontSize: 15, lineHeight: 26, color: colors.kraft,
  },
  icon: { width: 26, alignItems: "center", paddingTop: 3 },
  flex: { flex: 1 },
});
