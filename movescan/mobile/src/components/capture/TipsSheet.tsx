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
            <View style={styles.icon}><Icon name="check" size={18} strokeWidth={2.6} /></View>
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
  tips: { paddingTop: space.lg, borderTopWidth: 1, borderColor: colors.line },
  row: { flexDirection: "row", gap: space.md, alignItems: "flex-start" },
  num: { width: 26, height: 26, borderRadius: 13, overflow: "hidden", textAlign: "center", backgroundColor: colors.yellow, fontFamily: fonts.display800, fontSize: 15, lineHeight: 26, color: colors.ink },
  icon: { width: 26, alignItems: "center", paddingTop: 2 },
  flex: { flex: 1 },
  soft: { color: colors.inkSoft },
});
