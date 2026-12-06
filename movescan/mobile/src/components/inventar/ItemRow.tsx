import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import type { Item } from "@/domain/inventory";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { MAX_QTY } from "~/lib/editList";
import { isUncertain } from "~/lib/inventoryFilter";
import { colors, fonts, tabular, type } from "~/theme";
import type { Action } from "~/ui/dialogs";
import { RowMenu } from "~/ui/RowMenu";
import { Stepper } from "~/ui/Stepper";
import type { SymbolName } from "~/ui/symbols";

/**
 * One inventory row: name, then "Unsicher" in kraft when the analysis was unsure, the size and weight and the
 * notes; the quantity and the system stepper on the right. Tap (or long press) for rename, move, confirm, remove.
 */
export function ItemRow({ item, t, locale, actions, onActions, onQty }: {
  item: Item;
  t: Dict;
  locale: Locale;
  actions: (Action & { icon?: SymbolName })[];
  onActions: () => void;
  onQty: (qty: number) => void;
}) {
  const i = t.app.inventar;
  const v = formatNumber(item.volumeM3, locale, item.volumeM3 < 0.1 ? 2 : 1);
  const kg = formatNumber(item.weightKg, locale, 0);
  const notes = [
    ...(item.needsDisassembly ? [t.app.edit.disassembly] : []),
    ...(item.fragile ? [t.app.edit.fragile] : []),
  ];
  const size = fmt(item.qty > 1 ? i.each : i.one, { v, kg });
  const unsure = isUncertain(item);
  const rest = [size, ...notes].join(" · ");
  return (
    <View style={styles.row}>
      <RowMenu actions={actions} style={styles.flex}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ${unsure ? `${i.unsure}, ` : ""}${rest}`}
          onPress={onActions} style={({ pressed }) => [styles.text, pressed && styles.pressed]}>
          <Text style={type.bodyMedium} numberOfLines={2}>{item.name}</Text>
          <Text style={type.rowSub} numberOfLines={2}>
            {unsure ? <Text style={styles.unsure}>{i.unsure}</Text> : null}
            {unsure ? " · " : ""}
            {rest}
          </Text>
        </Pressable>
      </RowMenu>
      <Text style={styles.qty} accessibilityElementsHidden importantForAccessibility="no">{item.qty}</Text>
      <Stepper value={item.qty} max={MAX_QTY} label={fmt(t.app.edit.qtyOf, { name: item.name })} onChange={onQty} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", minHeight: 64, paddingVertical: 9, paddingHorizontal: 16, gap: 10, backgroundColor: colors.card },
  flex: { flex: 1 },
  text: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.6 },
  unsure: { fontFamily: fonts.sans600, color: colors.kraft },
  qty: { minWidth: 26, textAlign: "right", fontFamily: fonts.sans600, fontSize: 17, color: colors.ink, fontVariant: tabular },
});
