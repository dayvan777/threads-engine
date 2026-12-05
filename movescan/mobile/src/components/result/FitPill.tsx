import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import type { Totals } from "@/domain/inventory";
import { fmt, type Dict } from "@/lib/i18n";
import { vehicleName } from "~/lib/inventoryList";
import type { Laderaum } from "~/lib/laderaum";
import { vehicleFit } from "~/lib/vehicleFit";
import { colors, fonts } from "~/theme";

/** The black pill under the hero: "Passt in den Transporter 3,5 t" and the load in a yellow chip. */
export function FitPill({ model, totals, t, style, size = "full" }: {
  model: Laderaum;
  totals: Pick<Totals, "vehicle" | "vehicleCount">;
  t: Dict;
  style?: StyleProp<ViewStyle>;
  /** `card`: the share card's larger type. */
  size?: "full" | "card";
}) {
  const r = t.app.result;
  const fit = vehicleFit(totals);
  const sentence = fmt(r.ladder[fit.sentence], { n: fit.count });
  const pct = fmt(r.load, { p: model.loadPct });
  const card = size === "card";
  return (
    <View style={[styles.pill, style]} accessible accessibilityLabel={`${sentence} ${pct}`}>
      <Text style={[styles.text, card && styles.textCard]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {r.fits[fit.sentence]} <Text style={styles.strong}>{vehicleName(t, totals)}</Text>
      </Text>
      <View style={[styles.chip, card && styles.chipCard]}>
        <Text style={[styles.pct, card && styles.pctCard]}>{`${model.loadPct} %`}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { minHeight: 52, borderRadius: 26, backgroundColor: colors.ink, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingLeft: 20, paddingRight: 8 },
  text: { flexShrink: 1, fontFamily: fonts.sans600, fontSize: 17, lineHeight: 22, color: colors.white },
  textCard: { fontSize: 16 },
  strong: { fontFamily: fonts.display800 },
  chip: { height: 36, borderRadius: 18, paddingHorizontal: 12, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center" },
  chipCard: { height: 32 },
  pct: { fontFamily: fonts.display800, fontSize: 18, lineHeight: 22, color: colors.ink, fontVariant: ["tabular-nums"] },
  pctCard: { fontSize: 16 },
});
