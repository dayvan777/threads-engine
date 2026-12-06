import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { fmt, formatNumber } from "@/lib/i18n";
import { helpersText } from "~/lib/crew";
import { vehicleName } from "~/lib/inventoryList";
import { priceBreakdown } from "~/lib/priceBreakdown";
import { useDraft } from "~/scan/DraftProvider";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, tabular, type } from "~/theme";
import { SheetScreen } from "~/ui/SheetScreen";

/** "So rechnen wir": the price range as a calculation the user can check (rates and coefficients from totals.ts). */
export default function HowScreen() {
  const router = useRouter();
  const { t, locale } = useScan();
  const { totals } = useDraft();
  const b = priceBreakdown(totals);
  const h = t.app.result.how;
  const n = (v: number, d = 1) => formatNumber(v, locale, d);
  const eur = (r: { low: number; high: number }) => `${n(r.low, 0)}–${n(r.high, 0)} €`;
  return (
    <SheetScreen title={h.title} closeLabel={h.close} onClose={() => router.back()}>
      <View style={styles.card}>
        <Row label={h.helpers} calc={fmt(h.helpersCalc, { n: b.helpers, h: n(b.hours), low: b.rateLow, high: b.rateHigh })} value={eur(b.labour)} />
        {b.vehicle ? (
          <Row
            line
            label={vehicleName(t, { vehicle: b.vehicle.vehicle, vehicleCount: 1 })}
            calc={b.vehicle.count > 1 ? fmt(h.vehiclesCalc, { n: b.vehicle.count }) : h.vehicleCalc}
            value={eur(b.vehicle)}
          />
        ) : null}
        <View style={[styles.row, styles.line]} accessible accessibilityLabel={`${h.total}, ${eur(b.total)}`}>
          <Text style={[type.headline, styles.flex]}>{h.total}</Text>
          <Text style={styles.total}>{eur(b.total)}</Text>
        </View>
      </View>
      <View style={styles.notes}>
        <Text style={type.sub}>
          {fmt(h.hours, { per: n(b.personHoursPerM3), heavy: n(b.personHoursPerHeavyUnit, 2), kg: b.heavyItemKg, helpers: helpersText(t, b.helpers) })}
        </Text>
        <Text style={type.sub}>{h.rounding}</Text>
        <Text style={type.sub}>{h.excluded}</Text>
      </View>
    </SheetScreen>
  );
}

function Row({ label, calc, value, line }: { label: string; calc: string; value: string; line?: boolean }) {
  return (
    <View style={[styles.row, line && styles.line]} accessible accessibilityLabel={`${label}, ${calc}, ${value}`}>
      <View style={styles.flex}>
        <Text style={type.bodyMedium}>{label}</Text>
        <Text style={type.rowSub}>{calc}</Text>
      </View>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 26, backgroundColor: colors.card, paddingHorizontal: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingVertical: 10 },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.sep },
  flex: { flex: 1 },
  value: { fontFamily: fonts.sans600, fontSize: 17, color: colors.ink, fontVariant: tabular },
  total: { fontFamily: fonts.display600, fontSize: 24, letterSpacing: -0.4, color: colors.ink, fontVariant: tabular },
  notes: { gap: 8, paddingHorizontal: 4 },
});
