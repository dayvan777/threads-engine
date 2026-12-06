import { Pressable, StyleSheet, Text, View } from "react-native";
import { fmt, formatNumber } from "@/lib/i18n";
import { loadPercent } from "@/domain/totals";
import { vehicleName } from "~/lib/inventoryList";
import { useDraft } from "~/scan/DraftProvider";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, tabular } from "~/theme";

/**
 * "11,6 m³ · Transporter 3,5 t ▬▬ 73 %": the inventory as edited right now. With unsaved changes the right side
 * becomes "Sichern".
 */
export function AccessoryRow({ compact }: { compact: boolean }) {
  const { t, locale } = useScan();
  const { totals, dirty, status, save } = useDraft();
  const pct = loadPercent(totals);
  const vehicle = vehicleName(t, totals);
  const i = t.app.inventar;
  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <View
        style={styles.facts}
        accessible
        accessibilityLabel={fmt(i.accessoryA11y, { v: formatNumber(totals.volumeM3, locale), vehicle, p: pct })}
      >
        <Text style={styles.volume}>{formatNumber(totals.volumeM3, locale)} m³</Text>
        {compact ? null : <Text style={styles.vehicle} numberOfLines={1}>{vehicle}</Text>}
      </View>
      {dirty ? (
        <Pressable accessibilityRole="button" onPress={() => void save()} disabled={status === "saving"}
          style={({ pressed }) => [styles.save, pressed && styles.pressed]}>
          <Text style={styles.saveText}>{status === "saving" ? i.saving : i.save}</Text>
        </Pressable>
      ) : (
        <>
          {compact ? null : (
            <View style={styles.mini}>
              <View style={[styles.fill, { width: `${Math.min(100, pct)}%` }]} />
            </View>
          )}
          <Text style={styles.pct}>{pct} %</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, height: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: 18, gap: 12 },
  facts: { flex: 1, flexDirection: "row", alignItems: "baseline", gap: 12, minWidth: 0 },
  volume: { fontFamily: fonts.display700, fontSize: 19, letterSpacing: -0.4, color: colors.ink, fontVariant: tabular },
  vehicle: { flexShrink: 1, fontFamily: fonts.sans500, fontSize: 14, color: colors.ink2 },
  mini: { width: 64, height: 8, borderRadius: 4, backgroundColor: colors.kraftTrack, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 4, backgroundColor: colors.kraft },
  pct: { minWidth: 36, textAlign: "right", fontFamily: fonts.sans600, fontSize: 14, color: colors.ink, fontVariant: tabular },
  save: { height: 34, paddingHorizontal: 16, borderRadius: 17, backgroundColor: colors.ink, justifyContent: "center" },
  pressed: { opacity: 0.8 },
  saveText: { fontFamily: fonts.sans600, fontSize: 15, color: colors.white },
});
