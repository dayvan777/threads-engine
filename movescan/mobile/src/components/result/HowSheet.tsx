import { StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import type { Totals } from "@/domain/inventory";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { Sheet } from "~/components/Sheet";
import { SheetHeader } from "~/components/edit/SheetHeader";
import { helpersText } from "~/lib/crew";
import { vehicleName } from "~/lib/inventoryList";
import { priceBreakdown } from "~/lib/priceBreakdown";
import { colors, fonts, space } from "~/theme";

/** "So rechnen wir": the price guide as a calculation the user can check (rates and coefficients from totals.ts). */
export function HowSheet({ totals, t, locale, onClose }: { totals: Totals; t: Dict; locale: Locale; onClose: () => void }) {
  const b = priceBreakdown(totals);
  const h = t.app.result.how;
  const n = (v: number, d = 1) => formatNumber(v, locale, d);
  const eur = (r: { low: number; high: number }) => `${n(r.low, 0)}–${n(r.high, 0)} €`;
  return (
    <Sheet onDismiss={onClose} dismissLabel={h.close}>
      <SheetHeader title={h.title} action={h.close} onAction={onClose} />
      <View>
        <Row label={h.helpers} calc={fmt(h.helpersCalc, { n: b.helpers, h: n(b.hours), low: b.rateLow, high: b.rateHigh })} value={eur(b.labour)} />
        {b.vehicle ? (
          <Row
            label={vehicleName(t, { vehicle: b.vehicle.vehicle, vehicleCount: 1 })}
            calc={b.vehicle.count > 1 ? fmt(h.vehiclesCalc, { n: b.vehicle.count }) : h.vehicleCalc}
            value={eur(b.vehicle)}
          />
        ) : null}
        <View style={styles.total}>
          <Text style={styles.totalLabel}>{h.total}</Text>
          <Text style={styles.totalValue}>{eur(b.total)}</Text>
        </View>
      </View>
      <View style={styles.notes}>
        <Text style={styles.note}>
          {fmt(h.hours, { per: n(b.personHoursPerM3), heavy: n(b.personHoursPerHeavyUnit, 2), kg: b.heavyItemKg, helpers: helpersText(t, b.helpers) })}
        </Text>
        <Text style={styles.note}>{h.rounding}</Text>
        <Text style={styles.note}>{h.excluded}</Text>
      </View>
    </Sheet>
  );
}

function Row({ label, calc, value }: { label: string; calc: string; value: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}, ${calc}, ${value}`}>
      <View style={styles.flex}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.calc}>{calc}</Text>
      </View>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const tabular = { fontVariant: ["tabular-nums" as const] };
const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.lg, paddingVertical: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  flex: { flex: 1 },
  label: { fontFamily: fonts.sans500, fontSize: 16, lineHeight: 21, color: colors.cream },
  calc: { marginTop: 2, fontFamily: fonts.sans400, fontSize: 14, lineHeight: 19, color: colors.muted, ...tabular },
  value: { fontFamily: fonts.sans400, fontSize: 16, lineHeight: 21, color: colors.cream, ...tabular },
  total: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingTop: space.md },
  totalLabel: { fontFamily: fonts.sans500, fontSize: 16, lineHeight: 21, color: colors.cream },
  totalValue: { fontFamily: fonts.display500, fontSize: 24, lineHeight: 28, color: colors.cream, ...tabular },
  notes: { gap: space.sm },
  note: { fontFamily: fonts.sans400, fontSize: 14, lineHeight: 20, color: colors.muted },
});
