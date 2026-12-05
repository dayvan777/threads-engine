import { StyleSheet, Text, View } from "react-native";
import { Button } from "~/components/Button";
import { Icon } from "~/components/Icon";
import { Sheet } from "~/components/Sheet";
import type { Dict } from "@/lib/i18n";
import { colors, fonts, space, type } from "~/theme";

/** First-time guide: three steps and two tips. Shown again only from "Tipps". */
export function TipsSheet({ c, onClose }: { c: Dict["app"]["capture"]; onClose: () => void }) {
  return (
    <Sheet>
      <Text style={type.sheetTitle} accessibilityRole="header">{c.tipsSheet.title}</Text>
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
            <View style={styles.icon}><Icon name="check" size={20} color={colors.sand} /></View>
            <Text style={[type.body, styles.flex, styles.soft]}>{s}</Text>
          </View>
        ))}
      </View>
      <Button label={c.tipsSheet.cta} onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
  tips: { paddingTop: space.lg, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  row: { flexDirection: "row", gap: space.md, alignItems: "flex-start" },
  num: { width: 20, fontFamily: fonts.display600, fontSize: 17, lineHeight: 23, color: colors.sand },
  icon: { width: 20, paddingTop: 1 },
  flex: { flex: 1 },
  soft: { color: colors.soft },
});
